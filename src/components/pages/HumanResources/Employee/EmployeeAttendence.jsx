import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { getUserState } from '../../../../api/auth'
import MyShift from './attendance/MyShift'
import Supervision from './attendance/Supervision'

const tabClass = (active) =>
  `px-4 py-2 rounded-xl text-xs font-bold cursor-pointer ${active ? 'bg-emerald-900 text-white' : 'bg-white border border-gray-200 text-gray-600 hover:bg-gray-50'}`

/** Tiempos y asistencia: registro de jornada del trabajador y revisión del supervisor. */
const EmployeeAttendence = () => {
  const [tab, setTab] = useState('mine')
  const user = useQuery({ queryKey: ['current-user'], queryFn: getUserState, staleTime: 5 * 60 * 1000, retry: false })

  // La API valida los permisos; aquí solo se ocultan las acciones no permitidas.
  // TEMPORAL-SIN-BACKEND: si no se puede consultar el usuario, se muestra todo para revisar la pantalla.
  const can = (permission) => (user.data ? user.data.permissions.includes(permission) : user.isError)
  const supervisor = can('nomina.ver')

  return (
    <div className="w-full flex flex-col gap-4 text-left animate-fade-in">
      <header className="bg-linear-to-r from-emerald-950 via-emerald-800 to-cyan-700 px-6 py-5 rounded-2xl text-white">
        <span className="text-xs font-semibold uppercase tracking-wider text-emerald-200">Recursos Humanos</span>
        <h1 className="text-2xl font-bold tracking-tight">Tiempos y Asistencia</h1>
      </header>

      {supervisor && (
        <nav className="flex gap-2">
          <button type="button" onClick={() => setTab('mine')} className={tabClass(tab === 'mine')}>Mi jornada</button>
          <button type="button" onClick={() => setTab('team')} className={tabClass(tab === 'team')}>Supervisión</button>
        </nav>
      )}

      {supervisor && tab === 'team' ? <Supervision can={can} /> : <MyShift />}
    </div>
  )
}

export default EmployeeAttendence
