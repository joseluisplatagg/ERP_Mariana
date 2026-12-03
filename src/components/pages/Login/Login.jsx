import React , {useState} from 'react';
import { useNavigate } from '@tanstack/react-router';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { faKey, faUser } from '@fortawesome/free-solid-svg-icons';
import Hero from '../../layouts/Hero'
import AlertComponent from '../../layouts/Alert';
import { useLogin } from '../../../hooks/useLogin';


const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const navigate = useNavigate();
  const { mutate, isPending, error } = useLogin();

  const handleSubmit = (event) => {
    event.preventDefault();
    mutate({ email, password }, { onSuccess: () => navigate({ to: '/catalogs' }) });
  };

  return (
    <>
    <div className='bg-radial-[at_25%_25%] from-white to-orange-700/10'>
      <div className=''>
                {error ? (
                    <AlertComponent  message={error.message} type='error'/>
                ) : null}
      </div>

      <div className="">
          <Hero title={"Ingresa"} image={""} className=""/>                
      </div> 

      <section className="w-full max-w-7xl mx-auto px-5  md:py-16 flex flex-col gap-10 ">

        <form onSubmit={handleSubmit} className=' flex flex-col items-center justify-center w-full '>

          <div className='flex items-center justify-center w-full max-w-sm'>
            <FontAwesomeIcon 
              className='pr-2 text-3xl text-cyan-700' 
              icon={faUser} 
            />
            <input 
              className='mb-1 h-9 w-full border border-gray-300 hover:text-emerald-900 placeholder:text-emerald-900 rounded-md shadow-lg shadow-emerald-900 focus:outline-none focus:ring-emerald-900 focus:border-emerald-900 sm:text-sm' 
              placeholder='Correo'
              type="email" 
              id='email'
              value={email} 
              onChange={(e) => setEmail(e.target.value)} 
              required 
            />
          </div>

          <div className='pt-5 flex items-center justify-center w-full max-w-sm'>
            <FontAwesomeIcon 
              className='pr-2 text-3xl text-emerald-900' 
              icon={faKey}
            />
            <input 
              className='h-9 w-full border border-gray-300 hover:text-emerald-900 placeholder:text-emerald-900 rounded-md shadow-lg shadow-emerald-900 focus:outline-none focus:ring-emerald-900 focus:border-emerald-900 sm:text-sm' 
              placeholder='Contraseña'
              type="password" 
              id='password'
              value={password} 
              onChange={(e) => setPassword(e.target.value)} 
              required 
            />
          </div>
          
          <button 
            className='mt-7 border rounded-full w-35 h-10 font-bold border-gray-300 text-white shadow-lg shadow-emerald-900 focus:outline-none focus:ring-emerald-900 focus:border-emerald-900 sm:text-sm bg-emerald-900 hover:text-emerald-900 hover:bg-white transition-colors' 
            type="submit" 
            disabled={isPending}
          >
            {isPending ? 'Iniciando ...' : 'Iniciar Sesión'}
          </button>


        </form>
      </section>
    </div>
      
    </>
  );
};

export default Login;