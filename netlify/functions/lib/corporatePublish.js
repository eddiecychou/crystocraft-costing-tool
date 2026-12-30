import { FieldValue } from 'firebase-admin/firestore'
import { isPositiveExchangeRate } from '../../../src/costCurrency.js'
import { DEFAULT_MARKUP, totalUnitCostAtQty } from '../../../src/pricingCore.js'
import { validGroup, validGroupId } from '../../../src/domain/corporateGroup.js'
import { fixedPriceFromPublication, fixedPublicationFields, fixedAmountFields, publishedBasis } from '../../../src/domain/corporatePublication.js'
import { setPublicationPreview, withSetTerms } from '../../../src/domain/setPublication.js'
import { portalPublication } from '../../../src/domain/corporatePublication.js'
import { validateOptions } from '../../../src/domain/corporateOptions.js'
import { costSignature, publishRequest } from '../../../src/domain/corporatePublishPreview.js'

export class PublicationError extends Error {
  constructor(status, message) { super(message); this.status = status }
}

function conflict(message = 'The product or price changed. Reload and review the current prices before publishing.') {
  throw new PublicationError(409, message)
}

const row = snap => ({ ...snap.data(), id: snap.id })
const ordered = key => (a, b) => Number(a[key] ?? 0) - Number(b[key] ?? 0) ||
  (a.id < b.id ? -1 : a.id > b.id ? 1 : 0)

async function loadCosts(db, tx, ref) {
  const [parts, settings, pricing] = await Promise.all([
    tx.get(ref.collection('components')), tx.get(db.doc('settings/exchange_rates')), tx.get(db.doc('settings/pricing_groups')),
  ])
  const groups = pricing.exists ? pricing.get('groups') : []
  if (!Array.isArray(groups) || groups.some(g => !g?.id || !isPositiveExchangeRate(Number(g.markup))) ||
      new Set(groups.map(g => g.id)).size !== groups.length) conflict('Check the pricing groups in Settings.')
  const rates = { ...Object.fromEntries(Object.entries(settings.data() ?? {}).filter(([, v]) => isPositiveExchangeRate(v))), HKD: 1 }
  const components = await Promise.all(parts.docs.map(async part => {
    const quotes = await tx.get(part.ref.collection('supplier_quotes').where('is_preferred', '==', true))
    if (quotes.size !== 1) conflict('Check the preferred supplier quote for every component.')
    return { ...row(part), preferred_quote: row(quotes.docs[0]) }
  }))
  return { components: components.sort(ordered('sort_order')), groups, rates }
}

function costPublication(product, tiers, { components, groups, rates }) {
  if (!tiers.length || tiers.length > 490 || tiers.some(t => !Number.isSafeInteger(t.quantity) || t.quantity <= 0 ||
      (t.production_lead_time_days != null && (!Number.isSafeInteger(t.production_lead_time_days) || t.production_lead_time_days < 0))) ||
      new Set(tiers.map(t => t.quantity)).size !== tiers.length) conflict('Check quantities and lead times. Use one tier per quantity.')
  const fields = {
    prices_signature: costSignature(tiers, components, groups, rates),
    pricing_summary: tiers.map(({ quantity }) => ({
      quantity, price_hkd: Math.ceil(totalUnitCostAtQty(components, rates, quantity) * DEFAULT_MARKUP),
    })),
  }
  const basis = publishedBasis({ ...product, ...fields, prices_published_at: new Date() })
  if (!basis || fields.pricing_summary.some(t => !Number.isSafeInteger(t.price_hkd))) conflict('Check supplier costs, currencies and rates.')
  validateOptions(product.corporate_options ?? [], basis)
  return fields
}

