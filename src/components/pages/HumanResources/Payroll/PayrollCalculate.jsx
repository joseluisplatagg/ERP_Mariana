import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { faCalendarDays, faPlus } from '@fortawesome/free-solid-svg-icons'
import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { payrollApi } from '../../../../api/payroll'
import useUser from '../../../../hooks/useUser'
import { card, errorBox, primary } from '../Employee/attendance/ui'
import PeriodDetail from './run/PeriodDetail'
import PeriodFields from './run/PeriodFields'
import { STATUS, periodTitle, suggestedDates } from './run/format'

function NewPeriod({ onCreated }) {
  const queryClient = useQueryClient()
  const [values, setValues] = useState(() => ({ type: 'SEMANAL', ...suggestedDates('SEMANAL') }))
  const create = useMutation({
    mutationFn: payrollApi.create,
    onSuccess: (period) => {
      queryClient.invalidateQueries({ queryKey: ['payroll'] })
      onCreated(period.id)
    },
  })
  return (
    <form onSubmit={(e) => { e.preventDefault(); create.mutate(values) }} className={`${card} flex flex-wrap items-end gap-3`}>
      <PeriodFields values={values} onChange={setValues} />
      <button type="submit" disabled={create.isPending} className={primary}><FontAwesomeIcon className='mr-1.5' icon={faPlus} />Nuevo periodo</button>
      {create.error && <p role="alert" className={`${errorBox} w-full`}>{create.error.message}</p>}
    </form>
  )
}

/** Cálculo de nómina por periodo desde la jornada registrada. */
const PayrollCalculate = () => {
  const [selected, setSelected] = useState(null)
  const user = useUser()
  const can = (permission) => Boolean(user.data?.permissions.includes(permission))
  const periods = useQuery({ queryKey: ['payroll', 'periods'], queryFn: () => payrollApi.periods(), retry: false })

  return (
    <div className="w-full flex flex-col gap-4 text-left animate-fade-in">
      <header className="bg-linear-to-r from-emerald-950 via-emerald-800 to-cyan-700 px-6 py-5 rounded-2xl text-white">
        <span className="text-xs font-semibold uppercase tracking-wider text-emerald-200">Recursos Humanos</span>
        <h1 className="text-2xl font-bold tracking-tight">Cálculo de Nómina</h1>
        <p className="text-xs text-emerald-100">Cálculo de control para revisión del contador. No timbra ni sustituye el recibo fiscal.</p>
      </header>

      {can('nomina.crear') && <NewPeriod onCreated={setSelected} />}
      {periods.error && <p role="alert" className={errorBox}>{periods.error.message}</p>}

      {periods.data && (
        <nav aria-label="Periodos" className="flex flex-wrap gap-2">
          {periods.data.length === 0 && <p className={`${card} w-full text-xs text-gray-400 italic text-center`}>Todavía no hay periodos.</p>}
          {periods.data.map((period) => (
            <button
              key={period.id}
              type="button"
              aria-pressed={selected === period.id}
              onClick={() => setSelected(period.id)}
              className={`text-left rounded-xl border px-4 py-2 text-xs font-bold cursor-pointer ${selected === period.id ? 'bg-emerald-900 text-white border-emerald-900' : 'bg-white border-gray-200 text-gray-700 hover:bg-emerald-50'}`}
            >
              <FontAwesomeIcon className='mr-1.5' icon={faCalendarDays} />
              {periodTitle(period)}
              <span className="block text-[10px] font-semibold opacity-70">{STATUS[period.status].text}</span>
            </button>
          ))}
        </nav>
      )}

      {selected && <PeriodDetail key={selected} periodId={selected} can={can} onRemoved={() => setSelected(null)} />}
    </div>
  )
}

export default PayrollCalculate
