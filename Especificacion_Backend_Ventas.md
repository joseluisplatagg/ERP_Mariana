# Especificación Backend: venta al público y caja (Sales A)

**Fecha:** 03-dic-2026
**Estado:** propuesta de contratos. **Nada de esto existe todavía en la API.**
**Revisado en la API:** commit `4603a92`.
**Desarrolla:** el paso 2 de [Instrucciones por módulo](Instrucciones_Backend_Por_Modulo.md), cuyas reglas para todos los módulos siguen aplicando.
**SQL de referencia:** [bd/02_ven_sales.sql](bd/02_ven_sales.sql), tablas `ven.caja_turno`, `ven.venta`, `ven.venta_detalle`, `ven.venta_pago`, con los cambios de la sección 2.

---

## 1. Qué hay hoy

| Pieza | Estado en la API |
|---|---|
| Módulo `Sales`, endpoints de venta o caja | **No existen.** `SalesControllers.cs` de Catalogs solo tiene paquetes, precios y clientes |
| Eventos `PublicSaleCompletedEvent` y `PublicSaleCancelledEvent` | Definidos en `SharedKernel`; Inventory ya los recibe; nadie los publica |
| `ISalesDirectory` | Definida; sin implementación (Inventory responde `SALES_NOT_AVAILABLE`) |
| `PermissionCatalog.Ventas` | Solo `Ver`. La semilla ya asigna `ventas` a los roles base |
| `fac.facturas.SaleId` | Existe, sin llave foránea |

Hoy `/sales` usa API real para tamaños, servicios, precios, impuestos y `POST /services/check-selection`. Al confirmar **no guarda**: arma un folio provisional en el navegador y el ticket lo advierte. `/salesHistory` muestra mantenimiento.

---

## 2. Cambios propuestos al modelo

Lo que a `bd/02` le falta para cumplir las reglas de esta especificación:

| Falta | Consecuencia si no se agrega |
|---|---|
| Llave de idempotencia en venta, movimiento y cierre | Un doble clic o un reintento cobra dos veces |
| Si la lista de precios incluía IVA, y los importes por renglón | La venta no se puede reimprimir ni facturar igual |
| Movimientos de caja (ingresos, retiros, devoluciones) | El corte no cuadra cuando se retira efectivo o se cancela una venta de un turno cerrado |
| `servicio_realizado` al cancelar | No se puede publicar `PublicSaleCancelledEvent` |
| Datos fiscales del receptor | Hoy el front captura RFC y razón social y se pierden |
| Efectivo esperado guardado al cerrar | El corte cerrado habría que recalcularlo |
| Consecutivo de folio | Dos ventas simultáneas podrían repetirlo |

Escrito como SQL de referencia (se modela con entidades y migraciones EF):

```sql
ALTER TABLE ven.caja_turno
    ADD efectivo_esperado numeric(14,2),
    ADD observaciones     varchar(500),
    ADD cerrado_por       varchar(256);

ALTER TABLE ven.venta
    ADD llave_idempotencia varchar(80)  NOT NULL UNIQUE,
    ADD fecha              date         NOT NULL,          -- día de negocio, America/Mexico_City
    ADD requiere_factura   boolean      NOT NULL DEFAULT false,
    ADD receptor_rfc       varchar(13),
    ADD receptor_nombre    varchar(250),
    ADD receptor_regimen   varchar(3),
    ADD receptor_cp        char(5),
    ADD receptor_uso_cfdi  varchar(4),
    ADD receptor_correo    varchar(256),
    ADD servicio_realizado boolean,
    ADD cancelado_en       timestamptz,
    ADD cancelado_por      varchar(256);
CREATE INDEX ix_venta_fecha ON ven.venta (fecha);
CREATE INDEX ix_venta_turno ON ven.venta (caja_turno_id);

ALTER TABLE ven.venta_detalle
    ADD precio_incluye_iva     boolean       NOT NULL,
    ADD linea_lista_precios_id bigint        NOT NULL,     -- cat, sin llave foránea
    ADD subtotal               numeric(14,2) NOT NULL,
    ADD iva                    numeric(14,2) NOT NULL,
    ADD total                  numeric(14,2) NOT NULL;

ALTER TABLE ven.venta_pago
    ADD recibido numeric(14,2);                            -- solo efectivo; cambio = recibido - importe

CREATE TABLE ven.caja_movimiento (
    id                 bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    caja_turno_id      bigint        NOT NULL REFERENCES ven.caja_turno(id),
    tipo               varchar(10)   NOT NULL CHECK (tipo IN ('INGRESO','RETIRO','DEVOLUCION')),
    forma_pago         char(2)       NOT NULL,
    importe            numeric(14,2) NOT NULL CHECK (importe > 0),
    venta_id           bigint        REFERENCES ven.venta(id),
    motivo             varchar(300)  NOT NULL,
    llave_idempotencia varchar(80)   NOT NULL,
    creado_en          timestamptz   NOT NULL DEFAULT now(),
    creado_por         varchar(256)  NOT NULL
);

CREATE TABLE ven.folio_consecutivo (
    serie  varchar(10) PRIMARY KEY,
    ultimo bigint      NOT NULL
);
```

