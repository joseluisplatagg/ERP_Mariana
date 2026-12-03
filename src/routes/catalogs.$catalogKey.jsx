import { createFileRoute, notFound /*, redirect */ } from '@tanstack/react-router'
// import { session } from '../api/apiClient'
import { findCatalog } from '../catalogs/definitions'
import UserLayout from '../components/layouts/UserLayout'
import CatalogPage from '../components/pages/Catalogs/CatalogPage'

export const Route = createFileRoute('/catalogs/$catalogKey')({
  beforeLoad: ({ params }) => {
    // TEMPORAL-SIN-BACKEND
    // if (!session.get()) throw redirect({ to: '/login' })
    if (!findCatalog(params.catalogKey)) throw notFound()
  },
  component: CatalogRoute,
})

function CatalogRoute() {
  const { catalogKey } = Route.useParams()
  return (
    <UserLayout>
      {/* key: cada catálogo reinicia filtros y formulario */}
      <CatalogPage key={catalogKey} definition={findCatalog(catalogKey)} />
    </UserLayout>
  )
}
