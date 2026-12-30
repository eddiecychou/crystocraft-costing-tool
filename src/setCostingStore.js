import { doc, getDocFromServer, runTransaction } from 'firebase/firestore'
import { reviewSets } from './domain/setCosting.js'
import { pricedSets } from './domain/setPublication.js'

const draftRef = (db, id) => doc(db, 'products', id, 'set_costing', 'draft')
const partRef = (db, id, part) => doc(db, 'products', id, 'components', part)
const quoteRef = (db, id, part, quote) => doc(db, 'products', id, 'components', part, 'supplier_quotes', quote)

export async function readDraft(db, product) {
  const draft = (await getDocFromServer(draftRef(db, product.id))).data()
  if (!draft || draft.revision !== product.set_costing_revision) throw Error('Reload to see the current set draft.')
  return draft
}

// Read only pinned quotes, and only for cards with saved sets. No costs in product summaries.
export async function setSources(db, id, draft, get) {
  const selected = new Map()
  for (const v of draft.variants) for (const line of v.lines) {
    if (!selected.has(line.part)) selected.set(line.part, new Set())
    selected.get(line.part).add(line.quote)
  }
  const read = async ref => {
    const snap = await get(ref)
    if (!snap.exists()) throw Error('A component or price was removed. Review your set.')
    return { ...snap.data(), id: snap.id }
  }
  return Promise.all([...selected].map(async ([part, quotes]) => ({
    ...await read(partRef(db, id,part)),
    quotes:await Promise.all([...quotes].map(q=>read(quoteRef(db, id,part,q)))),
  })))
}

export async function saveSetDraft(db, product, draft, parts, rates) {
  const revision = draft ? crypto.randomUUID() : null
  const ref = doc(db,'products',product.id)
  await runTransaction(db,async tx=>{
    const current = (await tx.get(ref)).data()
    if (!current || current.set_costing_revision !== product.set_costing_revision ||
        current.name !== product.name || current.prices_signature !== product.prices_signature)
      throw Error('Product changed. Reload before saving.')
    const target = draftRef(db, product.id)
    if (draft) {
      const live = await setSources(db, product.id,draft,r=>tx.get(r))
      const fx = (await tx.get(doc(db,'settings','exchange_rates'))).data()
      pricedSets(draft,parts,rates)
      const fresh = reviewSets(draft,live,{...fx, HKD:1})
      if (JSON.stringify(fresh) !== JSON.stringify(reviewSets(draft,parts,rates)))
        throw Error('Costs changed. Reload and review the new prices.')
      tx.set(target, { ...draft, revision })
    } else tx.delete(target)
    tx.update(ref,{set_costing_revision:revision})
  })
  return revision
}
