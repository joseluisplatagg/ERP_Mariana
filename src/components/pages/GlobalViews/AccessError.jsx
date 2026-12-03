import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { faRightFromBracket, faRotateRight } from '@fortawesome/free-solid-svg-icons'
import { useRouter } from '@tanstack/react-router'
import { logout } from '../../../api/auth'

/** No se pudo comprobar el acceso (p. ej. la API no responde): no se muestra la pantalla privada. */
export default function AccessError({ error }) {
  const router = useRouter()
  const handleLogout = async () => {
    await logout()
    router.navigate({ to: '/login' })
  }

  return (
    <div role="alert" className="min-h-screen flex flex-col items-center justify-center gap-3 p-6 text-center">
      <h1 className="text-lg font-bold text-gray-900">No se pudo verificar su acceso</h1>
      <p className="text-sm text-gray-600">{error.message}</p>
      <div className="flex gap-2">
        <button type="button" onClick={() => router.invalidate()} className="px-4 py-2 rounded-xl text-xs font-bold bg-emerald-900 text-white cursor-pointer"><FontAwesomeIcon className='mr-1.5' icon={faRotateRight} />Reintentar</button>
        <button type="button" onClick={handleLogout} className="px-4 py-2 rounded-xl text-xs font-bold border border-gray-300 text-gray-700 cursor-pointer"><FontAwesomeIcon className='mr-1.5' icon={faRightFromBracket} />Cerrar sesión</button>
      </div>
    </div>
  )
}
