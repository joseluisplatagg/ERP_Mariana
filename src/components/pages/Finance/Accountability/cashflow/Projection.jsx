import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { faEye, faEyeSlash } from '@fortawesome/free-solid-svg-icons'
import { Fragment, useState } from 'react'
import { errorBox, link } from '../../../HumanResources/Employee/attendance/ui'
import { day } from '../../../Inventory/shared/format'
import { Table } from '../../../Inventory/shared/ui'
import { amount } from '../accounting/format'
import { PROJECTION_CATEGORIES, projectCash } from '../accounting/ledger'
import { Figures } from '../accounting/ui'

const COLUMNS = [
  ['Semana'], ...PROJECTION_CATEGORIES.map(([, title]) => [title, 'text-right']),
  ['Neto', 'text-right'], ['Saldo proyectado', 'text-right'], ['Detalle', 'text-right'],
]

const Money = ({ value, strong }) => (
  <td className={`p-3 text-right font-mono whitespace-nowrap ${value < 0 ? 'text-rose-600' : ''} ${strong ? 'font-black' : ''}`}>
    {value === 0 && !strong ? '—' : amount(value)}
  </td>
)

export default function Projection({ ledger, scheduled, cutoff }) {
  const [openWeek, setOpenWeek] = useState(null)
  const projection = projectCash(ledger.accounts, ledger.entries, scheduled, cutoff)
  const { lowest } = projection

  return (
    <>
      <Figures items={[
        ['Efectivo real al corte', amount(projection.opening), `Caja y bancos al ${day(cutoff)}`],
        ['Saldo más bajo proyectado', amount(lowest.closing), `Semana del ${day(lowest.from)}`],
        ['Saldo a 13 semanas', amount(projection.closing), `Al ${day(projection.weeks.at(-1).to)}`],
      ]} />
      {lowest.closing < 0 && <p role="alert" className={errorBox}>El efectivo no alcanza en la semana del {day(lowest.from)}.</p>}
      <Table columns={COLUMNS}>
        {projection.weeks.map((week) => {
          const isOpen = openWeek === week.from
          return (
            <Fragment key={week.from}>
              <tr className="hover:bg-emerald-50/40">
                <td className="p-3 whitespace-nowrap">{day(week.from)} – {day(week.to)}</td>
                {PROJECTION_CATEGORIES.map(([key]) => <Money key={key} value={week.byCategory[key]} />)}
                <Money value={week.net} />
                <Money value={week.closing} strong />
                <td className="p-3 text-right">
                  <button type="button" disabled={week.items.length === 0} aria-expanded={isOpen} onClick={() => setOpenWeek(isOpen ? null : week.from)} className={`${link} text-emerald-900`}>
                    <FontAwesomeIcon className="mr-1.5" icon={isOpen ? faEyeSlash : faEye} />{isOpen ? 'Ocultar' : 'Ver'}
                  </button>
                </td>
              </tr>
              {isOpen && (
                <tr className="bg-gray-50">
                  <td colSpan={COLUMNS.length} className="px-6 py-3">
                    <ul className="flex flex-col gap-1 max-w-2xl">
                      {week.items.map((item) => (
                        <li key={`${item.date}-${item.concept}`} className="flex justify-between gap-4">
                          <span>
                            {day(item.date)} · {item.concept}
                            {item.isEstimate && <span className="ml-2 text-[10px] font-bold text-amber-700">ESTIMADO</span>}
                            {item.isOverdue && <span className="ml-2 text-[10px] font-bold text-rose-600">VENCIDO</span>}
                          </span>
                          <span className={`font-mono whitespace-nowrap ${item.amount < 0 ? 'text-rose-600' : ''}`}>{amount(item.amount)}</span>
                        </li>
                      ))}
                    </ul>
                  </td>
                </tr>
              )}
            </Fragment>
          )
        })}
      </Table>
      <p className="text-[11px] font-semibold text-gray-500">
        Fechas e importes de impuestos, aguinaldo y cuotas son de ejemplo y están por confirmar con el contador.
      </p>
    </>
  )
}
