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

- [x] Reactivar la validación de sesión comentada como `PRUEBA LOCAL` en `catalogs.index`, `catalogs.$catalogKey`, `employeeAttendence` y `sales`.
- [x] Quitar `loginUser()`, que siempre devuelve `true`.
- [x] Unificar la protección en una ruta layout: `src/routes/__authenticated.jsx`; las pantallas privadas viven en `src/routes/__authenticated/`.
- [x] Filtrar menú y rutas por permisos (`modulo.accion`) de `/login/user-state`. Mapa en `src/access/permissions.js`.
- [x] Revisar `ProtectedRoute` y `PermissionGate`: borrados, junto con `context/` y `types/permissions.ts` (vacíos).
- [x] Quitar textos `REQUIRED` del menú y rutas duplicadas o sin uso (`accountabilityGeneral`, `bonusSettings`, `dashboard`, `settings`).
- [ ] Registro y Recuperar contraseña:
  - [x] Recuperar contraseña conectada: `/forgotPassword` y `/resetPassword` usan `forgot-password` y `reset-password`; el login tiene el enlace.
  - [ ] Registro sigue escribiendo en consola. **Decisión (03-dic-2026): se deja como está por ahora.** `POST /login/register` existe, pero con `AllowSelfRegistration = false` pide sesión con `usuarios.crear` (salvo el primer usuario). Opción para la sesión 3: dar de alta desde `/usersSettings`.

**Falta en el backend para que la recuperación funcione fuera de desarrollo:**
1. Una implementación real de `IEmailSender`; hoy `LogEmailSender` solo escribe el correo en el log (en Development).
2. Configurar `PasswordReset:ResetUrl` = `https://<dominio-del-front>/resetPassword?token={token}`. Sin ella el correo trae solo el código, que también se puede capturar a mano.

**Probado (03-dic-2026):** eslint de los archivos tocados, `vite build` y navegador contra una **API simulada**. Falta repetirlo contra la API real.

**Pendientes detectados:**
- ~~Front sin pantalla de cambio de contraseña.~~ Resuelto en la sesión 3.
- Confirmar el permiso asignado a las pantallas que aún no tienen API (tableros, finanzas, beneficios, configuración).
- El rol de ventas necesita `ventas.ver`, `servicios.ver` y `catalogos.ver` para que `/sales` cargue sus datos.

```text
Sesión 1: acceso, rutas y permisos.
Protege todas las rutas privadas con una sola ruta layout que exija sesión, reactiva lo comentado como "PRUEBA LOCAL" en src/routes y elimina loginUser() de src/api/auth.js. Filtra Sidebar y rutas con los permisos de /login/user-state. Revisa ProtectedRoute y PermissionGate y úsalos o bórralos. Quita los textos REQUIRED del menú. Para Registro y Recuperar contraseña, verifica si la API los soporta; si no, propón retirarlos antes de hacerlo.
Listo cuando: sin sesión ninguna pantalla privada abre y un usuario sin permiso no ve ni entra al módulo.
```

## Sesión 2: registro de jornada contra la API real

- [x] Levantar el backend y probar entrada, salida, resumen semanal, captura, corrección, aceptación y exportación CSV. La captura de un día anterior a registros ya guardados se resolvió después (ver abajo).
- [x] Probar usuario sin empleado ligado y usuario sin permisos (la API responde 403 o `UserHasNoEmployee`).
- [x] Revisar la semana y las horas extra contra lo que calcula la API. Con los valores 2026 aprobados, 72 h dan 48 ordinarias, 9 dobles, 4 triples y 11 fuera de tope. La semana de **46 h (2027) no se probó** con registros: la API no admite horas futuras.
- [x] Revisar uso en teléfono y manejo de zona horaria.
- [ ] Definir una medida temporal si no queda listo a tiempo (propuesta abajo; falta decidir).

