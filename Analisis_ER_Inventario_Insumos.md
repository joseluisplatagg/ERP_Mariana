# Control de inventario, insumos y consumo por auto

**Versión:** 1.1 (propuesta para revisión) · **Fecha:** 03-dic-2026
**Base:** `Catalogos_Sistema_Lavado_Autos_Agencia.md` v1.1, entidades del módulo `Catalogs` de la API .NET y `BD_Propuesta_Operacion_Fiscal.sql`.

> **Nota (v2.0 del diseño):** este documento queda como investigación de fondo. Para desarrollar, use solo `Especificacion_Backend_Inventario.md`, que sustituye lo indicado en las secciones 2, 3, 4, 6, 7 y 8. Cambios principales: la existencia nunca es negativa (queda consumo pendiente), el consumo se dispara por eventos, la venta al público es una entidad aparte, la compra es una sola entidad y no hay reservas.

---

## 1. Análisis del negocio aplicado al inventario

| Característica | Consecuencia en el modelo |
|---|---|
| Los químicos se compran en garrafa y se gastan en mililitros | Dos unidades por producto y un factor de conversión. Las existencias se guardan **solo en unidad de consumo** |
| Muchos químicos son concentrados | Se descuenta el **concentrado**; el agua de la dilución no mueve inventario |
| El gasto depende del servicio, el tamaño y la modalidad | Receta por `servicio × tipo de vehículo × modalidad`, con vigencia |
| Nadie mide cada disparo de pistola | Al terminar la orden se descuenta el **consumo teórico**; el conteo físico revela el real |
| Se trabaja en instalación y en sitio | Un almacén central y uno por unidad móvil, surtidos por traspaso |
| Microfibras, pads y guantes se reutilizan | No se descuentan por auto: acumulan usos y se dan de baja por desgaste |
| Químicos con caducidad y peligrosidad | Lote, caducidad, salida FEFO y hoja de datos de seguridad |
| Venta a agencias y también al público | El descuento de inventario debe funcionar para ambos orígenes |

### 1.1 Referencias externas

- **Costo químico por auto.** La prensa del sector de autolavado reporta rangos aproximados de USD 0.30 a 1.25 por lavado, según región, equipo, volumen y paquete. No sirve como estándar para preparación de autos de agencia en México.
- **Mililitros por auto.** No encontré un estándar publicado: depende del producto, el proveedor y el equipo (presión y dosificador). Las recetas deben calibrarse midiendo servicios reales.
- **Control operativo.** La práctica útil es seguir mililitros por auto, costo por auto, alertas de desviación y porcentaje de relavado. La sobredosificación y las fugas son pérdidas ocultas frecuentes.
- **Seguridad.** La NOM-018-STPS-2015 pide hoja de datos de seguridad (16 secciones, en español) de las sustancias químicas del centro de trabajo. Las condiciones físicas de almacenamiento se revisan con la NOM-005-STPS.
- **Valuación.** Según fuentes secundarias, el art. 41 de la LISR admite PEPS, costo identificado, costo promedio y detallista; UEPS no. Confirmar con el contador.

