import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { faEye, faEyeSlash, faPlus, faRotateLeft } from '@fortawesome/free-solid-svg-icons'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Fragment, useState } from 'react'
import { movementsApi } from '../../../api/inventory'
import useUser from '../../../hooks/useUser'
import { input, label, link, primary } from '../HumanResources/Employee/attendance/ui'
import { dateTime } from '../Settings/format'
import MovementForm from './MovementForm'
import MovementLines from './MovementLines'
import ReasonForm from './ReasonForm'
import { MOVEMENT_ORIGINS, MOVEMENT_STATUS, MOVEMENT_TYPES } from './shared/format'
import { Badge, Options, PagedTable } from './shared/ui'
import useCatalog, { useProducts } from './shared/useCatalog'
import usePagedList from './shared/usePagedList'

const EMPTY = { warehouseId: '', productId: '', type: '', originType: '', from: '', to: '' }
const COLUMNS = [['Folio / fecha'], ['Tipo'], ['Almacén'], ['Origen', 'hidden lg:table-cell'], ['Estatus'], ['Acciones', 'text-right']]

// La API rechaza revertir compras (se cancela la compra), traspasos y conteos; la respuesta no dice si es reversible.
const canBeReversed = (m) =>
  m.status === 'APLICADO' && !m.reversesId && m.type !== 'TRASPASO' && !['COMPRA', 'TRASPASO', 'CONTEO'].includes(m.originType)

export default function MovementsTab() {
  const movements = usePagedList('movements', movementsApi.search, EMPTY)
  const warehouses = useCatalog('warehouses')
  const products = useProducts()
  const reasons = useCatalog('reasons')
  const permissions = useUser().data?.permissions ?? []
  const queryClient = useQueryClient()
  const [openId, setOpenId] = useState(null)
  const [creating, setCreating] = useState(false)
  const [reversing, setReversing] = useState(null)
  const [saved, setSaved] = useState(null)
  const reverse = useMutation({
    mutationFn: (input) => movementsApi.reverse(reversing.id, input),
    onSuccess: (movement) => {
      setReversing(null)
      setSaved(movement)
      queryClient.invalidateQueries({ queryKey: ['inventory'] })
    },
  })

  const warehouseOf = (m) => [m.sourceWarehouseId, m.destinationWarehouseId].filter(Boolean).map(warehouses.name).join(' → ')

  return (
    <>
      {permissions.includes('inventario.crear') && !creating && (
        <div className="flex justify-end">
          <button type="button" onClick={() => { setCreating(true); setSaved(null) }} className={primary}><FontAwesomeIcon className="mr-1.5" icon={faPlus} />Nuevo movimiento</button>
        </div>
      )}
      {creating && <MovementForm onCancel={() => setCreating(false)} onSaved={(movement) => { setCreating(false); setSaved(movement); setOpenId(movement.id) }} />}
      {reversing && (
        <ReasonForm
          key={reversing.id}
          title={`Revertir el movimiento ${reversing.folio}`}
          hint="Se registra un contramovimiento; el original queda como revertido."
          action="Revertir"
          saving={reverse.isPending}
          error={reverse.error}
          onSubmit={(input) => reverse.mutate(input)}
          onCancel={() => setReversing(null)}
        />
      )}
      {saved && <p role="status" className="text-xs font-semibold text-emerald-800 bg-emerald-50 border border-emerald-100 rounded-xl p-3">Movimiento {saved.folio} aplicado.</p>}

      <PagedTable
        paged={movements}
        columns={COLUMNS}
        noun="movimientos"
        emptyText="No hay movimientos con esos filtros."
        errors={[warehouses.error, products.error, reasons.error]}
        filters={
          <>
            <label className={label}>Almacén
              <select className={input} {...movements.filter('warehouseId')}><Options items={warehouses.items} labelOf={warehouses.name} empty="Todos" /></select>
            </label>
            <label className={label}>Producto
              <select className={input} {...movements.filter('productId')}><Options items={products.items} labelOf={products.name} empty="Todos" /></select>
            </label>
            <label className={label}>Tipo
              <select className={input} {...movements.filter('type')}>
                <option value="">Todos</option>
                {Object.entries(MOVEMENT_TYPES).map(([value, [text]]) => <option key={value} value={value}>{text}</option>)}
              </select>
            </label>
            <label className={label}>Origen
              <select className={input} {...movements.filter('originType')}>
                <option value="">Todos</option>
                {Object.entries(MOVEMENT_ORIGINS).map(([value, text]) => <option key={value} value={value}>{text}</option>)}
              </select>
            </label>
            <label className={label}>Desde
              <input type="date" className={input} max={movements.filters.to || undefined} {...movements.filter('from')} />
            </label>
            <label className={label}>Hasta
              <input type="date" className={input} min={movements.filters.from || undefined} {...movements.filter('to')} />
            </label>
          </>
        }
      >
        {(m) => {
          const open = openId === m.id
          return (
            <Fragment key={m.id}>
              <tr className={open ? 'bg-emerald-50' : 'hover:bg-emerald-50/40'}>
                <td className="p-3"><span className="block font-bold text-gray-900">{m.folio}</span><span className="block text-gray-400">{dateTime(m.occurredAt)}</span></td>
                <td className="p-3"><Badge map={MOVEMENT_TYPES} value={m.type} /></td>
                <td className="p-3">{warehouseOf(m)}</td>
                <td className="p-3 hidden lg:table-cell">{MOVEMENT_ORIGINS[m.originType] ?? m.originType}{m.originId ? ` #${m.originId}` : ''}</td>
                <td className="p-3"><Badge map={MOVEMENT_STATUS} value={m.status} /></td>
                <td className="p-3">
                  <div className="flex justify-end gap-3 whitespace-nowrap">
                    <button type="button" aria-expanded={open} onClick={() => setOpenId(open ? null : m.id)} className={`${link} text-emerald-700`}><FontAwesomeIcon className="mr-1.5" icon={open ? faEyeSlash : faEye} />{open ? 'Ocultar' : 'Ver'}</button>
                    {permissions.includes('inventario.editar') && canBeReversed(m) && (
                      <button type="button" onClick={() => { reverse.reset(); setSaved(null); setReversing(m) }} className={`${link} text-rose-600`}><FontAwesomeIcon className="mr-1.5" icon={faRotateLeft} />Revertir</button>
                    )}
                  </div>
                </td>
              </tr>
              {open && (
                <tr className="bg-gray-50">
                  <td colSpan={COLUMNS.length} className="p-4">
                    <MovementLines lines={m.lines} products={products} />
                    <p className="mt-2 text-gray-500">
                      {m.reasonId && <>Motivo: {reasons.name(m.reasonId)} · </>}
                      {m.reversesId && <>Reversa del movimiento #{m.reversesId} · </>}
                      {m.notes && <>{m.notes} · </>}
                      Registró {m.createdBy}
                    </p>
                  </td>
                </tr>
              )}
            </Fragment>
          )
        }}
      </PagedTable>
    </>
  )
}
