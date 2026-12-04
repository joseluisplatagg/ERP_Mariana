import { toLocalInput } from '../../HumanResources/Employee/attendance/time'

const quantityFormat = new Intl.NumberFormat('es-MX', { maximumFractionDigits: 4 })
const moneyFormat = new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' })
// Los costos por unidad de consumo suelen ser fracciones de centavo.
const costFormat = new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN', maximumFractionDigits: 6 })
const dayFormat = new Intl.DateTimeFormat('es-MX', { timeZone: 'UTC', dateStyle: 'medium' })

export const quantity = (value, unit) => `${quantityFormat.format(value)}${unit ? ` ${unit}` : ''}`
export const money = (value) => moneyFormat.format(value)
export const cost = (value) => costFormat.format(value)
/** Fecha sin hora ('YYYY-MM-DD'). */
export const day = (value) => (value ? dayFormat.format(new Date(`${value}T00:00:00Z`)) : '—')
/** Día del negocio de un instante. */
export const businessDay = (instant) => toLocalInput(instant).slice(0, 10)

// Enumeraciones del módulo Inventory: [texto, estilo de la etiqueta].
export const MOVEMENT_TYPES = {
  ENTRADA: ['Entrada', 'bg-emerald-50 text-emerald-700'],
  SALIDA: ['Salida', 'bg-sky-50 text-sky-700'],
  TRASPASO: ['Traspaso', 'bg-indigo-50 text-indigo-700'],
  CONSUMO: ['Consumo', 'bg-cyan-50 text-cyan-700'],
  MERMA: ['Merma', 'bg-rose-50 text-rose-700'],
  AJUSTE: ['Ajuste', 'bg-amber-50 text-amber-700'],
}
export const MOVEMENT_STATUS = {
  EN_TRANSITO: ['En tránsito', 'bg-amber-50 text-amber-700'],
  APLICADO: ['Aplicado', 'bg-emerald-50 text-emerald-700'],
  REVERTIDO: ['Revertido', 'bg-gray-100 text-gray-500'],
}
export const MOVEMENT_ORIGINS = {
  COMPRA: 'Compra', ORDEN: 'Orden', VENTA: 'Venta', CONTEO: 'Conteo', SALDO_INICIAL: 'Saldo inicial',
  MANUAL: 'Manual', TRASPASO: 'Traspaso',
}
export const PURCHASE_STATUS = {
  BORRADOR: ['Borrador', 'bg-amber-50 text-amber-700'],
  RECIBIDA: ['Recibida', 'bg-emerald-50 text-emerald-700'],
  CANCELADA: ['Cancelada', 'bg-gray-100 text-gray-500'],
}
export const TRANSFER_STATUS = {
  EN_TRANSITO: ['En tránsito', 'bg-amber-50 text-amber-700'],
  APLICADO: ['Recibido', 'bg-emerald-50 text-emerald-700'],
}
export const COUNT_STATUS = {
  ABIERTO: ['Abierto', 'bg-amber-50 text-amber-700'],
  CAPTURADO: ['Capturado', 'bg-sky-50 text-sky-700'],
  APLICADO: ['Aplicado', 'bg-emerald-50 text-emerald-700'],
  CANCELADO: ['Cancelado', 'bg-gray-100 text-gray-500'],
}
