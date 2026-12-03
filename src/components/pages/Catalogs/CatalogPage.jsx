import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { faBan, faBolt, faCheck, faChevronLeft, faChevronRight, faLock, faPenToSquare, faPlus, faRotateLeft, faTrash } from '@fortawesome/free-solid-svg-icons'
import { useState } from 'react'
import { keepPreviousData, useMutation, useQueries, useQuery, useQueryClient } from '@tanstack/react-query'
import { catalogApi, fetchAll } from '../../../api/catalogs'
import { getUserState } from '../../../api/auth'
import CatalogForm from './CatalogForm'
import { optionLabel } from './labels'

const PAGE_SIZE = 20
const linkButton = 'text-[11px] font-bold uppercase tracking-wider cursor-pointer disabled:opacity-40'
const filterClass = 'p-2 bg-gray-50 border border-gray-200 rounded-xl text-xs font-semibold'
// Propiedades que devuelve la API y no se capturan en el formulario.
const COMPUTED = { status: 'Estatus', nextCodes: 'Siguientes' }

function useColumns(definition) {
  const names = definition.columns
    ?? (definition.kind === 'version' ? definition.fields.map((field) => field.name) : ['code', 'name', 'description'])
  const columns = names.map(
    (name) => definition.fields.find((field) => field.name === name) ?? { name, label: COMPUTED[name] ?? name }
  )

  // Nombres de los registros referenciados, para no mostrar solo ids.
  const sources = [...new Set(columns.filter((column) => column.type === 'ref').map((column) => column.source))]
  const lookups = useQueries({
    queries: sources.map((source) => ({ queryKey: ['catalog-options', source], queryFn: () => fetchAll(source) })),
  })

  const format = (column, record) => {
    const value = record[column.name]
    if (value === null || value === undefined || value === '') return '—'
    if (column.type === 'ref') {
      const found = lookups[sources.indexOf(column.source)]?.data?.find((item) => item.id === value)
      return found ? optionLabel(found) : `#${value}`
    }
    if (typeof value === 'boolean') return value ? 'Sí' : 'No'
    if (column.type === 'rows') {
      if (value.length === 0) return '—'
      return value.map((row, index) => (
        <div key={index}>{column.columns.map((c) => `${c.label}: ${row[c.name] ?? '—'}`).join(' · ')}</div>
      ))
    }
    return Array.isArray(value) ? value.join(', ') : value
  }
  return { columns, format }
}

