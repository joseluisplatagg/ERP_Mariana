import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { faFloppyDisk, faPenToSquare, faXmark } from '@fortawesome/free-solid-svg-icons'
import { useState } from 'react'
import { useMutation, useQuery } from '@tanstack/react-query'
import { getPermissionMatrix, rolesApi } from '../../../../api/security'
import { card, errorBox, primary, secondary } from '../../HumanResources/Employee/attendance/ui'
import { dateTime } from '../format'

const ACTION_LABELS = { ver: 'Ver', crear: 'Crear', editar: 'Editar', eliminar: 'Eliminar' }
const actionLabel = (action) => ACTION_LABELS[action] ?? action

/** Permisos de un rol por módulo y acción. Los roles de sistema los tienen todos y no se editan. */
export default function PermissionMatrix({ roleId, canEdit, onSaved }) {
  const matrix = useQuery({ queryKey: ['roles', 'matrix', roleId], queryFn: () => getPermissionMatrix(roleId) })
  const [draft, setDraft] = useState(null) // null: solo lectura · { ids: Set, version }
  const save = useMutation({
    mutationFn: ({ ids, version }) => rolesApi.setPermissions(roleId, [...ids], version),
    onSuccess: () => { setDraft(null); onSaved() },
  })

  if (matrix.isPending) return <p className={`${card} text-xs text-gray-400`}>Cargando permisos…</p>
  if (matrix.error) return <p role="alert" className={errorBox}>{matrix.error.message}</p>

  const { role, actions, modules } = matrix.data
  const granted = new Set(modules.flatMap((module) => module.permissions).filter((p) => p.granted).map((p) => p.id))
  const selected = draft?.ids ?? granted
  const editable = canEdit && !role.isSystem

  const edit = () => { save.reset(); setDraft({ ids: granted, version: role.version }) }

  // Sin "ver" la pantalla no abre: al marcar otra acción se marca "ver", y al quitar "ver" se quitan las demás.
  const toggle = (module, permission, checked) => {
    const ids = new Set(draft.ids)
    const view = module.permissions.find((p) => p.action === 'ver')
    if (checked) {
      ids.add(permission.id)
      if (view) ids.add(view.id)
    } else if (permission.action === 'ver') {
      module.permissions.forEach((p) => ids.delete(p.id))
    } else {
      ids.delete(permission.id)
    }
    setDraft({ ...draft, ids })
  }

  return (
    <div className={`${card} flex flex-col gap-4`}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-black text-gray-900">Permisos</h3>
          <p className="text-[11px] text-gray-500">
            {role.isSystem
              ? 'Rol de sistema: tiene todos los permisos y no se puede modificar.'
              : `Última modificación: ${dateTime(role.permissionsUpdatedAt)}${role.permissionsUpdatedBy ? ` · ${role.permissionsUpdatedBy}` : ''}`}
          </p>
        </div>
        {editable && !draft && (
          <button type="button" onClick={edit} className={secondary}>
            <FontAwesomeIcon className="mr-1.5" icon={faPenToSquare} />Modificar permisos
          </button>
        )}
      </div>

      {save.error && <p role="alert" className={errorBox}>{save.error.message}</p>}

      <div className="overflow-x-auto border border-gray-100 rounded-xl">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="bg-emerald-900 text-emerald-100 text-[11px] uppercase tracking-wider">
              <th className="p-3">Módulo</th>
              {actions.map((action) => <th key={action} className="p-2 text-center">{actionLabel(action)}</th>)}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100 font-semibold text-gray-700">
            {modules.map((module) => (
              <tr key={module.code} className="hover:bg-emerald-50/40">
                <th scope="row" className="p-3 font-bold text-gray-800">{module.name}</th>
                {actions.map((action) => {
                  const permission = module.permissions.find((p) => p.action === action)
                  return (
                    <td key={action} className="p-2 text-center">
                      {permission ? (
                        <input
                          type="checkbox"
                          aria-label={`${module.name}: ${actionLabel(action)}`}
                          title={permission.description ?? permission.code}
                          disabled={!draft || save.isPending}
                          checked={selected.has(permission.id)}
                          onChange={(e) => toggle(module, permission, e.target.checked)}
                          className="w-4 h-4 accent-emerald-900 disabled:opacity-70"
                        />
                      ) : <span className="text-gray-300">—</span>}
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {draft && (
        <div className="flex gap-2 justify-end">
          <button type="button" onClick={() => setDraft(null)} className={secondary}>
            <FontAwesomeIcon className="mr-1.5" icon={faXmark} />Cancelar
          </button>
          <button type="button" disabled={save.isPending} onClick={() => save.mutate(draft)} className={primary}>
            <FontAwesomeIcon className="mr-1.5" icon={faFloppyDisk} />{save.isPending ? 'Guardando…' : 'Guardar permisos'}
          </button>
        </div>
      )}
    </div>
  )
}
