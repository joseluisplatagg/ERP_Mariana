# Desglose contable, fiscal, de nómina, pantallas y BD — Lavado de autos a agencias y particulares (México)

**Fecha:** 03-dic-2026  
**Base:** `Catalogos_Sistema_Lavado_Autos_Agencia.md` v1.1, `Evaluacion_Catalogos_por_Modulo.md`, código del front y esquema del backend.
**Revisión 2:** la base solo tiene `cat` y `fac`; el SQL se separó por módulo.
**Alcance:** guía de diseño. No sustituye el dictamen de su contador ni de un abogado laboral.

**Nivel de verificación** (se marca en el texto):

| Marca | Significado |
|---|---|
| ✅ | Confirmado en fuente oficial o copia de ella encontrada en la búsqueda |
| 🟡 | Solo en notas de despachos o prensa; confirmar en el DOF antes de usarlo |
| 📘 | Conocimiento contable general, no consultado hoy |

---

## 0. Lo urgente (antes del 1 de enero de 2027)

| # | Acción | Fecha | Marca |
|---|---|---|:-:|
| 1 | Pagar aguinaldo 2026 (mínimo 15 días, proporcional) y timbrarlo | 20-dic-2026 | 📘 |
| 2 | **Registro electrónico de jornada** de cada trabajador (entrada y salida). Multa reportada: 250 a 5,000 UMA | 01-ene-2027 | 🟡 |
| 3 | Ajustar horarios a jornada máxima de **46 h** semanales sin bajar sueldo (44 h en 2028, 42 en 2029, 40 en 2030) | 01-ene-2027 | 🟡 |
| 4 | Decidir régimen fiscal 2027 (cambiaron topes de RESICO) | Enero 2027 | 🟡 |
| 5 | Actualizar salario mínimo 2027. Al 03-dic aún no encontré resolución; vigente 2026: $315.04 general y $440.87 frontera | 01-ene-2027 | 🟡 |
| 6 | Aplicar nueva cuota patronal de cesantía y vejez 2027 (sube; hasta 8.603 % en salarios altos) | 01-ene-2027 | 🟡 |
| 7 | Si ponen personal a disposición de agencias: revisar REPSE y presentar ICSOE / SISUB del cuatrimestre | 17-ene-2027 | 📘 |

---

## 1. Supuestos (cambian las conclusiones)

No conozco estos datos. Respóndalos con su contador:

1. ¿La empresa es persona física o persona moral? ¿Régimen actual?
2. Ingresos anuales cobrados estimados.
3. Estado donde opera (define el impuesto sobre nómina) y si está en región fronteriza.
4. Número de trabajadores y cuántos trabajan dentro de las agencias.
5. Porcentaje de venta a agencias contra particulares.

---

## 2. Desglose de movimientos del negocio

### 2.1 Ciclo operativo

```mermaid
flowchart LR
  A[Convenio y lista de precios] --> B[Orden de servicio]
  B --> C[Recepción y checklist]
  C --> D[Ejecución: consumo de insumos y destajo]
  D --> E[Control de calidad]
  E --> F[Entrega]
  F --> G[CFDI]
  G --> H[Cobro y complemento de pago]
  H --> I[Impuestos y estados financieros]
```

| Canal | Cómo se cobra | Comprobante |
|---|---|---|
| Agencia (crédito) | Orden → entrega → factura PPD, forma `99` → cobro a 15/30 días | CFDI de ingreso + **complemento de pago (REP)** por cada cobro, a más tardar el día 5 del mes siguiente 📘 |
| Agencia (contado) | Factura PUE | CFDI de ingreso |
| Particular | Pago al momento (`/sales`) | CFDI nominativo si lo pide; si no, **CFDI global** a público en general (RFC `XAXX010101000`) 📘 |

### 2.2 Pólizas por evento

Códigos del agrupador del SAT (Anexo 24) 📘; validar contra el catálogo vigente. `Dr` = cargo, `Cr` = abono.

