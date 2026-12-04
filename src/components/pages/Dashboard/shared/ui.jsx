import { useIsFetching, useQueryClient } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { faArrowRight, faCalendarDay, faRotateRight } from '@fortawesome/free-solid-svg-icons'
import { canOpen } from '../../../../access/permissions'
import useUser from '../../../../hooks/useUser'
import { card, errorBox, input, label, secondary } from '../../HumanResources/Employee/attendance/ui'

export function PeriodBar({ period }) {
  const queryClient = useQueryClient()
  const fetching = useIsFetching({ queryKey: ['reports'] }) > 0
  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ['reports'] })
    queryClient.invalidateQueries({ queryKey: ['catalog-options'] })
  }
  return (
    <div className={`${card} flex flex-col gap-3`}>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <label className={label}>Desde<input type="date" className={input} {...period.change('from')} /></label>
        <label className={label}>Hasta<input type="date" className={input} {...period.change('to')} /></label>
      </div>
      <div className="flex flex-wrap justify-end gap-2">
        <button type="button" onClick={period.reset} className={secondary}>
          <FontAwesomeIcon className="mr-1.5" icon={faCalendarDay} />Mes actual
        </button>
        <button type="button" disabled={fetching} onClick={refresh} className={secondary}>
          <FontAwesomeIcon className="mr-1.5" icon={faRotateRight} />{fetching ? 'Consultando…' : 'Actualizar'}
        </button>
      </div>
      {!period.valid && <p role="alert" className={errorBox}>Indica un periodo válido: la fecha inicial no puede ser posterior a la final.</p>}
    </div>
  )
}

export function Section({ title, children }) {
  return (
    <section className="flex flex-col gap-3 min-w-0">
      <h3 className="text-xs font-bold text-gray-500 uppercase tracking-wider px-1">{title}</h3>
      {children}
    </section>
  )
}

export const Tiles = ({ children }) => <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">{children}</div>

/** Cifra con su procedencia. `render` recibe los datos del origen y devuelve `[valor, detalle]`. */
export function Indicator({ title, of, render, source, to, alert }) {
  const permissions = useUser().data?.permissions
  const ready = of.data !== undefined
  const [value, detail] = ready ? render(of.data) : [of.problem ? 'Sin dato' : '…']
  const warn = ready && alert?.(of.data)
  return (
    <article aria-label={title} className={`p-5 rounded-2xl border shadow-2xs flex flex-col gap-1.5 min-w-0 ${warn ? 'border-amber-300 bg-amber-50' : 'border-gray-100 bg-white'}`}>
      <h4 className="text-[11px] font-bold uppercase tracking-wider text-gray-500">{title}</h4>
      <p className={`font-black tracking-tight break-words ${of.problem ? 'text-base text-gray-400' : 'text-2xl text-gray-900'}`}>{value}</p>
      {(of.problem || detail) && <p className={`text-[11px] font-semibold ${of.problem ? 'text-rose-600' : 'text-gray-600'}`}>{of.problem || detail}</p>}
      <p className="mt-auto pt-1.5 text-[10px] font-semibold text-gray-400 break-words">Fuente: {source}</p>
      {to && canOpen(to, permissions) && (
        <Link to={to} aria-label={`Ver módulo de origen de ${title}`} className="btn self-start text-[10px] font-bold uppercase tracking-wider text-emerald-900 bg-emerald-50 rounded-lg px-2.5 py-1.5">
          Ver módulo<FontAwesomeIcon className="ml-1.5" icon={faArrowRight} />
        </Link>
      )}
    </article>
  )
}

export const Source = ({ children }) => <p className="text-[11px] font-semibold text-gray-400 px-1 break-words">Fuente: {children}</p>

/** Avisos de los orígenes que no se pudieron consultar. */
export function Problems({ of }) {
  const messages = [...new Set(of.map((source) => source.problem).filter(Boolean))]
  return messages.map((message) => <p key={message} role="alert" className={errorBox}>{message}</p>)
}
