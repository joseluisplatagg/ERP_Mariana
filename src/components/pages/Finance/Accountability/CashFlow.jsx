import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { faCalendarWeek, faClockRotateLeft, faSackDollar } from '@fortawesome/free-solid-svg-icons'
import { useState } from 'react'
import { primary, secondary } from '../../HumanResources/Employee/attendance/ui'
import { PageHeader } from '../../Inventory/shared/ui'
import { cutoff, scheduled } from './accounting/exampleData'
import { ExampleNotice } from './accounting/ui'
import useLedger from './accounting/useLedger'
import Projection from './cashflow/Projection'
import RealWeeks from './cashflow/RealWeeks'

const TABS = [
  { key: 'projection', text: 'Proyección 13 semanas', icon: faCalendarWeek, Content: Projection },
  { key: 'real', text: 'Real', icon: faClockRotateLeft, Content: RealWeeks },
]

export default function CashFlow() {
  const ledger = useLedger()
  const [tab, setTab] = useState(TABS[0].key)
  const { Content } = TABS.find((item) => item.key === tab)

  return (
    <div className="w-full flex flex-col gap-4 text-left">
      <PageHeader icon={faSackDollar} title="Flujo de efectivo" subtitle="Real desde pólizas y proyectado con lo programado">
        <div role="tablist" aria-label="Flujo de efectivo" className="flex flex-wrap gap-2">
          {TABS.map((item) => (
            <button key={item.key} type="button" role="tab" aria-selected={tab === item.key} onClick={() => setTab(item.key)} className={tab === item.key ? primary : secondary}>
              <FontAwesomeIcon className="mr-1.5" icon={item.icon} />{item.text}
            </button>
          ))}
        </div>
      </PageHeader>

      <ExampleNotice ledger={ledger} />

      <Content ledger={ledger} scheduled={scheduled} cutoff={cutoff} />
    </div>
  )
}
