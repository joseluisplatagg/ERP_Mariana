import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { faCircleCheck, faFlask, faTrash, faTriangleExclamation } from '@fortawesome/free-solid-svg-icons'
import { card, errorBox, secondary } from '../../../HumanResources/Employee/attendance/ui'
import { amount } from './format'

/** Aviso permanente de que las cifras no son de la empresa, con el interruptor de la póliza de prueba. */
export function ExampleNotice({ ledger }) {
  return (
    <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
      <p className="text-xs font-semibold text-amber-900 max-w-3xl">
        <FontAwesomeIcon className="mr-2" icon={faTriangleExclamation} />
        <strong>Datos de ejemplo.</strong> La API aún no tiene contabilidad: estas cifras no son de la empresa.
        Los criterios contables y fiscales están por validar con el contador.
      </p>
      <button type="button" aria-pressed={ledger.withTestEntry} onClick={ledger.toggleTestEntry} className={secondary}>
        <FontAwesomeIcon className="mr-1.5" icon={ledger.withTestEntry ? faTrash : faFlask} />
        {ledger.withTestEntry ? 'Quitar póliza de prueba' : 'Agregar póliza de prueba'}
      </button>
    </div>
  )
}

export function Checks({ checks, problems }) {
  return (
    <div className={`${card} flex flex-col gap-2`}>
      {problems.map((problem) => <p key={problem} role="alert" className={errorBox}>{problem}</p>)}
      <ul aria-label="Comprobaciones" className="grid grid-cols-1 lg:grid-cols-2 gap-2">
        {checks.map((check) => (
          <li key={check.text} className={`text-xs font-semibold ${check.ok ? 'text-emerald-800' : 'text-rose-600'}`}>
            <FontAwesomeIcon className="mr-2" icon={check.ok ? faCircleCheck : faTriangleExclamation} />
            {check.text}{!check.ok && ` — diferencia ${amount(check.difference)}`}
          </li>
        ))}
      </ul>
    </div>
  )
}

export function Figures({ items }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
      {items.map(([title, value, hint]) => (
        <div key={title} className={card}>
          <span className="block text-[10px] font-bold uppercase tracking-wider text-gray-400">{title}</span>
          <span className={`block text-xl font-black font-mono ${value.startsWith('-') ? 'text-rose-600' : 'text-gray-900'}`}>{value}</span>
          {hint && <span className="block text-[11px] font-semibold text-gray-400">{hint}</span>}
        </div>
      ))}
    </div>
  )
}

/** Renglones de un estado financiero: secciones con sus cuentas, subtotales y totales. */
export function Statement({ title, children }) {
  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-2xs overflow-x-auto">
      <table className="w-full text-left text-xs">
        <thead>
          <tr className="bg-emerald-900 text-emerald-100 text-[11px] uppercase tracking-wider">
            <th className="p-3 w-20">Cuenta</th>
            <th className="p-3">{title}</th>
            <th className="p-3 text-right">Importe</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100 font-semibold text-gray-700">{children}</tbody>
      </table>
    </div>
  )
}

export function Section({ section, totalLabel = `Total ${section.title.toLowerCase()}` }) {
  return (
    <>
      <tr className="bg-gray-50"><td colSpan="3" className="px-3 py-2 font-black text-emerald-950">{section.title}</td></tr>
      {section.items.map((item) => (
        <tr key={item.code} className="hover:bg-emerald-50/40">
          <td className="px-3 py-2 font-mono text-gray-400">{item.code}</td>
          <td className="px-3 py-2">{item.name}</td>
          <td className="px-3 py-2 text-right font-mono whitespace-nowrap">{amount(item.amount)}</td>
        </tr>
      ))}
      {section.items.length === 0 && <tr><td colSpan="3" className="px-3 py-2 italic text-gray-400">Sin movimientos.</td></tr>}
      <Total label={totalLabel} value={section.total} />
    </>
  )
}

export function Total({ label, value, strong }) {
  const style = strong ? 'bg-emerald-950 text-white font-black' : 'bg-emerald-50/60 text-emerald-950 font-bold'
  return (
    <tr className={style}>
      <td colSpan="2" className="px-3 py-2.5">{label}</td>
      <td className="px-3 py-2.5 text-right font-mono whitespace-nowrap">{amount(value)}</td>
    </tr>
  )
}
