import { createFileRoute } from '@tanstack/react-router'
import SalesHistory from '../../components/pages/Sales/SalesHistory'

export const Route = createFileRoute('/__authenticated/salesHistory')({
  component: SalesHistory,
})
