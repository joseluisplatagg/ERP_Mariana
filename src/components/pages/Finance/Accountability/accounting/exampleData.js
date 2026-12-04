// DATOS DE EJEMPLO. La API no tiene módulo de contabilidad: este archivo es la única fuente de las pantallas
// contables y desaparece cuando existan los endpoints de Especificacion_Backend_Contabilidad.md.
// Códigos agrupadores y pólizas según la sección 2.2 del desglose; por validar con el contador.

const account = (code, name, nature, cashFlowActivity = 'OPERACION') =>
  ({ code, name, satGroupingCode: code, nature, cashFlowActivity })

export const accounts = [
  account('101', 'Caja', 'D'),
  account('102', 'Bancos', 'D'),
  account('105', 'Clientes', 'D'),
  account('115', 'Inventario de insumos', 'D'),
  account('118', 'IVA acreditable pagado', 'D'),
  account('119', 'IVA acreditable pendiente de pago', 'D'),
  account('153', 'Maquinaria y equipo', 'D', 'INVERSION'),
  account('156', 'Equipo de cómputo', 'D', 'INVERSION'),
  account('171', 'Depreciación acumulada', 'A', 'INVERSION'),
  account('201', 'Proveedores', 'A'),
  account('205', 'Acreedores por compra de equipo', 'A', 'INVERSION'),
  account('208', 'IVA trasladado cobrado', 'A'),
  account('209', 'IVA trasladado no cobrado', 'A'),
  account('210', 'Sueldos por pagar', 'A'),
  account('211', 'Contribuciones de seguridad social por pagar', 'A'),
  account('213', 'Impuestos y derechos por pagar', 'A'),
  account('216', 'Impuestos retenidos', 'A'),
  account('252', 'Préstamos a largo plazo', 'A', 'FINANCIAMIENTO'),
  account('301', 'Capital social', 'A', 'FINANCIAMIENTO'),
  account('304', 'Resultado de ejercicios anteriores', 'A', 'FINANCIAMIENTO'),
  account('401', 'Ingresos por servicios', 'A'),
  account('402', 'Devoluciones y descuentos sobre servicios', 'D'),
  account('501.01', 'Costo del servicio: insumos', 'D'),
  account('501.02', 'Costo del servicio: mano de obra directa', 'D'),
  account('601.01', 'Sueldos de administración', 'D'),
  account('601.02', 'Cargas sociales', 'D'),
  account('601.03', 'Agua, luz, combustible y mantenimiento', 'D'),
  account('613', 'Depreciación contable', 'D'),
  account('701', 'Gastos financieros', 'D', 'FINANCIAMIENTO'),
  account('702', 'Productos financieros', 'A'),
]

const debit = (accountCode, amount) => ({ accountCode, debit: amount, credit: 0 })
const credit = (accountCode, amount) => ({ accountCode, debit: 0, credit: amount })
const entry = (folio, date, type, concept, originType, ...lines) => ({ id: folio, folio, date, type, concept, originType, lines })

