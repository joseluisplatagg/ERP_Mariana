// Reportes contables derivados de pólizas. Funciones puras; los importes se calculan en centavos.
// Formas de cuenta y póliza: las propuestas en Especificacion_Backend_Contabilidad.md.

const cents = (value) => Math.round(value * 100)
const sum = (items, valueOf) => items.reduce((total, item) => total + valueOf(item), 0)

/** Cuenta mayor del código agrupador: '501.02' → 501. */
const group = (account) => Number(account.satGroupingCode.split('.')[0])
const between = (account, first, last) => group(account) >= first && group(account) <= last

export const isCash = (account) => between(account, 101, 102)
const isResult = (account) => between(account, 400, 799)

/** Pólizas que no se pueden tomar por buenas. Una lista vacía significa que todas cumplen. */
export function entryProblems(accounts, entries) {
  const known = new Map(accounts.map((account) => [account.code, account]))
  const problems = accounts
    .filter((account) => !between(account, 100, 799))
    .map((account) => `La cuenta ${account.code} tiene un código agrupador sin rubro (${account.satGroupingCode}).`)

  for (const entry of entries) {
    const unknown = entry.lines.find((line) => !known.has(line.accountCode))
    if (unknown) problems.push(`${entry.folio}: la cuenta ${unknown.accountCode} no existe.`)
    if (entry.lines.some((line) => line.debit < 0 || line.credit < 0 || (line.debit === 0) === (line.credit === 0))) {
      problems.push(`${entry.folio}: cada renglón lleva solo cargo o solo abono, en positivo.`)
    }
    if (entry.lines.length === 0 || sum(entry.lines, (line) => cents(line.debit) - cents(line.credit)) !== 0) {
      problems.push(`${entry.folio}: la póliza no está cuadrada.`)
    }
  }
  return problems
}

/** Balanza de comprobación del periodo [from, to]. El saldo con signo es deudor si es positivo. */
export function trialBalance(accounts, entries, { from, to }) {
  const totals = new Map(accounts.map((account) => [account.code, { initial: 0, debit: 0, credit: 0 }]))
  for (const entry of entries) {
    if (entry.date > to) continue
    for (const line of entry.lines) {
      const total = totals.get(line.accountCode)
      if (!total) continue
      if (entry.date < from) total.initial += cents(line.debit) - cents(line.credit)
      else {
        total.debit += cents(line.debit)
        total.credit += cents(line.credit)
      }
    }
  }

  const rows = accounts
    .map((account) => {
      const total = totals.get(account.code)
      return { account, ...total, final: total.initial + total.debit - total.credit }
    })
    .filter((row) => row.initial || row.debit || row.credit)
    .sort((a, b) => a.account.code.localeCompare(b.account.code, 'es', { numeric: true }))

  return {
    rows,
    totals: {
      initialDebit: sum(rows, (row) => Math.max(row.initial, 0)),
      initialCredit: sum(rows, (row) => Math.max(-row.initial, 0)),
      debit: sum(rows, (row) => row.debit),
      credit: sum(rows, (row) => row.credit),
      finalDebit: sum(rows, (row) => Math.max(row.final, 0)),
      finalCredit: sum(rows, (row) => Math.max(-row.final, 0)),
    },
  }
}

function section(title, rows, amountOf) {
  const items = rows
    .map((row) => ({ code: row.account.code, name: row.account.name, amount: amountOf(row) }))
    .filter((item) => item.amount !== 0)
  return { title, items, total: sum(items, (item) => item.amount) }
}

