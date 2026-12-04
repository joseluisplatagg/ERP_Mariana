import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { faFloppyDisk, faPlus, faTrash, faXmark } from '@fortawesome/free-solid-svg-icons'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { movementsApi, newIdempotencyKey } from '../../../api/inventory'
import { card, input, label, link, primary, secondary } from '../HumanResources/Employee/attendance/ui'
import LotSelect from './shared/LotSelect'
import { Errors, Options } from './shared/ui'
import useCatalog, { useProducts } from './shared/useCatalog'

// Lo que admite POST /stock-movements. El ajuste puede sumar (destino) o restar (origen).
const KINDS = {
  saldo: { text: 'Saldo inicial', type: 'ENTRADA', inbound: true, costRequired: true },
  salida: { text: 'Salida (dotación o devolución)', type: 'SALIDA', inbound: false },
  merma: { text: 'Merma', type: 'MERMA', inbound: false, reason: 'MERMA' },
  sobrante: { text: 'Ajuste: sobra existencia', type: 'AJUSTE', inbound: true, reason: 'AJUSTE_INVENTARIO' },
  faltante: { text: 'Ajuste: falta existencia', type: 'AJUSTE', inbound: false, reason: 'AJUSTE_INVENTARIO' },
}

const newLine = () => ({ key: newIdempotencyKey(), productId: '', quantity: '', lotId: '', lotNumber: '', expiryDate: '', unitCost: '' })

