import { useState } from 'react'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { faCalculator, faReceipt } from '@fortawesome/free-solid-svg-icons'
import * as reports from '../../../api/reports'
import useUser from '../../../hooks/useUser'
import { primary } from '../HumanResources/Employee/attendance/ui'
import { businessDay, day, money, quantity } from '../Inventory/shared/format'
import { PageHeader, Table } from '../Inventory/shared/ui'
import useCatalog from '../Inventory/shared/useCatalog'
import { groupBy, invoiceFigures, ratio, salesFigures, sum, sumQuantity } from './shared/calc'
import emptyText from './shared/emptyText'
import usePeriod from './shared/period'
import { Indicator, PeriodBar, Problems, Section, Source, Tiles } from './shared/ui'
import useSource from './shared/useSource'

const SALES = { permission: 'ventas.ver', module: 'Ventas' }
const BILLING = { permission: 'facturacion.ver' }
// c_FormaPago del SAT.
const PAYMENT_FORMS = { '01': 'Efectivo', '03': 'Transferencia', '04': 'Tarjeta de crédito', 28: 'Tarjeta de débito' }
// Desglose §3: ninguna agencia debería pasar de 30–40 % de la venta.
const CONCENTRATION_LIMIT = 30

function Breakdown({ ids }) {
  const [asked, setAsked] = useState(null)
  const key = ids.join(',')
  const wanted = asked === key
  const details = useSource(['sale-details', key], () => reports.saleDetails(ids), { ...SALES, enabled: wanted })

  if (!wanted) {
    return (
      <button type="button" disabled={ids.length === 0} onClick={() => setAsked(key)} className={`${primary} self-start`}>
        <FontAwesomeIcon className="mr-1.5" icon={faCalculator} />Desglosar {ids.length} ventas
      </button>
    )
  }

  const list = details.data ?? []
  const services = groupBy(list.flatMap((sale) => sale.lines), (line) => line.serviceId)
    .map((group) => ({ id: group.key, name: group.items[0].description, units: sumQuantity(group.items, (l) => l.quantity), subtotal: sum(group.items, (l) => l.subtotal), vat: sum(group.items, (l) => l.vat), total: sum(group.items, (l) => l.total) }))
    .sort((a, b) => b.total - a.total)
  const forms = groupBy(list.flatMap((sale) => sale.payments), (payment) => payment.paymentForm)
    .map((group) => ({ code: group.key, total: sum(group.items, (p) => p.amount) }))
    .sort((a, b) => b.total - a.total)

  return (
    <>
      <Problems of={[details]} />
      <Table columns={[['Servicio'], ['Cantidad', 'text-right'], ['Sin IVA', 'text-right'], ['IVA', 'text-right'], ['Total', 'text-right']]} empty={emptyText([details], services, 'Sin partidas.')}>
        {services.map((row) => (
          <tr key={row.id}>
            <td className="p-3 font-bold text-gray-900">{row.name}</td>
            <td className="p-3 text-right">{quantity(row.units)}</td>
            <td className="p-3 text-right whitespace-nowrap">{money(row.subtotal)}</td>
            <td className="p-3 text-right whitespace-nowrap">{money(row.vat)}</td>
            <td className="p-3 text-right whitespace-nowrap font-bold">{money(row.total)}</td>
          </tr>
        ))}
        {services.length > 0 && (
          <tr className="bg-emerald-50 font-black text-gray-900">
            <td className="p-3" colSpan={2}>Total</td>
            <td className="p-3 text-right whitespace-nowrap">{money(sum(services, (r) => r.subtotal))}</td>
            <td className="p-3 text-right whitespace-nowrap">{money(sum(services, (r) => r.vat))}</td>
            <td className="p-3 text-right whitespace-nowrap">{money(sum(services, (r) => r.total))}</td>
          </tr>
        )}
      </Table>
      <Table columns={[['Forma de pago'], ['Importe', 'text-right']]} empty={emptyText([details], forms, 'Sin pagos.')}>
        {forms.map((row) => (
          <tr key={row.code}>
            <td className="p-3 font-bold text-gray-900">{PAYMENT_FORMS[row.code] ?? 'Forma de pago'} ({row.code})</td>
            <td className="p-3 text-right whitespace-nowrap">{money(row.total)}</td>
          </tr>
        ))}
      </Table>
      <Source>Ventas · detalle (/public-sales/id) de cada venta pagada del periodo: partidas y pagos.</Source>
    </>
  )
}

