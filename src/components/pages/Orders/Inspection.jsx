import { useState } from 'react'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { faClipboardCheck, faFloppyDisk, faRightFromBracket, faRightToBracket } from '@fortawesome/free-solid-svg-icons'
import { card, input, label, primary, secondary } from '../HumanResources/Employee/attendance/ui'
import useCatalog from '../Inventory/shared/useCatalog'
import { Errors, PageHeader } from '../Inventory/shared/ui'
import ChecklistItem from './ChecklistItem'
import PendingNotice from './PendingNotice'
import SignaturePad from './SignaturePad'

const MOMENTS = [
  { key: 'ENTRADA', text: 'Recepción', icon: faRightToBracket, save: 'Guardar recepción', signer: 'Nombre de quien entrega la unidad' },
  { key: 'SALIDA', text: 'Entrega', icon: faRightFromBracket, save: 'Guardar entrega', signer: 'Nombre de quien recibe la unidad' },
]
const BLANK = { result: '', damageTypeId: '', note: '', hasPhoto: false }

function Checklist({ moment, items, damageTypes, loading }) {
  const [values, setValues] = useState({})
  const [signer, setSigner] = useState('')
  const valueOf = (id) => values[id] ?? BLANK
  const complete = (item) => {
    const value = valueOf(item.id)
    return value.result && (value.result !== 'DANIO' || value.damageTypeId) && (!item.requiresPhoto || value.hasPhoto)
  }
  const done = items.filter(complete).length

  return (
    <div className="flex flex-col gap-3">
      <p role="status" className="text-xs font-bold text-gray-500">{done} de {items.length} puntos completos</p>
      {items.length === 0 && <p className={`${card} text-xs italic text-gray-400`}>{loading ? 'Cargando checklist…' : 'No hay puntos de checklist disponibles.'}</p>}
      <ul className="flex flex-col gap-3">
        {items.map((item) => (
          <ChecklistItem
            key={item.id} item={item} damageTypes={damageTypes} value={valueOf(item.id)}
            onChange={(change) => setValues((current) => ({ ...current, [item.id]: { ...(current[item.id] ?? BLANK), ...change } }))}
          />
        ))}
      </ul>
      <div className={`${card} flex flex-col gap-3`}>
        <label className={label}>{moment.signer}
          <input className={input} maxLength={200} value={signer} onChange={(e) => setSigner(e.target.value)} />
        </label>
        <SignaturePad title={`Firma de ${moment.text.toLowerCase()}`} />
        <button type="button" disabled title="Pendiente: la API no tiene órdenes de servicio" className={`${primary} !py-3`}>
          <FontAwesomeIcon className="mr-1.5" icon={faFloppyDisk} />{moment.save}
        </button>
      </div>
    </div>
  )
}

export default function Inspection() {
  const [moment, setMoment] = useState('ENTRADA')
  const [unit, setUnit] = useState('')
  const checklist = useCatalog('checklist-items')
  const damageTypes = useCatalog('damage-types')
  const items = [...checklist.active].sort((a, b) => a.sortOrder - b.sortOrder)

  return (
    <div className="w-full max-w-2xl mx-auto flex flex-col gap-3 text-left">
      <PageHeader icon={faClipboardCheck} title="Recepción y entrega" subtitle="Checklist, daños, fotos y firma">
        <div role="tablist" aria-label="Momento" className="flex gap-2 w-full sm:w-auto">
          {MOMENTS.map((item) => (
            <button key={item.key} type="button" role="tab" aria-selected={moment === item.key} onClick={() => setMoment(item.key)} className={`${moment === item.key ? primary : secondary} flex-1`}>
              <FontAwesomeIcon className="mr-1.5" icon={item.icon} />{item.text}
            </button>
          ))}
        </div>
      </PageHeader>
      <PendingNotice>
        Sin órdenes en la API no hay a qué ligar la inspección. Lo capturado, incluidas fotos y firma, se borra al salir de la pantalla: conserve el formato en papel.
      </PendingNotice>
      <Errors of={[checklist.error, damageTypes.error]} />
      <div className={card}>
        <label className={label}>VIN o placas
          <input className={`${input} font-mono uppercase`} maxLength={17} value={unit} onChange={(e) => setUnit(e.target.value)} />
        </label>
      </div>
      {/* Ambos momentos se mantienen montados para no perder lo capturado al alternar. */}
      {MOMENTS.map((item) => (
        <div key={item.key} role="tabpanel" hidden={moment !== item.key}>
          <Checklist moment={item} items={items} damageTypes={damageTypes.active} loading={checklist.isPending} />
        </div>
      ))}
    </div>
  )
}
