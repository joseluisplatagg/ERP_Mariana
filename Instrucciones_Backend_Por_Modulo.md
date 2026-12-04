# Instrucciones de desarrollo backend, módulo por módulo

**Fecha:** 03-dic-2026
**Backend:** `WS-02-ERP-SYSTEM_11_2026` (.NET 10, monolito modular, PostgreSQL)
**Lea antes:** `docs/crear-un-modulo.md` del backend, [el desglose contable](Desglose_Contable_Fiscal_Nomina_Pantallas_BD.md) y [los catálogos](Catalogos_Sistema_Lavado_Autos_Agencia.md).

Hoy existen `Login`, `Users`, `Catalogs` (`cat`) y `Billing` (`fac`).

## Orden de trabajo

| Paso | Módulo | Esquema | Permiso | Depende de |
|:-:|---|---|---|---|
| 0 | Preparación (SharedKernel y Catalogs) | `cat` | `catalogos` | — |
| 1 | Payroll A: jornada | `nom` | `nomina` | 0 |
| 2 | Sales A: venta al público y caja | `ven` | `ventas` | 0 |
| 3 | Sales B: órdenes de servicio | `ven` | `ventas` | 2 |
| 4 | Payroll B: destajo | `nom` | `nomina` | 3 |
| 5 | Billing: timbrado, órdenes y cobranza | `fac` | `facturacion` | 3 |
| 6 | Inventory | `inv` | `inventario` | 3 |
| 7 | Expenses | `gas` | `gastos` | 6 (para compras) |
| 8 | Payroll C: nómina | `nom` | `nomina` | 1, 4 |
| 9 | Finance | `fin` | `finanzas` | 5, 6, 7, 8 |
| 10 | Indicadores y reportes | `kpi`, `rep` | `kpis`, `reportes` | 9 |

El paso 1 urge: el registro electrónico de jornada se reporta exigible desde el 1 de enero de 2027. Confirmar el requisito en el texto de la LFT y prever una medida temporal si no se alcanza.

---

## Reglas para todos los módulos

1. **No consultar tablas de otro módulo** ni referenciar sus proyectos. Solo interfaces y eventos en `SharedKernel`.
2. **Sin llaves foráneas entre esquemas.** El id externo se valida en el caso de uso.
3. **Copiar el dato que no debe cambiar** (precio, tasa, tarifa, salario, costo, folio).
4. Un `DbContext` por módulo, con historial `infra.__<modulo>_ef_migrations_history`.
5. Código en inglés; base de datos en español y `snake_case`.
6. No hay borrado físico de operaciones: se cancela o corrige con motivo.
7. Bitácora de cambios como en `BillingContextDb` (`AuditTrail.SaveAsync`).
8. Listados paginados y respuestas con el formato actual (`APIResponse`, `ProblemDetails`).
9. Importes `decimal` (`numeric(14,2)`); fechas con hora en UTC.
10. Concurrencia: folios y existencias no deben duplicarse ni quedar negativos con dos usuarios a la vez.

Los archivos de [`bd/`](bd) son el **diseño de referencia**. No se ejecutan sobre la base: cada tabla se modela como entidad y se crea con migraciones EF.

### Receta común para un módulo nuevo

Sustituya los valores según el módulo. Instalar la plantilla una sola vez, en la raíz del backend:

```powershell
dotnet new install .
```

```powershell
dotnet new erp-module -n Payroll --entity TimeEntry --schema nom --permission nomina
```

```powershell
dotnet add src/WebApi reference src/Modules/Payroll/Payroll.Presentation
```

Después:

1. `Program.cs`: `builder.Services.AddPayrollModule(builder.Configuration);`
2. `DatabaseMigrator.cs`: migrar `PayrollContextDb`.
3. Reemplazar el CRUD de ejemplo (clave y nombre) por las entidades reales.
4. Textos de error en `.resx` y `.en.resx`.
5. Constantes `Ver`, `Crear`, `Editar`, `Eliminar` en `PermissionCatalog`.
6. Registrar el módulo y su ruta en `seg.modulos` con una migración, y asignar permisos a los roles base.
7. Crear la migración:

