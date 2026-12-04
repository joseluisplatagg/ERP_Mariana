import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { faCheck, faXmark } from '@fortawesome/free-solid-svg-icons'
import { useState } from 'react'
import { newIdempotencyKey } from '../../../api/inventory'
import { card, input, label, primary, secondary } from '../HumanResources/Employee/attendance/ui'
import { Errors } from './shared/ui'

/** Confirmación con motivo obligatorio (reversas y cancelaciones). `onSubmit` recibe `{ reason, idempotencyKey }`. */
export default function ReasonForm({ title, hint, action, saving, error, onSubmit, onCancel, maxLength = 500 }) {
  const [key] = useState(newIdempotencyKey)
  const [reason, setReason] = useState('')

  return (
    <form className={`${card} flex flex-col gap-3`} onSubmit={(e) => { e.preventDefault(); onSubmit({ reason: reason.trim(), idempotencyKey: key }) }}>
      <div>
        <h3 className="text-sm font-black text-gray-900">{title}</h3>
        <p className="text-xs font-semibold text-gray-500">{hint}</p>
      </div>
      <label className={label}>Motivo
        <input autoFocus className={input} required maxLength={maxLength} value={reason} onChange={(e) => setReason(e.target.value)} />
      </label>
      <Errors of={[error]} />
      <div className="flex flex-wrap justify-end gap-2">
        <button type="button" onClick={onCancel} className={secondary}><FontAwesomeIcon className="mr-1.5" icon={faXmark} />Regresar sin cambios</button>
        <button type="submit" disabled={saving || !reason.trim()} className={primary}><FontAwesomeIcon className="mr-1.5" icon={faCheck} />{saving ? 'Aplicando…' : action}</button>
      </div>
    </form>
  )
}
