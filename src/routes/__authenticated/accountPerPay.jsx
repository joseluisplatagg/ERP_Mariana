import { createFileRoute } from '@tanstack/react-router'
import AccountsPerPay from '../../components/pages/Finance/Accountability/AccountsPerPay'

export const Route = createFileRoute('/__authenticated/accountPerPay')({
  component: AccountsPerPay,
})
