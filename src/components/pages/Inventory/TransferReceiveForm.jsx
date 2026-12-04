import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { faCheck, faXmark } from '@fortawesome/free-solid-svg-icons'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { newIdempotencyKey, transfersApi } from '../../../api/inventory'
import { card, input, label, primary, secondary } from '../HumanResources/Employee/attendance/ui'
import { quantity } from './shared/format'
import { Errors, Options } from './shared/ui'
import useCatalog, { useProducts } from './shared/useCatalog'

/** Recepción única: lo que no llegue completo regresa al origen o se da de baja como merma. */
export default function TransferReceiveForm({ transfer, onSaved, onCancel }) {
  const products = useProducts()
  const reasons = useCatalog('reasons')
  const queryClient = useQueryClient()
  const [key] = useState(newIdempotencyKey)
  const [lines, setLines] = useState(() =>
    Object.fromEntries(transfer.lines.map((line) => [line.id, { received: String(line.quantity), difference: '', reasonId: '' }])))
  const set = (id, changes) => setLines((current) => ({ ...current, [id]: { ...current[id], ...changes } }))
  const save = useMutation({
    mutationFn: (input) => transfersApi.receive(transfer.id, input),
    onSuccess: onSaved,
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['inventory'] }),
  })
  const isShort = (line) => lines[line.id].received !== '' && Number(lines[line.id].received) < line.quantity
  const wasteReasons = reasons.active.filter((reason) => reason.type === 'MERMA')

  const submit = (event) => {
    event.preventDefault()
    save.mutate({
      idempotencyKey: key,
      // Las partidas que no se mandan llegaron completas.
      lines: transfer.lines.filter(isShort).map((line) => {
        const { received, difference, reasonId } = lines[line.id]
        return { lineId: line.id, receivedQuantity: Number(received), difference, reasonId: difference === 'MERMA' ? Number(reasonId) : null }
      }),
    })
  }

  return (
    <form onSubmit={submit} className={`${card} flex flex-col gap-3`}>
      <div>
        <h3 className="text-sm font-black text-gray-900">Recibir el traspaso {transfer.folio}</h3>
        <p className="text-xs font-semibold text-gray-500">Se recibe una sola vez en {transfer.destinationWarehouseName}. Capture lo que llegó de cada partida.</p>
      </div>
      {transfer.lines.map((line) => {
        const unit = products.consumptionUnit(line.productId)
        const value = lines[line.id]
        return (
          <fieldset key={line.id} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-start border-t border-gray-100 pt-3">
            <div className="text-xs font-semibold text-gray-500">
              <span className="block font-bold text-gray-900">{line.productName ?? `#${line.productId}`}</span>
              {line.lotNumber && <span className="block">Lote {line.lotNumber}</span>}
              Enviado {quantity(line.quantity, unit)}
            </div>
            <label className={label}>Llegó {unit && `(${unit})`}
              <input type="number" className={input} required min="0" max={line.quantity} step="0.0001" value={value.received} onChange={(e) => set(line.id, { received: e.target.value })} />
            </label>
            {isShort(line) && (
              <label className={label}>Los {quantity(line.quantity - Number(value.received), unit)} faltantes
                <select className={input} required value={value.difference} onChange={(e) => set(line.id, { difference: e.target.value })}>
                  <option value="">Elija…</option>
                  <option value="REGRESA">Regresan al origen</option>
                  <option value="MERMA">Se dan de baja (merma)</option>
                </select>
              </label>
            )}
            {isShort(line) && value.difference === 'MERMA' && (
              <label className={label}>Motivo de merma
                <select className={input} required value={value.reasonId} onChange={(e) => set(line.id, { reasonId: e.target.value })}>
                  <Options items={wasteReasons} labelOf={reasons.name} empty="Elija…" />
                </select>
              </label>
            )}
          </fieldset>
        )
      })}
      <Errors of={[products.error, reasons.error, save.error]} />
      <div className="flex flex-wrap justify-end gap-2">
        <button type="button" onClick={onCancel} className={secondary}><FontAwesomeIcon className="mr-1.5" icon={faXmark} />Cancelar</button>
        <button type="submit" disabled={save.isPending} className={primary}><FontAwesomeIcon className="mr-1.5" icon={faCheck} />{save.isPending ? 'Recibiendo…' : 'Confirmar recepción'}</button>
      </div>
    </form>
  )
}
