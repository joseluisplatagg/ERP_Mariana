import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { faArrowLeft, faEye, faPlus } from '@fortawesome/free-solid-svg-icons'
import { useState } from 'react'
import { invoicesApi } from '../../../api/billing'
import { input, label, link, primary, secondary } from '../HumanResources/Employee/attendance/ui'
import { money } from '../Inventory/shared/format'
import { Badge, Options, PagedTable } from '../Inventory/shared/ui'
import useCatalog from '../Inventory/shared/useCatalog'
import usePagedList from '../Inventory/shared/usePagedList'
import { dateTime } from '../Settings/format'
import InvoiceDetail from './InvoiceDetail'
import InvoiceForm from './InvoiceForm'
import { folio, INVOICE_STATUS, usePermission } from './shared'

const EMPTY = { clientId: '', status: '', from: '', to: '' }
const COLUMNS = [['Folio / fecha'], ['Cliente'], ['Estatus'], ['Total', 'text-right'], ['Acciones', 'text-right']]

function List({ invoices, onOpen }) {
  const clients = useCatalog('clients')

  return (
    <PagedTable
      paged={invoices}
      columns={COLUMNS}
      noun="facturas"
      emptyText="No hay facturas con esos filtros."
      errors={[clients.error]}
      filters={
        <>
          <label className={label}>Cliente
            <select className={input} {...invoices.filter('clientId')}><Options items={clients.items} labelOf={clients.name} empty="Todos" /></select>
          </label>
          <label className={label}>Estatus
            <select className={input} {...invoices.filter('status')}>
              <option value="">Todos</option>
              {Object.entries(INVOICE_STATUS).map(([value, [text]]) => <option key={value} value={value}>{text}</option>)}
            </select>
          </label>
          <label className={label}>Desde (día UTC)
            <input type="date" className={input} max={invoices.filters.to || undefined} {...invoices.filter('from')} />
          </label>
          <label className={label}>Hasta (día UTC)
            <input type="date" className={input} min={invoices.filters.from || undefined} {...invoices.filter('to')} />
          </label>
        </>
      }
    >
      {(invoice) => (
        <tr key={invoice.id} className="hover:bg-emerald-50/40">
          <td className="p-3"><span className="block font-bold text-gray-900">{folio(invoice)}</span><span className="block text-gray-400">{dateTime(invoice.issuedOn)}</span></td>
          <td className="p-3">{clients.name(invoice.clientId)}</td>
          <td className="p-3">
            <Badge map={INVOICE_STATUS} value={invoice.status} />
            {invoice.status === 'Emitida' && !invoice.uuid && <span className="block mt-1 text-[10px] font-bold text-amber-700">Sin timbre</span>}
          </td>
          <td className="p-3 text-right whitespace-nowrap">{money(invoice.total)}</td>
          <td className="p-3 text-right">
            <button type="button" onClick={() => onOpen(invoice.id)} className={`${link} text-emerald-700 whitespace-nowrap`}><FontAwesomeIcon className="mr-1.5" icon={faEye} />Ver</button>
          </td>
        </tr>
      )}
    </PagedTable>
  )
}

export default function InvoicesTab() {
  const canCreate = usePermission('facturacion.crear')
  // Los filtros viven aquí para conservarse al volver del detalle.
  const invoices = usePagedList('invoices', invoicesApi.search, EMPTY, 'billing')
  const [view, setView] = useState(null) // null: lista · 'new' · id de la factura

  return (
    <>
      <div className="flex flex-wrap justify-end gap-2">
        {view !== null && view !== 'new' && <button type="button" onClick={() => setView(null)} className={secondary}><FontAwesomeIcon className="mr-1.5" icon={faArrowLeft} />Regresar a facturas</button>}
        {canCreate && view !== 'new' && <button type="button" onClick={() => setView('new')} className={primary}><FontAwesomeIcon className="mr-1.5" icon={faPlus} />Nueva factura</button>}
      </div>

      {view === null && <List invoices={invoices} onOpen={setView} />}
      {view === 'new' && <InvoiceForm onSaved={(invoice) => setView(invoice.id)} onCancel={() => setView(null)} />}
      {typeof view === 'number' && <InvoiceDetail key={view} id={view} />}
    </>
  )
}
