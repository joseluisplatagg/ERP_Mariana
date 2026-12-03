import { createFileRoute } from '@tanstack/react-router'
import Sales from '../../components/pages/Sales/Sales'

export const Route = createFileRoute('/__authenticated/sales')({
  component: Sales,
})
