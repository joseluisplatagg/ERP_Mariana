# Especificación Backend: órdenes de servicio (Sales B)

**Fecha:** 04-dic-2026
**Estado:** propuesta de contratos. **Ningún endpoint de órdenes existe en la API.**
**Revisado en la API:** `main` en `4603a92` y la rama `claude/sales-module-eb7643` en `3adbd2f`.
**Base:** sección 6.2 del [desglose](Desglose_Contable_Fiscal_Nomina_Pantallas_BD.md) y [bd/02_ven_sales.sql](bd/02_ven_sales.sql), fase B, con los cambios de la sección 2.
Siguen aplicando las reglas para todos los módulos de [Instrucciones por módulo](Instrucciones_Backend_Por_Modulo.md).

---

## 1. Qué hay hoy

| Pieza | Estado |
|---|---|
| Endpoints de órdenes, inspección o tablero | **No existen** en ninguna rama |
| Módulo `Sales` (venta al público y caja) | Solo en la rama `claude/sales-module-eb7643`, **sin integrar a `main`**. Debe integrarse antes: las órdenes van en ese módulo |
| `ISalesDirectory.FindServiceOrderAsync` | En esa rama devuelve `null` |
| `ServiceOrderFinishedEvent` | Definido; Inventory ya lo consume; nadie lo publica |
| `ICatalogPricing` (en la rama) | Cotiza servicios con convenio y revisa la selección, pero **sin sucursal ni unidad móvil** |
| Catálogos que usa una orden | Existen: clientes, sucursales, contactos, modalidades, tamaños, servicios, paquetes, listas y `GET /price-lists/resolve`, `POST /services/check-selection`, bahías, unidades móviles, empleados, `order-statuses`, `reasons`, `checklist-items`, `damage-types` |
| Guardado de archivos (fotos, firma) | **No vi** soporte en la API |
| Permisos de órdenes | **No existen** |

## 2. Cambios propuestos al modelo (`bd/02`, fase B)

| Falta | Consecuencia si no se agrega |
|---|---|
| Lote de alta y llave de idempotencia | Un reintento duplica las órdenes de todo el lote |
| Día de negocio y versión | No hay fecha para la receta ni control de ediciones simultáneas |
| Si el precio incluía IVA, importes y línea de lista por renglón | La orden no se puede facturar igual que se cotizó |
| Inspección con encabezado | `orden_inspeccion` repite `firmado_por` por punto, no guarda la firma, ni "sin novedad", ni varios daños o fotos |
| Contacto que autoriza | No queda quién de la agencia pidió el trabajo |

```sql
CREATE TABLE ven.orden_lote (
    id                 bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    llave_idempotencia varchar(80)  NOT NULL UNIQUE,
    creado_en          timestamptz  NOT NULL DEFAULT now(),
    creado_por         varchar(256) NOT NULL
);

ALTER TABLE ven.orden_servicio
    ADD lote_id     bigint NOT NULL REFERENCES ven.orden_lote(id),
    ADD fecha       date   NOT NULL,                 -- día de negocio
    ADD contacto_id bigint,                          -- cat, sin llave foránea
    ADD observaciones varchar(500);

ALTER TABLE ven.orden_detalle
    ADD precio_incluye_iva     boolean       NOT NULL,
    ADD linea_lista_precios_id bigint        NOT NULL,
    ADD subtotal               numeric(14,2) NOT NULL,
    ADD iva                    numeric(14,2) NOT NULL,
    ADD total                  numeric(14,2) NOT NULL;

DROP TABLE ven.orden_inspeccion;

CREATE TABLE ven.archivo (
    id           uuid PRIMARY KEY,
    nombre       varchar(200) NOT NULL,
    tipo         varchar(100) NOT NULL,
    bytes        integer      NOT NULL,
    ruta         varchar(500) NOT NULL,              -- almacenamiento privado
    creado_en    timestamptz  NOT NULL DEFAULT now(),
    creado_por   varchar(256) NOT NULL
);

CREATE TABLE ven.orden_inspeccion (
    id          bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    orden_id    bigint       NOT NULL REFERENCES ven.orden_servicio(id),
    momento     varchar(7)   NOT NULL CHECK (momento IN ('ENTRADA','SALIDA')),
    firmado_por varchar(200) NOT NULL,
    firma_id    uuid         NOT NULL REFERENCES ven.archivo(id),
    creado_en   timestamptz  NOT NULL DEFAULT now(),
    creado_por  varchar(256) NOT NULL,
    UNIQUE (orden_id, momento)
);

CREATE TABLE ven.orden_inspeccion_punto (
    id                bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    inspeccion_id     bigint      NOT NULL REFERENCES ven.orden_inspeccion(id),
    checklist_item_id bigint      NOT NULL,
    resultado         varchar(5)  NOT NULL CHECK (resultado IN ('OK','DANIO')),
    tipo_danio_id     bigint,
    observacion       varchar(500),
    UNIQUE (inspeccion_id, checklist_item_id),
    CHECK (resultado <> 'DANIO' OR tipo_danio_id IS NOT NULL)
);

CREATE TABLE ven.orden_inspeccion_foto (
    punto_id   bigint NOT NULL REFERENCES ven.orden_inspeccion_punto(id),
    archivo_id uuid   NOT NULL REFERENCES ven.archivo(id),
    PRIMARY KEY (punto_id, archivo_id)
);
```

