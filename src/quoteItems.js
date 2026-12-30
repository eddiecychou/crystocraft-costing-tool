import { collection, doc, getDocFromServer, getDocsFromServer, orderBy, query, runTransaction, serverTimestamp } from 'firebase/firestore'
import { db } from './firebase'
import { costToHKD, isPositiveExchangeRate, normalizeCostCurrency } from './costCurrency'
import { HKD_ONLY, loadConfiguredExchangeRates } from './configuredExchangeRates'
import { setQuoteLine } from './domain/setQuote.js'
import { standardQuoteTiers } from './domain/corporatePublication.js'
import { captureCostBreaks, linkedQuotePair } from './quoteGiftPair.js'
import { isGiftItem, variationKey } from './giftVariations.js'
import { isQuoteChoiceSaved } from './quoteProductSearch'
import { quoteItemKey, rangeQuoteItem, rangeWholesaleUsd } from './rangeQuote'

const quoteCurrency = quote => quote.quote_currency || 'HKD'
const quoteRates = quote => ({ HKD: 1, RMB: quote.rmb_to_hkd, USD: quote.usd_to_hkd, EUR: quote.eur_to_hkd })
const savedChoiceKeys = items => new Set(items.map(quoteItemKey).filter(Boolean))

async function readSavedLines(itemsRef) {
  const snapshot = await getDocsFromServer(itemsRef)
  if (snapshot.metadata.hasPendingWrites) throw new Error('Wait for the quote lines to finish saving, then retry.')
  return snapshot.docs.map(item => ({ ...item.data(), id: item.id }))
}

function mutateQuoteItems(quoteId, changesFor) {
  const quoteRef = doc(db, 'client_quotes', quoteId)
  const itemsRef = collection(db, 'client_quotes', quoteId, 'items')
  return runTransaction(db, async transaction => {
    // All membership changes in Quote Detail advance the same header version.
    // The Web SDK lists the collection separately. Repeat the list on every
    // transaction attempt, after reading the header, to include competing saves.
    const header = await transaction.get(quoteRef)
    if (!header.exists()) throw new Error('This quote could not be found. Reopen it before saving.')
    const items = await readSavedLines(itemsRef)
    const { additions = [], removal, change } = await changesFor(header.data(), items, transaction)
    const existingIds = new Set(items.map(item => item.id))
    const removed = removal && existingIds.has(removal)

    for (const { ref, data } of additions) {
      if (existingIds.has(ref.id)) throw new Error('A quote line already uses this ID. Reload the quote before saving.')
      transaction.set(ref, { ...data, createdAt: serverTimestamp() })
    }
    if (change) transaction.update(change.ref, change.fields)
    if (removed) transaction.delete(doc(itemsRef, removal))
    const itemCount = items.length + additions.length - (removed ? 1 : 0)
    if (change || additions.length || removed || itemCount !== header.data().item_count) {
      transaction.update(quoteRef, { item_count: itemCount, updatedAt: serverTimestamp() })
    }
    return itemCount
  })
}

function requireQuoteRate(currency, rates, name) {
  const raw = rates[currency]
  const rate = typeof raw === 'number' || typeof raw === 'string' ? Number(raw) : NaN
  if (!isPositiveExchangeRate(rate)) throw new Error(`Cannot add ${name}. This quote has no valid agreed ${currency} to HKD rate.`)
  return rate
}

// Only a new catalogue selection uses today's reference. Saved quote lines,
// including intentional variations, keep their own negotiated prices and FX.
async function corporateReference(ref, referenceTiers) {
  // The picker already has the publication. Its reuse check compares these
  // tiers too. Only callers without a picker snapshot need a parent read.
  if (referenceTiers === undefined) {
    const snapshot = await getDocFromServer(ref)
    if (!snapshot.exists()) throw Error('Product unavailable')
    referenceTiers = standardQuoteTiers({ ...snapshot.data(), id: snapshot.id })
  }
  if (referenceTiers !== null) return referenceTiers
  const legacy = await getDocsFromServer(query(collection(ref, 'pricing_tiers'), orderBy('quantity')))
  return legacy.docs.map(tier => tier.data())
}

