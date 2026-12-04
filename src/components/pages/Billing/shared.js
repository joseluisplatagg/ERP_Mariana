import { useQuery } from '@tanstack/react-query'
import { seriesApi } from '../../../api/billing'
import useUser from '../../../hooks/useUser'

// Enumeraciones del módulo Billing: [texto, estilo de la etiqueta].
export const INVOICE_STATUS = {
  Borrador: ['Borrador', 'bg-amber-50 text-amber-700'],
  Emitida: ['Emitida', 'bg-emerald-50 text-emerald-700'],
  Cancelada: ['Cancelada', 'bg-gray-100 text-gray-500'],
}
export const CREDIT_NOTE_STATUS = {
  Emitida: ['Emitida', 'bg-emerald-50 text-emerald-700'],
  Cancelada: ['Cancelada', 'bg-gray-100 text-gray-500'],
}
export const SERIES_TYPES = { Factura: 'Factura', NotaCredito: 'Nota de crédito', Venta: 'Venta' }

export const folio = (document) => `${document.series}-${document.folio}`

export const usePermission = (code) => Boolean(useUser().data?.permissions.includes(code))

/** Series activas de un tipo de documento, para elegir con cuál se folia. */
export function useSeries(type) {
  const query = useQuery({
    queryKey: ['billing', 'series-options', type],
    // 100 es el tamaño de página máximo de la API; no se esperan más series activas por tipo.
    queryFn: () => seriesApi.search({ type, isActive: true, pageSize: 100 }),
  })
  return { items: query.data?.items ?? [], error: query.error, isPending: query.isPending }
}

/** Datos fiscales que la API exige al cliente para emitir. */
export function missingTaxData(client) {
  if (!client) return []
  return [
    ['rfc', 'RFC'], ['name', 'razón social'], ['taxRegime', 'régimen fiscal'],
    ['taxPostalCode', 'C.P. fiscal'], ['cfdiUse', 'uso de CFDI'],
  ].filter(([field]) => !client[field]?.trim()).map(([, text]) => text)
}

const round = (value) => Math.round((value + Number.EPSILON) * 100) / 100

/** Importes de una partida capturada. Es una vista previa: los definitivos los calcula la API. */
export function lineTotals(line) {
  const amount = round(round(Number(line.quantity) * Number(line.unitPrice)) - Number(line.discount || 0))
  return {
    amount,
    vat: round(amount * (Number(line.vatPercent || 0) / 100)),
    withholding: round(amount * (Number(line.withholdingPercent || 0) / 100)),
  }
}

export function invoiceTotals(lines) {
  const sum = lines.map(lineTotals).reduce(
    (total, line) => ({
      subtotal: total.subtotal + line.amount,
      vat: total.vat + line.vat,
      withholding: total.withholding + line.withholding,
    }),
    { subtotal: 0, vat: 0, withholding: 0 },
  )
  return { ...sum, total: sum.subtotal + sum.vat - sum.withholding }
}

/** La API devuelve importes de impuesto, no tasas: se deducen para poder editar el borrador. */
export function percentOf(tax, amount, usual) {
  if (!amount) return usual[0]
  return usual.find((percent) => round(amount * (percent / 100)) === tax) ?? Math.round((tax / amount) * 1_000_000) / 10_000
}
