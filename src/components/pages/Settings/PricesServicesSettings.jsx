import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { faArrowRight } from '@fortawesome/free-solid-svg-icons'
import { Link } from '@tanstack/react-router'
import { canOpen } from '../../../access/permissions'
import { findCatalog } from '../../../catalogs/definitions'
import useUser from '../../../hooks/useUser'

// Servicios y precios viven en varios catálogos; esta pantalla lleva a ellos.
const RELATED = ['service-categories', 'services', 'packages', 'price-lists', 'price-list-lines']

const PriceServicesSettings = () => {
  const permissions = useUser().data?.permissions
  const catalogs = RELATED.filter((key) => canOpen(`/catalogs/${key}`, permissions)).map(findCatalog)

  return (
    <div className="w-full flex flex-col gap-4 text-left">
      <h2 className="text-base font-black text-gray-900 tracking-tight">Servicios y precios</h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {catalogs.map((catalog) => (
          <Link
            key={catalog.path}
            to="/catalogs/$catalogKey"
            params={{ catalogKey: catalog.path }}
            className="btn flex items-center justify-between gap-3 bg-white p-4 rounded-xl border border-gray-100 shadow-2xs text-xs font-bold text-emerald-950 hover:border-emerald-300"
          >
            {catalog.title}
            <FontAwesomeIcon className="text-emerald-700" icon={faArrowRight} />
          </Link>
        ))}
      </div>
    </div>
  )
}

export default PriceServicesSettings
