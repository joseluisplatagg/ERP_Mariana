import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { faCheck, faXmark } from '@fortawesome/free-solid-svg-icons'
import { Link } from '@tanstack/react-router'
import { useState } from 'react'
import { card, input, label, primary, secondary } from '../HumanResources/Employee/attendance/ui'
import { Errors } from '../Inventory/shared/ui'
import { folio, missingTaxData } from './shared'

const UUID = '[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}'

/** Confirmación de emisión. Deja claro que la API no timbra. */
export default function IssueForm({ invoice, client, saving, error, onSubmit, onCancel }) {
  const [uuid, setUuid] = useState('')
  const missing = missingTaxData(client)

  return (
    <form className={`${card} flex flex-col gap-3`} onSubmit={(e) => { e.preventDefault(); onSubmit(uuid.trim()) }}>
      <div>
        <h3 className="text-sm font-black text-gray-900">Emitir la factura {folio(invoice)}</h3>
        <p className="text-xs font-semibold text-gray-500">
          Pasa a «Emitida» y ya no se puede editar. <strong className="text-amber-700">No se timbra ante el SAT</strong>: no hay XML, PDF ni validez fiscal.
        </p>
      </div>
      {missing.length > 0 && (
        <p className="text-xs font-semibold text-amber-700">
          Al cliente le falta {missing.join(', ')}. <Link to="/catalogs/$catalogKey" params={{ catalogKey: 'clients' }} className="btn underline">Completar en Clientes</Link>
        </p>
      )}
      <label className={label}>Folio fiscal (UUID), solo si ya se timbró fuera del sistema
        <input className={input} pattern={UUID} title="36 caracteres: 8-4-4-4-12" maxLength={36} value={uuid} onChange={(e) => setUuid(e.target.value)} />
      </label>
      <p className="text-[11px] font-semibold text-gray-400">Capturarlo ahora o nunca: la API no permite agregarlo después de emitir. El sistema no lo valida ante el SAT.</p>
      <Errors of={[error]} />
      <div className="flex flex-wrap justify-end gap-2">
        <button type="button" onClick={onCancel} className={secondary}><FontAwesomeIcon className="mr-1.5" icon={faXmark} />Regresar sin cambios</button>
        <button type="submit" disabled={saving} className={primary}>
          <FontAwesomeIcon className="mr-1.5" icon={faCheck} />{saving ? 'Emitiendo…' : uuid.trim() ? 'Emitir con folio fiscal' : 'Emitir sin timbrar'}
        </button>
      </div>
    </form>
  )
}
