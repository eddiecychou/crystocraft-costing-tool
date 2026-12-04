import { str } from './validation.js'

const STORED_CRYSTAL_CATEGORY = 'Crystal Fabric'
export const CRYSTAL_COMPONENTS_CATEGORY = 'Crystal Components'
export const CRM_CATEGORIES = ['Distributor', 'Small B2B', 'Gift / OEM', CRYSTAL_COMPONENTS_CATEGORY]

export function normalizeCrmCategory(value) {
  const category = str(value)
  return category === STORED_CRYSTAL_CATEGORY ? CRYSTAL_COMPONENTS_CATEGORY : category
}

// Keep the stored key compatible with existing records and older OC clients.
export function storedCrmCategory(value) {
  const category = normalizeCrmCategory(value)
  return category === CRYSTAL_COMPONENTS_CATEGORY ? STORED_CRYSTAL_CATEGORY : category
}