```powershell
dotnet ef migrations add InitialCreate --project src/Modules/Payroll/Payroll.Infrastructure --startup-project src/WebApi --context PayrollContextDb -o Data/Migrations
```

```powershell
dotnet run --project src/WebApi --launch-profile http -- --migrate
```

```powershell
dotnet test --solution Template.MM.slnx
```

### Un paso está terminado cuando

- Las pruebas de integración cubren el ciclo completo, cada regla listada y los permisos (401 y 403).
- `ApiContractTests` y `PermissionCatalogTests` siguen pasando.
- La migración aplica sobre una base vacía y sobre la actual.
- El front tiene los contratos (`*Input`, respuestas y códigos de error).

---

## Contratos entre módulos

### Interfaces (en `SharedKernel/Application/Contracts/Services`)

| Interfaz | La implementa | La usan | Métodos mínimos |
|---|---|---|---|
| `ICatalogDirectory` (ampliar) | Catalogs | Todos | Cliente, producto, servicio (ya); empleado con relación vigente en una fecha; precio por cliente, servicio, tamaño y modalidad; impuesto; tiempo estándar; receta; tarifa de destajo; proveedor; almacén; empresa; parámetro y tarifa vigentes |
| `ISalesDirectory` | Sales | Billing, Finance | Órdenes y ventas por facturar; detalle con importes copiados |
| `IPayrollDirectory` | Payroll | Finance | Totales por periodo; destajo pendiente |
| `IBillingDirectory` | Billing | Sales, Finance | Saldo y vencido por cliente; datos de factura |

Si `ICatalogDirectory` crece demasiado, dividirla por tema (`ICatalogPricing`, `ICatalogStaff`, `ICatalogFiscal`).

### Eventos (en `SharedKernel/Domain/Events`)

| Evento | Publica | Reacciona |
|---|---|---|
| `ServiceOrderFinishedEvent` (estatus `TER`) | Sales | Inventory consume receta; Payroll genera destajo |
| `PublicSaleCompletedEvent` / `PublicSaleCancelledEvent` | Sales | Inventory; Finance |
| `InvoiceIssuedEvent` / `InvoiceCancelledEvent` | Billing | Sales marca o libera órdenes; Finance |
| `CustomerPaymentRegisteredEvent` | Billing | Finance |
| `PurchaseReceivedEvent` | Inventory | Expenses crea la cuenta por pagar |
| `ExpenseRegisteredEvent` / `ExpensePaidEvent` | Expenses | Finance |
| `StockConsumedEvent` | Inventory | Finance |
| `PayrollPaidEvent` | Payroll | Finance |
| `PieceworkSentToExpensesEvent` | Payroll | Expenses |

**Confiabilidad.** Los eventos actuales son notificaciones de MediatR dentro del proceso: cada módulo guarda en su propia transacción, así que un fallo del receptor puede dejar datos incompletos. Mínimo requerido:

- Receptores **idempotentes** (los índices únicos del diseño evitan duplicados).
- El evento lleva todos los datos necesarios.
- Un comando de **reproceso** por documento de origen y un registro de fallos.
- Antes de Finance, evaluar una bandeja de salida (*outbox*) con reintentos.

---

## Paso 0. Preparación — implementado el 2026-12-03

**Diseño:** [bd/00_cat_ampliacion.sql](bd/00_cat_ampliacion.sql). Vive en el módulo Catalogs; migraciones `CompanyAndFiscalParameters` y `SeedFiscalParameters`.

