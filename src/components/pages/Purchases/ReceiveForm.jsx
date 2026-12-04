import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { faCheck, faXmark } from '@fortawesome/free-solid-svg-icons'
import { useState } from 'react'
import { newIdempotencyKey } from '../../../api/inventory'
import { card, input, label, primary, secondary } from '../HumanResources/Employee/attendance/ui'
import { quantity } from '../Inventory/shared/format'
import { Errors } from '../Inventory/shared/ui'

/** Recepción total: solo se captura el lote y la caducidad de cada partida. */
export default function ReceiveForm({ purchase, products, saving, error, onSubmit, onCancel }) {
  const [key] = useState(newIdempotencyKey)
  const [lots, setLots] = useState({})
  const set = (id, changes) => setLots((current) => ({ ...current, [id]: { ...current[id], ...changes } }))

  const submit = (event) => {
    event.preventDefault()
    onSubmit({
      idempotencyKey: key,
      lots: purchase.lines
        .filter((line) => lots[line.id]?.number?.trim())
        .map((line) => ({ lineId: line.id, lotNumber: lots[line.id].number.trim(), expiryDate: lots[line.id].expiry || null })),
    })
  }

  return (
    <form onSubmit={submit} className={`${card} flex flex-col gap-3`}>
      <div>
        <h3 className="text-sm font-black text-gray-900">Recibir la compra {purchase.folio}</h3>
        <p className="text-xs font-semibold text-gray-500">Entra la compra completa a {purchase.warehouseName} y se actualiza el costo promedio.</p>
      </div>
      {purchase.lines.map((line) => {
        const product = products.find(line.productId)
        const tracked = Boolean(product?.tracksLot || product?.tracksExpiry)
        const lot = lots[line.id] ?? {}
        return (
          <fieldset key={line.id} className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-start border-t border-gray-100 pt-3">
            <div className="text-xs font-semibold text-gray-500">
              <span className="block font-bold text-gray-900">{line.productName ?? `#${line.productId}`}</span>
              Entran {quantity(line.consumptionQuantity, products.consumptionUnit(line.productId))}
            </div>
            <label className={label}>Lote {tracked ? '' : '(opcional)'}
              <input className={input} maxLength={50} required={tracked} value={lot.number ?? ''} onChange={(e) => set(line.id, { number: e.target.value })} />
            </label>
            <label className={label}>Caducidad
              <input type="date" className={input} disabled={!lot.number?.trim()} value={lot.expiry ?? ''} onChange={(e) => set(line.id, { expiry: e.target.value })} />
              {product?.tracksExpiry && <span className="normal-case tracking-normal font-semibold text-gray-400">Obligatoria si el lote es nuevo</span>}
            </label>
          </fieldset>
        )
      })}
      <Errors of={[error]} />
      <div className="flex flex-wrap justify-end gap-2">
        <button type="button" onClick={onCancel} className={secondary}><FontAwesomeIcon className="mr-1.5" icon={faXmark} />Cancelar</button>
        <button type="submit" disabled={saving} className={primary}><FontAwesomeIcon className="mr-1.5" icon={faCheck} />{saving ? 'Recibiendo…' : 'Confirmar recepción'}</button>
      </div>
    </form>
  )
}
