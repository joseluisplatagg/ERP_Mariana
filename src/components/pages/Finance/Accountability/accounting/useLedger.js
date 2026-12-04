import { useMemo, useState } from 'react'
import { accounts, entries, testEntry } from './exampleData'

/** Pólizas que alimentan las pantallas contables. Hoy son de ejemplo; aquí entrará la API. */
export default function useLedger() {
  const [withTestEntry, setWithTestEntry] = useState(false)
  const all = useMemo(() => (withTestEntry ? [...entries, testEntry] : entries), [withTestEntry])
  return { accounts, entries: all, withTestEntry, toggleTestEntry: () => setWithTestEntry((value) => !value) }
}
