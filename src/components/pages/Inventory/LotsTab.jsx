import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { faFloppyDisk, faLock, faLockOpen, faPenToSquare, faXmark } from '@fortawesome/free-solid-svg-icons'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { lotsApi } from '../../../api/inventory'
import useUser from '../../../hooks/useUser'
import { card, input, label, link, primary, secondary } from '../HumanResources/Employee/attendance/ui'
import { day } from './shared/format'
import { Options, PagedTable } from './shared/ui'
import { useProducts } from './shared/useCatalog'
import usePagedList from './shared/usePagedList'

const EMPTY = { productId: '', search: '', isBlocked: '', expiresOnOrBefore: '' }

export default function LotsTab() {
  const lots = usePagedList('lots', lotsApi.search, EMPTY)
  const products = useProducts()
  const canEdit = Boolean(useUser().data?.permissions.includes('inventario.editar'))
  const queryClient = useQueryClient()
  const [editing, setEditing] = useState(null)
  const update = useMutation({
    mutationFn: ({ lot, ...changes }) =>
      lotsApi.update(lot.id, { isBlocked: lot.isBlocked, version: lot.version, ...changes }),
    onSuccess: () => setEditing(null),
    // También tras un error: un 409 significa que el lote cambió y hay que releerlo.
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['inventory'] }),
  })

  const toggle = (lot) => {
    const question = lot.isBlocked ? `¿Liberar el lote ${lot.number}?` : `¿Bloquear el lote ${lot.number}? No se usará en salidas ni consumos.`
    if (window.confirm(question)) update.mutate({ lot, isBlocked: !lot.isBlocked })
  }
  const saveExpiry = (event) => {
    event.preventDefault()
    update.mutate({ lot: editing, expiryDate: new FormData(event.target).get('expiryDate') })
  }

  const columns = [['Lote'], ['Producto'], ['Caducidad'], ['Estado'], ...(canEdit ? [['Acciones', 'text-right']] : [])]

  return (
    <>
      {editing && (
        <form key={editing.id} onSubmit={saveExpiry} className={`${card} flex flex-wrap items-end gap-3`}>
          <label className={label}>Caducidad del lote {editing.number}
            <input type="date" name="expiryDate" required defaultValue={editing.expiryDate ?? ''} className={input} />
          </label>
          <button type="submit" disabled={update.isPending} className={primary}><FontAwesomeIcon className="mr-1.5" icon={faFloppyDisk} />{update.isPending ? 'Guardando…' : 'Guardar'}</button>
          <button type="button" onClick={() => setEditing(null)} className={secondary}><FontAwesomeIcon className="mr-1.5" icon={faXmark} />Cancelar</button>
        </form>
      )}

      <PagedTable
        paged={lots}
        columns={columns}
        noun="lotes"
        emptyText="No hay lotes con esos filtros."
        errors={[products.error, update.error]}
        filters={
          <>
            <label className={label}>Producto
              <select className={input} {...lots.filter('productId')}><Options items={products.items} labelOf={products.name} empty="Todos" /></select>
            </label>
            <label className={label}>Número de lote
              <input className={input} maxLength={50} placeholder="Todo o parte" {...lots.filter('search')} />
            </label>
            <label className={label}>Bloqueo
              <select className={input} {...lots.filter('isBlocked')}>
                <option value="">Todos</option>
                <option value="true">Bloqueados</option>
                <option value="false">Sin bloqueo</option>
              </select>
            </label>
            <label className={label}>Caducan a más tardar
              <input type="date" className={input} {...lots.filter('expiresOnOrBefore')} />
            </label>
          </>
        }
      >
        {(lot) => (
          <tr key={lot.id} className="hover:bg-emerald-50/40">
            <td className="p-3 font-bold text-gray-900">{lot.number}</td>
            <td className="p-3">{lot.productName ?? `#${lot.productId}`}<span className="block text-gray-400">{lot.productCode}</span></td>
            <td className="p-3 whitespace-nowrap">{day(lot.expiryDate)}</td>
            <td className="p-3">
              {lot.isExpired && <span className="mr-1 text-[10px] font-bold text-rose-600">CADUCADO</span>}
              {lot.isBlocked && <span className="text-[10px] font-bold text-amber-700">BLOQUEADO</span>}
              {!lot.isExpired && !lot.isBlocked && <span className="text-[10px] font-bold text-emerald-700">DISPONIBLE</span>}
            </td>
            {canEdit && (
              <td className="p-3">
                <div className="flex justify-end gap-3 whitespace-nowrap">
                  <button type="button" onClick={() => { update.reset(); setEditing(lot) }} className={`${link} text-emerald-700`}><FontAwesomeIcon className="mr-1.5" icon={faPenToSquare} />Caducidad</button>
                  <button type="button" disabled={update.isPending} onClick={() => toggle(lot)} className={`${link} ${lot.isBlocked ? 'text-cyan-700' : 'text-rose-600'}`}>
                    <FontAwesomeIcon className="mr-1.5" icon={lot.isBlocked ? faLockOpen : faLock} />{lot.isBlocked ? 'Liberar' : 'Bloquear'}
                  </button>
                </div>
              </td>
            )}
          </tr>
        )}
      </PagedTable>
    </>
  )
}
