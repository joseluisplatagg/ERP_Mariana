import { createFileRoute } from '@tanstack/react-router'
import ResetPassword from '../../components/pages/Login/ResetPassword'

export const Route = createFileRoute('/__public/resetPassword')({
  // `token`: viene en el enlace del correo (PasswordReset:ResetUrl de la API).
  validateSearch: (search) => (search.token ? { token: String(search.token) } : {}),
  component: ResetPassword,
})
