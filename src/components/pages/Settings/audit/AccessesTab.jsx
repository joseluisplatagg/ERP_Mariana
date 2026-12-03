import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { faFilter, faXmark } from '@fortawesome/free-solid-svg-icons'
import { auditApi } from '../../../../api/audit'
import { input, label, link } from '../../HumanResources/Employee/attendance/ui'
import { dateTime } from '../format'
import AuditList from './AuditList'
import useAuditList from './useAuditList'

const EMPTY = { email: '', userId: '', result: '', from: '', to: '' }

// AccessResults de la API; cualquier otro valor del filtro responde 400.
const RESULTS = {
  exitoso: ['Exitoso', 'bg-emerald-50 text-emerald-700'],
  contrasena_incorrecta: ['Contraseña incorrecta', 'bg-rose-50 text-rose-700'],
  bloqueado: ['Bloqueado', 'bg-amber-50 text-amber-700'],
  cuenta_inactiva: ['Cuenta inactiva', 'bg-gray-100 text-gray-500'],
  correo_desconocido: ['Correo desconocido', 'bg-rose-50 text-rose-700'],
}

const COLUMNS = [['Fecha'], ['Correo'], ['Resultado'], ['Origen', 'hidden xl:table-cell'], ['Acciones', 'text-right']]

export default function AccessesTab() {
  const audit = useAuditList('accesses', auditApi.accesses, EMPTY)
  const { userId } = audit.filters

  return (
    <AuditList
      audit={audit}
      columns={COLUMNS}
      noun="intentos"
      emptyText="No hay accesos con esos filtros."
      filters={
        <>
          <label className={label}>Correo
            <input className={input} maxLength={256} placeholder="Todo o parte del correo" {...audit.filter('email')} />
          </label>
          <label className={label}>Resultado
            <select className={input} {...audit.filter('result')}>
              <option value="">Todos</option>
              {Object.entries(RESULTS).map(([value, [text]]) => <option key={value} value={value}>{text}</option>)}
            </select>
          </label>
          <div className={label}>Cuenta
            {userId ? (
              <button type="button" onClick={() => audit.change({ userId: '' })} className={`${input} cursor-pointer text-left truncate`} title={userId}>
                <FontAwesomeIcon className="mr-1.5" icon={faXmark} />Quitar cuenta {userId.slice(0, 8)}…
              </button>
            ) : (
              <span className="p-2.5 border border-transparent text-xs font-semibold normal-case tracking-normal text-gray-400">Elígela en la tabla</span>
            )}
          </div>
        </>
      }
    >
      {(access) => {
        const [result, style] = RESULTS[access.result] ?? [access.result, 'bg-gray-100 text-gray-500']
        return (
          <tr key={access.id} className="hover:bg-emerald-50/40">
            <td className="p-3">{dateTime(access.occurredAt)}</td>
            <td className="p-3">
              <span className="block font-bold text-gray-900 break-all">{access.email}</span>
              <span className="block xl:hidden text-gray-400 break-all">{access.ipAddress || 'IP no registrada'}</span>
            </td>
            <td className="p-3"><span className={`inline-block text-[10px] font-bold px-2 py-0.5 rounded-full ${style}`}>{result}</span></td>
            <td className="p-3 hidden xl:table-cell">
              <span className="block">{access.ipAddress || 'IP no registrada'}</span>
              <span className="block max-w-56 text-gray-400 truncate" title={access.userAgent ?? undefined}>{access.userAgent || '—'}</span>
            </td>
            <td className="p-3 text-right">
              {access.userId && access.userId !== userId && (
                <button type="button" aria-label="Solo esta cuenta" title="Solo esta cuenta" onClick={() => audit.change({ userId: access.userId })} className={`${link} text-emerald-700 whitespace-nowrap`}>
                  <FontAwesomeIcon className="sm:mr-1.5" icon={faFilter} /><span className="hidden sm:inline">Solo esta cuenta</span>
                </button>
              )}
            </td>
          </tr>
        )
      }}
    </AuditList>
  )
}
