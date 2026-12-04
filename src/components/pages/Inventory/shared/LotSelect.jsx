import { useQuery } from '@tanstack/react-query'
import { stockApi } from '../../../../api/inventory'
import { input, label } from '../../HumanResources/Employee/attendance/ui'
import { quantity } from './format'

/** Lotes con existencia del producto en el almacén, para elegir de cuál sale. */
export default function LotSelect({ warehouseId, productId, unit, value, onChange }) {
  const balances = useQuery({
    queryKey: ['inventory', 'stock-lots', warehouseId, productId],
    queryFn: () => stockApi.search({ warehouseId, productId, pageSize: 100 }),
    enabled: Boolean(warehouseId && productId),
  })
  const items = balances.data?.items ?? []
  const total = items.reduce((sum, row) => sum + row.quantity, 0)

  return (
    <label className={label}>Lote
      <select className={input} value={value} onChange={(e) => onChange(e.target.value)}>
        <option value="">Automático (caduca primero)</option>
        {items.filter((row) => row.lotId).map((row) => (
          <option key={row.lotId} value={row.lotId}>
            {row.lotNumber} · {quantity(row.quantity, unit)}{row.isExpired ? ' · caducado' : ''}{row.isBlocked ? ' · bloqueado' : ''}
          </option>
        ))}
      </select>
      {balances.data && <span className="normal-case tracking-normal font-semibold text-gray-400">En el almacén: {quantity(total, unit)}</span>}
    </label>
  )
}