| # | Evento | Cargo (Dr) | Abono (Cr) | Lo dispara en el sistema |
|:-:|---|---|---|---|
| 1 | Aportación de socios o dueño | 102 Bancos | 301 Capital social | Tesorería |
| 2 | Préstamo recibido | 102 Bancos | 205 / 252 Acreedores o deuda | Tesorería |
| 3 | Compra de equipo (hidrolavadora, extractora) | 153 Maquinaria + 119 IVA pendiente | 205 Acreedores | Activos fijos |
| 4 | Compra de unidad móvil | 154 Vehículos + 119 IVA | 205 / deuda | Activos fijos |
| 5 | Compra de insumos a crédito | 115 Inventario + 119 IVA pendiente | 201 Proveedores | Registrar compra |
| 6 | Pago a proveedor | 201 Proveedores; 118 IVA acreditable pagado | 102 Bancos; 119 IVA pendiente | Cuentas por pagar |
| 7 | Traspaso a almacén móvil | 115-móvil | 115-central | Traspasos |
| 8 | Consumo por receta al cerrar orden | 501 Costo del servicio (insumos) | 115 Inventario | Cierre de orden |
| 9 | Merma, caducidad o faltante en conteo | 601 Merma | 115 Inventario | Ajuste con motivo |
| 10 | Venta de contado a particular | 101 Caja / 102 Bancos | 401 Ingresos + 208 IVA trasladado cobrado | `/sales` |
| 11 | Factura PPD a agencia | 105 Clientes | 401 Ingresos + 209 IVA trasladado no cobrado | Facturación |
| 12 | Cobro a agencia (REP) | 102 Bancos; 209 IVA no cobrado | 105 Clientes; 208 IVA cobrado | Cobranza |
| 13 | Retención de 1.25 % que hace la agencia (solo persona física en RESICO) | 113 Impuestos a favor | 105 Clientes | Cobranza |
| 14 | Anticipo de cliente | 102 Bancos | 206 Anticipos + 208 IVA | Cobranza |
| 15 | Nota de crédito (descuento, retrabajo bonificado) | 402 Devoluciones y descuentos + IVA | 105 Clientes | Facturación |
| 16 | Nómina del periodo (sueldo, destajo, séptimo día) | 501 Mano de obra directa / 601-603 Sueldos | 210 Sueldos por pagar + 216 ISR retenido + 211 IMSS obrero | Cálculo de nómina |
| 17 | Pago de nómina | 210 Sueldos por pagar | 102 Bancos | Dispersión |
| 18 | Carga patronal (IMSS, retiro, CyV, Infonavit, ISN) | 501 / 601 Cargas sociales | 211 Contribuciones SS + 213 Impuestos por pagar | Cierre mensual |
| 19 | Provisión de aguinaldo, vacaciones, prima, PTU | 501 / 601 | 210 Provisiones | Cierre mensual |
| 20 | Renta a persona física (si la empresa es moral) | 601 Arrendamiento + 118 IVA | 102 Bancos + 216 ISR 10 % + 216 IVA (2/3) | Gastos |
| 21 | Honorarios a persona física (si es moral) | 601 Honorarios + 118 IVA | 102 Bancos + 216 ISR 10 % + 216 IVA (2/3) | Gastos |
| 22 | Agua, luz, combustible, mantenimiento | 501 / 601 + 118 IVA | 102 Bancos | Gastos |
| 23 | Depreciación contable | 613 Depreciación | 171 Depreciación acumulada | Cierre mensual |
| 24 | Determinación mensual de IVA | 208 IVA cobrado | 118 IVA acreditable + 216 IVA retenido acreditado + 213 IVA a pagar (o saldo a favor) | Impuestos |
| 25 | Pago provisional de ISR | 114 Pagos provisionales | 102 Bancos | Impuestos |
| 26 | Entero de retenciones e IMSS | 216 / 211 / 213 | 102 Bancos | Impuestos |

**Reglas para el sistema**

