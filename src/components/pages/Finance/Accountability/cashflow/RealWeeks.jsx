import { day } from '../../../Inventory/shared/format'
import { Table } from '../../../Inventory/shared/ui'
import { amount } from '../accounting/format'
import { weeklyCash } from '../accounting/ledger'
import { Figures } from '../accounting/ui'

const COLUMNS = [['Semana'], ['Entradas', 'text-right'], ['Salidas', 'text-right'], ['Neto', 'text-right'], ['Saldo final', 'text-right']]

export default function RealWeeks({ ledger, cutoff }) {
  const weeks = weeklyCash(ledger.accounts, ledger.entries, cutoff)
  const total = (name) => weeks.reduce((sum, week) => sum + week[name], 0)

  return (
    <>
      <Figures items={[
        ['Entradas del periodo', amount(total('inflows'))],
        ['Salidas del periodo', amount(total('outflows'))],
        ['Efectivo al corte', amount(weeks.at(-1).closing), `Caja y bancos al ${day(cutoff)}`],
      ]} />
      <Table columns={COLUMNS}>
        {weeks.map((week) => (
          <tr key={week.from} className="hover:bg-emerald-50/40">
            <td className="p-3 whitespace-nowrap">{day(week.from)} – {day(week.to)}</td>
            {['inflows', 'outflows', 'net', 'closing'].map((name) => (
              <td key={name} className={`p-3 text-right font-mono whitespace-nowrap ${week[name] < 0 ? 'text-rose-600' : ''}`}>{amount(week[name])}</td>
            ))}
          </tr>
        ))}
      </Table>
      <p className="text-[11px] font-semibold text-gray-500">
        Hasta 13 semanas, desde la primera póliza. Los saldos iniciales cuentan en el saldo, no como entrada.
      </p>
    </>
  )
}
