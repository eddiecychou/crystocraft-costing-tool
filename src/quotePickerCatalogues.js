import { collection, doc, getDocFromServer, getDocs, orderBy, query } from 'firebase/firestore'
import { db } from './firebase'
import { createPickerLoader } from './hooks/usePickerRows'
import { rangeQuoteChoices } from './rangeQuote'

function giftChoice(snapshot) {
  const { name, category, description, heroImage, unit, status } = snapshot.data()
  return { id: snapshot.id, name, category, description, heroImage, unit, status,
    source: 'products', key: 'products:' + snapshot.id }
}

function rangeChoices(snapshot) {
  return rangeQuoteChoices({ id: snapshot.id, ...snapshot.data() })
}

// Distinguish a new scan from a previous opening's result, including in-flight reuse.
function catalogue(fetchRows) {
  const load = createPickerLoader(fetchRows)
  let previous
  return async refresh => {
    const request = load(refresh)
    const reused = request === previous
    previous = request
    return { rows: await request, reused }
  }
}

// Owned by the editor keyed by user and quote. Never share rows between sessions.
export function createQuoteCatalogues() {
  return {
    products: catalogue(async () => {
      const snap = await getDocs(query(collection(db, 'products'), orderBy('name')))
      return snap.docs.map(giftChoice)
    }),
    range_products: catalogue(async () => {
      const snap = await getDocs(collection(db, 'range_products'))
      return snap.docs.flatMap(rangeChoices)
    }),
  }
}

// A refresh must never silently substitute a changed variant or wholesale price.
export function sameQuoteChoice(previous, current) {
  return !!current && Object.keys(previous).every(field => JSON.stringify(previous[field]) === JSON.stringify(current[field]))
}

export async function verifyQuoteChoices(selection) {
  const sources = new Map()
  for (const choice of selection) {
    const id = choice.productId || choice.id
    const path = choice.source + '/' + id
    if (!sources.has(path)) sources.set(path, doc(db, choice.source, id))
  }
  const current = new Map()
  await Promise.all([...sources.values()].map(async ref => {
    const snap = await getDocFromServer(ref)
    if (!snap.exists()) return
    const rows = ref.parent.id === 'products' ? [giftChoice(snap)] : rangeChoices(snap)
    for (const row of rows) current.set(row.key, row)
  })).catch(() => { throw new Error('Could not check selected products. Please try again.') })
  for (const choice of selection) {
    if (!sameQuoteChoice(choice, current.get(choice.key))) {
      const tab = choice.source === 'products' ? 'Corporate Gifts' : 'Crystocraft Range'
      throw new Error(`${choice.name} changed or was removed. Refresh ${tab} and review your selection.`)
    }
  }
}