| Ruta (`/api/v1/...`) | Uso | Permisos |
|---|---|---|
| `companies` | Datos fiscales de la empresa | `catalogos.*` |
| `fiscal-parameters` | Catálogo de parámetros (UMA, salario mínimo, jornada, ISN...) | `nomina.*` |
| `fiscal-parameter-values` (`ownerId` = parámetro) | Valor por periodo, con fuente | `nomina.*` |
| `rate-tables` | Catálogo de tarifas (ISR, cesantía y vejez, RESICO) | `nomina.*` |
| `rate-table-versions` (`ownerId` = tabla) | Tarifa completa (`brackets`) por periodo | `nomina.*` |
| `POST fiscal-parameter-values/{id}/validate`, `POST rate-table-versions/{id}/validate` | Aprobación del contador | `nomina.editar` |

Reglas:

- Todo valor o tarifa nueva nace **pendiente** (`pendingValidation`); hasta aprobarse no entra en cálculos.
- Solo se agrega el periodo más reciente; el anterior se cierra el día previo. Dos aprobaciones no se traslapan.
- Los rangos van en orden, sin traslape, y solo el último puede quedar abierto.
- El rol **Contador** ya existía; solo se agregaron las constantes `nomina.crear/editar/eliminar`.

Para otros módulos, `ICatalogDirectory` suma:

- `FindEmployeeAsync(employeeId, onDate)`: empleado, si estaba activo y su relación y esquema de pago en esa fecha (sin salario).
- `FindFiscalValueAsync(code, onDate)`: valor **aprobado** vigente; devuelve `null` si no hay. El consumidor debe detenerse, no suponer otro valor.

**Pendiente (captura y aprobación, no código):**

1. ~~Aplicar las migraciones~~: aplicadas a la base local el 2026-12-03.
2. Capturar la empresa.
3. Confirmar contra el DOF los valores cargados y aprobarlos.
4. Capturar ISN, prima de riesgo y las tarifas (se crearon sin versiones).

---

## Paso 1. Payroll A: jornada — backend implementado el 2026-12-03

**Diseño:** `nom.jornada_registro` en [bd/01_nom_payroll.sql](bd/01_nom_payroll.sql). Módulo `Payroll`; migraciones `InitialCreate` (Payroll), `EmployeeUserLink` (Catalogs) y `PayrollModuleRoute` (Login).

| Método y ruta (`/api/v1/time-entries...`) | Cuerpo o filtros | Quién |
|---|---|---|
| `POST /clock-in` | `{ employeeId?, time?, location? }` | El trabajador (la suya, sin hora); otro empleado u hora capturada: `nomina.crear` |
| `PATCH /{id}/clock-out` | `{ breakMinutes, time? }` | El trabajador (sin hora); si no, `nomina.editar` |
| `POST /{id}/corrections` | `{ clockIn, clockOut?, breakMinutes, reason }` | `nomina.editar` |
| `PATCH /{id}/accept` | — | Solo el trabajador del registro |
| `GET /` y `GET /{id}` | `employeeId, from, to, includeSuperseded, page, pageSize` | `nomina.ver`; sin él, solo los propios |
| `GET /weekly-summary` | `employeeId?, date?` | Igual que el listado |
| `GET /export` (CSV) | `from, to, employeeId?` (máximo 366 días) | `nomina.ver` |

Reglas implementadas:

- Empleado activo en la fecha; una sola jornada abierta; sin traslapes; sin horas futuras; máximo 24 h por registro.
- Las horas registradas no se editan: la corrección crea otro registro y marca el original (`isSuperseded`).
- La semana es de lunes a domingo en la zona `Payroll:TimeZone` (`America/Mexico_City`); la jornada cuenta en el día en que empieza.
- Los límites son los valores **aprobados** al iniciar la semana. Si falta uno, los tramos que dependen de él van en `null` con la alerta `PARAMETROS_SIN_APROBAR`.
- Alertas: `PARAMETROS_SIN_APROBAR`, `JORNADA_ABIERTA`, `EXCEDE_JORNADA_DIARIA`, `EXCEDE_TOPE_EXTRAS`.
- Errores 422: `UserHasNoEmployee`, `EmployeeIsNotActive`, `TimeEntryAlreadyOpen`, `TimeEntryOverlaps`, `TimeEntryInTheFuture`, `TimeEntryTooLong`, `ClockOutBeforeClockIn`, `BreakIsInvalid`, `BreakNeedsClockOut`, `TimeEntryAlreadyClosed`, `TimeEntryIsStillOpen`, `TimeEntryWasCorrected`.
- Usuario y empleado se ligan con `userId` en `employees` (una cuenta por empleado).

