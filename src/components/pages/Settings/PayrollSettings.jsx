import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { faCalendarDays, faScaleBalanced } from '@fortawesome/free-solid-svg-icons'
import { useState } from 'react'
import useUser from '../../../hooks/useUser'
import Holidays from './payroll/Holidays'
import Requirements from './payroll/Requirements'

const TABS = [
  ['values', 'Valores y tarifas', faScaleBalanced],
  ['holidays', 'Descansos obligatorios', faCalendarDays],
]

/** Configuración de nómina: valores fiscales por aprobar y descansos obligatorios. */
const PayrollSettings = () => {
  const [tab, setTab] = useState('values')
  const user = useUser()
  const can = (permission) => Boolean(user.data?.permissions.includes(permission))

  return (
    <div className="w-full flex flex-col gap-4 text-left animate-fade-in">
      <header className="bg-linear-to-r from-emerald-950 via-emerald-800 to-cyan-700 px-6 py-5 rounded-2xl text-white">
        <span className="text-xs font-semibold uppercase tracking-wider text-emerald-200">Configuración</span>
        <h1 className="text-2xl font-bold tracking-tight">Configuración de Nómina</h1>
        <p className="text-xs text-emerald-100">Nada entra en el cálculo hasta que el contador lo revise contra su fuente y lo apruebe.</p>
      </header>

      <nav className="flex gap-2">
        {TABS.map(([key, text, icon]) => (
          <button
            key={key}
            type="button"
            aria-pressed={tab === key}
            onClick={() => setTab(key)}
            className={`px-4 py-2 rounded-xl text-xs font-bold cursor-pointer ${tab === key ? 'bg-emerald-900 text-white' : 'bg-white border border-gray-200 text-gray-600 hover:bg-gray-50'}`}
          >
            <FontAwesomeIcon className='mr-1.5' icon={icon} />{text}
          </button>
        ))}
      </nav>

      {tab === 'values' ? <Requirements can={can} /> : <Holidays can={can} />}
    </div>
  )
}

export default PayrollSettings
