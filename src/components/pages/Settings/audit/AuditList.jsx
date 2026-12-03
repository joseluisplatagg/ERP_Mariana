import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { faChevronLeft, faChevronRight, faEraser, faRotateRight } from '@fortawesome/free-solid-svg-icons'
import { card, errorBox, input, label, link, secondary } from '../../HumanResources/Employee/attendance/ui'

/** Marco común de las dos pestañas: filtros, tabla y paginación. */
export default function AuditList({ audit, filters, columns, noun, emptyText, children }) {
  const { list, filter, filters: values, page, setPage, pageSize, setPageSize } = audit
  const items = list.data?.items ?? []

  return (
    <>
      <div className={`${card} flex flex-col gap-3`}>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end">
          {filters}
          <label className={label}>Desde
            <input type="date" className={input} max={values.to || undefined} {...filter('from')} />
          </label>
          <label className={label}>Hasta
            <input type="date" className={input} min={values.from || undefined} {...filter('to')} />
          </label>
        </div>
        <div className="flex flex-wrap justify-end gap-2">
          <button type="button" disabled={!audit.isFiltered} onClick={audit.clear} className={secondary}>
            <FontAwesomeIcon className="mr-1.5" icon={faEraser} />Limpiar filtros
          </button>
          <button type="button" disabled={list.isFetching} onClick={() => list.refetch()} className={secondary}>
            <FontAwesomeIcon className="mr-1.5" icon={faRotateRight} />{list.isFetching ? 'Consultando…' : 'Actualizar'}
          </button>
        </div>
      </div>

      {list.error && <p role="alert" className={errorBox}>{list.error.message}</p>}

      <div className="bg-white rounded-2xl border border-gray-100 shadow-2xs overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="bg-emerald-900 text-emerald-100 text-[11px] uppercase tracking-wider">
              {columns.map(([title, style = '']) => <th key={title} className={`p-3 ${style}`}>{title}</th>)}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100 font-semibold text-gray-700">
            {items.map(children)}
            {items.length === 0 && (
              <tr>
                <td colSpan={columns.length} className="p-8 text-center text-gray-400 italic">
                  {list.isPending ? 'Cargando…' : list.error ? 'No se pudo cargar la información.' : emptyText}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 text-xs font-semibold text-gray-500">
        <span>{list.data?.totalCount ?? 0} {noun} · página {page} de {Math.max(1, list.data?.totalPages ?? 1)}</span>
        <div className="flex flex-wrap items-center gap-3">
          <div className="w-36">
            <select aria-label="Renglones por página" className={input} value={pageSize} onChange={(e) => setPageSize(Number(e.target.value))}>
              {[20, 50, 100].map((size) => <option key={size} value={size}>{size} por página</option>)}
            </select>
          </div>
          <button type="button" disabled={page === 1} onClick={() => setPage(page - 1)} className={link}><FontAwesomeIcon className="mr-1.5" icon={faChevronLeft} />Anterior</button>
          <button type="button" disabled={!list.data?.hasNextPage} onClick={() => setPage(page + 1)} className={link}>Siguiente<FontAwesomeIcon className="ml-1.5" icon={faChevronRight} /></button>
        </div>
      </div>
    </>
  )
}
