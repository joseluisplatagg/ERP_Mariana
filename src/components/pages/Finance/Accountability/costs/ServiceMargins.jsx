import { useState } from 'react'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { faCalculator, faEraser } from '@fortawesome/free-solid-svg-icons'
import { fetchAll } from '../../../../../api/catalogs'
import * as reports from '../../../../../api/reports'
import { operatingProfit, ratio, salesFigures, serviceMargins, sum, sumQuantity } from '../../../Dashboard/shared/calc'
import emptyText from '../../../Dashboard/shared/emptyText'
import { Problems, Section, Source } from '../../../Dashboard/shared/ui'
import useSource from '../../../Dashboard/shared/useSource'
import { card, input, label, primary, secondary } from '../../../HumanResources/Employee/attendance/ui'
import { cost, money, quantity } from '../../../Inventory/shared/format'
import { Table } from '../../../Inventory/shared/ui'

const SALES = { permission: 'ventas.ver', module: 'Ventas' }
const NO_ASSUMPTIONS = { monthly: '', hours: '', occupancy: '', indirect: '' }
const COLUMNS = [
  ['Servicio'], ['Vendidos', 'text-right'], ['Ingreso sin IVA', 'text-right'], ['Insumos', 'text-right'], ['Margen sobre insumos', 'text-right'],
  ['Minutos estándar', 'text-right'], ['Mano de obra*', 'text-right'], ['Indirectos*', 'text-right'], ['Utilidad estimada*', 'text-right'],
]

const numberOf = (text) => (text === '' || Number(text) < 0 ? null : Number(text))
const amount = (value) => (value === null ? '—' : money(value))
const percent = (part, whole) => {
  const value = part === null ? null : ratio(part, whole)
  return value === null ? '' : `${value.toFixed(1)} %`
}

/** Desglose §5: costo mensual ÷ (horas del mes × ocupación × 60). */
function minuteCost({ monthly, hours, occupancy }) {
  const [pay, worked, used] = [monthly, hours, occupancy].map(numberOf)
  if (pay === null || !worked || !used) return null
  return pay / (worked * (used / 100) * 60)
}

