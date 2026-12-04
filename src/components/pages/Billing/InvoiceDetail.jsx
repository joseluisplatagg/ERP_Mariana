import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { faBan, faCheck, faPenToSquare } from '@fortawesome/free-solid-svg-icons'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { invoicesApi } from '../../../api/billing'
import { card, primary, secondary } from '../HumanResources/Employee/attendance/ui'
import ReasonForm from '../Inventory/ReasonForm'
import { cost, money, quantity } from '../Inventory/shared/format'
import { Badge, Errors, Table } from '../Inventory/shared/ui'
import useCatalog from '../Inventory/shared/useCatalog'
import { dateTime } from '../Settings/format'
import InvoiceCreditNotes from './CreditNotes'
import InvoiceForm from './InvoiceForm'
import IssueForm from './IssueForm'
import { folio, INVOICE_STATUS, usePermission } from './shared'

const COLUMNS = [['Concepto'], ['Cantidad', 'text-right'], ['Precio', 'text-right'], ['Descuento', 'text-right'], ['IVA', 'text-right'], ['Retención', 'text-right'], ['Importe', 'text-right']]

function FiscalNotice({ invoice }) {
  if (invoice.status === 'Borrador') return <p>Borrador sin emitir.</p>
  if (invoice.uuid) return <p>Folio fiscal capturado a mano: {invoice.uuid} (no verificado ante el SAT)</p>
  return <p className="font-bold text-amber-700">Sin timbre: no es un comprobante fiscal.</p>
}

function cancelHint(invoice) {
  if (invoice.status === 'Borrador') return 'El borrador queda cancelado y su folio no se reutiliza.'
  if (invoice.uuid) return 'Solo cambia el estatus en este sistema: la cancelación ante el SAT debe hacerse por fuera.'
  return 'Queda cancelada en el sistema. Antes deben cancelarse sus notas de crédito.'
}

/** Una factura con sus partidas, las acciones de su estatus y sus notas de crédito. */
export default function InvoiceDetail({ id }) {
  const queryClient = useQueryClient()
  const clients = useCatalog('clients')
  const services = useCatalog('services')
  const products = useCatalog('products')
  const canEdit = usePermission('facturacion.editar')
  const canCancel = usePermission('facturacion.eliminar')
  const [mode, setMode] = useState(null) // 'edit' · 'issue' · 'cancel'
  const key = ['billing', 'invoice', id]
  const query = useQuery({ queryKey: key, queryFn: () => invoicesApi.get(id) })
  const saved = (invoice) => { queryClient.setQueryData(key, invoice); setMode(null) }
  const apply = useMutation({
    mutationFn: (run) => run(),
    onSuccess: saved,
    // También tras un error: la factura pudo cambiar en otra sesión.
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['billing'] }),
  })

  const invoice = query.data
  if (!invoice) return query.error ? <Errors of={[query.error]} /> : <p className="text-xs italic text-gray-400">Cargando…</p>

  const open = (next) => { apply.reset(); setMode(next) }

  if (mode === 'edit') return <InvoiceForm invoice={invoice} onSaved={saved} onCancel={() => setMode(null)} />

  return (
    <>
      <div className={`${card} flex flex-wrap items-start justify-between gap-3 text-xs font-semibold text-gray-600`}>
        <div className="min-w-0">
          <h3 className="text-sm font-black text-gray-900 flex items-center gap-2">{folio(invoice)}<Badge map={INVOICE_STATUS} value={invoice.status} /></h3>
          <p>{clients.name(invoice.clientId)}</p>
          <p>{invoice.status === 'Borrador' ? 'Creada' : 'Emitida'} {dateTime(invoice.issuedOn)}</p>
          <FiscalNotice invoice={invoice} />
          {invoice.cancellationReason && <p className="text-rose-600">Cancelada: {invoice.cancellationReason}</p>}
        </div>
        <div className="text-right">
          <p>Subtotal {money(invoice.subtotal)}</p>
          <p>IVA {money(invoice.taxes)}</p>
          <p>Retenciones {money(invoice.withholdings)}</p>
          <p className="text-sm font-black text-gray-900">Total {money(invoice.total)}</p>
        </div>
        {invoice.status !== 'Cancelada' && !mode && (
          <div className="w-full flex flex-wrap justify-end gap-2">
            {canCancel && <button type="button" onClick={() => open('cancel')} className={`${secondary} text-rose-600`}><FontAwesomeIcon className="mr-1.5" icon={faBan} />Cancelar factura</button>}
            {canEdit && invoice.status === 'Borrador' && (
              <>
                <button type="button" onClick={() => open('edit')} className={secondary}><FontAwesomeIcon className="mr-1.5" icon={faPenToSquare} />Editar</button>
                <button type="button" onClick={() => open('issue')} className={primary}><FontAwesomeIcon className="mr-1.5" icon={faCheck} />Emitir</button>
              </>
            )}
          </div>
        )}
      </div>

      {mode === 'issue' && (
        <IssueForm invoice={invoice} client={clients.find(invoice.clientId)} saving={apply.isPending} error={apply.error}
          onSubmit={(uuid) => apply.mutate(() => invoicesApi.issue(invoice.id, uuid))} onCancel={() => setMode(null)} />
      )}
      {mode === 'cancel' && (
        <ReasonForm
          title={`Cancelar la factura ${folio(invoice)}`}
          hint={cancelHint(invoice)}
          action="Cancelar factura"
          maxLength={300}
          saving={apply.isPending}
          error={apply.error}
          onSubmit={({ reason }) => apply.mutate(() => invoicesApi.cancel(invoice.id, reason))}
          onCancel={() => setMode(null)}
        />
      )}

      <Errors of={[query.error, clients.error, services.error, products.error]} />

      <Table columns={COLUMNS}>
        {invoice.lines.map((line) => (
          <tr key={line.id}>
            <td className="p-3 font-bold text-gray-900">
              {line.serviceId ? services.name(line.serviceId) : products.name(line.productId)}
              {line.description && <span className="block font-semibold text-gray-400">{line.description}</span>}
            </td>
            <td className="p-3 text-right whitespace-nowrap">{quantity(line.quantity)}</td>
            <td className="p-3 text-right whitespace-nowrap">{cost(line.unitPrice)}</td>
            <td className="p-3 text-right whitespace-nowrap">{money(line.discount)}</td>
            <td className="p-3 text-right whitespace-nowrap">{money(line.vat)}</td>
            <td className="p-3 text-right whitespace-nowrap">{money(line.withholding)}</td>
            <td className="p-3 text-right whitespace-nowrap">{money(line.amount)}</td>
          </tr>
        ))}
      </Table>

      <InvoiceCreditNotes invoice={invoice} />
    </>
  )
}
