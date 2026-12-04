import { input, label } from '../../Employee/attendance/ui'
import { TYPES, suggestedDates } from './format'

const START = { SEMANAL: 'Inicia (lunes)', QUINCENAL: 'Inicia (día 1 o 16)' }

/** Tipo, inicio y fecha de pago de un periodo. El aguinaldo se identifica por su año. */
export default function PeriodFields({ values, onChange }) {
  const set = (patch) => onChange({ ...values, ...patch })
  const yearly = values.type === 'AGUINALDO'

  return (
    <>
      <label className={label}>Tipo
        <select value={values.type} onChange={(e) => onChange({ type: e.target.value, ...suggestedDates(e.target.value) })} className={input}>
          {Object.entries(TYPES).map(([value, text]) => <option key={value} value={value}>{text}</option>)}
        </select>
      </label>
      {yearly ? (
        <label className={label}>Año
          <input type="number" required min="2026" max="2100" value={values.startDate.slice(0, 4)} onChange={(e) => set(suggestedDates('AGUINALDO', e.target.value))} className={input} />
        </label>
      ) : (
        <label className={label}>{START[values.type]}
          <input type="date" required value={values.startDate} onChange={(e) => set({ startDate: e.target.value })} className={input} />
        </label>
      )}
      <label className={label}>Fecha de pago
        <input type="date" required min={values.startDate} value={values.payDate} onChange={(e) => set({ payDate: e.target.value })} className={input} />
      </label>
    </>
  )
}
