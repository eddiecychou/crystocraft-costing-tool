import { collection, orderBy, query, where } from 'firebase/firestore'
import { db } from './firebase'
import { createInventoryClass } from './inventoryClass'

// Crystal inventory — one instance of the generic simple-inventory class
// (inventoryClass.js). Per-colour SKUs (each an ERP code, e.g.
// BDC-8232-0014-005 = Rosaline/PI), stocked and consumed batch-per-order with
// no per-product BOM. Field names are unchanged from the original crystals.js
// (`colour`), so existing data needs no migration.

const api = createInventoryClass({ collectionName: 'crystals', attrField: 'colour' })

export const loadCrystals = api.load
export const useCrystals = api.useItems
export const saveCrystal = api.save
export const deleteCrystal = api.remove
export const importCrystalStock = api.importStock

// Share exact code queries between the one-shot Range cards and live editor.
// null explicitly requests the legacy full library. An empty list reads nothing.
export function crystalStockQueries(codes) {
  const stock = collection(db, 'crystals')
  if (codes === null) return [{ codes: null, stockQuery: query(stock, orderBy('code')) }]
  const groups = []
  const inLimit = 30
  for (let i = 0; i < codes.length; i += inLimit) {
    const batch = codes.slice(i, i + inLimit)
    groups.push({ codes: batch, stockQuery: query(stock, where('code', 'in', batch)) })
  }
  return groups
}

// Config shared by the stock tab, the order-issue card, and the order-issue
// helpers. Order field names are exactly what the original crystals-2 wrote.
export const crystalInventory = {
  ...api,
  collectionPath: 'crystals',
  noun: 'crystal', nounPlural: 'crystals',
  attrField: 'colour', attrLabel: 'Colour',
  cardTitle: 'Crystal', iconKey: 'gem',
  codePlaceholder: 'BDC-8232-0014-005', namePlaceholder: 'Rosaline', attrPlaceholder: 'PI',
  importExample: 'BDC-8232-0014-005\tRosaline\t22811\nBDC-8232-0014-007\tRuby\t10512',
  order: {
    reserved: 'crystals_reserved', reservedAt: 'crystals_reserved_at',
    committed: 'crystals_committed', committedAt: 'crystals_committed_at',
    lines: 'crystal_lines', lineIdField: 'crystal_id',
    legacyIssued: 'crystals_issued', legacyLines: 'crystal_issued_lines',
  },
}
