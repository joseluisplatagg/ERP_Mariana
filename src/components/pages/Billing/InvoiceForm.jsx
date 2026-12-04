import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { faFloppyDisk, faPlus, faTrash, faXmark } from '@fortawesome/free-solid-svg-icons'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { invoicesApi } from '../../../api/billing'
import { newIdempotencyKey } from '../../../api/inventory'
import { card, input, label, link, primary, secondary } from '../HumanResources/Employee/attendance/ui'
import { money } from '../Inventory/shared/format'
import { Errors, Options } from '../Inventory/shared/ui'
import useCatalog from '../Inventory/shared/useCatalog'
import { invoiceTotals, lineTotals, missingTaxData, percentOf, useSeries } from './shared'

const MAX_LINES = 200

const emptyLine = () => ({
  key: newIdempotencyKey(), kind: 'service', itemId: '', description: '',
  quantity: '1', unitPrice: '', discount: '', vatPercent: '16', withholdingPercent: '0',
})

const toLine = (line) => ({
  key: newIdempotencyKey(),
  kind: line.serviceId ? 'service' : 'product',
  itemId: line.serviceId ?? line.productId,
  description: line.description ?? '',
  quantity: line.quantity,
  unitPrice: line.unitPrice,
  discount: line.discount || '',
  vatPercent: percentOf(line.vat, line.amount, [16, 8, 0]),
  withholdingPercent: percentOf(line.withholding, line.amount, [0, 1.25]),
})

