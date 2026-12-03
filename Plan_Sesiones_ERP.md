# Plan de trabajo por sesiones: ERP Mariana (front)

**Fecha:** 03-dic-2026
**Base:** análisis del front. Del backend solo se revisaron los nombres de sus controladores, no sus contratos.
**Referencia:** [Desglose contable, fiscal, nómina y pantallas](Desglose_Contable_Fiscal_Nomina_Pantallas_BD.md).

## Cómo usar este documento

1. Una sesión por bloque, en el orden de la tabla.
2. Copie primero las **reglas comunes** y después el **prompt inicial** de la sesión.
3. Marque cada punto al terminarlo y probarlo.

## Ya corregido (sesión del 03-dic-2026, sin commit)

- [x] Balance y balanza cuadran con datos de ejemplo de un mismo periodo (activo = pasivo + capital = 1,345,000).
- [x] El efectivo final del flujo coincide con Caja y Bancos (535,000).
- [x] El resultado financiero resta los productos financieros (utilidad antes de impuestos: 291,500).
- [x] Se quitó el `\$` visible en flujo y balanza.
- [x] Las cuentas de ejemplo hablan de servicios e insumos.
- [x] El PDF de nómina se genera (`autoTable(doc, …)`) y usa sus colores.

> La coherencia de Contabilidad es **de los datos iniciales**. Editar un saldo en una pestaña no actualiza las demás; eso se resuelve en la sesión 10 con pólizas reales. ISR 30 % y PTU 10 % sobre la utilidad contable siguen siendo una simplificación.

## Reglas comunes (pegar al inicio de cada sesión)

```text
Proyecto: front React (Vite, TanStack Router y Query, Tailwind) del ERP de lavado de autos.
API .NET: C:\ProyectosPersonales\Proyectos\Back\REST API\.NET\MonoliticModulares\WS-02-ERP-SYSTEM_11_2026
Reglas:
- Antes de crear pantallas, revisa los controladores y DTOs de la API. No inventes endpoints.
- Si un endpoint no existe, dilo y entrégame la lista de lo que debe construir el backend.
- Reutiliza src/api/apiClient.js y el patrón de las pantallas ya conectadas (Catálogos, Asistencia).
- La venta al público (/sales) se conserva.
- Revisa git status antes de empezar y no pises cambios locales.
- Al terminar: eslint de los archivos tocados, vite build y prueba en navegador. Di qué no probaste.
- Marca los puntos resueltos en Plan_Sesiones_ERP.md.
```

## Resumen

| # | Sesión | Prioridad | Cuándo | Depende de |
|:-:|---|:-:|---|:-:|
| 1 | Acceso, rutas y permisos | P0 | Diciembre | — |
| 2 | Registro de jornada contra API real | P0 | Antes del 01-ene-2027* | 1 |
| 3 | Usuarios, roles y permisos | P1 | Enero | 1 |
| 4 | Expedientes, inicio y limpieza | P1 | Enero | 1 |
| 5 | Inventario y compras | P1 | Ene–feb | 1 |
| 6 | Venta guardada, caja e historial | P1 | Mar–abr | 1, backend |
| 7 | Órdenes de servicio | P1 | Mar–abr | 6, backend |
| 8 | Facturación, cobranza, pagos y gastos | P1 | May–jun | 5, 6 |
| 9 | Nómina | P0 de diseño | Jul–sep | 2, 4 |
| 10 | Contabilidad real y flujo | P2 | Jul–sep | 8, 9 |
| 11 | Tableros y costos | P2 | Oct–dic | 10 |

\* Fecha tomada del desglose, donde está marcada como pendiente de confirmar en el DOF.

El orden sigue el plan del desglose, salvo Inventario, que se adelanta porque el backend ya tiene controladores.

---

## Sesión 1: acceso, rutas y permisos

- [ ] Reactivar la validación de sesión comentada como `PRUEBA LOCAL` en `catalogs.index`, `catalogs.$catalogKey`, `employeeAttendence` y `sales`.
- [ ] Quitar `loginUser()`, que siempre devuelve `true`.
- [ ] Unificar la protección en una ruta layout; hoy se repite en cada archivo de `src/routes`.
- [ ] Filtrar menú y rutas por permisos (`modulo.accion`) de `/login/user-state`.
- [ ] Revisar `ProtectedRoute` y `PermissionGate`: importan contextos que no coinciden con lo que se usa.
- [ ] Quitar textos `REQUIRED` del menú y rutas duplicadas o sin uso (`accountabilityGeneral`, `bonusSettings`).
- [ ] Registro y Recuperar contraseña solo escriben en consola: conectar o retirar.

