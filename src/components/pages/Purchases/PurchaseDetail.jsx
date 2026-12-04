import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { faBan, faCheck, faPenToSquare } from '@fortawesome/free-solid-svg-icons'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { purchasesApi } from '../../../api/inventory'
import useUser from '../../../hooks/useUser'
import { card, primary, secondary } from '../HumanResources/Employee/attendance/ui'
import ReasonForm from '../Inventory/ReasonForm'
import { cost, day, money, PURCHASE_STATUS, quantity } from '../Inventory/shared/format'
import { Badge, Errors, Table } from '../Inventory/shared/ui'
import { useProducts } from '../Inventory/shared/useCatalog'
import { dateTime } from '../Settings/format'
import PurchaseEffects from './PurchaseEffects'
import PurchaseForm from './PurchaseForm'
import ReceiveForm from './ReceiveForm'

const COLUMNS = [['Producto'], ['Cantidad', 'text-right'], ['Precio', 'text-right'], ['Entra', 'text-right'], ['Costo por unidad', 'text-right'], ['Lote']]

/** Una compra con sus partidas y las acciones que su estatus permite. */
export default function PurchaseDetail({ id }) {
  const queryClient = useQueryClient()
  const products = useProducts()
  const canEdit = Boolean(useUser().data?.permissions.includes('inventario.editar'))
  const [mode, setMode] = useState(null) // 'edit' · 'receive' · 'cancel'
  const query = useQuery({ queryKey: ['inventory', 'purchase', id], queryFn: () => purchasesApi.get(id) })
  const apply = useMutation({
    mutationFn: ({ run, input }) => run(id, input),
    onSuccess: (saved) => {
      queryClient.setQueryData(['inventory', 'purchase', id], saved)
      setMode(null)
    },
    // También tras un error: la compra pudo cambiar en otra sesión.
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['inventory'] }),
  })

  const purchase = query.data
  if (!purchase) return query.error ? <Errors of={[query.error]} /> : <p className="text-xs italic text-gray-400">Cargando…</p>

  const open = (next) => { apply.reset(); setMode(next) }
  const unit = products.consumptionUnit

  if (mode === 'edit') {
    return <PurchaseForm purchase={purchase} onCancel={() => setMode(null)} onSaved={(saved) => { queryClient.setQueryData(['inventory', 'purchase', id], saved); setMode(null) }} />
  }

  return (
    <>
      <div className={`${card} flex flex-wrap items-start justify-between gap-3 text-xs font-semibold text-gray-600`}>
        <div>
          <h3 className="text-sm font-black text-gray-900 flex items-center gap-2">{purchase.folio}<Badge map={PURCHASE_STATUS} value={purchase.status} /></h3>
          <p>{purchase.supplierName ?? `Proveedor #${purchase.supplierId}`} → {purchase.warehouseName ?? `Almacén #${purchase.warehouseId}`}</p>
          <p>Fecha {day(purchase.date)} · Folio fiscal: {purchase.fiscalUuid ?? 'sin capturar'}</p>
          {purchase.receivedAt && <p>Recibida {dateTime(purchase.receivedAt)} por {purchase.receivedBy}</p>}
          {purchase.cancellationReason && <p className="text-rose-600">Cancelada: {purchase.cancellationReason}</p>}
        </div>
        <div className="text-right">
          <p>Subtotal {money(purchase.subtotal)}</p>
          <p>IVA {money(purchase.vat)}</p>
          <p className="text-sm font-black text-gray-900">Total {money(purchase.total)}</p>
        </div>
        {canEdit && purchase.status !== 'CANCELADA' && !mode && (
          <div className="w-full flex flex-wrap justify-end gap-2">
            <button type="button" onClick={() => open('cancel')} className={`${secondary} text-rose-600`}><FontAwesomeIcon className="mr-1.5" icon={faBan} />Cancelar compra</button>
            {purchase.status === 'BORRADOR' && (
              <>
                <button type="button" onClick={() => open('edit')} className={secondary}><FontAwesomeIcon className="mr-1.5" icon={faPenToSquare} />Editar</button>
                <button type="button" onClick={() => open('receive')} className={primary}><FontAwesomeIcon className="mr-1.5" icon={faCheck} />Recibir compra</button>
              </>
            )}
          </div>
        )}
      </div>

      {mode === 'receive' && (
        <ReceiveForm purchase={purchase} products={products} saving={apply.isPending} error={apply.error}
          onSubmit={(input) => apply.mutate({ run: purchasesApi.receive, input })} onCancel={() => setMode(null)} />
      )}
      {mode === 'cancel' && (
        <ReasonForm
          title={`Cancelar la compra ${purchase.folio}`}
          hint={purchase.status === 'RECIBIDA' ? 'Ya está recibida: se revierte la entrada, solo si esa existencia sigue disponible.' : 'El borrador queda cancelado.'}
          action="Cancelar compra"
          saving={apply.isPending}
          error={apply.error}
          onSubmit={(input) => apply.mutate({ run: purchasesApi.cancel, input })}
          onCancel={() => setMode(null)}
        />
      )}

      <Errors of={[query.error, products.error]} />

      <Table columns={COLUMNS}>
        {purchase.lines.map((line) => (
          <tr key={line.id}>
            <td className="p-3 font-bold text-gray-900">{line.productName ?? `#${line.productId}`}<span className="block font-semibold text-gray-400">{line.productCode}</span></td>
            <td className="p-3 text-right whitespace-nowrap">{quantity(line.purchaseQuantity, products.purchaseUnit(line.productId))}</td>
            <td className="p-3 text-right whitespace-nowrap">{cost(line.unitPrice)}</td>
            <td className="p-3 text-right whitespace-nowrap">{quantity(line.consumptionQuantity, unit(line.productId))}</td>
            <td className="p-3 text-right whitespace-nowrap">{cost(line.unitCost)}</td>
            <td className="p-3">{line.lotNumber ?? '—'}{line.expiryDate && <span className="block text-gray-400">Caduca {day(line.expiryDate)}</span>}</td>
          </tr>
        ))}
      </Table>

      {purchase.receivedAt && <PurchaseEffects purchase={purchase} products={products} />}
    </>
  )
}
