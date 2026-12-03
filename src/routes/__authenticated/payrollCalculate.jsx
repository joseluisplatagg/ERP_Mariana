import { createFileRoute } from '@tanstack/react-router'
import PayrollCalculate from '../../components/pages/HumanResources/Payroll/PayrollCalculate'

export const Route = createFileRoute('/__authenticated/payrollCalculate')({
  component: PayrollCalculate,
})
