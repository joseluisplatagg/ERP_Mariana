import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { faCheck, faFloppyDisk, faPlus, faTrash } from '@fortawesome/free-solid-svg-icons'
import { useState } from 'react'
import { newIdempotencyKey } from '../../../api/inventory'
import { card, input, label, link, primary, secondary } from '../HumanResources/Employee/attendance/ui'
import { day } from './shared/format'
import { Errors, Options } from './shared/ui'

const newFound = () => ({ key: newIdempotencyKey(), productId: '', quantity: '', lotNumber: '', expiryDate: '' })

/**
 * Captura a ciegas de un conteo abierto; se puede guardar por partes.
 * `onSave(input, onDone)` envía `{ lines, complete, version }`.
 */
export default function CountCapture({ count, products, saving, error, onSave }) {
  const [typed, setTyped] = useState({}) // solo lo que se cambió, por id de renglón
  const [found, setFound] = useState([])
  const setFoundAt = (index, changes) => setFound((current) => current.map((row, i) => (i === index ? { ...row, ...changes } : row)))
  const valueOf = (line) => typed[line.id] ?? (line.countedQuantity === null ? '' : String(line.countedQuantity))

  const changed = count.lines.filter((line) => typed[line.id] !== undefined && typed[line.id] !== '')
  const missing = count.lines.filter((line) => valueOf(line) === '').length
  const hasChanges = changed.length > 0 || found.length > 0

  const submit = (event) => {
    event.preventDefault()
    const complete = event.nativeEvent.submitter?.value === 'complete'
    if (complete && !window.confirm('¿Terminar la captura? Ya no se podrá modificar; para corregir habrá que cancelar el conteo y abrir otro.')) return
    const lines = [
      ...changed.map((line) => ({ lineId: line.id, countedQuantity: Number(typed[line.id]) })),
      ...found.map((row) => ({
        productId: Number(row.productId),
        countedQuantity: Number(row.quantity),
        lotNumber: row.lotNumber.trim() || null,
        expiryDate: (row.lotNumber.trim() && row.expiryDate) || null,
      })),
    ]
    onSave({ lines, complete, version: count.version }, () => { setTyped({}); setFound([]) })
  }

  return (
    <form onSubmit={submit} className={`${card} flex flex-col gap-3`}>
      <div>
        <h3 className="text-sm font-black text-gray-900">Captura de lo contado</h3>
        <p className="text-xs font-semibold text-gray-500">Capture lo que hay físicamente, en unidad de consumo. Puede guardar por partes.</p>
      </div>

      {count.lines.length === 0 && <p className="text-xs italic text-gray-400">El almacén no tenía existencia al abrir el conteo.</p>}
      {count.lines.map((line) => {
        const unit = products.consumptionUnit(line.productId)
        return (
          <div key={line.id} className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-center border-t border-gray-100 pt-3">
            <div className="sm:col-span-2 text-xs font-semibold text-gray-500">
              <span className="block font-bold text-gray-900">{line.productName ?? `#${line.productId}`}</span>
              {line.lotNumber ? `Lote ${line.lotNumber}${line.expiryDate ? `, caduca ${day(line.expiryDate)}` : ''}` : 'Sin lote'}
            </div>
            <label className={label}>Contado {unit && `(${unit})`}
              <input type="number" className={input} min="0" step="0.0001" value={valueOf(line)} onChange={(e) => setTyped({ ...typed, [line.id]: e.target.value })} />
            </label>
          </div>
        )
      })}

      {found.map((row, index) => {
        const product = products.find(Number(row.productId))
        const unit = products.consumptionUnit(Number(row.productId))
        const needsLot = Boolean(product?.tracksLot || product?.tracksExpiry) && Number(row.quantity) > 0
        return (
          <fieldset key={row.key} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-start border-t border-gray-100 pt-3">
            <label className={label}>Producto encontrado
              <select className={input} required value={row.productId} onChange={(e) => setFoundAt(index, { productId: e.target.value })}>
                <Options items={products.items.filter((p) => p.isInventoried)} labelOf={products.name} empty="Elija…" />
              </select>
            </label>
            <label className={label}>Contado {unit && `(${unit})`}
              <input type="number" className={input} required min="0" step="0.0001" value={row.quantity} onChange={(e) => setFoundAt(index, { quantity: e.target.value })} />
            </label>
            <label className={label}>Lote
              <input className={input} maxLength={50} required={needsLot} value={row.lotNumber} onChange={(e) => setFoundAt(index, { lotNumber: e.target.value })} />
            </label>
            <label className={label}>Caducidad
              <input type="date" className={input} disabled={!row.lotNumber.trim()} value={row.expiryDate} onChange={(e) => setFoundAt(index, { expiryDate: e.target.value })} />
              {product?.tracksExpiry && <span className="normal-case tracking-normal font-semibold text-gray-400">Obligatoria si el lote es nuevo</span>}
            </label>
            <div className="flex lg:justify-end lg:pt-6">
              <button type="button" onClick={() => setFound(found.filter((_, i) => i !== index))} className={`${link} text-rose-600`}><FontAwesomeIcon className="mr-1.5" icon={faTrash} />Quitar</button>
            </div>
          </fieldset>
        )
      })}

      <Errors of={[error]} />

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-gray-100 pt-3">
        <button type="button" onClick={() => setFound([...found, newFound()])} className={secondary}><FontAwesomeIcon className="mr-1.5" icon={faPlus} />Agregar algo no listado</button>
        <div className="flex flex-wrap items-center justify-end gap-2">
          <span className="text-xs font-semibold text-gray-500">{missing === 0 ? 'Todo contado' : missing === 1 ? 'Falta 1 renglón por contar' : `Faltan ${missing} renglones por contar`}</span>
          <button type="submit" value="save" disabled={saving || !hasChanges} className={secondary}><FontAwesomeIcon className="mr-1.5" icon={faFloppyDisk} />Guardar avance</button>
          <button type="submit" value="complete" disabled={saving || missing > 0} className={primary}><FontAwesomeIcon className="mr-1.5" icon={faCheck} />Terminar captura</button>
        </div>
      </div>
    </form>
  )
}
