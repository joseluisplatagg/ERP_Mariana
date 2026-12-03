import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { faBan, faFloppyDisk, faPlus, faRotateLeft, faTrash, faXmark } from '@fortawesome/free-solid-svg-icons'
import { useState } from 'react'
import { useMutation, useQuery } from '@tanstack/react-query'
import { rolesApi, usersApi } from '../../../../api/security'
import { card, errorBox, input, label, link, primary, secondary } from '../../HumanResources/Employee/attendance/ui'
import { dateTime } from '../format'

function ProfileForm({ profile, canEdit, onSaved }) {
  const [form, setForm] = useState({ firstName: profile.firstName, lastName: profile.lastName, phone: profile.phone ?? '' })
  const editable = canEdit && profile.isActive
  const field = (name) => ({ value: form[name], disabled: !editable, onChange: (e) => setForm({ ...form, [name]: e.target.value }) })
  const save = useMutation({
    mutationFn: () => usersApi.update(profile.userId, { ...form, phone: form.phone.trim() || null, version: profile.version }),
    onSuccess: onSaved,
  })

  const handleSubmit = (event) => {
    event.preventDefault()
    save.mutate()
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-3">
      {save.error && <p role="alert" className={errorBox}>{save.error.message}</p>}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <label className={label}>Nombre
          <input className={input} required maxLength={100} {...field('firstName')} />
        </label>
        <label className={label}>Apellidos
          <input className={input} required maxLength={100} {...field('lastName')} />
        </label>
      </div>
      <label className={label}>Teléfono
        <input className={input} type="tel" maxLength={30} {...field('phone')} />
      </label>
      {editable && (
        <div className="flex justify-end">
          <button type="submit" disabled={save.isPending} className={primary}>
            <FontAwesomeIcon className="mr-1.5" icon={faFloppyDisk} />{save.isPending ? 'Guardando…' : 'Guardar datos'}
          </button>
        </div>
      )}
    </form>
  )
}

function UserRoles({ userId, assigned, roles, canAssign, isSelf, onChanged }) {
  const [roleId, setRoleId] = useState('')
  const change = useMutation({ mutationFn: (run) => run(), onSuccess: () => { setRoleId(''); onChanged() } })
  const available = roles.filter((role) => role.isActive && !assigned.includes(role.name))

  const remove = (role) => {
    if (window.confirm(`¿Quitar el rol ${role.name} a este usuario?`)) change.mutate(() => rolesApi.remove(userId, role.id))
  }

  return (
    <section className="flex flex-col gap-2 border-t border-gray-100 pt-4">
      <h4 className="text-[11px] font-bold uppercase tracking-wider text-gray-500">Roles</h4>
      {change.error && <p role="alert" className={errorBox}>{change.error.message}</p>}
      {assigned.length === 0 && <p className="text-xs text-amber-700">Sin roles: solo puede ver el inicio y su jornada.</p>}
      <ul className="flex flex-col gap-1.5">
        {assigned.map((name) => {
          const role = roles.find((item) => item.name === name)
          return (
            <li key={name} className="flex items-center justify-between gap-3 bg-emerald-50 rounded-xl px-3 py-2 text-xs font-bold text-emerald-900">
              <span>{name}{role && !role.isActive ? ' (inactivo)' : ''}</span>
              {canAssign && role && !isSelf && (
                <button type="button" disabled={change.isPending} onClick={() => remove(role)} className={`${link} text-rose-600`}>
                  <FontAwesomeIcon className="mr-1.5" icon={faTrash} />Quitar
                </button>
              )}
            </li>
          )
        })}
      </ul>
      {canAssign && available.length > 0 && (
        <div className="flex gap-2">
          <select aria-label="Rol por asignar" className={input} value={roleId} onChange={(e) => setRoleId(e.target.value)}>
            <option value="">Agregar un rol…</option>
            {available.map((role) => <option key={role.id} value={role.id}>{role.name}</option>)}
          </select>
          <button type="button" disabled={!roleId || change.isPending} onClick={() => change.mutate(() => rolesApi.assign(userId, Number(roleId)))} className={`${primary} whitespace-nowrap`}>
            <FontAwesomeIcon className="mr-1.5" icon={faPlus} />Asignar
          </button>
        </div>
      )}
      {isSelf && <p className="text-[11px] text-gray-400">No puede quitarse roles a sí mismo.</p>}
    </section>
  )
}

/** Ficha de un usuario: datos, roles y estado de la cuenta. */
export default function UserDetail({ userId, roles, can, currentUserId, warning, onChanged, onClose }) {
  const profile = useQuery({ queryKey: ['users', 'profile', userId], queryFn: () => usersApi.profile(userId) })
  const access = useQuery({ queryKey: ['users', 'access', userId], queryFn: () => rolesApi.userAccess(userId) })
  const status = useMutation({
    mutationFn: (active) => (active ? usersApi.activate(userId) : usersApi.deactivate(userId)),
    onSuccess: onChanged,
  })

  const isSelf = userId === currentUserId
  const error = profile.error ?? access.error ?? status.error
  const data = profile.data

  const deactivate = () => {
    if (window.confirm('¿Inactivar este usuario? No podrá iniciar sesión y se cerrarán sus sesiones.')) status.mutate(false)
  }

  return (
    <div className={`${card} flex flex-col gap-4`}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="text-sm font-black text-gray-900">{data ? `${data.firstName} ${data.lastName}` : 'Usuario'}</h3>
          <p className="text-xs font-semibold text-gray-500 break-all">{access.data?.email}</p>
        </div>
        <button type="button" onClick={onClose} className={`${link} text-gray-500`}>
          <FontAwesomeIcon className="mr-1.5" icon={faXmark} />Cerrar
        </button>
      </div>

      {warning && <p role="alert" className="text-xs font-semibold text-amber-800 bg-amber-50 border border-amber-100 rounded-xl p-3">{warning}</p>}
      {error && <p role="alert" className={errorBox}>{error.message}</p>}
      {profile.isPending && <p className="text-xs text-gray-400">Cargando…</p>}

      {data && (
        <>
          {!data.isActive && <p className="text-xs font-bold text-rose-600">Usuario inactivo: reactívelo para editar sus datos.</p>}
          <ProfileForm key={data.version} profile={data} canEdit={can('usuarios.editar')} onSaved={onChanged} />
        </>
      )}

      {access.data && (
        <UserRoles userId={userId} assigned={access.data.roles} roles={roles} canAssign={can('roles.editar')} isSelf={isSelf} onChanged={onChanged} />
      )}

      {data && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-gray-100 pt-4">
          <p className="text-[11px] text-gray-500">
            Alta: {dateTime(data.createdAt)}<br />Última actualización: {dateTime(data.updatedAt)}
          </p>
          {can('usuarios.editar') && !isSelf && (data.isActive ? (
            <button type="button" disabled={status.isPending} onClick={deactivate} className={`${secondary} text-rose-600`}>
              <FontAwesomeIcon className="mr-1.5" icon={faBan} />Inactivar
            </button>
          ) : (
            <button type="button" disabled={status.isPending} onClick={() => status.mutate(true)} className={secondary}>
              <FontAwesomeIcon className="mr-1.5" icon={faRotateLeft} />Reactivar
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
