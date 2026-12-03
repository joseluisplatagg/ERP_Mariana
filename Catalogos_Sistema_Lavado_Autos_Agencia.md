# Catálogos del Sistema — Servicio de Lavado y Preparación de Autos de Agencia

**Documento:** Instrucciones y reglas de los catálogos maestros
**Versión:** 1.1 (incorpora decisiones del 03-dic-2026: servicio en instalación y en sitio, tamaños extensibles, personal con y sin alta)
**Fecha:** 03-dic-2026
**Alcance:** Catálogos que alimentan los módulos de Inventario, Venta/Órdenes de servicio, Facturación (CFDI 4.0), Nómina/Gastos y Reportes/KPIs.
**Esquema de BD sugerido:** `cat` (PostgreSQL)

---

## 1. Propósito

Este documento define **qué catálogos existen, qué campos tienen, cómo se codifican y qué reglas deben cumplir** en un sistema para una empresa que lava y prepara vehículos de **agencias automotrices** (unidades nuevas, seminuevas, de piso de exhibición y unidades que salen del taller de servicio).

El negocio tiene tres particularidades que definen el diseño:

1. **El cliente es una empresa (la agencia), no una persona.** Se trabaja con convenios, listas de precios negociadas, órdenes por lote y facturación consolidada.
2. **El precio y el tiempo dependen del tamaño del vehículo.** Un mismo servicio cuesta y tarda distinto en un compacto que en una pickup o una SUV de 3 filas.
3. **Cada servicio consume insumos.** Para controlar costos y existencias, cada servicio tiene una *receta de consumo* (insumos por tipo de vehículo).
4. **Se trabaja en dos modalidades:** en **instalaciones propias** y **en sitio** (dentro de la agencia, con unidad móvil). La modalidad puede cambiar precio, tiempo, equipo y almacén del que salen los insumos.

---

## 2. Mapa de catálogos

| # | Catálogo | Tabla sugerida | Tipo | Usado por |
|---|----------|----------------|------|-----------|
| 1 | Unidades de medida | `cat.unidad_medida` | Base | Productos, Recetas, Facturación |
| 2 | Categorías de producto | `cat.categoria_producto` | Base | Productos, Reportes |
| 3 | Marcas de producto | `cat.marca_producto` | Base | Productos |
| 4 | Proveedores | `cat.proveedor` | Base | Productos, Inventario, Gastos |
| 5 | **Productos / Insumos** | `cat.producto` | **Principal** | Inventario, Recetas, Gastos |
| 6 | Tipos de vehículo (tamaño) | `cat.tipo_vehiculo` | Base | Servicios, Precios, Órdenes |
| 7 | Categorías de servicio | `cat.categoria_servicio` | Base | Servicios, Reportes |
| 8 | **Servicios** | `cat.servicio` | **Principal** | Órdenes, Venta, Facturación |
| 9 | Tiempos estándar por servicio | `cat.servicio_tiempo` | Detalle | Programación, KPIs |
| 10 | Receta de consumo (servicio–insumo) | `cat.servicio_insumo` | Detalle | Inventario, Costeo |
| 11 | Paquetes | `cat.paquete` + `cat.paquete_servicio` | Principal | Venta |
| 12 | Listas de precios | `cat.lista_precio` + `cat.lista_precio_detalle` | Principal | Venta, Facturación |
| 13 | Clientes (agencias) y sucursales | `cat.cliente` + `cat.cliente_sucursal` | Principal | Órdenes, Facturación |
| 14 | Contactos de cliente | `cat.cliente_contacto` | Detalle | Órdenes, Notificaciones |
| 15 | Marcas y modelos de vehículo | `cat.vehiculo_marca` + `cat.vehiculo_modelo` | Base | Órdenes |
| 16 | Equipos y herramientas | `cat.equipo` | Operativo | Servicios, Mantenimiento |
| 17 | Bahías / estaciones de trabajo | `cat.bahia` | Operativo | Programación |
| 18 | Puestos y personal operativo | `cat.puesto` + `cat.empleado` | Operativo | Órdenes, Nómina |
| 19 | Estatus de orden | `cat.estatus_orden` | Sistema | Órdenes, Reportes |
| 20 | Motivos (cancelación, retrabajo, merma) | `cat.motivo` | Sistema | Órdenes, Inventario |
| 21 | Checklist de inspección y tipos de daño | `cat.checklist_item` + `cat.tipo_danio` | Operativo | Recepción / Entrega |
| 22 | Impuestos y claves fiscales | `cat.impuesto`, `cat.sat_*` | Sistema | Facturación |
| 23 | Modalidades de servicio | `cat.modalidad_servicio` | Sistema | Servicios, Precios, Órdenes |
| 24 | Almacenes (central y móviles) | `cat.almacen` | Base | Inventario, Órdenes |
| 25 | Unidades móviles | `cat.unidad_movil` | Operativo | Órdenes en sitio, Programación |
| 26 | Tarifas de destajo | `cat.tarifa_destajo` | Detalle | Nómina, KPIs |
| 27 | Tipos de relación laboral | `cat.tipo_relacion_laboral` | Sistema | Personal, Nómina |

```mermaid
erDiagram
    CATEGORIA_PRODUCTO ||--o{ PRODUCTO : clasifica
    UNIDAD_MEDIDA ||--o{ PRODUCTO : "unidad compra / consumo"
    PROVEEDOR ||--o{ PRODUCTO : surte
    CATEGORIA_SERVICIO ||--o{ SERVICIO : clasifica
    SERVICIO ||--o{ SERVICIO_TIEMPO : "tiempo por tamaño"
    TIPO_VEHICULO ||--o{ SERVICIO_TIEMPO : ""
    SERVICIO ||--o{ SERVICIO_INSUMO : "receta"
    PRODUCTO ||--o{ SERVICIO_INSUMO : "se consume en"
    TIPO_VEHICULO ||--o{ SERVICIO_INSUMO : ""
    PAQUETE ||--o{ PAQUETE_SERVICIO : incluye
    SERVICIO ||--o{ PAQUETE_SERVICIO : ""
    LISTA_PRECIO ||--o{ LISTA_PRECIO_DETALLE : contiene
    SERVICIO ||--o{ LISTA_PRECIO_DETALLE : ""
    PAQUETE ||--o{ LISTA_PRECIO_DETALLE : ""
    TIPO_VEHICULO ||--o{ LISTA_PRECIO_DETALLE : ""
    CLIENTE ||--o{ CLIENTE_SUCURSAL : tiene
    LISTA_PRECIO ||--o{ CLIENTE : "asignada a"
    VEHICULO_MARCA ||--o{ VEHICULO_MODELO : tiene
    TIPO_VEHICULO ||--o{ VEHICULO_MODELO : "tamaño por defecto"
```

