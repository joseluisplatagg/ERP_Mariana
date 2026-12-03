const cents = (amount) => Math.round((amount + Number.EPSILON) * 100) / 100

/**
 * Totales del ticket. Cada línea trae `price`, `quantity`, `taxRate` (0.16) e `includesTax`,
 * según la lista de precios de donde salió.
 */
export function saleTotals(lines) {
  let subtotal = 0
  let iva = 0
  for (const line of lines) {
    const amount = cents(line.price * line.quantity)
    const tax = line.includesTax
      ? cents(amount - amount / (1 + line.taxRate))
      : cents(amount * line.taxRate)
    subtotal += line.includesTax ? amount - tax : amount
    iva += tax
  }
  const rates = new Set(lines.map((line) => line.taxRate))
  return {
    subtotal: cents(subtotal),
    iva: cents(iva),
    total: cents(subtotal + iva),
    // null: sin líneas o con tasas distintas.
    ivaRate: rates.size === 1 ? [...rates][0] : null,
  }
}