export default function SalesIncomes() {
  const period = usePeriod()
  const range = { from: period.from, to: period.to }
  const dates = [period.from, period.to]
  const permissions = useUser().data?.permissions ?? []

  const sales = useSource(['sales', ...dates], () => reports.publicSales(range), { ...SALES, enabled: period.valid })
  const invoices = useSource(['invoices', ...dates], () => reports.invoices(range), { ...BILLING, enabled: period.valid })
  const notes = useSource(['credit-notes'], reports.creditNotes, BILLING)
  const clients = useCatalog('clients', { enabled: permissions.includes('ventas.ver') })

  const figures = salesFigures(sales.data ?? [])
  const days = groupBy(figures.paid, (sale) => sale.date)
    .map((group) => ({ date: group.key, count: group.items.length, total: sum(group.items, (sale) => sale.total) }))
    .sort((a, b) => b.date.localeCompare(a.date))
  const billed = invoiceFigures(invoices.data ?? [])
  const byClient = groupBy(billed.issued, (invoice) => invoice.clientId)
    .map((group) => ({ id: group.key, count: group.items.length, subtotal: sum(group.items, (i) => i.subtotal), total: sum(group.items, (i) => i.total) }))
    .sort((a, b) => b.subtotal - a.subtotal)
  const periodNotes = (list) => list.filter((note) => note.status === 'Emitida' && businessDay(note.issuedOn) >= period.from && businessDay(note.issuedOn) <= period.to)

  return (
    <div className="w-full flex flex-col gap-5 text-left">
      <PageHeader icon={faReceipt} title="Ventas e ingresos" subtitle="Venta al público y facturación, por separado" />
      <PeriodBar period={period} />

      <Section title="Venta al público">
        <Tiles>
          <Indicator title="Cobrado" of={sales} source="Ventas · /public-sales, estatus PAGADA, con IVA."
            render={() => [money(figures.total), `${figures.count} ventas`]} />
          <Indicator title="Ticket promedio" of={sales} source="Cobrado ÷ número de ventas pagadas."
            render={() => [figures.ticket === null ? '—' : money(figures.ticket), 'Con IVA']} />
          <Indicator title="Canceladas" of={sales} source="Ventas · /public-sales, estatus CANCELADA. No suman al cobrado."
            render={() => [figures.cancelled, money(figures.cancelledTotal)]} />
        </Tiles>
        <Table columns={[['Día'], ['Ventas', 'text-right'], ['Cobrado', 'text-right']]} empty={emptyText([sales], days, 'No hay ventas pagadas en el periodo.')}>
          {days.map((row) => (
            <tr key={row.date}>
              <td className="p-3 font-bold text-gray-900">{day(row.date)}</td>
              <td className="p-3 text-right">{row.count}</td>
              <td className="p-3 text-right whitespace-nowrap">{money(row.total)}</td>
            </tr>
          ))}
        </Table>
        {sales.data && <Breakdown ids={figures.paid.map((sale) => sale.id)} />}
      </Section>

      <Section title="Facturación">
        <Tiles>
          <Indicator title="Facturado" of={invoices} source="Facturación · /invoices, estatus Emitida, total."
            render={() => [money(billed.total), `${billed.count} facturas · sin impuestos ${money(billed.subtotal)}`]} />
          <Indicator title="Facturas sin contar" of={invoices} source="Facturación · /invoices en borrador o canceladas."
            render={() => [billed.drafts + billed.cancelled, `${billed.drafts} borradores · ${billed.cancelled} canceladas`]} />
          <Indicator title="Notas de crédito" of={notes} source="Facturación · /credit-notes emitidas en el periodo. No se restan de lo facturado."
            render={(list) => [money(sum(periodNotes(list), (note) => note.total)), `${periodNotes(list).length} notas`]} />
        </Tiles>
        <Problems of={[{ problem: clients.error?.message }]} />
        <Table columns={[['Cliente'], ['Facturas', 'text-right'], ['Sin impuestos', 'text-right'], ['Total', 'text-right'], ['% de lo facturado', 'text-right']]} empty={emptyText([invoices], byClient, 'No hay facturas emitidas en el periodo.')}>
          {byClient.map((row) => {
            const share = ratio(row.subtotal, billed.subtotal)
            return (
              <tr key={row.id}>
                <td className="p-3 font-bold text-gray-900">{clients.name(row.id)}</td>
                <td className="p-3 text-right">{row.count}</td>
                <td className="p-3 text-right whitespace-nowrap">{money(row.subtotal)}</td>
                <td className="p-3 text-right whitespace-nowrap">{money(row.total)}</td>
                <td className={`p-3 text-right whitespace-nowrap ${share > CONCENTRATION_LIMIT ? 'text-amber-700 font-black' : ''}`}>
                  {share === null ? '—' : `${share.toFixed(1)} %`}
                </td>
              </tr>
            )
          })}
        </Table>
        <Source>Facturación · /invoices emitidas; nombres del catálogo de clientes. En ámbar: más de {CONCENTRATION_LIMIT} % del periodo (desglose §3: ninguna agencia debería pasar de 30–40 %).</Source>
      </Section>
    </div>
  )
}