---

## 3. Convenciones generales (aplican a todos los catálogos)

### 3.1 Campos obligatorios en toda tabla de catálogo

| Campo | Tipo | Regla |
|-------|------|-------|
| `id` | `bigint` identity / `uuid` | Llave técnica. Nunca se muestra ni se edita. |
| `codigo` | `varchar(20)` | Llave de negocio. **Única**, en mayúsculas, sin espacios ni acentos. Inmutable una vez que tiene movimientos. |
| `nombre` | `varchar(120)` | Obligatorio. Único dentro de su catálogo (comparación sin mayúsculas ni acentos). |
| `descripcion` | `text` | Opcional. |
| `activo` | `boolean` | Default `true`. Ver regla de baja lógica. |
| `creado_en`, `creado_por` | `timestamptz`, `bigint` | Auditoría, llenado por el sistema. |
| `modificado_en`, `modificado_por` | `timestamptz`, `bigint` | Auditoría, llenado por el sistema. |

### 3.2 Reglas transversales

1. **Baja lógica, nunca física.** Un registro con movimientos (órdenes, inventario, facturas) no se elimina: se marca `activo = false`. Solo se permite borrado físico si nunca fue referenciado.
2. **Inactivo ≠ invisible en históricos.** Un registro inactivo no aparece en listas de selección para operaciones nuevas, pero sí en consultas, reportes y documentos ya emitidos.
3. **El código es inmutable** después del primer uso. Si se requiere un código distinto, se crea un registro nuevo y se inactiva el anterior.
4. **Normalización de texto:** `codigo` en mayúsculas; `nombre` con *trim* y sin espacios dobles. La unicidad se valida con `lower(unaccent(nombre))`.
5. **Vigencias en lugar de sobrescritura** para todo lo que afecte dinero o tiempo (precios, costos estándar, recetas, tiempos estándar): se agrega `vigente_desde` / `vigente_hasta` y no se edita el valor histórico.
6. **Montos** en `numeric(14,2)`; **cantidades de insumo** en `numeric(14,4)`; **porcentajes** en `numeric(5,2)`. Nunca `float`.
7. **Moneda base MXN.** Los precios se capturan sin IVA; el impuesto se calcula a partir del catálogo de impuestos.
8. **Permisos:** solo los roles autorizados (ver §8) pueden crear, editar o inactivar. Todo cambio queda en bitácora.

### 3.3 Nomenclatura de códigos

| Catálogo | Prefijo | Ejemplo |
|----------|---------|---------|
| Producto / insumo | `INS-` + categoría + consecutivo | `INS-QUI-0001` |
| Servicio | `SRV-` + categoría + consecutivo | `SRV-EXT-001` |
| Paquete | `PAQ-` | `PAQ-ENTREGA-01` |
| Tipo de vehículo | 2–3 letras | `CMP`, `SED`, `SUV`, `SUV3`, `PKP`, `VAN` |
| Cliente (agencia) | `CLI-` + consecutivo | `CLI-0012` |
| Sucursal de cliente | código cliente + `-` + 2 dígitos | `CLI-0012-01` |
| Lista de precios | `LP-` + año + consecutivo | `LP-2027-03` |
| Equipo | `EQ-` + tipo + consecutivo | `EQ-HID-003` |
| Bahía | `BH-` + consecutivo | `BH-01` |

---

## 4. Catálogos de productos (insumos)

### 4.1 Unidades de medida — `cat.unidad_medida`

| Campo | Regla |
|-------|-------|
| `codigo` | `L`, `ML`, `KG`, `G`, `PZA`, `GAL`, `CJA`, `SRV` |
| `nombre` | Litro, Mililitro, Kilogramo, Gramo, Pieza, Galón, Caja, Servicio |
| `tipo` | `VOLUMEN`, `PESO`, `PIEZA`, `SERVICIO` |
| `clave_sat` | Clave del catálogo c_ClaveUnidad (p. ej. `LTR` litro, `KGM` kilogramo, `H87` pieza, `E48` unidad de servicio) |
| `factor_base` | Conversión a la unidad base de su tipo (ML = 0.001 L; GAL ≈ 3.785 L) |

**Reglas**
- Solo se puede convertir entre unidades del **mismo tipo**.
- Cada producto tiene **unidad de compra** y **unidad de consumo** (ej. se compra en garrafa de 20 L, se consume en mL). El sistema convierte con `factor_conversion` del producto.

### 4.2 Categorías de producto — `cat.categoria_producto`

Estructura jerárquica de 2 niveles (`id_padre` opcional).

| Código | Categoría | Ejemplos de subcategoría |
|--------|-----------|--------------------------|
| `QUI` | Químicos de lavado | Shampoo, prelavado/espuma, desengrasante, limpiador multiusos (APC), limpiador de rines, removedor de insectos/savia |
| `PRO` | Protección y acabado | Cera líquida/pasta, sellador sintético, cera en spray, recubrimiento cerámico, abrillantador de llantas, renovador de plásticos exteriores |
| `INT` | Cuidado de interiores | Limpiador de vestiduras, acondicionador de piel, limpiador de tablero, limpiador de vidrios, desodorizante/aromatizante, quitamanchas |
| `DES` | Descontaminación y corrección | Barra de arcilla (clay), lubricante para clay, descontaminante férrico, compuesto de pulido, abrillantador |
| `CON` | Consumibles | Toallas de microfibra, esponjas/guantes de lavado, aplicadores, pads de pulido, cepillos, bolsas, cubre-asientos y cubre-pisos de papel, cinta de enmascarar |
| `SEG` | Seguridad (EPP) | Guantes de nitrilo, lentes, cubrebocas, botas, mandiles |
| `REF` | Refacciones de equipo | Boquillas, mangueras, filtros, empaques |
| `AGU` | Agua y tratamiento | Suavizante de agua, resina, sal para suavizador |

