import { createFileRoute } from '@tanstack/react-router'
import UsersSettings from '../../components/pages/Settings/UsersSettings'

export const Route = createFileRoute('/__authenticated/usersSettings')({
  component: UsersSettings,
})
