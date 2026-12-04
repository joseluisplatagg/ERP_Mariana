import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { faCalculator, faCheck, faGear, faLock, faReceipt, faTrash, faXmark } from '@fortawesome/free-solid-svg-icons'
import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { payrollApi } from '../../../../../api/payroll'
import { formatMinutes } from '../../Employee/attendance/time'
import { card, errorBox, link, primary, secondary } from '../../Employee/attendance/ui'
import Receipt from './Receipt'
import { ALERTS, EXCLUDED, STATUS, formatDate, money, periodTitle } from './format'

const CONFIRM = {
  close: 'Un periodo cerrado ya no se puede recalcular ni cambiar. ¿Cerrarlo?',
  remove: 'Se borran el periodo, sus recibos y sus incidencias. ¿Eliminarlo?',
}

function Employees({ rows, yearly, selected, onSelect }) {
  return (
    <div className={`${card} overflow-x-auto`}>
      <table className="w-full text-xs">
        <thead>
          <tr className="text-[10px] uppercase tracking-wider text-gray-400 text-left">
            <th className="py-1">Empleado</th><th>{yearly ? 'Días de aguinaldo' : 'Jornada'}</th><th className="text-right">Percepciones</th>
            <th className="text-right">Deducciones</th><th className="text-right">Neto</th><th className="pl-3">Revisión</th><th />
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.employeeId} className={`border-t border-gray-100 ${selected === row.employeeId ? 'bg-emerald-50' : ''}`}>
              <td className="py-2 font-semibold text-gray-800">
                {row.employeeName}
                {row.alerts.length > 0 && (
                  <span className="block text-[10px] font-normal text-amber-700" title={row.alerts.map((a) => ALERTS[a] ?? a).join('\n')}>
                    {row.isBlocked ? ALERTS[row.alerts[0]] ?? row.alerts[0] : `${row.alerts.length} aviso(s)`}
                  </span>
                )}
              </td>
              <td className="text-gray-500">{yearly ? row.daysPaid : `${row.workedDays} día(s) · ${formatMinutes(row.workedMinutes)}`}</td>
              <td className="text-right tabular-nums">{row.isBlocked ? '—' : money(row.totalEarnings)}</td>
              <td className="text-right tabular-nums">{row.isBlocked ? '—' : money(row.totalDeductions)}</td>
              <td className="text-right font-bold tabular-nums">{row.isBlocked ? 'Sin cálculo' : money(row.netPay)}</td>
              <td className="pl-3">
                {row.reviewedAt
                  ? <span className="font-bold text-emerald-700"><FontAwesomeIcon className='mr-1' icon={faCheck} />Revisado</span>
                  : <span className="text-gray-400">Pendiente</span>}
              </td>
              <td className="text-right">
                <button type="button" onClick={() => onSelect(row.employeeId)} className={`${link} text-emerald-700`}><FontAwesomeIcon className='mr-1.5' icon={faReceipt} />Recibo</button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export default function PeriodDetail({ periodId, can, onRemoved }) {
  const queryClient = useQueryClient()
  const [selected, setSelected] = useState(null)
  const [confirm, setConfirm] = useState(null) // 'close' | 'remove'
  const detail = useQuery({ queryKey: ['payroll', 'period', periodId], queryFn: () => payrollApi.period(periodId), retry: false })
  const action = useMutation({
    mutationFn: (name) => payrollApi[name](periodId),
    onSuccess: (_, name) => {
      setConfirm(null)
      if (name === 'remove') onRemoved()
    },
    onError: () => setConfirm(null),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['payroll'] }),
  })

  if (detail.isPending) return <p className={`${card} text-xs text-gray-400`}>Cargando periodo…</p>
  if (detail.error) return <p role="alert" className={errorBox}>{detail.error.message}</p>

  const { period, employees, excluded } = detail.data
  const open = period.status !== 'CERRADO'
  const canEdit = can('nomina.editar')
  const reviewed = employees.filter((e) => e.reviewedAt).length

  return (
    <div className="flex flex-col gap-4">
      <div className={`${card} flex flex-col gap-3`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-bold text-gray-800">
              {periodTitle(period)}
              <span className={`ml-2 text-[10px] font-bold uppercase border rounded-full px-2 py-0.5 ${STATUS[period.status].tone}`}>{STATUS[period.status].text}</span>
            </h2>
            <p className="text-[11px] text-gray-500">
              Pago {formatDate(period.payDate)} · {employees.length} recibo(s), {reviewed} revisado(s)
            </p>
          </div>
          {open && (
            <div className="flex flex-wrap gap-2">
              {canEdit && (
                <button type="button" disabled={action.isPending} onClick={() => action.mutate('calculate')} className={primary}>
                  <FontAwesomeIcon className='mr-1.5' icon={faCalculator} />
                  {action.isPending && action.variables === 'calculate' ? 'Calculando…' : period.calculatedAt ? 'Recalcular' : 'Calcular'}
                </button>
              )}
              {canEdit && period.status === 'CALCULADO' && (
                <button type="button" disabled={action.isPending} onClick={() => setConfirm('close')} className={secondary}><FontAwesomeIcon className='mr-1.5' icon={faLock} />Cerrar periodo</button>
              )}
              {can('nomina.eliminar') && (
                <button type="button" disabled={action.isPending} onClick={() => setConfirm('remove')} className={`${secondary} text-rose-600`}><FontAwesomeIcon className='mr-1.5' icon={faTrash} />Eliminar</button>
              )}
            </div>
          )}
        </div>

        {confirm && (
          <div role="alertdialog" aria-label="Confirmación" className="flex flex-wrap items-center gap-2 bg-amber-50 border border-amber-200 rounded-xl p-3">
            <p className="text-xs font-semibold text-amber-900 flex-1">{CONFIRM[confirm]}</p>
            <button type="button" disabled={action.isPending} onClick={() => action.mutate(confirm)} className={primary}><FontAwesomeIcon className='mr-1.5' icon={faCheck} />Confirmar</button>
            <button type="button" onClick={() => setConfirm(null)} className={secondary}><FontAwesomeIcon className='mr-1.5' icon={faXmark} />Cancelar</button>
          </div>
        )}

        {action.error && (
          <div role="alert" className={`${errorBox} flex flex-wrap items-center justify-between gap-2`}>
            <span>{action.error.message}</span>
            {action.variables === 'calculate' && (
              <Link to="/payrollSettings" className={`btn ${secondary}`}><FontAwesomeIcon className='mr-1.5' icon={faGear} />Configuración de nómina</Link>
            )}
          </div>
        )}

        <dl className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {[['Percepciones', detail.data.totalEarnings], ['Deducciones', detail.data.totalDeductions], ['Neto a pagar', detail.data.netPay], ['Costo patronal', detail.data.totalEmployer]].map(([text, value]) => (
            <div key={text} className="bg-gray-50 rounded-xl p-3">
              <dt className="text-[10px] font-bold uppercase tracking-wider text-gray-500">{text}</dt>
              <dd className="text-base font-black text-gray-900 tabular-nums">{money(value)}</dd>
            </div>
          ))}
        </dl>
      </div>

      {employees.length > 0
        ? <Employees rows={employees} yearly={period.type === 'AGUINALDO'} selected={selected} onSelect={setSelected} />
        : <p className={`${card} text-xs text-gray-400 italic text-center`}>{period.calculatedAt ? 'Nadie con alta que entre en este periodo.' : 'Aún sin recibos. Calcule el periodo.'}</p>}

      {employees.some((e) => e.employeeId === selected) && (
        <Receipt key={selected} periodId={periodId} employeeId={selected} canEdit={canEdit} onClose={() => setSelected(null)} />
      )}

      {excluded.length > 0 && (
        <div className={`${card} text-xs`}>
          <h3 className="font-bold text-gray-700 mb-1">Fuera de esta nómina ({excluded.length})</h3>
          <ul className="text-gray-500 list-disc pl-5">
            {excluded.map((e) => <li key={e.employeeId}>{e.employeeName}: {EXCLUDED[e.reason] ?? e.reason}</li>)}
          </ul>
        </div>
      )}
    </div>
  )
}