**Reglas**
- Un producto pertenece a **una sola** subcategoría.
- No se puede inactivar una categoría con productos activos.

### 4.3 Catálogo de productos / insumos — `cat.producto`

| Campo | Tipo | Obligatorio | Regla |
|-------|------|:-----------:|-------|
| `codigo` | varchar(20) | ✔ | `INS-<CAT>-####` |
| `nombre` | varchar(120) | ✔ | Nombre genérico + presentación: "Shampoo pH neutro 20 L" |
| `id_categoria` | FK | ✔ | Subcategoría (nivel 2) |
| `id_marca` | FK | — | Marca comercial |
| `id_proveedor_preferente` | FK | — | Proveedor por defecto para compras |
| `sku_proveedor` | varchar(40) | — | Código del proveedor |
| `codigo_barras` | varchar(30) | — | EAN/UPC si existe |
| `id_unidad_compra` | FK | ✔ | Ej. garrafa, caja, pieza |
| `id_unidad_consumo` | FK | ✔ | Ej. mL, pieza |
| `factor_conversion` | numeric(14,4) | ✔ | Unidades de consumo por unidad de compra (garrafa 20 L → 20 000 mL) |
| `es_concentrado` | boolean | ✔ | Si requiere dilución |
| `dilucion_recomendada` | varchar(20) | Cond. | Obligatorio si `es_concentrado`. Formato `1:N` (ej. `1:10`) |
| `rendimiento_estimado` | numeric | — | Servicios aproximados por unidad de compra (referencia) |
| `costo_estandar` | numeric(14,4) | ✔ | Costo por unidad de consumo; se versiona por vigencia |
| `metodo_costeo` | enum | ✔ | `PROMEDIO` (recomendado) o `ULTIMO` |
| `stock_minimo` / `stock_maximo` | numeric | ✔ | En unidad de consumo; `max > min ≥ 0` |
| `punto_reorden` | numeric | ✔ | Entre mínimo y máximo |
| `maneja_lote` | boolean | ✔ | `true` para químicos |
| `maneja_caducidad` | boolean | ✔ | `true` para químicos con vida útil |
| `es_peligroso` | boolean | ✔ | Corrosivo, inflamable, irritante |
| `hoja_seguridad_url` | text | Cond. | **Obligatoria** si `es_peligroso` (Hoja de Datos de Seguridad, NOM-018-STPS) |
| `es_inventariable` | boolean | ✔ | `false` para artículos que se cargan directo a gasto |
| `es_reutilizable` | boolean | ✔ | Microfibras, pads, guantes de lavado (control por ciclos de uso) |
| `vida_util_usos` | int | Cond. | Obligatorio si `es_reutilizable` |
| `activo` | boolean | ✔ | |

**Reglas de negocio**
1. **Producto peligroso sin hoja de seguridad no se puede activar.**
2. **Concentrados:** la receta de consumo siempre se captura en **producto concentrado** (no en solución diluida), para que el inventario descuente lo que realmente sale del bidón.
3. **Lote y caducidad:** si `maneja_caducidad = true`, las salidas siguen **FEFO** (primero en caducar, primero en salir) y el sistema bloquea consumo de lotes caducados.
4. **Alertas:** existencia ≤ `punto_reorden` genera alerta de compra; existencia ≤ `stock_minimo` genera alerta crítica.
5. **Cambio de costo estándar** solo por rol Compras/Finanzas y con nueva vigencia; no recalcula órdenes cerradas.
6. **Reutilizables:** se dan de baja por desgaste con motivo `MERMA-DESGASTE` cuando alcanzan `vida_util_usos` o por inspección.
7. Un producto **no se puede inactivar** si está en una receta de consumo vigente; primero se sustituye en la receta.

**Ejemplos de registros**

| Código | Nombre | U. compra → consumo | Factor | Concentrado | Dilución | Peligroso |
|--------|--------|--------------------|-------:|:-----------:|:--------:|:---------:|
| INS-QUI-0001 | Shampoo pH neutro 20 L | Garrafa → mL | 20 000 | Sí | 1:100 | No |
| INS-QUI-0002 | Espuma activa prelavado 20 L | Garrafa → mL | 20 000 | Sí | 1:20 | No |
| INS-QUI-0003 | Desengrasante multiusos (APC) 20 L | Garrafa → mL | 20 000 | Sí | 1:10 | Sí |
| INS-QUI-0004 | Limpiador de rines ácido 4 L | Galón → mL | 4 000 | Sí | 1:4 | Sí |
| INS-PRO-0001 | Cera en spray 4 L | Galón → mL | 4 000 | No | — | No |
| INS-PRO-0002 | Abrillantador de llantas 20 L | Garrafa → mL | 20 000 | No | — | No |
| INS-INT-0001 | Limpiador de vidrios 4 L | Galón → mL | 4 000 | No | — | No |
| INS-INT-0002 | Acondicionador de piel 1 L | Botella → mL | 1 000 | No | — | No |
| INS-DES-0001 | Barra de arcilla 100 g | Pieza → pieza | 1 | No | — | No |
| INS-CON-0001 | Toalla microfibra 40×40 | Paquete 12 → pieza | 12 | No | — | No |
| INS-CON-0002 | Cubre-asiento de papel | Caja 500 → pieza | 500 | No | — | No |

> Las diluciones son ilustrativas; deben tomarse de la ficha técnica de cada fabricante.

---

## 5. Catálogos de servicios

### 5.1 Tipos de vehículo (tamaño) — `cat.tipo_vehiculo`

Es el catálogo que **multiplica precio, tiempo y consumo**. Arranca con 6 tamaños y está **preparado para agregar nuevos** sin cambios de programación.

| Código | Nombre | Ejemplos de carrocería | Factor tiempo (ref.) | Orden |
|--------|--------|------------------------|:--------------------:|:-----:|
| `CMP` | Compacto / subcompacto | Hatchback, sedán chico | 0.85 | 10 |
| `SED` | Sedán / mediano | Sedán mediano, crossover chico | 1.00 | 20 |
| `SUV` | SUV / crossover | SUV 2 filas | 1.20 | 30 |
| `SUV3` | SUV grande / 3 filas | SUV 3 filas, minivan | 1.40 | 40 |
| `PKP` | Pickup | Doble cabina, cabina sencilla | 1.35 | 50 |
| `VAN` | Van / comercial | Van de pasajeros o carga | 1.60 | 60 |

