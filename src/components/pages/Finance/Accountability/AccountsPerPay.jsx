import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { faClockRotateLeft, faFileInvoice } from '@fortawesome/free-solid-svg-icons'
import { Link } from '@tanstack/react-router'
import { purchasesApi } from '../../../../api/inventory'
import useUser from '../../../../hooks/useUser'
import { card, input, label, primary } from '../../HumanResources/Employee/attendance/ui'
import { day, money } from '../../Inventory/shared/format'
import { Options, PagedTable, PageHeader } from '../../Inventory/shared/ui'
import useCatalog from '../../Inventory/shared/useCatalog'
import usePagedList from '../../Inventory/shared/usePagedList'

const EMPTY = { status: 'RECIBIDA', supplierId: '', from: '', to: '' }
const COLUMNS = [['Folio / fecha'], ['Proveedor'], ['Folio fiscal', 'hidden md:table-cell'], ['Total', 'text-right']]

function ReceivedPurchases() {
  const suppliers = useCatalog('suppliers')
  const purchases = usePagedList('payable-purchases', purchasesApi.search, EMPTY)

  return (
    <PagedTable
      paged={purchases}
      columns={COLUMNS}
      noun="compras recibidas"
      emptyText="No hay compras recibidas con esos filtros."
      errors={[suppliers.error]}
      filters={
        <>
          <label className={label}>Proveedor
            <select className={input} {...purchases.filter('supplierId')}><Options items={suppliers.items} labelOf={suppliers.name} empty="Todos" /></select>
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
        <tr key={purchase.id}>
          <td className="p-3"><span className="block font-bold text-gray-900">{purchase.folio}</span><span className="block text-gray-400">{day(purchase.date)}</span></td>
          <td className="p-3">{purchase.supplierName ?? `#${purchase.supplierId}`}</td>
          <td className="p-3 hidden md:table-cell break-all">{purchase.fiscalUuid ?? 'Sin capturar'}</td>
          <td className="p-3 text-right whitespace-nowrap">{money(purchase.total)}</td>
        </tr>
      )}
    </PagedTable>
  )
}

/** La API aún no tiene cuentas por pagar: solo se muestran las compras recibidas, sin saldos ni pagos. */
export default function AccountsPerPay() {
  const permissions = useUser().data?.permissions ?? []

  return (
    <div className="w-full flex flex-col gap-4 text-left">
      <PageHeader icon={faFileInvoice} title="Cuentas por pagar" subtitle="Compras recibidas a proveedores">
        {permissions.includes('inventario.ver') && (
          <Link to="/purchasesHistory" className={`btn ${primary}`}><FontAwesomeIcon className="mr-1.5" icon={faClockRotateLeft} />Historial de compras</Link>
        )}
      </PageHeader>

      <p className="text-xs font-semibold text-amber-800 bg-amber-50 border border-amber-100 rounded-xl p-3">
        Esto no es un saldo por pagar. El sistema todavía no registra vencimientos, pagos ni gastos que no sean compras de inventario; lleve ese control por fuera.
      </p>

      {permissions.includes('inventario.ver')
        ? <ReceivedPurchases />
        : <p className={`${card} text-xs font-semibold text-gray-500`}>Para ver las compras recibidas su rol necesita el permiso de ver inventario.</p>}
    </div>
  )
}