- La póliza se genera sola desde el evento; los saldos **no se capturan ni se editan a mano**. Una corrección es otra póliza.
- Cargos = abonos siempre. Un periodo cerrado no admite cambios.
- Cada póliza guarda el UUID del CFDI relacionado (lo exige la contabilidad electrónica) 📘.
- IVA de la tasa general: se causa y se acredita **cuando se cobra y se paga** (flujo), no al facturar 📘.
- Centro de costo por sucursal o unidad móvil, para saber qué convenio gana dinero.

### 2.3 Calendario de obligaciones 📘

| Frecuencia | Obligación |
|---|---|
| Diaria | Corte de caja, registro de jornada, CFDI de ventas, cierre de órdenes |
| Semanal | Nómina semanal y su timbrado, conteo de químicos, antigüedad de saldos |
| Mensual (día 17) | ISR provisional o RESICO, IVA, retenciones, IMSS, impuesto sobre nómina (la fecha varía por estado), DIOT, contabilidad electrónica (personas morales; envío en fecha propia) |
| Mensual (día 5) | Complementos de pago del mes anterior |
| Bimestral (día 17) | Infonavit, retiro, cesantía y vejez; salario variable ante IMSS |
| Cuatrimestral (17 ene, may, sep) | ICSOE y SISUB si hay REPSE |
| Anual | Declaración (marzo moral, abril física), prima de riesgo (febrero), PTU (mayo moral, junio física), aguinaldo (20-dic), constancias, inventario físico |

---

## 3. Estrategias fiscales y de administración

### 3.1 Elección de régimen

Topes 2027 según la reforma a la LISR publicada el 13-nov-2026 🟡.

| Régimen | Quién | ISR | A favor | En contra |
|---|---|---|---|---|
| RESICO persona física | Ingresos hasta $5 M | 1 % a 2.5 % sobre lo cobrado | Carga baja y simple; las agencias retienen 1.25 % acreditable | No deduce gastos para ISR; responde con su patrimonio; hay exclusiones (p. ej. ser socio de persona moral) |
| Persona física con actividad empresarial | Cualquiera | Tarifa progresiva sobre utilidad (hasta 35 %) | Deduce todo lo que cumpla requisitos | Tasa alta si hay buen margen |
| RESICO persona moral | Socios personas físicas, ingresos hasta $50 M | 30 % sobre utilidad en flujo | Paga al cobrar: ideal con agencias a crédito; deducción de inversiones más rápida | Reparto de dividendos causa ISR adicional |
| General persona moral | Cualquiera | 30 % sobre utilidad (devengado) | Sin tope | Paga ISR de facturas aún no cobradas |

**Ejemplo ilustrativo:** ventas cobradas $3,000,000 y utilidad fiscal $500,000.

- RESICO persona física: 2.5 % × 3,000,000 = **$75,000**.
- Persona moral: 30 % × 500,000 = **$150,000**, antes de dividendos.
- Punto de equilibrio entre ambos: margen fiscal de 8.33 % (2.5 / 30). Con margen mayor conviene el RESICO físico; con margen menor o pérdida, no.

La limitación de deducciones nueva (96.67 % de ingresos) aplica a personas morales con ingresos mayores a $50 M 🟡; en principio no les toca.

**IVA opcional de 7 % para RESICO 🟡:** se paga 7 % sobre lo cobrado, sin acreditar IVA de compras, con aviso al SAT y sin poder cambiar en el año. Si todas las compras con IVA fueran a 16 %, conviene cuando son **menos de 56.25 % de las ventas** (9 / 16). En lavado de autos el costo principal es nómina, que no genera IVA, así que vale la pena simularlo. Confirmar en el texto de la Ley de Ingresos 2027 cómo se factura a las agencias bajo esta opción.

**Región fronteriza:** no encontré si el estímulo de IVA al 8 % sigue en 2027. El sistema debe tomar la tasa del catálogo de impuestos con vigencia.

### 3.2 Deducciones 📘