**Corregido en el front:**
- En teléfono los registros se muestran en fichas; antes la tabla escondía columnas y botones.
- Fondo gris en las pantallas con sesión cuando el equipo usa modo oscuro (`UserLayout.jsx`).
- Jornada abierta más de 24 h: se avisa al trabajador que la debe cerrar el supervisor.
- Captura de supervisor: con salida se guarda la jornada completa en una sola operación y pide motivo; admite días olvidados.
- Turno nocturno: la salida muestra su fecha. Los parámetros faltantes se nombran en español y dicen dónde aprobarlos.

**Probado (03-dic-2026):** API en el commit `f7cafdd` (sin los cambios locales de Inventory) con una base PostgreSQL desechable y datos de prueba. Trabajador: entrada, salida y aceptación. Supervisor: captura, cierre, corrección y CSV (7 renglones con BOM, corregidos incluidos). Teléfono emulado a 375 px. eslint de los archivos de jornada y `UserLayout.jsx`, y `vite build`.
**No probado:** la base de datos habitual, un teléfono físico, la renovación de sesión a media captura, capturas simultáneas, una semana de 2027 y el guardado del CSV en disco (se leyó el contenido en el navegador).

### Antes de usarlo con datos reales

- Aprobar en Catálogos → Valores de parámetros: `JORNADA_SEMANAL`, `EXTRA_DOBLE_SEM`, `EXTRA_TRIPLE_SEM` y `JORNADA_TOTAL_DIA`, **también los periodos de 2027**. Sin aprobar no hay reparto de extras.
- Dar al supervisor un rol con `nomina.ver`, `nomina.crear`, `nomina.editar` y `catalogos.ver`.
- Capturar cada empleado con su cuenta de usuario.

### Falta en el backend

1. ~~Capturar un día olvidado con registros posteriores.~~ **Resuelto (03-dic-2026, commit `d4a0b2b` de la API, sin desplegar):** `POST /time-entries` (`employeeId`, `clockIn`, `clockOut`, `breakMinutes`, `reason`, `location`; permiso `nomina.crear`) guarda la jornada cerrada y valida el traslape con inicio y fin. El motivo usa la columna de corrección (sin migración) y en el CSV la columna se llama "Motivo de captura o correccion". Probado: 149 pruebas de integración en verde sobre `b4feb10` más estos cambios, y la captura desde el navegador.
2. El rol **Supervisor** sembrado no tiene permisos `nomina.*` (Contador sí). Decidir si se agregan.
3. Anular un registro capturado por error, con motivo y sin borrarlo. Hoy solo se puede corregir.
4. Registros pendientes de conformidad de todas las semanas, y forma de que el trabajador manifieste desacuerdo.
5. Exportación: incluir clave del empleado y totales semanales (ordinarias, dobles, triples); permitir al trabajador exportar lo propio.
6. Resumen semanal de todos los empleados en una sola consulta, para supervisión.
7. Turnos, tolerancias, descansos y festivos: no vi controladores. Los necesita `/timeAttendenceSettings`.
8. Alertas de jornada abierta olvidada (más de 24 h).
9. Zona horaria por centro de trabajo, si habrá personal fuera de la zona de Ciudad de México. Hoy es una sola (`Payroll:TimeZone` en la API y `time.js` en el front).

### Comparación con la sección 6 del desglose

| Requisito de `/employeeAttendence` | Estado |
|---|---|
| Registro electrónico ligado a empleado | Hecho |
| Semana de 46 h | La API toma el valor vigente al lunes de la semana; falta aprobar el de 2027 |
| Extras dobles y triples | Hecho, por acumulado semanal |
| Aceptación del trabajador | Parcial: registro por registro y semana por semana |
| Exportación | Hecho (CSV), sin totales |

**Falta en el front:** `/timeAttendenceSettings` (depende del punto 7), lista de pendientes de aceptar (punto 4) y vista de toda la plantilla (punto 6).

### Requisitos legales: por confirmar

