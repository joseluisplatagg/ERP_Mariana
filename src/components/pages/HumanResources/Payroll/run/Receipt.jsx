import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { faCheck, faFilePdf, faFloppyDisk, faXmark } from '@fortawesome/free-solid-svg-icons'
import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { payrollApi } from '../../../../../api/payroll'
import { card, errorBox, input, label, primary, secondary } from '../../Employee/attendance/ui'
import { ALERTS, money } from './format'
import { downloadReceipt } from './receiptPdf'

const SECTIONS = [
  ['PERCEPCION', 'Percepciones'],
  ['DEDUCCION', 'Deducciones'],
  ['INFORMATIVO', 'Informativo'],
  ['PATRONAL', 'Costo patronal'],
]

const FIELDS = [
  ['absenceDays', 'Faltas (días)', '1'],
  ['sickDays', 'Incapacidad (días)', '1'],
  ['vacationDays', 'Vacaciones (días)', '1'],
  ['bonus', 'Bono ($)', '0.01'],
  ['otherDeduction', 'Otra deducción ($)', '0.01'],
]

// En el aguinaldo solo cuentan los días que se descuentan y otra deducción.
const YEARLY_FIELDS = ['absenceDays', 'sickDays', 'otherDeduction']

function Incidences({ initial, yearly, saving, onSave }) {
  const fields = yearly ? FIELDS.filter(([key]) => YEARLY_FIELDS.includes(key)) : FIELDS
  const [values, setValues] = useState(() => ({ ...initial, note: initial.note ?? '' }))
  const set = (key) => (e) => setValues((current) => ({ ...current, [key]: e.target.value }))
  const submit = (e) => {
    e.preventDefault()
    const numbers = Object.fromEntries(FIELDS.map(([key]) => [key, Number(values[key] || 0)]))
    onSave({ ...numbers, note: values.note.trim() || null })
  }

  return (
    <form onSubmit={submit} className="grid grid-cols-2 lg:grid-cols-5 gap-3 border-t border-gray-100 pt-4">
      <p className="col-span-full text-xs font-bold text-gray-700">{yearly ? 'Días que no cuentan para el aguinaldo' : 'Incidencias del periodo'} (obligan a recalcular)</p>
      {fields.map(([key, text, step]) => (
        <label key={key} className={label}>{text}<input type="number" min="0" step={step} value={values[key]} onChange={set(key)} className={input} /></label>
      ))}
      <label className={`${label} col-span-full lg:col-span-4`}>{yearly ? 'Nota (obligatoria con deducción)' : 'Nota (obligatoria con bono o deducción)'}
        <input type="text" maxLength={300} value={values.note} onChange={set('note')} className={input} />
      </label>
      <button type="submit" disabled={saving} className={`${secondary} self-end`}><FontAwesomeIcon className='mr-1.5' icon={faFloppyDisk} />Guardar incidencias</button>
    </form>
  )
}