| Gasto | Tratamiento | Requisito que el sistema debe validar |
|---|---|---|
| Químicos, microfibra, consumibles | Deducible | CFDI; estrictamente indispensable |
| Sueldos y destajo | Deducible | CFDI de nómina timbrado y retenciones enteradas |
| Parte exenta de prestaciones | Deducible solo al 47 % (53 % si las prestaciones no bajaron contra el año anterior) | Separar gravado y exento por concepto |
| Cuotas patronales IMSS e Infonavit, ISN | Deducibles | Efectivamente pagadas |
| Cuota obrera pagada por el patrón | No deducible | Retenerla al trabajador |
| Combustible | Deducible | **Nunca en efectivo** |
| Cualquier gasto mayor a $2,000 | Deducible | Transferencia, tarjeta o cheque nominativo |
| Renta, agua, luz, internet, seguros, software | Deducibles | CFDI a nombre de la empresa |
| EPP, uniformes, capacitación | Deducibles | Entrega firmada |
| Consumo en restaurante | 8.5 % deducible | Pago con tarjeta |
| Multas, recargos de ISR, pagos sin CFDI | No deducibles | Marcar motivo |

**Inversiones (porcentaje máximo anual, régimen general) 📘**

| Activo | % |
|---|---:|
| Hidrolavadoras, extractoras, pulidoras, compresor | 10 |
| Automóviles (tope $175,000; híbridos o eléctricos $250,000) | 25 |
| Camionetas de carga para unidad móvil | 25 |
| Cómputo | 30 |
| Mobiliario | 10 |
| Instalaciones y adaptaciones | 5 a 10 según tipo |

La deducción inmediata 2027–2030 para activos nuevos requiere constancia de un comité y excluye mobiliario y autos de combustión 🟡. Para una empresa pequeña probablemente no compense el trámite.

### 3.3 Estrategias de administración

| Tema | Estrategia | Indicador |
|---|---|---|
| Precio | Fijar por tamaño y modalidad a partir del costo real (§5); recargo en sitio | Margen de contribución por servicio |
| Convenios | Vigencia anual, ajuste por salario mínimo e inflación, escalas por volumen, cobro de retrabajo no imputable | Margen por agencia |
| Crédito | Orden de compra obligatoria si la agencia la exige, factura consolidada semanal, bloqueo por saldo vencido | Días de cartera |
| Efectivo | Reservar en cuenta aparte IVA cobrado, retenciones, IMSS, aguinaldo y PTU | Flujo proyectado 13 semanas |
| Concentración | Ninguna agencia debería superar 30–40 % de la venta | % de venta por cliente |
| Insumos | Compra en concentrado, dosificadores, conteo semanal | Desviación de consumo contra receta |
| Calidad | Checklist con fotos de entrada y salida | % de retrabajo, reclamos por daño |
| Riesgo | Seguro de responsabilidad civil para vehículos en custodia | Siniestros |
| Caja | Fondo fijo, arqueo diario, cobro con terminal | Diferencias de caja |
| Ambiental y seguridad | Permiso de descarga y trampa de sólidos y grasas, manejo de lodos, hojas de seguridad (NOM-018), EPP (NOM-017), uso de suelo y agua | Permisos vigentes |

---

## 4. Nómina

### 4.1 Costo real de un lavador (ejemplo)

**Supuestos:** salario diario $400, mes de 30.4 días, prestaciones de ley de primer año, UMA 2026 $117.31 ✅, tasas CyV 2027 🟡, prima de riesgo 2.5984 % (supuesto: usar la de su registro patronal), ISN 3 % (varía por estado).

Salario base de cotización: 400 × 1.0493 = **$419.73**.

| Concepto mensual | Patrón | Trabajador |
|---|---:|---:|
| Salario | 12,160.00 | |
| Provisión aguinaldo y prima vacacional (4.93 %) | 599.63 | |
| Enfermedad y maternidad: cuota fija 20.40 % de UMA | 727.51 | |
| Excedente de 3 UMA | 22.67 | 8.24 |
| Prestaciones en dinero | 89.32 | 31.90 |
| Gastos médicos pensionados | 133.98 | 47.85 |
| Invalidez y vida | 223.30 | 79.75 |
| Guarderías 1 % | 127.60 | |
| Riesgo de trabajo | 331.55 | |
| Retiro 2 % | 255.20 | |
| Cesantía y vejez (7.479 % / 1.125 %) | 954.31 | 143.55 |
| Infonavit 5 % | 637.99 | |
| ISN 3 % | 364.80 | |
| **Total** | **16,627.86** | **311.29 + ISR** |

