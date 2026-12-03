import { createFileRoute, redirect } from '@tanstack/react-router'

// Los proveedores se administran en su catálogo.
export const Route = createFileRoute('/__authenticated/providersSettings')({
  beforeLoad: () => {
    throw redirect({ to: '/catalogs/$catalogKey', params: { catalogKey: 'suppliers' }, replace: true })
  },
})
