import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { faBan, faCopy, faFloppyDisk, faPlus, faRotateLeft, faXmark } from '@fortawesome/free-solid-svg-icons'
import { useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import { rolesApi } from '../../../../api/security'
import { card, errorBox, input, label, primary, secondary } from '../../HumanResources/Employee/attendance/ui'

function Fields({ form, setForm, nameLocked, disabled }) {
  const field = (name) => ({ value: form[name], onChange: (e) => setForm({ ...form, [name]: e.target.value }) })
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
      <label className={label}>Nombre del rol
        <input className={input} required maxLength={100} disabled={disabled || nameLocked} {...field('name')} />
      </label>
      <label className={label}>Descripción
        <input className={input} maxLength={300} disabled={disabled} {...field('description')} />
      </label>
    </div>
  )
}

const payload = (form) => ({ name: form.name.trim(), description: form.description.trim() || null })

/** Alta de un rol, vacío o como copia de otro (`source`). Devuelve el id nuevo. */
export function RoleCreateForm({ source, onCreated, onCancel }) {
  const [form, setForm] = useState({ name: source ? `${source.name} (copia)` : '', description: source?.description ?? '' })
  const create = useMutation({
    mutationFn: () => (source ? rolesApi.clone(source.id, payload(form)) : rolesApi.create(payload(form))),
    onSuccess: onCreated,
  })

  const handleSubmit = (event) => {
    event.preventDefault()
    create.mutate()
  }

  return (
    <form onSubmit={handleSubmit} className={`${card} flex flex-col gap-3`}>
      <h3 className="text-sm font-black text-gray-900">{source ? `Duplicar ${source.name}` : 'Nuevo rol'}</h3>
      {create.error && <p role="alert" className={errorBox}>{create.error.message}</p>}
      <Fields form={form} setForm={setForm} />
      {!source && <p className="text-xs text-gray-500">El rol se crea sin permisos; márquelos después de guardarlo.</p>}
      <div className="flex gap-2 justify-end">
        <button type="button" onClick={onCancel} className={secondary}>
          <FontAwesomeIcon className="mr-1.5" icon={faXmark} />Cancelar
        </button>
        <button type="submit" disabled={create.isPending} className={primary}>
          <FontAwesomeIcon className="mr-1.5" icon={faPlus} />{create.isPending ? 'Creando…' : 'Crear rol'}
        </button>
      </div>
    </form>
  )
}

/** Datos y estado de un rol existente. */
export function RoleCard({ role, can, onChanged, onClone }) {
  const [form, setForm] = useState({ name: role.name, description: role.description ?? '' })
  const action = useMutation({ mutationFn: (run) => run(), onSuccess: onChanged })
  const editable = can('roles.editar') && !role.isSystem
  // Los roles base no se renombran ni se inactivan; para una variante se duplican.
  const protectedRole = role.isSystem || role.isBase

  const handleSubmit = (event) => {
    event.preventDefault()
    action.mutate(() => rolesApi.update(role.id, { ...payload(form), version: role.version }))
  }
  const deactivate = () => {
    if (window.confirm(`¿Inactivar el rol ${role.name}? Sus ${role.usersCount} usuario(s) dejarán de tener sus permisos.`)) {
      action.mutate(() => rolesApi.deactivate(role.id))
    }
  }

  return (
    <form onSubmit={handleSubmit} className={`${card} flex flex-col gap-3`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-black text-gray-900">{role.name}</h3>
        <span className="text-[11px] font-bold text-gray-500">
          {role.usersCount} usuario(s){role.isSystem ? ' · de sistema' : role.isBase ? ' · rol base' : ''}{role.isActive ? '' : ' · inactivo'}
        </span>
      </div>
      {action.error && <p role="alert" className={errorBox}>{action.error.message}</p>}
      <Fields form={form} setForm={setForm} disabled={!editable} nameLocked={role.isBase} />
      <div className="flex flex-wrap gap-2 justify-end">
        {can('roles.crear') && !role.isSystem && (
          <button type="button" onClick={onClone} className={secondary}>
            <FontAwesomeIcon className="mr-1.5" icon={faCopy} />Duplicar
          </button>
        )}
        {editable && !protectedRole && (role.isActive ? (
          <button type="button" disabled={action.isPending} onClick={deactivate} className={`${secondary} text-rose-600`}>
            <FontAwesomeIcon className="mr-1.5" icon={faBan} />Inactivar
          </button>
        ) : (
          <button type="button" disabled={action.isPending} onClick={() => action.mutate(() => rolesApi.activate(role.id))} className={secondary}>
            <FontAwesomeIcon className="mr-1.5" icon={faRotateLeft} />Reactivar
          </button>
        ))}
        {editable && (
          <button type="submit" disabled={action.isPending} className={primary}>
            <FontAwesomeIcon className="mr-1.5" icon={faFloppyDisk} />Guardar datos
          </button>
        )}
      </div>
    </form>
  )
}
