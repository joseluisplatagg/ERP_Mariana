# Especificación Backend: timbrado, cobranza, gastos y cuentas por pagar

**Fecha:** 04-dic-2026
**Estado:** propuesta de contratos. **Nada de lo descrito en las secciones 3 a 5 existe en la API.**
**Revisado en la API:** commit `4603a92` (módulo `Billing`).
**Desarrolla:** los pasos 5 y 7 de [Instrucciones por módulo](Instrucciones_Backend_Por_Modulo.md), cuyas reglas para todos los módulos siguen aplicando.
**SQL de referencia:** [bd/04_gas_expenses.sql](bd/04_gas_expenses.sql) y [bd/06_fac_ampliacion.sql](bd/06_fac_ampliacion.sql), con los cambios indicados aquí.
**Requisitos fiscales:** todo lo que dice SAT, CFDI, REP o deducibilidad viene del [desglose](Desglose_Contable_Fiscal_Nomina_Pantallas_BD.md) o del SQL de diseño. No se verificó en fuente oficial: **confirmar con el contador y el PAC**.

---

## 1. Qué hay hoy

| Pieza | Estado |
|---|---|
| Series (`/invoice-series`) | Listar, crear, activar e inactivar. Conectado en `/invoices` |
| Facturas (`/invoices`) | Borrador, edición, emisión y cancelación. Conectado |
| Notas de crédito (`/credit-notes`) | Alta sobre factura emitida, listado y cancelación. Conectado |
| Timbrado, XML, PDF, cancelación ante el SAT | **No existe.** "Emitir" cambia el estatus y guarda un UUID que se teclea |
| Cobros, saldos, antigüedad, complemento de pago | **No existe** |
| Gastos, comprobantes recibidos, pagos a proveedores | **No existe.** `/accountPerPay` solo lista compras recibidas (`GET /purchases?status=RECIBIDA`) |
| `PurchaseReceivedEvent` y `PurchaseCancelledEvent` | Definidos en `SharedKernel`; Expenses todavía no existe para recibirlos |
| Permisos `gastos.*` | Sembrados en roles base; `PermissionCatalog` no tiene la clase `Gastos` |

---

## 2. Ajustes a la facturación existente

| # | Cambio | Qué pasa hoy |
|:-:|---|---|
| 1 | Dar `servicios.ver` y `productos.ver` a Contador y Finanzas, o un endpoint de conceptos facturables con `facturacion.ver` | **Probado:** el Contador abre Nueva factura pero no puede elegir partida (403). De los roles base, Ventas crea pero no edita ni emite |
| 2 | Devolver `vatRate` y `withholdingRate` en cada partida | Solo vienen importes; el front deduce la tasa para editar el borrador |
| 3 | `version` en facturas y 409 al editar, emitir o cancelar | La última escritura gana |
| 4 | `idempotencyKey` al crear factura y nota | Un reintento crea otro documento y gasta folio |
| 5 | Devolver `clientName`, creado por, emitido por y cancelado por | El front cruza contra `/clients`, que pide `ventas.ver` |
| 6 | Filtros `from` y `to` en día de negocio (America/Mexico_City) | Filtran por día UTC: lo emitido por la tarde cae en el día siguiente |
| 7 | Filtros por serie, folio y UUID | No hay |
| 8 | Validar `saleId` contra `ISalesDirectory` | Se acepta cualquier número; la pantalla no lo ofrece |
| 9 | Motivo al cancelar una nota de crédito | `DELETE /credit-notes/{id}` no lo recibe |
| 10 | IVA de la nota calculado desde las partidas acreditadas | Subtotal e IVA son libres; solo se valida no rebasar el total |

---

## 3. Qué falta para timbrar

### 3.1 Datos

| Dato | Estado |
|---|---|
| Emisor: RFC, razón social, régimen, C.P. | Hay catálogo `companies`; la factura no guarda qué empresa emite |
| Receptor: RFC, nombre, régimen, C.P., uso de CFDI | En `clients`; **copiarlos a la factura al emitir** |
| Método (PUE/PPD) y forma de pago, condiciones, vencimiento | El cliente tiene valores por defecto y días de crédito; la factura no los guarda |
| Por partida: clave de producto o servicio, clave de unidad, objeto de impuesto, tasas | Servicios tienen las tres claves. **Productos no tienen clave de producto del SAT.** La factura no copia ninguna |
| Moneda, tipo de cambio, lugar de expedición, relación entre CFDI | No existen |
| Fiscal: estatus del timbre, UUID, fecha, XML, PDF, error del PAC | Solo `uuid` |
| Público en general (`XAXX010101000`) y factura global | No existen; ver [ventas](Especificacion_Backend_Ventas.md) |

### 3.2 Contratos propuestos