Ninguno se verificó en fuente oficial en esta sesión.
- Obligación del registro electrónico desde el 01-ene-2027, sus datos mínimos y la multa: **por confirmar**.
- Jornada de 46 h en 2027 y calendario hasta 2030: **por confirmar**.
- Topes de extras (9 dobles, 4 triples, 12 h diarias): **por confirmar**.
- Cálculo por acumulado semanal sin tope diario de jornada ordinaria: **por confirmar**.
- La semana del 28-dic-2026 al 03-ene-2027 usa el valor de 2026 (48 h): **por confirmar**.
- Turno nocturno contado completo en el día y la semana en que empieza; jornadas nocturna y mixta, prima dominical y festivos no se calculan: **por confirmar**.
- Plazo de conservación de registros y validez de la aceptación en pantalla: **por confirmar**.

### Medida temporal (propuesta)

Si el sistema no está en producción el 01-ene-2027: hoja diaria con empleado, fecha, entrada, salida, descanso y firma. Después se captura en el sistema desde Supervisión, con motivo. Validar con el contador o abogado que sirve mientras tanto.

```text
Sesión 2: registro de jornada.
Levanta la API y prueba /employeeAttendence de punta a punta (Mi jornada y Supervisión) contra src/api/timeEntries.js y TimeEntriesController. Corrige lo que falle, revisa vista móvil, zona horaria y cálculo semanal. Compara con la sección 6 del desglose y lista lo que falte en front y backend. Los requisitos legales márcalos como "por confirmar" si no los verificas en fuente oficial.
Listo cuando: un trabajador registra su semana, el supervisor la corrige y se exporta el CSV con datos reales.
```

## Sesión 3: usuarios, roles y permisos

- [x] Conectar `/usersSettings`: listado con filtros y paginación, alta con rol, edición de datos, asignar y quitar roles, inactivar y reactivar.
- [x] Conectar `/permissionsSettings`: roles (alta, edición, duplicado, inactivación) y matriz de permisos por módulo. Los módulos llegan en `GET /permissions/matrix`.
- [x] Quitar roles de otro sistema ("Médico", "Paciente"); se muestran los roles base de la API.
- [x] Guardar de verdad.
- [x] Pantalla de cambio de contraseña (`/changePassword`); con `mustChangePassword` el front obliga a pasar por ella.
- [x] Evaluar una pantalla de auditoría (`AuditController`): **conviene** y la API ya la soporta (`GET /audit` y `GET /audit/accesses`, permiso `auditoria.ver`, paginadas). Solo lectura, dos pestañas: cambios y accesos. **Construida después**, ver "Auditoría" abajo.
- [x] Pantalla de auditoría (`/auditSettings`, menú Configuración, permiso `auditoria.ver`).

**Decisiones:** el alta se hace desde `/usersSettings` (`POST /login/register`). No hay pantalla para crear permisos: nacen del código de la API (`PermissionCatalog`). Los roles se inactivan; eliminar y restaurar no se expusieron. En la matriz, marcar una acción marca "Ver" y quitar "Ver" quita las demás.

**Probado (03-dic-2026):** eslint de los archivos tocados, `vite build` y navegador contra la API en el commit `d4a0b2b` (sin cambios locales) con una base PostgreSQL desechable. Cambio de contraseña obligatorio; alta de usuario con rol Ventas; al entrar con él el menú y las rutas quedan filtrados; edición de datos; asignar y quitar rol (incluido el rechazo de quitar el último); inactivar (el inicio de sesión responde 401) y reactivar; crear, editar, inactivar, reactivar y duplicar un rol; guardar permisos y ver el efecto al volver a entrar. Ancho de 375 px emulado sin desbordar la página (la matriz se desplaza dentro de su tabla).
**No probado:** la base de datos habitual, un teléfono físico, una cuenta con permisos parciales de administración (p. ej. `usuarios.crear` sin `roles.editar`, o el 403 al otorgar permisos que no se tienen), ediciones simultáneas (409), cuentas bloqueadas y paginación con más de 20 usuarios.

### Auditoría