> El campo `orden` va de 10 en 10 para poder intercalar tamaños nuevos (ej. `MOTO` = 5, `CHA` chasis cabina = 65) sin renumerar.

**Campos**

| Campo | Regla |
|-------|-------|
| `codigo`, `nombre`, `descripcion` | Generales (§3.1) |
| `orden` | Posición en pantallas y reportes |
| `factor_tiempo`, `factor_precio`, `factor_consumo` | Sugeridos para precargar; > 0 |
| `id_tipo_base` | Tamaño del que se copian tiempos, recetas y precios al crearlo (opcional) |
| `estatus` | `BORRADOR` → `ACTIVO` → `INACTIVO` |

**Procedimiento para agregar un tamaño nuevo**
1. Se crea en `BORRADOR`, indicando opcionalmente un `id_tipo_base` y sus factores.
2. El sistema ofrece **precargar** tiempos (§5.4), recetas (§5.5) y precios de la lista general (§6.2) multiplicando los del tipo base por sus factores. Lo precargado queda marcado como `pendiente_validar`.
3. El sistema muestra la lista de servicios **sin tiempo, receta o precio** para el tamaño nuevo.
4. Solo puede pasar a `ACTIVO` cuando todos los servicios activos que se le quieran ofrecer estén completos y validados. Los servicios incompletos simplemente no se ofrecen para ese tamaño.
5. Las listas de **convenio** no se precargan solas: Comercial decide si agrega el tamaño en cada convenio.

**Reglas**
- `factor_*` son **solo valores sugeridos**; el precio, tiempo y consumo reales se capturan por servicio y tamaño.
- Ninguna pantalla, reporte o KPI debe tener los tamaños fijos en el código: siempre se leen de este catálogo.
- Cada **modelo de vehículo** (§7.3) tiene un tipo de vehículo por defecto; en la orden se puede cambiar con justificación.
- Un tamaño con órdenes no se elimina; se inactiva.

### 5.2 Categorías de servicio — `cat.categoria_servicio`

| Código | Categoría | Descripción |
|--------|-----------|-------------|
| `EXT` | Lavado exterior | Lavados de carrocería, rines y llantas |
| `INT` | Interiores | Aspirado, limpieza de plásticos, vidrios, vestiduras |
| `PRE` | Preparación de entrega | Preparación de unidad nueva antes de entregarse al cliente final |
| `PIS` | Piso de exhibición | Mantenimiento de unidades en exhibición |
| `TAL` | Post-servicio de taller | Lavado de cortesía al salir del taller de la agencia |
| `SEM` | Seminuevos | Reacondicionamiento estético de unidades usadas |
| `DET` | Detallado y protección | Descontaminado, encerado, sellado, pulido, cerámico |
| `ESP` | Especiales | Motor, desmanchado, eliminación de olores, retiro de calcomanías |

### 5.3 Catálogo de servicios — `cat.servicio`

| Campo | Tipo | Obligatorio | Regla |
|-------|------|:-----------:|-------|
| `codigo` | varchar(20) | ✔ | `SRV-<CAT>-###` |
| `nombre` | varchar(120) | ✔ | Nombre comercial que verá la agencia en la factura |
| `id_categoria` | FK | ✔ | |
| `descripcion_alcance` | text | ✔ | **Qué incluye y qué no incluye.** Se imprime en cotización/orden |
| `clave_prod_serv_sat` | char(8) | ✔ | Clave c_ClaveProdServ validada contra el catálogo SAT vigente |
| `clave_unidad_sat` | char(3) | ✔ | Normalmente `E48` (Unidad de servicio) |
| `objeto_impuesto` | char(2) | ✔ | Normalmente `02` (sí objeto de impuesto) |
| `id_impuesto` | FK | ✔ | IVA 16 % (o 8 % en región fronteriza, según domicilio de expedición) |
| `modalidades_permitidas` | FK[] | ✔ | `INSTALACION`, `EN_SITIO` o ambas (§5.6) |
| `requiere_agua_presion` | boolean | ✔ | Si en sitio requiere toma de agua/hidrolavadora (o se hace en seco) |
| `requiere_bahia` | boolean | ✔ | Si ocupa estación de lavado |
| `requiere_equipo` | FK[] | — | Equipos necesarios (hidrolavadora, pulidora, extractora…) |
| `requiere_checklist` | boolean | ✔ | Si exige inspección de entrada/salida |
| `requiere_evidencia_foto` | boolean | ✔ | Fotos antes/después obligatorias |
| `nivel_habilidad` | enum | ✔ | `BASICO`, `INTERMEDIO`, `ESPECIALISTA` (filtra quién lo puede ejecutar) |
| `es_adicional` | boolean | ✔ | Solo se vende junto con otro servicio base |
| `garantia_dias` | int | — | Días para reclamar retrabajo sin costo |
| `permite_comision` | boolean | ✔ | Si genera comisión/destajo al operario |
| `activo` | boolean | ✔ | |

**Reglas de negocio**
1. **Un servicio no se puede activar** si no tiene: tiempo estándar para al menos un tipo de vehículo, receta de consumo para esos mismos tipos y precio en la lista base.
2. **Alcance obligatorio y explícito.** Evita disputas con la agencia (ej. "Lavado exterior no incluye descontaminado ni remoción de manchas de agua dura").
3. **Servicios adicionales** (`es_adicional = true`) no pueden ser el único renglón de una orden.
4. **Incompatibilidades:** se registran en `cat.servicio_incompatible` (ej. no vender "Cera en spray" y "Sellador sintético" sobre la misma unidad en la misma orden).
5. **Clave SAT:** se valida contra el catálogo c_ClaveProdServ vigente; si el SAT la depreca, el servicio queda bloqueado para facturar hasta actualizarla.
6. **Cambios en el alcance** generan nueva versión del servicio (`version`, `vigente_desde`); las órdenes abiertas conservan la versión con la que se crearon.

**Ejemplos de servicios**

