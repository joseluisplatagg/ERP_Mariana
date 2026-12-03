import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { timeEntryApi } from '../../../../../api/timeEntries'
import { EntryTable, WeekPicker, WeekSummary } from './Week'
import { formatDay, formatTime, today, weekStart } from './time'
import { card, errorBox, input, label, link, primary } from './ui'

/** Entrada, salida y conformidad del trabajador con su cuenta. La hora la pone el servidor. */
export default function MyShift() {
  const queryClient = useQueryClient()
  const [week, setWeek] = useState(() => weekStart(today()))
  const [location, setLocation] = useState('')
  const [breakMinutes, setBreakMinutes] = useState('0')

  const me = useQuery({ queryKey: ['time', 'me'], queryFn: () => timeEntryApi.weeklySummary({}), retry: false })
  const employeeId = me.data?.employeeId

  // La jornada abierta, si existe, siempre es el registro vigente más reciente (no se admiten traslapes).
  const latest = useQuery({
    queryKey: ['time', 'latest', employeeId],
    queryFn: () => timeEntryApi.search({ employeeId, pageSize: 1 }),
    enabled: Boolean(employeeId),
    retry: false,
  })
  const last = latest.data?.items[0]
  const open = last && !last.clockOut ? last : null

  const action = useMutation({
    mutationFn: (run) => run(),
    onSuccess: () => { setLocation(''); setBreakMinutes('0') },
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['time'] }),
  })

  if (me.error?.errorCode === 'UserHasNoEmployee') {
    return (
      <p className={`${card} text-xs font-semibold text-gray-600`}>
        Su usuario no está ligado a un empleado. En Catálogos → Empleados capture la cuenta de usuario del trabajador.
      </p>
    )
  }
  if (me.isError) return <p role="alert" className={errorBox}>{me.error.message}</p>
  if (!employeeId || latest.isPending) return <p className="text-xs text-gray-400 italic">Cargando…</p>

  const submit = (event) => {
    event.preventDefault()
    action.mutate(() => (open
      ? timeEntryApi.clockOut(open.id, { breakMinutes: Number(breakMinutes) })
      : timeEntryApi.clockIn({ location: location || null })))
  }

  return (
    <div className="flex flex-col gap-4">
      <form onSubmit={submit} className={`${card} flex flex-col md:flex-row md:items-end gap-4 justify-between`}>
        <div>
          <p className="text-[11px] font-bold uppercase tracking-wider text-gray-400">Mi jornada</p>
          <p className="text-lg font-black text-gray-900">
            {open ? `Abierta desde ${formatDay(open.workDate)}, ${formatTime(open.clockIn)}` : 'Sin jornada abierta'}
          </p>
        </div>
        <div className="flex flex-col sm:flex-row sm:items-end gap-3">
          {open ? (
            <label className={label}>
              Descanso (minutos)
              <input type="number" min="0" step="1" required value={breakMinutes} onChange={(e) => setBreakMinutes(e.target.value)} className={input} />
            </label>
          ) : (
            <label className={label}>
              Ubicación (opcional)
              <input maxLength={200} value={location} onChange={(e) => setLocation(e.target.value)} className={input} />
            </label>
          )}
          <button type="submit" disabled={action.isPending || latest.isError} className={primary}>
            {open ? 'Registrar salida' : 'Registrar entrada'}
          </button>
        </div>
      </form>

      {(action.error ?? latest.error) && <p role="alert" className={errorBox}>{(action.error ?? latest.error).message}</p>}

      <WeekPicker week={week} onChange={setWeek} />
      <WeekSummary employeeId={employeeId} week={week} />
      <EntryTable
        employeeId={employeeId}
        week={week}
        actions={(entry) => entry.clockOut && !entry.acceptedAt && (
          <button type="button" disabled={action.isPending} onClick={() => action.mutate(() => timeEntryApi.accept(entry.id))} className={`${link} text-emerald-700`}>
            Aceptar
          </button>
        )}
      />
    </div>
  )
}
