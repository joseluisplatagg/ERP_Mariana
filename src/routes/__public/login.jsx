import { createFileRoute } from '@tanstack/react-router'
import Login from '../../components/pages/Login/Login'

export const Route = createFileRoute('/__public/login')({
  // `redirect`: pantalla privada que se pidió antes de iniciar sesión.
  validateSearch: (search) => (typeof search.redirect === 'string' ? { redirect: search.redirect } : {}),
  component: Login,
})