Solo lectura, en `src/components/pages/Settings/AuditSettings.jsx` y `audit/`, con `src/api/audit.js`. Pestaña **Cambios**: filtros por entidad (nombre exacto de la tabla), id del registro, usuario y fechas; cada renglón muestra el antes y después por campo. Pestaña **Accesos**: filtros por correo, resultado, fechas y cuenta (se elige desde un renglón, para no teclear el id). 20, 50 o 100 renglones por página. Las fechas se toman como día local completo.

**Probado (03-dic-2026):** eslint de los archivos tocados, `vite build` y navegador contra la API en el commit `de4f0a6` (sin cambios locales) con una base PostgreSQL desechable. Acciones creado, modificado, eliminado y restaurado; detalle de un cambio; filtros de entidad, id, usuario sin resultados, fechas, correo, resultado (contraseña incorrecta y correo desconocido) y cuenta; limpiar filtros; paginación con 32 cambios y 100 por página; enlace en el menú; usuario sin permisos (sin enlace, `/unauthorized` y 403 de la API); hover de un botón; anchos de 375, 1024 y 1440 px.
**No probado:** la base de datos habitual, un teléfono físico, los resultados `bloqueado` y `cuenta_inactiva`, cambios de módulos distintos de usuarios y roles, la paginación de Accesos con más de una página, el mensaje de error con la API caída y el hover de cada botón por separado (es el estilo global).

### Falta en el backend

1. Restablecer la contraseña de otro usuario desde administración, y exigir el cambio en las cuentas creadas por alta (hoy `register` no activa `mustChangePassword`).
2. Desbloquear una cuenta bloqueada; el listado informa `isLockedOut` pero no hay endpoint.
3. Cambiar el correo de una cuenta.
4. Alta con roles en una sola operación; hoy son dos llamadas y el usuario puede quedar sin rol.
5. Auditoría: un endpoint con las entidades presentes en la bitácora (hoy el filtro es texto exacto y el front solo sugiere las tablas de seguridad).
6. Auditoría: filtro por `action` en `GET /audit`.

### Pendiente de decidir

- `/employeeFiles` pide `catalogos.ver`, así que Ventas y Lavador la ven. Conviene revisarlo al conectarla (sesión 4), igual que las cifras fijas del inicio.
- Un cambio de permisos hecho por otra persona puede tardar hasta 5 minutos en reflejarse en el menú de una sesión abierta (caché del front).

```text
Sesión 3: usuarios, roles y permisos.
Revisa UsersController, RolesController, PermissionsController, ModulesController y AuditController con sus DTOs. Reemplaza los datos mock de UsersSettings.jsx y PermissionsSettings.jsx por la API, con alta, edición, inactivación y asignación de permisos. Textos en español y roles del negocio.
Listo cuando: creo un usuario, le asigno un rol y al iniciar sesión ve solo lo permitido.
```

## Sesión 4: expedientes, inicio y limpieza

- [x] `/employeeFiles`: empleados reales. Ya estaba conectada al catálogo `employees` desde la sesión 1; aquí se verificó contra la API.
- [x] Inicio: el `useQuery({ queryFn: useLogin })` ya no existía. Las cifras 12 y 10 salen de `GET /employees/registration-summary` (`nomina.ver`); sin ese permiso se muestra el total de empleados activos (`catalogos.ver`). El monto fijo de nómina se quitó.
- [x] Icono `xmark` del botón del menú: ya estaba importado desde la sesión 1; se verificó en el navegador.
- [ ] `GenericTable`: botones configurables; inactivar en vez de eliminar. No se tocó (fuera del prompt) y hoy ninguna pantalla lo usa: decidir si se borra.
- [x] `/providersSettings` redirige a `/catalogs/suppliers`; `/priceServicesSettings` enlaza a categorías, servicios, paquetes, listas y precios.
- [x] Errores de lint: `npx eslint src` pasa.
- [x] Datos de otro giro: se quitó la sección de paciente en Registro (el envío sigue igual, solo escribe en consola) y se borraron archivos sin uso de otro proyecto (`App.jsx`, `App.css`, `Jobs`, `Skills`, `CardOpinion`, `Email`, `Title`) y el import de `devicon`.

