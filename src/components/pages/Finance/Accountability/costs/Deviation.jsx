import { useState } from 'react'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { faChevronLeft, faChevronRight } from '@fortawesome/free-solid-svg-icons'
import * as reports from '../../../../../api/reports'
import useUser from '../../../../../hooks/useUser'
import emptyText from '../../../Dashboard/shared/emptyText'
import { Problems, Section, Source } from '../../../Dashboard/shared/ui'
import useSource from '../../../Dashboard/shared/useSource'
import { card, input, label, link } from '../../../HumanResources/Employee/attendance/ui'
import { businessDay, day, quantity } from '../../../Inventory/shared/format'
import { Options, Table } from '../../../Inventory/shared/ui'
import useCatalog, { useProducts } from '../../../Inventory/shared/useCatalog'

export default function Deviation() {
  const permissions = useUser().data?.permissions ?? []
  const [warehouseId, setWarehouseId] = useState('')
  const [page, setPage] = useState(1)
  const warehouses = useCatalog('warehouses', { enabled: permissions.includes('inventario.ver') })
  const products = useProducts()
  const report = useSource(['deviation', warehouseId, page], () => reports.consumptionDeviation({ warehouseId, page, pageSize: 20 }), { permission: 'inventario.ver', enabled: warehouseId !== '' })
  const rows = report.data?.products.items ?? []
  const amount = (row, value) => quantity(value, products.consumptionUnit(row.productId))

  return (
    <Section title="Desviación de consumo contra receta">
      <div className={`${card} sm:max-w-xs`}>
        <label className={label}>Almacén
          <select className={input} value={warehouseId} onChange={(e) => { setWarehouseId(e.target.value); setPage(1) }}>
            <Options items={warehouses.items} labelOf={warehouses.name} empty="Elige un almacén" />
          </select>
        </label>
      </div>
      <Problems of={[{ problem: warehouses.error?.message }, report]} />
      {warehouseId !== '' && (
        <>
          {report.data && <p className="text-xs font-bold text-gray-700 px-1">Entre los conteos del {day(businessDay(report.data.from))} y del {day(businessDay(report.data.to))}.</p>}
          <Table columns={[['Producto'], ['Consumo real', 'text-right'], ['Según receta', 'text-right'], ['Desviación', 'text-right'], ['Tolerancia', 'text-right']]} empty={emptyText([report], rows, 'Sin productos en el periodo entre conteos.')}>
            {rows.map((row) => (
              <tr key={row.productId}>
                <td className="p-3 font-bold text-gray-900">{row.productName ?? `#${row.productId}`}</td>
                <td className="p-3 text-right whitespace-nowrap">{amount(row, row.real)}</td>
                <td className="p-3 text-right whitespace-nowrap">{amount(row, row.theoretical)}</td>
                <td className={`p-3 text-right whitespace-nowrap font-bold ${row.needsReview ? 'text-rose-600' : ''}`}>{row.deviationPct === null ? 'Sin receta' : `${row.deviationPct} %`}</td>
                <td className="p-3 text-right whitespace-nowrap">{row.tolerancePct} %</td>
              </tr>
            ))}
          </Table>
          {report.data?.products.totalPages > 1 && (
            <div className="flex justify-end gap-3 text-xs font-semibold text-gray-500">
              <button type="button" disabled={page === 1} onClick={() => setPage(page - 1)} className={link}><FontAwesomeIcon className="mr-1.5" icon={faChevronLeft} />Anterior</button>
              <button type="button" disabled={!report.data.products.hasNextPage} onClick={() => setPage(page + 1)} className={link}>Siguiente<FontAwesomeIcon className="ml-1.5" icon={faChevronRight} /></button>
            </div>
          )}
        </>
      )}
      <Source>Inventario · /consumption/deviation: usa los dos últimos conteos físicos aplicados del almacén, no el periodo de arriba.</Source>
    </Section>
  )
}
