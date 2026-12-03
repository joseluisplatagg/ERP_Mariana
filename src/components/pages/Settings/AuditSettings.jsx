import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { faClipboardList, faClockRotateLeft, faRightToBracket } from '@fortawesome/free-solid-svg-icons'
import { useState } from 'react'
import { card, primary, secondary } from '../HumanResources/Employee/attendance/ui'
import AccessesTab from './audit/AccessesTab'
import ChangesTab from './audit/ChangesTab'

const TABS = [
  { key: 'changes', text: 'Cambios', icon: faClockRotateLeft, Content: ChangesTab },
  { key: 'accesses', text: 'Accesos', icon: faRightToBracket, Content: AccessesTab },
]

export default function AuditSettings() {
  const [tab, setTab] = useState(TABS[0].key)
  const { Content } = TABS.find((item) => item.key === tab)

  return (
    <div className="w-full flex flex-col gap-4 text-left">
      <div className={`${card} flex flex-wrap items-center justify-between gap-3`}>
        <div>
          <h2 className="text-base font-black text-gray-900 tracking-tight">
            <FontAwesomeIcon className="mr-2 text-emerald-900" icon={faClipboardList} />Auditoría
          </h2>
          <p className="text-[11px] font-bold text-gray-400 uppercase tracking-wider">Bitácora de cambios e inicios de sesión (solo lectura)</p>
        </div>
        <div role="tablist" aria-label="Auditoría" className="flex gap-2">
          {TABS.map((item) => (
            <button key={item.key} type="button" role="tab" aria-selected={tab === item.key} onClick={() => setTab(item.key)} className={tab === item.key ? primary : secondary}>
              <FontAwesomeIcon className="mr-1.5" icon={item.icon} />{item.text}
            </button>
          ))}
        </div>
      </div>

      <Content />
    </div>
  )
}
