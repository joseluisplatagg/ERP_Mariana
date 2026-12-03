import { createFileRoute } from '@tanstack/react-router'
import SalesIncomes from '../../components/pages/Dashboard/SalesIncomes'

export const Route = createFileRoute('/__authenticated/salesIncomes')({
  component: SalesIncomes,
})
