import { useQuery } from '@tanstack/react-query'
import { timeEntryApi } from '../../../../../api/timeEntries'
import { addDays, formatDay, formatMinutes, formatTime, today, weekStart } from './time'
import { card, errorBox, link, secondary } from './ui'

const ALERTS = {
  PARAMETROS_SIN_APROBAR: 'Faltan parámetros de jornada por aprobar: no se puede repartir toda la semana.',
  JORNADA_ABIERTA: 'Hay una jornada sin salida; no cuenta en el total.',
  EXCEDE_JORNADA_DIARIA: 'Al menos un día supera la jornada diaria total permitida.',
  EXCEDE_TOPE_EXTRAS: 'Las horas extra rebasan los topes semanales.',
}

export function WeekPicker({ week, onChange }) {
  return (
    <div className="flex items-center gap-2">
      <button type="button" aria-label="Semana anterior" onClick={() => onChange(addDays(week, -7))} className={secondary}>‹</button>
      <span className="text-xs font-bold text-gray-700 text-center min-w-44">
        {formatDay(week)} – {formatDay(addDays(week, 6))}
      </span>
      <button type="button" aria-label="Semana siguiente" onClick={() => onChange(addDays(week, 7))} className={secondary}>›</button>
      {week !== weekStart(today()) && (
        <button type="button" onClick={() => onChange(weekStart(today()))} className={`${link} text-emerald-700`}>Semana actual</button>
      )}
    </div>
  )
}

function Total({ title, minutes, tone = 'text-gray-900' }) {
  return (
    <div className="bg-gray-50 rounded-xl p-3">
      <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400">{title}</p>
      <p className={`text-sm font-black ${tone}`}>{formatMinutes(minutes)}</p>
    </div>
  )
}

export function WeekSummary({ employeeId, week }) {
  const summary = useQuery({
    queryKey: ['time', 'summary', employeeId, week],
    queryFn: () => timeEntryApi.weeklySummary({ employeeId, date: week }),
    retry: false,
  })

  if (summary.isError) return <p role="alert" className={errorBox}>{summary.error.message}</p>
  if (!summary.data) return <p className="text-xs text-gray-400 italic">Cargando resumen…</p>

  const { hours, alerts, pendingAcceptance, missingParameters } = summary.data
  return (
    <section className={`${card} flex flex-col gap-3`}>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <Total title="Trabajado" minutes={hours.workedMinutes} />
        <Total title="Ordinarias" minutes={hours.ordinaryMinutes} />
        <Total title="Extra dobles" minutes={hours.doubleMinutes} tone="text-amber-700" />
        <Total title="Extra triples" minutes={hours.tripleMinutes} tone="text-rose-700" />
      </div>
      {hours.beyondLimitMinutes > 0 && (
        <p className="text-xs font-bold text-rose-700">Fuera de topes: {formatMinutes(hours.beyondLimitMinutes)}</p>
      )}
      {hours.days.length > 0 && (
        <ul className="flex flex-wrap gap-2">
          {hours.days.map((day) => (
            <li
              key={day.date}
              className={`text-[11px] font-bold rounded-lg px-2 py-1 ${day.exceedsDailyLimit ? 'bg-rose-50 text-rose-700' : 'bg-emerald-50 text-emerald-800'}`}
            >
              {formatDay(day.date)}: {formatMinutes(day.workedMinutes)}
            </li>
          ))}
        </ul>
      )}
      {alerts.map((alert) => (
        <p key={alert} className="text-xs font-semibold text-amber-800 bg-amber-50 border border-amber-100 rounded-xl p-2">
          {ALERTS[alert] ?? alert}
          {alert === 'PARAMETROS_SIN_APROBAR' && ` (${missingParameters.join(', ')})`}
        </p>
      ))}
      <p className="text-[11px] font-semibold text-gray-500">Registros sin conformidad del trabajador: {pendingAcceptance}</p>
    </section>
  )
}

/** Registros de la semana. `actions(entry)` pone los botones de cada renglón. */
export function EntryTable({ employeeId, week, includeSuperseded = false, actions }) {
  const query = { employeeId, from: week, to: addDays(week, 6), includeSuperseded, pageSize: 100 }
  const list = useQuery({
    queryKey: ['time', 'entries', query],
    queryFn: () => timeEntryApi.search(query),
    retry: false,
  })

  if (list.isError) return <p role="alert" className={errorBox}>{list.error.message}</p>
  const items = list.data?.items ?? []

  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-2xs overflow-x-auto">
      <table className="w-full text-left text-xs">
        <thead>
          <tr className="bg-emerald-900 text-emerald-100 text-[11px] uppercase tracking-wider">
            {['Día', 'Entrada', 'Salida', 'Descanso', 'Trabajado', 'Origen', 'Conformidad', ''].map((title) => (
              <th key={title} className={title ? 'px-2 py-3' : 'sticky right-0 bg-emerald-900'}>{title}</th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100 font-semibold text-gray-700">
          {items.map((entry) => (
            <tr key={entry.id} className={entry.isSuperseded ? 'text-gray-400 line-through' : 'hover:bg-emerald-50/40'}>
              <td className="px-2 py-3 whitespace-nowrap">{formatDay(entry.workDate)}</td>
              <td className="px-2 py-3">{formatTime(entry.clockIn)}</td>
              <td className="px-2 py-3">{entry.clockOut ? formatTime(entry.clockOut) : <span className="text-amber-700">Abierta</span>}</td>
              <td className="px-2 py-3">{entry.breakMinutes} min</td>
              <td className="px-2 py-3 whitespace-nowrap">{formatMinutes(entry.workedMinutes)}</td>
              <td className="px-2 py-3">
                {entry.source}
                {entry.correctionReason && <span className="block text-[10px] text-gray-500">Corrección: {entry.correctionReason}</span>}
              </td>
              <td className="px-2 py-3">{entry.acceptedAt ? 'Aceptado' : 'Pendiente'}</td>
              <td className="sticky right-0 bg-white px-2 py-3"><div className="flex justify-end gap-3 whitespace-nowrap">{!entry.isSuperseded && actions?.(entry)}</div></td>
            </tr>
          ))}
          {items.length === 0 && (
            <tr>
              <td colSpan={8} className="p-8 text-center text-gray-400 italic">
                {list.isPending ? 'Cargando…' : 'Sin registros en la semana.'}
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  )
}
