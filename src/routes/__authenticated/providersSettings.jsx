import { createFileRoute } from '@tanstack/react-router'
import ProvidersSettings from '../../components/pages/Settings/ProvidersSettings'

export const Route = createFileRoute('/__authenticated/providersSettings')({
  component: ProvidersSettings,
})
