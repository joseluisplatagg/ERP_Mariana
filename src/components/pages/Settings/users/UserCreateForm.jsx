import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { faUserPlus, faXmark } from '@fortawesome/free-solid-svg-icons'
import { useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import { rolesApi, usersApi } from '../../../../api/security'
import { card, errorBox, input, label, primary, secondary } from '../../HumanResources/Employee/attendance/ui'

const EMPTY = { firstName: '', lastName: '', email: '', phone: '', password: '', roleId: '' }

/** Alta de cuenta y, si se puede, asignación del rol en el mismo paso. */
export default function UserCreateForm({ roles, canAssign, onCreated, onCancel }) {
  const [form, setForm] = useState(EMPTY)
  const field = (name) => ({ value: form[name], onChange: (e) => setForm({ ...form, [name]: e.target.value }) })

  const create = useMutation({
    mutationFn: async ({ roleId, ...account }) => {
      const userId = await usersApi.register({ ...account, phone: account.phone.trim() || null })
      if (!roleId) return { userId }
      try {
        await rolesApi.assign(userId, Number(roleId))
        return { userId }
      } catch (error) {
        // La cuenta ya existe: se informa para asignar el rol desde su ficha.
        return { userId, warning: `El usuario se creó, pero no se le asignó el rol. ${error.message}` }
      }
    },
    onSuccess: onCreated,
  })

  const handleSubmit = (event) => {
    event.preventDefault()
    create.mutate(form)
  }

  return (
    <form onSubmit={handleSubmit} className={`${card} flex flex-col gap-4`}>
      <h3 className="text-sm font-black text-gray-900">Nuevo usuario</h3>
      {create.error && <p role="alert" className={errorBox}>{create.error.message}</p>}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <label className={label}>Nombre
          <input className={input} required maxLength={100} {...field('firstName')} />
        </label>
        <label className={label}>Apellidos
          <input className={input} required maxLength={100} {...field('lastName')} />
        </label>
      </div>
      <label className={label}>Correo (con él inicia sesión)
        <input className={input} type="email" required maxLength={256} autoComplete="off" {...field('email')} />
      </label>
      <label className={label}>Teléfono (opcional)
        <input className={input} type="tel" maxLength={30} {...field('phone')} />
      </label>
      <label className={label}>Contraseña inicial
        <input className={input} type="password" required minLength={8} maxLength={128} autoComplete="new-password" {...field('password')} />
        <span className="font-medium normal-case tracking-normal text-gray-400">
          Mínimo 8 caracteres, con mayúscula, minúscula y número. Pida a la persona que la cambie al entrar.
        </span>
      </label>
      {canAssign ? (
        <label className={label}>Rol
          <select className={input} required {...field('roleId')}>
            <option value="">Seleccione un rol…</option>
            {roles.filter((role) => role.isActive).map((role) => <option key={role.id} value={role.id}>{role.name}</option>)}
          </select>
        </label>
      ) : (
        <p className="text-xs text-gray-500">Su cuenta no puede asignar roles: el usuario quedará sin permisos hasta que alguien le asigne uno.</p>
      )}

      <div className="flex gap-2 justify-end">
        <button type="button" onClick={onCancel} className={secondary}>
          <FontAwesomeIcon className="mr-1.5" icon={faXmark} />Cancelar
        </button>
        <button type="submit" disabled={create.isPending} className={primary}>
          <FontAwesomeIcon className="mr-1.5" icon={faUserPlus} />{create.isPending ? 'Creando…' : 'Crear usuario'}
        </button>
      </div>
    </form>
  )
}
