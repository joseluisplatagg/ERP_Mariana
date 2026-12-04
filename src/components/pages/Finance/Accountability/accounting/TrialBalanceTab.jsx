import { useState } from 'react'
import { card, input, label } from '../../../HumanResources/Employee/attendance/ui'
import { Table } from '../../../Inventory/shared/ui'
import { amount } from './format'

const COLUMNS = [
  ['Cuenta'], ['Nombre'], ['Inicial deudor', 'text-right'], ['Inicial acreedor', 'text-right'],
  ['Cargos', 'text-right'], ['Abonos', 'text-right'], ['Final deudor', 'text-right'], ['Final acreedor', 'text-right'],
]

const cells = (values) => values.map(([key, value]) => (
  <td key={key} className="p-3 text-right font-mono whitespace-nowrap">{value > 0 ? amount(value) : '—'}</td>
))

export default function TrialBalanceTab({ reports: { trial } }) {
  const [search, setSearch] = useState('')
  const text = search.trim().toLowerCase()
  const rows = trial.rows.filter((row) => `${row.account.code} ${row.account.name}`.toLowerCase().includes(text))
  const { totals } = trial

  return (
    <>
      <div className={card}>
        <label className={`${label} max-w-md`}>Buscar cuenta
          <input type="search" className={input} value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Código o nombre" />
        </label>
      </div>
      <Table columns={COLUMNS} empty={rows.length === 0 ? 'No hay cuentas con movimientos para mostrar.' : null}>
        {rows.map((row) => (
          <tr key={row.account.code} className="hover:bg-emerald-50/40">
            <td className="p-3 font-mono text-gray-400">{row.account.code}</td>
            <td className="p-3 font-bold text-gray-900">{row.account.name}</td>
            {cells([['id', row.initial], ['ic', -row.initial], ['d', row.debit], ['c', row.credit], ['fd', row.final], ['fc', -row.final]])}
          </tr>
        ))}
        {/* Las sumas son siempre de toda la balanza, aunque haya búsqueda. */}
        <tr className="bg-emerald-950 text-white font-black">
          <td colSpan="2" className="p-3">Sumas de la balanza</td>
          {cells([
            ['id', totals.initialDebit], ['ic', totals.initialCredit], ['d', totals.debit], ['c', totals.credit],
            ['fd', totals.finalDebit], ['fc', totals.finalCredit],
          ])}
        </tr>
      </Table>
    </>
  )
}