**Costo empresa ≈ 1.37 veces el salario.** Use ese factor en precios. La UMA cambia en febrero. El ISR y el subsidio al empleo se calculan con la tarifa vigente del periodo (no verifiqué la de 2027).

### 4.2 Esquemas de pago

| Esquema | Cómo calcular | Cuidado |
|---|---|---|
| Fijo | Salario diario × días + extras | Séptimo día incluido en pago semanal |
| Destajo | Suma de `tarifa_destajo` de órdenes terminadas y aprobadas | Nunca menos que el salario mínimo por jornada; pagar séptimo día, vacaciones y aguinaldo sobre promedio |
| **Mixto (recomendado)** | Salario base ≥ mínimo + destajo o bono por calidad | El destajo integra al salario base de cotización (variable, aviso bimestral) |

Recomendación: mixto, con destajo condicionado a calidad aprobada y tarifa por tamaño y modalidad.

**Prestaciones de ley:** aguinaldo 15 días; vacaciones 12 días el primer año (+2 por año hasta 20, luego +2 cada 5); prima vacacional 25 %; prima dominical 25 %; descanso obligatorio trabajado con pago doble adicional; PTU 10 % (tope: 3 meses de salario o promedio de 3 años) 📘.

**Horas extra 2027:** las fuentes indican 9 h semanales al doble y después hasta 4 h al triple, sin pasar de 12 h diarias en total 🟡.

**Prestaciones eficientes:** vales de despensa y fondo de ahorro dentro de los topes exentos y de no integración al salario base. Evitar la pantalla actual de `home office` y gastos médicos mayores como si fueran generales.

### 4.3 Conceptos que debe manejar el sistema

| Percepciones | Deducciones | Cargas patronales |
|---|---|---|
| Sueldo, séptimo día, destajo, extras, prima dominical, bono de calidad, puntualidad y asistencia, vacaciones y prima, aguinaldo, PTU, vales, finiquito | ISR, IMSS obrero, Infonavit, Fonacot, pensión alimenticia, préstamos, fondo de ahorro | IMSS patronal, retiro, CyV, Infonavit, ISN, provisiones |

Los faltantes o daños solo se descuentan en los casos y límites de la LFT (art. 110) 📘; no hacerlo automático.

### 4.4 Personal sin alta — riesgo

El catálogo permite `SIN_ALTA` y pagarlo como gasto. **Consecuencias** si la persona trabaja con horario y subordinación: ese pago normalmente no es deducible (no hay CFDI de nómina), el IMSS puede cobrar cuotas omitidas con recargos y multas, y ante un accidente cobra al patrón el costo total (capital constitutivo); además hay demandas laborales y, con agencias, pérdida del contrato.

Recomendación: dar de alta a todos (la semana reducida también cotiza), y reservar el pago sin nómina a prestadores realmente independientes que facturen. En el sistema: marcar esos pagos como **no deducibles** por defecto, pedir contrato y vigencia, y mostrarlos en el tablero (ya lo prevé §8.3.1).

### 4.5 REPSE y agencias

Lavar dentro de la agencia no obliga por sí solo; lo relevante es si se **pone personal a disposición** del cliente y si la actividad es ajena a su objeto 🟡. En la modalidad `EN_SITIO` con personal fijo en la agencia es probable que aplique; confirmarlo con abogado. Si aplica: registro REPSE con la actividad en su objeto social, contrato escrito, ICSOE y SISUB, y entregar a la agencia nómina timbrada, pagos de IMSS, Infonavit y retenciones. Sin eso la agencia no puede deducir ni acreditar sus pagos 📘.

---

## 5. Costeo por servicio

`Costo = insumos (receta) + mano de obra (minutos × costo por minuto) + destajo + indirectos asignados + traslado (en sitio)`

**Ejemplo ilustrativo** (lavado exterior express, sedán; precio e insumos supuestos):

