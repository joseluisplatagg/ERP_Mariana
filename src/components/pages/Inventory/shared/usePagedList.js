import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { useState } from 'react'

/** Listado paginado: filtros y página. Todo lo de un `scope` (el módulo) se refresca junto. */
export default function usePagedList(key, fetcher, emptyFilters, scope = 'inventory') {
  const [filters, setFilters] = useState(emptyFilters)
  const [page, setPage] = useState(1)
  const query = { ...filters, page, pageSize: 20 }
  const list = useQuery({
    queryKey: [scope, key, query],
    queryFn: () => fetcher(query),
    placeholderData: keepPreviousData,
  })
  const change = (values) => { setFilters((current) => ({ ...current, ...values })); setPage(1) }

  return {
    list,
    filters,
    filter: (name) => ({ value: filters[name], onChange: (e) => change({ [name]: e.target.value }) }),
    check: (name) => ({ checked: Boolean(filters[name]), onChange: (e) => change({ [name]: e.target.checked || '' }) }),
    clear: () => { setFilters(emptyFilters); setPage(1) },
    isFiltered: Object.keys(emptyFilters).some((name) => filters[name] !== emptyFilters[name]),
    page,
    setPage,
  }
}
