import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { useState } from 'react'

// Los campos de fecha dan un día local; la API compara instantes.
const instant = (day, time) => (day ? new Date(`${day}T${time}`).toISOString() : '')

/** Listado paginado de auditoría: filtros, página y tamaño de página. */
export default function useAuditList(key, fetcher, emptyFilters) {
  const [filters, setFilters] = useState(emptyFilters)
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(20)

  const query = { ...filters, from: instant(filters.from, '00:00:00'), to: instant(filters.to, '23:59:59.999'), page, pageSize }
  const list = useQuery({
    queryKey: ['audit', key, query],
    queryFn: () => fetcher(query),
    placeholderData: keepPreviousData,
    staleTime: 0,
  })

  const change = (values) => { setFilters((current) => ({ ...current, ...values })); setPage(1) }

  return {
    list,
    filters,
    change,
    filter: (name) => ({ value: filters[name], onChange: (e) => change({ [name]: e.target.value }) }),
    clear: () => { setFilters(emptyFilters); setPage(1) },
    isFiltered: Object.keys(emptyFilters).some((name) => filters[name] !== emptyFilters[name]),
    page,
    setPage,
    pageSize,
    setPageSize: (size) => { setPageSize(size); setPage(1) },
  }
}
