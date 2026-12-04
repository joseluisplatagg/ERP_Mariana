import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { faCheck, faPenToSquare } from '@fortawesome/free-solid-svg-icons'
import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { catalogApi, fetchAll } from '../../../../api/catalogs'
import { payrollApi } from '../../../../api/payroll'
import { card, errorBox, primary, secondary } from '../../HumanResources/Employee/attendance/ui'
import PeriodFields from '../../HumanResources/Payroll/run/PeriodFields'
import { formatDate, money, suggestedDates } from '../../HumanResources/Payroll/run/format'

const SOURCES = {
  PARAMETRO: { definitions: 'fiscal-parameters', entries: 'fiscal-parameter-values', owner: 'parameterId' },
  TARIFA: { definitions: 'rate-tables', entries: 'rate-table-versions', owner: 'rateTableId' },
}

/** Las cuatro listas fiscales completas: pocas peticiones aunque se pidan decenas de valores. */
async function loadCatalogs() {
  const paths = Object.values(SOURCES).flatMap((s) => [s.definitions, s.entries])
  const lists = await Promise.all(paths.map((path) => fetchAll(path)))
  return Object.fromEntries(paths.map((path, index) => [path, lists[index]]))
}

function find(catalogs, requirement) {
  const source = SOURCES[requirement.kind]
  const definition = catalogs?.[source.definitions].find((d) => d.code === requirement.code)
  const inDate = (e) => e[source.owner] === definition?.id && e.isActive !== false
    && e.validFrom <= requirement.date && (!e.validTo || e.validTo >= requirement.date)
  const entries = (catalogs?.[source.entries].filter(inDate) ?? []).sort((a, b) => b.validFrom.localeCompare(a.validFrom))
  // El que se usa es el aprobado más reciente; si no hay, el pendiente más reciente.
  const entry = entries.find((e) => !e.pendingValidation) ?? entries[0]
  return { source, definition, entry }
}

function Source({ text }) {
  const url = text.match(/https?:\/\/\S+/)?.[0]
  if (!url) return text
  return (
    <>
      {text.replace(url, '').trim()}{' '}
      <a href={url} target="_blank" rel="noreferrer" className="font-bold text-cyan-700 underline">Abrir fuente</a>
    </>
  )
}

function Brackets({ rows }) {
  return (
    <details className="mt-1">
      <summary className="cursor-pointer font-bold text-emerald-700">Ver {rows.length} rangos</summary>
      <table className="mt-1 text-[11px] tabular-nums">
        <thead><tr className="text-gray-400"><th className="pr-4">Inferior</th><th className="pr-4">Superior</th><th className="pr-4">Cuota fija</th><th>%</th></tr></thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.lowerLimit} className="text-right">
              <td className="pr-4">{row.lowerLimit}</td><td className="pr-4">{row.upperLimit ?? 'en adelante'}</td>
              <td className="pr-4">{money(row.fixedFee)}</td><td>{row.percentage}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </details>
  )
}

