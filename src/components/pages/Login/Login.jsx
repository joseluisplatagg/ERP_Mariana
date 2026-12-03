import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { faCircleQuestion, faRightToBracket } from '@fortawesome/free-solid-svg-icons'
import { useState } from 'react';
import { Link, useRouter, useSearch } from '@tanstack/react-router';
import { faKey, faUser } from '@fortawesome/free-solid-svg-icons';
import { AuthLayout, AuthField, cardClass, buttonClass, linkClass } from './AuthLayout'
import AlertComponent from '../../layouts/Alert';
import { useLogin } from '../../../hooks/useLogin';


const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const router = useRouter();
  const { redirect } = useSearch({ strict: false });
  const { mutate, isPending, error } = useLogin();

  const handleSubmit = (event) => {
    event.preventDefault();
    // Solo rutas internas: nunca se redirige a otro sitio.
    const target = /^\/(?![/\\])/.test(redirect ?? '') ? redirect : '/homePage';
    mutate({ email, password }, { onSuccess: () => router.history.push(target) });
  };

  return (
    <AuthLayout title='Ingresa'>
      <form onSubmit={handleSubmit} className={cardClass}>
        {error ? <AlertComponent message={error.message} type='error' /> : null}

        <AuthField id='email' label='Correo' icon={faUser} type='email' autoComplete='email'
          placeholder='usuario@empresa.com' value={email} onChange={(e) => setEmail(e.target.value)} />
        <AuthField id='password' label='Contraseña' icon={faKey} type='password' autoComplete='current-password'
          placeholder='••••••••' value={password} onChange={(e) => setPassword(e.target.value)} />

        <button className={buttonClass} type='submit' disabled={isPending}>
          <FontAwesomeIcon className='mr-1.5' icon={faRightToBracket} />
          {isPending ? 'Iniciando ...' : 'Iniciar Sesión'}
        </button>

        <Link to='/forgotPassword' className={linkClass}>
          <FontAwesomeIcon className='mr-1.5' icon={faCircleQuestion} />¿Olvidaste tu contraseña?
        </Link>
      </form>
    </AuthLayout>
  );
};

export default Login;