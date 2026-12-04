# Sesión 9: nómina. Plan y valores vigentes

**Fecha:** 04-dic-2026
**Estado:** se eligió **B, desarrollar el cálculo**. Construido; falta la validación del contador (sección 8).
**Revisado:** API en el commit `4603a92` (`main`), front, [bd/01_nom_payroll.sql](bd/01_nom_payroll.sql) y [desglose §4](Desglose_Contable_Fiscal_Nomina_Pantallas_BD.md). Las secciones 2 a 4 describen el estado **antes** de construir.

## 1. Fechas cercanas

| Fecha | Asunto |
|---|---|
| Antes del 20-dic-2026 | Aguinaldo: 15 días de salario como mínimo, proporcional si no cumplió el año (LFT art. 87) |
| 01-ene-2027 | Jornada ordinaria de 46 h. Entran en vigor las disposiciones de la STPS sobre el registro electrónico (transitorio quinto del decreto). No verifiqué si la STPS ya las publicó |
| 01-ene-2027 | Sube la cuota patronal de cesantía y vejez (tabla en §5.4) |
| Por publicar | Salario mínimo 2027. Al 03-dic no encontré resolución (búsqueda en prensa) |
| Por verificar | Tarifa de ISR 2027. Solo revisé la de 2026. La Ley del ISR tiene una reforma del 13-11-2026 cuyo efecto en nómina no analicé |

## 2. Qué hay hoy

### API

| Necesidad | Estado |
|---|---|
| Jornada: entrada, salida, corrección, aceptación, CSV | Hay (`TimeEntries`) |
| Reparto semanal ordinarias, dobles y triples | Hay (`GET /time-entries/weekly-summary`), un empleado por consulta |
| Empresa, parámetros y tarifas por rangos, con vigencia y aprobación | Hay (`companies`, `fiscal-parameters`, `fiscal-parameter-values`, `rate-tables`, `rate-table-versions`) |
| Empleado, relación laboral, salario base, SDI, esquema y periodo de pago | Hay (`employees`, `employment-records`) |
| Tarifas de destajo y reglas de reparto | Hay el catálogo. No hay destajo generado (no hay órdenes) |
| Periodos, conceptos, cálculo, recibo, timbrado | **No hay** |
| Turnos, festivos, vacaciones, incidencias (faltas, incapacidades) | **No vi controladores** |

El módulo `Payroll` solo tiene `TimeEntriesController`. `ICatalogDirectory` entrega parámetros sueltos (`FindFiscalValueAsync`), pero no salario ni tarifas por rangos: el cálculo necesita ambos.

### Front

| Pantalla | Estado |
|---|---|
| `/payrollCalculate` | Captura manual, ISR fijo editable de 16 %, nada se guarda |
| `/payrollSettings`, `/timeAttendenceSettings` | Pantalla de mantenimiento |
| `/benefits` | Datos fijos |
| `/catalogs/…` (Fiscal) | Ya permite capturar y aprobar parámetros y tarifas |

### Datos sembrados

`fiscal_2026.sql` crea parámetros pendientes de aprobar y las tablas `ISR_SEMANAL`, `ISR_QUINCENAL`, `ISR_MENSUAL` y `CEAV_PATRON` **sin rangos**. No hay parámetros de subsidio, cuotas IMSS ni Infonavit.

## 3. Decisión: integrar o desarrollar

Los PAC certifican el **timbrado**. No conozco una certificación del SAT para el cálculo de nómina (conocimiento general; la lista de PAC del SAT no la pude abrir).

| | A. Integrar un sistema de nómina | B. Desarrollar el cálculo y timbrar con un PAC |
|---|---|---|
| El ERP hace | Jornada, prenómina por periodo, exportación, registro del resultado | Todo el cálculo: ISR, subsidio, IMSS, patronales, recibo |
| Fuera del ERP | ISR, IMSS, timbrado, SUA | Timbrado (PAC) y SUA |
| Mantenimiento anual | Reglas de jornada y pago | Además tarifas, cuotas, exenciones, finiquito, ajuste anual, PTU, cambios del complemento |
| Riesgo de error fiscal | Bajo en nuestro código | Nuestro |
| Dependencia | Licencia y formato de importación | PAC y nuestro equipo |

