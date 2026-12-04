// Sumas y agrupaciones sobre lo que devuelve la API. Se acumula sin redondear y se redondea al final.
const round = (value, factor) => Math.round((value + Number.EPSILON) * factor) / factor
const cents = (value) => round(value, 100)

/** Suma de importes, a centavos. */
export const sum = (items, valueOf) => cents(items.reduce((total, item) => total + (valueOf(item) ?? 0), 0))

/** Suma de cantidades: los insumos usan hasta cuatro decimales. */
export const sumQuantity = (items, valueOf) => round(items.reduce((total, item) => total + (valueOf(item) ?? 0), 0), 10000)

export const ratio = (part, whole) => (whole ? (part / whole) * 100 : null)

/** Agrupa por llave y devuelve `[{ key, items }]`. */
export function groupBy(items, keyOf) {
  const groups = new Map()
  items.forEach((item) => {
    const key = keyOf(item)
    if (!groups.has(key)) groups.set(key, [])
    groups.get(key).push(item)
  })
  return [...groups].map(([key, list]) => ({ key, items: list }))
}

export function salesFigures(sales) {
  const paid = sales.filter((sale) => sale.status === 'PAGADA')
  const cancelled = sales.filter((sale) => sale.status === 'CANCELADA')
  const total = sum(paid, (sale) => sale.total)
  return {
    paid,
    count: paid.length,
    total,
    ticket: paid.length ? cents(total / paid.length) : null,
    cancelled: cancelled.length,
    cancelledTotal: sum(cancelled, (sale) => sale.total),
  }
}

export function invoiceFigures(invoices) {
  const issued = invoices.filter((invoice) => invoice.status === 'Emitida')
  return {
    issued,
    count: issued.length,
    subtotal: sum(issued, (invoice) => invoice.subtotal),
    total: sum(issued, (invoice) => invoice.total),
    drafts: invoices.filter((invoice) => invoice.status === 'Borrador').length,
    cancelled: invoices.filter((invoice) => invoice.status === 'Cancelada').length,
  }
}

export const stockValue = (rows) => sum(rows, (row) => row.quantity * row.averageCost)

const isValidOn = (entry, date) => (!entry.validFrom || entry.validFrom <= date) && (!entry.validTo || entry.validTo >= date)

/**
 * Minutos estándar (de un operario) vigentes para un servicio y tamaño en una fecha. La venta al público no
 * tiene modalidad: se usa el tiempo sin modalidad o, si solo hay uno, ese. Null cuando no hay forma de elegir.
 */
export function standardMinutes(times, serviceId, vehicleTypeId, date) {
  const matches = times.filter((time) => time.isActive !== false && time.serviceId === serviceId && time.vehicleTypeId === vehicleTypeId && isValidOn(time, date))
  const chosen = matches.find((time) => !time.modalityId) ?? (matches.length === 1 ? matches[0] : null)
  return chosen?.standardMinutes ?? null
}

/**
 * Un renglón por servicio: ingreso sin IVA (partidas de ventas pagadas), insumos reales (consumos de ventas)
 * y minutos estándar del catálogo. `minutes` es null si a alguna partida le falta tiempo.
 */
export function serviceMargins(details, costs, times) {
  const lines = details.flatMap((sale) => sale.lines.map((line) => ({ ...line, date: sale.date, vehicleTypeId: sale.vehicleTypeId })))
  const sold = new Map(groupBy(lines, (line) => line.serviceId).map((group) => [group.key, group.items]))
  const consumed = new Map(costs.map((row) => [row.id, row]))

  return [...new Set([...sold.keys(), ...consumed.keys()])].map((serviceId) => {
    const own = sold.get(serviceId) ?? []
    const cost = consumed.get(serviceId)
    const minutes = own.map((line) => {
      const each = standardMinutes(times, line.serviceId, line.vehicleTypeId, line.date)
      return each === null ? null : each * line.quantity
    })
    const revenue = sum(own, (line) => line.subtotal)
    const supplies = cost?.totalCost ?? 0
    return {
      serviceId,
      name: cost?.name ?? own[0]?.description,
      quantity: sumQuantity(own, (line) => line.quantity),
      costed: cost?.services ?? 0,
      revenue,
      supplies,
      margin: cents(revenue - supplies),
      minutes: own.length && minutes.every((value) => value !== null) ? sumQuantity(minutes, (value) => value) : null,
    }
  }).sort((a, b) => b.revenue - a.revenue)
}

/** Mano de obra, indirectos y utilidad con los supuestos capturados; null en lo que no se puede calcular. */
export function operatingProfit(row, costPerMinute, indirectPerUnit) {
  const labor = costPerMinute === null || row.minutes === null ? null : cents(row.minutes * costPerMinute)
  const indirect = indirectPerUnit === null ? null : cents(row.quantity * indirectPerUnit)
  const profit = labor === null || indirect === null ? null : cents(row.margin - labor - indirect)
  return { labor, indirect, profit }
}
