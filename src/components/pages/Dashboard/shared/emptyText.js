/** Texto de una tabla sin renglones según el estado de sus orígenes; null si hay renglones. */
export default function emptyText(sources, rows, none) {
  if (rows.length) return null
  if (sources.some((source) => source.problem)) return 'No hay datos que mostrar.'
  if (sources.some((source) => source.data === undefined)) return 'Cargando…'
  return none
}