export default function CatalogPage({ definition, createLabel = 'Nuevo', createIcon = faPlus }) {
  const api = catalogApi(definition.path)
  const queryClient = useQueryClient()
  const isVersion = definition.kind === 'version'
  const isReadOnly = definition.kind === 'readonly'
  const [search, setSearch] = useState('')
  const [onlyActive, setOnlyActive] = useState(true)
  const [ownerId, setOwnerId] = useState('')
  const [page, setPage] = useState(1)
  const [editing, setEditing] = useState(undefined) // undefined: cerrado · null: alta
  const { columns, format } = useColumns(definition)

  const filters = isVersion
    ? { ownerId, page, pageSize: PAGE_SIZE }
    : { search, isActive: onlyActive || undefined, page, pageSize: PAGE_SIZE }

  const list = useQuery({
    queryKey: ['catalog', definition.path, filters],
    queryFn: () => api.search(filters),
    placeholderData: keepPreviousData,
  })
  const user = useQuery({ queryKey: ['current-user'], queryFn: getUserState, staleTime: 5 * 60 * 1000 })
  // La API valida los permisos; aquí solo se ocultan las acciones no permitidas.
  const can = (verb) => !isReadOnly && Boolean(user.data?.permissions.includes(`${definition.module}.${verb}`))

  const ownerField = definition.fields.find((field) => field.name === definition.owner)
  const owners = useQuery({
    queryKey: ['catalog-options', ownerField?.source],
    queryFn: () => fetchAll(ownerField.source),
    enabled: Boolean(ownerField),
  })

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ['catalog'] })
    queryClient.invalidateQueries({ queryKey: ['catalog-options'] })
  }
  const save = useMutation({
    mutationFn: (input) => (editing ? api.update(editing.id, input, editing.version) : api.create(input)),
    onSuccess: () => { setEditing(undefined); refresh() },
  })
  const rowAction = useMutation({ mutationFn: (run) => run(), onSuccess: refresh })

  const openForm = (record) => { save.reset(); setEditing(record) }

  const deactivate = (record) => {
    const reason = window.prompt('Motivo de la inactivación:')
    if (reason?.trim()) rowAction.mutate(() => api.remove(record.id, reason.trim()))
  }
  const closePeriod = (record) => {
    if (window.confirm('¿Terminar hoy la vigencia de este periodo?')) rowAction.mutate(() => api.close(record.id))
  }
  const deletePeriod = (record) => {
    if (window.confirm('¿Borrar este periodo? No se puede deshacer.')) rowAction.mutate(() => api.remove(record.id))
  }

  const approve = (record) => {
    if (window.confirm('¿Aprobar este periodo? A partir de la aprobación entra en los cálculos.')) {
      rowAction.mutate(() => api.action(record.id, 'validate'))
    }
  }

  const rowButtons = (record) => {
    if (isVersion) {
      return (
        <>
          {definition.approvable && record.pendingValidation && can('editar') && <button type="button" disabled={rowAction.isPending} onClick={() => approve(record)} className={`${linkButton} text-cyan-700`}><FontAwesomeIcon className='mr-1.5' icon={faCheck} />Aprobar</button>}
          {can('editar') && !record.validTo && <button type="button" onClick={() => closePeriod(record)} className={`${linkButton} text-emerald-700`}><FontAwesomeIcon className='mr-1.5' icon={faLock} />Cerrar</button>}
          {can('eliminar') && <button type="button" onClick={() => deletePeriod(record)} className={`${linkButton} text-rose-600`}><FontAwesomeIcon className='mr-1.5' icon={faTrash} />Borrar</button>}
        </>
      )
    }
    return (
      <>
        {can('editar') && <button type="button" onClick={() => openForm(record)} className={`${linkButton} text-emerald-700`}><FontAwesomeIcon className='mr-1.5' icon={faPenToSquare} />Editar</button>}
        {can('editar') && record.isActive && definition.actions?.map((action) => (
          <button key={action.name} type="button" disabled={rowAction.isPending} onClick={() => rowAction.mutate(() => api.action(record.id, action.name))} className={`${linkButton} text-cyan-700`}><FontAwesomeIcon className='mr-1.5' icon={faBolt} />{action.label}</button>
        ))}
        {record.isActive && can('eliminar') && <button type="button" onClick={() => deactivate(record)} className={`${linkButton} text-rose-600`}><FontAwesomeIcon className='mr-1.5' icon={faBan} />Inactivar</button>}
        {!record.isActive && can('editar') && <button type="button" onClick={() => rowAction.mutate(() => api.activate(record.id))} className={`${linkButton} text-cyan-700`}><FontAwesomeIcon className='mr-1.5' icon={faRotateLeft} />Activar</button>}
      </>
    )
  }

  const items = list.data?.items ?? []
  const error = list.error ?? rowAction.error ?? user.error
  const changeFilter = (setter) => (value) => { setter(value); setPage(1) }

  return (
    <div className="w-full flex flex-col gap-4 text-left">
      <div className="bg-white p-4 rounded-2xl border border-gray-100 shadow-2xs flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-black text-gray-900 tracking-tight">{definition.title}</h2>
          <p className="text-[11px] font-bold text-gray-400 uppercase tracking-wider">
            {definition.group}{isReadOnly ? ' · solo lectura' : ''}{isVersion ? ' · historial por vigencias' : ''}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {isVersion ? (
            <select value={ownerId} onChange={(e) => changeFilter(setOwnerId)(e.target.value)} className={filterClass}>
              <option value="">{ownerField.label}: todos</option>
              {owners.data?.map((item) => <option key={item.id} value={item.id}>{optionLabel(item)}</option>)}
            </select>
          ) : (
            <>
              <input value={search} onChange={(e) => changeFilter(setSearch)(e.target.value)} placeholder="Buscar…" className={filterClass} />
              <label className="flex items-center gap-1.5 text-xs font-bold text-gray-600">
                <input type="checkbox" checked={onlyActive} onChange={(e) => changeFilter(setOnlyActive)(e.target.checked)} />
                Solo activos
              </label>
            </>
          )}
          {can('crear') && (
            <button type="button" onClick={() => openForm(null)} className="bg-emerald-900 hover:bg-emerald-800 text-white px-4 py-2 rounded-xl text-xs font-bold cursor-pointer">
              <FontAwesomeIcon className='mr-1.5' icon={createIcon} />
              {createLabel}
            </button>
          )}
        </div>
      </div>

      {editing !== undefined && (
        <CatalogForm
          key={editing?.id ?? 'new'}
          definition={definition}
          record={editing}
          saving={save.isPending}
          error={save.error}
          onSubmit={(input) => save.mutate(input)}
          onCancel={() => setEditing(undefined)}
        />
      )}

      {error && <p role="alert" className="text-xs font-semibold text-rose-600 bg-rose-50 border border-rose-100 rounded-xl p-3">{error.message}</p>}

      <div className="bg-white rounded-2xl border border-gray-100 shadow-2xs overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="bg-emerald-900 text-emerald-100 text-[11px] uppercase tracking-wider">
              {columns.map((column) => <th key={column.name} className="p-3">{column.label}</th>)}
              {!isVersion && <th className="p-3">Activo</th>}
              {definition.approvable && <th className="p-3">Aprobación</th>}
              {!isReadOnly && <th className="p-3 text-right">Acciones</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100 font-semibold text-gray-700">
            {items.map((record) => (
              <tr key={record.id} className="hover:bg-emerald-50/40">
                {columns.map((column) => <td key={column.name} className="p-3">{format(column, record)}</td>)}
                {!isVersion && <td className="p-3">{record.isActive ? 'Sí' : 'No'}</td>}
                {definition.approvable && <td className="p-3">{record.pendingValidation ? 'Pendiente' : 'Aprobado'}</td>}
                {!isReadOnly && (
                  <td className="p-3"><div className="flex justify-end gap-3 whitespace-nowrap">{rowButtons(record)}</div></td>
                )}
              </tr>
            ))}
            {items.length === 0 && (
              <tr>
                <td colSpan={columns.length + 3} className="p-8 text-center text-gray-400 italic">
                  {list.isPending ? 'Cargando…' : list.error ? 'No se pudo cargar la información.' : 'Sin registros.'}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="flex items-center justify-between text-xs font-semibold text-gray-500">
        <span>{list.data?.totalCount ?? 0} registros · página {page} de {Math.max(1, list.data?.totalPages ?? 1)}</span>
        <div className="flex gap-3">
          <button type="button" disabled={page === 1} onClick={() => setPage(page - 1)} className={linkButton}><FontAwesomeIcon className='mr-1.5' icon={faChevronLeft} />Anterior</button>
          <button type="button" disabled={!list.data?.hasNextPage} onClick={() => setPage(page + 1)} className={linkButton}>Siguiente<FontAwesomeIcon className='ml-1.5' icon={faChevronRight} /></button>
        </div>
      </div>
    </div>
  )
}
