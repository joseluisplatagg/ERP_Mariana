import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { faBoxesStacked, faClipboardCheck, faRightLeft, faTags, faTruckArrowRight, faTriangleExclamation, faWarehouse } from '@fortawesome/free-solid-svg-icons'
import { useState } from 'react'
import { primary, secondary } from '../HumanResources/Employee/attendance/ui'
import AlertsTab from './AlertsTab'
import CountsTab from './CountsTab'
import LotsTab from './LotsTab'
import MovementsTab from './MovementsTab'
import { PageHeader } from './shared/ui'
import StockTab from './StockTab'
import TransfersTab from './TransfersTab'

const TABS = [
  { key: 'stock', text: 'Existencias', icon: faWarehouse, Content: StockTab },
  { key: 'lots', text: 'Lotes', icon: faTags, Content: LotsTab },
  { key: 'movements', text: 'Movimientos', icon: faRightLeft, Content: MovementsTab },
  { key: 'transfers', text: 'Traspasos', icon: faTruckArrowRight, Content: TransfersTab },
  { key: 'counts', text: 'Conteo físico', icon: faClipboardCheck, Content: CountsTab },
  { key: 'alerts', text: 'Alertas', icon: faTriangleExclamation, Content: AlertsTab },
]

export default function Inventory() {
  const [tab, setTab] = useState(TABS[0].key)
  const { Content } = TABS.find((item) => item.key === tab)

  return (
    <div className="w-full flex flex-col gap-4 text-left">
      <PageHeader icon={faBoxesStacked} title="Inventario de insumos" subtitle="Cantidades en unidad de consumo">
        <div role="tablist" aria-label="Inventario" className="flex flex-wrap gap-2">
          {TABS.map((item) => (
            <button key={item.key} type="button" role="tab" aria-selected={tab === item.key} onClick={() => setTab(item.key)} className={tab === item.key ? primary : secondary}>
              <FontAwesomeIcon className="mr-1.5" icon={item.icon} />{item.text}
            </button>
          ))}
        </div>
      </PageHeader>

      <Content />
    </div>
  )
}
