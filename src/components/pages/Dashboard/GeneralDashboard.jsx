import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { faChartLine, faCircleInfo } from '@fortawesome/free-solid-svg-icons'
import * as reports from '../../../api/reports'
import { getStaffRegistration } from '../../../api/staff'
import { card } from '../HumanResources/Employee/attendance/ui'
import { formatMinutes, MAX_SHIFT_MS } from '../HumanResources/Employee/attendance/time'
import { money } from '../Inventory/shared/format'
import { PageHeader } from '../Inventory/shared/ui'
import { invoiceFigures, salesFigures, stockValue, sum } from './shared/calc'
import usePeriod from './shared/period'
import { Indicator, PeriodBar, Section, Tiles } from './shared/ui'
import useSource from './shared/useSource'

const SALES = { permission: 'ventas.ver', module: 'Ventas' }
const INVENTORY = { permission: 'inventario.ver' }
const PAYROLL = { permission: 'nomina.ver' }

// Indicadores del desglose que hoy no tienen de dónde salir.
const WITHOUT_SOURCE = [
  ['Costo laboral / ventas', 'La API no calcula nómina: no hay pagos ni cargas patronales.'],
  ['Utilidad, balance y flujo', 'No hay módulo de contabilidad en la API.'],
  ['Unidades por operario y hora; tiempo real contra estándar', 'No hay órdenes de servicio con operarios y tiempos.'],
  ['Margen por agencia y modalidad', 'No hay órdenes; la venta al público no registra modalidad.'],
  ['% de retrabajo y reclamos por daño', 'No hay órdenes ni inspecciones.'],
  ['Ocupación de bahías y unidades móviles', 'No hay tablero de piso ni agenda.'],
  ['Días de cartera', 'No hay cobranza: no se registran pagos de facturas.'],
  ['REPSE, opiniones de cumplimiento, permisos y contratos', 'No hay módulo de cumplimiento.'],
]

const positive = (value) => value > 0
const unaccepted = (list) => list.filter((entry) => entry.clockOut && !entry.acceptedAt).length
const forgotten = (list) => list.filter((entry) => !entry.clockOut && Date.now() - Date.parse(entry.clockIn) > MAX_SHIFT_MS).length
const expired = (rows) => rows.filter((row) => row.isExpired && row.quantity > 0).length