/** Balance general al cierre del periodo. Sin póliza de cierre, el resultado acumulado se muestra en el capital. */
export function balanceSheet({ rows }) {
  const of = (first, last) => rows.filter((row) => between(row.account, first, last))
  const debtor = (row) => row.final
  const creditor = (row) => -row.final

  const currentAssets = section('Activo circulante', of(100, 149), debtor)
  const fixedAssets = section('Activo no circulante', of(150, 199), debtor)
  const shortTerm = section('Pasivo a corto plazo', of(200, 249), creditor)
  const longTerm = section('Pasivo a largo plazo', of(250, 299), creditor)
  const equity = section('Capital contable', of(300, 399), creditor)

  const result = -sum(rows.filter((row) => isResult(row.account)), (row) => row.final)
  if (result !== 0) {
    equity.items.push({ code: '—', name: 'Resultado acumulado sin cierre', amount: result })
    equity.total += result
  }

  const assets = currentAssets.total + fixedAssets.total
  const liabilities = shortTerm.total + longTerm.total
  return {
    assetSections: [currentAssets, fixedAssets],
    claimSections: [shortTerm, longTerm, equity],
    assets,
    liabilities,
    equity: equity.total,
    accumulatedResult: result,
    difference: assets - liabilities - equity.total,
  }
}

/** Estado de resultados de los movimientos del periodo. Los impuestos solo aparecen si hay póliza que los registre. */
export function incomeStatement({ rows }) {
  const of = (filter) => rows.filter((row) => isResult(row.account) && filter(group(row.account)))
  const income = (row) => row.credit - row.debit
  const expense = (row) => row.debit - row.credit

  const revenue = section('Ingresos', of((g) => g < 500), income)
  const costs = section('Costo de los servicios', of((g) => g >= 500 && g < 600), expense)
  const expenses = section('Gastos de operación', of((g) => g >= 600 && g < 700 && g !== 611), expense)
  // Resultado financiero con signo de utilidad: los productos suman y los gastos restan.
  const financial = section('Resultado financiero', of((g) => g >= 700), income)
  const taxes = section('Impuesto sobre la renta', of((g) => g === 611), expense)

  const grossProfit = revenue.total - costs.total
  const operatingProfit = grossProfit - expenses.total
  const profitBeforeTaxes = operatingProfit + financial.total
  return {
    revenue, costs, expenses, financial, taxes,
    grossProfit,
    operatingProfit,
    profitBeforeTaxes,
    netProfit: profitBeforeTaxes - taxes.total,
  }
}

/** Efecto neto de una póliza en caja y bancos. */
const cashEffect = (entry, byCode) =>
  sum(entry.lines.filter((line) => byCode.has(line.accountCode) && isCash(byCode.get(line.accountCode))),
    (line) => cents(line.debit) - cents(line.credit))

const cashBalance = (entries, byCode, include) => sum(entries.filter(include), (entry) => cashEffect(entry, byCode))

/** La carga de saldos iniciales es el punto de partida, no un cobro ni un pago. */
const isOpening = (entry) => entry.originType === 'SALDO_INICIAL'

export const ACTIVITIES = [
  ['OPERACION', 'Actividades de operación'],
  ['INVERSION', 'Actividades de inversión'],
  ['FINANCIAMIENTO', 'Actividades de financiamiento'],
]

/**
 * Flujo de efectivo (método directo): en cada póliza que toca caja o bancos, las contrapartidas explican
 * el movimiento y se clasifican por la actividad de su cuenta. Los traspasos entre cuentas de efectivo se anulan.
 */
export function cashFlow(accounts, entries, { from, to }) {
  const byCode = new Map(accounts.map((account) => [account.code, account]))
  const amounts = new Map()
  for (const entry of entries) {
    if (entry.date < from || entry.date > to || isOpening(entry)) continue
    if (!entry.lines.some((line) => byCode.has(line.accountCode) && isCash(byCode.get(line.accountCode)))) continue
    for (const line of entry.lines) {
      const account = byCode.get(line.accountCode)
      if (!account || isCash(account)) continue
      amounts.set(account.code, (amounts.get(account.code) ?? 0) + cents(line.credit) - cents(line.debit))
    }
  }

  const sections = ACTIVITIES.map(([activity, title]) => section(
    title,
    accounts.filter((account) => amounts.has(account.code) && (account.cashFlowActivity ?? 'OPERACION') === activity)
      .map((account) => ({ account })),
    (row) => amounts.get(row.account.code),
  ))
  const net = sum(sections, (item) => item.total)
  const opening = cashBalance(entries, byCode, (entry) => entry.date < from || (isOpening(entry) && entry.date <= to))
  return { sections, net, opening, closing: opening + net }
}