export const entries = [
  entry('D-0001', '2026-09-30', 'DIARIO', 'Saldos iniciales', 'SALDO_INICIAL',
    debit('101', 5000), debit('102', 180000), debit('105', 80000), debit('115', 60000), debit('119', 9655.17),
    debit('153', 120000), debit('156', 85000), credit('171', 25000), credit('201', 70000), credit('209', 11034.48),
    credit('301', 400000), credit('304', 33620.69)),
  entry('I-0001', '2026-10-02', 'INGRESO', 'Aportación de socios', 'TESORERIA', debit('102', 100000), credit('301', 100000)),
  entry('I-0002', '2026-10-05', 'INGRESO', 'Préstamo bancario recibido', 'TESORERIA', debit('102', 150000), credit('252', 150000)),
  entry('D-0002', '2026-10-08', 'DIARIO', 'Compra de extractora e hidrolavadora a crédito', 'ACTIVO_FIJO',
    debit('153', 60000), debit('119', 9600), credit('205', 69600)),
  entry('E-0001', '2026-10-09', 'EGRESO', 'Pago del equipo', 'PAGO',
    debit('205', 69600), debit('118', 9600), credit('102', 69600), credit('119', 9600)),
  entry('D-0003', '2026-10-12', 'DIARIO', 'Compra de insumos a crédito', 'COMPRA',
    debit('115', 45000), debit('119', 7200), credit('201', 52200)),
  entry('D-0004', '2026-10-20', 'DIARIO', 'Factura PPD a agencia', 'FACTURA',
    debit('105', 116000), credit('401', 100000), credit('209', 16000)),
  entry('E-0002', '2026-10-23', 'EGRESO', 'Pago a proveedor', 'PAGO',
    debit('201', 70000), debit('118', 9655.17), credit('102', 70000), credit('119', 9655.17)),
  entry('D-0005', '2026-10-28', 'DIARIO', 'Consumo de insumos por receta', 'CONSUMO', debit('501.01', 18000), credit('115', 18000)),
  entry('D-0006', '2026-10-30', 'DIARIO', 'Nómina de octubre', 'NOMINA',
    debit('501.02', 40000), debit('601.01', 25000), credit('210', 56500), credit('216', 6500), credit('211', 2000)),
  entry('E-0003', '2026-10-30', 'EGRESO', 'Pago de nómina de octubre', 'PAGO_NOMINA', debit('210', 56500), credit('102', 56500)),
  entry('D-0007', '2026-10-31', 'DIARIO', 'Cargas patronales de octubre', 'CIERRE',
    debit('601.02', 14000), credit('211', 10000), credit('213', 4000)),
  entry('D-0008', '2026-10-31', 'DIARIO', 'Depreciación de octubre', 'CIERRE', debit('613', 3200), credit('171', 3200)),
  entry('I-0003', '2026-11-03', 'INGRESO', 'Cobro a agencia (saldo anterior)', 'COBRO',
    debit('102', 80000), debit('209', 11034.48), credit('105', 80000), credit('208', 11034.48)),
  entry('I-0004', '2026-11-06', 'INGRESO', 'Ventas de contado a particulares', 'VENTA',
    debit('101', 11600), credit('401', 10000), credit('208', 1600)),
  entry('D-0009', '2026-11-07', 'DIARIO', 'Depósito de caja en el banco', 'TESORERIA', debit('102', 11600), credit('101', 11600)),
  entry('E-0004', '2026-11-10', 'EGRESO', 'Agua, luz y combustible', 'GASTO',
    debit('601.03', 8000), debit('118', 1280), credit('102', 9280)),
  entry('E-0005', '2026-11-17', 'EGRESO', 'Entero de retenciones, IMSS e impuestos de octubre', 'IMPUESTOS',
    debit('216', 6500), debit('211', 12000), debit('213', 4000), credit('102', 22500)),
  entry('D-0010', '2026-11-18', 'DIARIO', 'Nota de crédito por retrabajo', 'NOTA_CREDITO',
    debit('402', 2000), debit('209', 320), credit('105', 2320)),
  entry('D-0011', '2026-11-20', 'DIARIO', 'Factura PPD a agencia', 'FACTURA',
    debit('105', 139200), credit('401', 120000), credit('209', 19200)),
  entry('I-0005', '2026-11-24', 'INGRESO', 'Cobro de la factura de octubre', 'COBRO',
    debit('102', 116000), debit('209', 16000), credit('105', 116000), credit('208', 16000)),
  entry('E-0006', '2026-11-26', 'EGRESO', 'Intereses y abono a capital del préstamo', 'TESORERIA',
    debit('701', 2500), debit('252', 10000), credit('102', 12500)),
  entry('I-0006', '2026-11-27', 'INGRESO', 'Intereses ganados', 'TESORERIA', debit('102', 650), credit('702', 650)),
  entry('D-0012', '2026-11-28', 'DIARIO', 'Consumo de insumos por receta', 'CONSUMO', debit('501.01', 21000), credit('115', 21000)),
  entry('D-0013', '2026-11-30', 'DIARIO', 'Nómina de noviembre', 'NOMINA',
    debit('501.02', 42000), debit('601.01', 25000), credit('210', 58200), credit('216', 6700), credit('211', 2100)),
  entry('E-0007', '2026-11-30', 'EGRESO', 'Pago de nómina de noviembre', 'PAGO_NOMINA', debit('210', 58200), credit('102', 58200)),
  entry('D-0014', '2026-11-30', 'DIARIO', 'Depreciación de noviembre', 'CIERRE', debit('613', 3200), credit('171', 3200)),
]

/** Póliza de prueba: se agrega a pedido para comprobar que los cuatro reportes la reflejan. */
export const testEntry = entry('PRUEBA', '2026-11-30', 'INGRESO', 'Póliza de prueba: venta de contado de $1,000 más IVA', 'VENTA',
  debit('102', 1160), credit('401', 1000), credit('208', 160))

export const defaultPeriod = { from: '2026-11-01', to: '2026-11-30' }
/** Último día con pólizas de ejemplo: de aquí parte el flujo de 13 semanas. */
export const cutoff = '2026-11-30'

const planned = (date, category, concept, amount, isEstimate = false) => ({ date, category, concept, amount, isEstimate })
const addDays = (day, days) => new Date(Date.parse(`${day}T00:00:00Z`) + days * 86400000).toISOString().slice(0, 10)
const weekly = (first, count, build) => Array.from({ length: count }, (_, index) => build(addDays(first, 7 * index)))

export const scheduled = [
  ...weekly('2026-12-04', 13, (date) => planned(date, 'NOMINA', 'Nómina semanal', -14500, true)),
  ...weekly('2026-12-05', 13, (date) => planned(date, 'COBRO', 'Ventas de contado de la semana', 11600, true)),
  planned('2026-12-18', 'NOMINA', 'Aguinaldo', -28000, true),
  planned('2026-12-20', 'COBRO', 'Cartera de agencias al corte', 136880),
  planned('2027-01-20', 'COBRO', 'Cobranza de agencias de diciembre', 125000, true),
  planned('2027-02-19', 'COBRO', 'Cobranza de agencias de enero', 118000, true),
  planned('2026-12-11', 'PAGO', 'Proveedores al corte', -52200),
  planned('2027-01-11', 'PAGO', 'Proveedores de insumos', -48000, true),
  planned('2027-02-11', 'PAGO', 'Proveedores de insumos', -48000, true),
  planned('2026-12-10', 'PAGO', 'Renta y servicios', -18000, true),
  planned('2027-01-08', 'PAGO', 'Renta y servicios', -18000, true),
  planned('2027-02-10', 'PAGO', 'Renta y servicios', -18000, true),
  planned('2026-12-17', 'IMPUESTOS', 'IVA, ISR, retenciones, IMSS e ISN de noviembre', -41800, true),
  planned('2027-01-17', 'IMPUESTOS', 'Impuestos de diciembre y bimestre de Infonavit y retiro', -52500, true),
  planned('2027-02-17', 'IMPUESTOS', 'IVA, ISR, retenciones, IMSS e ISN de enero', -39600, true),
  planned('2026-12-26', 'DEUDA', 'Mensualidad del préstamo', -12400),
  planned('2027-01-26', 'DEUDA', 'Mensualidad del préstamo', -12300),
  planned('2027-02-26', 'DEUDA', 'Mensualidad del préstamo', -12200),
]
