import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { faBan, faFloppyDisk, faPlus, faRotateLeft, faXmark } from '@fortawesome/free-solid-svg-icons'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { seriesApi } from '../../../api/billing'
import { card, input, label, link, primary, secondary } from '../HumanResources/Employee/attendance/ui'
import { Badge, Errors, PagedTable } from '../Inventory/shared/ui'
import usePagedList from '../Inventory/shared/usePagedList'
import { SERIES_TYPES, usePermission } from './shared'

const EMPTY = { search: '', type: '', isActive: '' }
const COLUMNS = [['Serie'], ['Documento'], ['Último folio', 'text-right'], ['Estado'], ['Acciones', 'text-right']]
const STATE = { true: ['Activa', 'bg-emerald-50 text-emerald-700'], false: ['Inactiva', 'bg-gray-100 text-gray-500'] }

function SeriesForm({ onDone }) {
  const queryClient = useQueryClient()
  const [values, setValues] = useState({ code: '', type: 'Factura', currentFolio: '0' })
  const save = useMutation({
    mutationFn: seriesApi.create,
    onSuccess: onDone,
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['billing'] }),
  })
  const field = (name) => ({ value: values[name], onChange: (e) => setValues({ ...values, [name]: e.target.value }) })

  return (
    <form className={`${card} flex flex-col gap-3`} onSubmit={(e) => { e.preventDefault(); save.mutate({ code: values.code.trim(), type: values.type, currentFolio: Number(values.currentFolio || 0) }) }}>
      <div>
        <h3 className="text-sm font-black text-gray-900">Nueva serie</h3>
        <p className="text-xs font-semibold text-gray-500">La serie, el documento y el folio no se pueden editar después.</p>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <label className={label}>Serie
          <input autoFocus className={`${input} uppercase`} required maxLength={10} {...field('code')} />
        </label>
        <label className={label}>Documento
          <select className={input} {...field('type')}>
            {Object.entries(SERIES_TYPES).map(([value, text]) => <option key={value} value={value}>{text}</option>)}
          </select>
        </label>
        <label className={label}>Último folio ya usado
          <input type="number" className={input} required min="0" step="1" {...field('currentFolio')} />
        </label>
      </div>
      <Errors of={[save.error]} />
      <div className="flex flex-wrap justify-end gap-2">
        <button type="button" onClick={onDone} className={secondary}><FontAwesomeIcon className="mr-1.5" icon={faXmark} />Cancelar</button>
        <button type="submit" disabled={save.isPending || !values.code.trim()} className={primary}><FontAwesomeIcon className="mr-1.5" icon={faFloppyDisk} />{save.isPending ? 'Guardando…' : 'Guardar serie'}</button>
      </div>
    </form>
  )
}

export default function SeriesTab() {
  const queryClient = useQueryClient()
  const canCreate = usePermission('facturacion.crear')
  const canEdit = usePermission('facturacion.editar')
  const series = usePagedList('series', seriesApi.search, EMPTY, 'billing')
  const [adding, setAdding] = useState(false)
  const toggle = useMutation({
    mutationFn: (item) => seriesApi.setActive(item.id, !item.isActive),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['billing'] }),
  })

  return (
    <>
      {canCreate && !adding && (
        <div className="flex justify-end">
          <button type="button" onClick={() => setAdding(true)} className={primary}><FontAwesomeIcon className="mr-1.5" icon={faPlus} />Nueva serie</button>
        </div>
      )}
      {adding && <SeriesForm onDone={() => setAdding(false)} />}

      <PagedTable
        paged={series}
        columns={COLUMNS}
        noun="series"
        emptyText="No hay series con esos filtros."
        errors={[toggle.error]}
        filters={
          <>
            <label className={label}>Serie
              <input className={input} maxLength={100} {...series.filter('search')} />
            </label>
            <label className={label}>Documento
              <select className={input} {...series.filter('type')}>
                <option value="">Todos</option>
                {Object.entries(SERIES_TYPES).map(([value, text]) => <option key={value} value={value}>{text}</option>)}
              </select>
            </label>
            <label className={label}>Estado
              <select className={input} {...series.filter('isActive')}>
                <option value="">Todas</option>
                <option value="true">Activas</option>
                <option value="false">Inactivas</option>
              </select>
            </label>
          </>
        }
      >
        {(item) => (
          <tr key={item.id}>
            <td className="p-3 font-bold text-gray-900">{item.code}</td>
            <td className="p-3">{SERIES_TYPES[item.type] ?? item.type}</td>
            <td className="p-3 text-right">{item.currentFolio}</td>
            <td className="p-3"><Badge map={STATE} value={item.isActive} /></td>
            <td className="p-3 text-right">
              {canEdit ? (
                <button type="button" disabled={toggle.isPending} onClick={() => toggle.mutate(item)} className={`${link} ${item.isActive ? 'text-rose-600' : 'text-emerald-700'} whitespace-nowrap`}>
                  <FontAwesomeIcon className="mr-1.5" icon={item.isActive ? faBan : faRotateLeft} />{item.isActive ? 'Inactivar' : 'Reactivar'}
                </button>
              ) : '—'}
            </td>
          </tr>
        )}
      </PagedTable>
    </>
  )
}