```text
Sesión 1: acceso, rutas y permisos.
Protege todas las rutas privadas con una sola ruta layout que exija sesión, reactiva lo comentado como "PRUEBA LOCAL" en src/routes y elimina loginUser() de src/api/auth.js. Filtra Sidebar y rutas con los permisos de /login/user-state. Revisa ProtectedRoute y PermissionGate y úsalos o bórralos. Quita los textos REQUIRED del menú. Para Registro y Recuperar contraseña, verifica si la API los soporta; si no, propón retirarlos antes de hacerlo.
Listo cuando: sin sesión ninguna pantalla privada abre y un usuario sin permiso no ve ni entra al módulo.
```

## Sesión 2: registro de jornada contra la API real

- [ ] Levantar el backend y probar entrada, salida, resumen semanal, captura, corrección, aceptación y exportación CSV.
- [ ] Probar usuario sin empleado ligado y usuario sin permisos.
- [ ] Revisar la semana de 46 h y las horas extra contra lo que calcula la API.
- [ ] Revisar uso en teléfono y manejo de zona horaria (las horas viajan en UTC).
- [ ] Definir una medida temporal si no queda listo a tiempo.

```text
Sesión 2: registro de jornada.
Levanta la API y prueba /employeeAttendence de punta a punta (Mi jornada y Supervisión) contra src/api/timeEntries.js y TimeEntriesController. Corrige lo que falle, revisa vista móvil, zona horaria y cálculo semanal. Compara con la sección 6 del desglose y lista lo que falte en front y backend. Los requisitos legales márcalos como "por confirmar" si no los verificas en fuente oficial.
Listo cuando: un trabajador registra su semana, el supervisor la corrige y se exporta el CSV con datos reales.
```

## Sesión 3: usuarios, roles y permisos

- [ ] Conectar `/usersSettings` (hoy datos fijos y formulario a medias).
- [ ] Conectar `/permissionsSettings` a roles, módulos y permisos de la API.
- [ ] Quitar roles de otro sistema ("Médico", "Paciente").
- [ ] Guardar de verdad (hoy "Guardar Cambios" solo escribe en consola).
- [ ] Evaluar una pantalla de auditoría (`AuditController`).

```text
Sesión 3: usuarios, roles y permisos.
Revisa UsersController, RolesController, PermissionsController, ModulesController y AuditController con sus DTOs. Reemplaza los datos mock de UsersSettings.jsx y PermissionsSettings.jsx por la API, con alta, edición, inactivación y asignación de permisos. Textos en español y roles del negocio.
Listo cuando: creo un usuario, le asigno un rol y al iniciar sesión ve solo lo permitido.
```

## Sesión 4: expedientes, inicio y limpieza

- [ ] `/employeeFiles`: empleados reales (hoy muestra una tabla de roles médicos).
- [ ] Inicio: quitar `useQuery({ queryFn: useLogin })` y las cifras fijas.
- [ ] Registrar el icono `xmark` que falta en el botón del menú.
- [ ] `GenericTable`: botones configurables; inactivar en vez de eliminar.
- [ ] `/providersSettings` y `/priceServicesSettings`: dirigir a los catálogos correspondientes.
- [ ] Corregir los errores de lint restantes.

```text
Sesión 4: expedientes, inicio y limpieza.
Conecta /employeeFiles al catálogo de empleados de la API. En HomePage.jsx corrige el useQuery que usa el hook useLogin como queryFn, sustituye cifras fijas por datos disponibles u ocúltalas y registra el icono xmark. Haz que providersSettings y priceServicesSettings lleven a los catálogos. Deja npx eslint src sin errores sin cambiar comportamiento.
Listo cuando: no quedan datos de otro giro y el lint pasa.
```

## Sesión 5: inventario y compras

- [ ] Confirmar qué cubren `Lots`, `Purchases`, `Stock` y `StockMovements`.
- [ ] `/inventory`: existencias por almacén, lotes, caducidad, movimientos y ajustes.
- [ ] `/purchases` y `/purchasesHistory`: alta e historial.
- [ ] Listar lo que falte: conteos, traspasos, consumo por auto, alertas.
- [ ] Actualizar el desglose, que da el módulo de inventario por crear.

```text
Sesión 5: inventario y compras.
Lee LotsController, PurchasesController, StockController y StockMovementsController, además de Especificacion_Backend_Inventario.md. Construye /inventory, /purchases y /purchasesHistory solo con lo que la API ofrezca y entrégame la brecha contra la especificación. Actualiza el estado de inventario en el desglose.
Listo cuando: registro una compra y veo la existencia y el movimiento resultantes.
```

## Sesión 6: venta guardada, caja e historial

- [ ] Guardar la venta; hoy el folio se genera en el navegador y se pierde.
- [ ] Forma de pago, apertura y corte de caja.
- [ ] `/salesHistory`: filtros, reimpresión y cancelación con motivo.
- [ ] Datos para CFDI nominativo o global.

