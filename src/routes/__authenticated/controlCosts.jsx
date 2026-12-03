import { createFileRoute } from '@tanstack/react-router'
import ControlCosts from '../../components/pages/Finance/Accountability/ControlCosts'

export const Route = createFileRoute('/__authenticated/controlCosts')({
  component: ControlCosts,
})