- Costo por minuto productivo: $16,628 al mes ÷ (199 h × 70 % de ocupación × 60) = **$1.99**.

| Renglón | Importe |
|---|---:|
| Precio sin IVA | 150.00 |
| Insumos | 12.00 |
| Mano de obra (30 min) | 59.70 |
| Indirectos | 30.00 |
| **Utilidad de operación** | **48.30 (32 %)** |

Con la jornada de 46 h y el mismo sueldo semanal, el costo por hora sube cerca de 4.3 % (48/46); con 40 h en 2030, 20 %. Prever ese ajuste en los convenios.

**KPIs:** margen por servicio, agencia y tamaño; unidades por operario y hora; tiempo real contra estándar; desviación de consumo; % retrabajo; ocupación de bahías y unidades móviles; días de cartera; costo laboral / ventas; ticket promedio.

---

## 6. Pantallas

### 6.1 Ajustes a las existentes

| Pantalla | Ajuste | Prioridad |
|---|---|:-:|
| Login y rutas | Quitar accesos simulados; guardas por rol | P0 |
| `Sidebar` | Reorganizar menú (§6.3); quitar textos `REQUIRED`; definir o eliminar `menuPacientes` | P0 |
| `/employeeAttendence` | **Registro electrónico de jornada** ligado a empleado; semana de 46 h; extras dobles y triples; aceptación del trabajador; exportación | P0 |
| `/payrollCalculate` | Sustituir captura manual: periodo y empleados, percepciones y deducciones por concepto, ISR por tarifa (hoy usa 16 % editable), cargas patronales, destajo, recibo y timbrado. Corregir el PDF (`autoTable(doc, …)`) | P0 |
| `/employeeFiles` | Empleados reales con relación laboral vigente, datos IMSS, contrato, EPP, documentos | P0 |
| `/payrollSettings` | Conceptos, parámetros con vigencia (UMA, mínimo, ISN, prima de riesgo, tarifas), destajo y reparto | P0 |
| `/timeAttendenceSettings` | Turnos, tolerancias, jornada máxima por año, festivos | P0 |
| `/sales` | Conservar para particulares; guardar la venta, forma de pago, corte de caja, CFDI nominativo o global | P1 |
| `/salesHistory` | Ventas y órdenes con estatus, filtros, reimpresión y cancelación con motivo | P1 |
| `/priceServicesSettings` | Atajo a catálogos de servicios, tiempos, recetas, paquetes y listas; simulador de margen | P1 |
| `/purchases`, `/purchasesHistory` | Compra con carga de XML, lote y caducidad, validación de deducibilidad. **03-dic-2026:** conectadas (borrador, recepción con lote y caducidad, cancelación, historial); faltan XML y deducibilidad, sin API | P1 |
| `/inventory` | Existencias por almacén, traspasos, conteos, ajustes, alertas. **03-dic-2026:** conectada (existencias, lotes, movimientos, ajustes, traspasos, conteo físico, alertas); faltan reabasto, autos posibles, diluciones y consumo ([brecha](Brecha_Inventario.md)) | P1 |
| `/providersSettings` | Redirigir al catálogo de proveedores | P2 |
| `/accountPerPay` | Desde compras y gastos reales; programación de pagos | P1 |
| `/accountingModule` | Solo lectura desde pólizas; quitar edición de saldos; corregir `\$` visible en el flujo; cuentas de servicios, no de mercancías; PTU sobre renta gravable | P2 |
| `/cashFlow` | Real y proyectado a 13 semanas con impuestos y nómina | P2 |
| `/controlCosts` | Costo y margen por servicio, agencia y modalidad | P2 |
| `/benefits` | Prestaciones de ley y previsión social para personal con alta | P2 |
| `/bonusSettings` | Integrar en `/payrollSettings` | P3 |
| `/generalDashboard`, `/salesIncomes` | KPIs de §5 y alertas de cumplimiento | P2 |
| `/usersSettings`, `/permissionsSettings` | Roles de §9 del catálogo más **Contador** | P1 |
| `GenericTable` | Botón configurable; inactivar en vez de eliminar | P1 |

