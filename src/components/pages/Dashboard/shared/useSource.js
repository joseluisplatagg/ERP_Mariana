import { useQuery } from '@tanstack/react-query'
import useUser from '../../../../hooks/useUser'

// Un rechazo de la API (4xx) no cambia por repetirlo; se muestra de inmediato.
const retry = (attempts, error) => !(error.status < 500) && attempts < 2

/**
 * Datos de un módulo de origen. No se piden sin el permiso que exige la API.
 * `problem` explica por qué no hay cifra; nunca se sustituye por cero.
 */
export default function useSource(key, fetcher, { permission, module, enabled = true }) {
  const permissions = useUser().data?.permissions ?? []
  const allowed = permissions.includes(permission)
  const query = useQuery({ queryKey: ['reports', ...key], queryFn: fetcher, enabled: allowed && enabled, retry })

  let problem = null
  if (!allowed) problem = `Requiere el permiso ${permission}.`
  else if (query.error?.status === 404 && module) problem = `La API en ejecución no tiene el módulo de ${module}.`
  else if (query.error) problem = query.error.message

  return { data: problem ? undefined : query.data, problem }
}
