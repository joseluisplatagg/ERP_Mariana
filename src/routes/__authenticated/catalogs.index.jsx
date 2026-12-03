import { createFileRoute } from '@tanstack/react-router'
import CatalogIndex from '../../components/pages/Catalogs/CatalogIndex'

export const Route = createFileRoute('/__authenticated/catalogs/')({
  component: CatalogIndex,
})