Por definir con el contador:

- Las extras se calculan por **acumulado semanal**; no por exceso de cada día, descanso semanal, prima dominical ni festivos.
- El rol **Supervisor** no tiene permisos de `nomina`, así que no captura ni corrige jornadas de su equipo. Dárselos le abriría también salarios y parámetros fiscales; si debe capturar, conviene un módulo de permisos propio (`asistencia`).

**Estado al 2026-12-03:** migraciones aplicadas en la base de desarrollo. Pantalla `/employeeAttendence` construida (pestañas "Mi jornada" y "Supervisión") y probada en el navegador contra una base desechable.

**Pendiente:** ligar usuarios con empleados (`userId`), aprobar los parámetros de jornada y construir `/timeAttendenceSettings`. La justificación de ausencias de la maqueta anterior se quitó: no tiene endpoint.

---

## Paso 2. Sales A: venta al público y caja

**Diseño:** `ven.caja_turno`, `ven.venta`, `ven.venta_detalle`, `ven.venta_pago` en [bd/02_ven_sales.sql](bd/02_ven_sales.sql)

**Contratos detallados:** [Especificacion_Backend_Ventas.md](Especificacion_Backend_Ventas.md); donde difiera de esta lista, rige la especificación.

1. Generar el módulo `Sales` (`--schema ven --permission ventas`).
2. Ampliar el directorio de catálogos con precio (lista general), impuesto y servicio.
3. Endpoints: `cash-shifts` (abrir, cerrar, consultar), `public-sales` (crear, consultar, cancelar con motivo).
4. El **servidor calcula** precio, IVA y total; el front solo manda servicio, tamaño, cantidad y descuento.
5. Folio consecutivo del servidor. La suma de pagos es igual al total. Sin turno abierto no hay venta.
6. Respetar servicios adicionales (no solos) e incompatibilidades.
7. Al cerrar turno: esperado contra contado y diferencia.

**Aceptación:** un precio alterado por el cliente no se acepta; cancelar no borra; dos ventas simultáneas no repiten folio.
**Pantallas:** `/sales` (guardar y folio real), `/salesHistory`, caja.

---

## Paso 3. Sales B: órdenes de servicio

**Diseño:** tablas `ven.orden_*`

1. Endpoints: `service-orders` (crear, editar en `REG`, listar, detalle), `PATCH .../{id}/status`, `.../{id}/operators`, `.../{id}/inspections`, `POST .../batch` (varias unidades).
2. Precio: convenio vigente del cliente y, si no, lista general. Sin precio no se confirma.
3. Transiciones solo las de §8.4 de catálogos; cada una queda en la bitácora de estatus.
4. Validar modalidad permitida, sucursal habilitada y unidad móvil operativa en sitio, equipo disponible y nivel del operario.
5. `requiere_checklist` bloquea el paso a `PRO`; evidencia fotográfica según servicio (definir almacenamiento de archivos).
6. Descuento bajo precio mínimo requiere permiso de gerente.
7. La suma de porcentajes de operarios por renglón es 100.
8. Al llegar a `TER` publicar `ServiceOrderFinishedEvent`. Un retrabajo no lo vuelve a duplicar.
9. Implementar `ISalesDirectory`.

**Aceptación:** una transición no permitida responde 422; cambiar la lista de precios no altera órdenes confirmadas.
**Pantallas:** `/orders`, tablero de piso, recepción.

---

## Paso 4. Payroll B: destajo

**Diseño:** `nom.destajo_generado`

