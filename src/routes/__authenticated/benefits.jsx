import { createFileRoute } from '@tanstack/react-router'
import Benefits from '../../components/pages/HumanResources/Payroll/Benefits'

export const Route = createFileRoute('/__authenticated/benefits')({
  component: Benefits,
})