| Método y ruta | Permiso | Qué hace |
|---|---|---|
| `GET /invoices/{id}/stamp-check` | `facturacion.ver` | Lista lo que falta: `{ ready, issues: [{ field, message }] }` |
| `POST /invoices/{id}/stamp` `{ idempotencyKey, version }` | `facturacion.editar` | Valida, emite y timbra con el PAC |
| `GET /invoices/{id}/xml`, `GET /invoices/{id}/pdf` | `facturacion.ver` | Archivos |
| `POST /invoices/{id}/cancel` `{ satReason, substituteUuid?, reason, idempotencyKey }` | `facturacion.eliminar` | Solicita la cancelación; el estatus refleja la respuesta |
| `GET /invoices/{id}/fiscal-status` | `facturacion.ver` | Consulta al PAC y actualiza |
| `PATCH /invoices/{id}/fiscal-uuid` `{ uuid, reason }` | `facturacion.editar` | Ligar un timbre hecho por fuera. Hoy es imposible después de emitir |
| `POST /credit-notes/{id}/stamp` y equivalentes | `facturacion.editar` | La nota también se timbra |

### 3.3 Reglas

- PAC detrás de una interfaz, con implementación falsa para desarrollo y pruebas, y ambiente de pruebas separado del productivo.
- Un fallo del PAC deja la factura en borrador sin gastar folio fiscal. Ante tiempo de espera agotado, consultar antes de reintentar.
- Credenciales y certificados fuera del repositorio y de los registros.
- Una factura timbrada no se cancela solo en el sistema: hoy `DELETE /invoices/{id}` lo permite.

### 3.4 Decisiones

PAC y costo; quién resguarda certificados; almacenamiento de XML y PDF; consolidación por orden o periodo; si se permite emitir sin timbrar una vez que haya PAC.

---

## 4. Cobranza (`fac`)

### 4.1 Cambios a `bd/06`

| Falta | Consecuencia |
|---|---|
| `llave_idempotencia` en `pago_cliente` | Un reintento registra el cobro dos veces |
| `estatus`, motivo y datos de cancelación | No se puede reversar sin borrar |
| `version` o bloqueo de la factura al aplicar | Dos cobros simultáneos rebasan el saldo |
| `fac.facturas.vence_el` | No hay antigüedad de saldos |
| En `pago_aplicacion`: parcialidad, saldo anterior y saldo insoluto | No se puede armar ni reimprimir el complemento |
| Estatus, XML y error del REP | Solo existe `uuid_rep` |
| `retencion_iva`, o confirmar que no aplica | Solo hay `retencion_isr` |

**Riesgo de doble resta.** El total de la factura ya descuenta las retenciones de sus partidas (`Total = Subtotal + Impuestos − Retenciones`). Si además `pago_aplicacion.retencion_isr` reduce el saldo, la misma retención se resta dos veces. Decidir con el contador **dónde se registra**.

### 4.2 Reglas

- Saldo = total − notas de crédito vigentes − aplicaciones vigentes (más retención del pago, según 4.1).
- Solo se aplica a facturas emitidas del mismo cliente y sin exceder el saldo.
- La suma aplicada no excede el pago; el sobrante queda como saldo a favor (anticipo).
- No se cancela una factura con cobros vigentes.
- Factura PPD: cada cobro requiere complemento de pago; el desglose pone como límite el día 5 del mes siguiente (por confirmar).
- Publicar `CustomerPaymentRegisteredEvent`; implementar `IBillingDirectory` (saldo y vencido por cliente).

### 4.3 Endpoints

| Método y ruta | Permiso |
|---|---|
| `GET /receivables?clientId&overdueOnly&asOf&page&pageSize` → factura, vencimiento, total, acreditado, cobrado, saldo, días vencidos | `ingresos.ver` |
| `GET /receivables/aging?asOf` → por cliente: por vencer, 1–30, 31–60, 61–90, más de 90; límite de crédito y bloqueo | `ingresos.ver` |
| `GET /customer-payments`, `GET /customer-payments/{id}` | `ingresos.ver` |
| `POST /customer-payments` `{ clientId, date, paymentForm, amount, bankAccountId?, reference?, applications: [{ invoiceId, amount, isrWithholding }], idempotencyKey }` | `ingresos.crear` |
| `POST /customer-payments/{id}/applications` (aplicar saldo a favor) | `ingresos.editar` |
| `POST /customer-payments/{id}/cancel` `{ reason, idempotencyKey }` | `ingresos.eliminar` |
| `POST /customer-payments/{id}/stamp`, `GET …/xml`, `GET …/pdf` | `ingresos.editar` |

Errores sugeridos: `AMOUNT_EXCEEDS_BALANCE`, `APPLICATIONS_EXCEED_PAYMENT`, `INVOICE_NOT_ISSUED`, `INVOICE_OF_OTHER_CLIENT`, `PAYMENT_ALREADY_STAMPED`.

