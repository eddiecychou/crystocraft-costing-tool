import { doc, runTransaction, serverTimestamp } from 'firebase/firestore'
import { fixedPublicationFields } from './domain/corporatePublication.js'

// Publish the exact tier confirmed in Pricing, independently for each version.
// No customer lookup or fan-out. A normal publication or stale tier wins the race.
export async function publishFixedPrice(db, product, tier) {
  const expected = fixedPublicationFields(product, tier)
  if (!expected) throw Error('Check the saved HKD selling price before publishing.')
  const ref = doc(db, 'products', product.id)
  const source = doc(db, 'products', product.id, 'pricing_tiers', tier.id)
  await runTransaction(db, async tx => {
    const [parent, line] = await Promise.all([tx.get(ref), tx.get(source)])
    const live = parent.data()
    const fields = fixedPublicationFields({ ...live, id: parent.id }, { ...line.data(), id: line.id })
    if (!parent.exists() || !line.exists() || live.name !== product.name ||
        JSON.stringify(live.portal_group) !== JSON.stringify(product.portal_group) ||
        fields?.prices_signature !== expected.prices_signature) {
      throw Error('The product or price changed. Reload and check the selling price before publishing.')
    }
    tx.update(ref, { ...fields, prices_published_at: serverTimestamp() })
  })
  return expected
}
