# Instrucciones para backend: facturación, timbrado, cobranza y gastos

**Fecha:** 04-dic-2026
**Para:** quien desarrolle en la API .NET (`C:\ProyectosPersonales\Proyectos\Back\REST API\.NET\MonoliticModulares\WS-02-ERP-SYSTEM_11_2026`).
**Base revisada:** `main`, commit `4603a92`.
**Detalle de contratos:** [Especificación de cobranza y gastos](Especificacion_Backend_Cobranza_Gastos.md). Este documento dice **qué hacer y en qué orden**; si difieren, rigen los contratos de la especificación.
**Reglas generales y receta de módulo nuevo:** [Instrucciones por módulo](Instrucciones_Backend_Por_Modulo.md).

---

## 1. Resumen

| Entrega | Contenido | Prioridad | Depende de | Estado |
|:-:|---|:-:|---|---|
| A | Permisos de Contador y Finanzas | Urgente | — | Hecha en `fix/roles-lectura-partidas` (commit `91fc337`); **falta mezclar y migrar** |
| B | Ajustes a `Billing` | Alta | — | Pendiente |
| C | Módulo `Expenses`: gastos y cuentas por pagar | Alta | — | Pendiente |
| D | Datos fiscales y cobranza | Alta | B | Pendiente. Requiere decisión sobre retenciones |
| E | PAC: timbrado, cancelación y complemento de pago | Alta | B, D | Pendiente. **Requiere elegir PAC** |

El front ya tiene `/invoices` conectada a lo que existe. `/accountPerPay` solo lista compras recibidas. `/receivables` y `/expenses` no existen todavía.

---

## 2. Antes de empezar

- Revisar `git status` y `git worktree list`. Al 04-dic-2026 había ramas sin mezclar: `claude/sales-module-eb7643` (módulo de ventas; también toca `PermissionCatalog` y migraciones de Login), `claude/nifty-mclaren-9425b9` (Catalogs), `feat/nomina-calculo` y `fix/roles-lectura-partidas`. Acordar el orden de mezcla antes de crear más migraciones de Login.
- Trabajar cada entrega en su rama.
- Respetar las reglas comunes: sin consultas ni llaves foráneas entre módulos, importes `decimal`, fechas con hora en UTC, nada se borra (se cancela con motivo), bitácora y listados paginados.
- Los archivos de [`bd/`](bd) son diseño de referencia: se modelan como entidades y migraciones EF.
- **No ejecutar timbrados ni pagos reales.** Usar un PAC falso o su ambiente de pruebas.
- Lo fiscal (SAT, CFDI, complemento de pago, deducibilidad) **no se verificó en fuente oficial**: confirmarlo con el contador y el PAC.

---

## 3. Entrega A: permisos de Contador y Finanzas

**Problema (comprobado en `4603a92`):** el Contador abre una factura nueva y no puede elegir partidas: `GET /services` y `GET /products` responden 403.

**Resultado:** resuelto en el commit `91fc337` con la migración `BillingItemReadPermissions`, sin push ni mezcla a `main`. La sesión que lo hizo reporta 210 de 210 pruebas en verde y la actualización probada en una base desechable. **Pendiente:** mezclar la rama, correr `--migrate` en la base habitual y comprobar en `/invoices` con un usuario Contador. El mismo commit regenera el script DDL de Login, que además incorpora `PayrollModuleRoute` e `InventoryModuleRoute`.

Lo realizado:

1. Dar `servicios.ver` y `productos.ver` a los roles base Contador y Finanzas.
2. Migración en Login que funcione sobre base vacía y sobre la actual (ver `BillingCancelPermission`).
3. Actualizar `06_seed_roles_base.sql`, `database/esquema/02_ddl_seguridad_login.sql`, `docs/propuesta-roles-base.md` y `BaseRoleTests`.

**Listo cuando:** un usuario Contador lista servicios y productos.

---

## 4. Entrega B: ajustes a `Billing`

- [ ] Devolver `vatRate` y `withholdingRate` en cada partida de `InvoiceResponse`.
- [ ] `version` en facturas; 409 `CONCURRENCY_CONFLICT` al editar, emitir o cancelar.
- [ ] `idempotencyKey` al crear factura y nota de crédito, para no gastar folios al reintentar.
- [ ] Devolver `clientName` y quién creó, emitió y canceló.
- [ ] Filtros `from` y `to` por día de negocio (America/Mexico_City); hoy filtran por día UTC.
- [ ] Filtros por serie, folio y UUID.
- [ ] `PATCH /invoices/{id}/fiscal-uuid` `{ uuid, reason }`: hoy el UUID solo puede mandarse al emitir.
- [ ] Motivo obligatorio al cancelar una nota de crédito.
- [ ] Validar `saleId` con `ISalesDirectory` (cuando exista el módulo de ventas).
- [ ] IVA de la nota de crédito calculado desde lo acreditado; hoy subtotal e IVA son libres.

**Compatibilidad:** el front manda hoy `reason` como parámetro al cancelar facturas, `uuid` como parámetro al emitir y no manda `version` ni `idempotencyKey`. Agregar lo nuevo como opcional, o avisar para cambiar el front en la misma entrega.

**Listo cuando:** `BillingFlowTests` cubre cada punto y `ApiContractTests` sigue en verde.