| Código | Servicio | Cat. | Alcance resumido | Adicional |
|--------|----------|:----:|------------------|:---------:|
| SRV-EXT-001 | Lavado exterior express | EXT | Prelavado, shampoo, enjuague, secado, llantas | No |
| SRV-EXT-002 | Lavado exterior completo | EXT | Express + rines a detalle, marcos de puertas, abrillantador de llantas | No |
| SRV-INT-001 | Aspirado y limpieza interior | INT | Aspirado, tablero, vidrios interiores, tapetes | No |
| SRV-PRE-001 | Preparación de entrega unidad nueva | PRE | Retiro de plásticos y protecciones de transporte, lavado completo, interiores, vidrios, abrillantador, cubre-pisos | No |
| SRV-PIS-001 | Mantenimiento de piso de exhibición | PIS | Retiro de polvo con *quick detailer*, vidrios, llantas, sin agua a presión | No |
| SRV-TAL-001 | Lavado de cortesía post-taller | TAL | Lavado exterior express + aspirado ligero | No |
| SRV-SEM-001 | Reacondicionamiento estético seminuevo | SEM | Lavado completo, interiores a fondo, motor, renovador de plásticos | No |
| SRV-DET-001 | Descontaminado con arcilla | DET | Descontaminante férrico + clay bar en carrocería | Sí |
| SRV-DET-002 | Encerado / sellado | DET | Aplicación de cera o sellador sintético | Sí |
| SRV-DET-003 | Pulido de un paso | DET | Corrección ligera de marcas superficiales | Sí |
| SRV-ESP-001 | Lavado de motor | ESP | Desengrasado y protección de plásticos de motor | Sí |
| SRV-ESP-002 | Desmanchado de vestiduras | ESP | Extracción y tratamiento de manchas en asientos/alfombra | Sí |
| SRV-ESP-003 | Eliminación de olores | ESP | Tratamiento de ozono/enzimático | Sí |

### 5.4 Tiempos estándar — `cat.servicio_tiempo`

| Campo | Regla |
|-------|-------|
| `id_servicio`, `id_tipo_vehiculo` | Llave única junto con `vigente_desde` |
| `minutos_estandar` | > 0. Tiempo de un operario |
| `operarios_sugeridos` | ≥ 1 |
| `minutos_secado_espera` | Tiempos muertos (curado de sellador, secado de vestiduras) |
| `vigente_desde` / `vigente_hasta` | Sin traslapes para la misma combinación |

**Uso:** programación de bahías, cálculo de capacidad diaria, KPI de eficiencia (real vs. estándar) y base para el pago a destajo.

### 5.5 Receta de consumo — `cat.servicio_insumo`

Define **cuánto de cada insumo se consume** por servicio y por tamaño de vehículo.

| Campo | Regla |
|-------|-------|
| `id_servicio`, `id_tipo_vehiculo`, `id_producto` | Llave única junto con `vigente_desde` |
| `cantidad` | En **unidad de consumo** del producto, > 0 |
| `tipo_consumo` | `FIJO` (siempre se descuenta) u `OPCIONAL` (el operario confirma) |
| `tolerancia_pct` | Variación aceptada antes de marcar desviación (ej. 15 %) |

**Reglas**
1. Al **cerrar** una orden, el sistema genera automáticamente la salida de inventario por la receta (consumo teórico).
2. El consumo real se concilia con **conteos físicos periódicos** (recomendado: semanal para químicos). La diferencia se registra como ajuste con motivo y alimenta el KPI de desviación de consumo.
3. Toda receta debe existir para **cada tipo de vehículo** en que el servicio tenga precio.
4. Los productos `es_reutilizable` no se ponen en receta como consumo completo; se registra un *uso* para controlar su vida útil.

**Ejemplo — SRV-EXT-001 Lavado exterior express**

| Producto | CMP | SED | SUV | PKP |
|----------|----:|----:|----:|----:|
| Espuma activa (mL concentrado) | 40 | 50 | 60 | 70 |
| Shampoo pH neutro (mL concentrado) | 15 | 20 | 25 | 30 |
| Abrillantador de llantas (mL) | 20 | 25 | 30 | 35 |
| Toalla microfibra (usos) | 2 | 2 | 3 | 3 |

> Valores de ejemplo para estructurar el catálogo; se calibran con pruebas reales en piso.

### 5.6 Modalidades de servicio — `cat.modalidad_servicio`

Catálogo de sistema (los usuarios no lo editan).

| Código | Nombre | Dónde se trabaja | Almacén de insumos | Recurso |
|--------|--------|------------------|--------------------|---------|
| `INSTALACION` | En instalaciones propias | Bahías propias | Almacén central | Bahía |
| `EN_SITIO` | En sitio (agencia) | Espacio asignado en la sucursal de la agencia | Almacén de la unidad móvil | Unidad móvil |

**Reglas**
1. Toda orden lleva modalidad. Un servicio solo se puede agregar si la modalidad está en sus `modalidades_permitidas`.
2. **Tiempos y recetas pueden variar por modalidad.** `cat.servicio_tiempo` y `cat.servicio_insumo` llevan `id_modalidad` como campo opcional: si es nulo aplica a ambas; si tiene valor, sustituye al genérico (ej. en sitio se usa más *quick detailer* y menos agua).
3. **El precio puede variar por modalidad.** `cat.lista_precio_detalle` lleva `id_modalidad` opcional con la misma lógica, o bien un `recargo_en_sitio` (monto o %) en el encabezado de la lista.
4. En modalidad `EN_SITIO` el consumo se descuenta del **almacén de la unidad móvil** asignada, no del central.
5. La sucursal de la agencia debe tener `permite_servicio_en_sitio = true` para programar órdenes en sitio (§7.2).

### 5.7 Almacenes — `cat.almacen`

| Campo | Regla |
|-------|-------|
| `codigo`, `nombre` | `ALM-CEN` Almacén central, `ALM-MOV-01` Unidad móvil 01 |
| `tipo` | `CENTRAL` o `MOVIL` |
| `id_unidad_movil` | Obligatorio si `tipo = MOVIL` |
| `responsable` | Empleado encargado |

**Reglas**
- Los almacenes móviles se surten por **traspaso** desde el central (salida de uno, entrada en otro, mismo documento).
- Cada almacén móvil tiene su propio stock mínimo por producto (`cat.producto_almacen`), normalmente lo de una jornada o una semana.
- Los químicos peligrosos en almacén móvil solo se trasladan en su envase original o en envases rotulados.
- Conteo físico del almacén móvil al **cierre de cada jornada o semana** (configurable), por ser el de mayor riesgo de merma.