1. Receptor de `ServiceOrderFinishedEvent`.
2. Solo esquema `DESTAJO` o `MIXTO` y servicio con comisión. Tarifa por servicio, tamaño, modalidad y puesto vigente en la fecha del trabajo.
3. Repartir según porcentaje; redondear sin perder centavos.
4. Destino `NOMINA` (con alta) o `GASTO` (sin alta), según la relación vigente.
5. Endpoints: `piecework` (listar, aprobar, anular con motivo, reprocesar orden).
6. Lo marcado `GASTO` publica `PieceworkSentToExpensesEvent`; en Expenses nace **no deducible** sin CFDI.

**Aceptación:** reprocesar no duplica; sin tarifa vigente queda registrado como fallo visible.
**Pantallas:** `/piecework`, `/payrollSettings`.

---

## Paso 5. Billing: ampliación

**Diseño:** [bd/06_fac_ampliacion.sql](bd/06_fac_ampliacion.sql)

**Instrucciones detalladas:** [Instrucciones_Backend_Facturacion_Cobranza.md](Instrucciones_Backend_Facturacion_Cobranza.md); donde difieran de esta lista, rigen las detalladas.

1. Facturar desde órdenes y ventas: por orden o consolidada (semanal, quincenal, mensual), desglose de paquetes y orden de compra.
2. Integrar un **PAC** detrás de una interfaz: timbrado, cancelación con motivo SAT, XML y PDF. Hoy la emisión recibe el UUID como dato externo.
3. CFDI global de ventas al público.
4. Cobranza: `customer-payments` con aplicación a facturas, retención y **complemento de pago (REP)**.
5. Antigüedad de saldos y bloqueo de clientes vencidos (`IBillingDirectory`).
6. Publicar `InvoiceIssuedEvent`; Sales marca las órdenes como `FAC`.

**Aceptación:** no se aplica más que el saldo; una orden no se factura dos veces; un fallo del PAC deja la factura en borrador sin gastar folio fiscal.
**Pantallas:** `/invoices`, `/receivables`.

---

## Paso 6. Inventory

**Diseño:** [Especificacion_Backend_Inventario.md](Especificacion_Backend_Inventario.md) (reglas, cálculos, API y pruebas) y [bd/03_inv_inventory.sql](bd/03_inv_inventory.sql). La especificación es la fuente única de este paso.

1. Generar el módulo (`--schema inv --permission inventario`).
2. Endpoints: `stock`, `stock-movements`, `transfers`, `purchases`, `lots`, `stock-counts`, `consumption`, `dilutions`, `costs/per-vehicle`.
3. La existencia es por almacén y lote, solo cambia por movimiento y nunca es negativa; costo promedio al recibir.
4. Convertir unidad de compra a consumo con el factor.
5. Consumo por receta al recibir `ServiceOrderFinishedEvent` o `PublicSaleCompletedEvent`: en sitio descuenta del almacén móvil; salida FEFO; no usar lotes caducados.
6. Falta de existencia no detiene la orden ni la venta: queda consumo pendiente y alerta.
7. `PublicSaleCancelledEvent` revierte el consumo solo si el servicio no se realizó (`Sales` debe enviar ese dato).
8. Merma y ajuste exigen motivo. Alertas de reorden y de mínimo.
9. Al recibir compra publicar `PurchaseReceivedEvent`.

**Aceptación:** los casos de §9 de la especificación.
**Pantallas:** `/inventory`, `/purchases`, `/purchasesHistory`.

---

## Paso 7. Expenses

**Diseño:** [bd/04_gas_expenses.sql](bd/04_gas_expenses.sql)

**Instrucciones detalladas:** entrega C de [Instrucciones_Backend_Facturacion_Cobranza.md](Instrucciones_Backend_Facturacion_Cobranza.md).

1. Generar el módulo (`--schema gas --permission gastos`).
2. Endpoints: `expense-categories`, `received-documents`, `received-documents/import-xml`, `expense-payments`, `accounts-payable`.
3. Leer el XML: UUID, RFC, importes, impuestos y retenciones; rechazar UUID repetido o RFC receptor distinto al de la empresa.
4. Deducibilidad calculada con motivo (sin CFDI, efectivo mayor a $2,000, combustible en efectivo). El contador puede marcar no deducible; volver deducible exige cumplir las reglas.
5. Pagos parciales sin exceder el saldo.
6. Carga de XML: tratarlo como dato no confiable (límite de tamaño, sin entidades externas).

