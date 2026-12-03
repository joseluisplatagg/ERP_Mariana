import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { faChevronLeft, faChevronRight, faPenToSquare, faUserPlus, faUsers } from '@fortawesome/free-solid-svg-icons'
import { useState } from 'react'
import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query'
import { rolesApi, usersApi } from '../../../api/security'
import useUser from '../../../hooks/useUser'
import { card, errorBox, input, link, primary } from '../HumanResources/Employee/attendance/ui'
import UserCreateForm from './users/UserCreateForm'
import UserDetail from './users/UserDetail'

const PAGE_SIZE = 20

function StatusBadge({ user }) {
  const [text, style] = !user.isActive
    ? ['Inactivo', 'bg-gray-100 text-gray-500']
    : user.isLockedOut
      ? ['Bloqueado', 'bg-amber-50 text-amber-700']
      : ['Activo', 'bg-emerald-50 text-emerald-700']
  return <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${style}`}>{text}</span>
}

export default function UsersSettings() {
  const queryClient = useQueryClient()
  const me = useUser().data
  // La API valida los permisos; aquí solo se ocultan las acciones no permitidas.
  const can = (permission) => Boolean(me?.permissions.includes(permission))

  const [filters, setFilters] = useState({ search: '', isActive: 'true', roleId: '' })
  const [page, setPage] = useState(1)
  const [panel, setPanel] = useState(null) // null · { creating: true } · { userId, warning }

  const query = { ...filters, page, pageSize: PAGE_SIZE }
  const list = useQuery({ queryKey: ['users', 'list', query], queryFn: () => usersApi.search(query), placeholderData: keepPreviousData })
  const roles = useQuery({ queryKey: ['roles', 'list'], queryFn: rolesApi.list, enabled: can('roles.ver') })

  const filter = (name) => ({
    value: filters[name],
    onChange: (e) => { setFilters({ ...filters, [name]: e.target.value }); setPage(1) },
  })

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ['users'] })
    queryClient.invalidateQueries({ queryKey: ['roles'] })
    queryClient.invalidateQueries({ queryKey: ['current-user'] })
  }

  const items = list.data?.items ?? []
  const error = list.error ?? roles.error

  return (
    <div className="w-full flex flex-col gap-4 text-left">
      <div className={`${card} flex flex-col gap-3`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-black text-gray-900 tracking-tight">
              <FontAwesomeIcon className="mr-2 text-emerald-900" icon={faUsers} />Usuarios
            </h2>
            <p className="text-[11px] font-bold text-gray-400 uppercase tracking-wider">Cuentas de acceso y sus roles</p>
          </div>
          {can('usuarios.crear') && (
            <button type="button" onClick={() => setPanel({ creating: true })} className={primary}>
              <FontAwesomeIcon className="mr-1.5" icon={faUserPlus} />Nuevo usuario
            </button>
          )}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          <input aria-label="Buscar" placeholder="Buscar por nombre o correo…" maxLength={100} className={input} {...filter('search')} />
          <select aria-label="Estado" className={input} {...filter('isActive')}>
            <option value="true">Activos</option>
            <option value="false">Inactivos</option>
            <option value="">Todos</option>
          </select>
          {can('roles.ver') && (
            <select aria-label="Rol" className={input} {...filter('roleId')}>
              <option value="">Todos los roles</option>
              {roles.data?.map((role) => <option key={role.id} value={role.id}>{role.name}</option>)}
            </select>
          )}
        </div>
      </div>

      {error && <p role="alert" className={errorBox}>{error.message}</p>}

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
        <div className={`flex flex-col gap-3 ${panel ? 'xl:col-span-7' : 'xl:col-span-12'}`}>
          <div className="bg-white rounded-2xl border border-gray-100 shadow-2xs overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="bg-emerald-900 text-emerald-100 text-[11px] uppercase tracking-wider">
                  <th className="p-3">Usuario</th>
                  <th className="p-3 hidden sm:table-cell">Roles</th>
                  <th className="p-3">Estado</th>
                  <th className="p-3 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 font-semibold text-gray-700">
                {items.map((user) => (
                  <tr key={user.userId} className={panel?.userId === user.userId ? 'bg-emerald-50' : 'hover:bg-emerald-50/40'}>
                    <td className="p-3">
                      <span className="block font-bold text-gray-900">{user.firstName} {user.lastName}</span>
                      <span className="block text-gray-400 break-all">{user.email}</span>
                      <span className="block sm:hidden text-emerald-800">{user.roles.join(', ') || 'Sin rol'}</span>
                    </td>
                    <td className="p-3 hidden sm:table-cell">{user.roles.join(', ') || 'Sin rol'}</td>
                    <td className="p-3"><StatusBadge user={user} /></td>
                    <td className="p-3 text-right">
                      <button type="button" onClick={() => setPanel({ userId: user.userId })} className={`${link} text-emerald-700 whitespace-nowrap`}>
                        <FontAwesomeIcon className="mr-1.5" icon={faPenToSquare} />{can('usuarios.editar') || can('roles.editar') ? 'Editar' : 'Ver'}
                      </button>
                    </td>
                  </tr>
                ))}
                {items.length === 0 && (
                  <tr>
                    <td colSpan={4} className="p-8 text-center text-gray-400 italic">
                      {list.isPending ? 'Cargando…' : list.error ? 'No se pudo cargar la información.' : 'No hay usuarios con esos filtros.'}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          <div className="flex items-center justify-between text-xs font-semibold text-gray-500">
            <span>{list.data?.totalCount ?? 0} usuarios · página {page} de {Math.max(1, list.data?.totalPages ?? 1)}</span>
            <div className="flex gap-3">
              <button type="button" disabled={page === 1} onClick={() => setPage(page - 1)} className={link}><FontAwesomeIcon className="mr-1.5" icon={faChevronLeft} />Anterior</button>
              <button type="button" disabled={!list.data?.hasNextPage} onClick={() => setPage(page + 1)} className={link}>Siguiente<FontAwesomeIcon className="ml-1.5" icon={faChevronRight} /></button>
            </div>
          </div>
        </div>

        {panel && (
          <div className="xl:col-span-5 order-first xl:order-none">
            {panel.creating ? (
              <UserCreateForm
                roles={roles.data ?? []}
                canAssign={can('roles.editar') && can('roles.ver')}
                onCancel={() => setPanel(null)}
                onCreated={(result) => { refresh(); setPanel(result) }}
              />
            ) : (
              <UserDetail
                key={panel.userId}
                userId={panel.userId}
                warning={panel.warning}
                roles={roles.data ?? []}
                can={can}
                currentUserId={me?.userId}
                onChanged={refresh}
                onClose={() => setPanel(null)}
              />
            )}
          </div>
        )}
      </div>
    </div>
  )
}
