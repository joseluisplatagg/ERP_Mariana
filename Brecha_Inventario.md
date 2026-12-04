# Inventario: brecha contra la especificación

**Fecha:** 03-dic-2026
**Comparado:** `Especificacion_Backend_Inventario.md` (v2.1, entregas A a E) contra la API en el commit `be96bf6` y las pantallas de este front (compras y primeras pestañas se probaron con `de4f0a6`; traspasos y conteo, con `be96bf6`).

La API implementa las rutas de la sección 7 de la especificación. La brecha principal está en el **front**; lo que falta en el backend son datos y consultas para usarlo bien, y el módulo de Ventas.

## 1. Cobertura por función

| Función | Ruta de la API | Front |
|---|---|---|
| Existencias por almacén y lote | `GET /stock` | `/inventory`, Existencias |
| Lotes: consulta, bloqueo y caducidad | `GET /lots`, `PUT /lots/{id}` | `/inventory`, Lotes |
| Kárdex; saldo inicial, salida, merma, ajuste | `GET`, `POST /stock-movements` | `/inventory`, Movimientos |
| Reversa de movimiento | `POST /stock-movements/{id}/reverse` | `/inventory`, Movimientos |
| Alertas de pendiente y reorden | `GET /stock/alerts` | `/inventory`, Alertas |
| Compras: borrador, edición, recepción, cancelación | `/purchases` | `/purchases`, `/purchasesHistory` |
| Sugerido de compra, cobertura, piezas por reponer | `GET /stock/replenishment` | **Falta** |
| Autos posibles | `GET /stock/capacity` | **Falta** |
| Traspasos, con recepción parcial | `/transfers` | `/inventory`, Traspasos |
| Conteo físico a ciegas | `/stock-counts` | `/inventory`, Conteo físico |
| Consumo por auto y desviación | `GET /consumption`, `/consumption/deviation` | **Falta** |
| Extra, retrabajo, reintento, reproceso, cantidad real | `/consumption/...` | **Falta** (ver 3.1) |
| Diluciones | `POST /dilutions` | **Falta** |
| Costo por auto | `GET /costs/per-vehicle` | **Falta** (sesión 11) |

## 2. Lo que debe construir o ajustar el backend

| # | Falta | Efecto hoy en el front |
|:-:|---|---|
| 1 | `StockMovementResponse` sin nombres: almacén, producto, motivo, empleado | Se cargan los catálogos completos; sin `productos.ver` o `catalogos.ver` se ven ids o un error |
| 2 | Filtro por compra (`purchaseId` u `originId`) en `GET /stock-movements`, o el folio del movimiento en `PurchaseResponse` | El detalle de la compra recorre el kárdex desde el día de la recepción |
| 3 | `purchaseId` o `canBeReversed` en el movimiento | El front deduce cuándo mostrar "Revertir"; la API puede rechazarlo |
| 4 | Unidades de consumo y de compra (abreviatura) en existencias, compras y alertas | Se cruzan con productos y unidades |
| 5 | `GET /stock`: filtros de caducado y bloqueado, búsqueda por texto, saldo agregado por producto y valor total | No hay total de inventario valuado |
| 6 | `GET /dilutions` | Solo se puede registrar; la bitácora no se consulta |
| 7 | Consulta de eventos fallidos (`inv.evento_fallido`) | No hay forma de saber desde pantalla qué documento reprocesar |
| 8 | Compra: carga de XML, validación de deducibilidad y comprobante adjunto (desglose, sección 6.1) | Solo se captura el folio fiscal (UUID) a mano |
| 9 | Compra: recepción parcial y devolución a proveedor como movimiento propio | Fuera de la versión 2.1; la devolución se captura como salida o merma |
| 10 | `TransferResponse` sin nombre del empleado (solo `employeeId`) | El detalle del traspaso no lo muestra |
| 11 | `GET /stock-counts` devuelve todos los renglones de cada conteo y no tiene folio ni filtro por fecha | La lista pesa más de lo necesario y el conteo se identifica por su id |
| 12 | `PUT /stock-counts/{id}/lines` no permite quitar un renglón agregado por error | Hay que dejarlo contado en 0 o cancelar el conteo |
| 13 | La respuesta del conteo no dice si el usuario actual puede aplicarlo | El botón se muestra a quien capturó y la API lo rechaza con su mensaje |

Los puntos 8 y 9 no están en la especificación 2.1: el 8 viene del desglose y el 9 quedó pospuesto.

## 3. Dependencias y decisiones

1. **No hay módulo de Ventas.** El consumo automático por orden o venta no se dispara, y según `docs/inventario-decisiones.md` (C1) el consumo extra y el reproceso responden que Ventas no está disponible. No lo probé desde este front.
2. **Cuentas por pagar** no recibe todavía las compras (`PurchaseReceivedEvent` sin consumidor, decisión B4).
3. **Roles.** Supervisor ve, recibe, cancela, edita, revierte y aplica conteos, pero no registra compras, movimientos ni traspasos, ni abre o captura conteos (`inventario.crear`). Como quien captura no puede aplicar, un conteo necesita al menos dos usuarios. Lavador no ve inventario.
4. **Reglas sin aprobar por el cliente:** todo `docs/inventario-decisiones.md` de la API.
5. **Reglas configurables** (sección `Inventory` de la API, commit `be96bf6`). Pueden agregar rechazos según configuración: cancelar una compra recibida, saldo inicial con movimientos, recepción parcial de traspasos o faltante de conteo ya gastado. El front muestra el mensaje de la API. Se probó con los valores del repositorio. La API tiene además cambios locales sin commit fuera del módulo de inventario; no se probaron.

## 4. Datos que deben existir antes de usarlo

- Almacén central con código `ALM-CEN`, y al menos otro almacén para traspasar.
- Productos inventariables con unidad de compra, unidad de consumo y factor correctos; marcar lote y caducidad donde aplique.
- Proveedores.
- Motivos de tipo `MERMA` y `AJUSTE_INVENTARIO`.
- Dos usuarios para el conteo: uno con `inventario.crear` que capture y otro con `inventario.editar` que aplique.

## 5. Orden sugerido para lo que falta en el front

1. Reabasto y autos posibles.
2. Diluciones.
3. Consumo, desviación y costo por auto, cuando exista Ventas.