export default function MovementForm({ onSaved, onCancel }) {
  const warehouses = useCatalog('warehouses')
  const products = useProducts()
  const reasons = useCatalog('reasons')
  const employees = useCatalog('employees')
  const queryClient = useQueryClient()
  const [key] = useState(newIdempotencyKey)
  const [kindKey, setKindKey] = useState('saldo')
  const [warehouseId, setWarehouseId] = useState('')
  const [reasonId, setReasonId] = useState('')
  const [employeeId, setEmployeeId] = useState('')
  const [notes, setNotes] = useState('')
  const [lines, setLines] = useState(() => [newLine()])
  const kind = KINDS[kindKey]
  const save = useMutation({
    mutationFn: movementsApi.create,
    onSuccess: (movement) => {
      queryClient.invalidateQueries({ queryKey: ['inventory'] })
      onSaved(movement)
    },
  })

  const setLine = (index, changes) => setLines((current) => current.map((line, i) => (i === index ? { ...line, ...changes } : line)))
  const resetLots = () => setLines((current) => current.map((line) => ({ ...line, lotId: '', lotNumber: '', expiryDate: '', unitCost: '' })))

  const submit = (event) => {
    event.preventDefault()
    save.mutate({
      type: kind.type,
      [kind.inbound ? 'destinationWarehouseId' : 'sourceWarehouseId']: Number(warehouseId),
      reasonId: kind.reason ? Number(reasonId) : null,
      employeeId: employeeId ? Number(employeeId) : null,
      notes: notes.trim() || null,
      idempotencyKey: key,
      lines: lines.map((line) => ({
        productId: Number(line.productId),
        quantity: Number(line.quantity),
        ...(kind.inbound
          ? {
              lotNumber: line.lotNumber.trim() || null,
              expiryDate: (line.lotNumber.trim() && line.expiryDate) || null,
              unitCost: line.unitCost === '' ? null : Number(line.unitCost),
            }
          : { lotId: line.lotId ? Number(line.lotId) : null }),
      })),
    })
  }

  const reasonOptions = reasons.active.filter((reason) => reason.type === kind.reason)

  return (
    <form onSubmit={submit} className={`${card} flex flex-col gap-4`}>
      <h3 className="text-sm font-black text-gray-900">Nuevo movimiento</h3>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <label className={label}>Tipo
          <select className={input} value={kindKey} onChange={(e) => { setKindKey(e.target.value); setReasonId(''); resetLots(); save.reset() }}>
            {Object.entries(KINDS).map(([value, { text }]) => <option key={value} value={value}>{text}</option>)}
          </select>
        </label>
        <label className={label}>{kind.inbound ? 'Almacén destino' : 'Almacén origen'}
          <select className={input} required value={warehouseId} onChange={(e) => { setWarehouseId(e.target.value); resetLots() }}>
            <Options items={warehouses.active} labelOf={warehouses.name} empty="Elija…" />
          </select>
        </label>
        {kind.reason && (
          <label className={label}>Motivo
            <select className={input} required value={reasonId} onChange={(e) => setReasonId(e.target.value)}>
              <Options items={reasonOptions} labelOf={reasons.name} empty={reasonOptions.length || reasons.isPending ? 'Elija…' : `Sin motivos de tipo ${kind.reason}`} />
            </select>
          </label>
        )}
        <label className={label}>Empleado (opcional)
          <select className={input} value={employeeId} onChange={(e) => setEmployeeId(e.target.value)}>
            <Options items={employees.active} labelOf={employees.name} empty="Sin asignar" />
          </select>
        </label>
        <label className={`${label} sm:col-span-2`}>Observaciones
          <input className={input} maxLength={500} value={notes} onChange={(e) => setNotes(e.target.value)} />
        </label>
      </div>

      {lines.map((line, index) => {
        const productId = Number(line.productId)
        const product = products.find(productId)
        const unit = products.consumptionUnit(productId)
        return (
          <fieldset key={line.key} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 items-start border-t border-gray-100 pt-3">
            <label className={`${label} lg:col-span-2`}>Producto
              <select className={input} required value={line.productId} onChange={(e) => setLine(index, { productId: e.target.value, lotId: '', lotNumber: '', expiryDate: '' })}>
                <Options items={products.inventoried} labelOf={products.name} empty="Elija…" />
              </select>
            </label>
            <label className={label}>Cantidad {unit && `(${unit})`}
              <input type="number" className={input} required min="0.0001" step="0.0001" value={line.quantity} onChange={(e) => setLine(index, { quantity: e.target.value })} />
            </label>
            {kind.inbound ? (
              <>
                <label className={label}>Lote
                  <input className={input} maxLength={50} required={Boolean(product?.tracksLot || product?.tracksExpiry)} value={line.lotNumber} onChange={(e) => setLine(index, { lotNumber: e.target.value })} />
                </label>
                <label className={label}>Caducidad
                  <input type="date" className={input} disabled={!line.lotNumber.trim()} value={line.expiryDate} onChange={(e) => setLine(index, { expiryDate: e.target.value })} />
                  {product?.tracksExpiry && <span className="normal-case tracking-normal font-semibold text-gray-400">Obligatoria si el lote es nuevo</span>}
                </label>
                <label className={label}>Costo por {unit || 'unidad'}
                  <input type="number" className={input} required={kind.costRequired} min="0" step="0.000001" value={line.unitCost} onChange={(e) => setLine(index, { unitCost: e.target.value })} />
                  {!kind.costRequired && <span className="normal-case tracking-normal font-semibold text-gray-400">Solo si el producto no tiene costo</span>}
                </label>
              </>
            ) : (
              <div className="lg:col-span-2">
                <LotSelect warehouseId={warehouseId} productId={line.productId} unit={unit} value={line.lotId} onChange={(lotId) => setLine(index, { lotId })} />
              </div>
            )}
            {lines.length > 1 && (
              <div className="sm:col-span-2 lg:col-span-6 flex justify-end">
                <button type="button" onClick={() => setLines(lines.filter((_, i) => i !== index))} className={`${link} text-rose-600`}><FontAwesomeIcon className="mr-1.5" icon={faTrash} />Quitar partida</button>
              </div>
            )}
          </fieldset>
        )
      })}

      <Errors of={[warehouses.error, products.error, reasons.error, employees.error, save.error]} />

      <div className="flex flex-wrap justify-between gap-2">
        <button type="button" disabled={lines.length >= 200} onClick={() => setLines([...lines, newLine()])} className={secondary}><FontAwesomeIcon className="mr-1.5" icon={faPlus} />Agregar partida</button>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={onCancel} className={secondary}><FontAwesomeIcon className="mr-1.5" icon={faXmark} />Cancelar</button>
          <button type="submit" disabled={save.isPending} className={primary}><FontAwesomeIcon className="mr-1.5" icon={faFloppyDisk} />{save.isPending ? 'Guardando…' : 'Guardar movimiento'}</button>
        </div>
      </div>
    </form>
  )
}
