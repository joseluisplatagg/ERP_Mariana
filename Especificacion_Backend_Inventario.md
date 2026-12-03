# Especificación Backend: inventario, insumos y consumo por auto

**Versión:** 2.1 (entregas A a E) · **Fecha:** 03-dic-2026
**Destino:** API `WS-02-ERP-SYSTEM_11_2026` (.NET 10, monolito modular, PostgreSQL)
**Fuente única del diseño de inventario.** Desarrolla el paso 6 de `Instrucciones_Backend_Por_Modulo.md`, cuyas reglas para todos los módulos siguen aplicando. SQL de referencia: `bd/03_inv_inventory.sql`. Investigación de fondo: `Analisis_ER_Inventario_Insumos.md`.

## 1. Alcance

Módulo `Inventory` (esquema `inv`, permiso `inventario`): compras, existencias por almacén y lote, movimientos, consumo por receta, conteos, diluciones, reutilizables, reabasto y costo por auto.

```powershell
dotnet new erp-module -n Inventory --entity Warehouse --schema inv --permission inventario
```

El almacén ya existe en `Catalogs` (`cat.almacen`): la entidad de la plantilla se sustituye, no se duplica.

**Dependencias**

| Qué | De dónde |
|---|---|
| Producto, unidades, factor, mínimos y reorden, receta, almacén, unidad móvil, motivos, empleado, proveedor | `ICatalogDirectory` (ampliar) |
| `ServiceOrderFinishedEvent`, `PublicSaleCompletedEvent`, `PublicSaleCancelledEvent` | `Sales`, pasos 2 y 3 |
| Validar un renglón de orden en consumos extra | `ISalesDirectory` |

Sin llaves foráneas entre esquemas. Los ids externos se validan en el caso de uso.

## 2. Reglas base

| # | Regla |
|:-:|---|
| 1 | La existencia solo cambia por movimiento y **nunca es negativa** |
| 2 | La falta de existencia no detiene la orden ni la venta: se descuenta lo que haya y el resto queda **consumo pendiente**, con alerta |
| 3 | Existencia por almacén, producto y lote; salida FEFO; no usar lotes caducados o bloqueados |
| 4 | Costo promedio por producto, actualizado al recibir |
| 5 | El consumo se dispara por evento: orden en `TER` o venta al público completada |
| 6 | La venta al público (`ven.venta`) es distinta de la orden de servicio y consume en instalación |
| 7 | Si hay receta específica de la modalidad, reemplaza completa a la genérica |
| 8 | Compra en una sola entidad (`inv.compra`), con recepción total |
| 9 | Sin reservas de insumo en esta versión |

## 3. Diagrama ER

`cat_*` y `ven_*` son referencias lógicas a otros módulos.

```mermaid
erDiagram
    cat_producto ||--o{ inv_lote : tiene
    cat_producto ||--o| inv_costo_producto : valua
    cat_producto ||--o{ inv_existencia : saldo
    cat_almacen ||--o{ inv_existencia : guarda
    inv_lote |o--o{ inv_existencia : detalla

    cat_proveedor ||--o{ inv_compra : surte
    inv_compra ||--|{ inv_compra_detalle : contiene
    inv_lote |o--o{ inv_compra_detalle : ingresa
    inv_compra |o--o| inv_movimiento : entrada

    inv_movimiento ||--|{ inv_movimiento_detalle : partidas
    inv_lote |o--o{ inv_movimiento_detalle : lote

    ven_orden_detalle |o--o{ inv_consumo : consume
    ven_venta_detalle |o--o{ inv_consumo : consume
    cat_servicio_insumo |o--o{ inv_consumo : receta
    inv_consumo |o--o{ inv_movimiento_detalle : descuenta
    inv_consumo |o--o| inv_uso_reutilizable : usos

    cat_almacen ||--o{ inv_conteo : cuenta
    inv_conteo ||--|{ inv_conteo_detalle : renglones
    inv_conteo |o--o{ inv_movimiento : ajusta
    cat_almacen ||--o{ inv_preparacion : diluye
    inv_lote |o--o{ inv_preparacion : concentrado
```

## 4. Tablas

Cantidades `numeric(14,4)` en **unidad de consumo**; costos unitarios `numeric(18,6)`; importes `numeric(14,2)`; fechas con hora en UTC. Columnas completas en `bd/03_inv_inventory.sql`.

