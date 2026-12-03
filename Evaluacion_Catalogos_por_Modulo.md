# Evaluación de catálogos por módulo — ERP lavado de autos de agencia

**Base:** `Catalogos_Sistema_Lavado_Autos_Agencia.md` v1.1 contra el código en `src/` (rama `main`).
**Método:** lectura de código. No se ejecutó la aplicación ni el build.

## 0. Actualización: alineación con el backend

**Respuestas del 03-dic-2026:** la venta al público se conserva junto con las órdenes de agencia; el front consume la API de otro repositorio (`Back/REST API/.NET/MonoliticModulares/WS-02-ERP-SYSTEM_11_2026`).

Las secciones 1 a 3 describen el front **antes** de este cambio.

### Qué quedó implementado

- Cliente HTTP para `/api/v1` (sobre `result.data`, errores `ProblemDetails`, renovación de sesión) y proxy de Vite.
- Inicio y cierre de sesión contra `/login`.
- Menú **Catálogos** (`/catalogs`) con 37 catálogos: alta, edición, inactivación con motivo, reactivación y vigencias; acciones según permisos.

### Verificación

`vite build` y ESLint de los archivos nuevos pasan. Las pantallas se probaron en el navegador con respuestas **simuladas**; falta probar contra la API real. Los campos de cada formulario se compararon con los contratos `*Input` del backend.

### Qué falta

| Pendiente | Detalle |
|-----------|---------|
| Probar con la API real | Levantar el backend y recorrer los catálogos |
| Precios por volumen | `tiers` de `price-list-lines` no se captura |
| Claves SAT | `sat-keys` no tiene pantalla |
| Acciones de consulta | Cobertura, conversión de unidades, resumen de paquete, listas por vencer |
| Proteger pantallas anteriores | `loginUser()` sigue regresando `true` |
| Registrar la venta al público | `/sales` ya lee servicios, tamaños, precios (lista general) e impuestos de la API y valida la selección; no hay endpoint para guardar la venta, así que el folio es provisional |
| Órdenes de servicio, inventario, compras, nómina | No encontré controladores en la API |

### Diferencia entre las dos fuentes del modelo de datos

La API implementa los catálogos según el documento de catálogos. `Datos/SQL/POSTGRESQL/ERP_SYSTEM/01_esquema.sql` tiene un diseño distinto (por ejemplo, `cat.productos` mezcla productos y servicios y `cat.precios_producto` no distingue tamaño ni modalidad). El front se alineó con **la API**. Para ventas, inventario y nómina, que aún no tienen endpoints, conviene decidir cómo se ajusta ese SQL.

Al revisar el backend, sus cambios del módulo de catálogos estaban **sin commit**; si cambian los contratos, hay que ajustar `src/catalogs/definitions.js`.

## 1. Resumen

- **Ninguno de los 27 catálogos está implementado** como tal (alta, consulta, edición, baja lógica y datos persistentes).
- Solo hay datos fijos de ejemplo que rozan algunos: servicios, precios, empleados e IVA.
- El backend vive en otro repositorio (ver §0). Las pantallas anteriores usan datos en memoria y los cambios se pierden al recargar.
- Varias pantallas traen datos de otro giro (clínica, tecnología, mercancías) que no corresponden al documento.

Estados usados: **Falta** (no existe), **Vacía** (la ruta muestra "Mantenimiento"), **Maqueta** (pantalla con datos fijos), **Modificar** (la maqueta contradice el documento).

## 2. Matriz de los 27 catálogos

| # | Catálogo | Dónde debe verse | Estado actual | Fase |
|---|----------|------------------|---------------|:----:|
| 1 | Unidades de medida | Inventario / Configuración | Falta (sin pantalla ni menú) | 1 |
| 2 | Categorías de producto | Inventario / Configuración | Falta | 1 |
| 3 | Marcas de producto | Inventario / Configuración | Falta | 1 |
| 4 | Proveedores | `/providersSettings` | Vacía | 1 |
| 5 | Productos / insumos | `/inventory` | Vacía | 2 |
| 6 | Tipos de vehículo | Configuración | Falta | 1 |
| 7 | Categorías de servicio | Configuración | Falta | 1 |
| 8 | Servicios | `/priceServicesSettings` | Vacía; 6 servicios fijos en `Sales.jsx` | 2 |
| 9 | Tiempos estándar | Detalle de servicio | Falta | 2 |
| 10 | Receta de consumo | Detalle de servicio | Falta | 2 |
| 11 | Paquetes | `/priceServicesSettings` | Falta | 3 |
| 12 | Listas de precios | `/priceServicesSettings` | Falta; un precio único por servicio en `Sales.jsx` | 3 |
| 13 | Clientes y sucursales | Ventas / Configuración | Falta | 3 |
| 14 | Contactos de cliente | Detalle de cliente | Falta | 3 |
| 15 | Marcas y modelos de vehículo | Configuración | Falta | 3 |
| 16 | Equipos y herramientas | Operación | Falta | 4 |
| 17 | Bahías | Operación | Falta | 4 |
| 18 | Puestos y personal | `/employeeFiles` | Modificar: la tabla muestra roles, no empleados | 2 |
| 19 | Estatus de orden | Sistema | Falta (no existen órdenes) | 4 |
| 20 | Motivos | Sistema | Falta; solo motivos de incidencia de asistencia | 1 |
| 21 | Checklist y tipos de daño | Recepción / Entrega | Falta | 4 |
| 22 | Impuestos y claves SAT | Sistema | Falta; `IVA_RATE = 0.16` fijo | 1 |
| 23 | Modalidades de servicio | Sistema | Falta | 1 |
| 24 | Almacenes | Inventario | Falta | 2 |
| 25 | Unidades móviles | Operación | Falta | 4 |
| 26 | Tarifas de destajo | `/payrollSettings` | Vacía | 5 |
| 27 | Tipos de relación laboral | Recursos Humanos | Falta | 2 |