## 3. Reglas

### 3.1 Alta por lote

1. Una orden por unidad. El lote se guarda completo o nada.
2. El **servidor** toma precio, descripción, tasa, si incluye IVA y minutos estándar. Quedan copiados en el renglón y no cambian con el catálogo.
3. Precio: convenio vigente del cliente y, si no, lista general, con la modalidad y la fecha. Sin precio no se registra.
4. `expectedUnitTotal` es lo que vio quien captura; si difiere: `PriceChanged`.
5. Validar lo de `check-selection` incluyendo sucursal y unidad móvil. En sitio ambas son obligatorias.
6. Cliente activo; sucursal y contacto del cliente; contacto con `authorizesOrders`; orden de compra si `requiresPurchaseOrder`.
7. VIN de 17 caracteres sin I, O ni Q (**por confirmar** si se admiten unidades sin VIN). Sin repetir en el lote ni en otra orden abierta.
8. Folio consecutivo del servidor, propuesto `OS-2026-000001`.
9. Cálculo por renglón igual que la sección 3.2 de la [especificación de ventas](Especificacion_Backend_Ventas.md). Descuento bajo el mínimo requiere autorización y guarda `autorizado_por`.

### 3.2 Operarios

- Por renglón. Si hay operarios, los porcentajes suman 100 y no se repite empleado.
- Empleado activo y contratado en la fecha, y que trabaje en la modalidad.
- Editables hasta antes de `TER`. Después solo con permiso de corrección y motivo (afectan destajo).

### 3.3 Estatus

Las transiciones salen de `cat.estatus_orden.siguientes`; cada una agrega un renglón a `orden_estatus_log`.

| De → a | Condición | Efecto |
|---|---|---|
| alta → `REG` | Reglas 3.1 | |
| `REG` → `REC` | Inspección `ENTRADA` completa y firmada | La hace el guardado de la inspección |
| `REC` → `PRO` | Cada renglón con operarios | Marca `inicio` |
| `PRO` → `CAL` | | Marca `fin` |
| `CAL` → `RET` | Motivo tipo `RETRABAJO` | |
| `RET` → `CAL` | | El insumo extra se captura en `POST /consumption/extra` |
| `CAL` → `TER` | | Publica `ServiceOrderFinishedEvent`, una sola vez |
| `TER` → `ENT` | Inspección `SALIDA` completa y firmada | La hace el guardado de la inspección |
| `ENT` → `FAC` | Solo Billing al timbrar | Guarda `factura_id`; al cancelar la factura vuelve a `ENT` |
| `REG` o `REC` → `CAN` | Motivo tipo `CANCELACION` | No se borra nada |

Inspección completa: todos los puntos activos del checklist con resultado; foto en los que tienen `requiresPhoto` y en todo daño; nombre y firma. Una inspección guardada no se edita.

Cancelar después de `REC` no lo permite el catálogo actual (**por confirmar** si hace falta).

### 3.4 Bahías

- Una bahía admite hasta `capacity` órdenes en `REC`, `PRO`, `CAL` o `RET`: `BayIsFull`.
- En instalaciones, bahía sin sucursal de cliente; en sitio, de la sucursal de la orden.
- La bahía se libera al pasar a `TER` o `CAN`.

## 4. API

Rutas bajo `/api/v1`, con `APIResponse`, `PagedResponse<T>`, `ProblemDetails` y `[Authorize]`.