---

## 3. Reglas

### 3.1 Venta

1. Sin turno abierto del usuario no hay venta.
2. La venta nace `PAGADA`, completa y en una sola transacción: encabezado, renglones, pagos y folio. No hay borrador.
3. El **servidor** toma precio, tasa, descripción y si el precio incluye IVA. El front solo manda servicio, cantidad, descuento y tamaño.
4. Precio: `PriceService` sin cliente (lista general) con modalidad `INSTALACION` y la fecha del día. Sin precio no se vende.
5. Con `clientId`, aplica el convenio vigente del cliente y, si no, la lista general. El front aún no lo envía.
6. Validar lo mismo que `check-selection` (adicionales, incompatibilidades, equipo disponible), que el servicio admita instalación y que el tamaño esté publicado.
7. Cantidad entera mayor que 0; un servicio no se repite en dos renglones.
8. La suma de `payments[].amount` es **igual** al total. `received` solo en efectivo y mayor o igual al importe.
9. `expectedTotal` es lo que vio el cajero. Si difiere del total calculado: `PriceChanged`, sin guardar. Nunca se usa como precio.
10. Descuento: no negativo, en los mismos términos que el precio (con o sin IVA). Si el precio neto queda bajo `minimumPrice`, se rechaza (`DiscountBelowMinimum`) salvo `ventas.eliminar` (**por confirmar** quién autoriza).
11. Folio consecutivo del servidor, sin repetir con ventas simultáneas. Formato propuesto `V-2026-000001` (**por confirmar**).
12. La misma `idempotencyKey` con el mismo contenido devuelve la venta ya creada; con contenido distinto, 409.

### 3.2 Cálculo (por renglón)

Es el mismo de `src/components/pages/Sales/totals.js`, más el descuento. Redondeo a centavos **alejándose de cero** (`MidpointRounding.AwayFromZero`).

```
importe = redondeo(precio × cantidad) − descuento
si el precio incluye IVA:
    iva      = redondeo(importe − importe / (1 + tasa))
    subtotal = importe − iva
si no:
    subtotal = importe
    iva      = redondeo(importe × tasa)
total = subtotal + iva
```

El encabezado suma los renglones; `descuento` es informativo (el `subtotal` ya lo restó). Ejemplo: $150.00 con IVA incluido × 2 → subtotal 258.62, IVA 41.38, total 300.00.

### 3.3 Cancelación

1. Motivo obligatorio e indicar `servicePerformed`. No se borra nada.
2. No se cancela dos veces ni una venta con `factura_id` (`SaleAlreadyInvoiced`).
3. Cada pago genera un movimiento `DEVOLUCION` por su forma de pago, en el turno de la venta si sigue abierto; si no, en el turno abierto de quien cancela. Sin turno disponible: `NoOpenCashShift`. Un turno cerrado no cambia.
4. La devolución a tarjeta o transferencia solo se **registra**; el sistema no mueve dinero.

### 3.4 Caja