### Proveedores revisados (páginas de cada uno; confirmar precios)

| Proveedor | Calcula | Timbra nómina | Integración | Precio visto |
|---|:-:|:-:|---|---|
| [CONTPAQi Nóminas](https://www.contpaqi.com/nominas) | Sí (lo declara) | Es su producto | No encontré API; menciona importación masiva, formato sin confirmar | Licencia anual de escritorio desde $3,290 (10 empleados); Mono-RFC $5,590. No confirmé IVA |
| [Facturama API](https://facturama.mx/docs/es/complementos/nomina) | No: pide los importes calculados | Sí, complemento 1.2, con ambiente de pruebas | API REST y SDK .NET | [$1,650 al año con 100 folios; $0.50 por folio](https://apisandbox.facturama.mx/) (página con pie de 2022) |
| [Facturapi](https://www.facturapi.io/pricing) | No encontré que calcule | Sin confirmar | API con modo de prueba | $299 al mes más $0.60 por timbre |
| [SW sapien](https://developers.sw.com.mx) | No visto | Sin confirmar | API con pruebas | Cotización |

No revisé Aspel NOI, Runa ni Worky.

### Recomendación: A

El ERP calcula lo que sale de la jornada (días, séptimo día, ordinarias, dobles, triples, domingos, descansos obligatorios, destajo cuando exista) y entrega la prenómina. El sistema de nómina calcula impuestos y cuotas y timbra. Antes de comprar, preguntar al contador **qué sistema usa**: ese es el primer candidato.

Con A, el criterio de cierre se cumple así: un periodo de prueba se calcula desde la jornada en el ERP, se importa al sistema de nómina y el contador valida el recibo que este emite.

Elegir B tiene sentido si no habrá sistema externo ni contador que opere la nómina. Con B, el recibo del ERP se compara contra uno del contador antes de usarlo, y no se timbra hasta que coincidan.

## 4. Fases

| Fase | Contenido | A | B |
|:-:|---|:-:|:-:|
| 1 | Configuración: cargar y aprobar valores de §5; pantalla `/payrollSettings` (conceptos, parámetros vigentes, faltantes) | ✔ | ✔ |
| 2 | API: `nom.periodo`, `nom.concepto`, `nom.nomina_empleado`, `nom.nomina_detalle`; salario del empleado hacia `Payroll` | ✔ | ✔ |
| 3 | API y front: prenómina por periodo desde la jornada, alertas, recálculo y cierre; reemplazar `/payrollCalculate` | ✔ | ✔ |
| 4 | Exportación en el formato del sistema elegido y captura de totales y UUID | ✔ | — |
| 5 | ISR, subsidio, IMSS, Infonavit, patronales, ISN, recibo de control | — | ✔ |
| 6 | Timbrado con PAC en ambiente de pruebas | — | ✔ |
| 7 | Turnos y festivos (`/timeAttendenceSettings`), `/benefits` | ✔ | ✔ |

### Backend por construir (común a A y B)

Los nombres de ruta son propuesta; hoy no existen.

1. `payroll-periods`: crear, listar, calcular, cerrar. Un periodo cerrado no se recalcula.
2. `payroll-concepts`: catálogo con clave SAT, grava ISR, integra SBC.
3. `payroll-periods/{id}/employees`: resultado por empleado con detalle y alertas.
4. Salario y esquema vigentes por empleado expuestos a `Payroll`.
5. Calendario de descansos obligatorios e incidencias (falta, incapacidad, vacaciones, permiso).
6. Impedir el cálculo si hay jornada abierta o parámetros sin aprobar; avisar registros sin aceptar.
7. Permisos `nomina.*` (ya existen) y bitácora.

### Huecos en el cálculo semanal actual

- El art. 66 reformado permite repartir las horas dobles en **hasta 4 por día y en máximo 4 días**. La API no lo avisa.
- Las jornadas diaria diurna (8 h), nocturna (7 h) y mixta (7.5 h) del art. 61 no se distinguen; el reparto es solo semanal. Confirmar con el contador.
- Prima dominical y descansos obligatorios no se calculan.

## 5. Valores vigentes en fuente oficial (consultados el 04-dic-2026)

Nada se ha cargado ni aprobado en el sistema.

### 5.1 Generales

| Dato | Valor | Vigencia | Fuente |
|---|---|---|---|
| UMA diaria / mensual | 117.31 / 3,566.22 | desde 01-feb-2026 | [INEGI, comunicado 1/26](https://www.inegi.org.mx/contenidos/saladeprensa/boletines/2026/uma/uma2026.pdf) |
| Salario mínimo general / frontera norte | 315.04 / 440.87 | 2026 | [CONASAMI](https://www.gob.mx/conasami/articulos/se-publican-en-el-diario-oficial-de-la-federacion-los-salarios-minimos-vigentes-a-partir-del-1-de-enero-de-2026) |
| Subsidio al empleo | UMA mensual × 15.02 % (535.65); ingreso mensual hasta 11,492.66; periodos menores: ÷ 30.4 × días | 2026 (enero usó 15.59 %) | [DOF 31-12-2025](https://dof.gob.mx/nota_detalle.php?codigo=5777649&fecha=31%2F12%2F2025) |

### 5.2 Jornada y prestaciones

| Dato | Valor | Fuente |
|---|---|---|
| Jornada semanal | 2026: 48 · 2027: 46 · 2028: 44 · 2029: 42 · 2030: 40 | [Decreto DOF 01-05-2026](https://www.diputados.gob.mx/LeyesBiblio/ref/lft/LFT_ref52_01may26.pdf), transitorio segundo |
| Extras al doble por semana | 2026–2027: 9 · 2028: 10 · 2029: 11 · 2030: 12 | Mismo decreto, transitorio cuarto |
| Extras al triple | Hasta 4 h más por semana; ordinaria más extra, máximo 12 h al día | Art. 68 |
| Prima dominical | 25 % mínimo | Art. 71 |
| Descansos obligatorios | 1-ene, primer lunes de feb, tercer lunes de mar, 1-may, 16-sep, tercer lunes de nov, 25-dic, más 1-oct de transmisión y jornada electoral; trabajado: salario doble además del descanso | [LFT](https://www.diputados.gob.mx/LeyesBiblio/pdf/LFT.pdf) arts. 74 y 75 |
| Vacaciones y prima | 12 días el primer año, +2 por año hasta 20, desde el sexto +2 por cada cinco; prima 25 % | Arts. 76 y 80 |
| Pago del salario | Trabajo material: plazo máximo de **una semana** | Art. 88 |
| Destajo | Una jornada normal de 8 h debe dar al menos el mínimo | Art. 85 |
| Registro electrónico | Entrada y salida de cada trabajador | Art. 132 fr. XXXIV |

El art. 88 implica nómina **semanal** para los lavadores. El SQL admite quincenal; dejarla solo para administración.

Esto confirma los valores de jornada y extras sembrados en la API (incluidas las 12 h dobles de 2030, que estaban en duda).

### 5.3 ISR 2026, retención por periodo

[Anexo 8 de la RMF 2026, DOF 28-12-2025](https://www.sat.gob.mx/minisitio/NormatividadRMFyRGCE/documentos2026/rmf/anexos/Anexo-8-RMF-2026_DOF-28122025.pdf), apartado B. Columnas: límite inferior, límite superior, cuota fija, % sobre excedente.

**Semanal (7 días), tabla `ISR_SEMANAL`**

| Inferior | Superior | Cuota fija | % |
|--:|--:|--:|--:|
| 0.01 | 194.46 | 0.00 | 1.92 |
| 194.47 | 1,650.67 | 3.71 | 6.40 |
| 1,650.68 | 2,900.87 | 96.95 | 10.88 |
| 2,900.88 | 3,372.11 | 232.96 | 16.00 |
| 3,372.12 | 4,037.32 | 308.35 | 17.92 |
| 4,037.33 | 8,142.75 | 427.56 | 21.36 |
| 8,142.76 | 12,834.08 | 1,304.45 | 23.52 |
| 12,834.09 | 24,502.45 | 2,407.86 | 30.00 |
| 24,502.46 | 32,669.91 | 5,908.35 | 32.00 |
| 32,669.92 | 98,009.66 | 8,521.94 | 34.00 |
| 98,009.67 | en adelante | 30,737.49 | 35.00 |

**Quincenal (15 días), tabla `ISR_QUINCENAL`**

| Inferior | Superior | Cuota fija | % |
|--:|--:|--:|--:|
| 0.01 | 416.70 | 0.00 | 1.92 |
| 416.71 | 3,537.15 | 7.95 | 6.40 |
| 3,537.16 | 6,216.15 | 207.75 | 10.88 |
| 6,216.16 | 7,225.95 | 499.20 | 16.00 |
| 7,225.96 | 8,651.40 | 660.75 | 17.92 |
| 8,651.41 | 17,448.75 | 916.20 | 21.36 |
| 17,448.76 | 27,501.60 | 2,795.25 | 23.52 |
| 27,501.61 | 52,505.25 | 5,159.70 | 30.00 |
| 52,505.26 | 70,006.95 | 12,660.75 | 32.00 |
| 70,006.96 | 210,020.70 | 18,261.30 | 34.00 |
| 210,020.71 | en adelante | 65,866.05 | 35.00 |

**Mensual, tabla `ISR_MENSUAL`**

| Inferior | Superior | Cuota fija | % |
|--:|--:|--:|--:|
| 0.01 | 844.59 | 0.00 | 1.92 |
| 844.60 | 7,168.51 | 16.22 | 6.40 |
| 7,168.52 | 12,598.02 | 420.95 | 10.88 |
| 12,598.03 | 14,644.64 | 1,011.68 | 16.00 |
| 14,644.65 | 17,533.64 | 1,339.14 | 17.92 |
| 17,533.65 | 35,362.83 | 1,856.84 | 21.36 |
| 35,362.84 | 55,736.68 | 5,665.16 | 23.52 |
| 55,736.69 | 106,410.50 | 10,457.09 | 30.00 |
| 106,410.51 | 141,880.66 | 25,659.23 | 32.00 |
| 141,880.67 | 425,641.99 | 37,009.69 | 34.00 |
| 425,642.00 | en adelante | 133,488.54 | 35.00 |

**Exenciones** ([LISR](https://www.diputados.gob.mx/LeyesBiblio/pdf/LISR.pdf) art. 93, I y XIV): aguinaldo hasta 30 días; prima vacacional y PTU hasta 15 días cada una; prima dominical hasta 1 día por domingo; tiempo extra dentro del límite legal, 100 % exento para quien gana el mínimo y 50 % para los demás con tope de 5 salarios mínimos por semana. El texto dice "salario mínimo general"; **el contador debe confirmar si se aplica en UMA**. El art. 96 no retiene a quien en el mes solo percibe un salario mínimo.

### 5.4 Seguridad social

| Ramo | Patrón | Trabajador | Base | Fuente |
|---|--:|--:|---|---|
| Enfermedad y maternidad, cuota fija | 20.40 % ¹ | — | por día, sobre salario mínimo en el texto ² | [LSS](https://www.diputados.gob.mx/LeyesBiblio/pdf/LSS.pdf) art. 106 |
| Excedente de 3 veces | 1.10 % ¹ | 0.40 % ¹ | diferencia sobre SBC ² | art. 106 |
| Prestaciones en dinero | 0.70 % | 0.25 % | SBC | art. 107 |
| Gastos médicos de pensionados | 1.05 % | 0.375 % | SBC | art. 25 |
| Invalidez y vida | 1.75 % | 0.625 % | SBC | art. 147 |
| Guarderías y prestaciones sociales | 1 % | — | SBC | art. 211 |
| Retiro | 2 % | — | SBC | art. 168 |
| Cesantía y vejez | tabla | 1.125 % | SBC | art. 168 |
| Riesgo de trabajo | prima del registro patronal (clase III media: 2.59840 %) | — | SBC | art. 73 |
| Infonavit | 5 % | — | SBC | [Ley del Infonavit](https://www.diputados.gob.mx/LeyesBiblio/pdf_mov/Ley_del_Instituto_del_Fondo_Nacional_de_la_Vivienda.pdf) art. 29 |

¹ Calculado de la ley: 13.9 % + 10 × 0.65; 6 % − 10 × 0.49; 2 % − 10 × 0.16 (transitorio décimo noveno, 1998–2007).
² Se aplica en UMA por la desindexación del salario mínimo. No leí ese decreto hoy: confirmar.

Si el trabajador gana el salario mínimo, el patrón paga también su cuota (art. 36). Límites del SBC: mínimo el salario mínimo, máximo 25 veces (art. 28; el tope se aplica en UMA, confirmar).

**Cesantía y vejez patronal** ([DOF 16-12-2020](https://dof.gob.mx/nota_detalle.php?codigo=5607729&fecha=16/12/2020), transitorio segundo; [tabla](https://dof.gob.mx/imagenes_diarios/2020/12/16/MAT/shcp11_Cimg_858340.png), transcrita de la imagen)

| Salario base de cotización | 2026 | 2027 |
|---|--:|--:|
| 1.0 SM | 3.150 % | 3.150 % |
| 1.01 SM a 1.50 UMA | 3.676 % | 3.807 % |
| 1.51 a 2.00 UMA | 4.851 % | 5.276 % |
| 2.01 a 2.50 UMA | 5.556 % | 6.157 % |
| 2.51 a 3.00 UMA | 6.026 % | 6.745 % |
| 3.01 a 3.50 UMA | 6.361 % | 7.164 % |
| 3.51 a 4.00 UMA | 6.613 % | 7.479 % |
| 4.01 UMA en adelante | 7.513 % | 8.603 % |

El primer renglón se define en salarios mínimos y los demás en UMA: la tabla por rangos de la API no lo representa sola; el cálculo debe tratar aparte a quien gana el mínimo.

## 6. Datos que faltan (usted o el contador)

1. ¿Qué sistema de nómina usa el contador?
2. Persona física o moral y régimen.
3. Estado (impuesto sobre nómina) y si es zona fronteriza.
4. Registro patronal y prima de riesgo vigente.
5. Número de trabajadores, esquema (fijo, destajo, mixto) y día de pago.
6. Prestaciones superiores a la ley (aguinaldo, vacaciones, vales, fondo de ahorro).
7. Criterios: UMA en exenciones y cuotas, horas dobles por día, jornada nocturna y mixta.

## 7. Cómo se verificó

Leyes, decretos, Anexo 8 y comunicado de la UMA: texto extraído de los PDF o páginas oficiales enlazados. La tabla de cesantía se leyó de la imagen del DOF. El salario mínimo, del aviso de CONASAMI. Los datos de proveedores vienen de sus páginas. El contador debe revisar las tablas antes de aprobarlas en el sistema.

## 8. Construido y pendiente (04-dic-2026)

API en la rama `feat/nomina-calculo` y front en la rama `feat/nomina`. Los valores de §5 quedan sembrados como **pendientes de aprobar**; el impuesto sobre nómina y la prima de riesgo se capturan.

### Endpoints nuevos (`/api/v1`)

| Ruta | Uso |
|---|---|
| `payroll-periods` | Listar, crear, consultar, eliminar |
| `payroll-periods/requirements` | Valores y tarifas que pide un periodo y cuáles faltan |
| `payroll-periods/{id}/calculate`, `/close` | Calcular desde la jornada; cerrar con todos los recibos revisados |
| `payroll-periods/{id}/employees/{empleado}` | Recibo con la operación de cada concepto |
| `…/incidences`, `…/review` | Faltas, incapacidad, vacaciones, bono, deducción; visto bueno |
| `payroll-holidays` | Descansos obligatorios (sembrados 2026 y 2027) |

### Criterios que el contador debe confirmar antes de usar las cifras

1. UMA como unidad de las exenciones de ISR, la cuota fija, el excedente y el tope del SBC.
2. Subsidio en periodos semanales y quincenales: se proyecta el mes y se prorratea por días. No se entrega excedente.
3. Faltas: cada una descuenta 7/6 de día. Con faltas solo se cotiza enfermedad y maternidad en esos días; con incapacidad solo retiro e Infonavit.
4. Gastos médicos de pensionados e Infonavit durante faltas e incapacidades.
5. Hora = salario diario entre 8; no se distinguen jornada nocturna ni mixta.
6. En quincena, las extras se pagan en el periodo donde cae el domingo de la semana.
7. Base del impuesto sobre nómina: el total de percepciones.
8. Las horas trabajadas en descanso obligatorio también cuentan en el total semanal.
9. Los porcentajes de §5.4 marcados como calculados del transitorio.

### Falta

Timbrado con PAC y SUA; destajo; PTU y finiquito; ajuste anual; catálogo de conceptos con clave SAT; integración del bono al SBC; tarifa de ISR 2027, salario mínimo 2027 y UMA 2027; turnos; `/benefits`.

### Aguinaldo

Periodo tipo `AGUINALDO`, uno por año, pagadero **antes del 20 de diciembre** ([LFT art. 87](https://www.diputados.gob.mx/LeyesBiblio/pdf/LFT.pdf)).

| Dato | Valor sembrado (pendiente de aprobar) | Fuente |
|---|---|---|
| `AGUINALDO_DIAS` | 15. Si la empresa da más, capture otro valor | LFT art. 87 |
| `EXENTO_AGUINALDO` | 30 veces la unidad de exención | [LISR art. 93 fr. XIV](https://www.diputados.gob.mx/LeyesBiblio/pdf/LISR.pdf) |
| `DIAS_ANIO` | 365 | [Reglamento de la LISR art. 174](https://www.diputados.gob.mx/LeyesBiblio/regley/Reg_LISR_060516.pdf) (texto con última reforma 06-05-2016) |

Cálculo: salario diario × días × (días que cuentan ÷ días del año). ISR con el procedimiento opcional del art. 174, usando la tarifa mensual y como sueldo ordinario el diario × 30.4.

Criterios por confirmar con el contador:

1. Usar el art. 174 en lugar de la retención normal del art. 96.
2. Que faltas e incapacidades se descuenten, y cuáles. Se capturan a mano en el periodo; el recibo avisa si hubo en periodos del año. La incapacidad por maternidad no debería descontarse.
3. Sin subsidio al empleo sobre el aguinaldo.
4. Sin cuotas IMSS ni Infonavit al pagarlo (ya está en el salario integrado). El impuesto sobre nómina se calcula sobre el total: depende del estado.
5. Se supone que quien está activo seguirá hasta el 31 de diciembre. Quien salió antes del pago queda fuera: su parte va en el finiquito, que no se calcula.
6. Destajo sin cálculo; en esquema mixto, solo la parte fija.

### Cómo validar un recibo

1. En **Configuración de Nómina**, revisar cada valor contra su fuente y aprobarlo; capturar empresa, impuesto sobre nómina y prima de riesgo.
2. En **Cálculo de Nómina**, crear el periodo y calcularlo.
3. Abrir el recibo, bajar el PDF y compararlo con el cálculo del contador.
4. Si coincide, dar visto bueno y cerrar el periodo.
