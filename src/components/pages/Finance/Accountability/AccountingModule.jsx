import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { faChartLine, faListCheck, faMoneyBillTransfer, faReceipt, faRotateLeft, faScaleBalanced, faTableList } from '@fortawesome/free-solid-svg-icons'
import { useState } from 'react'
import { card, errorBox, input, label, primary, secondary } from '../../HumanResources/Employee/attendance/ui'
import { PageHeader } from '../../Inventory/shared/ui'
import BalanceSheetTab from './accounting/BalanceSheetTab'
import CashFlowTab from './accounting/CashFlowTab'
import EntriesTab from './accounting/EntriesTab'
import { defaultPeriod } from './accounting/exampleData'
import IncomeStatementTab from './accounting/IncomeStatementTab'
import { buildReports } from './accounting/ledger'
import TrialBalanceTab from './accounting/TrialBalanceTab'
import { Checks, ExampleNotice } from './accounting/ui'
import useLedger from './accounting/useLedger'

const TABS = [
  { key: 'trial', text: 'Balanza', icon: faTableList, Content: TrialBalanceTab },
  { key: 'balance', text: 'Balance general', icon: faScaleBalanced, Content: BalanceSheetTab },
  { key: 'income', text: 'Resultados', icon: faChartLine, Content: IncomeStatementTab },
  { key: 'flow', text: 'Flujo de efectivo', icon: faMoneyBillTransfer, Content: CashFlowTab },
  { key: 'entries', text: 'Pólizas', icon: faReceipt, Content: EntriesTab },
]

/** Reportes de solo lectura derivados de pólizas: los saldos no se capturan ni se editan. */
export default function AccountingModule() {
  const ledger = useLedger()
  const [tab, setTab] = useState(TABS[0].key)
  const [period, setPeriod] = useState(defaultPeriod)
  const isValid = Boolean(period.from && period.to && period.from <= period.to)
  const reports = isValid ? buildReports(ledger.accounts, ledger.entries, period) : null
  const { Content } = TABS.find((item) => item.key === tab)
  const date = (name) => ({ type: 'date', className: input, value: period[name], onChange: (e) => setPeriod({ ...period, [name]: e.target.value }) })

  return (
    <div className="w-full flex flex-col gap-4 text-left">
      <PageHeader icon={faListCheck} title="Contabilidad general" subtitle="Reportes de solo lectura desde pólizas">
        <div role="tablist" aria-label="Reportes contables" className="flex flex-wrap gap-2">
          {TABS.map((item) => (
            <button key={item.key} type="button" role="tab" aria-selected={tab === item.key} onClick={() => setTab(item.key)} className={tab === item.key ? primary : secondary}>
              <FontAwesomeIcon className="mr-1.5" icon={item.icon} />{item.text}
            </button>
          ))}
        </div>
      </PageHeader>

      <ExampleNotice ledger={ledger} />

      <div className={`${card} flex flex-wrap items-end gap-3`}>
        <label className={label}>Desde<input {...date('from')} /></label>
        <label className={label}>Hasta<input {...date('to')} /></label>
        <button type="button" onClick={() => setPeriod(defaultPeriod)} className={secondary}>
          <FontAwesomeIcon className="mr-1.5" icon={faRotateLeft} />Periodo inicial
        </button>
      </div>

      {reports ? (
        <>
          <Checks checks={reports.checks} problems={reports.problems} />
          <Content reports={reports} ledger={ledger} period={period} />
        </>
      ) : <p role="alert" className={errorBox}>Elija un periodo con la fecha inicial anterior o igual a la final.</p>}
    </div>
  )
}