1. Un turno abierto por usuario (índice `ux_caja_abierta`).
2. Por forma de pago: `esperado = ventas del turno (incluidas las canceladas) + ingresos − retiros − devoluciones`. En efectivo se suma además el fondo inicial.
3. Ingresos y retiros son solo en efectivo, con motivo. No se retira más que el efectivo esperado.
4. Cerrar guarda contado, esperado y `diferencia = contado − esperado`. Cerrado no admite ventas ni movimientos ni se reabre.
5. Venta y cierre bloquean el turno, para que ninguna venta entre después del corte.
6. Cada quien abre, opera y cierra **su** turno. Cerrar el de otra persona requiere `ventas.editar`.

### 3.5 Datos para CFDI

- `invoiceData` ausente: venta a público en general, candidata a **CFDI global** mientras no tenga `factura_id`.
- `invoiceData` presente: `rfc`, `name`, `taxRegime`, `postalCode`, `cfdiUse` obligatorios; `email` opcional. Régimen y uso se validan contra `sat-keys`. El RFC genérico `XAXX010101000` no se acepta aquí.
- Se pueden agregar o corregir mientras la venta esté `PAGADA` y sin factura.
- Campos exigidos por CFDI 4.0, plazo para pedir factura, periodicidad del global y forma de pago admitida: **por confirmar** con el contador.

---

## 4. API

Rutas bajo `/api/v1`, con `APIResponse`, `PagedResponse<T>`, `ProblemDetails` y `[Authorize]`.

| Método y ruta | Uso | Permiso |
|---|---|---|
| `GET /cash-shifts/current` | Turno abierto del usuario con su resumen; `data: null` si no hay | `ventas.ver` |
| `GET /cash-shifts` (`user`, `status`, `from`, `to`, `page`, `pageSize`) | Historial de cortes | `ventas.ver` |
| `GET /cash-shifts/{id}` | Turno, resumen por forma de pago y movimientos | `ventas.ver` |
| `POST /cash-shifts` | Abrir | `ventas.crear` |
| `POST /cash-shifts/{id}/movements` | Ingreso o retiro | `ventas.crear` |
| `POST /cash-shifts/{id}/close` | Corte | `ventas.crear` (propio) o `ventas.editar` |
| `POST /public-sales` | Crear venta pagada; responde 201 | `ventas.crear` |
| `GET /public-sales` (`from`, `to`, `folio`, `status`, `cashShiftId`, `paymentForm`, `requiresInvoice`, `invoiced`, `createdBy`, `page`, `pageSize`) | Historial, de la más reciente a la más antigua | `ventas.ver` |
| `GET /public-sales/{id}` | Detalle para reimprimir | `ventas.ver` |
| `POST /public-sales/{id}/cancel` | Cancelar con motivo | `ventas.editar` |
| `PUT /public-sales/{id}/invoice-data` | Agregar o corregir datos fiscales | `ventas.editar` |

`from` y `to` son días de negocio (`yyyy-MM-dd`), inclusivos.

Ya existen y se reutilizan: `GET /sat-keys?catalog=FORMA_PAGO|REGIMEN_FISCAL|USO_CFDI`, `GET /companies` (encabezado del ticket), `GET /price-lists/resolve`, `POST /services/check-selection`.

Formas de pago aceptadas al cobrar (configurable): `01` efectivo, `03` transferencia, `04` crédito, `28` débito.

### 4.1 Caja

```jsonc
// POST /cash-shifts
{ "openingFloat": 500.00 }

// POST /cash-shifts/{id}/movements
{ "type": "RETIRO", "amount": 1000.00, "reason": "Depósito al banco", "idempotencyKey": "uuid" }

// POST /cash-shifts/{id}/close
{ "countedCash": 1795.00, "notes": null, "version": 7, "idempotencyKey": "uuid" }

// Respuesta (data) de GET current, GET {id}, abrir, mover y cerrar
{
  "id": 12, "user": "cajera@ejemplo.com", "status": "ABIERTO",   // ABIERTO | CERRADO
  "openedAt": "2026-12-03T15:00:00Z", "closedAt": null, "closedBy": null,
  "openingFloat": 500.00, "expectedCash": 1800.00, "countedCash": null, "difference": null,
  "salesCount": 8, "cancelledCount": 1,
  "totals": [
    { "paymentForm": "01", "sales": 2600.00, "income": 0, "withdrawals": 1000.00, "refunds": 300.00, "expected": 1800.00 }
  ],
  "movements": [
    { "id": 3, "type": "RETIRO", "paymentForm": "01", "amount": 1000.00, "reason": "Depósito al banco",
      "saleId": null, "saleFolio": null, "createdAt": "2026-12-03T18:00:00Z", "createdBy": "cajera@ejemplo.com" }
  ],
  "notes": null, "version": 7
}
```