### 5.8 Unidades móviles — `cat.unidad_movil`

| Campo | Regla |
|-------|-------|
| `codigo` | `UM-01` |
| `descripcion` | Camioneta, remolque o carrito |
| `placas`, `numero_serie` | Si es vehículo |
| `capacidad_agua_litros` | Tanque propio (para sucursales sin toma de agua) |
| `cuenta_con_generador` | boolean |
| `equipos_asignados` | FK[] a `cat.equipo` |
| `id_almacen` | Almacén móvil vinculado (1 a 1) |
| `estatus` | `OPERATIVA`, `EN_MANTENIMIENTO`, `BAJA` |

**Regla:** una orden `EN_SITIO` necesita una unidad móvil `OPERATIVA` con los equipos que exigen sus servicios.

---

## 6. Paquetes y precios

### 6.1 Paquetes — `cat.paquete` / `cat.paquete_servicio`

Agrupan servicios que la agencia contrata juntos (ej. "Entrega Premium" = Preparación de entrega + Encerado + Eliminación de olores).

**Reglas**
1. Un paquete contiene **mínimo 2 servicios**; no puede contener otro paquete.
2. El **tiempo** y el **consumo** del paquete se calculan sumando los de sus servicios (no se capturan aparte).
3. El **precio** del paquete se define en la lista de precios; el sistema muestra el ahorro contra la suma de precios individuales.
4. En la factura el paquete puede **desglosarse** por servicio o mostrarse como **un solo concepto** (parámetro por cliente). Si se muestra como un concepto, debe tener su propia clave SAT.
5. Si se inactiva un servicio, los paquetes que lo contienen quedan en estado "Requiere revisión" y no se pueden vender.

### 6.2 Listas de precios — `cat.lista_precio` / `cat.lista_precio_detalle`

| Campo (encabezado) | Regla |
|--------------------|-------|
| `codigo`, `nombre` | `LP-2027-01` "Lista general 2027" |
| `tipo` | `GENERAL` (una sola activa) o `CONVENIO` (por agencia/grupo) |
| `moneda` | MXN |
| `incluye_iva` | `false` (recomendado) |
| `vigente_desde` / `vigente_hasta` | Obligatorias para convenios |

| Campo (detalle) | Regla |
|-----------------|-------|
| `id_servicio` **o** `id_paquete` | Exactamente uno de los dos |
| `id_tipo_vehiculo` | Obligatorio |
| `precio` | > 0 |
| `precio_minimo` | Piso para descuentos manuales |

**Reglas de precio**
1. **Jerarquía de búsqueda:** lista de convenio vigente del cliente → lista general vigente. Si no se encuentra precio, la orden no se puede confirmar.
2. **Descuentos manuales** por debajo de `precio_minimo` requieren autorización del rol Gerente.
3. Los precios de órdenes ya cerradas **no cambian** aunque la lista se actualice.
4. Se recomienda manejar **precios por volumen** en convenios (rangos de unidades al mes) mediante `cat.lista_precio_escala` si la agencia lo negocia.
5. Una lista de convenio por vencer (≤ 30 días) genera aviso a Comercial.

---

## 7. Catálogos de clientes y vehículos

### 7.1 Clientes (agencias) — `cat.cliente`

| Campo | Regla |
|-------|-------|
| `codigo` | `CLI-####` |
| `razon_social` | Exactamente como aparece en la Constancia de Situación Fiscal (CFDI 4.0) |
| `nombre_comercial` | Ej. "Agencia Norte (Grupo X)" |
| `grupo_automotriz` | Opcional; para reportes consolidados por grupo |
| `marca_que_distribuye` | Opcional |
| `rfc` | Formato válido (12 o 13 caracteres); único |
| `regimen_fiscal`, `codigo_postal_fiscal`, `uso_cfdi` | Obligatorios para facturar |
| `forma_pago_default`, `metodo_pago_default` | Ej. `99`/`PPD` para crédito |
| `dias_credito`, `limite_credito` | ≥ 0 |
| `id_lista_precio` | Convenio asignado (opcional; si no, usa la general) |
| `requiere_orden_compra` | Si la agencia exige número de OC en la factura |
| `facturacion_consolidada` | `POR_ORDEN`, `SEMANAL`, `QUINCENAL`, `MENSUAL` |
| `desglosar_paquetes` | Ver §6.1 |

**Reglas**
- RFC duplicado no se permite. Si una misma razón social tiene varias agencias físicas, se manejan como **sucursales**.
- Cliente con saldo vencido mayor a X días queda **bloqueado** para nuevas órdenes (parámetro configurable), salvo autorización.
- Los datos fiscales se validan antes de la primera factura (nombre, régimen y CP deben coincidir con el SAT).

### 7.2 Sucursales y contactos — `cat.cliente_sucursal` / `cat.cliente_contacto`

- Sucursal: dirección física donde se presta el servicio o se recogen unidades, horario de recepción, instrucciones de acceso.
- Para servicio en sitio la sucursal agrega: `permite_servicio_en_sitio`, `tiene_toma_agua`, `tiene_toma_electrica`, `espacio_asignado` (descripción y número de lugares), `restricciones_horario` y `requisitos_acceso` (gafete, EPP, registro de personal).
- Contacto: nombre, puesto (Gerente de servicio, Jefe de piso, Cuentas por pagar), teléfono, correo, `recibe_notificaciones`, `autoriza_ordenes`.
- Cada sucursal activa debe tener **al menos un contacto que autoriza órdenes**.

### 7.3 Marcas y modelos de vehículo — `cat.vehiculo_marca` / `cat.vehiculo_modelo`

- Modelo: nombre, marca, `id_tipo_vehiculo` por defecto, año inicial/final (opcional).
- Sirve para que, al capturar la unidad (VIN, placa o número económico), se sugiera automáticamente el tamaño y, con ello, precio, tiempo y receta.
- El **VIN** de la unidad se captura en la orden (no es catálogo), validado a 17 caracteres.

---

## 8. Catálogos operativos

### 8.1 Equipos y herramientas — `cat.equipo`
Hidrolavadoras, espumadores, aspiradoras, extractoras de vestiduras, pulidoras, generador de ozono, compresor, suavizador de agua.
Campos: código, tipo, marca/modelo, número de serie, fecha de compra, `frecuencia_mantenimiento_dias`, estatus (`OPERATIVO`, `EN_MANTENIMIENTO`, `BAJA`).
**Regla:** un servicio que requiere un equipo no puede programarse si no hay al menos uno `OPERATIVO`.