/** Los cuatro reportes del periodo y las comprobaciones que los amarran entre sí. */
export function buildReports(accounts, entries, period) {
  const trial = trialBalance(accounts, entries, period)
  const balance = balanceSheet(trial)
  const income = incomeStatement(trial)
  const flow = cashFlow(accounts, entries, period)

  const cashRows = trial.rows.filter((row) => isCash(row.account))
  const resultBefore = -sum(trial.rows.filter((row) => isResult(row.account)), (row) => row.initial)
  const { totals } = trial
  const checks = [
    ['Balanza: saldos y movimientos con sumas iguales',
      totals.initialDebit - totals.initialCredit || totals.debit - totals.credit || totals.finalDebit - totals.finalCredit],
    ['Balance: activo = pasivo + capital', balance.difference],
    ['Resultados: la utilidad del periodo explica el cambio del resultado en el balance',
      balance.accumulatedResult - resultBefore - income.netProfit],
    ['Flujo: el efectivo final es el de caja y bancos', flow.closing - sum(cashRows, (row) => row.final)],
  ].map(([text, difference]) => ({ text, difference, ok: difference === 0 }))

  return { trial, balance, income, flow, checks, problems: entryProblems(accounts, entries) }
}

const addDays = (day, days) => new Date(Date.parse(`${day}T00:00:00Z`) + days * 86400000).toISOString().slice(0, 10)

/** Flujo real de hasta `count` semanas (de 7 días) que terminan en la fecha de corte, desde la primera póliza. */
export function weeklyCash(accounts, entries, cutoff, count = 13) {
  const byCode = new Map(accounts.map((account) => [account.code, account]))
  const first = entries.reduce((day, entry) => (entry.date < day ? entry.date : day), cutoff)
  const weeks = Array.from({ length: count }, (_, index) => {
    const to = addDays(cutoff, -7 * (count - 1 - index))
    const from = addDays(to, -6)
    const effects = entries.filter((entry) => entry.date >= from && entry.date <= to && !isOpening(entry)).map((entry) => cashEffect(entry, byCode))
    const inflows = sum(effects, (value) => Math.max(value, 0))
    const outflows = sum(effects, (value) => Math.min(value, 0))
    return { from, to, inflows, outflows, net: inflows + outflows, closing: cashBalance(entries, byCode, (entry) => entry.date <= to) }
  })
  return weeks.filter((week) => week.to >= first)
}

export const PROJECTION_CATEGORIES = [
  ['COBRO', 'Cobros'],
  ['NOMINA', 'Nómina'],
  ['IMPUESTOS', 'Impuestos'],
  ['PAGO', 'Proveedores y gastos'],
  ['DEUDA', 'Deuda'],
]

/**
 * Proyección a partir del efectivo real al corte. Lo programado en o antes del corte que sigue pendiente
 * cae en la primera semana como vencido.
 */
export function projectCash(accounts, entries, scheduled, cutoff, count = 13) {
  const byCode = new Map(accounts.map((account) => [account.code, account]))
  const opening = cashBalance(entries, byCode, (entry) => entry.date <= cutoff)
  let balance = opening
  const weeks = Array.from({ length: count }, (_, index) => {
    const from = addDays(cutoff, 7 * index + 1)
    const to = addDays(from, 6)
    const items = scheduled
      .filter((item) => item.date <= to && (index === 0 || item.date >= from))
      .map((item) => ({ ...item, amount: cents(item.amount), isOverdue: item.date <= cutoff }))
      .sort((a, b) => a.date.localeCompare(b.date))
    const byCategory = Object.fromEntries(PROJECTION_CATEGORIES.map(([key]) =>
      [key, sum(items.filter((item) => item.category === key), (item) => item.amount)]))
    const net = sum(items, (item) => item.amount)
    balance += net
    return { from, to, items, byCategory, net, closing: balance }
  })
  const lowest = weeks.reduce((low, week) => (week.closing < low.closing ? week : low), weeks[0])
  return { opening, weeks, lowest, closing: balance }
}
