import { createFileRoute } from '@tanstack/react-router'
import CashFlow from '../../components/pages/Finance/Accountability/CashFlow'

export const Route = createFileRoute('/__authenticated/cashFlow')({
  component: CashFlow,
})
