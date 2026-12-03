import { createFileRoute } from '@tanstack/react-router'
import AccountingModule from '../../components/pages/Finance/Accountability/AccountingModule'

export const Route = createFileRoute('/__authenticated/accountingModule')({
  component: AccountingModule,
})
