import { createFileRoute } from '@tanstack/react-router'
import GeneralDashboard from '../../components/pages/Dashboard/GeneralDashboard'

export const Route = createFileRoute('/__authenticated/generalDashboard')({
  component: GeneralDashboard,
})
