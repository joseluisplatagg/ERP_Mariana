import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { faFloppyDisk, faPlus, faTrash, faXmark } from '@fortawesome/free-solid-svg-icons'
import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { fetchAll } from '../../../api/catalogs'
import { toFormValues, toInput } from '../../../catalogs/form'
import { optionLabel } from './labels'

const inputClass =
  'w-full p-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-semibold normal-case tracking-normal text-gray-800 disabled:opacity-60 focus:outline-none focus:ring-2 focus:ring-emerald-500'

const selectedValues = (event, convert) => Array.from(event.target.selectedOptions, (option) => convert(option.value))

function RefInput({ field, value, onChange, disabled }) {
  const multiple = field.type === 'multiref'
  const { data = [], error } = useQuery({
    queryKey: ['catalog-options', field.source],
    queryFn: () => fetchAll(field.source),
  })
  // Los inactivos no se ofrecen, salvo el que ya tiene el registro.
  const selected = multiple ? value : [Number(value)]
  const options = data.filter((item) => item.isActive || selected.includes(item.id))

  return (
    <>
      <select
        multiple={multiple}
        value={value}
        required={field.required}
        disabled={disabled}
        onChange={(event) => onChange(multiple ? selectedValues(event, Number) : event.target.value)}
        className={`${inputClass} ${multiple ? 'h-28' : ''}`}
      >
        {!multiple && <option value="">— Seleccionar —</option>}
        {options.map((item) => (
          <option key={item.id} value={item.id}>{optionLabel(item)}</option>
        ))}
      </select>
      {error && <span className="text-rose-600 normal-case">{error.message}</span>}
    </>
  )
}

function FieldInput({ field, value, onChange, disabled }) {
  if (field.type === 'ref' || field.type === 'multiref') {
    return <RefInput field={field} value={value} onChange={onChange} disabled={disabled} />
  }
  if (field.type === 'select' || field.type === 'multiselect') {
    const multiple = field.type === 'multiselect'
    return (
      <select
        multiple={multiple}
        value={value}
        disabled={disabled}
        onChange={(event) => onChange(multiple ? selectedValues(event, String) : event.target.value)}
        className={`${inputClass} ${multiple ? 'h-28' : ''}`}
      >
        {!multiple && !field.required && <option value="">— Ninguno —</option>}
        {field.options.map((option) => <option key={option} value={option}>{option}</option>)}
      </select>
    )
  }
  const common = {
    value,
    disabled,
    required: field.required,
    maxLength: field.maxLength,
    onChange: (event) => onChange(event.target.value),
    className: inputClass,
  }
  if (field.type === 'textarea') return <textarea rows={3} {...common} />
  return <input type={field.type} step={field.type === 'number' ? 'any' : undefined} {...common} />
}

function RowsInput({ field, value, onChange }) {
  const update = (index, name, next) => onChange(value.map((row, i) => (i === index ? { ...row, [name]: next } : row)))
  const add = () => onChange([...value, toFormValues(field.columns)])
  const remove = (index) => onChange(value.filter((_, i) => i !== index))

  return (
    <fieldset className="col-span-full flex flex-col gap-2 text-[11px] font-bold uppercase tracking-wider text-gray-400">
      <legend className="mb-1">{field.label}{field.required ? ' *' : ''}</legend>
      {value.map((row, index) => (
        <div key={index} className="flex flex-wrap items-end gap-3">
          {field.columns.map((column) => (
            <label key={column.name} className="flex flex-col gap-1 flex-1 min-w-32">
              {column.label}{column.required ? ' *' : ''}
              <FieldInput field={column} value={row[column.name]} onChange={(next) => update(index, column.name, next)} />
            </label>
          ))}
          <button type="button" onClick={() => remove(index)} className="pb-3 text-rose-600 uppercase font-bold cursor-pointer">
            <FontAwesomeIcon className='mr-1.5' icon={faTrash} />
            Quitar
          </button>
        </div>
      ))}
      <button type="button" onClick={add} className="self-start text-emerald-700 uppercase font-bold cursor-pointer">
        <FontAwesomeIcon className='mr-1.5' icon={faPlus} />
        Agregar renglón
      </button>
    </fieldset>
  )
}

export default function CatalogForm({ definition, record, saving, error, onSubmit, onCancel }) {
  const [values, setValues] = useState(() => toFormValues(definition.fields, record))
  const set = (name) => (value) => setValues((current) => ({ ...current, [name]: value }))

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault()
        onSubmit(toInput(definition.fields, values, Boolean(record)))
      }}
      className="bg-white p-5 rounded-2xl border border-emerald-100 shadow-2xs flex flex-col gap-4"
    >
      <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider">
        {record ? 'Editar registro' : 'Nuevo registro'}
      </h3>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
        {definition.fields.map((field) => {
          if (field.type === 'bool') {
            return (
              <label key={field.name} className="flex items-center gap-2 text-xs font-bold text-gray-600">
                <input type="checkbox" checked={values[field.name]} onChange={(e) => set(field.name)(e.target.checked)} />
                {field.label}
              </label>
            )
          }
          if (field.type === 'rows') {
            return <RowsInput key={field.name} field={field} value={values[field.name]} onChange={set(field.name)} />
          }
          return (
            <label key={field.name} className="flex flex-col gap-1 text-[11px] font-bold uppercase tracking-wider text-gray-400">
              {field.label}{field.required ? ' *' : ''}
              <FieldInput
                field={field}
                value={values[field.name]}
                onChange={set(field.name)}
                disabled={Boolean(record) && field.createOnly}
              />
            </label>
          )
        })}
      </div>
      {error && <p role="alert" className="text-xs font-semibold text-rose-600">{error.message}</p>}
      <div className="flex gap-3 justify-end">
        <button type="button" onClick={onCancel} className="border border-gray-200 text-gray-600 hover:bg-gray-50 px-4 py-2 rounded-xl text-xs font-bold cursor-pointer">
          <FontAwesomeIcon className='mr-1.5' icon={faXmark} />
          Cancelar
        </button>
        <button type="submit" disabled={saving} className="bg-emerald-900 hover:bg-emerald-800 disabled:opacity-40 text-white px-4 py-2 rounded-xl text-xs font-bold cursor-pointer">
          <FontAwesomeIcon className='mr-1.5' icon={faFloppyDisk} />
          {saving ? 'Guardando…' : 'Guardar'}
        </button>
      </div>
    </form>
  )
}
