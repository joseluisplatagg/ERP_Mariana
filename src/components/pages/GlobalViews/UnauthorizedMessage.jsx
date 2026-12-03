import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { faHouse } from '@fortawesome/free-solid-svg-icons'
import { Link } from '@tanstack/react-router'

export default function UnauthorizedMessage() {
  return (
    <div className="flex flex-col items-start gap-3 text-left">
      <p role="alert" className="text-sm font-bold text-gray-900">No tiene permiso para ver esta página.</p>
      <Link to="/homePage" className="btn text-xs font-bold text-emerald-900 hover:underline"><FontAwesomeIcon className='mr-1.5' icon={faHouse} />Volver al inicio</Link>
    </div>
  )
}