| Tabla | Contenido | Restricción principal |
|---|---|---|
| `inv.lote` | Lote, caducidad, bloqueo | Único (producto, número) |
| `inv.existencia` | Saldo por producto, almacén y lote | Único con lote nulo como valor; cantidad ≥ 0 |
| `inv.costo_producto` | Costo promedio y último | Uno por producto |
| `inv.compra`, `inv.compra_detalle` | Compra y partidas; factor copiado | Folio y UUID fiscal únicos |
| `inv.movimiento`, `inv.movimiento_detalle` | Kárdex | Llave de idempotencia única; reversa única |
| `inv.consumo` | Consumo teórico, real y pendiente por renglón de orden o venta; copia la cantidad del renglón (`cantidad_servicio`) | Una línea `RECETA` por renglón y producto |
| `inv.uso_reutilizable` | Usos y costo por uso | Uno por consumo |
| `inv.conteo`, `inv.conteo_detalle` | Conteo físico; guarda a todos los que capturaron (`capturadores`) | Un conteo abierto por almacén |
| `inv.preparacion` | Bitácora de diluciones | No mueve existencia |
| `inv.evento_fallido` | Eventos que no se pudieron procesar | Para reproceso |

### Tipos de movimiento

| Tipo | Uso | Origen | Destino | Motivo |
|---|---|:-:|:-:|:-:|
| `ENTRADA` | Compra, saldo inicial | | ✔ | |
| `SALIDA` | Dotación, devolución a proveedor | ✔ | | Devolución |
| `TRASPASO` | Entre almacenes | ✔ | ✔ | |
| `CONSUMO` | Orden, venta, retrabajo, extra | ✔ | | |
| `MERMA` | Derrame, caducidad, desgaste | ✔ | | ✔ |
| `AJUSTE` | Conteo o corrección | uno de los dos | | ✔ |

## 5. Consumo

### 5.1 Eventos (`SharedKernel/Domain/Events`)

| Evento | Datos que debe llevar | Efecto |
|---|---|---|
| `ServiceOrderFinishedEvent` | orden, folio, fecha, modalidad, unidad móvil, tipo de vehículo, renglones (id, servicio, cantidad) | Consume receta |
| `PublicSaleCompletedEvent` | venta, folio, fecha, tipo de vehículo, renglones (id, servicio, cantidad) | Consume receta con modalidad `INSTALACION` |
| `PublicSaleCancelledEvent` | venta, motivo, `servicioRealizado` | Si no se realizó, revierte el consumo; si se realizó, se conserva |

Al consumir, publicar `StockConsumedEvent`. `servicioRealizado` es un dato nuevo que `Sales` debe capturar al cancelar.

### 5.2 Algoritmo (una transacción)

```
si el renglón ya tiene consumo RECETA: no hacer nada
almacén = EN_SITIO ? almacén de la unidad móvil : almacén central
receta  = líneas vigentes y validadas (servicio, tipo de vehículo) a la fecha del documento
si hay líneas de la modalidad: usar solo esas; si no: las genéricas
excluir las OPCIONAL (se registran aparte)

por cada línea:
    teorico = cantidad_receta × cantidad_del_renglón
    si registra_uso:
        crear consumo y uso_reutilizable (no baja existencia)
    si no, si el producto es inventariable:
        tomado = descontar(almacén, producto, teorico)
        crear consumo (teorico, pendiente = teorico − tomado, costo promedio)
crear un movimiento CONSUMO con las partidas tomadas
```

Si un servicio no tiene receta, se registra el fallo en `inv.evento_fallido`; no se supone consumo cero.

### 5.3 `descontar` con FEFO

```
bloquear filas de existencia (SELECT ... FOR UPDATE, orden fijo por producto e id)
lotes = cantidad > 0, no bloqueados, no caducados (fecha del negocio)
ordenar por caducidad ascendente (sin caducidad al final), luego por id
tomar de cada lote hasta cubrir la cantidad o agotarlos
devolver lo tomado
```

Esta toma parcial solo aplica al consumo. Traspasos, mermas, salidas y ajustes **rechazan** existencia insuficiente.

### 5.4 Pendientes

