import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { faFloppyDisk, faXmark } from '@fortawesome/free-solid-svg-icons'
import { useState } from 'react'
import { timeEntryApi } from '../../../../../api/timeEntries'
import { toIso, toLocalInput } from './time'
import { card, input, label, primary, secondary } from './ui'

function Frame({ title, saving, onSubmit, onCancel, children }) {
  return (
    <form onSubmit={(event) => { event.preventDefault(); onSubmit() }} className={`${card} flex flex-col gap-3 border-emerald-100`}>
      <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider">{title}</h3>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">{children}</div>
      <div className="flex gap-3">
        <button type="submit" disabled={saving} className={primary}><FontAwesomeIcon className='mr-1.5' icon={faFloppyDisk} />{saving ? 'Guardando…' : 'Guardar'}</button>
        <button type="button" onClick={onCancel} className={secondary}><FontAwesomeIcon className='mr-1.5' icon={faXmark} />Cancelar</button>
      </div>
    </form>
  )
}

function Field({ title, ...props }) {
  return (
    <label className={label}>
      {title}
      <input {...props} className={input} />
    </label>
  )
}

function useValues(initial) {
  const [values, setValues] = useState(initial)
  const bind = (name) => ({ value: values[name], onChange: (e) => setValues((v) => ({ ...v, [name]: e.target.value })) })
  return [values, bind]
}

/**
 * Captura de supervisor. Con salida se guarda la jornada completa, que puede ser de un día anterior a otros
 * ya registrados. Sin salida queda abierta, y la API solo la admite si no hay registros posteriores.
 */
export function CaptureForm({ employeeId, ...frame }) {
  const [values, bind] = useValues({ start: '', end: '', breakMinutes: '0', location: '', reason: '' })

  const run = () => {
    const location = values.location || null
    if (!values.end) return timeEntryApi.clockIn({ employeeId, time: toIso(values.start), location })
    return timeEntryApi.capture({
      employeeId,
      clockIn: toIso(values.start),
      clockOut: toIso(values.end),
      breakMinutes: Number(values.breakMinutes),
      reason: values.reason,
      location,
    })
  }

  return (
    <Frame {...frame} title="Capturar jornada" onSubmit={() => frame.onSubmit(run)}>
      <Field title="Entrada" type="datetime-local" required {...bind('start')} />
      <Field title="Salida (opcional)" type="datetime-local" {...bind('end')} />
      <Field title="Descanso (minutos)" type="number" min="0" step="1" disabled={!values.end} {...bind('breakMinutes')} />
      <Field title="Ubicación (opcional)" maxLength={200} {...bind('location')} />
      <Field title="Motivo" required={Boolean(values.end)} disabled={!values.end} maxLength={300} {...bind('reason')} />
    </Frame>
  )
}

export function CloseForm({ entry, ...frame }) {
  const [values, bind] = useValues({ end: '', breakMinutes: '0' })
  return (
    <Frame
      {...frame}
      title="Cerrar jornada"
      onSubmit={() => frame.onSubmit(() => timeEntryApi.clockOut(entry.id, { time: toIso(values.end), breakMinutes: Number(values.breakMinutes) }))}
    >
      <Field title="Salida" type="datetime-local" required min={toLocalInput(entry.clockIn)} {...bind('end')} />
      <Field title="Descanso (minutos)" type="number" min="0" step="1" required {...bind('breakMinutes')} />
    </Frame>
  )
}

export function CorrectionForm({ entry, ...frame }) {
  const [values, bind] = useValues({
    start: toLocalInput(entry.clockIn),
    end: entry.clockOut ? toLocalInput(entry.clockOut) : '',
    breakMinutes: String(entry.breakMinutes),
    reason: '',
  })

  // Si una hora no se tocó se reenvía la original, para no perder sus segundos.
  const keep = (text, original) => {
    if (!text) return null
    return original && text === toLocalInput(original) ? original : toIso(text)
  }

  return (
    <Frame
      {...frame}
      title="Corregir registro (el original se conserva)"
      onSubmit={() => frame.onSubmit(() => timeEntryApi.correct(entry.id, {
        clockIn: keep(values.start, entry.clockIn),
        clockOut: keep(values.end, entry.clockOut),
        breakMinutes: values.end ? Number(values.breakMinutes) : 0,
        reason: values.reason,
      }))}
    >
      <Field title="Entrada" type="datetime-local" required {...bind('start')} />
      <Field title="Salida" type="datetime-local" required={Boolean(entry.clockOut)} {...bind('end')} />
      <Field title="Descanso (minutos)" type="number" min="0" step="1" disabled={!values.end} {...bind('breakMinutes')} />
      <Field title="Motivo" required maxLength={300} {...bind('reason')} />
    </Frame>
  )
}
