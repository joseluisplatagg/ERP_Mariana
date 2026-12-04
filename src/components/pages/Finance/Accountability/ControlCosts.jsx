import { faFilterCircleDollar } from '@fortawesome/free-solid-svg-icons'
import usePeriod from '../../Dashboard/shared/period'
import { PeriodBar } from '../../Dashboard/shared/ui'
import { PageHeader } from '../../Inventory/shared/ui'
import Deviation from './costs/Deviation'
import ServiceMargins from './costs/ServiceMargins'
import SupplyCosts from './costs/SupplyCosts'

const ControlCosts = () => {
  const period = usePeriod()
  return (
    <div className="w-full flex flex-col gap-5 text-left">
      <PageHeader icon={faFilterCircleDollar} title="Control y costos" subtitle="Costo = insumos + mano de obra + destajo + indirectos + traslado" />
      <PeriodBar period={period} />
      <ServiceMargins period={period} />
      <SupplyCosts period={period} />
      <Deviation />
    </div>
  )
}

export default ControlCosts