- Al entrar existencia a un almacén (compra o traspaso recibido) se aplican sus pendientes, del más antiguo al más reciente, con el costo promedio vigente.
- `POST /consumption/pending/retry` los reintenta a mano.
- El pendiente cuenta como consumo teórico: el insumo ya se usó.

### 5.5 Ajustes sobre el consumo

Los eventos no llevan lo que confirma el operario, así que se captura en `Inventory`:

| Caso | Cómo |
|---|---|
| Insumo opcional o extra | `POST /consumption/extra` con clase `OPCIONAL` o `EXTRA` |
| Retrabajo | Igual, clase `RETRABAJO`, motivo obligatorio. Puede ocurrir antes de `TER` |
| Cantidad real distinta | `PUT /consumption/{id}/actual` genera un movimiento por la diferencia. En reutilizables corrige los usos (enteros; 0 los anula): no mueve existencia ni edita `inv.uso_reutilizable` |
| Error | Contramovimiento (`revierte_id`); nunca se edita ni se borra |

### 5.6 Confiabilidad

Los eventos de MediatR corren en el proceso y cada módulo guarda por separado.

- El receptor es idempotente y captura sus errores: guarda el evento completo en `inv.evento_fallido`.
- `POST /consumption/reprocess` reprocesa por documento de origen; si el fallo no quedó guardado, lee el documento con `ISalesDirectory`.
- Evaluar *outbox* antes de `Finance`, como indican las instrucciones.

## 6. Cálculos

| Cálculo | Fórmula |
|---|---|
| Entrada | `cantidad_consumo = cantidad_compra × factor` |
| Costo de entrada | `precio_compra_sin_IVA_acreditable / factor` |
| Costo promedio | `(existencia × promedio + entrada × costo) / (existencia + entrada)`; existencia = todos los almacenes más tránsito; si es 0, el costo de la entrada |
| Dilución `1:N` | `solucion = concentrado × (1 + N)` |
| Costo por auto | `Σ (real ?? teorico) × costo_unitario + Σ (real ?? usos) × costo_por_uso`, entre la suma de cantidades de los renglones |
| Costo por uso | `costo_promedio_pieza / vida_util_usos` |
| Disponible | `existencia no caducada ni bloqueada − pendiente` (mínimo 0) |
| Autos posibles | `mínimo por insumo de ENTERO(disponible / cantidad_receta)`, sin reutilizables ni opcionales |
| Reorden | Alerta si `disponible + en_camino ≤ punto de reorden` |
| Sugerido de compra | `TECHO((stock_maximo − disponible − en_camino) / factor)` |
| Días de cobertura | `disponible / consumo_diario_promedio`; sin consumo, nulo |
| Consumo real del periodo | `inicial + entradas + recibido − enviado − mermas − salidas − conteo final` |
| Desviación | `(real − teorico) / teorico × 100`; sin teórico, nulo |
| Piezas por reponer | `ENTERO(usos sin reponer / vida_util_usos)` |
| Usos sin reponer | `usos − piezas en MERMA vigente por desgaste × vida_util_usos` (mínimo 0), por almacén y producto |
| Consumo diario promedio | consumo `real ?? teorico` sin revertir, incluido el pendiente, de los últimos 30 días (`?days=` de 1 a 365) entre esos días |

- El punto de reorden sale de `cat.producto.punto_reorden`. En móviles se usa el mínimo de `cat.producto_almacen` y se sugiere un traspaso.
- `en_camino` = traspasos en tránsito hacia el almacén más compras en `BORRADOR` con destino a él.
- Redondear solo al final.
- La baja de un reutilizable por desgaste es una `MERMA` con el motivo `MERMA-DESGASTE` (`Inventory:WearReasonCode`); su costo ya se asignó por uso y no se vuelve a cargar al servicio.
- El sugerido usa el máximo y el punto de reorden propios del almacén (`cat.producto_almacen`) o, si no hay, los del producto. En móviles es la cantidad a traspasar, en unidad de consumo.
- Los reutilizables no tienen días de cobertura: se reportan sus piezas por reponer.
- Autos posibles: por servicio y tamaño con receta vigente y validada, esté o no activo el servicio. La modalidad se indica o se toma del almacén (`MOVIL` = `EN_SITIO`; si no, `INSTALACION`).
- Costo por auto: cuenta recetas, opcionales, extras, retrabajos, pendientes y cerrados por conteo; no lo revertido. Las fechas filtran por el registro del consumo.

