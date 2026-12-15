import { collectionGroup, doc, documentId, getDoc, getDocs, query, where } from 'firebase/firestore'
import { db } from './firebase'

// Only the fields used to identify and copy terms belong in the picker cache.
const fields = [
  'supplier_id', 'supplier_name', 'createdAt', 'unit_cost', 'unit_cost_currency',
  'moq', 'tooling_sample_cost', 'tooling_sample_cost_currency', 'tooling_lead_time_days',
  'sampling_lead_time_days', 'production_lead_time_days', 'volume_tiers',
]

export async function loadPreviousCorporateQuotes() {
  // Document keys sort by path segment. Bound the existing Supply collection
  // group to products/* so Range and Crystal Components are never downloaded.
  const snapshot = await getDocs(query(collectionGroup(db, 'supplier_quotes'),
    where(documentId(), '>=', doc(db, 'products', '\u0000')),
    where(documentId(), '<', doc(db, 'products!', '_'))))

  const names = new Map()
  function parent(ref) {
    if (!names.has(ref.path)) names.set(ref.path, getDoc(ref))
    return names.get(ref.path)
  }
  const rows = await Promise.all(snapshot.docs.map(async quote => {
    const component = quote.ref.parent.parent
    const product = component?.parent.parent
    if (component?.parent.id !== 'components' || product?.parent.path !== 'products') return null
    const data = quote.data()
    // Match the original orderBy(createdAt) and orderBy(name) field requirements.
    if (data.createdAt === undefined) return null
    const [p, c] = await Promise.all([parent(product), parent(component)])
    if (!p.exists() || p.get('name') === undefined || !c.exists()) return null
    return {
      ...Object.fromEntries(fields.map(key => [key, data[key]])),
      id: quote.ref.path, _productName: p.get('name') || '', _componentName: c.get('name') || '',
    }
  }))
  return rows.filter(Boolean).sort((a, b) =>
    (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0) ||
    (b.createdAt?.nanoseconds || 0) - (a.createdAt?.nanoseconds || 0))
}
