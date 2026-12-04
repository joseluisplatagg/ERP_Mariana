import { Table } from '../../../Inventory/shared/ui'
import { day, money } from '../../../Inventory/shared/format'

const COLUMNS = [['Póliza'], ['Fecha'], ['Concepto'], ['Cuenta'], ['Cargo', 'text-right'], ['Abono', 'text-right']]

export default function EntriesTab({ ledger, period }) {
  const names = new Map(ledger.accounts.map((account) => [account.code, account.name]))
  const entries = ledger.entries
    .filter((entry) => entry.date >= period.from && entry.date <= period.to)
    .sort((a, b) => b.date.localeCompare(a.date))

  return (
    <Table columns={COLUMNS} empty={entries.length === 0 ? 'No hay pólizas en el periodo.' : null}>
      {entries.map((entry) => entry.lines.map((line, index) => (
        <tr key={`${entry.id}-${index}`} className="hover:bg-emerald-50/40 align-top">
          {index === 0 && (
            <>
              <td rowSpan={entry.lines.length} className="p-3 whitespace-nowrap">
                <span className="block font-bold text-gray-900">{entry.folio}</span>
                <span className="block text-gray-400">{entry.type}</span>
              </td>
              <td rowSpan={entry.lines.length} className="p-3 whitespace-nowrap">{day(entry.date)}</td>
              <td rowSpan={entry.lines.length} className="p-3">{entry.concept}</td>
            </>
          )}
          <td className="px-3 py-2"><span className="font-mono text-gray-400 mr-2">{line.accountCode}</span>{names.get(line.accountCode)}</td>
          <td className="px-3 py-2 text-right font-mono whitespace-nowrap">{line.debit ? money(line.debit) : ''}</td>
          <td className="px-3 py-2 text-right font-mono whitespace-nowrap">{line.credit ? money(line.credit) : ''}</td>
        </tr>
      )))}
    </Table>
  )
}
