import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { faBan, faCheck, faFileCirclePlus, faXmark } from '@fortawesome/free-solid-svg-icons'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { creditNotesApi } from '../../../api/billing'
import { card, input, label, link, primary, secondary } from '../HumanResources/Employee/attendance/ui'
import { money } from '../Inventory/shared/format'
import { Badge, Errors, Options, Table } from '../Inventory/shared/ui'
import { dateTime } from '../Settings/format'
import { CREDIT_NOTE_STATUS, folio, usePermission, useSeries } from './shared'

/** Cancelación con confirmación en el mismo renglón. La API no pide motivo. */
export function CancelNote({ note }) {
  const queryClient = useQueryClient()
  const [asking, setAsking] = useState(false)
  const cancel = useMutation({
    mutationFn: () => creditNotesApi.cancel(note.id),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['billing'] }),
  })

  if (!asking) {
    return <button type="button" onClick={() => setAsking(true)} className={`${link} text-rose-600 whitespace-nowrap`}><FontAwesomeIcon className="mr-1.5" icon={faBan} />Cancelar nota</button>
  }
  return (
    <span className="inline-flex flex-col items-end gap-1">
      <span className="flex gap-3">
        <button type="button" disabled={cancel.isPending} onClick={() => cancel.mutate()} className={`${link} text-rose-600`}><FontAwesomeIcon className="mr-1.5" icon={faCheck} />Confirmar</button>
        <button type="button" onClick={() => { cancel.reset(); setAsking(false) }} className={link}><FontAwesomeIcon className="mr-1.5" icon={faXmark} />No</button>
      </span>
      <Errors of={[cancel.error]} />
    </span>
  )
}

function NoteForm({ invoice, available, onDone }) {
  const queryClient = useQueryClient()
  const series = useSeries('NotaCredito')
  const [values, setValues] = useState({ seriesId: '', reason: '', subtotal: '', vat: '' })
  const save = useMutation({
    mutationFn: creditNotesApi.create,
    onSuccess: onDone,
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['billing'] }),
  })
  const field = (name) => ({ value: values[name], onChange: (e) => setValues({ ...values, [name]: e.target.value }) })
  const chosenSeries = values.seriesId || (series.items.length === 1 ? series.items[0].id : '')
  const total = Number(values.subtotal || 0) + Number(values.vat || 0)

  const submit = (event) => {
    event.preventDefault()
    save.mutate({
      seriesId: Number(chosenSeries),
      invoiceId: invoice.id,
      reason: values.reason.trim(),
      subtotal: Number(values.subtotal),
      vat: Number(values.vat || 0),
    })
  }

  return (
    <form onSubmit={submit} className={`${card} flex flex-col gap-3`}>
      <div>
        <h3 className="text-sm font-black text-gray-900">Nota de crédito sobre {folio(invoice)}</h3>
        <p className="text-xs font-semibold text-gray-500">Disponible por acreditar: {money(available)}. Se registra como emitida de inmediato, sin timbre.</p>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <label className={label}>Serie
          <select className={input} required {...field('seriesId')} value={chosenSeries}>
            <Options items={series.items} labelOf={(id) => series.items.find((item) => item.id === id).code} empty="Elija…" />
          </select>
        </label>
        <label className={label}>Subtotal
          <input type="number" className={input} required min="0.01" step="0.01" {...field('subtotal')} />
        </label>
        <label className={label}>IVA
          <input type="number" className={input} required min="0" step="0.01" {...field('vat')} />
        </label>
        <label className={`${label} sm:col-span-3`}>Motivo
          <input className={input} required maxLength={300} {...field('reason')} />
        </label>
      </div>
      {!series.isPending && !series.error && series.items.length === 0 && (
        <p className="text-xs font-semibold text-amber-700">No hay series activas de nota de crédito. Créela en la pestaña Series.</p>
      )}
      <p className="text-xs font-black text-gray-900">Total de la nota {money(total)}</p>
      <Errors of={[series.error, save.error]} />
      <div className="flex flex-wrap justify-end gap-2">
        <button type="button" onClick={onDone} className={secondary}><FontAwesomeIcon className="mr-1.5" icon={faXmark} />Cancelar</button>
        <button type="submit" disabled={save.isPending || !values.reason.trim()} className={primary}><FontAwesomeIcon className="mr-1.5" icon={faCheck} />{save.isPending ? 'Guardando…' : 'Registrar nota'}</button>
      </div>
    </form>
  )
}

const COLUMNS = [['Folio / fecha'], ['Motivo'], ['Estatus'], ['Total', 'text-right'], ['Acciones', 'text-right']]

/** Las notas de una factura y el alta de una nueva. */
export default function InvoiceCreditNotes({ invoice }) {
  const canCreate = usePermission('facturacion.crear')
  const canCancel = usePermission('facturacion.eliminar')
  const [adding, setAdding] = useState(false)
  // Hasta 100 notas por factura: el máximo de una página de la API.
  const query = useQuery({
    queryKey: ['billing', 'invoice-notes', invoice.id],
    queryFn: () => creditNotesApi.search({ invoiceId: invoice.id, pageSize: 100 }),
  })
  const notes = query.data?.items ?? []
  const credited = notes.filter((note) => note.status === 'Emitida').reduce((sum, note) => sum + note.total, 0)
  const available = Math.round((invoice.total - credited) * 100) / 100

  if (invoice.status === 'Borrador') return null

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="text-sm font-black text-gray-900">Notas de crédito · acreditado {money(credited)}</h3>
        {canCreate && invoice.status === 'Emitida' && !adding && query.data && available > 0 && (
          <button type="button" onClick={() => setAdding(true)} className={secondary}><FontAwesomeIcon className="mr-1.5" icon={faFileCirclePlus} />Nueva nota de crédito</button>
        )}
      </div>

      {adding && <NoteForm invoice={invoice} available={available} onDone={() => setAdding(false)} />}

      <Errors of={[query.error]} />

      <Table columns={COLUMNS} empty={notes.length === 0 && (query.isPending ? 'Cargando…' : 'Sin notas de crédito.')}>
        {notes.map((note) => (
          <tr key={note.id}>
            <td className="p-3"><span className="block font-bold text-gray-900">{folio(note)}</span><span className="block text-gray-400">{dateTime(note.issuedOn)}</span></td>
            <td className="p-3">{note.reason}</td>
            <td className="p-3"><Badge map={CREDIT_NOTE_STATUS} value={note.status} /></td>
            <td className="p-3 text-right whitespace-nowrap">{money(note.total)}</td>
            <td className="p-3 text-right">{canCancel && note.status === 'Emitida' ? <CancelNote note={note} /> : '—'}</td>
          </tr>
        ))}
      </Table>
    </>
  )
}
