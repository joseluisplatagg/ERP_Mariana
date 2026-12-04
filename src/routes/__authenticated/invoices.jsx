import { createFileRoute } from '@tanstack/react-router'
import Invoicing from '../../components/pages/Billing/Invoicing'

export const Route = createFileRoute('/__authenticated/invoices')({
  component: Invoicing,
})