async function prepareCorporateChoice(choice, currency, rates, pair) {
  let tiers, parts
  try {
    const ref = doc(db, 'products', choice.id)
    const [reference, componentSnapshot] = await Promise.all([
      corporateReference(ref, choice.referenceTiers),
      choice.setKey ? {docs:[]} : getDocsFromServer(collection(ref, 'components')),
    ])
    tiers = reference
    parts = await Promise.all(componentSnapshot.docs.map(async component => {
      const quotes = await getDocsFromServer(collection(component.ref, 'supplier_quotes'))
      const preferred = quotes.docs.filter(quote => quote.data().is_preferred)
      const qty = Number(component.data().qty_per_product ?? 1)
      return { preferred: preferred[0]?.data(), unit: component.data().unit, qty, componentId: component.id,
        preferredId: preferred.length === 1 ? preferred[0].id : null }
    }))
  } catch {
    throw new Error(`Cannot add ${choice.name}. Its pricing tiers or supplier costs could not be loaded.`)
  }

  if (pair && (!tiers.length || tiers.some(t => !(Number(t.quantity) > 0)))) {
    throw new Error('Check the selling quantities for ' + choice.name + ' before comparing.')
  }
  const row = {
    product_id: choice.id,
    product_collection: 'products',
    product_name: choice.name,
    product_category: choice.category || '',
    product_description: choice.description || '',
    hero_image: choice.heroImage || null,
    // A complete supplier set (e.g. cutlery) is one sellable set. Never
    // infer a unit from an individual part of a multi-component BOM.
    product_unit: choice.unit || (pair && parts.length === 1 && parts[0].qty === 1 && parts[0].unit === 'set' ? 'set' : 'pcs'),
    tiers: tiers.length ? tiers.map(tier => {
      const hkd = tier.price_hkd ?? ''
      let price = hkd
      // A legacy sell_price in the quote currency is already the selling price.
      if (tier.sell_currency === currency && tier.sell_price != null) price = tier.sell_price
      else if (currency !== 'HKD' && Number(hkd) !== 0) {
        price = +(hkd / requireQuoteRate(currency, rates, choice.name)).toFixed(2)
      }
      if (!Number.isFinite(Number(price))) throw new Error(`Cannot add ${choice.name}. A tier price is invalid.`)
      if (pair && !(Number(price) > 0)) throw new Error('Check the selling price for ' + choice.name + ' before comparing.')
      return { quantity: tier.quantity ?? '', price: Number(price) > 0 ? price : '', currency }
    }) : [{ quantity: '', price: '', currency }],
    status: choice.status || 'active',
  }
  if (choice.setKey) return {row:setQuoteLine(choice,row),costs:[],parts:[]}
  const costs = parts.flatMap(({ preferred, qty }) => {
    if (!preferred) return []
    const amounts = []
    if (preferred.unit_cost) amounts.push({ amount: preferred.unit_cost, currency: preferred.unit_cost_currency, qty })
    if (preferred.tooling_sample_cost) amounts.push({ amount: preferred.tooling_sample_cost, currency: preferred.tooling_sample_cost_currency, qty: 1, tooling: true })
    return amounts
  })
  return { row, costs, parts }
}