### 8.2 Bahías — `cat.bahia`
Código, nombre, tipo (`LAVADO`, `SECADO`, `DETALLADO`, `MOVIL` para servicio en sitio de la agencia), capacidad simultánea, ubicación.

### 8.3 Puestos y personal — `cat.puesto` / `cat.empleado`

Puestos sugeridos: Lavador, Detallador, Supervisor de turno, Encargado de almacén, Operador de unidad móvil, Recepción/Coordinador de agencia.

El personal se describe con **dos ejes independientes**: la relación laboral (con alta o sin alta) y el esquema de pago (fijo, destajo o mixto). Cualquier combinación es válida.

**Campos del empleado**

| Campo | Regla |
|-------|-------|
| `codigo`, `nombre`, `apellidos` | Obligatorios |
| `id_puesto` | Obligatorio |
| `nivel_habilidad` | Debe ser ≥ al del servicio que ejecuta |
| `modalidades_habilitadas` | `INSTALACION`, `EN_SITIO` o ambas (en sitio puede requerir gafete o registro ante la agencia) |
| `id_tipo_relacion_laboral` | Ver §8.3.1 |
| `esquema_pago` | `FIJO`, `DESTAJO`, `MIXTO` |
| `salario_base` / `periodicidad_pago` | Obligatorio si `FIJO` o `MIXTO` (semanal, quincenal) |
| `rfc`, `curp` | Obligatorios si la relación lo exige (§8.3.1) |
| `nss`, `salario_diario_integrado`, `fecha_alta_imss`, `registro_patronal` | Obligatorios solo si `CON_ALTA` |
| `fecha_ingreso`, `fecha_baja`, `motivo_baja` | Historial |
| `activo` | |

#### 8.3.1 Tipos de relación laboral — `cat.tipo_relacion_laboral`

| Código | Nombre | Datos obligatorios | Cómo se paga en el sistema |
|--------|--------|--------------------|----------------------------|
| `CON_ALTA` | Empleado con alta (nómina) | RFC, CURP, NSS, SDI, registro patronal, fecha de alta | Módulo de Nómina (percepciones, deducciones) |
| `SIN_ALTA` | Personal sin alta | Nombre, CURP o identificación, datos de pago | Módulo de Gastos, como pago a personal (lista de raya) |

**Reglas**
1. Un cambio de `SIN_ALTA` a `CON_ALTA` (o al revés) **no edita el registro**: cierra la vigencia anterior y abre una nueva, para conservar qué esquema tenía cada periodo.
2. Lo que gana un operario (fijo + destajo) se calcula igual para ambos tipos; solo cambia **a qué módulo se envía**: Nómina si tiene alta, Gastos si no.
3. Los reportes de costo de mano de obra muestran ambos tipos sumados y también separados.
4. El sistema no impide registrar personal sin alta, pero muestra el número de personas en esa situación en el tablero de Administración.

> **Nota:** en México, una persona que trabaja con subordinación y recibe un salario normalmente tiene que estar dada de alta en el IMSS. Conviene revisar con el contador o un abogado laboral cómo encuadrar al personal sin alta (por ejemplo, como prestadores de servicios independientes, con su propio contrato y factura). No soy abogado; el sistema solo registra la situación que el negocio defina.

#### 8.3.2 Tarifas de destajo — `cat.tarifa_destajo`

| Campo | Regla |
|-------|-------|
| `id_servicio` | Obligatorio |
| `id_tipo_vehiculo` | Obligatorio (pagar lo mismo por una SUV3 que por un compacto genera inconformidad) |
| `id_modalidad` | Opcional; en sitio puede pagarse distinto |
| `id_puesto` | Opcional; si es nulo aplica a cualquier puesto |
| `tipo_tarifa` | `MONTO` (pesos por servicio) o `PORCENTAJE` (del precio de venta) |
| `valor` | > 0 |
| `vigente_desde` / `vigente_hasta` | Sin traslapes |

**Reglas**
1. El destajo se genera solo cuando la orden llega a `TER` (Terminada) **y pasó control de calidad**.
2. Si un servicio lo hacen varios operarios, el destajo se reparte según `cat.regla_reparto` (partes iguales o por porcentaje asignado en la orden).
3. Los **retrabajos no generan destajo nuevo**. Si el retrabajo lo causó el operario, puede descontarse del destajo original (parámetro configurable).
4. Los paquetes no tienen tarifa propia: el destajo se calcula por cada servicio que contienen.
5. Solo aplica a empleados con esquema `DESTAJO` o `MIXTO` y servicios con `permite_comision = true`.

### 8.4 Estatus de orden — `cat.estatus_orden` (catálogo de sistema, no editable por usuarios)

| Orden | Código | Nombre | Siguiente permitido |
|:-----:|--------|--------|---------------------|
| 1 | `REG` | Registrada | `REC`, `CAN` |
| 2 | `REC` | Recibida (checklist de entrada) | `PRO`, `CAN` |
| 3 | `PRO` | En proceso | `CAL` |
| 4 | `CAL` | Control de calidad | `TER`, `RET` |
| 5 | `RET` | Retrabajo | `CAL` |
| 6 | `TER` | Terminada | `ENT` |
| 7 | `ENT` | Entregada (checklist de salida) | `FAC` |
| 8 | `FAC` | Facturada | — |
| — | `CAN` | Cancelada | — |

**Regla:** solo se permiten las transiciones de la tabla; cada cambio guarda usuario, fecha y hora (base de los KPIs de tiempo de ciclo).

### 8.5 Motivos — `cat.motivo`
Catálogo único con campo `tipo`:
- `CANCELACION`: cliente canceló, unidad no disponible, clima, falta de insumo.
- `RETRABAJO`: residuos de jabón, marcas de agua, interior incompleto, daño en acabado.
- `MERMA`: derrame, caducidad, desgaste, error de dilución.
- `AJUSTE_INVENTARIO`: diferencia en conteo físico.
**Regla:** cancelar, mandar a retrabajo o ajustar inventario **siempre exige motivo**.

