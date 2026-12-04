import { amount } from './format'
import { Figures, Section, Statement, Total } from './ui'

export default function CashFlowTab({ reports: { flow } }) {
  return (
    <>
      <Figures items={[
        ['Efectivo al inicio', amount(flow.opening)],
        ['Variación del periodo', amount(flow.net)],
        ['Efectivo al final', amount(flow.closing), 'Caja y bancos'],
      ]} />
      <Statement title="Flujo de efectivo (método directo, por contrapartida)">
        {flow.sections.map((section) => <Section key={section.title} section={section} totalLabel={`Flujo neto de ${section.title.toLowerCase()}`} />)}
        <Total label="Incremento o disminución del efectivo" value={flow.net} />
        <Total label="Efectivo al inicio del periodo" value={flow.opening} />
        <Total strong label="Efectivo al final del periodo" value={flow.closing} />
      </Statement>
    </>
  )
}