async function prepareCatalogueLines(itemsRef, choices, currency, rates, pair) {
  const prepared = await Promise.all(choices.map(async choice => {
    const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(choice.key))
    const lineId = 'catalogue-' + Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, '0')).join('')
    const ref = doc(itemsRef, lineId)
    if (choice.source !== 'range_products') return { ref, ...await prepareCorporateChoice(choice, currency, rates, pair) }

    let conversionRates = rates
    if (currency !== 'USD' && rangeWholesaleUsd(choice) != null) {
      conversionRates = { ...rates, USD: requireQuoteRate('USD', rates, choice.name), [currency]: requireQuoteRate(currency, rates, choice.name) }
    }
    const row = rangeQuoteItem(choice, currency, conversionRates)
    if (!Number.isFinite(Number(row.tiers[0].price))) throw new Error(`Cannot add ${choice.name}. Its converted price is invalid.`)
    return { ref, row, costs: [] }
  }))

  let supplierRates = HKD_ONLY
  const foreign = prepared.find(({ costs }) => costs.some(cost => normalizeCostCurrency(cost.currency) !== 'HKD'))
  if (foreign) {
    try {
      supplierRates = (await loadConfiguredExchangeRates()).rates
    } catch {
      throw new Error(`Cannot add ${foreign.row.product_name}. Supplier exchange rates could not be loaded from Settings.`)
    }
  }
  return prepared.map(({ ref, row, costs, parts }, index) => {
    if (row.set_key || row.product_collection === 'range_products') return { ref, data: row }
    let unit = 0
    let tooling = 0
    for (const cost of costs) {
      const hkd = costToHKD(cost.amount, cost.currency, supplierRates)
      if (!Number.isFinite(hkd)) throw new Error(`Cannot add ${row.product_name}. Check the supplier cost and HKD rate for ${normalizeCostCurrency(cost.currency) || 'the missing currency'}.`)
      if (cost.tooling) tooling += hkd
      else unit += hkd * cost.qty
    }
    if (!Number.isFinite(unit) || !Number.isFinite(tooling)) throw new Error(`Cannot add ${row.product_name}. Its total supplier cost is invalid.`)
    if (pair) {
      row.gift_pair = { title: pair.group.title, ids: pair.group.ids }
      row.gift_variation = pair.group.labels[index]
      row.gift_choice = 'option'
    }
    // The margin and minimum must not depend on how a version was picked.
    // Single products can still be quoted manually without a complete BOM.
    try {
      row.quote_cost_breaks = captureCostBreaks(parts, supplierRates, row.product_name)
    } catch (error) {
      if (pair) throw error
      return { ref, data: { ...row, unit_cost_hkd: null, tooling_cost_hkd: null, quote_cost_incomplete: true } }
    }
    return { ref, data: { ...row, unit_cost_hkd: unit || null, tooling_cost_hkd: tooling || null } }
  })
}

// Price the selection without persisting anything. The editor assigns stable
// IDs once, so a save retry never re-prices a line or creates a second copy.
export async function prepareQuoteDraftProducts(quote, items, selection, compare = false) {
  const saved = savedChoiceKeys(items)
  const choices = [...new Map(selection.map(p => [p.key, p])).values()]
    .filter(p => !isQuoteChoiceSaved(p, saved))
  const pair = compare && linkedQuotePair(choices)
  if (compare && !pair) throw Error('Please reselect both linked versions on a quote without those products.')
  if (pair && quoteCurrency(quote) !== 'HKD') requireQuoteRate(quoteCurrency(quote), quoteRates(quote), pair.group.title)
  const rows = await prepareCatalogueLines(collection(db, 'client_quotes', quote.id, 'items'),
    pair ? pair.members : choices, quoteCurrency(quote), quoteRates(quote), pair)
  return rows.map(({ data }) => ({ ...data, id: crypto.randomUUID() }))
}

export async function addQuoteProducts(quoteId, quote, selection) {
  const itemsRef = collection(db, 'client_quotes', quoteId, 'items')
  const currency = quoteCurrency(quote)
  const rates = quoteRates(quote)
  const choices = [...new Map(selection.map(choice => [choice.key, choice])).values()]
  // A retry can recognize committed choices before re-reading their costs or rates.
  const existing = savedChoiceKeys(await readSavedLines(itemsRef))
  const missing = choices.filter(choice => !isQuoteChoiceSaved(choice, existing))
  const prepared = await prepareCatalogueLines(itemsRef, missing, currency, rates)
  const byKey = new Map(missing.map((choice, index) => [choice.key, prepared[index]]))

  return mutateQuoteItems(quoteId, (header, items) => {
    const latestRates = quoteRates(header)
    if (quoteCurrency(header) !== currency || Object.keys(rates).some(code => !Object.is(rates[code], latestRates[code]))) {
      throw new Error('The quote currency or agreed rates changed. Reload the quote before adding products.')
    }
    const saved = savedChoiceKeys(items)
    const additions = choices.filter(choice => !isQuoteChoiceSaved(choice, saved)).map(choice => {
      const line = byKey.get(choice.key)
      if (!line) throw new Error('A selected line was removed while adding products. Review the quote and retry.')
      return line
    })
    return { additions }
  })
}

