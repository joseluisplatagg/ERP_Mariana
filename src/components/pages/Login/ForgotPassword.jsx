
import { faArrowLeft, faKey } from '@fortawesome/free-solid-svg-icons'
import { useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { faPaperPlane, faEnvelope  } from '@fortawesome/free-solid-svg-icons';
import { forgotPassword } from '../../../api/auth'
import Alert from '../../layouts/Alert'
import { AuthLayout, AuthField, cardClass, buttonClass, linkClass } from './AuthLayout'

export default function ForgotPassword() {
  const [email, setEmail] = useState('')
  const { mutate, isPending, isSuccess, error } = useMutation({ mutationFn: forgotPassword })

  const handleSubmit = (e) => {
    e.preventDefault()
    mutate(email)
  }

  // Vista de éxito
  if (isSuccess) {
    return (
      <AuthLayout title='Recuperar'>
        <div className={`${cardClass} items-center text-center`}>
          <FontAwesomeIcon className='text-5xl text-emerald-700' icon={faPaperPlane} />
          <h2 role='status' className='text-xl font-bold text-emerald-950'>Solicitud recibida</h2>
          <p className='text-sm text-gray-600'>
            Si la cuenta <strong className='break-all'>{email}</strong> existe en nuestro sistema, recibirás un enlace o código para restablecer tu contraseña en unos minutos.
          </p>
          <Link to='/resetPassword' className={`${buttonClass} flex items-center justify-center`}>
            <FontAwesomeIcon className='mr-1.5' icon={faKey} />Ya tengo mi código
          </Link>
          <Link to='/login' className={linkClass}><FontAwesomeIcon className='mr-1.5' icon={faArrowLeft} />Regresar al inicio de sesión</Link>
        </div>
      </AuthLayout>
    )
  }

  return (
    <AuthLayout title='Recuperar'>
      <form onSubmit={handleSubmit} className={cardClass}>
        {error && <Alert key={error.message} message={error.message} type='error' />}
        <div className='text-center'>
          <h2 className='text-xl font-bold text-emerald-950'>Recuperar contraseña</h2>
          <p className='mt-2 text-sm text-gray-600'>
            Introduce tu correo electrónico y te enviaremos las instrucciones para restablecer tu contraseña.
          </p>
        </div>

        <AuthField id='recoveryEmail' label='Correo' icon={faEnvelope} type='email' autoComplete='email'
          placeholder='usuario@empresa.com' value={email} onChange={(e) => setEmail(e.target.value)} />

        <button className={buttonClass} type='submit' disabled={isPending}>
          <FontAwesomeIcon className='mr-1.5' icon={faPaperPlane} />
          {isPending ? 'Enviando...' : 'Enviar instrucciones'}
        </button>

        <Link to='/login' className={linkClass}><FontAwesomeIcon className='mr-1.5' icon={faArrowLeft} />Regresar al inicio de sesión</Link>
      </form>
    </AuthLayout>
  )
}