**Aceptación:** compra recibida genera una sola cuenta por pagar.
**Pantallas:** `/expenses`, `/accountPerPay`.

---

## Paso 8. Payroll C: nómina

**Diseño:** `nom.periodo`, `nom.concepto`, `nom.nomina_*`

**Decisión previa:** calcular en casa o integrar un sistema de nómina certificado. Recomendado integrar; el módulo prepara incidencias y destajo, y guarda el resultado.

1. Endpoints: `payroll-periods`, `payroll-concepts`, `payrolls` (calcular, revisar, aprobar, pagar), recibos.
2. Entradas: jornada, destajo aprobado, relación laboral vigente, parámetros y tarifas.
3. Cálculo: sueldo, séptimo día, extras, primas, destajo, exentos y gravados, ISR, subsidio, IMSS obrero y patronal, Infonavit, ISN y provisiones.
4. Garantizar al menos el salario mínimo por jornada trabajada.
5. Periodo cerrado es inmutable; recalcular solo en abierto o calculado.
6. Timbrado del CFDI de nómina; finiquito, aguinaldo y PTU como periodos extraordinarios (ampliar `tipo`).
7. Datos salariales con permiso restringido y sin registrarse en logs.

**Aceptación:** casos de prueba **firmados por el contador** (sueldo mínimo, salario medio, mixto con destajo, falta, extras) cuadran al centavo.
**Pantallas:** `/payrollCalculate`, `/benefits`.

---

## Paso 9. Finance

**Diseño:** [bd/05_fin_finance.sql](bd/05_fin_finance.sql)

1. Generar el módulo (`--schema fin --permission finanzas`).
2. En orden: catálogo de cuentas con código agrupador, cuentas bancarias, reglas contables, pólizas, periodos.
3. Receptores de eventos que generan las pólizas de §2.2 del desglose. Sin regla configurada, queda pendiente visible.
4. Póliza cuadrada; periodo cerrado no admite cambios; corrección con póliza inversa. El disparador del SQL se agrega en la migración con `migrationBuilder.Sql`.
5. Reportes: balanza, estado de resultados, balance, flujo real y proyectado, auxiliares.
6. Papeles de trabajo de IVA (flujo), ISR, retenciones, ISN y DIOT; XML de contabilidad electrónica.
7. Activos fijos con depreciación mensual; documentos de cumplimiento con alertas de vencimiento.
8. Carga de saldos iniciales y reproceso de eventos anteriores al módulo.

**Aceptación:** la balanza cuadra tras un mes de prueba completo; el IVA coincide con cobros y pagos.
**Pantallas:** `/ledger`, `/accountingModule`, `/cashFlow`, `/taxes`, `/assets`, `/compliance`.

---

## Paso 10. Indicadores y reportes

1. Definir KPIs de §5 del desglose, con su fórmula y fuente.
2. Cada módulo publica sus datos por interfaz o evento; `kpi` y `rep` guardan agregados diarios. No hacer consultas que crucen esquemas.
3. Exportar PDF y Excel.

**Pantallas:** `/generalDashboard`, `/salesIncomes`, `/controlCosts`.

---

## Decisiones que bloquean

| Decisión | Antes del paso | Quién |
|---|:-:|---|
| Cómo se registra la jornada (app, reloj, supervisor) y medida temporal | 1 | Dirección y abogado |
| Régimen fiscal y estado | 0, 8, 9 | Contador |
| Almacenamiento de fotos, XML y PDF | 3 | Backend |
| PAC | 5 | Dirección y contador |
| Facturación por orden o consolidada; orden de compra | 5 | Comercial |
| Personal sin alta: cómo se encuadra | 4 | Contador y abogado |
| Nómina propia o integrada | 8 | Dirección y contador |
| *Outbox* para eventos | 9 | Backend |
