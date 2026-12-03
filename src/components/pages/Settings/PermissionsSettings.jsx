import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { faPlus, faUserShield } from '@fortawesome/free-solid-svg-icons'
import { useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { rolesApi } from '../../../api/security'
import useUser from '../../../hooks/useUser'
import { card, errorBox, primary } from '../HumanResources/Employee/attendance/ui'
import PermissionMatrix from './roles/PermissionMatrix'
import { RoleCard, RoleCreateForm } from './roles/RoleForm'

export default function PermissionsSettings() {
  const queryClient = useQueryClient()
  const me = useUser().data
  // La API valida los permisos; aquí solo se ocultan las acciones no permitidas.
  const can = (permission) => Boolean(me?.permissions.includes(permission))

  const [selectedId, setSelectedId] = useState(null)
  const [creating, setCreating] = useState(null) // null · { source }

  const roles = useQuery({ queryKey: ['roles', 'list'], queryFn: rolesApi.list })
  const roleId = selectedId ?? roles.data?.[0]?.id
  const detail = useQuery({ queryKey: ['roles', 'detail', roleId], queryFn: () => rolesApi.detail(roleId), enabled: Boolean(roleId) })

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ['roles'] })
    queryClient.invalidateQueries({ queryKey: ['users'] })
    queryClient.invalidateQueries({ queryKey: ['current-user'] })
  }
  const select = (id) => { setSelectedId(id); setCreating(null) }
  const error = roles.error ?? detail.error

  return (
    <div className="w-full flex flex-col gap-4 text-left">
      <div className={`${card} flex flex-wrap items-center justify-between gap-3`}>
        <div>
          <h2 className="text-base font-black text-gray-900 tracking-tight">
            <FontAwesomeIcon className="mr-2 text-emerald-900" icon={faUserShield} />Roles y permisos
          </h2>
          <p className="text-[11px] font-bold text-gray-400 uppercase tracking-wider">Qué puede ver y hacer cada puesto</p>
        </div>
        {can('roles.crear') && (
          <button type="button" onClick={() => setCreating({ source: null })} className={primary}>
            <FontAwesomeIcon className="mr-1.5" icon={faPlus} />Nuevo rol
          </button>
        )}
      </div>

      {error && <p role="alert" className={errorBox}>{error.message}</p>}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        <div className="lg:col-span-4 flex flex-col gap-2">
          {roles.isPending && <p className="text-xs text-gray-400">Cargando roles…</p>}
          {roles.data?.map((role) => {
            const active = role.id === roleId
            return (
              <button
                key={role.id}
                type="button"
                aria-pressed={active}
                onClick={() => select(role.id)}
                className={`w-full p-3 rounded-xl border text-left cursor-pointer flex flex-col gap-1
                  ${active ? 'bg-emerald-900 border-emerald-900 text-white' : 'bg-white border-gray-200 text-gray-900'}`}
              >
                <span className="text-xs font-bold">
                  <FontAwesomeIcon className="mr-1.5" icon={faUserShield} />{role.name}{role.isActive ? '' : ' (inactivo)'}
                </span>
                <span className={`text-[11px] font-medium ${active ? 'text-emerald-100' : 'text-gray-500'}`}>{role.description}</span>
              </button>
            )
          })}
        </div>

        <div className="lg:col-span-8 flex flex-col gap-4 min-w-0">
          {creating ? (
            <RoleCreateForm
              key={creating.source?.id ?? 'new'}
              source={creating.source}
              onCancel={() => setCreating(null)}
              onCreated={(id) => { refresh(); select(id) }}
            />
          ) : detail.data && (
            <>
              <RoleCard
                key={`${detail.data.id}-${detail.data.version}`}
                role={detail.data}
                can={can}
                onChanged={refresh}
                onClone={() => setCreating({ source: detail.data })}
              />
              {can('permisos.ver') ? (
                <PermissionMatrix key={roleId} roleId={roleId} canEdit={can('roles.editar')} onSaved={refresh} />
              ) : (
                <p className={`${card} text-xs text-gray-500`}>Su cuenta no tiene el permiso para consultar la matriz de permisos.</p>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  )
}
