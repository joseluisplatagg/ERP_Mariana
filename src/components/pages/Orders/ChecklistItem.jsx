import { useEffect, useState } from 'react'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { faCamera, faCheck, faTrash, faTriangleExclamation } from '@fortawesome/free-solid-svg-icons'
import { card, input, label, link, primary, secondary } from '../HumanResources/Employee/attendance/ui'

/** Punto del checklist: resultado, daño, observación y foto tomada con la cámara. */
export default function ChecklistItem({ item, damageTypes, value, onChange }) {
  const [preview, setPreview] = useState(null)
  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview) }, [preview])

  const takePhoto = (event) => {
    const file = event.target.files[0]
    if (!file) return
    setPreview(URL.createObjectURL(file))
    onChange({ hasPhoto: true })
    event.target.value = ''
  }

  const option = (result, text, icon) => (
    <button
      type="button" aria-pressed={value.result === result}
      onClick={() => onChange({ result, damageTypeId: result === 'DANIO' ? value.damageTypeId : '' })}
      className={`${value.result === result ? primary : secondary} flex-1 !py-3`}
    >
      <FontAwesomeIcon className="mr-1.5" icon={icon} />{text}
    </button>
  )

  return (
    <li className={`${card} flex flex-col gap-3`}>
      <p className="text-sm font-bold text-gray-900">
        {item.name}
        {item.requiresPhoto && <span className="ml-2 text-[10px] font-bold uppercase text-amber-700">Requiere foto</span>}
      </p>
      <div className="flex gap-2">
        {option('OK', 'Sin novedad', faCheck)}
        {option('DANIO', 'Con daño', faTriangleExclamation)}
      </div>
      {value.result === 'DANIO' && (
        <label className={label}>Tipo de daño
          <select className={input} value={value.damageTypeId} onChange={(e) => onChange({ damageTypeId: e.target.value })}>
            <option value="">— Seleccionar —</option>
            {damageTypes.map((type) => <option key={type.id} value={type.id}>{type.name}</option>)}
          </select>
        </label>
      )}
      <label className={label}>Observación o lectura
        <input className={input} maxLength={500} value={value.note} onChange={(e) => onChange({ note: e.target.value })} />
      </label>
      <div className="flex flex-wrap items-center gap-3">
        <label className={`btn ${secondary}`}>
          <FontAwesomeIcon className="mr-1.5" icon={faCamera} />{preview ? 'Cambiar foto' : 'Tomar foto'}
          <input type="file" accept="image/*" capture="environment" onChange={takePhoto} className="sr-only" />
        </label>
        {preview && (
          <>
            <img src={preview} alt={`Foto de ${item.name}`} className="h-16 w-16 object-cover rounded-lg border border-gray-200" />
            <button type="button" onClick={() => { setPreview(null); onChange({ hasPhoto: false }) }} className={`${link} text-rose-600`}>
              <FontAwesomeIcon className="mr-1.5" icon={faTrash} />Quitar foto
            </button>
          </>
        )}
      </div>
    </li>
  )
}
