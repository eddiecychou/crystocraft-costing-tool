import { doc, runTransaction } from 'firebase/firestore'
import { sameGroup } from './domain/corporateGroup.js'

export function saveDisplay(db, cards, revision) {
  const ref = doc(db, 'catalogue_display', 'corporate')
  const order = [], pinned = [], covers = [], changes = []
  for (const card of cards) {
    if (card.cover) covers.push(card.cover)
    for (const { product, active } of card.rows) {
      order.push(product.id)
      if (card.pinned) pinned.push(product.id)
      if (active !== (product.active !== false)) changes.push({ product, active })
    }
  }
  if (changes.length > 450) throw Error('Change visibility for up to 450 products at a time.')
  return runTransaction(db, async tx => {
    const saved = await tx.get(ref)
    if ((saved.data()?.revision ?? 0) !== revision) throw Error('Display order changed. Reopen this page to review.')
    const refs = changes.map(({ product }) => doc(db, 'products', product.id))
    const snapshots = await Promise.all(refs.map(r => tx.get(r)))
    snapshots.forEach((snap, i) => {
      const live = snap.data(), { product, active } = changes[i]
      if (!live || live.active !== product.active || live.status !== product.status || live.name !== product.name ||
          !sameGroup(product.portal_group, live.portal_group))
        throw Error('A version changed. Reopen this page to review.')
      tx.update(refs[i], { active })
    })
    tx.set(ref, { order, pinned, covers, revision:revision + 1 })
  })
}
