import { createFileRoute } from '@tanstack/react-router'
import AuditSettings from '../../components/pages/Settings/AuditSettings'

export const Route = createFileRoute('/__authenticated/auditSettings')({
  component: AuditSettings,
})
