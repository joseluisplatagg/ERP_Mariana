import { useRef, useState } from 'react'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { faEraser } from '@fortawesome/free-solid-svg-icons'
import { secondary } from '../HumanResources/Employee/attendance/ui'

/** Firma con dedo, lápiz o ratón. */
export default function SignaturePad({ title }) {
  const canvas = useRef(null)
  const drawing = useRef(false)
  const [signed, setSigned] = useState(false)

  // El lienzo se escala con CSS: la posición en pantalla se convierte a sus píxeles.
  const point = (event) => {
    const box = canvas.current.getBoundingClientRect()
    return [
      (event.clientX - box.left) * (canvas.current.width / box.width),
      (event.clientY - box.top) * (canvas.current.height / box.height),
    ]
  }

  const start = (event) => {
    event.currentTarget.setPointerCapture(event.pointerId)
    drawing.current = true
    const context = canvas.current.getContext('2d')
    context.lineWidth = 3
    context.lineCap = 'round'
    context.beginPath()
    context.moveTo(...point(event))
  }

  const move = (event) => {
    if (!drawing.current) return
    const context = canvas.current.getContext('2d')
    context.lineTo(...point(event))
    context.stroke()
    setSigned(true)
  }

  const stop = () => { drawing.current = false }

  const clear = () => {
    canvas.current.getContext('2d').clearRect(0, 0, canvas.current.width, canvas.current.height)
    setSigned(false)
  }

  return (
    <div className="flex flex-col gap-2">
      <canvas
        ref={canvas} width={600} height={220} aria-label={title}
        onPointerDown={start} onPointerMove={move} onPointerUp={stop} onPointerCancel={stop}
        className="w-full touch-none bg-gray-50 border-2 border-dashed border-gray-300 rounded-xl cursor-crosshair"
      />
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-bold text-gray-500">{signed ? 'Firmado' : 'Firme dentro del recuadro'}</span>
        <button type="button" disabled={!signed} onClick={clear} className={secondary}>
          <FontAwesomeIcon className="mr-1.5" icon={faEraser} />Borrar firma
        </button>
      </div>
    </div>
  )
}
