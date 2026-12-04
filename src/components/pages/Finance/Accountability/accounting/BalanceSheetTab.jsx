import { amount } from './format'
import { Figures, Section, Statement, Total } from './ui'

export default function BalanceSheetTab({ reports: { balance } }) {
  return (
    <>
      <Figures items={[
        ['Activo', amount(balance.assets)],
        ['Pasivo', amount(balance.liabilities)],
        ['Capital contable', amount(balance.equity)],
      ]} />
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4 items-start">
        <Statement title="Activo">
          {balance.assetSections.map((section) => <Section key={section.title} section={section} />)}
          <Total strong label="Total activo" value={balance.assets} />
        </Statement>
        <Statement title="Pasivo y capital">
          {balance.claimSections.map((section) => <Section key={section.title} section={section} />)}
          <Total strong label="Total pasivo más capital" value={balance.liabilities + balance.equity} />
        </Statement>
      </div>
    </>
  )
}
