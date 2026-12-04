import { createFileRoute, redirect } from '@tanstack/react-router'

// Los datos de la empresa se administran en su catálogo.
export const Route = createFileRoute('/__authenticated/company')({
  beforeLoad: () => {
    throw redirect({ to: '/catalogs/$catalogKey', params: { catalogKey: 'companies' }, replace: true })
  },
})