async function publishSets(db, tx, ref, product, input) {
  if (!product.set_costing_revision) conflict()
  const [draftDoc, parts, fx, settings] = await Promise.all([
    tx.get(ref.collection('set_costing').doc('draft')), tx.get(ref.collection('components')),
    tx.get(db.doc('settings/exchange_rates')), tx.get(db.doc('settings/pricing_groups')),
  ])
  const draft = draftDoc.data()
  if (!draft || draft.revision !== product.set_costing_revision ||
      !Array.isArray(draft.variants) || draft.variants.length > 12) conflict()
  const pinned = new Map(parts.docs.map(d => [d.id,new Set()]))
  for (const variant of draft.variants) {
    if (!Array.isArray(variant?.lines)) conflict()
    for (const line of variant.lines) {
      if (!pinned.has(line?.part) || typeof line.quote !== 'string' || !line.quote || line.quote.includes('/')) conflict()
      pinned.get(line.part).add(line.quote)
    }
  }
  const components = await Promise.all(parts.docs.map(async d => ({
    ...row(d), quotes:await Promise.all([...pinned.get(d.id)].map(async id => {
      const q = await tx.get(d.ref.collection('supplier_quotes').doc(id))
      if (!q.exists) conflict('A selected quote was removed. Review your sets.')
      return row(q)
    })),
  })))
  let review
  try {
    const legacy = draft.variants.some(v => v.terms == null)
    const leads = legacy ? (await tx.get(ref.collection('pricing_tiers'))).docs.map(row) : []
    const rates = Object.fromEntries(Object.entries(fx.data() || {}).filter(([,v])=>isPositiveExchangeRate(v)))
    review = await setPublicationPreview(product,withSetTerms(draft,leads),components,{...rates,HKD:1},settings.data()?.groups ?? [])
  } catch { conflict('Check the set components, selling prices, groups and exchange rates before publishing.') }
  if (review.request.expected !== input.expected) conflict()
  if (review.estimated && input.reviewedEstimates !== review.request.expected)
    conflict('Review the estimated supplier breaks for this matrix before publishing.')
  tx.update(ref,{...review.fields,prices_published_at:FieldValue.serverTimestamp()})
}

// Only the publication and standard tiers change. Account markups, historical
// buyer lists, saved quotes, PIs and invoices are outside the transaction.
export async function publishCorporatePrice(db, uid, input) {
  const { id, mode, expected, amount } = input ?? {}
  if (!validGroupId(id) || !['fixed', 'set-fixed', 'cost', 'switch', 'sets'].includes(mode) || typeof expected !== 'string')
    throw new PublicationError(400, 'Invalid price preview.')
  const ref = db.doc('products/' + id)
  return db.runTransaction(async tx => {
    const actor = (await tx.get(db.doc('users/' + uid))).data()
    const staff = actor?.role === 'staff' && Array.isArray(actor.modules) &&
      ['products','pricing','portal','supply'].every(key => actor.modules.includes(key))
    if (!actor || ['pending','suspended'].includes(actor.status) ||
        ['mcp-range-upload-service','mcp-figurine-range-service'].includes(uid) ||
        (actor.role !== 'admin' && !(mode === 'cost' && staff))) throw new PublicationError(403, 'Pricing access required.')

    const parent = await tx.get(ref)
    const product = row(parent)
    if (!parent.exists || (product.portal_group != null && !validGroup(product.portal_group, id))) conflict()
    if (mode === 'sets') return publishSets(db, tx, ref, product, input)
    if (product.set_costing_revision) conflict('Review the set draft before publishing base prices.')
    const fixed = fixedPriceFromPublication(product)
    if (mode !== 'set-fixed' && !!fixed !== (mode === 'switch')) conflict()
    const previousSets = portalPublication(product)?.variants
    if (previousSets && actor.role !== 'admin') conflict()
    if (!fixed && !previousSets && product.prices_signature != null) {
      let snapshot
      try { snapshot = JSON.parse(product.prices_signature) } catch { conflict() }
      if (!snapshot || snapshot.kind != null) conflict()
    }
    const lines = await tx.get(ref.collection('pricing_tiers'))
    const tiers = lines.docs.map(row).sort(ordered('quantity'))
    const inputs = mode === 'fixed' || mode === 'set-fixed' ? {} : await loadCosts(db, tx, ref)
    if (publishRequest(mode, product, tiers, inputs.components, inputs.groups, inputs.rates, amount).expected !== expected) conflict()

    let fields
    if (mode === 'fixed') {
      fields = tiers.length === 1 && fixedPublicationFields(product, tiers[0])
      if (!fields) conflict()
    } else if (mode === 'set-fixed') {
      fields = fixedAmountFields(product, tiers, amount)
      if (!fields) conflict('Check the fixed HKD price and single quantity break.')
      tx.update(lines.docs[0].ref, { price_hkd: amount, sell_price: amount, sell_currency: 'HKD' })
    } else {
      fields = costPublication(product, tiers, inputs)
      tiers.forEach((t, i) => tx.update(ref.collection('pricing_tiers').doc(t.id), {
        price_hkd: fields.pricing_summary[i].price_hkd, sell_currency: 'HKD', sell_price: FieldValue.delete(),
      }))
    }
    tx.update(ref, { ...fields, prices_published_at: FieldValue.serverTimestamp() })
  })
}
