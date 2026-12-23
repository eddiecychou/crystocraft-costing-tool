import { useState, useEffect } from 'react'
import { collection, onSnapshot } from 'firebase/firestore'
import { db } from '../../firebase'
import { normalizeCustomer } from '../../domain/customer'
import { useCustomerWorkItems } from '../../domain/customerWorkItems'
import { isDashboardB2B } from '../../dashboardWorkbench'
import { company, recordPath } from '../../myDay'
import useOcToday from '../../hooks/useOcToday'
import PlanEditor from './PlanEditor'

// Subscribe only while the dialog is open, and only to the chosen customer's work.
export default function QuickCapture({ path, close }) {
  const [customers, setCustomers] = useState([]),
    [error, setError] = useState('')
  const initial = path.match(/^\/customers\/([\w-]+)$/)?.[1]
  const [cid, setCid] = useState(initial)
  const selected = customers.find((c) => c.id === cid)
  const work = useCustomerWorkItems(selected ? [cid] : [])
  const today = useOcToday()
  useEffect(
    () =>
      onSnapshot(
        collection(db, 'customers'),
        (snap) =>
          setCustomers(
            snap.docs
              .map((d) => ({ ...normalizeCustomer(d.data()), id: d.id }))
              .filter(isDashboardB2B)
              .sort((a, b) => company(a).localeCompare(company(b))),
          ),
        () => setError('Unable to load customers. Check your access.'),
      ),
    [],
  )
  let context = ''
  if (!initial)
    try {
      context = recordPath(path)
    } catch {
      /* Lists have no record to link. */
    }
  return (
    <PlanEditor
      customers={customers}
      projects={work.projects}
      today={today}
      close={close}
      onCustomer={setCid}
      customerId={initial}
      context={context}
      warning={error || work.error}
    />
  )
}
