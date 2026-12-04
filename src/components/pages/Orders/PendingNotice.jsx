import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { faTriangleExclamation } from '@fortawesome/free-solid-svg-icons'

/** La API no tiene órdenes de servicio: las pantallas consultan catálogos pero no guardan. */
export default function PendingNotice({ children }) {
  return (
    <p role="status" className="text-xs font-semibold text-amber-800 bg-amber-50 border border-amber-200 rounded-xl p-3">
      <FontAwesomeIcon className="mr-1.5" icon={faTriangleExclamation} />
      <strong>Vista previa: nada se guarda.</strong> {children}
    </p>
  )
}