export default function ServiceMargins({ period }) {
  const [assumed, setAssumed] = useState(NO_ASSUMPTIONS)
  const [asked, setAsked] = useState(null)
  const field = (name) => ({
    type: 'number', min: 0, step: 'any', inputMode: 'decimal', className: input, value: assumed[name],
    onChange: (e) => setAssumed((current) => ({ ...current, [name]: e.target.value })),
  })

  const range = { from: period.from, to: period.to }
  const dates = [period.from, period.to]
  const key = dates.join('/')
  const wanted = asked === key && period.valid

  const sales = useSource(['sales', ...dates], () => reports.publicSales(range), { ...SALES, enabled: period.valid })
  const paid = salesFigures(sales.data ?? []).paid.map((sale) => sale.id)
  const details = useSource(['sale-details', paid.join(',')], () => reports.saleDetails(paid), { ...SALES, enabled: wanted && sales.data !== undefined })
  const costs = useSource(['costs', 'SERVICIO', 'VENTA', ...dates], () => reports.vehicleCosts({ groupBy: 'SERVICIO', originType: 'VENTA', ...range }), { permission: 'inventario.ver', enabled: wanted })
  const times = useSource(['service-times'], () => fetchAll('service-times'), { permission: 'servicios.ver', enabled: wanted })

  const sources = [sales, details, costs]
  const ready = sources.every((source) => source.data !== undefined)
  const rows = ready ? serviceMargins(details.data, costs.data, times.data ?? []) : []
  const perMinute = minuteCost(assumed)
  const indirect = numberOf(assumed.indirect)
  const computed = rows.map((row) => ({ ...row, ...operatingProfit(row, perMinute, indirect) }))
  // Un total solo existe si se pudo calcular en todos los renglones.
  const total = (name, add = sum) => (computed.every((row) => row[name] !== null) ? add(computed, (row) => row[name]) : null)

  if (!wanted) {
    return (
      <Section title="Margen y costeo por servicio (venta al público)">
        <Problems of={[sales]} />
        <button type="button" disabled={sales.data === undefined || !period.valid} onClick={() => setAsked(key)} className={`${primary} self-start`}>
          <FontAwesomeIcon className="mr-1.5" icon={faCalculator} />{sales.data === undefined ? 'Calcular costeo' : `Calcular con ${paid.length} ventas`}
        </button>
      </Section>
    )
  }

  const totalMinutes = total('minutes', sumQuantity)

  return (
    <Section title="Margen y costeo por servicio (venta al público)">
      <Problems of={[...sources, times]} />
      <div className={`${card} flex flex-col gap-3`}>
        <p className="text-xs font-semibold text-gray-600">
          <strong>Supuestos capturados por ti.</strong> No salen de ningún módulo y no se guardan: la API no calcula nómina ni gastos.
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-end">
          <label className={label}>Costo mensual de un operario<input {...field('monthly')} /></label>
          <label className={label}>Horas al mes<input {...field('hours')} /></label>
          <label className={label}>Ocupación productiva %<input {...field('occupancy')} max={100} /></label>
          <label className={label}>Indirectos por servicio<input {...field('indirect')} /></label>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs font-bold text-gray-800">Costo por minuto productivo: {perMinute === null ? 'captura los tres primeros datos' : cost(perMinute)}</p>
          <button type="button" onClick={() => setAssumed(NO_ASSUMPTIONS)} className={secondary}>
            <FontAwesomeIcon className="mr-1.5" icon={faEraser} />Limpiar supuestos
          </button>
        </div>
      </div>

      <Table columns={COLUMNS} empty={emptyText(sources, rows, 'No hay ventas ni consumos de venta en el periodo.')}>
        {computed.map((row) => (
          <tr key={row.serviceId}>
            <td className="p-3 font-bold text-gray-900">{row.name ?? `#${row.serviceId}`}</td>
            <td className="p-3 text-right">
              {quantity(row.quantity)}
              {row.costed !== row.quantity && <span className="block text-[10px] font-bold text-amber-700 whitespace-nowrap">{quantity(row.costed)} con consumo</span>}
            </td>
            <td className="p-3 text-right whitespace-nowrap">{money(row.revenue)}</td>
            <td className="p-3 text-right whitespace-nowrap">{money(row.supplies)}</td>
            <td className="p-3 text-right whitespace-nowrap font-bold">{money(row.margin)}<span className="block text-gray-400">{percent(row.margin, row.revenue)}</span></td>
            <td className="p-3 text-right whitespace-nowrap">{row.minutes === null ? 'Sin tiempo' : quantity(row.minutes)}</td>
            <td className="p-3 text-right whitespace-nowrap">{amount(row.labor)}</td>
            <td className="p-3 text-right whitespace-nowrap">{amount(row.indirect)}</td>
            <td className={`p-3 text-right whitespace-nowrap font-bold ${row.profit < 0 ? 'text-rose-600' : ''}`}>{amount(row.profit)}<span className="block text-gray-400">{percent(row.profit, row.revenue)}</span></td>
          </tr>
        ))}
        {computed.length > 0 && (
          <tr className="bg-emerald-50 font-black text-gray-900">
            <td className="p-3">Total</td>
            <td className="p-3 text-right">{quantity(total('quantity', sumQuantity))}</td>
            <td className="p-3 text-right whitespace-nowrap">{amount(total('revenue'))}</td>
            <td className="p-3 text-right whitespace-nowrap">{amount(total('supplies'))}</td>
            <td className="p-3 text-right whitespace-nowrap">{amount(total('margin'))}</td>
            <td className="p-3 text-right whitespace-nowrap">{totalMinutes === null ? '—' : quantity(totalMinutes)}</td>
            <td className="p-3 text-right whitespace-nowrap">{amount(total('labor'))}</td>
            <td className="p-3 text-right whitespace-nowrap">{amount(total('indirect'))}</td>
            <td className="p-3 text-right whitespace-nowrap">{amount(total('profit'))}</td>
          </tr>
        )}
      </Table>
      <Source>
        ingreso y cantidad: partidas de ventas pagadas (/public-sales); insumos: consumo real de ventas del periodo (/costs/per-vehicle, VENTA);
        minutos: catálogo de tiempos estándar vigente en la fecha de venta (no es tiempo medido). *Columnas con tus supuestos.
        No incluye destajo ni traslado: no hay órdenes de servicio.
      </Source>
    </Section>
  )
}
