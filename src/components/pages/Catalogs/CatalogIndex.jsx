import { Link } from '@tanstack/react-router'
import { canOpen } from '../../../access/permissions'
import { CATALOGS, GROUPS } from '../../../catalogs/definitions'
import useUser from '../../../hooks/useUser'

export default function CatalogIndex() {
  const permissions = useUser().data?.permissions
  const catalogs = CATALOGS.filter((catalog) => canOpen(`/catalogs/${catalog.path}`, permissions))

  return (
    <div className="w-full flex flex-col gap-6 text-left">
      <h2 className="text-base font-black text-gray-900 tracking-tight">Catálogos del sistema</h2>
      {GROUPS.filter((group) => catalogs.some((catalog) => catalog.group === group)).map((group) => (
        <section key={group} className="flex flex-col gap-2">
          <h3 className="text-[11px] font-bold text-gray-400 uppercase tracking-wider">{group}</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {catalogs.filter((catalog) => catalog.group === group).map((catalog) => (
              <Link
                key={catalog.path}
                to="/catalogs/$catalogKey"
                params={{ catalogKey: catalog.path }}
                className="bg-white p-4 rounded-xl border border-gray-100 shadow-2xs text-xs font-bold text-emerald-950 hover:border-emerald-300"
              >
                {catalog.title}
              </Link>
            ))}
          </div>
        </section>
      ))}
    </div>
  )
}
