import { faTableColumns } from '@fortawesome/free-solid-svg-icons'
import { card } from '../HumanResources/Employee/attendance/ui'
import useCatalog from '../Inventory/shared/useCatalog'
import { Errors, PageHeader } from '../Inventory/shared/ui'
import PendingNotice from './PendingNotice'

const BAY_TYPES = { LAVADO: 'Lavado', SECADO: 'Secado', DETALLADO: 'Detallado', MOVIL: 'Móvil' }

export default function Board() {
  const statuses = useCatalog('order-statuses')
  const bays = useCatalog('bays')
  // Cancelada no tiene secuencia: va al final.
  const columns = [...statuses.active].sort((a, b) => (a.sequence ?? Infinity) - (b.sequence ?? Infinity))
  const nameOf = (code) => statuses.items.find((status) => status.code === code)?.name ?? code

  return (
    <div className="w-full flex flex-col gap-4 text-left">
      <PageHeader icon={faTableColumns} title="Tablero de piso" subtitle="Estatus de orden y bahías" />
      <PendingNotice>
        Los estatus y las bahías son los de Catálogos. Las órdenes, la ocupación y los tiempos aparecerán cuando la API los tenga.
      </PendingNotice>
      <Errors of={[statuses.error, bays.error]} />

      <section aria-label="Estatus" className="flex flex-col sm:flex-row gap-3 sm:overflow-x-auto pb-2">
        {statuses.isPending && <p className="text-xs italic text-gray-400">Cargando estatus…</p>}
        {columns.map((status) => (
          <div key={status.id} className={`${card} sm:w-52 sm:shrink-0 flex flex-col gap-2`}>
            <h3 className="text-xs font-black text-gray-900"><span className="font-mono text-emerald-800">{status.code}</span> · {status.name}</h3>
            <p className="text-[11px] font-medium text-gray-500">
              {status.nextCodes?.length ? `Pasa a: ${status.nextCodes.map(nameOf).join(', ')}` : 'Estatus final'}
            </p>
            <p className="text-[11px] italic text-gray-400 border border-dashed border-gray-200 rounded-lg p-3 text-center">Sin datos de órdenes</p>
          </div>
        ))}
      </section>

      <section className="flex flex-col gap-2">
        <h3 className="text-xs font-bold uppercase tracking-wider text-gray-500">Bahías</h3>
        {bays.active.length === 0 && (
          <p className={`${card} text-xs italic text-gray-400`}>{bays.isPending ? 'Cargando bahías…' : bays.error ? 'No se pudieron cargar las bahías.' : 'No hay bahías activas en Catálogos.'}</p>
        )}
        <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {bays.active.map((bay) => (
            <li key={bay.id} className={card}>
              <p className="text-xs font-bold text-gray-900">{bay.name}</p>
              <p className="text-[11px] font-medium text-gray-500">{bay.code} · {BAY_TYPES[bay.type] ?? bay.type} · capacidad {bay.capacity}</p>
              {bay.location && <p className="text-[11px] text-gray-400">{bay.location}</p>}
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}