`expectedCash` de la `01` incluye el fondo: 500 + 2600 − 1000 − 300 = 1800.

### 4.2 Venta

```jsonc
// POST /public-sales
{
  "idempotencyKey": "uuid",
  "vehicleTypeId": 2,
  "clientId": null,
  "lines": [ { "serviceId": 5, "quantity": 2, "discount": 0 } ],
  "payments": [ { "paymentForm": "01", "amount": 300.00, "received": 500.00, "reference": null } ],
  "expectedTotal": 300.00,
  "invoiceData": null
  // o { "rfc": "...", "name": "...", "taxRegime": "612", "postalCode": "64000", "cfdiUse": "G03", "email": null }
}

// Respuesta (data); la misma forma en detalle, cancelación y datos fiscales
{
  "id": 41, "folio": "V-2026-000041", "date": "2026-12-03", "createdAt": "2026-12-03T17:20:00Z",
  "createdBy": "cajera@ejemplo.com", "cashShiftId": 12, "status": "PAGADA",   // PAGADA | CANCELADA
  "clientId": null, "vehicleTypeId": 2, "vehicleTypeName": "Sedán",
  "subtotal": 258.62, "discount": 0, "vat": 41.38, "total": 300.00,
  "lines": [
    { "id": 77, "serviceId": 5, "description": "Lavado exterior", "quantity": 2, "unitPrice": 150.00,
      "priceIncludesVat": true, "discount": 0, "vatRate": 0.16, "subtotal": 258.62, "vat": 41.38, "total": 300.00 }
  ],
  "payments": [ { "paymentForm": "01", "amount": 300.00, "received": 500.00, "change": 200.00, "reference": null } ],
  "invoiceData": null, "invoiceId": null,
  "cancellation": null,   // { "reason", "servicePerformed", "cancelledAt", "cancelledBy" }
  "version": 1
}
```

El listado devuelve por renglón: `id`, `folio`, `date`, `createdAt`, `createdBy`, `cashShiftId`, `status`, `total`, `paymentForms[]`, `requiresInvoice`, `invoiceId`.

```jsonc
// POST /public-sales/{id}/cancel
{ "reason": "Cliente canceló", "servicePerformed": false, "version": 1, "idempotencyKey": "uuid" }

// PUT /public-sales/{id}/invoice-data
{ "invoiceData": { "rfc": "...", "name": "...", "taxRegime": "...", "postalCode": "...", "cfdiUse": "..." }, "version": 1 }
```

### 4.3 Errores

Validación de forma: 400 con `errors` por campo. Inexistente: 404. Versión vieja o llave reutilizada: 409. Reglas de negocio: 422 con `errorCode`:

`NoOpenCashShift`, `CashShiftAlreadyOpen`, `CashShiftIsClosed`, `CashShiftBelongsToAnotherUser`, `InsufficientCash`, `PriceNotFound`, `PriceChanged`, `VehicleTypeIsNotPublished`, `ServiceNotSellable`, `InvalidServiceSelection`, `DiscountBelowMinimum`, `DiscountExceedsAmount`, `PaymentsDoNotMatchTotal`, `PaymentFormNotAllowed`, `ReceivedLessThanAmount`, `SaleAlreadyCancelled`, `SaleAlreadyInvoiced`.

Los textos van en `.resx` y `.en.resx`; el front muestra el mensaje de la API.

---

## 5. Integración con otros módulos