export default function GeneralDashboard() {
  const period = usePeriod()
  const range = { from: period.from, to: period.to }
  const dates = [period.from, period.to]
  const inPeriod = { enabled: period.valid }

  const sales = useSource(['sales', ...dates], () => reports.publicSales(range), { ...SALES, ...inPeriod })
  const shifts = useSource(['cash-shifts', ...dates], () => reports.closedCashShifts(range), { ...SALES, ...inPeriod })
  const invoices = useSource(['invoices', ...dates], () => reports.invoices(range), { permission: 'facturacion.ver', ...inPeriod })
  const purchases = useSource(['purchases', ...dates], () => reports.receivedPurchases(range), { ...INVENTORY, ...inPeriod })
  const consumption = useSource(['costs', 'SERVICIO', ...dates], () => reports.vehicleCosts({ groupBy: 'SERVICIO', ...range }), { ...INVENTORY, ...inPeriod })
  const stock = useSource(['stock'], reports.stockRows, INVENTORY)
  const entries = useSource(['time-entries', ...dates], () => reports.timeEntries(range), { ...PAYROLL, ...inPeriod })
  const staff = useSource(['staff'], getStaffRegistration, PAYROLL)
  const uninvoiced = useSource(['uninvoiced'], reports.uninvoicedSalesCount, SALES)
  const reorder = useSource(['alerts', 'REORDEN'], () => reports.stockAlertCount('REORDEN'), INVENTORY)
  const pending = useSource(['alerts', 'PENDIENTE'], () => reports.stockAlertCount('PENDIENTE'), INVENTORY)
  const priceLists = useSource(['price-lists-expiring'], reports.expiringPriceLists, { permission: 'ventas.ver' })

  return (
    <div className="w-full flex flex-col gap-5 text-left">
      <PageHeader icon={faChartLine} title="Tablero general" subtitle="Cifras tomadas de cada módulo; cada una indica su origen" />
      <PeriodBar period={period} />

      <Section title="Ventas e ingresos del periodo">
        <Tiles>
          <Indicator title="Venta al público" of={sales} to="/salesIncomes" source="Ventas · /public-sales, estatus PAGADA, con IVA."
            render={(list) => { const f = salesFigures(list); return [money(f.total), `${f.count} ventas · ${f.cancelled} canceladas`] }} />
          <Indicator title="Ticket promedio" of={sales} source="Venta al público pagada ÷ número de ventas, con IVA."
            render={(list) => { const f = salesFigures(list); return f.ticket === null ? ['—', 'Sin ventas en el periodo.'] : [money(f.ticket), `${f.count} ventas`] }} />
          <Indicator title="Facturado" of={invoices} source="Facturación · /invoices, estatus Emitida, total. No se suma a la venta al público."
            render={(list) => { const f = invoiceFigures(list); return [money(f.total), `${f.count} facturas · ${f.drafts} borradores sin contar`] }} />
          <Indicator title="Diferencias de caja" of={shifts} source="Caja · /cash-shifts cerrados que abrieron en el periodo; contado menos esperado."
            alert={(list) => list.some((shift) => shift.difference)}
            render={(list) => [money(sum(list, (shift) => shift.difference)), `${list.length} cortes · ${list.filter((shift) => shift.difference).length} con diferencia`]} />
        </Tiles>
      </Section>

      <Section title="Inventario y compras">
        <Tiles>
          <Indicator title="Compras recibidas" of={purchases} to="/purchasesHistory" source="Compras · /purchases, estatus RECIBIDA, por fecha de compra, con IVA."
            render={(list) => [money(sum(list, (p) => p.total)), `${list.length} compras · sin IVA ${money(sum(list, (p) => p.subtotal))}`]} />
          <Indicator title="Costo de insumos consumidos" of={consumption} to="/controlCosts" source="Inventario · /costs/per-vehicle por servicio (ventas y órdenes)."
            render={(rows) => [money(sum(rows, (row) => row.totalCost)), rows.length ? `${rows.length} servicios con consumo` : 'Sin consumos registrados.']} />
          <Indicator title="Valor del inventario hoy" of={stock} to="/inventory" source="Inventario · /stock, existencia × costo promedio. No depende del periodo."
            render={(rows) => [money(stockValue(rows)), `${rows.length} saldos con existencia`]} />
        </Tiles>
      </Section>

      <Section title="Personal">
        <Tiles>
          <Indicator title="Horas trabajadas" of={entries} to="/employeeAttendence" source="Jornada · /time-entries cerrados del periodo, sin los sustituidos."
            render={(list) => [formatMinutes(list.reduce((total, entry) => total + (entry.workedMinutes ?? 0), 0)), `${new Set(list.map((entry) => entry.employeeId)).size} personas con registros`]} />
          <Indicator title="Personal con alta" of={staff} to="/employeeFiles" source="Catálogos · /employees/registration-summary, vigente hoy."
            render={(data) => [data.registered, `${data.unregistered} sin alta`]} />
        </Tiles>
      </Section>

      <Section title="Alertas de cumplimiento y operación">
        <Tiles>
          <Indicator title="Personal sin alta" of={staff} alert={(data) => data.unregistered > 0} source="Catálogos · /employees/registration-summary, vigente hoy."
            render={(data) => [data.unregistered, 'Relación laboral vigente de un tipo sin alta.']} />
          <Indicator title="Jornadas sin conformidad" of={entries} alert={(list) => unaccepted(list) > 0} source="Jornada · registros cerrados del periodo sin aceptación."
            render={(list) => [unaccepted(list), 'Pendientes de que el trabajador acepte.']} />
          <Indicator title="Jornadas abiertas +24 h" of={entries} alert={(list) => forgotten(list) > 0} source="Jornada · registros del periodo sin salida."
            render={(list) => [forgotten(list), 'Las debe cerrar el supervisor.']} />
          <Indicator title="Ventas por facturar" of={uninvoiced} alert={positive} source="Ventas · /public-sales pagadas que piden factura y no la tienen. Todas las fechas."
            render={(value) => [value, 'Ventas que pidieron factura.']} />
          <Indicator title="Alertas de reorden" of={reorder} to="/inventory" alert={positive} source="Inventario · /stock/alerts, tipo REORDEN."
            render={(value) => [value, 'Productos por almacén en o bajo el punto de reorden.']} />
          <Indicator title="Consumo pendiente de descontar" of={pending} alert={positive} source="Inventario · /stock/alerts, tipo PENDIENTE."
            render={(value) => [value, 'Usado sin existencia suficiente.']} />
          <Indicator title="Lotes caducados con existencia" of={stock} alert={(rows) => expired(rows) > 0} source="Inventario · /stock, saldos caducados."
            render={(rows) => [expired(rows), 'Saldos por almacén y lote.']} />
          <Indicator title="Listas de precios por vencer" of={priceLists} alert={(list) => list.length > 0} source="Catálogos · /price-lists/expiring."
            render={(list) => [list.length, list.map((item) => item.name).join(', ') || 'Ninguna.']} />
        </Tiles>
      </Section>

      <Section title="Sin fuente todavía (no se muestran cifras)">
        <ul className={`${card} grid grid-cols-1 lg:grid-cols-2 gap-3`}>
          {WITHOUT_SOURCE.map(([title, reason]) => (
            <li key={title} className="flex gap-2.5 text-xs">
              <FontAwesomeIcon className="mt-0.5 text-gray-400" icon={faCircleInfo} />
              <span><span className="block font-bold text-gray-800">{title}</span><span className="font-semibold text-gray-500">{reason}</span></span>
            </li>
          ))}
        </ul>
      </Section>
    </div>
  )
}
