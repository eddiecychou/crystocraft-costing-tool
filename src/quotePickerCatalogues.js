import { setChoices } from './domain/setQuote.js'
import { standardQuoteTiers } from './domain/corporatePublication.js'
import { collection, doc, getDocFromServer, getDocs, orderBy, query } from 'firebase/firestore'
import { db } from './firebase'
import { createPickerLoader } from './hooks/usePickerRows'
import { rangeQuoteChoices } from './rangeQuote'

function giftChoice(snapshot) {
  const product = snapshot.data()
  const { name, category, description, heroImage, unit, status, active, portal_group: group } = product
  const referenceTiers = standardQuoteTiers({ ...product, id: snapshot.id })
  // Firestore map keys have no defined order. Compare only the version fields.
  const portal_group = group && { title: group.title, ids: group.ids, labels: group.labels }
  return setChoices({...product,id:snapshot.id},{ id: snapshot.id, name, category, description, heroImage, unit, status,
    active, portal_group, referenceTiers, source: 'products', key: 'products:' + snapshot.id })
}

async function colorNames(docs) {
  const needsNames = docs.some(snapshot => {
    const data = snapshot.data()
    return data.crystal_colors?.length || (Array.isArray(data.variants) &&
      data.variants.some(v => v.crystal_colors?.length || v.crystal_code))
  })
  if (!needsNames) return new Map()
  const settings = await getDocFromServer(doc(db, 'settings', 'crystal_colors'))
  return new Map((settings.data()?.colors || []).map(c => [String(c.code || '').trim().toUpperCase(), c.name]))
}

function rangeChoices(snapshot, colors) {
  return rangeQuoteChoices({ id: snapshot.id, ...snapshot.data() }, colors)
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
    async design(id) {
      const snap = await getDocFromServer(doc(db, 'range_products', id))
      if (!snap.exists()) throw new Error('Design unavailable')
      return { rows: rangeChoices(snap, await colorNames([snap])), reused: false }
    },
    products: catalogue(async () => {
      const snap = await getDocs(query(collection(db, 'products'), orderBy('name')))
      return snap.docs.flatMap(giftChoice)
    }),
    range_products: catalogue(async () => {
      const snap = await getDocs(collection(db, 'range_products'))
      const colors = await colorNames(snap.docs)
      return snap.docs.flatMap(row => rangeChoices(row, colors))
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
  try {
    const refs = [...sources.values()]
    const docs = await Promise.all(refs.map(ref => getDocFromServer(ref)))
    const colors = await colorNames(docs.filter((snap, i) => refs[i].parent.id === 'range_products' && snap.exists()))
    docs.forEach((snap, i) => {
      if (!snap.exists()) return
      const rows = refs[i].parent.id === 'products' ? giftChoice(snap) : rangeChoices(snap, colors)
      for (const row of rows) current.set(row.key, row)
    })
  } catch {
    throw new Error('Could not check selected products. Please try again.')
  }
  for (const choice of selection) {
    if (!sameQuoteChoice(choice, current.get(choice.key))) {
      const tab = choice.source === 'products' ? 'Corporate Gifts' : 'Crystocraft Range'
      throw new Error(`${choice.name} changed or was removed. Refresh ${tab} and review your selection.`)
    }
  }
}
