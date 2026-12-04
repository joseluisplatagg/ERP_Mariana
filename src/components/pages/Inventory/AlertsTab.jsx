import { stockApi } from '../../../api/inventory'
import { input, label } from '../HumanResources/Employee/attendance/ui'
import { quantity } from './shared/format'
import { Badge, Options, PagedTable } from './shared/ui'
import useCatalog, { useProducts } from './shared/useCatalog'
import usePagedList from './shared/usePagedList'

const EMPTY = { warehouseId: '', productId: '', type: '' }
const TYPES = {
  PENDIENTE: ['Consumo pendiente', 'bg-rose-50 text-rose-700'],
  REORDEN: ['Punto de reorden', 'bg-amber-50 text-amber-700'],
}
const ACTIONS = { COMPRA: 'Comprar', TRASPASO: 'Traspasar' }
const COLUMNS = [['Alerta'], ['Producto'], ['Almacén'], ['Disponible', 'text-right'], ['Pendiente', 'text-right'], ['En camino', 'text-right'], ['Reorden', 'text-right'], ['Surtir']]

export default function AlertsTab() {
  const alerts = usePagedList('alerts', stockApi.alerts, EMPTY)
  const warehouses = useCatalog('warehouses')
  const products = useProducts()

  return (
    <PagedTable
      paged={alerts}
      columns={COLUMNS}
      noun="alertas"
      emptyText="No hay alertas con esos filtros."
      errors={[warehouses.error, products.error]}
      filters={
        <>
          <label className={label}>Almacén
            <select className={input} {...alerts.filter('warehouseId')}><Options items={warehouses.items} labelOf={warehouses.name} empty="Todos" /></select>
          </label>
          <label className={label}>Producto
            <select className={input} {...alerts.filter('productId')}><Options items={products.items} labelOf={products.name} empty="Todos" /></select>
          </label>
          <label className={label}>Tipo
            <select className={input} {...alerts.filter('type')}>
              <option value="">Todas</option>
              {Object.entries(TYPES).map(([value, [text]]) => <option key={value} value={value}>{text}</option>)}
            </select>
          </label>
        </>
      }
    >
      {(alert) => {
        const unit = products.consumptionUnit(alert.productId)
        return (
          <tr key={`${alert.type}-${alert.warehouseId}-${alert.productId}`} className="hover:bg-emerald-50/40">
            <td className="p-3"><Badge map={TYPES} value={alert.type} />{alert.belowMinimum && <span className="block text-[10px] font-bold text-rose-600">BAJO MÍNIMO</span>}</td>
            <td className="p-3 font-bold text-gray-900">{alert.productName ?? `#${alert.productId}`}</td>
            <td className="p-3">{alert.warehouseName ?? `#${alert.warehouseId}`}</td>
            <td className="p-3 text-right whitespace-nowrap">{quantity(alert.available, unit)}</td>
            <td className="p-3 text-right whitespace-nowrap">{quantity(alert.pending, unit)}</td>
            <td className="p-3 text-right whitespace-nowrap">{quantity(alert.incoming, unit)}</td>
            <td className="p-3 text-right whitespace-nowrap">{alert.reorderPoint === null ? '—' : quantity(alert.reorderPoint, unit)}</td>
            <td className="p-3">{ACTIONS[alert.suggestedAction] ?? alert.suggestedAction}</td>
          </tr>
        )
      }}
    </PagedTable>
  )
}
