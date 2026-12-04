import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { faFileInvoiceDollar, faFileInvoice, faFileCircleMinus, faHashtag } from '@fortawesome/free-solid-svg-icons'
import { useState } from 'react'
import { primary, secondary } from '../HumanResources/Employee/attendance/ui'
import { PageHeader } from '../Inventory/shared/ui'
import CreditNotesTab from './CreditNotesTab'
import InvoicesTab from './InvoicesTab'
import SeriesTab from './SeriesTab'

const TABS = [
  { key: 'invoices', text: 'Facturas', icon: faFileInvoice, Content: InvoicesTab },
  { key: 'notes', text: 'Notas de crédito', icon: faFileCircleMinus, Content: CreditNotesTab },
  { key: 'series', text: 'Series', icon: faHashtag, Content: SeriesTab },
]

export default function Invoicing() {
  const [tab, setTab] = useState(TABS[0].key)
  const { Content } = TABS.find((item) => item.key === tab)

  return (
    <div className="w-full flex flex-col gap-4 text-left">
      <PageHeader icon={faFileInvoiceDollar} title="Facturación" subtitle="Facturas, notas de crédito y series">
        <div role="tablist" aria-label="Facturación" className="flex flex-wrap gap-2">
          {TABS.map((item) => (
            <button key={item.key} type="button" role="tab" aria-selected={tab === item.key} onClick={() => setTab(item.key)} className={tab === item.key ? primary : secondary}>
              <FontAwesomeIcon className="mr-1.5" icon={item.icon} />{item.text}
            </button>
          ))}
        </div>
      </PageHeader>

      <p className="text-xs font-semibold text-amber-800 bg-amber-50 border border-amber-100 rounded-xl p-3">
        El sistema todavía no timbra ante el SAT ni registra cobros: estos documentos son control interno.
      </p>

      <Content />
    </div>
  )
}
