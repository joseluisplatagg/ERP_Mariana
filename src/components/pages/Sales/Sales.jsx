import { useMemo, useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { faCashRegister } from '@fortawesome/free-solid-svg-icons'
import PublicSale from './PublicSale'
import SaleConfirmation from './SaleConfirmation'
import SaleTicket from './SaleTicket'
import { apiClient } from '../../../api/apiClient'
import { useSaleCatalog } from './useSaleCatalog'
import { saleTotals } from './totals'

const STEPS = ['Venta al público', 'Confirmación', 'Ticket']

const Sales = () => {
  const [step, setStep] = useState(0)
  const [lines, setLines] = useState([])
  const [requestsInvoice, setRequestsInvoice] = useState(null)
  const [rfc, setRfc] = useState('')
  const [businessName, setBusinessName] = useState('')
  const [ticket, setTicket] = useState(null)

  const [vehicleTypeId, setVehicleTypeId] = useState('')
  const { vehicleTypes, modalityCode, catalog, isLoading, error } = useSaleCatalog(Number(vehicleTypeId) || null)
  const { subtotal, iva, total, ivaRate } = useMemo(() => saleTotals(lines), [lines])

  // La API valida adicionales sin servicio base, incompatibilidades y equipo disponible.
  const selection = useMutation({
    mutationFn: () =>
      apiClient.post('/services/check-selection', { serviceIds: lines.map((line) => line.id), modalityCode }),
    onSuccess: (result) => {
      if (result.isValid) setStep(1)
    },
  })
  const selectionProblems = selection.error
    ? [selection.error.message]
    : (selection.data?.problems.map((problem) => problem.detail) ?? [])

  // El precio depende del tamaño: al cambiarlo se vacía el ticket.
  const changeVehicleType = (value) => {
    setVehicleTypeId(value)
    setLines([])
    selection.reset()
  }

  const addProduct = (product) => {
    selection.reset()
    setLines((current) => {
      const existing = current.find((line) => line.id === product.id)
      if (!existing) {
        return [...current, { ...product, quantity: 1 }]
      }
      return current.map((line) =>
        line.id === product.id ? { ...line, quantity: line.quantity + 1 } : line
      )
    })
  }

  const updateQuantity = (id, quantity) => {
    selection.reset()
    const nextQuantity = Number.isFinite(quantity) ? Math.floor(quantity) : 0
    if (nextQuantity < 1) {
      setLines((current) => current.filter((line) => line.id !== id))
      return
    }
    setLines((current) =>
      current.map((line) => (line.id === id ? { ...line, quantity: nextQuantity } : line))
    )
  }

  const removeLine = (id) => {
    selection.reset()
    setLines((current) => current.filter((line) => line.id !== id))
  }

  const confirmSale = () => {
    const folio = `CW-${Date.now().toString().slice(-6)}`
    setTicket({
      folio,
      issuedAt: new Date().toISOString(),
      lines,
      subtotal,
      iva,
      total,
      ivaRate,
      vehicleType: vehicleTypes.find((type) => type.id === Number(vehicleTypeId))?.name,
      requestsInvoice,
      rfc,
      businessName,
    })
    setStep(2)
  }

  const startNewSale = () => {
    changeVehicleType('')
    setRequestsInvoice(null)
    setRfc('')
    setBusinessName('')
    setTicket(null)
    setStep(0)
  }

  return (
    <div className="w-full flex flex-col gap-6 text-left">
      <div className="w-full bg-white p-4 rounded-2xl border border-gray-100 shadow-2xs flex flex-col gap-4">
        <div className="flex flex-col gap-0.5">
          <h2 className="text-base font-black text-gray-900 tracking-tight">
            <FontAwesomeIcon className="pr-2 text-xl text-cyan-800" icon={faCashRegister} />
            Crear venta
          </h2>
          <p className="text-[11px] font-bold text-gray-400 uppercase tracking-wider">
            Punto de venta · Sucursal Car Wash
          </p>
        </div>
        <ol className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          {STEPS.map((label, index) => (
            <li
              key={label}
              className={`rounded-xl px-3 py-2 text-xs font-bold border ${
                index === step
                  ? 'bg-emerald-900 text-white border-emerald-900'
                  : index < step
                    ? 'bg-emerald-50 text-emerald-800 border-emerald-100'
                    : 'bg-white text-gray-400 border-gray-100'
              }`}
            >
              {index + 1}. {label}
            </li>
          ))}
        </ol>
      </div>

      {error && (
        <p role="alert" className="text-xs font-semibold text-rose-600 bg-rose-50 border border-rose-100 rounded-xl p-3">
          No se pudo cargar el catálogo: {error.message}
        </p>
      )}

      {step === 0 && (
        <div className="bg-white p-4 rounded-2xl border border-gray-100 shadow-2xs flex flex-col gap-2">
          <label className="flex flex-col sm:flex-row sm:items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-gray-400">
            Tamaño del vehículo
            <select
              value={vehicleTypeId}
              onChange={(event) => changeVehicleType(event.target.value)}
              className="p-2 bg-gray-50 border border-gray-200 rounded-xl text-xs font-semibold normal-case tracking-normal text-gray-800"
            >
              <option value="">— Seleccionar —</option>
              {vehicleTypes.map((type) => <option key={type.id} value={type.id}>{type.name}</option>)}
            </select>
          </label>
          {!isLoading && !error && vehicleTypes.length === 0 && (
            <p className="text-xs font-semibold text-amber-700">No hay tamaños de vehículo publicados en Catálogos.</p>
          )}
          {selectionProblems.length > 0 && (
            <ul role="alert" className="text-xs font-semibold text-rose-600 list-disc pl-5">
              {selectionProblems.map((problem) => <li key={problem}>{problem}</li>)}
            </ul>
          )}
        </div>
      )}

      {step === 0 && (
        <PublicSale
          catalog={catalog}
          isLoading={isLoading}
          isChecking={selection.isPending}
          lines={lines}
          ivaRate={ivaRate}
          subtotal={subtotal}
          iva={iva}
          total={total}
          onAddProduct={addProduct}
          onUpdateQuantity={updateQuantity}
          onRemoveLine={removeLine}
          onContinue={() => selection.mutate()}
        />
      )}

      {step === 1 && (
        <SaleConfirmation
          lines={lines}
          subtotal={subtotal}
          iva={iva}
          total={total}
          ivaRate={ivaRate}
          requestsInvoice={requestsInvoice}
          rfc={rfc}
          businessName={businessName}
          onRequestsInvoiceChange={setRequestsInvoice}
          onRfcChange={setRfc}
          onBusinessNameChange={setBusinessName}
          onBack={() => setStep(0)}
          onConfirm={confirmSale}
        />
      )}

      {step === 2 && ticket && (
        <SaleTicket
          folio={ticket.folio}
          issuedAt={ticket.issuedAt}
          lines={ticket.lines}
          subtotal={ticket.subtotal}
          iva={ticket.iva}
          total={ticket.total}
          ivaRate={ticket.ivaRate}
          vehicleType={ticket.vehicleType}
          requestsInvoice={ticket.requestsInvoice}
          rfc={ticket.rfc}
          businessName={ticket.businessName}
          onNewSale={startNewSale}
        />
      )}
    </div>
  )
}

export default Sales
