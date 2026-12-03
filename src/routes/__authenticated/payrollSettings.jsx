import { createFileRoute } from '@tanstack/react-router'
import PayrollSettings from '../../components/pages/Settings/PayrollSettings'

export const Route = createFileRoute('/__authenticated/payrollSettings')({
  component: PayrollSettings,
})
