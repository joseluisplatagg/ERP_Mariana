import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { faArrowLeft, faFloppyDisk, faRightToBracket, faRotateRight } from '@fortawesome/free-solid-svg-icons'
import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Link, useSearch } from '@tanstack/react-router'
import { faKey, faLock } from '@fortawesome/free-solid-svg-icons'
import { session } from '../../../api/apiClient'
import { resetPassword } from '../../../api/auth'
import Alert from '../../layouts/Alert'
import { AuthLayout, AuthField, cardClass, buttonClass, linkClass } from './AuthLayout'

/** Canjea el enlace (`?token=`) o el código del correo por una contraseña nueva. */
export default function ResetPassword() {
  const search = useSearch({ strict: false })
  const queryClient = useQueryClient()
  const [token, setToken] = useState(search.token ?? '')
  const [newPassword, setNewPassword] = useState('')
  const [confirmation, setConfirmation] = useState('')
  const [mismatch, setMismatch] = useState(false)
  const { mutate, isPending, isSuccess, error } = useMutation({
    mutationFn: resetPassword,
    onSuccess: () => {
      // La API revocó las sesiones: se descarta la de este navegador.
      session.clear()
      queryClient.removeQueries()
    },
  })

  const handleSubmit = (event) => {
    event.preventDefault()
    const differs = newPassword !== confirmation
    setMismatch(differs)
    if (!differs) mutate({ token: token.trim(), newPassword })
  }

  if (isSuccess) {
    return (
      <AuthLayout title='Restablecer'>
        <div className={`${cardClass} text-center`}>
          <h2 role='status' className='text-xl font-bold text-emerald-950'>Contraseña restablecida</h2>
          <p className='text-sm text-gray-600'>Inicia sesión con tu contraseña nueva.</p>
          <Link to='/login' className={`${buttonClass} flex items-center justify-center`}><FontAwesomeIcon className='mr-1.5' icon={faRightToBracket} />Ir al inicio de sesión</Link>
        </div>
      </AuthLayout>
    )
  }

  const message = mismatch ? 'Las contraseñas no coinciden.' : error?.message

  return (
    <AuthLayout title='Restablecer'>
      <form onSubmit={handleSubmit} className={cardClass}>
        {message && <Alert key={message} message={message} type='error' />}
        <div className='text-center'>
          <h2 className='text-xl font-bold text-emerald-950'>Restablecer contraseña</h2>
          <p className='mt-2 text-sm text-gray-600'>
            La contraseña debe tener al menos 8 caracteres, con mayúscula, minúscula y número.
          </p>
        </div>

        {!search.token && (
          <AuthField id='token' label='Código del correo' icon={faKey} autoComplete='one-time-code'
            value={token} onChange={(e) => setToken(e.target.value)} />
        )}
        <AuthField id='newPassword' label='Contraseña nueva' icon={faLock} type='password' autoComplete='new-password'
          value={newPassword} onChange={(e) => setNewPassword(e.target.value)} />
        <AuthField id='confirmation' label='Confirmar contraseña' icon={faLock} type='password' autoComplete='new-password'
          value={confirmation} onChange={(e) => setConfirmation(e.target.value)} />

        <button type='submit' disabled={isPending} className={buttonClass}>
          <FontAwesomeIcon className='mr-1.5' icon={faFloppyDisk} />
          {isPending ? 'Guardando...' : 'Guardar contraseña'}
        </button>

        <Link to='/forgotPassword' className={linkClass}><FontAwesomeIcon className='mr-1.5' icon={faRotateRight} />Pedir otro código</Link>
        <Link to='/login' className={linkClass}><FontAwesomeIcon className='mr-1.5' icon={faArrowLeft} />Regresar al inicio de sesión</Link>
      </form>
    </AuthLayout>
  )
}