/** Alta o edición de un borrador. El folio y los importes definitivos los calcula la API. */
export default function InvoiceForm({ invoice, onSaved, onCancel }) {
  const clients = useCatalog('clients')
  const services = useCatalog('services')
  const products = useCatalog('products')
  const series = useSeries('Factura')
  const queryClient = useQueryClient()
  const [seriesId, setSeriesId] = useState('')
  const [clientId, setClientId] = useState(invoice?.clientId ?? '')
  const [lines, setLines] = useState(() => invoice?.lines.map(toLine) ?? [emptyLine()])
  const save = useMutation({
    mutationFn: (body) => (invoice ? invoicesApi.update(invoice.id, body) : invoicesApi.create(body)),
    onSuccess: onSaved,
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['billing'] }),
  })

  const setLine = (index, changes) => setLines(lines.map((line, i) => (i === index ? { ...line, ...changes } : line)))
  const totals = invoiceTotals(lines)
  const missing = missingTaxData(clients.find(Number(clientId)))
  // Con una sola serie activa no hay nada que elegir.
  const chosenSeries = seriesId || (series.items.length === 1 ? series.items[0].id : '')
  const seriesName = (id) => {
    const found = series.items.find((item) => item.id === id)
    return `${found.code} · sigue el folio ${found.currentFolio + 1}`
  }

  const submit = (event) => {
    event.preventDefault()
    const body = {
      clientId: Number(clientId),
      // La pantalla no liga ventas (la API no tiene el módulo); al editar se conserva lo que ya hubiera.
      saleId: invoice?.saleId ?? null,
      lines: lines.map((line) => ({
        productId: line.kind === 'product' ? Number(line.itemId) : null,
        serviceId: line.kind === 'service' ? Number(line.itemId) : null,
        description: line.description.trim() || null,
        quantity: Number(line.quantity),
        unitPrice: Number(line.unitPrice),
        discount: Number(line.discount || 0),
        vatRate: Number(line.vatPercent || 0) / 100,
        withholdingRate: Number(line.withholdingPercent || 0) / 100,
      })),
    }
    save.mutate(invoice ? body : { ...body, seriesId: Number(chosenSeries) })
  }

  return (
    <form onSubmit={submit} className={`${card} flex flex-col gap-4`}>
      <div>
        <h3 className="text-sm font-black text-gray-900">{invoice ? `Editar borrador ${invoice.series}-${invoice.folio}` : 'Nueva factura'}</h3>
        {!invoice && <p className="text-xs font-semibold text-gray-500">Al guardar el borrador se aparta el folio; si después se cancela, ese folio no se reutiliza.</p>}
        {invoice && <p className="text-xs font-semibold text-gray-500">Las tasas se deducen de los importes guardados: revíselas antes de guardar.</p>}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {!invoice && (
          <label className={label}>Serie
            <select className={input} required value={chosenSeries} onChange={(e) => setSeriesId(e.target.value)}>
              <Options items={series.items} labelOf={seriesName} empty="Elija…" />
            </select>
          </label>
        )}
        <label className={`${label} sm:col-span-2`}>Cliente
          <select className={input} required value={clientId} onChange={(e) => setClientId(e.target.value)}>
            <Options items={clients.active} labelOf={clients.name} empty="Elija…" />
          </select>
        </label>
      </div>
      {!invoice && !series.isPending && !series.error && series.items.length === 0 && (
        <p className="text-xs font-semibold text-amber-700">No hay series activas de factura. Créela en la pestaña Series.</p>
      )}
      {missing.length > 0 && (
        <p className="text-xs font-semibold text-amber-700">Puede guardar el borrador, pero no emitirlo: al cliente le falta {missing.join(', ')}.</p>
      )}

      {lines.map((line, index) => {
        const catalog = line.kind === 'service' ? services : products
        return (
          <fieldset key={line.key} className="grid grid-cols-2 lg:grid-cols-12 gap-3 items-start border-t border-gray-100 pt-3">
            <label className={`${label} lg:col-span-2`}>Tipo
              <select className={input} value={line.kind} onChange={(e) => setLine(index, { kind: e.target.value, itemId: '' })}>
                <option value="service">Servicio</option>
                <option value="product">Producto</option>
              </select>
            </label>
            <label className={`${label} lg:col-span-4`}>{line.kind === 'service' ? 'Servicio' : 'Producto'}
              <select className={input} required value={line.itemId} onChange={(e) => setLine(index, { itemId: e.target.value })}>
                <Options items={catalog.active} labelOf={catalog.name} empty="Elija…" />
              </select>
            </label>
            <label className={`${label} col-span-2 lg:col-span-6`}>Descripción (opcional)
              <input className={input} maxLength={300} value={line.description} onChange={(e) => setLine(index, { description: e.target.value })} />
            </label>
            <label className={`${label} lg:col-span-2`}>Cantidad
              <input type="number" className={input} required min="0.0001" max="100000" step="0.0001" value={line.quantity} onChange={(e) => setLine(index, { quantity: e.target.value })} />
            </label>
            <label className={`${label} lg:col-span-2`}>Precio sin IVA
              <input type="number" className={input} required min="0" max="10000000" step="0.0001" value={line.unitPrice} onChange={(e) => setLine(index, { unitPrice: e.target.value })} />
            </label>
            <label className={`${label} lg:col-span-2`}>Descuento $
              <input type="number" className={input} min="0" step="0.01" placeholder="0.00" value={line.discount} onChange={(e) => setLine(index, { discount: e.target.value })} />
            </label>
            <label className={`${label} lg:col-span-2`}>IVA %
              <input type="number" className={input} required min="0" max="100" step="0.0001" value={line.vatPercent} onChange={(e) => setLine(index, { vatPercent: e.target.value })} />
            </label>
            <label className={`${label} lg:col-span-2`}>Retención %
              <input type="number" className={input} required min="0" max="100" step="0.0001" value={line.withholdingPercent} onChange={(e) => setLine(index, { withholdingPercent: e.target.value })} />
            </label>
            <div className={`${label} lg:col-span-2`}>Importe
              <span className="py-2.5 text-xs font-bold text-gray-900">{money(lineTotals(line).amount)}</span>
              {lines.length > 1 && (
                <button type="button" onClick={() => setLines(lines.filter((_, i) => i !== index))} className={`${link} text-rose-600 text-left`}><FontAwesomeIcon className="mr-1.5" icon={faTrash} />Quitar</button>
              )}
            </div>
          </fieldset>
        )
      })}

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-gray-100 pt-3">
        <button type="button" disabled={lines.length >= MAX_LINES} onClick={() => setLines([...lines, emptyLine()])} className={secondary}><FontAwesomeIcon className="mr-1.5" icon={faPlus} />Agregar partida</button>
        <div className="flex flex-wrap gap-4 text-xs font-bold text-gray-700">
          <span>Subtotal {money(totals.subtotal)}</span>
          <span>IVA {money(totals.vat)}</span>
          <span>Retenciones {money(totals.withholding)}</span>
          <span className="text-sm font-black text-gray-900">Total {money(totals.total)}</span>
        </div>
      </div>

      <Errors of={[clients.error, services.error, products.error, series.error, save.error]} />

      <div className="flex flex-wrap justify-end gap-2">
        <button type="button" onClick={onCancel} className={secondary}><FontAwesomeIcon className="mr-1.5" icon={faXmark} />Cancelar</button>
        <button type="submit" disabled={save.isPending} className={primary}><FontAwesomeIcon className="mr-1.5" icon={faFloppyDisk} />{save.isPending ? 'Guardando…' : 'Guardar borrador'}</button>
      </div>
    </form>
  )
}
