import { createPickerLoader, usePickerRows } from './usePickerRows'
import { collection, getDocs, orderBy, query } from 'firebase/firestore'
import { db } from '../firebase'

// Copy Existing lists named products only. PO linking also supports legacy
// products without names. Keep the existing per-product permission checks.
async function loadCorpComponents(destinationId) {
  const products = collection(db, 'products')
  const snap = await getDocs(destinationId ? query(products, orderBy('name')) : products)
  const out = []
  await Promise.all(snap.docs.map(async p => {
    if (p.id === destinationId) return
    const name = p.data().name
    const components = await getDocs(collection(db, 'products', p.id, 'components'))
    for (const doc of components.docs) {
      const c = doc.data()
      out.push(destinationId ? {
        id: doc.id, _productId: p.id, _productName: name || p.id,
        name: c.name, spec: c.spec, unit: c.unit, notes: c.notes, qty_per_product: c.qty_per_product,
      } : {
        type: 'corp', product_id: p.id, product_name: name || '(unnamed product)',
        component_id: doc.id, component_name: c.name || '(unnamed component)',
      })
    }
  }))
  return out
}

export function createCorpComponentLoader(destinationId) {
  return createPickerLoader(() => loadCorpComponents(destinationId))
}

export function useCorpComponents(load) {
  const { rows, refresh } = usePickerRows(load)
  return { corp: rows, refresh }
}
