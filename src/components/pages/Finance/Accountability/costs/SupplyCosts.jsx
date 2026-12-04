import { useState } from 'react'
import * as reports from '../../../../../api/reports'
import { sum, sumQuantity } from '../../../Dashboard/shared/calc'
import emptyText from '../../../Dashboard/shared/emptyText'
import { Problems, Section, Source } from '../../../Dashboard/shared/ui'
import useSource from '../../../Dashboard/shared/useSource'
import { card, input, label } from '../../../HumanResources/Employee/attendance/ui'
import { money, quantity } from '../../../Inventory/shared/format'
import { Table } from '../../../Inventory/shared/ui'

const GROUPS = { SERVICIO: 'Servicio', TAMANO: 'Tamaño de vehículo' }

export default function SupplyCosts({ period }) {
  const [group, setGroup] = useState('SERVICIO')
  const costs = useSource(['costs', group, period.from, period.to], () => reports.vehicleCosts({ groupBy: group, from: period.from, to: period.to }), { permission: 'inventario.ver', enabled: period.valid })
  const rows = costs.data ?? []

  return (
    <Section title="Costo real de insumos por auto">
      <div className={`${card} sm:max-w-xs`}>
        <label className={label}>Agrupar por
          <select className={input} value={group} onChange={(e) => setGroup(e.target.value)}>
            {Object.entries(GROUPS).map(([value, text]) => <option key={value} value={value}>{text}</option>)}
          </select>
        </label>
      </div>
      <Problems of={[costs]} />
      <Table columns={[[GROUPS[group]], ['Servicios', 'text-right'], ['Insumos', 'text-right'], ['Reutilizables', 'text-right'], ['Total', 'text-right'], ['Promedio', 'text-right']]} empty={emptyText([costs], rows, 'No hay consumos en el periodo.')}>
        {rows.map((row) => (
          <tr key={row.id}>
            <td className="p-3 font-bold text-gray-900">{row.name ?? `#${row.id}`}</td>
            <td className="p-3 text-right">{quantity(row.services)}</td>
            <td className="p-3 text-right whitespace-nowrap">{money(row.suppliesCost)}</td>
            <td className="p-3 text-right whitespace-nowrap">{money(row.reusablesCost)}</td>
            <td className="p-3 text-right whitespace-nowrap font-bold">{money(row.totalCost)}</td>
            <td className="p-3 text-right whitespace-nowrap">{money(row.averageCost)}</td>
          </tr>
        ))}
        {rows.length > 0 && (
          <tr className="bg-emerald-50 font-black text-gray-900">
            <td className="p-3">Total</td>
            <td className="p-3 text-right">{quantity(sumQuantity(rows, (r) => r.services))}</td>
            <td className="p-3 text-right whitespace-nowrap">{money(sum(rows, (r) => r.suppliesCost))}</td>
            <td className="p-3 text-right whitespace-nowrap">{money(sum(rows, (r) => r.reusablesCost))}</td>
            <td className="p-3 text-right whitespace-nowrap">{money(sum(rows, (r) => r.totalCost))}</td>
            <td />
          </tr>
        )}
      </Table>
      <Source>Inventario · /costs/per-vehicle: recetas, opcionales, extras, retrabajos y pendientes de ventas y órdenes; no lo revertido.</Source>
    </Section>
  )
}
