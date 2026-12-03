import { createFileRoute, redirect } from '@tanstack/react-router'
import { canOpen } from '../access/permissions'
import { session } from '../api/apiClient'
import { userStateQuery } from '../api/auth'
import AccessError from '../components/pages/GlobalViews/AccessError'
import UserLayout from '../components/layouts/UserLayout'

// Ruta layout de todo lo privado: exige sesión y el permiso de la pantalla.
export const Route = createFileRoute('/__authenticated')({
  beforeLoad: async ({ context, location }) => {
    const toLogin = () => {
      session.clear()
      context.queryClient.removeQueries()
      return redirect({ to: '/login', search: { redirect: location.href } })
    }
    if (!session.get()) throw toLogin()

    let user
    try {
      user = await context.queryClient.fetchQuery(userStateQuery)
    } catch (error) {
      if (error.status === 401) throw toLogin()
      throw error
    }
    if (!user.isActive) throw toLogin()
    // Con contraseña por cambiar la API rechaza toda acción con permiso: primero se cambia.
    if (session.get().mustChangePassword && location.pathname.toLowerCase() !== '/changepassword') {
      throw redirect({ to: '/changePassword', replace: true })
    }
    if (!canOpen(location.pathname, user.permissions)) throw redirect({ to: '/unauthorized', replace: true })
  },
  component: UserLayout,
  errorComponent: AccessError,
})
