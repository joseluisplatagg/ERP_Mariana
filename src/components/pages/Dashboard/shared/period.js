import { useState } from 'react'
import { today } from '../../HumanResources/Employee/attendance/time'

const monthToDate = () => {
  const now = today()
  return { from: `${now.slice(0, 7)}-01`, to: now }
}

/** Periodo consultado, en fechas del negocio. `valid` evita pedir con fechas incompletas o invertidas. */
export default function usePeriod() {
  const [period, setPeriod] = useState(monthToDate)
  return {
    ...period,
    valid: Boolean(period.from && period.to && period.from <= period.to),
    change: (name) => ({ value: period[name], onChange: (e) => setPeriod((current) => ({ ...current, [name]: e.target.value })) }),
    reset: () => setPeriod(monthToDate()),
  }
}