| Pieza | Trabajo |
|---|---|
| `ICatalogDirectory` (o `ICatalogPricing`) | Hoy no expone precio ni impuesto. Agregar: cotizar servicios para un tamaño, modalidad, cliente y fecha (descripción, precio, mínimo, si incluye IVA, tasa, id de línea de lista); revisar la selección; validar claves SAT; nombre del tamaño |
| `PublicSaleCompletedEvent` | Publicar **después** de confirmar la transacción: venta, folio, día de negocio, tamaño y renglones (`id` del detalle, servicio, cantidad) |
| `PublicSaleCancelledEvent` | Publicar después de cancelar: venta, motivo, `ServicePerformed` |
| `ISalesDirectory` | Implementar `FindPublicSaleAsync`; `FindServiceOrderAsync` devuelve `null` hasta Sales B |
| `PermissionCatalog.Ventas` | Agregar `Crear`, `Editar`, `Eliminar`. Con la semilla actual, Ventas crea y edita; Supervisor edita pero **no** vende ni abre caja; confirmar |
| `seg.modulos` | Registrar la ruta `/sales` del módulo `ventas` con una migración |
| Bitácora | `AuditTrail.SaveAsync`, como en Billing |

Generar con:

```powershell
dotnet new erp-module -n Sales --entity CashShift --schema ven --permission ventas
```

Un fallo del receptor de un evento no revierte la venta; Inventory ya registra sus fallos para reproceso.

**Queda para Billing (sesión 8):** `CreateInvoiceCommand` exige `ClientId`, y un particular no está en el catálogo de clientes. Para facturar ventas faltan: receptor tomado de la venta, CFDI global, marcar `factura_id` al emitir, liberarlo al cancelar y consultar las ventas por facturar.

---

## 6. Pruebas de aceptación

| # | Caso | Resultado |
|:-:|---|---|
| 1 | Vender sin turno | `NoOpenCashShift` |
| 2 | Abrir dos turnos con el mismo usuario | `CashShiftAlreadyOpen` |
| 3 | Venta con `expectedTotal` alterado | `PriceChanged`; no se guarda |
| 4 | Cambiar la lista de precios después de vender | La venta no cambia |
| 5 | Dos ventas simultáneas | Folios distintos |
| 6 | Repetir la misma `idempotencyKey` | Una sola venta |
| 7 | Pagos que no suman el total | `PaymentsDoNotMatchTotal` |
| 8 | Efectivo, tarjeta y pago mixto | Cada forma cuadra en el resumen |
| 9 | Fondo 500, venta 300 en efectivo, retiro 200, contado 600 | Esperado 600, diferencia 0 |
| 10 | Cancelar en el mismo turno | Venta conservada, devolución, esperado vuelve al anterior |
| 11 | Cancelar una venta de un turno cerrado | Devolución en el turno abierto; el corte cerrado no cambia |
| 12 | Cerrar mientras entra una venta | La venta queda en el corte o se rechaza |
| 13 | Venta completada y cancelada sin servicio | Inventory consume y luego revierte |
| 14 | Cálculo con IVA incluido y sin incluir, con descuento | Igual que la sección 3.2 |
| 15 | Sin sesión y sin permiso | 401 y 403 |

---

## 7. Front pendiente (cuando exista la API)

1. `src/api/sales.js` sobre `apiClient`.
2. `/sales`: exigir turno abierto; paso de cobro (forma de pago, mixto, efectivo recibido y cambio, referencia); `idempotencyKey` por intento; folio y ticket desde la respuesta; datos fiscales completos.
3. Pantalla de caja `/cashRegister`: apertura, ingresos y retiros, corte con efectivo contado y diferencia, cortes anteriores. Agregar en `permissions.js` y en el menú.
4. `/salesHistory`: filtros, paginación, detalle, reimpresión y cancelación con motivo.
5. Ocultar acciones según `ventas.crear` y `ventas.editar`.

---

## 8. Decisiones por confirmar

| Pregunta | Propuesta | Quién |
|---|---|---|
| ¿Quién autoriza un descuento bajo el mínimo? | `ventas.eliminar`, hasta definir un permiso de gerente | Dirección |
| ¿Quién cancela una venta? | `ventas.editar` (hoy Ventas y Supervisor) | Dirección |
| ¿El Supervisor abre caja y vende? | No, con la semilla actual | Dirección |
| ¿El cajero ve el esperado antes de contar? | Sí; la alternativa es corte a ciegas | Dirección |
| ¿Se imprime ticket del corte? | Sí, desde el front | Dirección |
| Formato y serie del folio | `V-año-######` | Dirección |
| Varias sucursales o cajas físicas | Hoy el turno es solo por usuario | Dirección |
| Requisitos de CFDI nominativo y global | Sección 3.5 | Contador |
