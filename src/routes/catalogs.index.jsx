import { createFileRoute /*, redirect */ } from '@tanstack/react-router'
// import { session } from '../api/apiClient'
import UserLayout from '../components/layouts/UserLayout'
import CatalogIndex from '../components/pages/Catalogs/CatalogIndex'

export const Route = createFileRoute('/catalogs/')({
  beforeLoad: () => {
    // TEMPORAL-SIN-BACKEND
    // if (!session.get()) throw redirect({ to: '/login' })
  },
  component: CatalogIndexRoute,
})

function CatalogIndexRoute() {
  return (
    <UserLayout>
      <CatalogIndex />
    </UserLayout>
  )
}
