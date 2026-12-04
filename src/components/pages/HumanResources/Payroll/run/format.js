import { addDays, today, weekStart } from '../../Employee/attendance/time'

const currency = new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' })
export const money = (value) => currency.format(value ?? 0)

const dateFormat = new Intl.DateTimeFormat('es-MX', { timeZone: 'UTC', day: '2-digit', month: 'short', year: 'numeric' })
export const formatDate = (date) => (date ? dateFormat.format(new Date(`${date}T00:00:00Z`)) : '—')

export const TYPES = { SEMANAL: 'Semanal', QUINCENAL: 'Quincenal', AGUINALDO: 'Aguinaldo' }

export const periodTitle = (period) => (period.type === 'AGUINALDO'
  ? `Aguinaldo ${period.startDate.slice(0, 4)}`
  : `${TYPES[period.type]}: ${formatDate(period.startDate)} a ${formatDate(period.endDate)}`)

export const STATUS = {
  ABIERTO: { text: 'Sin calcular', tone: 'bg-amber-50 text-amber-700 border-amber-200' },
  CALCULADO: { text: 'Calculado', tone: 'bg-cyan-50 text-cyan-800 border-cyan-200' },
  CERRADO: { text: 'Cerrado', tone: 'bg-emerald-50 text-emerald-800 border-emerald-200' },
}

export const ALERTS = {
  JORNADA_ABIERTA: 'Tiene una jornada sin salida: ciérrela y recalcule.',
  ESQUEMA_DESTAJO_SIN_CALCULO: 'El destajo todavía no se calcula.',
  SALARIO_INCOMPLETO: 'Falta el salario base o el salario diario integrado en su relación laboral.',
  DESTAJO_NO_INCLUIDO: 'Esquema mixto: solo se calculó la parte fija.',
  SALARIO_BAJO_MINIMO: 'El salario diario está por debajo del mínimo.',
  SBC_AJUSTADO_A_LIMITES: 'El salario de cotización se ajustó al mínimo o al tope.',
  DIAS_SIN_REGISTRO: 'Hay días sin jornada ni incidencia que los explique; se pagaron como trabajados.',
  REGISTROS_SIN_ACEPTAR: 'El trabajador no ha aceptado todos sus registros.',
  EXTRAS_FUERA_DE_TOPE: 'Hay horas extra por encima del máximo legal.',
  EXTRAS_MAL_DISTRIBUIDAS: 'Las horas extra exceden las horas por día o los días por semana permitidos.',
  EXCEDE_JORNADA_DIARIA: 'Algún día supera la jornada diaria máxima.',
  DESCANSO_OBLIGATORIO_TRABAJADO: 'Trabajó en un descanso obligatorio.',
  AUSENCIAS_DE_OCHO_DIAS_O_MAS: 'Ocho faltas o más: revise la cotización al IMSS.',
  BONO_NO_INTEGRADO_AL_SBC: 'El bono no se integró al salario de cotización.',
  NETO_NEGATIVO: 'Las deducciones superan a las percepciones.',
  AGUINALDO_PROPORCIONAL: 'No cumplió el año: aguinaldo proporcional.',
  AUSENCIAS_EN_EL_ANIO: 'Hay faltas o incapacidades en periodos del año que aquí no se descontaron: revise si procede.',
  PAGO_DESPUES_DEL_PLAZO: 'La fecha de pago pasa del plazo legal: antes del 20 de diciembre.',
}

export const EXCLUDED = { SIN_ALTA: 'Sin alta en el IMSS', SIN_RELACION: 'Sin relación laboral vigente', BAJA: 'Salió antes del pago: va en su finiquito' }

/** Fechas propuestas para un periodo ya transcurrido o en curso (en el aguinaldo, el año indicado). */
export function suggestedDates(type, year = today().slice(0, 4)) {
  if (type === 'AGUINALDO') return { startDate: `${year}-01-01`, payDate: `${year}-12-19` }
  if (type === 'QUINCENAL') {
    const now = today()
    const second = Number(now.slice(8)) > 15
    const startDate = `${now.slice(0, 8)}${second ? '16' : '01'}`
    const nextMonth = addDays(`${now.slice(0, 8)}28`, 4)
    const payDate = second ? addDays(`${nextMonth.slice(0, 8)}01`, -1) : `${now.slice(0, 8)}15`
    return { startDate, payDate }
  }
  const startDate = addDays(weekStart(today()), -7)
  return { startDate, payDate: addDays(startDate, 6) }
}
