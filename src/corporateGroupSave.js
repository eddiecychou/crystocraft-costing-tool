import { deleteField, doc, runTransaction } from 'firebase/firestore'
import { validGroup, sameGroup } from './domain/corporateGroup'
import { visibleCorporate } from './domain/corporatePublication'

// Recheck every original and new member on each transaction retry. Never write
// a full product snapshot or publish prices as part of a grouping change.
export function saveCorporateGroup(db, product, choices, next) {
  const current = product.portal_group
  if ((current && !validGroup(current, product.id)) || (next && !validGroup(next, product.id)) ||
      (!current && !next)) throw new Error('Check the product selection and version names.')
  const ids = [...new Set([...(current?.ids || []), ...(next?.ids || [])])]
  const refs = ids.map(id => doc(db, 'products', id))
  return runTransaction(db, async tx => {
    const snapshots = await Promise.all(refs.map(ref => tx.get(ref)))
    snapshots.forEach((snap, i) => {
      const id = ids[i], live = snap.data()
      const wasMember = current?.ids.includes(id), retained = next?.ids.includes(id)
      if (!live && !retained) return
      if (wasMember ? !sameGroup(current, live?.portal_group) : !!live?.portal_group)
        throw new Error('Versions changed. Reload before editing the group.')
      if (retained) {
        const expected = id === product.id ? product : choices.find(p => p.id === id)
        if (!expected || (!wasMember && !visibleCorporate(live)) || !product.category || live.category !== product.category ||
            live.name !== expected.name) throw new Error('These products changed. Reload to check availability before linking.')
      }
      tx.update(refs[i], { portal_group: retained ? next : deleteField() })
    })
  })
}
