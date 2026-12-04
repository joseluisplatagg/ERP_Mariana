import { jsPDF } from 'jspdf'
import autoTable from 'jspdf-autotable'
import { ALERTS, formatDate, money, periodTitle } from './format'

const SECTIONS = [
  ['PERCEPCION', 'Percepciones'],
  ['DEDUCCION', 'Deducciones'],
  ['INFORMATIVO', 'Informativo'],
  ['PATRONAL', 'Costo patronal (no se descuenta al trabajador)'],
]

// La fuente del PDF solo trae los caracteres latinos
const plain = (text) => text.replaceAll('−', '-').replaceAll('≤', '<=')

/** Recibo de control para revisión del contador. No es un comprobante fiscal. */
export function downloadReceipt(receipt) {
  const { period, summary } = receipt
  const doc = new jsPDF({ unit: 'mm', format: 'letter' })

  doc.setFillColor('#022b1f')
  doc.rect(0, 0, 216, 30, 'F')
  doc.setTextColor(255, 255, 255)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(16)
  doc.text('RECIBO DE CONTROL DE NÓMINA', 14, 13)
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(9)
  doc.text('Documento de revisión. No es CFDI ni comprobante fiscal.', 14, 20)

  doc.setTextColor(31, 41, 55)
  const facts = [
    `Empleado: ${summary.employeeName}`,
    `${periodTitle(period)}. Pago: ${formatDate(period.payDate)}`,
    `Salario diario: ${money(receipt.dailySalary)}    SBC: ${money(receipt.contributionSalary)}    ${period.type === 'AGUINALDO' ? 'Días de aguinaldo' : 'Días pagados'}: ${summary.daysPaid}`,
    `Base gravada: ${money(receipt.taxableIncome)}    Ingreso exento: ${money(receipt.exemptIncome)}`,
  ]
  facts.forEach((text, index) => doc.text(text, 14, 39 + index * 5))

  let y = 62
  const table = (options) => {
    autoTable(doc, { startY: y, theme: 'striped', styles: { fontSize: 8, cellPadding: 1.2 }, headStyles: { fillColor: '#064e3b' }, ...options })
    y = doc.lastAutoTable.finalY + 4
  }

  SECTIONS.forEach(([kind, title]) => {
    const lines = receipt.lines.filter((line) => line.kind === kind)
    if (lines.length === 0) return
    table({
      head: [[title, 'Operación', 'Importe']],
      body: lines.map((line) => [line.name, plain(line.detail), money(line.amount)]),
      columnStyles: { 0: { cellWidth: 55 }, 2: { halign: 'right', cellWidth: 28 } },
    })
  })

  table({
    theme: 'plain',
    body: [
      ['Total de percepciones', money(summary.totalEarnings)],
      ['Total de deducciones', money(summary.totalDeductions)],
      ['NETO A PAGAR', money(summary.netPay)],
      ['Costo patronal', money(summary.totalEmployer)],
    ],
    columnStyles: { 0: { fontStyle: 'bold' }, 1: { halign: 'right' } },
  })

  const notes = [
    ...summary.alerts.map((alert) => ALERTS[alert] ?? alert),
    summary.reviewedAt
      ? `Visto bueno: ${summary.reviewedBy}${receipt.reviewNote ? `: ${receipt.reviewNote}` : ''}`
      : 'Sin visto bueno del contador.',
  ]
  table({ head: [['Observaciones']], body: notes.map((note) => [note]) })

  if (y > 245) {
    doc.addPage()
    y = 30
  }
  doc.line(14, y + 18, 90, y + 18)
  doc.line(120, y + 18, 196, y + 18)
  doc.setFontSize(8)
  doc.text('Contador', 14, y + 23)
  doc.text('Trabajador', 120, y + 23)

  doc.save(`recibo_${period.startDate}_${summary.employeeId}.pdf`)
}
