import { createFileRoute, notFound } from '@tanstack/react-router'
import { findCatalog } from '../../catalogs/definitions'
import CatalogPage from '../../components/pages/Catalogs/CatalogPage'

export const Route = createFileRoute('/__authenticated/catalogs/$catalogKey')({
  beforeLoad: ({ params }) => {
    if (!findCatalog(params.catalogKey)) throw notFound()
  },
  component: CatalogRoute,
})

function CatalogRoute() {
  const { catalogKey } = Route.useParams()
  // key: cada catálogo reinicia filtros y formulario
  return <CatalogPage key={catalogKey} definition={findCatalog(catalogKey)} />
}