`cuenta_bancaria_id` apunta a `fin.cuenta_bancaria` ([bd/05](bd/05_fin_finance.sql)), que tampoco existe: permitirlo vacío hasta Finance.

---

## 5. Gastos y cuentas por pagar (`gas`)

### 5.1 Cambios a `bd/04`

| Falta | Consecuencia |
|---|---|
| `centro_costo` (sucursal o unidad móvil) en el comprobante | No se sabe qué convenio gana dinero |
| `estatus`, motivo y datos de cancelación en comprobante y pago | No se puede corregir sin borrar; `PurchaseCancelledEvent` no tiene efecto |
| `llave_idempotencia`, `creado_en` y bitácora en `pago` | Pagos duplicados y sin fecha de captura |
| `version` o bloqueo del comprobante | Dos pagos simultáneos rebasan el saldo |
| `vence_el` al venir de una compra | Calcularlo con `creditDays` del proveedor |
| Auditoría y permisos en `categoria` | Sin historial |
| Índice de origen que excluya cancelados | Una compra recapturada no podría volver a generar su cuenta |

**Hueco en la deducibilidad.** Las restricciones revisan `forma_pago` del comprobante. En una factura PPD esa forma es `99` y el efectivo aparece hasta el pago: hay que **volver a evaluar al registrar cada pago** y marcar el gasto como no deducible con motivo.

### 5.2 Reglas

- Saldo = total − pagos vigentes. Pagos parciales sin exceder el saldo.
- Deducible exige UUID. Efectivo mayor a $2,000 y combustible en efectivo no son deducibles (criterio del desglose; por confirmar). El límite debe ser parámetro con vigencia, no una constante.
- El contador puede marcar no deducible con motivo; volver a deducible exige cumplir las reglas.
- `PurchaseReceivedEvent` crea una sola cuenta por pagar (receptor idempotente, `origen_tipo = COMPRA`); `PurchaseCancelledEvent` la cancela, o la deja en revisión si ya tiene pagos.
- Las compras recibidas antes del módulo necesitan un reproceso.
- Importación de XML: dato no confiable (límite de tamaño, sin entidades externas); rechazar UUID repetido o receptor distinto al de la empresa.
- Registrar un pago **no mueve dinero**: solo anota un pago hecho por fuera. La pantalla no debe sugerir una transferencia.

### 5.3 Endpoints

| Método y ruta | Permiso |
|---|---|
| `GET`, `POST /expense-categories`; `PUT /expense-categories/{id}` | `gastos.ver`, `crear`, `editar` |
| `GET /received-documents?supplierId&categoryId&status&deductible&from&to&search&page&pageSize`, `GET /received-documents/{id}` | `gastos.ver` |
| `POST /received-documents`, `PUT /received-documents/{id}` | `gastos.crear`, `editar` |
| `POST /received-documents/import-xml` (devuelve una vista previa; no guarda) | `gastos.crear` |
| `POST /received-documents/{id}/deductibility` `{ deductible, reason, version }` | `gastos.editar` |
| `POST /received-documents/{id}/cancel` | `gastos.eliminar` |
| `GET /accounts-payable?supplierId&overdueOnly&asOf&page&pageSize` y `/aging` | `gastos.ver` |
| `POST /expense-payments` `{ documentId, date, amount, paymentForm, bankAccountId?, reference?, idempotencyKey }` | `gastos.crear` |
| `POST /expense-payments/{id}/cancel` `{ reason, idempotencyKey }` | `gastos.eliminar` |

Además: constantes `PermissionCatalog.Gastos` e `Ingresos`, rutas en `seg.modulos` y revisar la matriz (hoy Contador tiene solo `ver` en gastos e ingresos).

---

## 6. Orden sugerido

1. Ajustes 1 a 4 de la sección 2.
2. Gastos y cuentas por pagar (no depende del PAC).
3. Datos fiscales de 3.1 y cobranza sin complemento.
4. PAC: timbrado, cancelación y complemento de pago.

## 7. Aceptación

- No se aplica ni se paga más que el saldo, tampoco con dos peticiones simultáneas.
- Repetir un envío con la misma llave no duplica.
- Una compra recibida genera una sola cuenta por pagar y su cancelación la deshace.
- Un fallo del PAC deja la factura en borrador.
- Pruebas de 401 y 403 por endpoint; `ApiContractTests` y `PermissionCatalogTests` en verde.

## 8. Pantallas que lo esperan

`/invoices` (timbrar, XML, PDF), `/receivables`, `/expenses` y `/accountPerPay` (saldos, vencimientos y registro de pagos). `/receivables` y `/expenses` no se crearon en el front.
