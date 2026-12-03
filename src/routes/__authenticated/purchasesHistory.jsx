import { createFileRoute } from '@tanstack/react-router'
import PurchasesHistory from '../../components/pages/Purchases/PurchasesHistory'

export const Route = createFileRoute('/__authenticated/purchasesHistory')({
  component: PurchasesHistory,
})