```text
Sesión 6: venta, caja e historial.
Verifica si la API ya tiene módulo de ventas. Si no, diseña los contratos a partir de bd/02_ven_sales.sql y entrégalos para el backend sin simular el guardado como real. Si existe, guarda la venta de /sales, agrega forma de pago y corte de caja, y construye /salesHistory.
Listo cuando: una venta persiste, aparece en el historial y cuadra en el corte, o los contratos quedan documentados.
```

## Sesión 7: órdenes de servicio

- [ ] `/orders`: alta por lote (VIN), modalidad, precios congelados y operarios.
- [ ] Recepción y entrega: checklist, daños, fotos y firma desde el teléfono.
- [ ] Tablero de piso con estatus y bahías.

```text
Sesión 7: órdenes de servicio.
Con la sección 6.2 del desglose y bd/02_ven_sales.sql, verifica la API de órdenes. Construye alta, recepción/entrega (móvil) y tablero según lo disponible; lo que falte, entrégalo como contratos.
Listo cuando: una orden recorre desde registro hasta entrega.
```

## Sesión 8: facturación, cobranza, pagos y gastos

- [ ] `/invoices`: series, facturas y notas de crédito (hay controladores).
- [ ] Verificar timbrado con PAC y complemento de pago.
- [ ] `/receivables`: antigüedad y aplicación de pagos.
- [ ] Cuentas por pagar desde compras y gastos reales; hoy el pago es simulado y dice generar póliza.
- [ ] `/expenses`: comprobantes, deducibilidad y centro de costo.

```text
Sesión 8: facturación, cobranza, pagos y gastos.
Lee InvoicesController, CreditNotesController e InvoiceSeriesController y construye la pantalla de facturación. Reemplaza los datos fijos de AccountsPerPay.jsx cuando haya API y quita textos que prometan SPEI o pólizas inexistentes. Para cobranza y gastos, usa bd/04 y bd/06 para documentar los contratos faltantes. No ejecutes timbrados ni pagos reales.
Listo cuando: emito una factura de prueba y queda claro qué falta para timbrar y cobrar.
```

## Sesión 9: nómina

- [ ] Periodos, empleados, conceptos de percepción y deducción.
- [ ] ISR por tarifa vigente; hoy es una tasa editable de 16 %.
- [ ] Cuotas patronales, destajo y recibo.
- [ ] `/payrollSettings` y `/timeAttendenceSettings`: parámetros con vigencia, turnos y festivos.
- [ ] `/benefits`: reemplazar datos fijos.
- [ ] Decidir integración con un sistema certificado o PAC para cálculo y timbrado.

```text
Sesión 9: nómina.
Con la sección 4 del desglose y bd/01_nom_payroll.sql, revisa qué ofrece la API (hoy se vio TimeEntries). Primero preséntame un plan: integrar un proveedor certificado o desarrollar. No programes tarifas ni cuotas de memoria; toma valores vigentes de fuentes oficiales y cítalas. Después construye configuración y cálculo por periodo.
Listo cuando: un periodo de prueba se calcula desde la jornada y el contador valida un recibo.
```

## Sesión 10: contabilidad real y flujo de efectivo

- [ ] Catálogo de cuentas, reglas contables, pólizas, periodos y cierre.
- [ ] Balance, resultados, flujo y balanza derivados de pólizas y en solo lectura.
- [ ] Quitar la edición manual de saldos.
- [ ] PTU sobre renta gravable e impuestos según régimen, validados por el contador.
- [ ] `/cashFlow`: real y proyectado a 13 semanas.
- [ ] `/taxes`: papel de trabajo mensual.

```text
Sesión 10: contabilidad.
Con bd/05_fin_finance.sql y la sección 2.2 del desglose, verifica la API contable o documenta sus contratos. Convierte AccountingModule.jsx en reportes de solo lectura desde pólizas, divídelo en archivos por pestaña, quita la edición de saldos y construye /cashFlow. Los criterios fiscales quedan para validación del contador.
Listo cuando: una póliza de prueba se refleja en balanza, balance, resultados y flujo, y todo cuadra.
```

## Sesión 11: tableros y costos

- [ ] `/generalDashboard` y `/salesIncomes`: indicadores y alertas de cumplimiento.
- [ ] `/controlCosts`: costo y margen por servicio, agencia y modalidad.
- [ ] `/company` y `/compliance` si no se cubrieron antes.

```text
Sesión 11: tableros y costos.
Con la sección 5 del desglose, construye los tableros y el costeo usando datos reales de ventas, inventario, nómina y contabilidad. Cada indicador debe decir de dónde sale; no muestres cifras de ejemplo.
Listo cuando: las cifras coinciden con las de los módulos de origen.
```
