import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { faChevronLeft, faChevronRight, faEraser, faRotateRight } from '@fortawesome/free-solid-svg-icons'
import { card, errorBox, link, secondary } from '../../HumanResources/Employee/attendance/ui'

export function PageHeader({ icon, title, subtitle, children }) {
  return (
    <div className={`${card} flex flex-wrap items-center justify-between gap-3`}>
      <div>
        <h2 className="text-base font-black text-gray-900 tracking-tight">
          <FontAwesomeIcon className="mr-2 text-emerald-900" icon={icon} />{title}
        </h2>
        <p className="text-[11px] font-bold text-gray-400 uppercase tracking-wider">{subtitle}</p>
      </div>
      {children}
    </div>
  )
}

export function Badge({ map, value }) {
  const [text, style] = map[value] ?? [value, 'bg-gray-100 text-gray-500']
  return <span className={`inline-block text-[10px] font-bold px-2 py-0.5 rounded-full whitespace-nowrap ${style}`}>{text}</span>
}

/** Mensajes de error sin repetir. */
export function Errors({ of }) {
  const messages = [...new Set(of.filter(Boolean).map((error) => error.message))]
  return messages.map((message) => <p key={message} role="alert" className={errorBox}>{message}</p>)
}

export function Table({ columns, empty, children }) {
  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-2xs overflow-x-auto">
      <table className="w-full text-left text-xs">
        <thead>
          <tr className="bg-emerald-900 text-emerald-100 text-[11px] uppercase tracking-wider">
            {columns.map(([title, style = '']) => <th key={title} className={`p-3 ${style}`}>{title}</th>)}
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100 font-semibold text-gray-700">
          {children}
          {empty && <tr><td colSpan={columns.length} className="p-8 text-center text-gray-400 italic">{empty}</td></tr>}
        </tbody>
      </table>
    </div>
  )
}

/** Filtros, tabla y paginación de un `usePagedList`. */
export function PagedTable({ paged, filters, columns, noun, emptyText, errors = [], children }) {
  const { list, page, setPage } = paged
  const items = list.data?.items ?? []
  let empty = null
  if (items.length === 0) empty = list.isPending ? 'Cargando…' : list.error ? 'No se pudo cargar la información.' : emptyText

  return (
    <>
      <div className={`${card} flex flex-col gap-3`}>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-end">{filters}</div>
        <div className="flex flex-wrap justify-end gap-2">
          <button type="button" disabled={!paged.isFiltered} onClick={paged.clear} className={secondary}>
            <FontAwesomeIcon className="mr-1.5" icon={faEraser} />Limpiar filtros
          </button>
          <button type="button" disabled={list.isFetching} onClick={() => list.refetch()} className={secondary}>
            <FontAwesomeIcon className="mr-1.5" icon={faRotateRight} />{list.isFetching ? 'Consultando…' : 'Actualizar'}
          </button>
        </div>
      </div>

      <Errors of={[list.error, ...errors]} />

      <Table columns={columns} empty={empty}>{items.map(children)}</Table>

      <div className="flex flex-wrap items-center justify-between gap-3 text-xs font-semibold text-gray-500">
        <span>{list.data?.totalCount ?? 0} {noun} · página {page} de {Math.max(1, list.data?.totalPages ?? 1)}</span>
        <div className="flex gap-3">
          <button type="button" disabled={page === 1} onClick={() => setPage(page - 1)} className={link}><FontAwesomeIcon className="mr-1.5" icon={faChevronLeft} />Anterior</button>
          <button type="button" disabled={!list.data?.hasNextPage} onClick={() => setPage(page + 1)} className={link}>Siguiente<FontAwesomeIcon className="ml-1.5" icon={faChevronRight} /></button>
        </div>
      </div>
    </>
  )
}

/** Selector sobre un catálogo de `useCatalog`. */
export function Options({ items, labelOf, empty }) {
  return (
    <>
      <option value="">{empty}</option>
      {items.map((item) => <option key={item.id} value={item.id}>{labelOf(item.id)}</option>)}
    </>
  )
}
