import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { faCartShopping, faClockRotateLeft, faPlus } from '@fortawesome/free-solid-svg-icons'
import { Link } from '@tanstack/react-router'
import { useState } from 'react'
import { primary, secondary } from '../HumanResources/Employee/attendance/ui'
import { PageHeader } from '../Inventory/shared/ui'
import PurchaseDetail from './PurchaseDetail'
import PurchaseForm from './PurchaseForm'

/** Registrar compra: se guarda un borrador y, al recibirlo, entra la existencia. */
export default function Purchases() {
  const [savedId, setSavedId] = useState(null)

  return (
    <div className="w-full flex flex-col gap-4 text-left">
      <PageHeader icon={faCartShopping} title="Registrar compra" subtitle="Guarde el borrador y recíbalo cuando llegue la mercancía">
        <div className="flex flex-wrap gap-2">
          {savedId && <button type="button" onClick={() => setSavedId(null)} className={primary}><FontAwesomeIcon className="mr-1.5" icon={faPlus} />Nueva compra</button>}
          <Link to="/purchasesHistory" className={`btn ${secondary}`}><FontAwesomeIcon className="mr-1.5" icon={faClockRotateLeft} />Historial</Link>
        </div>
      </PageHeader>

      {savedId ? <PurchaseDetail id={savedId} /> : <PurchaseForm onSaved={(purchase) => setSavedId(purchase.id)} />}
    </div>
  )
}
