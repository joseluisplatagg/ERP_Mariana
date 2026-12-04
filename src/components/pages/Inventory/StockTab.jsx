import { stockApi } from '../../../api/inventory'
import { input, label } from '../HumanResources/Employee/attendance/ui'
import { cost, day, money, quantity } from './shared/format'
import { Options, PagedTable } from './shared/ui'
import useCatalog, { useProducts } from './shared/useCatalog'
import usePagedList from './shared/usePagedList'

const EMPTY = { warehouseId: '', productId: '', includeEmpty: '' }
const COLUMNS = [['Producto'], ['Almacén'], ['Lote / caducidad'], ['Existencia', 'text-right'], ['Costo promedio', 'text-right'], ['Valor', 'text-right']]

export default function StockTab() {
  const stock = usePagedList('stock', stockApi.search, EMPTY)
  const warehouses = useCatalog('warehouses')
  const products = useProducts()

  return (
    <PagedTable
      paged={stock}
      columns={COLUMNS}
      noun="saldos"
      emptyText="No hay existencias con esos filtros."
      errors={[warehouses.error, products.error]}
      filters={
        <>
          <label className={label}>Almacén
            <select className={input} {...stock.filter('warehouseId')}><Options items={warehouses.items} labelOf={warehouses.name} empty="Todos" /></select>
          </label>
          <label className={label}>Producto
            <select className={input} {...stock.filter('productId')}><Options items={products.items} labelOf={products.name} empty="Todos" /></select>
          </label>
          <label className="flex items-center gap-2 text-xs font-bold text-gray-600 py-2.5">
            <input type="checkbox" {...stock.check('includeEmpty')} />Incluir saldos en cero
          </label>
        </>
      }
    >
      {(row) => (
        <tr key={`${row.productId}-${row.warehouseId}-${row.lotId}`} className="hover:bg-emerald-50/40">
          <td className="p-3">
            <span className="block font-bold text-gray-900">{row.productName ?? `#${row.productId}`}</span>
            <span className="block text-gray-400">{row.productCode}</span>
          </td>
          <td className="p-3">{row.warehouseName ?? `#${row.warehouseId}`}</td>
          <td className="p-3">
            <span className="block">{row.lotNumber ?? 'Sin lote'}</span>
            {row.expiryDate && <span className="block text-gray-400 whitespace-nowrap">Caduca {day(row.expiryDate)}</span>}
            {row.isExpired && <span className="mr-1 text-[10px] font-bold text-rose-600">CADUCADO</span>}
            {row.isBlocked && <span className="text-[10px] font-bold text-amber-700">BLOQUEADO</span>}
          </td>
          <td className="p-3 text-right font-bold text-gray-900 whitespace-nowrap">{quantity(row.quantity, products.consumptionUnit(row.productId))}</td>
          <td className="p-3 text-right whitespace-nowrap">{cost(row.averageCost)}</td>
          <td className="p-3 text-right whitespace-nowrap">{money(row.quantity * row.averageCost)}</td>
        </tr>
      )}
    </PagedTable>
  )
}