### 6.2 Pantallas nuevas

| Pantalla (ruta sugerida) | Contenido | API hoy | Prioridad |
|---|---|---|:-:|
| Órdenes de servicio `/orders` | Alta por lote (VIN), modalidad, precios congelados, operarios | No | P1 |
| Recepción y entrega `/orders/$id/inspection` | Checklist, daños, fotos, firma (móvil) | Solo catálogos | P1 |
| Tablero de piso `/orders/board` | Estatus `REG`→`FAC`, bahías, tiempos | No | P1 |
| Facturación `/invoices` | Series, facturas, notas de crédito, consolidación, REP, CFDI global | **Sí hay** series, facturas y notas de crédito; no vi timbrado con PAC ni REP | P1 |
| Cobranza `/receivables` | Antigüedad, aplicación de pagos, retenciones, bloqueo | No | P1 |
| Caja `/cash-register` | Apertura, corte, arqueo | No | P1 |
| Gastos `/expenses` | XML, deducible sí/no con motivo, centro de costo | No | P1 |
| Destajo `/piecework` | Generado, aprobado, enviado a nómina o gasto | No | P1 |
| Impuestos `/taxes` | Papel de trabajo mensual de IVA, ISR, retenciones, ISN; DIOT | No | P2 |
| Contabilidad `/ledger` | Catálogo de cuentas, reglas, pólizas, balanza, cierre | No | P2 |
| Activos fijos `/assets` | Alta, depreciación, mantenimiento de equipo | Solo equipos | P2 |
| Cumplimiento `/compliance` | REPSE, opiniones de cumplimiento, permisos, contratos, vencimientos | No | P1 |
| Datos de la empresa y parámetros `/company` | Régimen, RFC, registro patronal, prima, estado | No | P0 |
| Claves SAT | Consulta de claves | Catálogo existe | P2 |

### 6.3 Menú propuesto

**Operación** (órdenes, tablero, recepción, venta al público, caja) · **Comercial** (clientes, precios, historial) · **Compras e inventario** · **Personal y nómina** (expedientes, jornada, destajo, nómina, prestaciones) · **Finanzas** (facturación, cobranza, pagos, gastos, flujo, costos) · **Contabilidad e impuestos** · **Tableros** · **Configuración** (empresa, catálogos, usuarios, cumplimiento).

---

## 7. Base de datos

### 7.1 Estado actual

En la base existen los esquemas de negocio `cat` (módulo Catalogs) y `fac` (módulo Billing); el módulo Inventory (`inv`) ya está en la API con sus migraciones (commit `de4f0a6`; no se revisó la base desplegada). Los demás se crean desacoplados cuando se construya cada módulo. `01_esquema_negocio.sql` del backend queda como diseño de referencia: sus tablas en plural (`cat.productos`, `cat.clientes`, `cat.empleados`) no son la base a seguir.

### 7.2 Módulos y archivos

| Orden | Esquema | Módulo | Estado | Diseño de referencia |
|:-:|---|---|---|---|
| 0 | `cat` | Catalogs | Existe; se amplía | [00_cat_ampliacion.sql](bd/00_cat_ampliacion.sql) |
| 1 | `nom` | Payroll | Por crear | [01_nom_payroll.sql](bd/01_nom_payroll.sql) |
| 2 | `ven` | Sales | Por crear | [02_ven_sales.sql](bd/02_ven_sales.sql) |
| 3 | `inv` | Inventory | Existe (entregas A a E); front parcial | [03_inv_inventory.sql](bd/03_inv_inventory.sql) |
| 4 | `gas` | Expenses | Por crear | [04_gas_expenses.sql](bd/04_gas_expenses.sql) |
| 5 | `fin` | Finance | Por crear | [05_fin_finance.sql](bd/05_fin_finance.sql) |
| — | `fac` | Billing | Existe; se amplía | [06_fac_ampliacion.sql](bd/06_fac_ampliacion.sql) |

Los pasos de desarrollo están en [Instrucciones_Backend_Por_Modulo.md](Instrucciones_Backend_Por_Modulo.md).