/** Qué pide el cálculo de un periodo, con su valor, vigencia, fuente y aprobación. */
export default function Requirements({ can }) {
  const queryClient = useQueryClient()
  const [period, setPeriod] = useState(() => ({ type: 'SEMANAL', ...suggestedDates('SEMANAL') }))
  const [onlyMissing, setOnlyMissing] = useState(false)
  const [confirming, setConfirming] = useState(null)

  const requirements = useQuery({
    queryKey: ['payroll', 'requirements', period],
    queryFn: () => payrollApi.requirements(period),
    retry: false,
  })
  const catalogs = useQuery({ queryKey: ['payroll', 'fiscal-catalogs'], queryFn: loadCatalogs, retry: false })
  const approve = useMutation({
    mutationFn: ({ path, id }) => catalogApi(path).action(id, 'validate'),
    onSettled: () => {
      setConfirming(null)
      return queryClient.invalidateQueries({ queryKey: ['payroll'] })
    },
  })
  const missing = requirements.data?.filter((r) => !r.isReady).length ?? 0
  const rows = requirements.data?.filter((r) => !onlyMissing || !r.isReady) ?? []

  return (
    <div className="flex flex-col gap-4">
      <div className={`${card} flex flex-wrap items-end gap-3`}>
        <PeriodFields values={period} onChange={setPeriod} />
        <label className="flex items-center gap-1.5 text-xs font-bold text-gray-600 pb-2.5">
          <input type="checkbox" checked={onlyMissing} onChange={(e) => setOnlyMissing(e.target.checked)} />
          Solo lo que falta
        </label>
        {requirements.data && (
          <p className={`ml-auto text-xs font-bold pb-2.5 ${missing ? 'text-amber-700' : 'text-emerald-700'}`}>
            {missing ? `Faltan ${missing} de ${requirements.data.length}` : 'Listo para calcular'}
          </p>
        )}
      </div>

      {[requirements.error, catalogs.error, approve.error].filter(Boolean).map((error) => (
        <p key={error.message} role="alert" className={errorBox}>{error.message}</p>
      ))}

      {rows.length > 0 && (
        <ul className={`${card} flex flex-col divide-y divide-gray-100 text-xs`}>
          {rows.map((requirement) => {
            const key = `${requirement.kind}-${requirement.code}`
            if (requirement.kind === 'EMPRESA') {
              return (
                <li key={key} className="py-3 flex flex-wrap items-center justify-between gap-2">
                  <span className="font-bold text-gray-800">Datos de la empresa (define la zona del salario mínimo)</span>
                  {requirement.isReady
                    ? <span className="font-bold text-emerald-700"><FontAwesomeIcon className='mr-1' icon={faCheck} />Capturada</span>
                    : <Link to="/company" className={`btn ${secondary}`}><FontAwesomeIcon className='mr-1.5' icon={faPenToSquare} />Capturar empresa</Link>}
                </li>
              )
            }
            const { source, definition, entry } = find(catalogs.data, requirement)
            return (
              <li key={key} className="py-3 flex flex-wrap items-start justify-between gap-3">
                <div className="flex-1 min-w-64">
                  <p className="font-bold text-gray-800">{definition?.name ?? requirement.code} <span className="font-normal text-gray-400">{requirement.code}</span></p>
                  {definition?.description && <p className="text-gray-500">{definition.description}</p>}
                  {entry ? (
                    <div className="text-gray-500">
                      {requirement.kind === 'PARAMETRO' && <span className="font-black text-gray-900 mr-2">{entry.value}</span>}
                      Vigente desde {formatDate(entry.validFrom)}{entry.validTo && ` hasta ${formatDate(entry.validTo)}`}.{' '}
                      <Source text={entry.source ?? ''} />
                      {entry.brackets && <Brackets rows={entry.brackets} />}
                    </div>
                  ) : (
                    catalogs.data && <p className="text-amber-700">Sin valor capturado para el {formatDate(requirement.date)}.</p>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  {requirement.isReady && <span className="font-bold text-emerald-700"><FontAwesomeIcon className='mr-1' icon={faCheck} />Aprobado</span>}
                  {!requirement.isReady && entry && can('nomina.editar') && (
                    <button
                      type="button"
                      disabled={approve.isPending}
                      onClick={() => (confirming === key ? approve.mutate({ path: source.entries, id: entry.id }) : setConfirming(key))}
                      className={primary}
                    >
                      <FontAwesomeIcon className='mr-1.5' icon={faCheck} />{confirming === key ? 'Confirmar aprobación' : 'Aprobar'}
                    </button>
                  )}
                  {!requirement.isReady && catalogs.data && !entry && (
                    <Link to="/catalogs/$catalogKey" params={{ catalogKey: source.entries }} className={`btn ${secondary}`}>
                      <FontAwesomeIcon className='mr-1.5' icon={faPenToSquare} />Capturar
                    </Link>
                  )}
                </div>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
