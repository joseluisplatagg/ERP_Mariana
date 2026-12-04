import { createFileRoute } from '@tanstack/react-router'
import Inspection from '../../components/pages/Orders/Inspection'

export const Route = createFileRoute('/__authenticated/orders/inspection')({
  component: Inspection,
})