| Método y ruta | Uso | Permiso propuesto |
|---|---|---|
| `POST /service-orders/batch` | Alta de 1 a 100 unidades; 201 | `ordenes.crear` |
| `GET /service-orders` (`status`, `clientId`, `branchId`, `modalityId`, `bayId`, `from`, `to`, `search` por folio/VIN/placas, `lotId`, `page`, `pageSize`) | Listado | `ordenes.ver` |
| `GET /service-orders/{id}` | Detalle con renglones, operarios, bitácora e inspecciones | `ordenes.ver` |
| `PUT /service-orders/{id}` | Datos y renglones, solo en `REG` | `ordenes.editar` |
| `PUT /service-orders/{id}/bay` | Asignar o quitar bahía | `ordenes.operar` |
| `PUT /service-orders/{id}/lines/{lineId}/operators` | Reemplaza el reparto | `ordenes.editar` |
| `POST /service-orders/{id}/status` | Cambiar estatus (`PRO`, `CAL`, `RET`, `TER`, `CAN`) | `ordenes.operar`; `CAN` pide `ordenes.eliminar` |
| `PUT /service-orders/{id}/inspections/{moment}` | Guarda `ENTRADA` o `SALIDA` y cambia el estatus | `ordenes.operar` |
| `POST /service-orders/files` (multipart) | Sube foto o firma; devuelve `id` | `ordenes.operar` |
| `GET /service-orders/files/{id}` | Descarga autenticada | `ordenes.ver` |
| `GET /service-orders/board` (`modalityId`, `branchId`) | Órdenes abiertas por estatus y ocupación de bahías | `ordenes.ver` |

Permisos: se proponen `ordenes.ver`, `.crear`, `.editar`, `.operar` y `.eliminar` para que el lavador opere sin ver ventas ni caja. Alternativa más corta: reutilizar `ventas.*`. Registrar `/orders` en `seg.modulos`.

Archivos: JPEG, PNG o WebP; máximo 5 MB; validar el contenido, no solo la extensión; almacenamiento privado; sin URL pública. Quien opera necesita además leer `checklist-items`, `damage-types` y `order-statuses` (`catalogos.ver`).

### 4.1 Cuerpos

```jsonc
// POST /service-orders/batch
{
  "idempotencyKey": "uuid",
  "clientId": 3, "branchId": 7, "contactId": 11,
  "modalityCode": "INSTALACION", "mobileUnitId": null, "bayId": 2,
  "vehicleTypeId": 2, "purchaseOrder": "OC-123", "notes": null,
  "units": [ { "vin": "3N1AB7AP0KY000001", "plates": "ABC1234", "fleetNumber": "U-01", "expectedUnitTotal": 300.00 } ],
  "lines": [
    { "serviceId": 5, "packageId": null, "quantity": 1, "discount": 0,
      "operators": [ { "employeeId": 4, "percent": 60 }, { "employeeId": 9, "percent": 40 } ] }
  ]
}
// Respuesta: { "lotId": 15, "orders": [ <detalle> ] }
// La bahía solo se asigna si cabe todo el lote; si no, BayIsFull.

// Detalle (data); misma forma en cambios de estatus e inspección
{
  "id": 81, "folio": "OS-2026-000081", "lotId": 15, "date": "2026-12-04", "status": "REG",
  "clientId": 3, "branchId": 7, "contactId": 11, "modalityId": 1, "mobileUnitId": null, "bayId": 2,
  "vehicleTypeId": 2, "vin": "3N1AB7AP0KY000001", "plates": "ABC1234", "fleetNumber": "U-01", "purchaseOrder": "OC-123",
  "subtotal": 258.62, "discount": 0, "vat": 41.38, "total": 300.00,
  "lines": [ { "id": 130, "serviceId": 5, "packageId": null, "description": "Lavado exterior", "quantity": 1,
               "unitPrice": 300.00, "priceIncludesVat": true, "discount": 0, "vatRate": 0.16,
               "subtotal": 258.62, "vat": 41.38, "total": 300.00, "standardMinutes": 40,
               "operators": [ { "employeeId": 4, "employeeName": "…", "percent": 60, "startedAt": null, "finishedAt": null } ] } ],
  "statusLog": [ { "status": "REG", "reasonId": null, "at": "2026-12-04T15:00:00Z", "by": "…" } ],
  "inspections": [], "nextStatuses": ["REC", "CAN"], "invoiceId": null, "version": 1
}

// POST /service-orders/{id}/status
{ "status": "RET", "reasonId": 6, "version": 4 }

// PUT /service-orders/{id}/inspections/ENTRADA
{
  "signerName": "…", "signatureFileId": "uuid", "version": 1,
  "items": [ { "checklistItemId": 1, "result": "DANIO", "damageTypeId": 1, "note": "Puerta derecha", "photoFileIds": ["uuid"] } ]
}

// GET /service-orders/board
{
  "columns": [ { "status": "PRO", "orders": [ { "id": 81, "folio": "…", "vin": "…", "plates": "…", "clientName": "…",
                 "bayId": 2, "statusSince": "…", "elapsedMinutes": 25, "standardMinutes": 40, "version": 3 } ] } ],
  "bays": [ { "id": 2, "name": "…", "capacity": 2, "occupied": 1 } ]
}
```

