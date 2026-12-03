import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { faFileCsv, faLock, faPenToSquare, faPlus } from '@fortawesome/free-solid-svg-icons'
import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { fetchAll } from '../../../../../api/catalogs'
import { timeEntryApi } from '../../../../../api/timeEntries'
import { optionLabel } from '../../../Catalogs/labels'
import { CaptureForm, CloseForm, CorrectionForm } from './EntryForms'
import { EntryTable, WeekPicker, WeekSummary } from './Week'
import { addDays, today, weekStart } from './time'
import { card, errorBox, input, label, link, primary, secondary } from './ui'

function saveFile(blob, name) {
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = name
  anchor.click()
  URL.revokeObjectURL(url)
}

/** CSV del periodo para una inspección, con los registros corregidos incluidos. */
function Export({ employeeId, week }) {
  const [from, setFrom] = useState(week)
  const [to, setTo] = useState(() => addDays(week, 6))
  const [onlySelected, setOnlySelected] = useState(false)
  const download = useMutation({
    mutationFn: () => timeEntryApi.exportCsv({ from, to, employeeId: onlySelected ? employeeId : undefined }),
    onSuccess: (blob) => saveFile(blob, `jornada_${from}_${to}.csv`),
  })

  return (
    <form onSubmit={(e) => { e.preventDefault(); download.mutate() }} className={`${card} flex flex-wrap items-end gap-3`}>
      <label className={label}>Desde<input type="date" required value={from} onChange={(e) => setFrom(e.target.value)} className={input} /></label>
      <label className={label}>Hasta<input type="date" required min={from} value={to} onChange={(e) => setTo(e.target.value)} className={input} /></label>
      <label className="flex items-center gap-1.5 text-xs font-bold text-gray-600 pb-2.5">
        <input type="checkbox" checked={onlySelected} disabled={!employeeId} onChange={(e) => setOnlySelected(e.target.checked)} />
        Solo el empleado elegido
      </label>
      <button type="submit" disabled={download.isPending} className={secondary}><FontAwesomeIcon className='mr-1.5' icon={faFileCsv} />Exportar CSV</button>
      {download.error && <p role="alert" className={`${errorBox} w-full`}>{download.error.message}</p>}
    </form>
  )
}

export default function Supervision({ can }) {
  const queryClient = useQueryClient()
  const [employeeId, setEmployeeId] = useState('')
  const [week, setWeek] = useState(() => weekStart(today()))
  const [showHistory, setShowHistory] = useState(false)
  const [form, setForm] = useState(null) // { type: 'capture' | 'close' | 'correct', entry? }

  const employees = useQuery({ queryKey: ['catalog-options', 'employees'], queryFn: () => fetchAll('employees'), retry: false })
  const save = useMutation({
    mutationFn: (run) => run(),
    onSuccess: () => setForm(null),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['time'] }),
  })

  const open = (next) => { save.reset(); setForm(next) }
  const select = (value) => { setEmployeeId(value); open(null) }
  const id = employeeId ? Number(employeeId) : null
  const frame = { saving: save.isPending, onSubmit: (run) => save.mutate(run), onCancel: () => open(null) }

  return (
    <div className="flex flex-col gap-4">
      <div className={`${card} flex flex-col lg:flex-row lg:items-end justify-between gap-3`}>
        <label className={`${label} lg:w-80`}>
          Empleado
          <select value={employeeId} onChange={(e) => select(e.target.value)} className={input}>
            <option value="">Seleccione…</option>
            {employees.data?.map((item) => <option key={item.id} value={item.id}>{optionLabel(item)}</option>)}
          </select>
        </label>
        <WeekPicker week={week} onChange={setWeek} />
        {can('nomina.crear') && (
          <button type="button" disabled={!id} onClick={() => open({ type: 'capture' })} className={primary}><FontAwesomeIcon className='mr-1.5' icon={faPlus} />Capturar jornada</button>
        )}
      </div>

      {employees.error && <p role="alert" className={errorBox}>{employees.error.message}</p>}
      {id && form?.type === 'capture' && <CaptureForm key={id} employeeId={id} {...frame} />}
      {form?.type === 'close' && <CloseForm key={form.entry.id} entry={form.entry} {...frame} />}
      {form?.type === 'correct' && <CorrectionForm key={form.entry.id} entry={form.entry} {...frame} />}
      {save.error && <p role="alert" className={errorBox}>{save.error.message}</p>}

      {id ? (
        <>
          <WeekSummary employeeId={id} week={week} />
          <label className="flex items-center gap-1.5 text-xs font-bold text-gray-600">
            <input type="checkbox" checked={showHistory} onChange={(e) => setShowHistory(e.target.checked)} />
            Mostrar registros corregidos
          </label>
          <EntryTable
            employeeId={id}
            week={week}
            includeSuperseded={showHistory}
            actions={(entry) => can('nomina.editar') && (
              <>
                {!entry.clockOut && <button type="button" onClick={() => open({ type: 'close', entry })} className={`${link} text-cyan-700`}><FontAwesomeIcon className='mr-1.5' icon={faLock} />Cerrar</button>}
                <button type="button" onClick={() => open({ type: 'correct', entry })} className={`${link} text-emerald-700`}><FontAwesomeIcon className='mr-1.5' icon={faPenToSquare} />Corregir</button>
              </>
            )}
          />
        </>
      ) : (
        <p className={`${card} text-xs text-gray-400 italic text-center`}>Elija un empleado para ver su semana.</p>
      )}

      <Export key={week} employeeId={id} week={week} />
    </div>
  )
}
