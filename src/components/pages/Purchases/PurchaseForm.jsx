import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { faFloppyDisk, faPlus, faTrash, faXmark } from '@fortawesome/free-solid-svg-icons'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { newIdempotencyKey, purchasesApi } from '../../../api/inventory'
import { today } from '../HumanResources/Employee/attendance/time'
import { card, input, label, link, primary, secondary } from '../HumanResources/Employee/attendance/ui'
import { money, quantity } from '../Inventory/shared/format'
import { Errors, Options } from '../Inventory/shared/ui'
import useCatalog, { useProducts } from '../Inventory/shared/useCatalog'

const UUID = '[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}'

const toLine = (line = {}) => ({
  key: newIdempotencyKey(),
  productId: line.productId ?? '',
  purchaseQuantity: line.purchaseQuantity ?? '',
  unitPrice: line.unitPrice ?? '',
})

/** Alta o edición de un borrador. El folio, el subtotal y el total definitivos los calcula la API. */
export default function PurchaseForm({ purchase, onSaved, onCancel }) {
  const suppliers = useCatalog('suppliers')
  const warehouses = useCatalog('warehouses')
  const products = useProducts()
  const queryClient = useQueryClient()
  const [header, setHeader] = useState(() => ({
    supplierId: purchase?.supplierId ?? '',
    warehouseId: purchase?.warehouseId ?? '',
    date: purchase?.date ?? today(),
    fiscalUuid: purchase?.fiscalUuid ?? '',
    vat: purchase?.vat ?? '',
  }))
  const [lines, setLines] = useState(() => purchase?.lines.map(toLine) ?? [toLine()])
  // La versión con la que se abrió el formulario: si otra sesión cambió la compra, la API responde 409.
  const [version] = useState(purchase?.version)
  const save = useMutation({
    mutationFn: (body) => (purchase ? purchasesApi.update(purchase.id, body) : purchasesApi.create(body)),
    onSuccess: onSaved,
    // También tras un error, para que al cancelar la edición se vea la compra vigente.
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['inventory'] }),
  })

  const field = (name) => ({ value: header[name], onChange: (e) => setHeader({ ...header, [name]: e.target.value }) })
  const setLine = (index, changes) => setLines(lines.map((line, i) => (i === index ? { ...line, ...changes } : line)))
  const subtotal = lines.reduce((sum, line) => sum + Number(line.purchaseQuantity) * Number(line.unitPrice), 0)

  const submit = (event) => {
    event.preventDefault()
    save.mutate({
      supplierId: Number(header.supplierId),
      warehouseId: Number(header.warehouseId),
      date: header.date,
      fiscalUuid: header.fiscalUuid.trim() || null,
      vat: Number(header.vat || 0),
      lines: lines.map((line) => ({
        productId: Number(line.productId),
        purchaseQuantity: Number(line.purchaseQuantity),
        unitPrice: Number(line.unitPrice),
      })),
      version,
    })
  }

  return (
    <form onSubmit={submit} className={`${card} flex flex-col gap-4`}>
      <h3 className="text-sm font-black text-gray-900">{purchase ? `Editar borrador ${purchase.folio}` : 'Datos de la compra'}</h3>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <label className={label}>Proveedor
          <select className={input} required {...field('supplierId')}><Options items={suppliers.active} labelOf={suppliers.name} empty="Elija…" /></select>
        </label>
        <label className={label}>Almacén que recibe
          <select className={input} required {...field('warehouseId')}><Options items={warehouses.active} labelOf={warehouses.name} empty="Elija…" /></select>
        </label>
        <label className={label}>Fecha de compra
          <input type="date" className={input} required max={today()} {...field('date')} />
        </label>
        <label className={label}>Folio fiscal (UUID, opcional)
          <input className={input} pattern={UUID} title="36 caracteres: 8-4-4-4-12" maxLength={36} {...field('fiscalUuid')} />
        </label>
      </div>

      {lines.map((line, index) => {
        const productId = Number(line.productId)
        const product = products.find(productId)
        const purchaseUnit = products.purchaseUnit(productId)
        return (
          <fieldset key={line.key} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 items-start border-t border-gray-100 pt-3">
            <label className={`${label} lg:col-span-2`}>Producto
              <select className={input} required value={line.productId} onChange={(e) => setLine(index, { productId: e.target.value })}>
                <Options items={products.inventoried} labelOf={products.name} empty="Elija…" />
              </select>
            </label>
            <label className={label}>Cantidad {purchaseUnit && `(${purchaseUnit})`}
              <input type="number" className={input} required min="0.0001" step="0.0001" value={line.purchaseQuantity} onChange={(e) => setLine(index, { purchaseQuantity: e.target.value })} />
              {product && line.purchaseQuantity !== '' && (
                <span className="normal-case tracking-normal font-semibold text-gray-400">Entran {quantity(Number(line.purchaseQuantity) * product.conversionFactor, products.consumptionUnit(productId))}</span>
              )}
            </label>
            <label className={label}>Precio por {purchaseUnit || 'unidad'} sin IVA
              <input type="number" className={input} required min="0" step="0.000001" value={line.unitPrice} onChange={(e) => setLine(index, { unitPrice: e.target.value })} />
            </label>
            <div className={label}>Importe
              <span className="p-2.5 text-xs font-bold text-gray-900">{money(Number(line.purchaseQuantity) * Number(line.unitPrice))}</span>
            </div>
            <div className="flex lg:justify-end lg:pt-6">
              {lines.length > 1 && (
                <button type="button" onClick={() => setLines(lines.filter((_, i) => i !== index))} className={`${link} text-rose-600`}><FontAwesomeIcon className="mr-1.5" icon={faTrash} />Quitar</button>
              )}
            </div>
          </fieldset>
        )
      })}

      <div className="flex flex-wrap items-end justify-between gap-3 border-t border-gray-100 pt-3">
        <button type="button" disabled={lines.length >= 200} onClick={() => setLines([...lines, toLine()])} className={secondary}><FontAwesomeIcon className="mr-1.5" icon={faPlus} />Agregar partida</button>
        <div className="flex flex-wrap items-end gap-4 text-xs font-bold text-gray-700">
          <span className="py-2.5">Subtotal {money(subtotal)}</span>
          <label className={label}>IVA de la factura
            <input type="number" className={input} min="0" step="0.01" placeholder="0.00" {...field('vat')} />
          </label>
          <span className="py-2.5 text-sm font-black text-gray-900">Total {money(subtotal + Number(header.vat || 0))}</span>
        </div>
      </div>

      <Errors of={[suppliers.error, warehouses.error, products.error, save.error]} />

      <div className="flex flex-wrap justify-end gap-2">
        {onCancel && <button type="button" onClick={onCancel} className={secondary}><FontAwesomeIcon className="mr-1.5" icon={faXmark} />Cancelar</button>}
        <button type="submit" disabled={save.isPending} className={primary}><FontAwesomeIcon className="mr-1.5" icon={faFloppyDisk} />{save.isPending ? 'Guardando…' : 'Guardar borrador'}</button>
      </div>
    </form>
  )
}
