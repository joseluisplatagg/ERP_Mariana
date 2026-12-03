import { createFileRoute } from '@tanstack/react-router'
import PricesServicesSettings from '../../components/pages/Settings/PricesServicesSettings'

export const Route = createFileRoute('/__authenticated/priceServicesSettings')({
  component: PricesServicesSettings,
})