---

## 5. Entrega C: módulo `Expenses`

**Diseño:** [bd/04_gas_expenses.sql](bd/04_gas_expenses.sql) con los cambios de la sección 5.1 de la especificación.

- [ ] Generar el módulo con la receta común (`--schema gas --permission gastos`).
- [ ] Agregar `centro_costo`, estatus y cancelación, llave de idempotencia, concurrencia, vencimiento y bitácora.
- [ ] Constantes `PermissionCatalog.Gastos`, ruta en `seg.modulos` y revisión de la matriz de roles.
- [ ] Endpoints: `expense-categories`, `received-documents` (con `import-xml`, `deductibility` y `cancel`), `accounts-payable` (y `aging`), `expense-payments` (y `cancel`).
- [ ] Recibir `PurchaseReceivedEvent` y `PurchaseCancelledEvent`; reproceso para compras anteriores al módulo.
- [ ] Evaluar la deducibilidad **también en cada pago**: en una factura PPD el efectivo aparece hasta que se paga, y las restricciones del SQL no lo detectan.
- [ ] El límite de efectivo es un parámetro con vigencia, no una constante.
- [ ] XML tratado como dato no confiable: límite de tamaño, sin entidades externas, rechazo de UUID repetido o receptor ajeno.

**Listo cuando:** una compra recibida genera una sola cuenta por pagar, su cancelación la deshace, no se paga más que el saldo (tampoco con dos peticiones a la vez) y repetir un envío no duplica.

---

## 6. Entrega D: datos fiscales y cobranza

**Diseño:** [bd/06_fac_ampliacion.sql](bd/06_fac_ampliacion.sql) con los cambios de la sección 4.1 de la especificación.

**Decidir antes con el contador:** dónde se registra la retención. El total de la factura ya la descuenta; si `pago_aplicacion.retencion_isr` también reduce el saldo, **se resta dos veces**.

- [ ] Al emitir, copiar a la factura: emisor, datos fiscales del receptor, uso de CFDI, método y forma de pago, vencimiento y, por partida, claves SAT, objeto de impuesto y tasas.
- [ ] Agregar clave de producto del SAT al catálogo de productos (hoy no la tiene).
- [ ] Tablas de cobro y aplicación con idempotencia, estatus, cancelación y bloqueo del saldo.
- [ ] Endpoints: `receivables` (y `aging`), `customer-payments` (alta, aplicaciones y cancelación).
- [ ] Impedir cancelar una factura con cobros vigentes.
- [ ] Publicar `InvoiceIssuedEvent`, `InvoiceCancelledEvent` y `CustomerPaymentRegisteredEvent`; implementar `IBillingDirectory`.
- [ ] Constantes `PermissionCatalog.Ingresos` y ruta del módulo.
- [ ] `cuenta_bancaria_id` opcional mientras no exista Finance.

**Listo cuando:** se registra un cobro parcial, el saldo y la antigüedad cuadran, y no se aplica más que el saldo.

---

## 7. Entrega E: PAC y complemento de pago

**Bloqueada** hasta decidir: PAC y costo, resguardo de certificados, dónde se guardan XML y PDF, facturación por orden o consolidada, y si se seguirá permitiendo emitir sin timbrar.

- [ ] Interfaz de PAC con implementación falsa para desarrollo y pruebas.
- [ ] `stamp-check`, `stamp`, `xml`, `pdf`, `cancel` y `fiscal-status` de facturas; equivalentes para notas de crédito.
- [ ] Complemento de pago: timbrado, XML y PDF de cada cobro que lo requiera.
- [ ] CFDI global de ventas al público (ver [Especificación de ventas](Especificacion_Backend_Ventas.md)).
- [ ] Credenciales y certificados fuera del repositorio y de los registros.
- [ ] Impedir que una factura timbrada se cancele solo en el sistema.

**Listo cuando:** en ambiente de pruebas del PAC se timbra y cancela una factura; un fallo la deja en borrador sin gastar folio fiscal; ante tiempo de espera agotado se consulta antes de reintentar.

---

## 8. Qué entregar al front en cada entrega

- Rutas, permisos, cuerpos de petición y respuestas.
- Códigos de error (`errorCode`) con su mensaje en español.
- Migraciones aplicadas sobre base vacía y sobre la actual.
- Pruebas de integración del ciclo completo, con 401 y 403.
- Commit o rama contra la que el front debe probar.

---

## 9. Texto para iniciar la sesión de backend

Cambie la letra de la entrega:

```text
Backend del ERP de lavado de autos. Lee Instrucciones_Backend_Facturacion_Cobranza.md y Especificacion_Backend_Cobranza_Gastos.md del repositorio del front (C:\ProyectosPersonales\Proyectos\Front\Web\React\UI-02-WASHCAR_NOMINAS_SYSTEM_ERP_NOMINAS) y desarrolla la entrega B.
Reglas:
- Revisa git status y las ramas sin mezclar antes de empezar; trabaja en una rama propia y no hagas push sin pedirlo.
- Si una decisión de negocio o fiscal no está tomada, pregúntala; no la supongas.
- No ejecutes timbrados ni pagos reales.
- Al terminar: compila, corre las pruebas, di qué no probaste y entrega los contratos al front.
```