**Probado (03-dic-2026):** `npx eslint src`, `vite build` y navegador contra la API en el commit `de4f0a6` (copia sin cambios locales) con una base PostgreSQL desechable. Inicio como administrador (1 con alta, 3 sin alta) y como Ventas (4 activos); `/employeeFiles` (listado); redirección de proveedores; enlaces de servicios y precios; botón del menú; Registro; inicio a 375 px emulado; sin errores en consola.
**No probado:** la base de datos habitual, un teléfono físico, alta y edición de empleados desde `/employeeFiles`, un usuario sin `catalogos.ver`, el mensaje de error del inicio con la API caída y el envío del formulario de Registro.

### Falta en el backend

1. Total de nómina por periodo, para volver a mostrar el monto en el inicio.
2. `registration-summary` solo cuenta empleados con relación laboral vigente; falta informar cuántos activos no tienen ninguna.
3. Documentos del expediente (adjuntos por empleado): no vi endpoint.

### Pendiente de decidir

- `/employeeFiles` sigue pidiendo `catalogos.ver`, así que Ventas y Lavador pueden verla.
- La pantalla de mantenimiento conserva textos fijos (módulo de Finanzas, `soporte@tuempresa.com`, "menos de 15 minutos").
- Quitar de `package.json` las dependencias que quedaron sin uso (`devicon`, `aos`).

```text
Sesión 4: expedientes, inicio y limpieza.
Conecta /employeeFiles al catálogo de empleados de la API. En HomePage.jsx corrige el useQuery que usa el hook useLogin como queryFn, sustituye cifras fijas por datos disponibles u ocúltalas y registra el icono xmark. Haz que providersSettings y priceServicesSettings lleven a los catálogos. Deja npx eslint src sin errores sin cambiar comportamiento.
Listo cuando: no quedan datos de otro giro y el lint pasa.
```

## Sesión 5: inventario y compras

- [x] Confirmar qué cubren `Lots`, `Purchases`, `Stock` y `StockMovements`.
- [x] `/inventory`: existencias por almacén, lotes, caducidad, movimientos y ajustes (más las alertas de `GET /stock/alerts`).
- [x] `/purchases` y `/purchasesHistory`: alta, edición de borrador, recepción, cancelación e historial.
- [x] Listar lo que falte: conteos, traspasos, consumo por auto, alertas. Ver [Brecha de inventario](Brecha_Inventario.md).
- [x] Actualizar el desglose, que daba el módulo de inventario por crear.
- [x] Traspasos en `/inventory`: envío, detalle y recepción única, completa o parcial (faltante que regresa o se da como merma).
- [x] Conteo físico en `/inventory`: abrir, captura a ciegas por partes, agregar lo no listado, terminar, aplicar y cancelar.

**Probado (03-dic-2026):** eslint de los archivos tocados, `vite build` y navegador contra la API en el commit `de4f0a6` (copia sin cambios locales) con una base PostgreSQL desechable y datos de prueba. Compra de dos partidas, una con lote y caducidad: borrador, recepción, movimiento de entrada y existencia resultantes. Rechazo al recibir sin caducidad. Edición y cancelación de borrador. Merma, rechazo al cancelar la compra con existencia ya usada, reversa de la merma y cancelación de la compra. Saldo inicial, ajuste que suma, ajuste que resta y rechazo de salida sin existencia. Bloqueo, liberación y cambio de caducidad de un lote. Alerta de reorden. Usuario Supervisor: `/purchases` cerrado y recepción desde el historial. Inventario y formulario de compra a 375 px emulado sin desbordar la página.
**No probado:** la base de datos habitual, la API con sus cambios locales sin commit, un teléfono físico, alerta de consumo pendiente (requiere Ventas), movimientos con varias partidas o con lote elegido a mano, filtros uno por uno, paginación con más de 20 renglones, conflictos de edición simultánea (409), usuario sin `productos.ver` o `catalogos.ver`, y el hover de cada botón (es el estilo global).

