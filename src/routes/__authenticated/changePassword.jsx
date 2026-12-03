import { createFileRoute } from '@tanstack/react-router'
import ChangePassword from '../../components/pages/Login/ChangePassword'

export const Route = createFileRoute('/__authenticated/changePassword')({
  component: ChangePassword,
})
