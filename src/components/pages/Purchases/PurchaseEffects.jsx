import { useQueries, useQuery } from '@tanstack/react-query'
import { movementsApi, stockApi } from '../../../api/inventory'
import { card } from '../HumanResources/Employee/attendance/ui'
import MovementLines from '../Inventory/MovementLines'
import { businessDay, cost, MOVEMENT_STATUS, MOVEMENT_TYPES, quantity } from '../Inventory/shared/format'
import { Badge, Errors, Table } from '../Inventory/shared/ui'
import { dateTime } from '../Settings/format'

// La API no filtra el kárdex por compra: se busca desde el día de la recepción hasta encontrar la entrada.
// Viene del más reciente al más antiguo, así que la cancelación (posterior) aparece antes que la entrada.
async function fetchPurchaseMovements(purchase) {
  const found = []
  let page = 1
  let data
  do {
    data = await movementsApi.search({
      warehouseId: purchase.warehouseId, originType: 'COMPRA', from: businessDay(purchase.receivedAt), page, pageSize: 100,
    })
    found.push(...data.items.filter((movement) => movement.originId === purchase.id))
    page += 1
  } while (data.hasNextPage && !found.some((movement) => !movement.reversesId))
  return found
}

/** Lo que la compra dejó en el inventario: sus movimientos y la existencia actual de sus productos. */
export default function PurchaseEffects({ purchase, products }) {
  const movements = useQuery({
    queryKey: ['inventory', 'purchase-movements', purchase.id],
    queryFn: () => fetchPurchaseMovements(purchase),
  })
  const productIds = [...new Set(purchase.lines.map((line) => line.productId))]
  const balances = useQueries({
    queries: productIds.map((productId) => ({
      queryKey: ['inventory', 'stock-of', purchase.warehouseId, productId],
      queryFn: () => stockApi.search({ warehouseId: purchase.warehouseId, productId, includeEmpty: true, pageSize: 100 }),
    })),
  })
  const rows = balances.flatMap((query) => query.data?.items ?? [])

  return (
    <>
      <Errors of={[movements.error, ...balances.map((query) => query.error)]} />

      <section className={`${card} flex flex-col gap-3 text-xs font-semibold text-gray-700`}>
        <h3 className="text-sm font-black text-gray-900">Movimiento resultante</h3>
        {movements.isPending && <p className="text-gray-400 italic">Cargando…</p>}
        {movements.data?.length === 0 && <p className="text-gray-400 italic">No se encontró el movimiento.</p>}
        {movements.data?.map((movement) => (
          <div key={movement.id} className="border-t border-gray-100 pt-3 flex flex-col gap-2">
            <p className="flex flex-wrap items-center gap-2">
              <span className="font-bold text-gray-900">{movement.folio}</span>
              <Badge map={MOVEMENT_TYPES} value={movement.type} />
              <Badge map={MOVEMENT_STATUS} value={movement.status} />
              <span className="text-gray-400">{movement.reversesId ? 'Reversa por cancelación · ' : ''}{dateTime(movement.occurredAt)}</span>
            </p>
            <MovementLines lines={movement.lines} products={products} />
          </div>
        ))}
      </section>

      <h3 className="text-sm font-black text-gray-900">Existencia actual en {purchase.warehouseName}</h3>
      <Table
        columns={[['Producto'], ['Lote'], ['Existencia', 'text-right'], ['Costo promedio', 'text-right']]}
        empty={rows.length === 0 ? (balances.some((query) => query.isPending) ? 'Cargando…' : 'Sin saldos.') : null}
      >
        {rows.map((row) => (
          <tr key={`${row.productId}-${row.lotId}`}>
            <td className="p-3 font-bold text-gray-900">{row.productName ?? `#${row.productId}`}</td>
            <td className="p-3">{row.lotNumber ?? 'Sin lote'}</td>
            <td className="p-3 text-right whitespace-nowrap">{quantity(row.quantity, products.consumptionUnit(row.productId))}</td>
            <td className="p-3 text-right whitespace-nowrap">{cost(row.averageCost)}</td>
          </tr>
        ))}
      </Table>
    </>
  )
}