### 8.6 Checklist de inspección y tipos de daño — `cat.checklist_item` / `cat.tipo_danio`
- Ítems: carrocería por panel, rines, cristales, espejos, interior, kilometraje, nivel de combustible, objetos personales/accesorios.
- Tipos de daño: rayón, abolladura, golpe, cristal estrellado, mancha, faltante.
**Regla:** si el servicio `requiere_checklist`, la orden no pasa a `PRO` sin checklist de entrada con fotos; los daños previos quedan firmados por el contacto de la agencia (protege a la empresa ante reclamos).

### 8.7 Impuestos y catálogos SAT — `cat.impuesto`, `cat.sat_*`
- Impuesto: IVA 16 %, IVA 8 % (estímulo fronterizo), retenciones si aplican.
- Catálogos SAT replicados localmente: c_ClaveProdServ, c_ClaveUnidad, c_RegimenFiscal, c_UsoCFDI, c_FormaPago, c_MetodoPago, c_ObjetoImp.
**Regla:** los catálogos SAT son de **solo lectura** y se actualizan por proceso de sincronización, nunca a mano.

---

## 9. Roles y permisos sobre catálogos

| Catálogo | Administrador | Gerente | Compras / Almacén | Comercial | Supervisor | Operario |
|----------|:-:|:-:|:-:|:-:|:-:|:-:|
| Productos, categorías, unidades | CRUD | CRU | CRU | R | R | — |
| Costos estándar | CRUD | RU | RU | — | — | — |
| Servicios, tiempos, recetas | CRUD | CRU | R | R | R | R |
| Paquetes y listas de precios | CRUD | CRU | — | CRU | R | — |
| Clientes, sucursales, contactos | CRUD | CRU | — | CRU | R | — |
| Equipos, bahías | CRUD | CRU | RU | — | RU | R |
| Personal y puestos | CRUD | CRU | — | — | R | — |
| Datos de alta IMSS y salarios | CRUD | R | — | — | — | — |
| Tarifas de destajo | CRUD | CRU | — | — | R | R (solo las propias) |
| Almacenes y unidades móviles | CRUD | CRU | CRU | — | RU | R |
| Tipos de vehículo (alta de tamaño nuevo) | CRUD | CRU | — | R | R | R |
| Estatus, motivos, SAT | CRUD (sistema) | R | R | R | R | R |

C = crear, R = consultar, U = modificar, D = inactivar. Toda inactivación queda en bitácora con usuario y motivo.

---

## 10. Validaciones de integridad (checklist para desarrollo)

- [ ] `codigo` único por catálogo; `nombre` único normalizado.
- [ ] No se elimina físicamente ningún registro referenciado.
- [ ] Vigencias sin traslape en precios, costos, tiempos y recetas.
- [ ] Servicio activo ⇒ tiene tiempo, receta y precio para los mismos tipos de vehículo.
- [ ] Producto peligroso ⇒ tiene hoja de seguridad.
- [ ] Producto concentrado ⇒ tiene dilución.
- [ ] Paquete ⇒ ≥ 2 servicios activos.
- [ ] Detalle de lista de precios ⇒ servicio **o** paquete, nunca ambos.
- [ ] Cliente facturable ⇒ RFC, razón social, régimen, CP fiscal y uso CFDI completos.
- [ ] Sucursal activa ⇒ al menos un contacto que autoriza.
- [ ] Transiciones de estatus solo las permitidas.
- [ ] Claves SAT validadas contra el catálogo local vigente.
- [ ] Tipo de vehículo solo pasa a `ACTIVO` con tiempos, recetas y precios validados; los tamaños nunca se escriben fijos en el código.
- [ ] Orden con modalidad permitida para todos sus servicios.
- [ ] Orden `EN_SITIO` ⇒ sucursal habilitada + unidad móvil operativa; consumo sale del almacén móvil.
- [ ] Empleado `CON_ALTA` ⇒ NSS, SDI, RFC, CURP y registro patronal completos.
- [ ] Empleado `FIJO`/`MIXTO` ⇒ salario base; `DESTAJO`/`MIXTO` ⇒ existe tarifa para los servicios que ejecuta.
- [ ] Destajo solo sobre órdenes terminadas y aprobadas en calidad.

---

## 11. Integración con otros módulos

| Módulo | Qué toma de los catálogos |
|--------|---------------------------|
| **Inventario** | Productos, unidades y factores, lotes/caducidad, recetas (salida automática al cerrar orden), motivos de merma/ajuste |
| **Venta / Órdenes** | Clientes, sucursales, tipos de vehículo, servicios, paquetes, listas de precios, estatus, checklist |
| **Facturación** | Datos fiscales del cliente, claves SAT del servicio, impuestos, regla de desglose de paquetes, consolidación |
| **Nómina / Gastos** | Personal, esquema de pago, tarifas de destajo por servicio, consumibles no inventariables |
| **Reportes / KPIs** | Unidades atendidas por agencia y tipo, ticket promedio, costo de insumo por servicio, desviación de consumo, eficiencia (real vs. estándar), % retrabajo por motivo, ocupación de bahías |

---

## 12. Decisiones tomadas y puntos pendientes

### Decisiones (03-dic-2026)

| Tema | Decisión | Dónde se refleja |
|------|----------|------------------|
| Lugar del servicio | Ambos: instalaciones propias y en sitio de la agencia | §5.6, §5.7, §5.8, §7.2 |
| Tamaños de vehículo | Se quedan los 6 propuestos; el catálogo queda listo para agregar nuevos | §5.1 |
| Pago al personal | Fijo, destajo y mixto; personal con alta y sin alta | §8.3, §8.3.1, §8.3.2 |
| Servicios y productos | Se mantienen los ejemplos del documento | §4.3, §5.3 |

### Pendientes

1. **Facturación:** ¿por orden o consolidada? ¿Las agencias exigen orden de compra?
2. **Claves SAT definitivas** de cada servicio: validar con el contador en el catálogo c_ClaveProdServ vigente.
3. **Encuadre del personal sin alta:** definir con el contador cómo se registra y comprueba ese pago.
4. **Precio en sitio:** ¿lista separada por modalidad o recargo fijo sobre la lista de instalación?
5. **Calibración de recetas y tiempos:** se recomienda medir 10–20 servicios reales por tipo de vehículo y modalidad antes de fijar los estándares.
6. **Siguiente entregable:** documento de indicadores (KPIs) y reportes, construido sobre estos catálogos.