Fuentes: [costo químico por aplicación](https://www.carwash.com/carwash-chemistry-cost-per-application/) · [análisis de costos químicos](https://www.carwash.com/analyzing-carwash-chemical-costs/) · [auditoría de químicos](https://www.carwash.com/auditing-carwash-chemistry/) · [NOM-018-STPS-2015 (DOF)](https://dof.gob.mx/nota_detalle_popup.php?codigo=5411121) · [IMSS, hojas de datos de seguridad](https://elssa.imss.gob.mx/files/L1-FT-PC30.pdf) · [IMCP, valuación de inventarios](https://imcp.org.mx/?p=113692)

### 1.2 Qué existe y qué falta

| Pieza | Estado |
|---|---|
| Productos, unidades, categorías, marcas, proveedores, costo estándar | En la API (`cat.*`) |
| Almacenes, mínimos y máximos por almacén, unidades móviles | En la API (`cat.almacen`, `cat.producto_almacen`) |
| Receta de consumo | En la API (`cat.servicio_insumo`) |
| Motivos de merma y ajuste | En la API (`cat.motivo`) |
| Órdenes, lote y consumo por orden | Solo propuesta SQL (`ven.*`, `inv.lote`, `inv.consumo_orden`) |
| Existencias, movimientos, compras, reservas, conteos, preparaciones, usos de reutilizables | **Faltan** |

El esquema de `ERP_SYSTEM/01_esquema.sql` ya tiene movimientos, existencias y conteos, pero usa otros nombres (`cat.productos`, `inv.almacenes`). Esta propuesta toma sus ideas y usa los nombres que implementa la API.

---

## 2. Diagramas ER

En los diagramas, `cat_`, `inv_`, `com_` y `ven_` representan el esquema (`inv_existencia` = `inv.existencia`).

### 2.1 Maestros y receta (ya existen en la API)

```mermaid
erDiagram
    cat_unidad_medida ||--o{ cat_producto : "compra y consumo"
    cat_proveedor |o--o{ cat_producto : "surte"
    cat_producto ||--o{ cat_producto_costo : "costo estandar"
    cat_producto ||--o{ cat_producto_almacen : "min y max"
    cat_almacen ||--o{ cat_producto_almacen : "configura"
    cat_unidad_movil |o--o| cat_almacen : "almacen movil"
    cat_servicio ||--o{ cat_servicio_insumo : "receta"
    cat_tipo_vehiculo ||--o{ cat_servicio_insumo : "por tamano"
    cat_modalidad_servicio |o--o{ cat_servicio_insumo : "variante"
    cat_producto ||--o{ cat_servicio_insumo : "insumo"

    cat_producto {
        bigint id PK
        string codigo UK
        bigint id_unidad_compra FK
        bigint id_unidad_consumo FK
        decimal factor_conversion
        boolean es_concentrado
        string dilucion_recomendada
        decimal stock_minimo
        decimal punto_reorden
        decimal stock_maximo
        boolean maneja_lote
        boolean maneja_caducidad
        boolean es_inventariable
        boolean es_reutilizable
        int vida_util_usos
    }
    cat_servicio_insumo {
        bigint id PK
        bigint id_servicio FK
        bigint id_tipo_vehiculo FK
        bigint id_modalidad FK "nulo aplica a ambas"
        bigint id_producto FK
        decimal cantidad "unidad de consumo o usos"
        string tipo_consumo "FIJO u OPCIONAL"
        decimal tolerancia_pct
        boolean registra_uso
        date vigente_desde
        date vigente_hasta
    }
    cat_almacen {
        bigint id PK
        string codigo UK
        string tipo "CENTRAL o MOVIL"
        bigint id_unidad_movil FK
        string frecuencia_conteo
    }
```

### 2.2 Compras, existencias y movimientos (nuevo)

```mermaid
erDiagram
    cat_proveedor ||--o{ com_orden_compra : "recibe pedido"
    com_orden_compra ||--|{ com_orden_compra_detalle : "pide"
    cat_producto ||--o{ com_orden_compra_detalle : "producto"
    com_orden_compra |o--o{ com_recepcion : "se surte en"
    cat_proveedor ||--o{ com_recepcion : "entrega"
    cat_almacen ||--o{ com_orden_compra : "destino"
    cat_almacen ||--o{ com_recepcion : "recibe"
    com_recepcion ||--|{ com_recepcion_detalle : "contiene"
    com_orden_compra_detalle |o--o{ com_recepcion_detalle : "surtido de"
    inv_lote |o--o{ com_recepcion_detalle : "ingresa lote"
    com_recepcion |o--o| inv_movimiento : "genera entrada"
    cat_producto ||--o{ inv_lote : "tiene"
    cat_almacen ||--o{ inv_existencia : "guarda"
    cat_producto ||--o{ inv_existencia : "saldo"
    inv_lote |o--o{ inv_existencia : "por lote"
    cat_producto ||--o| inv_costo_producto : "costo vigente"
    cat_almacen |o--o{ inv_movimiento : "origen o destino"
    cat_motivo |o--o{ inv_movimiento : "justifica"
    inv_movimiento ||--|{ inv_movimiento_detalle : "partidas"
    cat_producto ||--o{ inv_movimiento_detalle : "producto"
    inv_lote |o--o{ inv_movimiento_detalle : "lote"

    com_orden_compra {
        bigint id PK
        string folio UK
        bigint proveedor_id FK
        bigint almacen_id FK
        date fecha
        date fecha_prometida
        string estatus
    }
    com_orden_compra_detalle {
        bigint id PK
        bigint orden_compra_id FK
        bigint producto_id FK
        decimal cantidad_compra "unidad de compra"
        decimal precio_unitario "sin IVA"
        decimal factor_conversion "congelado"
    }
    com_recepcion {
        bigint id PK
        string folio UK
        bigint orden_compra_id FK
        bigint proveedor_id FK
        bigint comprobante_id FK "gas.comprobante_recibido"
        bigint almacen_id FK
        timestamp fecha
        string recibido_por
    }
    com_recepcion_detalle {
        bigint id PK
        bigint recepcion_id FK
        bigint orden_compra_detalle_id FK
        bigint producto_id FK
        bigint lote_id FK
        decimal cantidad_compra
        decimal cantidad_consumo
        decimal costo_unitario_consumo
    }
    inv_lote {
        bigint id PK
        bigint producto_id FK
        string numero
        date caducidad
        boolean bloqueado
    }
    inv_existencia {
        bigint id PK
        bigint almacen_id FK
        bigint producto_id FK
        bigint lote_id FK "opcional"
        decimal cantidad "unidad de consumo"
        timestamp actualizado_en
    }
    inv_costo_producto {
        bigint producto_id PK
        decimal costo_promedio
        decimal ultimo_costo
    }
    inv_movimiento {
        bigint id PK
        string folio UK
        string tipo
        timestamp fecha
        bigint almacen_origen_id FK
        bigint almacen_destino_id FK
        bigint motivo_id FK
        bigint empleado_id FK "dotacion o responsable"
        bigint recepcion_id FK
        bigint revierte_id FK "contramovimiento"
        string estatus "EN_TRANSITO APLICADO REVERTIDO"
        timestamp creado_en
        string creado_por
    }
    inv_movimiento_detalle {
        bigint id PK
        bigint movimiento_id FK
        bigint producto_id FK
        bigint lote_id FK
        bigint consumo_orden_id FK
        decimal cantidad "siempre positiva"
        decimal costo_unitario "congelado"
    }
```

### 2.3 Consumo por auto, conteos y control (nuevo)

```mermaid
erDiagram
    ven_orden_servicio ||--|{ ven_orden_detalle : "servicios del auto"
    cat_tipo_vehiculo ||--o{ ven_orden_servicio : "tamano"
    ven_orden_detalle ||--o{ inv_reserva : "aparta"
    ven_orden_detalle ||--o{ inv_consumo_orden : "consume"
    cat_servicio_insumo |o--o{ inv_consumo_orden : "receta aplicada"
    cat_producto ||--o{ inv_consumo_orden : "insumo"
    cat_almacen ||--o{ inv_consumo_orden : "sale de"
    inv_consumo_orden |o--o{ inv_movimiento_detalle : "salidas por lote"
    cat_motivo |o--o{ inv_consumo_orden : "retrabajo o extra"
    cat_almacen ||--o{ inv_reserva : "apartado en"
    cat_almacen ||--o{ inv_uso_reutilizable : "de donde"
    cat_producto ||--o{ inv_reserva : "insumo"
    cat_almacen ||--o{ inv_conteo : "se cuenta"
    inv_conteo ||--|{ inv_conteo_detalle : "renglones"
    cat_producto ||--o{ inv_conteo_detalle : "producto"
    inv_lote |o--o{ inv_conteo_detalle : "lote"
    inv_conteo |o--o{ inv_movimiento : "ajustes"
    cat_almacen ||--o{ inv_preparacion : "prepara"
    inv_lote |o--o{ inv_preparacion : "concentrado usado"
    cat_producto ||--o{ inv_preparacion : "concentrado"
    ven_orden_detalle ||--o{ inv_uso_reutilizable : "registra"
    cat_producto ||--o{ inv_uso_reutilizable : "articulo"

    ven_orden_servicio {
        bigint id PK
        string folio UK
        string origen "AGENCIA o PUBLICO"
        bigint cliente_id FK
        bigint modalidad_id FK
        bigint unidad_movil_id FK
        bigint tipo_vehiculo_id FK
        bigint estatus_id FK
    }
    ven_orden_detalle {
        bigint id PK
        bigint orden_id FK
        bigint servicio_id FK
        decimal cantidad
    }
    inv_reserva {
        bigint id PK
        bigint orden_detalle_id FK
        bigint producto_id FK
        bigint almacen_id FK
        decimal cantidad
        string estatus "ACTIVA CONSUMIDA LIBERADA"
    }
    inv_consumo_orden {
        bigint id PK
        bigint orden_detalle_id FK
        bigint producto_id FK
        bigint almacen_id FK
        bigint servicio_insumo_id FK "nulo si es extra"
        string origen "RECETA OPCIONAL EXTRA RETRABAJO"
        bigint motivo_id FK
        decimal cantidad_teorica
        decimal cantidad_real "opcional"
        decimal costo_unitario "congelado"
        decimal tolerancia_pct
    }
    inv_conteo {
        bigint id PK
        bigint almacen_id FK
        timestamp fecha_corte
        string estatus "ABIERTO CAPTURADO APLICADO"
        bigint responsable_id FK
        string aprobado_por
    }
    inv_conteo_detalle {
        bigint id PK
        bigint conteo_id FK
        bigint producto_id FK
        bigint lote_id FK
        decimal cantidad_sistema "foto al corte"
        decimal cantidad_contada
        decimal costo_unitario
    }
    inv_preparacion {
        bigint id PK
        bigint almacen_id FK
        bigint producto_id FK
        bigint lote_id FK
        decimal concentrado_ml
        string dilucion
        decimal solucion_litros
        bigint empleado_id FK
        timestamp fecha
    }
    inv_uso_reutilizable {
        bigint id PK
        bigint orden_detalle_id FK
        bigint producto_id FK
        bigint almacen_id FK
        int usos
        decimal costo_por_uso
    }
```

---

## 3. Flujo del descuento de inventario

| Momento de la orden | Efecto en inventario |
|---|---|
| `REG` Registrada | Se calcula la receta y se crea `inv.reserva`. No baja existencia |
| `PRO` En proceso | Sin descuento; el operario puede confirmar opcionales |
| `TER` Terminada (pasó calidad) | **Descuento:** `inv.consumo_orden` + movimiento `SALIDA_CONSUMO`; la reserva pasa a `CONSUMIDA`; se registran usos de reutilizables |
| `RET` Retrabajo | El gasto adicional se captura como consumo `RETRABAJO`, con motivo |
| `CAN` Cancelada (desde `REG` o `REC`) | La reserva pasa a `LIBERADA` |
| Venta al público | Sigue las mismas reglas, con `origen = PUBLICO` |

El catálogo dice "al cerrar la orden"; aquí se fija ese cierre en `TER`.

### 3.1 Tipos de movimiento

| Tipo | Origen | Destino | Motivo obligatorio |
|---|:-:|:-:|:-:|
| `SALDO_INICIAL` | — | ✔ | — |
| `ENTRADA_COMPRA` | — | ✔ | — |
| `DEVOLUCION_PROVEEDOR` | ✔ | — | ✔ |
| `TRASPASO` | ✔ | ✔ | — |
| `SALIDA_CONSUMO` | ✔ | — | — |
| `SALIDA_DOTACION` (EPP y artículos fuera de receta) | ✔ | — | — |
| `MERMA` | ✔ | — | ✔ |
| `AJUSTE_ENTRADA` / `AJUSTE_SALIDA` | según signo | según signo | ✔ |

### 3.2 Reglas de integridad

1. `inv.existencia` solo cambia por un movimiento, en la misma transacción. Se puede reconstruir sumando movimientos.
2. Los movimientos aplicados no se editan ni se borran; se corrigen con un contramovimiento (`revierte_id`).
3. Un consumo se genera una sola vez: el cierre repetido de una orden no duplica la salida (índice único por detalle, producto y origen `RECETA`).
4. Lote por FEFO; un lote caducado o bloqueado no se puede consumir. Si el consumo toma dos lotes, hay un consumo y dos partidas de movimiento.
5. En `EN_SITIO` sale del almacén de la unidad móvil asignada.
6. Preparar una dilución **no** descuenta inventario: es bitácora. Si descontara, el concentrado saldría dos veces. Lo que se tire de una solución preparada se registra como `MERMA`, convertido a concentrado.
7. Los productos con `es_inventariable = false` no generan existencia; van directo a gasto.
8. `existencia` es única por almacén, producto y lote, tratando el lote nulo como un valor (`UNIQUE NULLS NOT DISTINCT`, PostgreSQL 15+).
9. Concurrencia: bloquear o versionar la fila de existencia para que dos órdenes no descuenten el mismo saldo.

---

## 4. Cálculos

### 4.1 Conversión y costo de entrada

```
cantidad_consumo       = cantidad_compra × factor_conversion
costo_unitario_consumo = precio_compra_sin_IVA_acreditable / factor_conversion

costo_promedio_nuevo = (existencia × costo_promedio + entrada × costo_entrada)
                       / (existencia + entrada)
```

Si la existencia es cero o negativa, el promedio nuevo es el costo de la entrada. El promedio es por producto (un traspaso no lo cambia).

Ejemplo: 5,000 mL a $0.045 + 20,000 mL a $0.048 → **$0.0474 por mL**.

### 4.2 Receta aplicable y consumo teórico

1. Tomar las líneas del servicio y tipo de vehículo vigentes en la fecha de la orden.
2. Si existen líneas para la modalidad, usar la receta de esa modalidad; si no, la genérica (ver decisión 1 en §6).
3. Excluir las `OPCIONAL` no confirmadas.
4. `consumo_teorico = cantidad_receta × cantidad_del_detalle`
5. Si `registra_uso`, la cantidad son usos y va a `inv.uso_reutilizable`.

En un paquete, cada servicio es un detalle y su consumo se suma.

### 4.3 Dilución

Tomando `1:N` como 1 parte de concentrado por N partes de agua (confirmar contra la ficha de cada fabricante):

```
solucion    = concentrado × (1 + N)
concentrado = solucion / (1 + N)
```

50 mL de espuma a 1:20 rinden 1.05 L de solución.

### 4.4 Costo de insumos por auto

```
costo_auto = Σ (consumo × costo_unitario)                        consumibles
           + Σ (usos × costo_pieza / vida_util_usos)             reutilizables
```

`consumo` es la cantidad real si se capturó y, si no, la teórica.

**Ejemplo: lavado exterior express, sedán.** Las cantidades vienen del catálogo; **los precios son supuestos**.

| Insumo | Consumo | Costo unitario | Importe |
|---|---:|---:|---:|
| Espuma activa (garrafa 20 L, $900) | 50 mL | $0.045 | $2.25 |
| Shampoo pH neutro (garrafa 20 L, $700) | 20 mL | $0.035 | $0.70 |
| Abrillantador de llantas (garrafa 20 L, $1,200) | 25 mL | $0.060 | $1.50 |
| Microfibra (paquete 12, $300; 100 usos) | 2 usos | $0.25 | $0.50 |
| **Total** | | | **$4.95** |

No incluye agua, energía, mano de obra ni indirectos.

### 4.5 Consumo de una jornada

10 compactos, 15 sedanes, 8 SUV y 5 pickups, solo lavado express:

| Insumo | CMP | SED | SUV | PKP | Total teórico |
|---|---:|---:|---:|---:|---:|
| Espuma (mL) | 400 | 750 | 480 | 350 | **1,980** |
| Shampoo (mL) | 150 | 300 | 200 | 150 | **800** |
| Abrillantador (mL) | 200 | 375 | 240 | 175 | **990** |
| Microfibra (usos) | 20 | 30 | 24 | 15 | **89** |

### 4.6 Desviación contra conteo físico

```
consumo_real = inicial + entradas + traspasos_recibidos
             - traspasos_enviados - mermas_registradas - otras_salidas - conteo_final

desviacion_pct = (consumo_real - consumo_teorico) / consumo_teorico × 100
```

Si en esa jornada el conteo arroja un consumo real de 2,350 mL de espuma contra 1,980 teóricos, la desviación es **+18.7 %**. Con tolerancia de 15 % se marca para investigar (sobredosis, fuga, derrame, receta mal calibrada u órdenes sin registrar). El ajuste de 370 mL se aplica con motivo.

### 4.7 Disponibilidad y reabasto

```
disponible          = existencia_no_caducada - reservas_activas
autos_posibles      = mínimo, entre los insumos de la receta, de ENTERO(disponible / cantidad_receta)
punto_reorden       = consumo_diario_promedio × días_de_entrega + stock_de_seguridad
sugerido_compra     = TECHO((stock_maximo - disponible - en_camino) / factor_conversion)
dias_de_cobertura   = disponible / consumo_diario_promedio
```

El sugerido se calcula cuando `disponible + en_camino ≤ punto_reorden`. En un móvil genera un traspaso en lugar de una compra.

### 4.8 Reutilizables

```
piezas_por_reponer = ENTERO(usos_acumulados_sin_reponer / vida_util_usos)
```

La baja real se registra como `MERMA` con motivo de desgaste. Su costo ya se asignó a los autos por uso; en contabilidad no debe cargarse otra vez como costo del servicio.

---

## 5. Indicadores y pantallas

| Indicador | Fórmula |
|---|---|
| Costo de insumos por auto | Σ costo de consumo / autos terminados |
| mL por auto, por producto y tamaño | consumo real / autos |
| Desviación de consumo | §4.6, por almacén y producto |
| Merma | valor de mermas / valor consumido |
| Rendimiento por garrafa | autos atendidos / garrafas consumidas |
| Margen por servicio | precio − (insumos + mano de obra + destajo + indirectos + traslado) |

| Pantalla | Contenido |
|---|---|
| `/inventory` | Existencias y disponibles, alertas, lotes por caducar |
| `/inventory` (acciones) | Traspaso, merma, dotación, preparación de dilución |
| Conteo físico | Captura a ciegas, diferencias, aprobación |
| `/purchases` | Orden de compra, recepción con lote y caducidad |
| Cierre de orden | Opcionales y consumo extra |
| `/controlCosts` | Costo por auto y desviación |

---

## 6. Decisiones por confirmar

| # | Decisión | Recomendación |
|:-:|---|---|
| 1 | El catálogo dice que la receta por modalidad sustituye a la genérica. Línea por línea no permite **quitar** un insumo en sitio, porque la cantidad debe ser mayor que cero | Si hay receta de modalidad, reemplaza completa a la genérica |
| 2 | ¿Bloquear el cierre si no hay existencia? | No bloquear un auto ya lavado: permitir saldo negativo temporal con alerta, sin lote, y regularizar antes del siguiente conteo |
| 3 | La API permite `metodo_costeo = ULTIMO`, que no figura entre los métodos fiscales citados en §1.1 | Valuar con `PROMEDIO`; dejar el último costo solo como referencia |
| 4 | `ven.orden_servicio` propuesta exige cliente, pero se conserva la venta al público | Agregar `origen` y permitir cliente nulo cuando sea `PUBLICO` |
| 5 | `inv.consumo_orden` propuesta tiene un solo `lote_id` | Quitarlo; el lote vive en las partidas del movimiento |
| 6 | Frecuencia de conteo | Químicos semanal; móviles diario o semanal; resto mensual |

## 7. Orden de construcción

1. Existencias, movimientos, lotes y saldo inicial.
2. Compras y recepción.
3. Traspasos, mermas y conteo físico.
4. Órdenes con reserva y descuento por receta.
5. Reutilizables, diluciones, reabasto e indicadores.

Antes de fijar estándares, medir de 10 a 20 servicios por tipo de vehículo y modalidad.

---

## 8. Auditoría y monitoreo

No se crea un servicio de logs aparte. La API ya tiene bitácora (`seg.bitacora`, `AuditTrail`), Serilog y métricas Prometheus en `/metrics`.

| Tablas | Columnas de auditoría | `seg.bitacora` |
|---|---|:-:|
| `com.orden_compra` y detalle, `inv.conteo` y detalle, `inv.lote`, `inv.reserva` | `creado_en/por`, `modificado_en/por`, versión | Altas y cambios |
| `inv.movimiento`, `inv.consumo_orden` | Las anteriores | Solo cambios (estatus, cantidad real) |
| `com.recepcion` y detalle, `inv.movimiento_detalle`, `inv.preparacion`, `inv.uso_reutilizable` | `creado_en/por` (no se editan) | No |
| `inv.existencia`, `inv.costo_producto` | `modificado_en` | No: se reconstruyen desde los movimientos |

- La historia del inventario son los movimientos: no se editan ni se borran.
- La bitácora se escribe en la misma transacción que el cambio y no se depura con los logs.
- Grafana (con Prometheus y, si se quieren logs centralizados, Loki) sirve para fallas y rendimiento. No sustituye la auditoría.
- Las alertas de negocio (stock bajo, caducidad, desviación, saldo negativo) viven en el ERP.

La especificación para desarrollo está en `Especificacion_Backend_Inventario.md`.
