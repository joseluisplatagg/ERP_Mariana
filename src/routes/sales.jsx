import { createFileRoute /*, redirect */ } from '@tanstack/react-router'
// import { session } from '../api/apiClient'
import UserLayout from '../components/layouts/UserLayout'
import Sales from '../components/pages/Sales/Sales'

export const Route = createFileRoute('/sales')({
  // Los servicios y precios vienen de la API: requiere sesión.
  beforeLoad: () => {
    // TEMPORAL-SIN-BACKEND
    // if (!session.get()) throw redirect({ to: '/login' })
  },
  component: SalesRoute,
})

function SalesRoute() {
  return (
    <UserLayout>
      <Sales />
    </UserLayout>
  )
}
