import { createFileRoute } from '@tanstack/react-router'
import ForgotPassword from '../../components/pages/Login/ForgotPassword'

export const Route = createFileRoute('/__public/forgotPassword')({
  component: ForgotPassword,
})
