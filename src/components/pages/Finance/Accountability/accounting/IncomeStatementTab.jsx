import { amount } from './format'
import { Figures, Section, Statement, Total } from './ui'

const margin = (value, revenue) => (revenue > 0 ? `${((value / revenue) * 100).toFixed(1)} % de los ingresos` : undefined)

export default function IncomeStatementTab({ reports: { income } }) {
  const revenue = income.revenue.total
  return (
    <>
      <Figures items={[
        ['Utilidad bruta', amount(income.grossProfit), margin(income.grossProfit, revenue)],
        ['Utilidad de operación', amount(income.operatingProfit), margin(income.operatingProfit, revenue)],
        ['Utilidad neta registrada', amount(income.netProfit), margin(income.netProfit, revenue)],
      ]} />
      <Statement title="Estado de resultados del periodo">
        <Section section={income.revenue} totalLabel="Ingresos netos" />
        <Section section={income.costs} />
        <Total label="Utilidad bruta" value={income.grossProfit} />
        <Section section={income.expenses} />
        <Total label="Utilidad de operación" value={income.operatingProfit} />
        <Section section={income.financial} />
        <Total label="Utilidad antes de impuestos" value={income.profitBeforeTaxes} />
        <Section section={income.taxes} />
        <Total strong label="Utilidad neta registrada" value={income.netProfit} />
      </Statement>
      <p className="text-[11px] font-semibold text-gray-500">
        No se estiman ISR ni PTU: dependen del régimen y de la renta gravable, que debe determinar el contador.
        Aparecen aquí cuando exista una póliza que los provisione.
      </p>
    </>
  )
}