### 7.3 Reglas de desacoplamiento

- Llaves foráneas solo dentro del mismo esquema; los ids de otro módulo van como `bigint`.
- Un módulo pide datos a otro por una interfaz en `SharedKernel` y avisa por eventos.
- Precio, tasa, tarifa, costo y salario aplicados se copian en el registro que los usa.
- Empresa y parámetros fiscales viven en `cat`, porque Payroll los necesita antes de que exista Finance.

### 7.4 Cambios sugeridos al documento de catálogos (v1.2)

1. Agregar `cat.empresa`, `cat.parametro_fiscal` (con sus valores) y `cat.tabla_fiscal` (con sus versiones). Implementado el 2026-12-03.
2. Relacionar categorías de servicio y de producto con cuentas contables desde `fin.regla_contable`.
3. `cat.cliente`: `exige_repse`, día de recepción de facturas y de pago.
4. `cat.tipo_relacion_laboral` `SIN_ALTA`: contrato, vigencia y marca de no deducible; revisar el nombre (por ejemplo, `INDEPENDIENTE`).
5. `cat.empleado_relacion`: tipo de contrato, tipo de jornada, SBC fijo y variable, banco y CLABE (con acceso restringido).
6. Documentar en §9 el rol **Contador** (el backend ya lo tiene).
7. Las correcciones de §4 de `Evaluacion_Catalogos_por_Modulo.md` siguen vigentes.

---

## 8. Plan sugerido

| Etapa | Cuándo | Entrega backend | Pantallas |
|:-:|---|---|---|
| 0 | Diciembre 2026 | Medida temporal de registro de jornada (externa si no alcanza el desarrollo), horarios de 46 h, aguinaldo, régimen 2027 | — |
| 1 | Ene–feb | Catalogs (empresa, parámetros); Payroll fase A (jornada) | Login y roles, empresa, empleados, jornada |
| 2 | Mar–abr | Sales (venta al público, caja, órdenes); Payroll fase B (destajo) | Venta, órdenes, recepción, destajo |
| 3 | May–jun | Billing (PAC, cobranza, REP); Inventory; Expenses | Facturación, cobranza, compras, inventario, gastos |
| 4 | Jul–sep | Payroll fase C (nómina); Finance | Nómina, contabilidad, impuestos |
| 5 | Oct–dic | Indicadores y reportes | Tableros, costeo, flujo proyectado |

Para nómina e IMSS conviene **integrarse con un sistema certificado o PAC** y no programar tablas y timbrado desde cero.

---

## 9. Fuentes consultadas (03-dic-2026)

- UMA 2026: [INEGI](https://www.inegi.org.mx/contenidos/saladeprensa/boletines/2026/uma/uma2026.pdf)
- Jornada: [EY](https://www.ey.com/es_mx/technical/tax/boletines-fiscales/ey-law-flash-reduccion-jornada-laboral), [LFT, Cámara de Diputados](https://www.diputados.gob.mx/LeyesBiblio/ref/lft/LFT_ref52_01may26.pdf)
- Reforma LISR 2027: [IDC](https://idconline.mx/fiscal-contable/2026/11/13/reforma-lisr-2027-en-el-dof-impacto-y-entrada-en-vigor), [El Contribuyente](https://www.elcontribuyente.mx/2026/11/reforma-fiscal-2027-es-oficial-que-cambia-en-isr-resico-y-lif/) (el PDF oficial no se pudo leer)
- Cuotas 2027: [Estudios Actuariales](https://estudiosactuariales.com/blog/cuotas-patronales-imss-2027-cesantia-vejez-afore.html)
- Salario mínimo 2027 en negociación: [UnoTV](https://www.unotv.com/nacional/salario-minimo-2027-conasami-abrira-sesion-permanente-entre-23-y-27-de-noviembre/)
- REPSE: [Rödl](https://www.roedl.com/en/insights/repse-2026/), [ECIJA](https://www.ecija.com/actualidad-insights/simplificacion-de-tramites-ante-la-stps-registro-de-prestadoras-de-servicios-especializados-repse/)