### 4.2 Errores

400 por forma, 404 inexistente, 409 versión vieja o llave reutilizada, 422 con `errorCode`:

`PriceNotFound`, `PriceChanged`, `InvalidServiceSelection`, `PurchaseOrderRequired`, `ContactCannotAuthorize`, `DuplicateVin`, `VinHasOpenOrder`, `BayIsFull`, `BayNotAllowed`, `OperatorsMustAddUp`, `OperatorNotAvailable`, `InvalidStatusTransition`, `ReasonRequired`, `OperatorsRequired`, `InspectionIncomplete`, `InspectionAlreadySaved`, `OrderNotEditable`, `OrderAlreadyInvoiced`, `DiscountBelowMinimum`, `FileNotAllowed`.

## 5. Integración

| Pieza | Trabajo |
|---|---|
| `ICatalogPricing` | Agregar sucursal y unidad móvil a la revisión; cotizar paquetes; minutos estándar |
| `ICatalogDirectory` | Contacto y requisitos del cliente, bahía, motivo, checklist, transiciones de estatus |
| `ISalesDirectory.FindServiceOrderAsync` | Implementarlo; `IsFinished` desde `TER` |
| `ServiceOrderFinishedEvent` | Publicar después de confirmar la transacción |
| Cancelación de orden | Hoy no hay evento; no hace falta mientras solo se cancele antes de `PRO` |
| Billing (sesión 8) | Facturar órdenes en `ENT`, consolidar por periodo, marcar y liberar `factura_id`. Hoy `fac.facturas` solo tiene `SaleId` |
| Nómina (sesión 9) | Consultar renglones terminados con operarios para el destajo |

## 6. Pruebas de aceptación

| # | Caso | Resultado |
|:-:|---|---|
| 1 | Lote de 3 VIN | 3 órdenes en `REG`, un lote, folios distintos |
| 2 | Un VIN inválido en el lote | No se crea ninguna |
| 3 | Repetir la llave | No se duplica |
| 4 | Cambiar la lista de precios después | La orden no cambia |
| 5 | Cliente con orden de compra obligatoria, sin ella | `PurchaseOrderRequired` |
| 6 | Reparto de 60 + 30 | `OperatorsMustAddUp` |
| 7 | `REG` → `PRO` | `InvalidStatusTransition` |
| 8 | Recepción sin foto en punto que la exige | `InspectionIncomplete`; sigue en `REG` |
| 9 | Recorrido `REG`→`REC`→`PRO`→`CAL`→`RET`→`CAL`→`TER`→`ENT` | Bitácora completa y un solo consumo en Inventory |
| 10 | Exceder la capacidad de la bahía | `BayIsFull` |
| 11 | Cancelar en `REC` con motivo / en `PRO` | Cancela / `InvalidStatusTransition` |
| 12 | Descargar una foto sin sesión | 401 |

## 7. Front: lo hecho y lo pendiente

Hecho (solo consulta catálogos, **no guarda**): `/orders` (lote, cotización, revisión de reglas, operarios), `/orders/inspection` (checklist, daños, fotos y firma) y `/orders/board` (estatus y bahías).

Cuando exista la API:

1. `src/api/serviceOrders.js` sobre `apiClient`; subida de archivos multipart (hoy `apiClient` solo envía JSON).
2. Habilitar "Registrar órdenes" con `idempotencyKey`; contacto que autoriza, observaciones, paquetes y descuentos.
3. Listado y detalle de órdenes.
4. Pasar la inspección a `/orders/$id/inspection`; reducir las fotos antes de subir; conservar lo capturado si falla la red.
5. Tablero con órdenes, bahías ocupadas, tiempos y cambios de estatus.
6. Permisos `ordenes.*` en `src/access/permissions.js`.

## 8. Decisiones por confirmar

| Pregunta | Propuesta | Quién |
|---|---|---|
| ¿Permisos propios `ordenes.*` o `ventas.*`? | Propios | Dirección |
| ¿Se cancela una orden ya en proceso? | No | Dirección |
| ¿Unidades sin VIN (particulares)? | VIN obligatorio solo para agencias | Dirección |
| ¿La firma en pantalla basta como evidencia ante la agencia? | Por confirmar | Dirección / abogado |
| ¿Cuánto se conservan fotos y firmas, y qué aviso de privacidad aplica? | Por confirmar | Abogado |
| ¿Quién autoriza un precio bajo el mínimo? | El mismo permiso que en ventas | Dirección |