**Probado, traspasos y conteo (03-dic-2026):** eslint de lo tocado, `vite build` y navegador contra la API en el commit `be96bf6` con una base PostgreSQL desechable. Traspaso de dos partidas (una con lote) enviado por el administrador y recibido por el Supervisor con una partida que regresa y otra en merma; existencia y movimientos correctos en ambos almacenes. Conteo abierto, guardado parcial y reabierto, producto no listado con lote nuevo, captura terminada, rechazo al aplicar quien capturó, aplicado por el Supervisor y existencia ajustada. Vista a ciegas y cancelación de un conteo. Detalle de conteo, lista y traspasos a 375 px emulado sin desbordar la página.
**No probado en traspasos y conteo:** lote elegido a mano, empleado y observaciones, rechazo por existencia insuficiente, faltante gastado después del corte, conflicto de captura simultánea (409), filtros, paginación, formularios de envío, recepción y captura a 375 px, un teléfono físico, el hover de cada botón (es el estilo global) y el formulario de movimientos después de separar el selector de lote (solo eslint y build).

**Falta en el front:** reabasto, autos posibles, diluciones, consumo y costo por auto.
**Falta en el backend:** ver la sección 2 de [Brecha de inventario](Brecha_Inventario.md).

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

- [x] Periodos semanales y quincenales, empleados con alta y conceptos de percepción y deducción. Los conceptos son fijos: no hay catálogo ni clave SAT.
- [x] ISR por tarifa vigente y subsidio al empleo, con valores que el contador aprueba. Se quitó la tasa editable de 16 %.
- [ ] Cuotas patronales, destajo y recibo. **Hechos:** cuotas IMSS, Infonavit, impuesto sobre nómina, aguinaldo (ISR con el art. 174 del Reglamento) y recibo de control en PDF. **Falta:** destajo, PTU, finiquito y timbrado.
- [ ] `/payrollSettings` y `/timeAttendenceSettings`: parámetros con vigencia, turnos y festivos. **Hechos:** `/payrollSettings` (valores y tarifas con vigencia, fuente y aprobación; descansos obligatorios). **Falta:** turnos y `/timeAttendenceSettings`.
- [ ] `/benefits`: reemplazar datos fijos.
- [x] Decidir integración o desarrollo. **04-dic-2026:** se decidió desarrollar el cálculo ([plan y valores oficiales](Plan_Nomina_Sesion9.md)). El timbrado queda para un PAC, sin elegir.
- [ ] El contador revisa los valores, los criterios y valida un recibo.

**Estado (04-dic-2026):** la API está en la rama `feat/nomina-calculo` (worktree `.claude/worktrees/payroll-calc`) y el front en la rama `feat/nomina`; **con commit, sin subir y sin llegar a `main`**. Las pantallas necesitan esa rama de la API.
**Probado:** 181 pruebas de la API (con PostgreSQL desechable), entre ellas un periodo completo desde la jornada con cifras calculadas a mano; `eslint` de los archivos de nómina y `vite build`; en navegador contra esa API: aprobar un valor, calcular sin valores aprobados, calcular, recibo, bono, recálculo, visto bueno, cierre y descansos. El aguinaldo, en navegador: crear el año, calcular, recibo y sus requisitos. El PDF se generó fuera del navegador con los datos de esas pruebas.
**No probado:** validación del contador; datos reales de la empresa; periodo quincenal en pantalla; usuario sin permisos o solo con `nomina.ver` en pantalla; agregar o quitar descansos en pantalla; incidencias, visto bueno y cierre del aguinaldo en pantalla (sí en las pruebas de la API); aguinaldo proporcional contra la base de datos (sí en el cálculo); descarga del PDF desde el botón; la vista en móvil (el menú lateral abierto la tapa).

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
