import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { faCheck, faPlus, faTrash } from '@fortawesome/free-solid-svg-icons'
import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { payrollApi } from '../../../../api/payroll'
import { today } from '../../HumanResources/Employee/attendance/time'
import { card, errorBox, input, label, link, primary } from '../../HumanResources/Employee/attendance/ui'
import { formatDate } from '../../HumanResources/Payroll/run/format'

/** Días de descanso obligatorio (LFT art. 74) que el cálculo paga aparte si se trabajan. */
export default function Holidays({ can }) {
  const queryClient = useQueryClient()
  const [year, setYear] = useState(() => Number(today().slice(0, 4)))
  const [values, setValues] = useState({ date: '', name: '' })
  const [removing, setRemoving] = useState(null)
  const holidays = useQuery({ queryKey: ['payroll', 'holidays', year], queryFn: () => payrollApi.holidays(year), retry: false })
  const change = useMutation({
    mutationFn: (run) => run(),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['payroll'] }),
  })
  const canEdit = can('nomina.editar')

  const add = (e) => {
    e.preventDefault()
    change.mutate(async () => {
      await payrollApi.addHoliday(values)
      setValues({ date: '', name: '' })
    })
  }

  return (
    <div className="flex flex-col gap-4">
      <div className={`${card} flex flex-wrap items-end gap-3`}>
        <label className={label}>Año
          <input type="number" min="2000" max="2100" value={year} onChange={(e) => setYear(Number(e.target.value))} className={input} />
        </label>
        {canEdit && (
          <form onSubmit={add} className="flex flex-wrap items-end gap-3 flex-1">
            <label className={label}>Fecha<input type="date" required value={values.date} onChange={(e) => setValues({ ...values, date: e.target.value })} className={input} /></label>
            <label className={`${label} flex-1 min-w-48`}>Nombre<input type="text" required maxLength={120} value={values.name} onChange={(e) => setValues({ ...values, name: e.target.value })} className={input} /></label>
            <button type="submit" disabled={change.isPending} className={primary}><FontAwesomeIcon className='mr-1.5' icon={faPlus} />Agregar descanso</button>
          </form>
        )}
      </div>

      {[holidays.error, change.error].filter(Boolean).map((error) => <p key={error.message} role="alert" className={errorBox}>{error.message}</p>)}

      <ul className={`${card} divide-y divide-gray-100 text-xs`}>
        {holidays.data?.length === 0 && <li className="text-gray-400 italic text-center">Sin descansos capturados para {year}.</li>}
        {holidays.data?.map((holiday) => (
          <li key={holiday.id} className="py-2.5 flex items-center justify-between gap-3">
            <span><span className="font-bold text-gray-800 mr-2">{formatDate(holiday.date)}</span>{holiday.name}</span>
            {canEdit && (
              <button
                type="button"
                disabled={change.isPending}
                onClick={() => {
                  if (removing !== holiday.id) return setRemoving(holiday.id)
                  change.mutate(() => payrollApi.removeHoliday(holiday.id))
                }}
                className={`${link} text-rose-600`}
              >
                <FontAwesomeIcon className='mr-1.5' icon={removing === holiday.id ? faCheck : faTrash} />
                {removing === holiday.id ? 'Confirmar' : 'Quitar'}
              </button>
            )}
          </li>
        ))}
      </ul>
    </div>
  )
}