## 3. Evaluación por sección del proyecto

### 3.1 Acceso, usuarios y permisos

| Pantalla | Modificar | Implementar |
|----------|-----------|-------------|
| Login (`Login.jsx`, `api/auth.js`) | `handleSubmit` navega a `/homePage` sin validar; `loginUser` regresa `true` antes de llamar a la API | Autenticación real y manejo de sesión |
| Protección de rutas | `__authenticated.jsx` tiene `isAuthenticated = true`; `ProtectedRoute` importa de `AuthProvider.jsx`, que está vacío | Contexto de autenticación y guardas por rol |
| `/usersSettings` | Roles "Paciente" y "Médico" en los datos | Usuarios con los roles de §9, ligados a empleado |
| `/permissionsSettings` | Roles Administrador, Médico y Recepcionista; módulos "citas" y "expedientes" | Roles Administrador, Gerente, Compras/Almacén, Comercial, Supervisor y Operario; matriz CRUD por catálogo; bitácora |
| `Sidebar.jsx` | `menuPacientes` no está definido: si `user_role` es `paciente`, el menú falla | Menú filtrado por rol y grupo "Catálogos" |

### 3.2 Recursos Humanos (catálogos 18, 26, 27)

| Pantalla | Modificar | Implementar |
|----------|-----------|-------------|
| `/employeeFiles` | Cambiar `ROLES_PERMISOS_MOCK` por empleados | Campos de §8.3: puesto, nivel de habilidad, modalidades, relación laboral, esquema de pago, datos IMSS condicionales, vigencias |
| `/employeeAttendence` | Departamentos Tecnología y Finanzas; "Exportar CSV" y "Cierre de Quincena" sin acción | Ligar al catálogo de personal; periodicidad semanal o quincenal |
| `/payrollCalculate` | Captura manual de sueldo y tasa de impuesto, sin empleado | Selección de empleado; fijo, destajo y mixto; envío a Nómina (`CON_ALTA`) o Gastos (`SIN_ALTA`) |
| Recibo PDF | Usa `doc.autoTable` con `import 'jspdf-autotable'`; en la versión instalada (5.0.9) eso no agrega el método, así que la descarga debe fallar | Usar `autoTable(doc, {...})` y leer la posición final desde `doc.lastAutoTable` |
| `/benefits` | Prestaciones de oficina (home office, SGMM) | Aplicarlas solo a personal `CON_ALTA` |
| `/payrollSettings`, `/timeAttendenceSettings` | Vacías | Tarifas de destajo, reglas de reparto, parámetros de asistencia |
| `/bonusSettings` | Vacía y sin entrada en el menú | Decidir si se integra a destajo o se elimina |

### 3.3 Ventas y órdenes de servicio (catálogos 8, 11–15, 19–23)

`/sales` es la pantalla más avanzada, pero es un punto de venta al público. El documento define venta a agencias.

| Modificar | Implementar |
|-----------|-------------|
| `CATALOG` fijo en `Sales.jsx` con códigos `LV-BAS`, etc. | Leer del catálogo con códigos `SRV-<CAT>-###` |
| Precio único | Precio por tamaño de vehículo y modalidad; convenio y luego lista general |
| "Público en general" y captura de RFC y razón social | Selección de agencia y sucursal con datos fiscales completos |
| "Aromatizante" vendido como servicio | Definir si es insumo o servicio adicional |
| IVA fijo | Catálogo de impuestos (16 % / 8 %) |
| Folio generado con `Date.now()` | Folio consecutivo del servidor |
| Flujo venta → ticket | Orden con VIN, modalidad, checklist, fotos, estatus `REG` → `FAC` |

`/salesHistory` está vacía: falta historial con estatus y filtros por agencia.

### 3.4 Compras e inventario (catálogos 1–5, 10, 20, 24)

`/inventory`, `/purchases`, `/purchasesHistory` y `/providersSettings` están vacías. Falta:

- Productos con unidad de compra y consumo, factor, dilución, hoja de seguridad, lote y caducidad.
- Existencias por almacén, traspasos a unidad móvil, conteos físicos y ajustes con motivo.
- Entradas por compra ligadas a proveedor, con costo promedio.
- Salida automática por receta al cerrar la orden, FEFO y alertas de reorden.

### 3.5 Finanzas

| Pantalla | Modificar | Implementar |
|----------|-----------|-------------|
| `/accountingModule` | Cuentas fijas de "mercancías" | Alimentar ingresos, costo de insumos y mano de obra desde operaciones; catálogo de cuentas (no está en el documento) |
| `/accountPerPay` | Proveedores y facturas fijos | Ligar a proveedores y compras |
| `/cashFlow`, `/controlCosts` | Vacías | Flujo real; costo por servicio (receta + destajo) |
| Facturación | No hay pantalla ni menú | CFDI 4.0, consolidación, desglose de paquetes, catálogos SAT |

### 3.6 Tableros y KPIs

`/generalDashboard` y `/salesIncomes` están vacías. Dependen de órdenes, tiempos y recetas: unidades por agencia y tamaño, ticket promedio, desviación de consumo, eficiencia, retrabajo, ocupación de bahías y personal `SIN_ALTA`.

### 3.7 Componentes y base técnica

| Elemento | Modificar | Implementar |
|----------|-----------|-------------|
| `GenericTable.jsx` | El botón dice "Registrar Empleado" y solo avanza de página; ofrece "Eliminar" | Botón configurable (`onCreate`), "Inactivar" en lugar de eliminar, filtro de activos |
| `apiClient.js` | URL fija a `localhost:3009`; ignora `options.headers`; devuelve texto en error y `undefined` en otros casos | URL por variable de entorno y errores uniformes |
| Rutas | Cada ruta repite la verificación de sesión | Un solo layout autenticado |
| `Maintaince.jsx` | El mismo texto de Finanzas aparece en todos los módulos vacíos | Mensaje "En construcción" por módulo |
| Catálogos | No existe componente común | Plantilla de catálogo (tabla, formulario, validación, baja lógica, auditoría) |

## 4. Correcciones sugeridas al documento de catálogos

| Sección | Hallazgo | Propuesta |
|---------|----------|-----------|
| §2 / catálogo 3 y 4 | Marcas de producto y Proveedores no tienen definición de campos | Agregar sus secciones; proveedor con datos fiscales, crédito y contacto |
| §8.3 | Puestos solo lista nombres sugeridos | Definir campos de `cat.puesto` |
| §5.3, §5.7, §6.2, §8.3.2 | `servicio_incompatible`, `producto_almacen`, `lista_precio_escala` y `regla_reparto` no están en el mapa ni tienen campos | Definirlas |
| §3.3 | Faltan prefijos de proveedor, empleado, almacén y unidad móvil | Agregarlos |
| §3.1 vs §5.1 | Tipo de vehículo usa `estatus` y las generales usan `activo` | Aclarar cuál manda |
| §3.2 vs §4.3 | El costo estándar se versiona, pero es una columna del producto | Tabla `producto_costo` con vigencias |
| §5.4, §5.5 vs §5.6 | `id_modalidad` no aparece en las tablas de campos de tiempos y recetas | Agregarlo, también a la llave única |
| §5.5 ejemplo | Faltan `SUV3` y `VAN` | Completar o indicar que no se ofrecen |
| §8.2 vs §5.6 | La bahía tipo `MOVIL` se confunde con la unidad móvil | Precisar que es el espacio en la agencia |
| §9 | Sin permisos explícitos para proveedores, checklist, modalidades e impuestos | Completar la matriz |
| §9 | La inactivación exige motivo, pero `cat.motivo` no tiene tipo para ello | Agregar `INACTIVACION` o usar texto libre |
| Alcance | Usuarios, roles y bitácora no están definidos | Documento o sección de seguridad |

## 5. Orden de implementación recomendado

| Fase | Contenido | Resultado |
|:----:|-----------|-----------|
| 0 | Autenticación, roles, API y base de datos, plantilla de catálogo | Base para todo lo demás |
| 1 | Catálogos 1–4, 6, 7, 20, 22, 23 | Catálogos base |
| 2 | Catálogos 5, 8–10, 18, 24, 27 | Productos, servicios y personal |
| 3 | Catálogos 11–15 | Venta a agencias con precios correctos |
| 4 | Catálogos 16, 17, 19, 21, 25 y órdenes de servicio | Operación en instalación y en sitio |
| 5 | Catálogo 26, nómina/gastos, inventario automático | Costeo real |
| 6 | Facturación CFDI y tableros | Cierre administrativo |

## 6. Decisiones pendientes

Las de §12 del documento siguen abiertas: facturación por orden o consolidada, claves SAT, personal sin alta, precio en sitio y calibración de recetas. Las dos preguntas sobre venta al público y backend quedaron respondidas en §0.
