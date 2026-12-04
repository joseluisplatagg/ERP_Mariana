import { useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { faCarSide, faCheck, faEraser, faFloppyDisk, faPlus } from '@fortawesome/free-solid-svg-icons'
import { apiClient } from '../../../api/apiClient'
import { card, input, label, primary, secondary } from '../HumanResources/Employee/attendance/ui'
import { money } from '../Inventory/shared/format'
import useCatalog from '../Inventory/shared/useCatalog'
import { Errors, PageHeader } from '../Inventory/shared/ui'
import { saleTotals } from '../Sales/totals'
import { useSaleCatalog } from '../Sales/useSaleCatalog'
import OrderLine from './OrderLine'
import PendingNotice from './PendingNotice'
import { parseUnits } from './units'

const EMPTY = { clientId: '', branchId: '', modalityCode: 'INSTALACION', bayId: '', mobileUnitId: '', vehicleTypeId: '', purchaseOrder: '', unitsText: '' }

function Select({ title, value, onChange, items, text = (item) => item.name, empty = '— Seleccionar —', disabled }) {
  return (
    <label className={label}>{title}
      <select className={input} value={value} disabled={disabled} onChange={(e) => onChange(e.target.value)}>
        <option value="">{empty}</option>
        {items.map((item) => <option key={item.id} value={item.id}>{text(item)}</option>)}
      </select>
    </label>
  )
}

export default function Orders() {
  const [form, setForm] = useState(EMPTY)
  const [lines, setLines] = useState([])
  const [serviceId, setServiceId] = useState('')
  const onSite = form.modalityCode === 'EN_SITIO'

  const clients = useCatalog('clients')
  const branches = useCatalog('client-branches')
  const bays = useCatalog('bays')
  const mobileUnits = useCatalog('mobile-units')
  const employees = useCatalog('employees')
  const prices = useSaleCatalog(Number(form.vehicleTypeId) || null, {
    modalityCode: form.modalityCode,
    clientId: Number(form.clientId) || undefined,
  })

  const client = clients.find(Number(form.clientId))
  const clientBranches = branches.active.filter((branch) => branch.clientId === client?.id)
  // En instalaciones, las bahías propias; en sitio, las de la sucursal elegida.
  const freeBays = bays.active.filter((bay) => (onSite ? bay.clientBranchId === Number(form.branchId) : !bay.clientBranchId))
  const staff = employees.active.filter((employee) => (onSite ? employee.worksOnSite : employee.worksAtInstallation))

  const check = useMutation({
    mutationFn: () => apiClient.post('/services/check-selection', {
      serviceIds: lines.map((line) => line.serviceId),
      modalityCode: form.modalityCode,
      branchId: Number(form.branchId) || null,
      mobileUnitId: Number(form.mobileUnitId) || null,
    }),
  })

  // Cualquier cambio deja sin efecto la revisión anterior.
  const change = (values) => { setForm((current) => ({ ...current, ...values })); check.reset() }
  const changeLines = (next) => { setLines(next); check.reset() }
  // Cliente, modalidad y tamaño cambian qué se ofrece, a qué precio y quién lo puede hacer.
  const changeScope = (values) => { change(values); changeLines([]) }

  const detail = lines
    .map((line) => ({ ...line, service: prices.catalog.find((item) => item.id === line.serviceId) }))
    .filter((line) => line.service)
  const priced = detail.filter((line) => line.service.price !== null)
  const totals = saleTotals(priced.map((line) => ({ ...line.service, quantity: line.quantity })))
  const units = parseUnits(form.unitsText)
  const badUnits = units.filter((unit) => unit.problem)

  const badSplit = detail.some(({ operators }) => operators.length > 0 && (
    operators.some((item) => !item.employeeId || !(Number(item.percent) > 0))
    || Math.abs(operators.reduce((sum, item) => sum + Number(item.percent), 0) - 100) >= 0.001
  ))

  const missing = [
    !client && 'Elige el cliente.',
    !form.vehicleTypeId && 'Elige el tamaño del vehículo.',
    onSite && !form.branchId && 'El servicio en sitio requiere sucursal.',
    onSite && !form.mobileUnitId && 'El servicio en sitio requiere unidad móvil.',
    client?.requiresPurchaseOrder && !form.purchaseOrder.trim() && 'Este cliente exige orden de compra.',
    units.length === 0 && 'Captura al menos un VIN.',
    badUnits.length > 0 && 'Corrige los VIN marcados.',
    detail.length === 0 && 'Agrega al menos un servicio.',
    detail.length > priced.length && 'Hay servicios sin precio vigente.',
    badSplit && 'Cada servicio con operarios debe repartir exactamente 100 %.',
  ].filter(Boolean)

  const addService = () => {
    changeLines([...lines, { serviceId: Number(serviceId), quantity: 1, operators: [] }])
    setServiceId('')
  }

  const clear = () => { setForm(EMPTY); setLines([]); setServiceId(''); check.reset() }

  const amounts = [
    ['Subtotal por unidad', totals.subtotal],
    ['IVA por unidad', totals.iva],
    ['Total por unidad', totals.total],
    [`Total del lote (${units.length})`, totals.total * units.length],
  ]

  return (
    <div className="w-full flex flex-col gap-4 text-left">
      <PageHeader icon={faCarSide} title="Alta de órdenes de servicio" subtitle="Una orden por unidad (VIN)" />
      <PendingNotice>
        La API todavía no tiene órdenes de servicio. Aquí puedes armar el lote, cotizarlo y revisar las reglas, pero no se asigna folio, no se congelan precios y al salir se pierde.
      </PendingNotice>
      <Errors of={[clients.error, branches.error, bays.error, mobileUnits.error, employees.error, prices.error]} />

      <div className={`${card} grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3`}>
        <Select title="Cliente" value={form.clientId} items={clients.active} text={(item) => item.tradeName || item.name}
          onChange={(clientId) => changeScope({ clientId, branchId: '', bayId: '', purchaseOrder: '' })} />
        <label className={label}>Modalidad
          <select className={input} value={form.modalityCode} onChange={(e) => changeScope({ modalityCode: e.target.value, bayId: '', mobileUnitId: '' })}>
            <option value="INSTALACION">En instalaciones</option>
            <option value="EN_SITIO">En sitio</option>
          </select>
        </label>
        <Select title="Tamaño del vehículo" value={form.vehicleTypeId} items={prices.vehicleTypes} onChange={(vehicleTypeId) => changeScope({ vehicleTypeId })} />
        <Select title={onSite ? 'Sucursal' : 'Sucursal (opcional)'} value={form.branchId} items={clientBranches} disabled={!client}
          empty={client && clientBranches.length === 0 ? 'Sin sucursales activas' : undefined} onChange={(branchId) => change({ branchId, bayId: '' })} />
        {onSite && (
          <Select title="Unidad móvil" value={form.mobileUnitId} items={mobileUnits.active.filter((unit) => unit.status === 'OPERATIVA')}
            onChange={(mobileUnitId) => change({ mobileUnitId })} />
        )}
        <Select title="Bahía (opcional)" value={form.bayId} items={freeBays} empty="Sin asignar" onChange={(bayId) => change({ bayId })} />
        <label className={label}>Orden de compra{client?.requiresPurchaseOrder ? ' (obligatoria)' : ''}
          <input className={input} maxLength={50} value={form.purchaseOrder} onChange={(e) => change({ purchaseOrder: e.target.value })} />
        </label>
      </div>

      <div className={`${card} flex flex-col gap-2`}>
        <label className={label}>Unidades del lote: una por renglón
          <textarea className={`${input} font-mono uppercase placeholder:normal-case`} rows={4} value={form.unitsText}
            placeholder="VIN, placas, número económico" onChange={(e) => change({ unitsText: e.target.value })} />
        </label>
        <p className="text-[11px] font-bold text-gray-500">{units.length} unidad{units.length === 1 ? '' : 'es'}</p>
        {badUnits.length > 0 && (
          <ul role="alert" className="text-xs font-semibold text-rose-600 list-disc pl-5 break-all">
            {badUnits.map((unit, index) => <li key={index}><span className="font-mono">{unit.vin}</span>: {unit.problem}</li>)}
          </ul>
        )}
      </div>

      <div className={`${card} flex flex-col gap-3`}>
        <div className="flex flex-col sm:flex-row gap-2 sm:items-end">
          <div className="flex-1 min-w-0">
            <Select title="Servicio" value={serviceId} disabled={!form.vehicleTypeId}
              items={prices.catalog.filter((item) => !lines.some((line) => line.serviceId === item.id))}
              text={(item) => `${item.sku} · ${item.name} · ${item.price === null ? item.priceNote : money(item.price)}`}
              empty={form.vehicleTypeId ? '— Seleccionar —' : 'Primero elige el tamaño'} onChange={setServiceId} />
          </div>
          <button type="button" disabled={!serviceId} onClick={addService} className={primary}>
            <FontAwesomeIcon className="mr-1.5" icon={faPlus} />Agregar servicio
          </button>
        </div>
        <ul className="flex flex-col gap-2">
          {detail.map((line) => (
            <OrderLine key={line.serviceId} line={line} employees={staff}
              onChange={(values) => changeLines(lines.map((item) => (item.serviceId === line.serviceId ? { ...item, ...values } : item)))}
              onRemove={() => changeLines(lines.filter((item) => item.serviceId !== line.serviceId))} />
          ))}
        </ul>
      </div>

      <div className={`${card} flex flex-col gap-3`}>
        <dl className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs font-semibold text-gray-500">
          {amounts.map(([title, amount]) => (
            <div key={title}><dt>{title}</dt><dd className="text-sm font-black font-mono text-gray-900">{money(amount)}</dd></div>
          ))}
        </dl>
        <p className="text-[11px] font-medium text-gray-500">
          Cotización con los precios vigentes hoy{client ? ' (convenio del cliente y, si no, lista general)' : ''}. El precio definitivo lo fijará el servidor al registrar.
        </p>
        {missing.length > 0 && (
          <ul className="text-xs font-semibold text-amber-700 list-disc pl-5">{missing.map((text) => <li key={text}>{text}</li>)}</ul>
        )}
        <Errors of={[check.error]} />
        {check.data && !check.data.isValid && (
          <ul role="alert" className="text-xs font-semibold text-rose-600 list-disc pl-5">
            {check.data.problems.map((problem) => <li key={problem.detail}>{problem.detail}</li>)}
          </ul>
        )}
        {check.data?.isValid && <p role="status" className="text-xs font-semibold text-emerald-700">La selección de servicios cumple las reglas de catálogo.</p>}
        <div className="flex flex-wrap justify-end gap-2">
          <button type="button" onClick={clear} className={secondary}>
            <FontAwesomeIcon className="mr-1.5" icon={faEraser} />Limpiar
          </button>
          <button type="button" disabled={missing.length > 0 || check.isPending} onClick={() => check.mutate()} className={primary}>
            <FontAwesomeIcon className="mr-1.5" icon={faCheck} />{check.isPending ? 'Revisando…' : 'Revisar reglas'}
          </button>
          <button type="button" disabled title="Pendiente: la API no tiene órdenes de servicio" className={primary}>
            <FontAwesomeIcon className="mr-1.5" icon={faFloppyDisk} />Registrar órdenes
          </button>
        </div>
      </div>
    </div>
  )
}
