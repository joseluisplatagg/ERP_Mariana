import { createFileRoute } from '@tanstack/react-router'
import PermissionsSettings from '../../components/pages/Settings/PermissionsSettings'

export const Route = createFileRoute('/__authenticated/permissionsSettings')({
  component: PermissionsSettings,
})
