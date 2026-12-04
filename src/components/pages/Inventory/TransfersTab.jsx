import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { faCheck, faEye, faEyeSlash, faPlus } from '@fortawesome/free-solid-svg-icons'
import { Fragment, useState } from 'react'
import { transfersApi } from '../../../api/inventory'
import useUser from '../../../hooks/useUser'
import { input, label, link, primary } from '../HumanResources/Employee/attendance/ui'
import { dateTime } from '../Settings/format'
import { day, quantity, TRANSFER_STATUS } from './shared/format'
import { Badge, Options, PagedTable } from './shared/ui'
import useCatalog, { useProducts } from './shared/useCatalog'
import usePagedList from './shared/usePagedList'
import TransferForm from './TransferForm'
import TransferReceiveForm from './TransferReceiveForm'

const EMPTY = { sourceWarehouseId: '', destinationWarehouseId: '', productId: '', status: '' }
const COLUMNS = [['Folio / envío'], ['Origen → destino'], ['Estatus'], ['Acciones', 'text-right']]

function TransferLines({ transfer, products }) {
  return (
    <div className="flex flex-col gap-2">
      <ul className="flex flex-col gap-1">
        {transfer.lines.map((line) => {
          const unit = products.consumptionUnit(line.productId)
          return (
            <li key={line.id} className="flex flex-wrap gap-x-3">
              <span className="font-bold text-gray-900">{line.productName ?? `#${line.productId}`}</span>
              {line.lotNumber && <span className="text-gray-500">Lote {line.lotNumber}{line.expiryDate ? `, caduca ${day(line.expiryDate)}` : ''}</span>}
              <span>Enviado {quantity(line.quantity, unit)}</span>
              {line.receivedQuantity !== null && <span className="text-emerald-700">Llegó {quantity(line.receivedQuantity, unit)}</span>}
              {line.returnedQuantity > 0 && <span className="text-amber-700">Regresó {quantity(line.returnedQuantity, unit)}</span>}
              {line.wastedQuantity > 0 && <span className="text-rose-600">Merma {quantity(line.wastedQuantity, unit)}</span>}
            </li>
          )
        })}
      </ul>
      <p className="text-gray-500">
        {transfer.notes && <>{transfer.notes} · </>}
        Envió {transfer.sentBy}
        {transfer.receivedAt && <> · Recibió {transfer.receivedBy} el {dateTime(transfer.receivedAt)}</>}
      </p>
    </div>
  )
}

export default function TransfersTab() {
  const transfers = usePagedList('transfers', transfersApi.search, EMPTY)
  const warehouses = useCatalog('warehouses')
  const products = useProducts()
  const permissions = useUser().data?.permissions ?? []
  const [openId, setOpenId] = useState(null)
  const [creating, setCreating] = useState(false)
  const [receiving, setReceiving] = useState(null)
  const [notice, setNotice] = useState('')

  const warehouseOptions = <Options items={warehouses.items} labelOf={warehouses.name} empty="Todos" />
  const done = (transfer, message) => { setCreating(false); setReceiving(null); setOpenId(transfer.id); setNotice(message) }

  return (
    <>
      {permissions.includes('inventario.crear') && !creating && (
        <div className="flex justify-end">
          <button type="button" onClick={() => { setCreating(true); setReceiving(null); setNotice('') }} className={primary}><FontAwesomeIcon className="mr-1.5" icon={faPlus} />Nuevo traspaso</button>
        </div>
      )}
      {creating && <TransferForm onCancel={() => setCreating(false)} onSaved={(t) => done(t, `Traspaso ${t.folio} enviado: queda en tránsito hasta que se reciba.`)} />}
      {receiving && <TransferReceiveForm key={receiving.id} transfer={receiving} onCancel={() => setReceiving(null)} onSaved={(t) => done(t, `Traspaso ${t.folio} recibido.`)} />}
      {notice && <p role="status" className="text-xs font-semibold text-emerald-800 bg-emerald-50 border border-emerald-100 rounded-xl p-3">{notice}</p>}

      <PagedTable
        paged={transfers}
        columns={COLUMNS}
        noun="traspasos"
        emptyText="No hay traspasos con esos filtros."
        errors={[warehouses.error, products.error]}
        filters={
          <>
            <label className={label}>Origen
              <select className={input} {...transfers.filter('sourceWarehouseId')}>{warehouseOptions}</select>
            </label>
            <label className={label}>Destino
              <select className={input} {...transfers.filter('destinationWarehouseId')}>{warehouseOptions}</select>
            </label>
            <label className={label}>Producto
              <select className={input} {...transfers.filter('productId')}><Options items={products.items} labelOf={products.name} empty="Todos" /></select>
            </label>
            <label className={label}>Estatus
              <select className={input} {...transfers.filter('status')}>
                <option value="">Todos</option>
                {Object.entries(TRANSFER_STATUS).map(([value, [text]]) => <option key={value} value={value}>{text}</option>)}
              </select>
            </label>
          </>
        }
      >
        {(t) => {
          const open = openId === t.id
          return (
            <Fragment key={t.id}>
              <tr className={open ? 'bg-emerald-50' : 'hover:bg-emerald-50/40'}>
                <td className="p-3"><span className="block font-bold text-gray-900">{t.folio}</span><span className="block text-gray-400">{dateTime(t.sentAt)}</span></td>
                <td className="p-3">{t.sourceWarehouseName ?? `#${t.sourceWarehouseId}`} → {t.destinationWarehouseName ?? `#${t.destinationWarehouseId}`}</td>
                <td className="p-3"><Badge map={TRANSFER_STATUS} value={t.status} /></td>
                <td className="p-3">
                  <div className="flex justify-end gap-3 whitespace-nowrap">
                    <button type="button" aria-expanded={open} onClick={() => setOpenId(open ? null : t.id)} className={`${link} text-emerald-700`}><FontAwesomeIcon className="mr-1.5" icon={open ? faEyeSlash : faEye} />{open ? 'Ocultar' : 'Ver'}</button>
                    {permissions.includes('inventario.editar') && t.status === 'EN_TRANSITO' && (
                      <button type="button" onClick={() => { setReceiving(t); setCreating(false); setNotice('') }} className={`${link} text-cyan-700`}><FontAwesomeIcon className="mr-1.5" icon={faCheck} />Recibir</button>
                    )}
                  </div>
                </td>
              </tr>
              {open && (
                <tr className="bg-gray-50">
                  <td colSpan={COLUMNS.length} className="p-4"><TransferLines transfer={t} products={products} /></td>
                </tr>
              )}
            </Fragment>
          )
        }}
      </PagedTable>
    </>
  )
}