// Intentional variation copies use a stable ID per dialog. Ordinary picker
// retries still deduplicate by product, even after the first colour is removed.
export function saveGiftVariation(quoteId, source, { current, next, requestId }) {
  const itemsRef = collection(db, 'client_quotes', quoteId, 'items')
  const ref = doc(itemsRef, source.id)
  const label = current.trim()
  const extra = next?.trim()
  return mutateQuoteItems(quoteId, async (header, items, transaction) => {
    const snap = await transaction.get(ref)
    const item = snap.data()
    if (!item || !isGiftItem(item) || item.product_id !== source.product_id || header.quote_type === 'uploaded') {
      throw new Error('The original product is no longer on this quote. Reload and try again.')
    }
    const others = items.filter(row => row.id !== source.id && isGiftItem(row) && row.product_id === item.product_id)
    const copying = next != null
    const existing = copying && others.find(row => row.id === requestId)
    if (existing && existing.gift_variation === extra && item.gift_variation === label) return {}
    if ((item.gift_variation || '') !== (source.gift_variation || '')) {
      throw new Error('This variation changed. Reopen it to review the saved colour.')
    }
    validateGiftLabels(others, label, extra, copying)
    const change = label === item.gift_variation ? null : { ref, fields: { gift_variation: label } }
    if (!copying) return { change }

    // Copy saved prices and costs, not today's catalogue. Never reuse a row ID.
    const { id, createdAt, updatedAt, ...copy } = item
    return { change, additions: [{ ref: doc(itemsRef, requestId), data: { ...copy, gift_variation: extra } }] }
  })
}

function validateGiftLabels(others, label, extra, copying) {
  const labels = copying ? [label, extra] : [label]
  if (labels.some(value => !value || value.length > 80)) throw new Error('Enter a colour or variation of up to 80 characters.')
  const keys = labels.map(variationKey)
  if (new Set(keys).size !== keys.length || others.some(row => keys.includes(variationKey(row.gift_variation)))) {
    throw new Error('That colour or variation is already on this quote. Choose a different one.')
  }
}

export function editGiftLines(items, source, {current, next, requestId}) {
  const row = items.find(item => item.id === source.id)
  if (!row || !isGiftItem(row)) throw new Error('Reopen the product line and try again.')
  const label = current.trim()
  const others = items.filter(item => item.id !== row.id && isGiftItem(item) && item.product_id === row.product_id)
  validateGiftLabels(others, label, next?.trim(), next != null)
  const changed = items.map(item => item === row ? { ...row, gift_variation: label } : item)
  if (next == null) return changed
  const { createdAt, updatedAt, ...copy } = row
  return [...changed, { ...copy, id: requestId, gift_variation: next.trim(),
    ...(row.gift_choice ? {gift_choice:'option'} : {}) }]
}

export function addCustomQuoteItem(quoteId) {
  const ref = doc(collection(db, 'client_quotes', quoteId, 'items'))
  return mutateQuoteItems(quoteId, quote => ({ additions: [{ ref, data: customQuoteLine(quote) }] }))
}

export function customQuoteLine(quote) {
  return {
    product_id: null, product_name: '', product_category: '', product_description: '',
    hero_image: null, product_unit: 'pcs', unit_cost_hkd: null, tooling_cost_hkd: null,
    tiers: [{ quantity: '', price: '', currency: quoteCurrency(quote) }],
    is_custom: true, status: 'active',
  }
}

export function removeQuoteItem(quoteId, itemId) {
  return mutateQuoteItems(quoteId, () => ({ removal: itemId }))
}
