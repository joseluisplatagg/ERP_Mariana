import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { faPaperPlane, faPlus, faTrash, faXmark } from '@fortawesome/free-solid-svg-icons'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { newIdempotencyKey, transfersApi } from '../../../api/inventory'
import { card, input, label, link, primary, secondary } from '../HumanResources/Employee/attendance/ui'
import LotSelect from './shared/LotSelect'
import { Errors, Options } from './shared/ui'
import useCatalog, { useProducts } from './shared/useCatalog'

const newLine = () => ({ key: newIdempotencyKey(), productId: '', quantity: '', lotId: '' })

export default function TransferForm({ onSaved, onCancel }) {
  const warehouses = useCatalog('warehouses')
  const products = useProducts()
  const employees = useCatalog('employees')
  const queryClient = useQueryClient()
  const [key] = useState(newIdempotencyKey)
  const [header, setHeader] = useState({ sourceId: '', destinationId: '', employeeId: '', notes: '' })
  const [lines, setLines] = useState(() => [newLine()])
  const save = useMutation({
    mutationFn: transfersApi.create,
    onSuccess: (transfer) => {
      queryClient.invalidateQueries({ queryKey: ['inventory'] })
      onSaved(transfer)
    },
  })

  const field = (name) => ({ value: header[name], onChange: (e) => setHeader({ ...header, [name]: e.target.value }) })
  const setLine = (index, changes) => setLines((current) => current.map((line, i) => (i === index ? { ...line, ...changes } : line)))
  const changeSource = (e) => {
    setHeader({ ...header, sourceId: e.target.value, destinationId: e.target.value === header.destinationId ? '' : header.destinationId })
    setLines((current) => current.map((line) => ({ ...line, lotId: '' })))
  }

  const submit = (event) => {
    event.preventDefault()
    save.mutate({
      sourceWarehouseId: Number(header.sourceId),
      destinationWarehouseId: Number(header.destinationId),
      employeeId: header.employeeId ? Number(header.employeeId) : null,
      notes: header.notes.trim() || null,
      idempotencyKey: key,
      lines: lines.map((line) => ({
        productId: Number(line.productId),
        quantity: Number(line.quantity),
        lotId: line.lotId ? Number(line.lotId) : null,
      })),
    })
  }

  return (
    <form onSubmit={submit} className={`${card} flex flex-col gap-4`}>
      <h3 className="text-sm font-black text-gray-900">Nuevo traspaso</h3>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <label className={label}>Almacén origen
          <select className={input} required value={header.sourceId} onChange={changeSource}>
            <Options items={warehouses.items} labelOf={warehouses.name} empty="Elija…" />
          </select>
        </label>
        <label className={label}>Almacén destino
          <select className={input} required {...field('destinationId')}>
            <Options items={warehouses.active.filter((w) => String(w.id) !== header.sourceId)} labelOf={warehouses.name} empty="Elija…" />
          </select>
        </label>
        <label className={label}>Empleado (opcional)
          <select className={input} {...field('employeeId')}><Options items={employees.active} labelOf={employees.name} empty="Sin asignar" /></select>
        </label>
        <label className={label}>Observaciones
          <input className={input} maxLength={500} {...field('notes')} />
        </label>
      </div>

      {lines.map((line, index) => {
        const unit = products.consumptionUnit(Number(line.productId))
        return (
          <fieldset key={line.key} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 items-start border-t border-gray-100 pt-3">
            <label className={`${label} lg:col-span-2`}>Producto
              <select className={input} required value={line.productId} onChange={(e) => setLine(index, { productId: e.target.value, lotId: '' })}>
                <Options items={products.items.filter((p) => p.isInventoried)} labelOf={products.name} empty="Elija…" />
              </select>
            </label>
            <label className={label}>Cantidad {unit && `(${unit})`}
              <input type="number" className={input} required min="0.0001" step="0.0001" value={line.quantity} onChange={(e) => setLine(index, { quantity: e.target.value })} />
            </label>
            <div className="lg:col-span-2">
              <LotSelect warehouseId={header.sourceId} productId={line.productId} unit={unit} value={line.lotId} onChange={(lotId) => setLine(index, { lotId })} />
            </div>
            <div className="flex lg:justify-end lg:pt-6">
              {lines.length > 1 && (
                <button type="button" onClick={() => setLines(lines.filter((_, i) => i !== index))} className={`${link} text-rose-600`}><FontAwesomeIcon className="mr-1.5" icon={faTrash} />Quitar</button>
              )}
            </div>
          </fieldset>
        )
      })}

      <Errors of={[warehouses.error, products.error, employees.error, save.error]} />

      <div className="flex flex-wrap justify-between gap-2">
        <button type="button" disabled={lines.length >= 200} onClick={() => setLines([...lines, newLine()])} className={secondary}><FontAwesomeIcon className="mr-1.5" icon={faPlus} />Agregar partida</button>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={onCancel} className={secondary}><FontAwesomeIcon className="mr-1.5" icon={faXmark} />Cancelar</button>
          <button type="submit" disabled={save.isPending} className={primary}><FontAwesomeIcon className="mr-1.5" icon={faPaperPlane} />{save.isPending ? 'Enviando…' : 'Enviar traspaso'}</button>
        </div>
      </div>
    </form>
  )
}
