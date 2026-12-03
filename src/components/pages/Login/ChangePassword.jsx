import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { faFloppyDisk } from '@fortawesome/free-solid-svg-icons'
import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { changePassword } from '../../../api/auth'
import { session } from '../../../api/apiClient'
import { card, errorBox, input, label, primary } from '../HumanResources/Employee/attendance/ui'

const EMPTY = { currentPassword: '', newPassword: '', confirmation: '' }

export default function ChangePassword() {
  const queryClient = useQueryClient()
  const [form, setForm] = useState(EMPTY)
  const [mismatch, setMismatch] = useState(false)
  const [required, setRequired] = useState(() => Boolean(session.get()?.mustChangePassword))
  const change = useMutation({
    mutationFn: changePassword,
    onSuccess: () => {
      setForm(EMPTY)
      setRequired(false)
      queryClient.invalidateQueries({ queryKey: ['current-user'] })
    },
  })
  const field = (name) => ({ value: form[name], onChange: (e) => setForm({ ...form, [name]: e.target.value }) })

  const handleSubmit = (event) => {
    event.preventDefault()
    const differs = form.newPassword !== form.confirmation
    setMismatch(differs)
    if (!differs) change.mutate(form)
  }

  const message = mismatch ? 'Las contraseñas no coinciden.' : change.error?.message

  return (
    <form onSubmit={handleSubmit} className={`${card} w-full max-w-md flex flex-col gap-4 text-left`}>
      <h2 className="text-base font-black text-gray-900">Cambiar contraseña</h2>
      {required && <p className="text-xs font-semibold text-amber-800 bg-amber-50 border border-amber-100 rounded-xl p-3">Debe cambiar su contraseña antes de continuar.</p>}
      {message && <p role="alert" className={errorBox}>{message}</p>}
      {change.isSuccess && !message && <p role="status" className="text-xs font-semibold text-emerald-800 bg-emerald-50 rounded-xl p-3">Contraseña actualizada.</p>}
      <label className={label}>Contraseña actual
        <input className={input} type="password" required autoComplete="current-password" {...field('currentPassword')} />
      </label>
      <label className={label}>Contraseña nueva
        <input className={input} type="password" required minLength={8} maxLength={128} autoComplete="new-password" {...field('newPassword')} />
        <span className="font-medium normal-case tracking-normal text-gray-400">Mínimo 8 caracteres, con mayúscula, minúscula y número.</span>
      </label>
      <label className={label}>Confirmar contraseña nueva
        <input className={input} type="password" required autoComplete="new-password" {...field('confirmation')} />
      </label>
      <button type="submit" disabled={change.isPending} className={primary}>
        <FontAwesomeIcon className="mr-1.5" icon={faFloppyDisk} />{change.isPending ? 'Guardando…' : 'Guardar contraseña'}
      </button>
    </form>
  )
}
