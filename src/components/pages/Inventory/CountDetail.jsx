import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { faArrowLeft, faBan, faCheck } from '@fortawesome/free-solid-svg-icons'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { countsApi, newIdempotencyKey } from '../../../api/inventory'
import useUser from '../../../hooks/useUser'
import { card, input, label, primary, secondary } from '../HumanResources/Employee/attendance/ui'
import { dateTime } from '../Settings/format'
import CountCapture from './CountCapture'
import { cost, COUNT_STATUS, day, quantity } from './shared/format'
import { Badge, Errors, Options, Table } from './shared/ui'
import useCatalog, { useProducts } from './shared/useCatalog'

const COLUMNS = [['Producto'], ['Lote'], ['Sistema', 'text-right'], ['Pendiente', 'text-right'], ['Contado', 'text-right'], ['Diferencia', 'text-right'], ['Costo', 'text-right']]

/** Resultado de un conteo terminado. Los datos de sistema llegan nulos mientras la captura es a ciegas. */
function Comparison({ count, products }) {
  return (
    <Table columns={COLUMNS} empty={count.lines.length === 0 ? 'Sin renglones.' : null}>
      {count.lines.map((line) => {
        const unit = products.consumptionUnit(line.productId)
        const show = (value) => (value === null ? '—' : quantity(value, unit))
        return (
          <tr key={line.id} className={line.needsReview ? 'bg-rose-50' : ''}>
            <td className="p-3 font-bold text-gray-900">
              {line.productName ?? `#${line.productId}`}
              {line.needsReview && <span className="block text-[10px] font-bold text-rose-600">INVESTIGAR</span>}
            </td>
            <td className="p-3">{line.lotNumber ?? 'Sin lote'}{line.expiryDate && <span className="block text-gray-400">Caduca {day(line.expiryDate)}</span>}</td>
            <td className="p-3 text-right whitespace-nowrap">{show(line.systemQuantity)}</td>
            <td className="p-3 text-right whitespace-nowrap">{show(line.pendingQuantity)}</td>
            <td className="p-3 text-right whitespace-nowrap font-bold text-gray-900">{show(line.countedQuantity)}</td>
            <td className={`p-3 text-right whitespace-nowrap ${line.difference < 0 ? 'text-rose-600' : line.difference > 0 ? 'text-emerald-700' : ''}`}>
              {line.difference > 0 && '+'}{show(line.difference)}
            </td>
            <td className="p-3 text-right whitespace-nowrap">{line.unitCost === null ? '—' : cost(line.unitCost)}</td>
          </tr>
        )
      })}
    </Table>
  )
}

function ApplyForm({ count, saving, error, onApply }) {
  const reasons = useCatalog('reasons')
  const [key] = useState(newIdempotencyKey)
  const [reasonId, setReasonId] = useState('')
  const differs = count.lines.some((line) => line.difference !== 0)

  const submit = (event) => {
    event.preventDefault()
    if (window.confirm('¿Aplicar el conteo? La existencia se ajusta a las diferencias y no se puede deshacer.')) {
      onApply({ reasonId: reasonId ? Number(reasonId) : null, version: count.version, idempotencyKey: key })
    }
  }

  return (
    <form onSubmit={submit} className={`${card} flex flex-wrap items-end justify-between gap-3`}>
      <label className={`${label} w-full sm:w-80`}>Motivo del ajuste {!differs && '(sin diferencias: opcional)'}
        <select className={input} required={differs} value={reasonId} onChange={(e) => setReasonId(e.target.value)}>
          <Options items={reasons.active.filter((reason) => reason.type === 'AJUSTE_INVENTARIO')} labelOf={reasons.name} empty="Elija…" />
        </select>
      </label>
      <button type="submit" disabled={saving} className={primary}><FontAwesomeIcon className="mr-1.5" icon={faCheck} />{saving ? 'Aplicando…' : 'Aplicar conteo'}</button>
      <div className="w-full flex flex-col gap-2"><Errors of={[reasons.error, error]} /></div>
    </form>
  )
}

export default function CountDetail({ id, onBack }) {
  const queryClient = useQueryClient()
  const products = useProducts()
  const permissions = useUser().data?.permissions ?? []
  const query = useQuery({ queryKey: ['inventory', 'count', id], queryFn: () => countsApi.get(id) })
  const action = useMutation({
    mutationFn: ({ run, input }) => run(id, input),
    onSuccess: (saved, { onDone }) => {
      queryClient.setQueryData(['inventory', 'count', id], saved)
      onDone?.()
    },
    // También tras un error: un 409 significa que el conteo cambió y hay que releerlo.
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['inventory'] }),
  })

  const count = query.data
  const back = <button type="button" onClick={onBack} className={secondary}><FontAwesomeIcon className="mr-1.5" icon={faArrowLeft} />Regresar a los conteos</button>
  if (!count) return <>{back}{query.error ? <Errors of={[query.error]} /> : <p className="text-xs italic text-gray-400">Cargando…</p>}</>

  const unfinished = count.status === 'ABIERTO' || count.status === 'CAPTURADO'
  const capturing = count.status === 'ABIERTO' && permissions.includes('inventario.crear')
  const applying = count.status === 'CAPTURADO' && permissions.includes('inventario.editar')
  const cancel = () => {
    if (window.confirm('¿Cancelar el conteo? La existencia no cambia y lo capturado se descarta.')) {
      action.mutate({ run: countsApi.cancel, input: { version: count.version } })
    }
  }

  return (
    <>
      <div className={`${card} flex flex-wrap items-start justify-between gap-3 text-xs font-semibold text-gray-600`}>
        <div>
          <h3 className="text-sm font-black text-gray-900 flex items-center gap-2">Conteo #{count.id}<Badge map={COUNT_STATUS} value={count.status} /></h3>
          <p>{count.warehouseName ?? `Almacén #${count.warehouseId}`} · corte {dateTime(count.cutoffAt)}</p>
          <p>Abrió {count.createdBy}{count.capturers.length > 0 && ` · Capturó ${count.capturers.join(', ')}`}{count.approvedBy && ` · Aplicó ${count.approvedBy}`}</p>
          {count.status === 'CAPTURADO' && <p className="text-amber-700">Debe aplicarlo una persona distinta de quienes capturaron.</p>}
        </div>
        <div className="flex flex-wrap gap-2">
          {back}
          {unfinished && permissions.includes('inventario.editar') && (
            <button type="button" disabled={action.isPending} onClick={cancel} className={`${secondary} text-rose-600`}><FontAwesomeIcon className="mr-1.5" icon={faBan} />Cancelar conteo</button>
          )}
        </div>
      </div>

      {/* Con el formulario abierto, él muestra el error de la acción. */}
      <Errors of={[query.error, products.error, capturing || applying ? null : action.error]} />

      {capturing && (
        <CountCapture count={count} products={products} saving={action.isPending} error={action.error}
          onSave={(input, onDone) => action.mutate({ run: countsApi.capture, input, onDone })} />
      )}
      {applying && <ApplyForm count={count} saving={action.isPending} error={action.error} onApply={(input) => action.mutate({ run: countsApi.apply, input })} />}
      {count.status === 'ABIERTO'
        ? !capturing && <p className="text-xs italic text-gray-400">La captura está en curso; la comparación se muestra al terminarla.</p>
        : <Comparison count={count} products={products} />}
    </>
  )
}
