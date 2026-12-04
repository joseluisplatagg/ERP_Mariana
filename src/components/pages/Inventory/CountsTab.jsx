import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { faEye, faPlus } from '@fortawesome/free-solid-svg-icons'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { countsApi } from '../../../api/inventory'
import useUser from '../../../hooks/useUser'
import { card, input, label, link, primary } from '../HumanResources/Employee/attendance/ui'
import { dateTime } from '../Settings/format'
import CountDetail from './CountDetail'
import { COUNT_STATUS } from './shared/format'
import { Badge, Errors, Options, PagedTable } from './shared/ui'
import useCatalog from './shared/useCatalog'
import usePagedList from './shared/usePagedList'

const EMPTY = { warehouseId: '', status: '' }
const COLUMNS = [['Conteo / corte'], ['Almacén'], ['Estatus'], ['Renglones', 'text-right'], ['Acciones', 'text-right']]

function OpenForm({ warehouses, onOpened }) {
  const queryClient = useQueryClient()
  const [warehouseId, setWarehouseId] = useState('')
  const open = useMutation({
    mutationFn: countsApi.open,
    onSuccess: (count) => onOpened(count.id),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['inventory'] }),
  })

  return (
    <form className={`${card} flex flex-wrap items-end gap-3`} onSubmit={(e) => { e.preventDefault(); open.mutate({ warehouseId: Number(warehouseId) }) }}>
      <label className={`${label} w-full sm:w-80`}>Almacén a contar
        <select className={input} required value={warehouseId} onChange={(e) => setWarehouseId(e.target.value)}>
          <Options items={warehouses.active} labelOf={warehouses.name} empty="Elija…" />
        </select>
      </label>
      <button type="submit" disabled={open.isPending} className={primary}><FontAwesomeIcon className="mr-1.5" icon={faPlus} />{open.isPending ? 'Abriendo…' : 'Abrir conteo'}</button>
      <div className="w-full flex flex-col gap-2"><Errors of={[open.error]} /></div>
    </form>
  )
}

export default function CountsTab() {
  const counts = usePagedList('counts', countsApi.search, EMPTY)
  const warehouses = useCatalog('warehouses')
  const canCreate = Boolean(useUser().data?.permissions.includes('inventario.crear'))
  const [openId, setOpenId] = useState(null)

  if (openId) return <CountDetail key={openId} id={openId} onBack={() => setOpenId(null)} />

  return (
    <>
      {canCreate && <OpenForm warehouses={warehouses} onOpened={setOpenId} />}
      <PagedTable
        paged={counts}
        columns={COLUMNS}
        noun="conteos"
        emptyText="No hay conteos con esos filtros."
        errors={[warehouses.error]}
        filters={
          <>
            <label className={label}>Almacén
              <select className={input} {...counts.filter('warehouseId')}><Options items={warehouses.items} labelOf={warehouses.name} empty="Todos" /></select>
            </label>
            <label className={label}>Estatus
              <select className={input} {...counts.filter('status')}>
                <option value="">Todos</option>
                {Object.entries(COUNT_STATUS).map(([value, [text]]) => <option key={value} value={value}>{text}</option>)}
              </select>
            </label>
          </>
        }
      >
        {(count) => (
          <tr key={count.id} className="hover:bg-emerald-50/40">
            <td className="p-3"><span className="block font-bold text-gray-900">#{count.id}</span><span className="block text-gray-400">{dateTime(count.cutoffAt)}</span></td>
            <td className="p-3">{count.warehouseName ?? `#${count.warehouseId}`}</td>
            <td className="p-3"><Badge map={COUNT_STATUS} value={count.status} /></td>
            <td className="p-3 text-right">{count.lines.length}</td>
            <td className="p-3 text-right">
              <button type="button" onClick={() => setOpenId(count.id)} className={`${link} text-emerald-700 whitespace-nowrap`}><FontAwesomeIcon className="mr-1.5" icon={faEye} />Ver</button>
            </td>
          </tr>
        )}
      </PagedTable>
    </>
  )
}
