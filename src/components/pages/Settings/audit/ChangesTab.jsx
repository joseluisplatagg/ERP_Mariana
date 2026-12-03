import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { faEye, faEyeSlash } from '@fortawesome/free-solid-svg-icons'
import { Fragment, useState } from 'react'
import { auditApi } from '../../../../api/audit'
import { input, label, link } from '../../HumanResources/Employee/attendance/ui'
import { dateTime } from '../format'
import AuditList from './AuditList'
import useAuditList from './useAuditList'

const EMPTY = { entity: '', entityId: '', user: '', from: '', to: '' }

// Sugerencias (tablas de seguridad); la bitácora también guarda las de otros módulos.
const ENTITIES = ['usuarios', 'usuario_perfiles', 'usuario_roles', 'roles', 'rol_permisos', 'permisos', 'modulos']

// AuditActions de la API.
const ACTIONS = {
  creado: ['Creado', 'bg-emerald-50 text-emerald-700'],
  modificado: ['Modificado', 'bg-amber-50 text-amber-700'],
  eliminado: ['Eliminado', 'bg-rose-50 text-rose-700'],
  restaurado: ['Restaurado', 'bg-sky-50 text-sky-700'],
}

const COLUMNS = [['Fecha'], ['Usuario', 'hidden md:table-cell'], ['Registro'], ['Acción'], ['Detalle', 'text-right']]

const show = (value) => {
  if (value === null || value === undefined || value === '') return '—'
  if (typeof value === 'boolean') return value ? 'Sí' : 'No'
  return typeof value === 'object' ? JSON.stringify(value) : String(value)
}

/** `changes` es { campo: { before, after } }. */
function ChangeDetail({ changes }) {
  const fields = Object.entries(changes ?? {})
  if (fields.length === 0) return <p className="text-gray-400 italic">Sin detalle de campos.</p>
  return (
    <dl className="flex flex-col gap-2">
      {fields.map(([field, change]) => (
        <div key={field} className="grid grid-cols-1 sm:grid-cols-3 gap-1 sm:gap-3">
          <dt className="font-bold text-gray-900 break-all">{field}</dt>
          <dd className="break-all"><span className="text-gray-400">Antes: </span>{show(change?.before)}</dd>
          <dd className="break-all"><span className="text-gray-400">Después: </span>{show(change?.after)}</dd>
        </div>
      ))}
    </dl>
  )
}

export default function ChangesTab() {
  const audit = useAuditList('changes', auditApi.changes, EMPTY)
  const [openId, setOpenId] = useState(null)

  return (
    <AuditList
      audit={audit}
      columns={COLUMNS}
      noun="cambios"
      emptyText="No hay cambios con esos filtros."
      filters={
        <>
          <label className={label}>Entidad (tabla)
            <input className={input} list="audit-entities" maxLength={100} placeholder="Nombre exacto" {...audit.filter('entity')} />
            <datalist id="audit-entities">
              {ENTITIES.map((entity) => <option key={entity} value={entity} />)}
            </datalist>
          </label>
          <label className={label}>Id del registro
            <input className={input} maxLength={100} placeholder="Id exacto" {...audit.filter('entityId')} />
          </label>
          <label className={label}>Usuario
            <input className={input} maxLength={256} placeholder="Quién hizo el cambio" {...audit.filter('user')} />
          </label>
        </>
      }
    >
      {(entry) => {
        const open = openId === entry.id
        const [action, style] = ACTIONS[entry.action] ?? [entry.action, 'bg-gray-100 text-gray-500']
        return (
          <Fragment key={entry.id}>
            <tr className={open ? 'bg-emerald-50' : 'hover:bg-emerald-50/40'}>
              <td className="p-3">
                {dateTime(entry.occurredAt)}
                <span className="block md:hidden text-gray-400 break-all">{entry.userName || '—'}</span>
              </td>
              <td className="p-3 hidden md:table-cell break-all">{entry.userName || '—'}</td>
              <td className="p-3">
                <span className="block font-bold text-gray-900 break-all">{entry.entity}</span>
                <span className="block text-gray-400 break-all">{entry.entityId}</span>
              </td>
              <td className="p-3"><span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${style}`}>{action}</span></td>
              <td className="p-3 text-right">
                <button type="button" aria-expanded={open} onClick={() => setOpenId(open ? null : entry.id)} className={`${link} text-emerald-700 whitespace-nowrap`}>
                  <FontAwesomeIcon className="mr-1.5" icon={open ? faEyeSlash : faEye} />{open ? 'Ocultar' : 'Ver'}
                </button>
              </td>
            </tr>
            {open && (
              <tr className="bg-gray-50">
                <td colSpan={COLUMNS.length} className="p-4"><ChangeDetail changes={entry.changes} /></td>
              </tr>
            )}
          </Fragment>
        )
      }}
    </AuditList>
  )
}
