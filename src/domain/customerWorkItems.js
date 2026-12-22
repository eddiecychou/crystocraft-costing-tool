import { useMemo, useEffect, useState } from 'react'
import {
  collection,
  collectionGroup,
  doc,
  onSnapshot,
  runTransaction,
  serverTimestamp,
} from 'firebase/firestore'
import { db, authedUser } from '../firebase'
import { cleanWorkItem, assertRevision, legacyWorkItems } from '../customerWorkItems'
import { cleanPlan } from '../myDay'
import { activateCustomerWork } from './customerWorkActivation'

// Same customers capability as the interaction history; never customer-portal readable.
export function useCustomerWorkItems(ids) {
  const key = [...new Set(ids)].sort().join('|')
  const [result, setResult] = useState({ items: [], error: '', loading: true })
  useEffect(() => {
    const customers = key ? key.split('|') : []
    let active = true
    const publish = (value) => {
      if (active) setResult(value)
    }
    if (!customers.length) {
      publish({ items: [], error: '', loading: false })
      return () => {
        active = false
      }
    }
    const allowed = new Set(customers)
    const target =
      customers.length === 1
        ? collection(db, 'customers', customers[0], 'work_items')
        : collectionGroup(db, 'work_items')
    const stop = onSnapshot(
      target,
      (snap) =>
        publish({
          items: snap.docs
            .filter(
              (d) => d.ref.parent.parent?.parent.id === 'customers' && allowed.has(d.ref.parent.parent.id),
            )
            .map((d) => ({ ...d.data(), id: d.id, customerId: d.ref.parent.parent.id })),
          error: '',
          loading: false,
        }),
      () =>
        publish({
          items: [],
          error: 'Customer tasks could not load. Refresh or check your access.',
          loading: false,
        }),
    )
    return () => {
      active = false
      stop()
    }
  }, [key])
  return useMemo(
    () => ({
      ...result,
      items: result.items.filter((i) => i.kind !== 'project'),
      projects: result.items.filter((i) => i.kind === 'project'),
    }),
    [result],
  )
}

export async function saveCustomerWorkItem(customerId, original, input, createId, next = null) {
  const clean = input.plan ? cleanPlan(input) : cleanWorkItem(input)
  const follow = next && cleanPlan(next)
  if (follow && (follow.kind !== 'task' || follow.state === 'done' || !next.id))
    throw Error('Choose an open next action.')

  const user = await authedUser()
  if (!user) throw new Error('Please sign in.')
  const legacy = original?.source === 'interaction'
  const target = doc(
    db,
    'customers',
    customerId,
    legacy ? 'enquiries' : 'work_items',
    original?.id || createId,
  )
  await runTransaction(db, async (tx) => {
    const snap = await tx.get(target)
    const nextRef = follow && doc(db, 'customers', customerId, 'work_items', next.id)
    const nextSnap = follow && (await tx.get(nextRef))
    const same = (snapshot, fields) =>
      snapshot.exists() &&
      snapshot.data().created_by === user.uid &&
      Object.entries(fields).every(([k, v]) => snapshot.data()[k] === v)
    if (nextSnap?.exists()) {
      if (
        same(nextSnap, follow) &&
        (original ? snap.data()?.[legacy ? 'todo_next_id' : 'next_id'] === next.id : same(snap, clean))
      )
        return
      throw Error('Next action already saved. Reopen this project.')
    }
    const newTask = !original && !snap.exists() && clean.kind === 'task' && clean.state !== 'done'
    const customer =
      newTask || follow || clean.kind === 'project' ? await tx.get(doc(db, 'customers', customerId)) : null
    if (customer && (!customer.exists() || customer.data().customer_merge_lock))
      throw Error('Customer is missing or being merged. Your draft is still here.')
    const stamp = () => ({
      revision: 1,
      created_by: user.uid,
      updated_by: user.uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    })
    if (follow) {
      tx.set(nextRef, { ...follow, ...stamp() })
      activateCustomerWork(tx, customerId, customer.data(), user, 'task_' + next.id, 'Task: ' + follow.text)
    }
    if (original) {
      assertRevision(
        snap.exists() ? snap.data() : null,
        original.revision || 0,
        legacy ? 'todo_revision' : 'revision',
      )
      if (legacy) {
        const current = legacyWorkItems([{ ...snap.data(), id: original.id }])[0]
        if (!current || ['text', 'due_on', 'state'].some((key) => current[key] !== original[key]))
          throw new Error('This follow-up changed in another tab. Close the editor and reopen it.')
        // Preserve original date, description, sales status, attachments and follow_up_date.
        tx.update(target, {
          ...(input.plan
            ? {
                todo_project_key: clean.project_key,
                todo_expected_on: clean.expected_on,
                todo_waiting_on: clean.waiting_on,
                todo_links: clean.links,
              }
            : {}),
          ...(follow ? { todo_next_id: next.id } : {}),
          todo_text: clean.text,
          todo_due_on: clean.due_on,
          todo_status: clean.state,
          todo_revision: (original.revision || 0) + 1,
          todo_updated_by: user.uid,
          updatedAt: serverTimestamp(),
        })
      } else
        tx.update(target, {
          ...clean,
          ...(follow ? { next_id: next.id } : {}),
          revision: (original.revision || 0) + 1,
          updated_by: user.uid,
          updatedAt: serverTimestamp(),
        })
    } else if (!snap.exists()) {
      tx.set(target, { ...clean, ...stamp() })
      if (newTask)
        activateCustomerWork(tx, customerId, customer.data(), user, `task_${createId}`, `Task: ${clean.text}`)
    } else {
      // Stable form ID makes a retry after an uncertain successful save safe.
      const previous = snap.data()
      if (previous.created_by !== user.uid || Object.entries(clean).some(([k, v]) => previous[k] !== v))
        throw new Error('This draft was already saved. Close and reopen it before changing it.')
    }
  })
}
