import { createFileRoute } from '@tanstack/react-router'
import Orders from '../../components/pages/Orders/Orders'

export const Route = createFileRoute('/__authenticated/orders/')({
  component: Orders,
})
