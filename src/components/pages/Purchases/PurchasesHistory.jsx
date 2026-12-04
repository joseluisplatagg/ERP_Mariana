import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { faArrowLeft, faClockRotateLeft, faEye, faPlus } from '@fortawesome/free-solid-svg-icons'
import { Link } from '@tanstack/react-router'
import { useState } from 'react'
import { purchasesApi } from '../../../api/inventory'
import useUser from '../../../hooks/useUser'
import { input, label, link, primary, secondary } from '../HumanResources/Employee/attendance/ui'
import { day, money, PURCHASE_STATUS } from '../Inventory/shared/format'
import { Badge, Options, PagedTable, PageHeader } from '../Inventory/shared/ui'
import useCatalog from '../Inventory/shared/useCatalog'
import usePagedList from '../Inventory/shared/usePagedList'
import PurchaseDetail from './PurchaseDetail'

const EMPTY = { supplierId: '', warehouseId: '', status: '', search: '', from: '', to: '' }
const COLUMNS = [['Folio / fecha'], ['Proveedor'], ['Almacén', 'hidden md:table-cell'], ['Estatus'], ['Total', 'text-right'], ['Acciones', 'text-right']]

function List({ purchases, onOpen }) {
  const suppliers = useCatalog('suppliers')
  const warehouses = useCatalog('warehouses')

  return (
    <PagedTable
      paged={purchases}
      columns={COLUMNS}
      noun="compras"
      emptyText="No hay compras con esos filtros."
      errors={[suppliers.error, warehouses.error]}
      filters={
        <>
          <label className={label}>Proveedor
            <select className={input} {...purchases.filter('supplierId')}><Options items={suppliers.items} labelOf={suppliers.name} empty="Todos" /></select>
          </label>
          <label className={label}>Almacén
            <select className={input} {...purchases.filter('warehouseId')}><Options items={warehouses.items} labelOf={warehouses.name} empty="Todos" /></select>
          </label>
          <label className={label}>Estatus
            <select className={input} {...purchases.filter('status')}>
              <option value="">Todos</option>
              {Object.entries(PURCHASE_STATUS).map(([value, [text]]) => <option key={value} value={value}>{text}</option>)}
            </select>
          </label>
          <label className={label}>Folio
            <input className={input} maxLength={30} placeholder="COM-000001" {...purchases.filter('search')} />
          </label>
          <label className={label}>Desde
            <input type="date" className={input} max={purchases.filters.to || undefined} {...purchases.filter('from')} />
          </label>
          <label className={label}>Hasta
            <input type="date" className={input} min={purchases.filters.from || undefined} {...purchases.filter('to')} />
          </label>
        </>
      }
    >
      {(purchase) => (
        <tr key={purchase.id} className="hover:bg-emerald-50/40">
          <td className="p-3"><span className="block font-bold text-gray-900">{purchase.folio}</span><span className="block text-gray-400">{day(purchase.date)}</span></td>
          <td className="p-3">{purchase.supplierName ?? `#${purchase.supplierId}`}</td>
          <td className="p-3 hidden md:table-cell">{purchase.warehouseName ?? `#${purchase.warehouseId}`}</td>
          <td className="p-3"><Badge map={PURCHASE_STATUS} value={purchase.status} /></td>
          <td className="p-3 text-right whitespace-nowrap">{money(purchase.total)}</td>
          <td className="p-3 text-right">
            <button type="button" onClick={() => onOpen(purchase.id)} className={`${link} text-emerald-700 whitespace-nowrap`}><FontAwesomeIcon className="mr-1.5" icon={faEye} />Ver</button>
          </td>
        </tr>
      )}
    </PagedTable>
  )
}

export default function PurchasesHistory() {
  const canCreate = Boolean(useUser().data?.permissions.includes('inventario.crear'))
  // Los filtros viven aquí para conservarse al volver del detalle.
  const purchases = usePagedList('purchases', purchasesApi.search, EMPTY)
  const [openId, setOpenId] = useState(null)

  return (
    <div className="w-full flex flex-col gap-4 text-left">
      <PageHeader icon={faClockRotateLeft} title="Historial de compras" subtitle="Borradores, recibidas y canceladas">
        <div className="flex flex-wrap gap-2">
          {openId && <button type="button" onClick={() => setOpenId(null)} className={secondary}><FontAwesomeIcon className="mr-1.5" icon={faArrowLeft} />Regresar al historial</button>}
          {canCreate && <Link to="/purchases" className={`btn ${primary}`}><FontAwesomeIcon className="mr-1.5" icon={faPlus} />Nueva compra</Link>}
        </div>
      </PageHeader>

      {openId ? <PurchaseDetail key={openId} id={openId} /> : <List purchases={purchases} onOpen={setOpenId} />}
    </div>
  )
}
