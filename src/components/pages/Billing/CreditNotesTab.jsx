import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { faArrowLeft, faEye } from '@fortawesome/free-solid-svg-icons'
import { useState } from 'react'
import { creditNotesApi } from '../../../api/billing'
import { link, secondary } from '../HumanResources/Employee/attendance/ui'
import { money } from '../Inventory/shared/format'
import { Badge, PagedTable } from '../Inventory/shared/ui'
import usePagedList from '../Inventory/shared/usePagedList'
import { dateTime } from '../Settings/format'
import InvoiceDetail from './InvoiceDetail'
import { CREDIT_NOTE_STATUS, folio } from './shared'

const COLUMNS = [['Folio / fecha'], ['Motivo'], ['Estatus'], ['Total', 'text-right'], ['Acciones', 'text-right']]

/** Todas las notas de crédito. El alta y la cancelación se hacen desde su factura. */
export default function CreditNotesTab() {
  const notes = usePagedList('credit-notes', creditNotesApi.search, {}, 'billing')
  const [invoiceId, setInvoiceId] = useState(null)

  if (invoiceId) {
    return (
      <>
        <div className="flex justify-end">
          <button type="button" onClick={() => setInvoiceId(null)} className={secondary}><FontAwesomeIcon className="mr-1.5" icon={faArrowLeft} />Regresar a notas</button>
        </div>
        <InvoiceDetail key={invoiceId} id={invoiceId} />
      </>
    )
  }

  return (
    <PagedTable paged={notes} columns={COLUMNS} noun="notas de crédito" emptyText="No hay notas de crédito." filters={null}>
      {(note) => (
        <tr key={note.id} className="hover:bg-emerald-50/40">
          <td className="p-3"><span className="block font-bold text-gray-900">{folio(note)}</span><span className="block text-gray-400">{dateTime(note.issuedOn)}</span></td>
          <td className="p-3">{note.reason}</td>
          <td className="p-3"><Badge map={CREDIT_NOTE_STATUS} value={note.status} /></td>
          <td className="p-3 text-right whitespace-nowrap">{money(note.total)}</td>
          <td className="p-3 text-right">
            <button type="button" onClick={() => setInvoiceId(note.invoiceId)} className={`${link} text-emerald-700 whitespace-nowrap`}><FontAwesomeIcon className="mr-1.5" icon={faEye} />Ver factura</button>
          </td>
        </tr>
      )}
    </PagedTable>
  )
}
