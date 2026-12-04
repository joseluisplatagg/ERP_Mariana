import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { faTrash, faUserPlus } from '@fortawesome/free-solid-svg-icons'
import { input, link } from '../HumanResources/Employee/attendance/ui'
import { money } from '../Inventory/shared/format'

/** Servicio de la orden con su cantidad y los operarios entre los que se reparte. */
export default function OrderLine({ line, employees, onChange, onRemove }) {
  const { service, quantity, operators } = line
  const total = operators.reduce((sum, item) => sum + Number(item.percent || 0), 0)
  const setOperator = (index, values) =>
    onChange({ operators: operators.map((item, i) => (i === index ? { ...item, ...values } : item)) })

  return (
    <li className="border border-gray-100 rounded-xl p-3 flex flex-col gap-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-xs font-bold text-gray-900">{service.name}</p>
          <p className={`text-[11px] font-medium ${service.price === null ? 'text-amber-700' : 'text-gray-500'}`}>
            {service.price === null
              ? service.priceNote
              : `${money(service.price)} por unidad · ${service.includesTax ? 'IVA incluido' : 'más IVA'}`}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <input
            type="number" min="1" step="1" value={quantity} aria-label={`Cantidad de ${service.name}`}
            onChange={(e) => onChange({ quantity: Math.max(1, Math.floor(Number(e.target.value)) || 1) })}
            className={`${input} !w-16 text-center`}
          />
          <button type="button" onClick={onRemove} aria-label={`Quitar ${service.name}`} className="text-rose-600 cursor-pointer p-2">
            <FontAwesomeIcon icon={faTrash} />
          </button>
        </div>
      </div>

      {operators.map((operator, index) => (
        <div key={index} className="flex gap-2 items-center">
          <select className={input} value={operator.employeeId} aria-label="Operario" onChange={(e) => setOperator(index, { employeeId: e.target.value })}>
            <option value="">— Operario —</option>
            {employees.map((employee) => (
              <option key={employee.id} value={employee.id} disabled={operators.some((item, i) => i !== index && item.employeeId === String(employee.id))}>
                {employee.name} {employee.lastName}
              </option>
            ))}
          </select>
          <input
            type="number" min="0.01" max="100" step="0.01" value={operator.percent} aria-label="Porcentaje"
            onChange={(e) => setOperator(index, { percent: e.target.value })} className={`${input} !w-20`}
          />
          <span className="text-xs font-bold text-gray-400">%</span>
          <button type="button" aria-label="Quitar operario" onClick={() => onChange({ operators: operators.filter((_, i) => i !== index) })} className="text-rose-600 cursor-pointer p-2">
            <FontAwesomeIcon icon={faTrash} />
          </button>
        </div>
      ))}

      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => onChange({ operators: [...operators, { employeeId: '', percent: total < 100 ? 100 - total : '' }] })}
          className={`${link} text-emerald-900`}
        >
          <FontAwesomeIcon className="mr-1.5" icon={faUserPlus} />Agregar operario
        </button>
        {operators.length > 0 && (
          <span className={`text-[11px] font-bold ${Math.abs(total - 100) < 0.001 ? 'text-emerald-700' : 'text-amber-700'}`}>
            Reparto: {total} %
          </span>
        )}
      </div>
    </li>
  )
}