### Conteo físico

1. Al abrir se guarda `cantidad_sistema` y el pendiente a la fecha de corte.
2. Captura a ciegas: la API no muestra la cantidad de sistema antes de capturar.
3. Al aplicar, si hay faltante, primero se atribuye a los pendientes anteriores al corte (movimiento `CONSUMO`); lo demás es `AJUSTE` por la diferencia, sin sobrescribir movimientos posteriores.
4. Los pendientes anteriores al corte que queden se cierran como `CERRADO_POR_CONTEO`.
5. Se marca para investigar la desviación mayor a la tolerancia.
6. Quien aprueba es distinto de todos los que capturaron.

### Recepción de traspasos

Un traspaso se recibe una sola vez. Las partidas que no se indiquen llegaron completas. Si de una partida llega menos de lo enviado, hay que indicar qué pasa con la diferencia: `REGRESA` al origen o `MERMA` (con motivo de ese tipo).

## 7. API (`/api/v1`)

| Ruta | Función | Permiso |
|---|---|---|
| `GET /stock`, `/stock/alerts` | Existencias, alertas | `inventario.ver` |
| `GET /stock/replenishment` (`warehouseId`, `productId`, `days`, `onlyActionable`) | Sugerido de compra o traspaso, días de cobertura, costo por uso y piezas por reponer | `ver` |
| `GET /stock/capacity` (`warehouseId` obligatorio; `modalityId`, `serviceId`, `vehicleTypeId`) | Autos posibles | `ver` |
| `GET /stock-movements`; `POST /stock-movements` | Kárdex; saldo inicial, salida, merma, ajuste | `ver`; `crear` |
| `POST /stock-movements/{id}/reverse` | Reversa | `editar` |
| `GET`, `POST /transfers`; `GET /transfers/{id}`; `POST /transfers/{id}/receive` | Traspasos, con recepción parcial | `ver`, `crear`; `editar` |
| `GET`, `POST`, `PUT /purchases`; `POST /purchases/{id}/receive`, `cancel` | Compras | `ver`, `crear`, `editar` |
| `GET`, `PUT /lots` | Lotes y bloqueo | `ver`, `editar` |
| `GET`, `POST /stock-counts`; `GET /stock-counts/{id}`; `PUT /stock-counts/{id}/lines`; `POST /stock-counts/{id}/apply`, `cancel` | Conteos | `ver`, `crear`; `editar` para aplicar o cancelar |
| `GET /consumption`, `/consumption/deviation` | Consumo y desviación | `ver` |
| `POST /consumption/extra`, `pending/retry`, `reprocess` | Ajustes y reintentos | `crear` |
| `PUT /consumption/{id}/actual` | Cantidad real | `editar` |
| `POST /dilutions` | Bitácora de preparación | `crear` |
| `GET /costs/per-vehicle` (`groupBy` = `ORDEN`, `VENTA`, `SERVICIO` o `TAMANO`; `originType`, `originId`, `serviceId`, `vehicleTypeId`, `warehouseId`, `from`, `to`) | Costo por orden, venta, servicio, tamaño | `ver` |

Agregar constantes `PermissionCatalog.Inventario` y revisar qué ven Supervisor y Lavador. Listados paginados; los `POST` que mueven existencia aceptan llave de idempotencia. Al recibir una compra publicar `PurchaseReceivedEvent`.

**Errores:** `INSUFFICIENT_STOCK`, `LOT_EXPIRED`, `LOT_BLOCKED`, `LOT_REQUIRED`, `REASON_REQUIRED`, `SAME_APPROVER` (422); `COUNT_ALREADY_OPEN` (400); `CONCURRENCY_CONFLICT` (409). Textos en español e inglés.

## 8. Auditoría y monitoreo

`AuditTrail.SaveAsync` como en `BillingContextDb`, filtrando con `include`.

| Tablas | Columnas | `seg.bitacora` |
|---|---|:-:|
| `compra` y detalle, `conteo` y detalle, `lote` | `creado_en/por`, `actualizado_en/por`, `xmin` | Altas y cambios |
| `movimiento`, `consumo` | Igual | Solo cambios |
| `movimiento_detalle`, `preparacion`, `uso_reutilizable` | `creado_en/por` | No |
| `existencia`, `costo_producto`, `evento_fallido` | `actualizado_en` | No |