/** Recibo de un empleado: conceptos con su operación, incidencias y visto bueno. */
export default function Receipt({ periodId, employeeId, canEdit, onClose }) {
  const queryClient = useQueryClient()
  const [note, setNote] = useState('')
  const receipt = useQuery({
    queryKey: ['payroll', 'receipt', periodId, employeeId],
    queryFn: () => payrollApi.receipt(periodId, employeeId),
    retry: false,
  })
  const change = useMutation({
    mutationFn: (run) => run(),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['payroll'] }),
  })

  if (receipt.isPending) return <p className={`${card} text-xs text-gray-400`}>Cargando recibo…</p>
  if (receipt.error) return <p role="alert" className={errorBox}>{receipt.error.message}</p>

  const { period, summary, lines, incidences } = receipt.data
  const open = period.status !== 'CERRADO'
  const yearly = period.type === 'AGUINALDO'
  const canReview = canEdit && period.status === 'CALCULADO' && !summary.isBlocked && !summary.reviewedAt

  return (
    <section className={`${card} flex flex-col gap-4`} aria-label={`Recibo de ${summary.employeeName}`}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-bold text-gray-800">{summary.employeeName}</h2>
          <p className="text-[11px] text-gray-500">
            Salario diario {money(receipt.data.dailySalary)} · SBC {money(receipt.data.contributionSalary)} · {summary.daysPaid} {yearly ? 'días de aguinaldo' : 'días pagados'} · gravado {money(receipt.data.taxableIncome)} · exento {money(receipt.data.exemptIncome)}
          </p>
        </div>
        <div className="flex gap-2">
          <button type="button" disabled={summary.isBlocked} onClick={() => downloadReceipt(receipt.data)} className={secondary}><FontAwesomeIcon className='mr-1.5' icon={faFilePdf} />Recibo PDF</button>
          <button type="button" onClick={onClose} className={secondary}><FontAwesomeIcon className='mr-1.5' icon={faXmark} />Cerrar recibo</button>
        </div>
      </div>

      {summary.alerts.length > 0 && (
        <ul className="text-xs text-amber-800 bg-amber-50 border border-amber-100 rounded-xl p-3 list-disc pl-7">
          {summary.alerts.map((alert) => <li key={alert}>{ALERTS[alert] ?? alert}</li>)}
        </ul>
      )}

      {SECTIONS.map(([kind, title]) => {
        const rows = lines.filter((line) => line.kind === kind)
        if (rows.length === 0) return null
        return (
          <div key={kind} className="overflow-x-auto">
            <table className="w-full text-xs">
              <caption className="text-left text-[11px] font-bold uppercase tracking-wider text-emerald-800 pb-1">{title}</caption>
              <thead>
                <tr className="text-[10px] uppercase tracking-wider text-gray-400 text-left">
                  <th className="py-1 w-1/3">Concepto</th><th>Operación</th><th className="text-right">Importe</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((line) => (
                  <tr key={line.code} className="border-t border-gray-50">
                    <td className="py-1.5 font-semibold text-gray-700">
                      {line.name}
                      {line.exempt > 0 && <span className="block text-[10px] font-normal text-gray-400">Exento {money(line.exempt)}</span>}
                    </td>
                    <td className="text-gray-500">{line.detail}</td>
                    <td className="text-right font-bold tabular-nums">{money(line.amount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      })}

      <dl className="grid grid-cols-2 lg:grid-cols-4 gap-3 bg-emerald-50 rounded-xl p-3">
        {[['Percepciones', summary.totalEarnings], ['Deducciones', summary.totalDeductions], ['Neto a pagar', summary.netPay], ['Costo patronal', summary.totalEmployer]].map(([text, value]) => (
          <div key={text}>
            <dt className="text-[10px] font-bold uppercase tracking-wider text-gray-500">{text}</dt>
            <dd className="text-base font-black text-emerald-950 tabular-nums">{money(value)}</dd>
          </div>
        ))}
      </dl>

      {summary.reviewedAt && (
        <p className="text-xs font-semibold text-emerald-800">
          <FontAwesomeIcon className='mr-1.5' icon={faCheck} />Visto bueno de {summary.reviewedBy}{receipt.data.reviewNote && `: ${receipt.data.reviewNote}`}
        </p>
      )}

      {canReview && (
        <form onSubmit={(e) => { e.preventDefault(); change.mutate(() => payrollApi.review(periodId, employeeId, note.trim() || null)) }} className="flex flex-wrap items-end gap-3">
          <label className={`${label} flex-1 min-w-56`}>Nota de la revisión (opcional)
            <input type="text" maxLength={300} value={note} onChange={(e) => setNote(e.target.value)} className={input} />
          </label>
          <button type="submit" disabled={change.isPending} className={primary}><FontAwesomeIcon className='mr-1.5' icon={faCheck} />Dar visto bueno</button>
        </form>
      )}

      {change.error && <p role="alert" className={errorBox}>{change.error.message}</p>}

      {canEdit && open && (
        <Incidences
          key={JSON.stringify(incidences)}
          initial={incidences}
          yearly={yearly}
          saving={change.isPending}
          onSave={(values) => change.mutate(() => payrollApi.setIncidences(periodId, employeeId, values))}
        />
      )}
    </section>
  )
}
