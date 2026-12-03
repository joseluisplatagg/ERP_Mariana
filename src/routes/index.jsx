import { createFileRoute, redirect } from '@tanstack/react-router'

export const Route = createFileRoute('/')({
  // Sin sesión, la ruta layout privada envía a /login.
  beforeLoad: () => {
    throw redirect({ to: '/homePage' })
  },
})