Sin servicio de logs nuevo: Serilog estructurado (folio, almacén, producto), métricas en el `/metrics` existente (`inventory_consumptions_applied_total`, `inventory_consumptions_pending_total`, `inventory_events_failed_total`, `inventory_concurrency_conflicts_total`, `inventory_event_duration_seconds`) y Grafana sobre Prometheus cuando haya despliegue. Las alertas de negocio se sirven en `GET /stock/alerts`.

## 9. Pruebas de aceptación

Precios supuestos, solo para pruebas.

| # | Caso | Resultado esperado |
|:-:|---|---|
| 1 | Recibir 1 garrafa de 20 L (factor 20,000) en $900 | +20,000 mL a $0.045 |
| 2 | 5,000 mL a $0.045 + 20,000 mL a $0.048 | Promedio $0.0474 |
| 3 | Express sedán: espuma 50, shampoo 20, abrillantador 25 mL a $0.045, $0.035, $0.060; 2 usos de microfibra ($25, 100 usos) | Costo $4.95; microfibra no baja existencia |
| 4 | Reprocesar el mismo evento | Sin descuento adicional |
| 5 | Lote A (caduca antes) 30 mL, lote B 20,000; consumir 50 | A: 30, B: 20; un consumo, dos partidas |
| 6 | Lote caducado con saldo | No se toma |
| 7 | Existencia 30, consumir 50 | Se toman 30, pendiente 20, saldo 0, alerta |
| 8 | Después de 7, recibir 100 mL | Pendiente aplicado, saldo 80 |
| 9 | Traspaso o merma mayor a la existencia | `INSUFFICIENT_STOCK` |
| 10 | Pendiente 20, sistema 100, contado 80 | 20 se aplican como consumo, sin ajuste |
| 11 | 10 CMP, 15 SED, 8 SUV, 5 PKP con receta del catálogo | Espuma 1,980; shampoo 800; abrillantador 990 mL; 89 usos |
| 12 | Teórico 1,980, real 2,350, tolerancia 15 % | Desviación 18.69 %, marcada |
| 13 | Disponible: espuma 7,000, shampoo 2,000, abrillantador 3,000; receta sedán | 100 autos posibles |
| 14 | Máximo 60,000, disponible 7,000, en camino 0, factor 20,000, bajo reorden | Sugerir 3 garrafas |
| 15 | Dilución 1:20 con 50 mL | 1.05 L de solución |
| 16 | Dos consumos simultáneos del mismo saldo | Nunca negativo; la suma de tomado y pendiente cuadra |
| 17 | Movimiento posterior al corte y luego aplicar conteo | El movimiento se conserva |
| 18 | Orden `EN_SITIO` | Descuenta del almacén móvil |
| 19 | Venta al público completada | Consume del almacén central |
| 20 | Cancelar venta sin servicio realizado | Existencia restituida con los mismos lotes y costos |

## 10. Entregas

`Inventory` es el paso 6 y va después de `Sales`.

| Entrega | Contenido | Pruebas |
|:-:|---|---|
| A | Módulo, lotes, existencias, movimientos, saldo inicial, auditoría | 6, 9 |
| B | Compras, costo promedio, `PurchaseReceivedEvent` | 1, 2 |
| C | Eventos de consumo, FEFO, pendientes, reproceso | 3–5, 7, 8, 11, 16, 18–20 |
| D | Traspasos, conteos, diluciones, alertas | 10, 12, 15, 17 |
| E | Reutilizables, reabasto, capacidad, costo por auto, métricas | 13, 14 |

A y B solo requieren el paso 0.

**Terminado cuando:** además de lo que exigen las instrucciones, la existencia coincide con la suma de movimientos.

## 11. Por confirmar

| Tema | Quién |
|---|---|
| Valuar con promedio aunque la API admite `metodo_costeo = ULTIMO` (queda como referencia) | Contador |
| Cancelación de venta: conservar o revertir según `servicioRealizado` | Dirección |
| `1:N` = 1 parte de concentrado por N de agua, según ficha técnica | Compras |
| Almacén central a usar si hay más de uno | Dirección |
| Reservas de insumo y recepción parcial de compras, para una versión posterior | Dirección |
