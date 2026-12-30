import { DEFAULT_MARKUP, effectiveMarkup } from '../pricingCore.js'
import { pricingSignature } from './corporatePublishPreview.js'
import { normalizeCostCurrency } from '../costCurrency.js'
import { reviewSets } from './setCosting.js'

const kind = 'corporate-sets-v1'
const whole = n => Number.isSafeInteger(n) && n > 0
const money = n => Number.isFinite(n) && n > 0 && Number.isSafeInteger(Math.trunc(n * 100)) && /^\d+(\.\d{1,2})?$/.test(String(n))
const validLead = n => n === null || (Number.isSafeInteger(n) && n >= 0)
const sell = (tier, markup) => tier.fixed_hkd ?? Math.ceil(Number((tier.costHKD * markup).toFixed(8)))

export function withSetTerms(draft, tiers) {
  return {...draft, variants:draft.variants.map(v => v.terms != null ? v : {...v,
    mode:v.mode ?? 'automatic', terms:draft.quantities.map(quantity=>({
      quantity, fixed_hkd:null, lead_time_days:tiers.find(t=>t.quantity===quantity)?.production_lead_time_days ?? null,
    })),
  })}
}

export function setTerms(recipe, quantity) {
  return recipe.terms?.find(t => t.quantity === quantity) ?? { quantity, lead_time_days:null, fixed_hkd:null }
}

// Attach terms by order size, never by column position. Older recipes need no migration.
export function pricedSets(draft, parts, rates) {
  return reviewSets(draft, parts, rates).map((row,i) => {
    const recipe = draft.variants[i]
    const mode = recipe.mode ?? 'automatic'
    if (!['automatic','fixed'].includes(mode)) throw Error('Choose Automatic or Fixed for each set.')
    if (recipe.terms != null && (!Array.isArray(recipe.terms) || recipe.terms.length !== draft.quantities.length ||
        draft.quantities.some(q => !recipe.terms.some(t => t.quantity === q)))) throw Error('Check each quantity’s selling terms.')
    return { label:row.label, mode, tiers:row.prices.map(p => {
      const {lead_time_days, fixed_hkd} = setTerms(recipe,p.sets)
      if (!validLead(lead_time_days)) throw Error(row.label + ' · Enter whole lead days or leave blank.')
      if (mode === 'fixed' && !money(fixed_hkd)) throw Error(row.label + ' · Enter a positive HKD price with up to two decimals for each tier.')
      return {quantity:p.sets, costHKD:p.costHKD, estimated:p.estimated, lead_time_days,
        fixed_hkd:mode === 'fixed' ? fixed_hkd : null}
    }) }
  })
}

async function digest(value) {
  const bytes = new TextEncoder().encode(pricingSignature(value, value.currencies || []))
  const hash = await crypto.subtle.digest('SHA-256', bytes)
  return Array.from(new Uint8Array(hash), b => b.toString(16).padStart(2,'0')).join('')
}

// Compare the actual pinned quotes (including non-preferred cartons), even if
// a changed break happens to leave the rounded selling price unchanged.
export async function setPublicationPreview(product, draft, parts, rates, groups) {
  if (!draft?.revision || draft.revision !== product.set_costing_revision) throw Error('Reload the saved set draft.')
  if (!Array.isArray(groups) || groups.some(g => !g?.id || !(Number(g.markup)>0) || !Number.isFinite(Number(g.markup))) ||
      new Set(groups.map(g => g.id)).size !== groups.length) throw Error('Check pricing groups in Settings.')
  const variants = pricedSets(draft, parts, rates)
  const used = new Set()
  const sources = draft.variants.map(v => v.lines.map(line => {
    const q = parts.find(p=>p.id === line.part)?.quotes.find(q=>q.id === line.quote)
    if (!q || (q.moq != null && (!Number.isFinite(Number(q.moq)) || Number(q.moq)<0))) throw Error('Check the supplier quote and minimum.')
    used.add(normalizeCostCurrency(q.unit_cost_currency))
    if (Number(q.tooling_sample_cost)) used.add(normalizeCostCurrency(q.tooling_sample_cost_currency))
    return [line.part,line.qty,line.quote,q.supplier_id,q.moq,q.unit_cost,q.unit_cost_currency,
      q.volume_tiers?.map(t=>[t.min_qty,t.unit_cost]),q.tooling_sample_cost,q.tooling_sample_cost_currency]
  }))
  const source = await digest({ sources, variants, revision:draft.revision,
    bom:parts.map(p=>[p.id,p.qty_per_product]).sort(([a],[b])=>a<b?-1:a>b?1:0),
    groups:groups.map(g=>[g.id,g.markup]), rates, currencies:[...used].sort() })
  const snapshot = { kind, product_id:product.id, source, variants }
  const prices_signature = JSON.stringify(snapshot)
  const pricing_summary = variants.flatMap(v=>v.tiers.map(t=>({
    variation:v.label, quantity:t.quantity, price_hkd:sell(t,DEFAULT_MARKUP),
  })))
  if (!pricing_summary.every(t=>money(t.price_hkd))) throw Error('Check the calculated selling prices.')
  const stamp = product.prices_published_at
  const expected = await digest({ snapshot, previous:product.prices_signature, summary:product.pricing_summary,
    stamp: stamp ? [stamp.seconds,stamp.nanoseconds] : null, name:product.name,
    options:product.corporate_options, group:product.portal_group })
  return { fields:{prices_signature, pricing_summary}, estimated:variants.some(v=>v.tiers.some(t=>t.estimated)),
    request:{mode:'sets',id:product.id,expected} }
}

export function readSetPublication(product, snapshot) {
  if (snapshot?.kind !== kind || !product.id || snapshot.product_id !== product.id ||
      !/^[0-9a-f]{64}$/.test(snapshot.source) || !Array.isArray(snapshot.variants) ||
      !snapshot.variants.length || snapshot.variants.length > 12 || !Array.isArray(product.pricing_summary)) return null
  const variants = snapshot.variants
  const names = new Set()
  let index = 0
  for (const v of variants) {
    if (typeof v?.label !== 'string' || !v.label.trim() || v.label.length>60 || names.has(v.label.toLowerCase()) ||
        !['fixed','automatic'].includes(v.mode) || !Array.isArray(v.tiers) ||
        !v.tiers.length || v.tiers.length>30 || v.tiers.length !== variants[0].tiers.length) return null
    names.add(v.label.toLowerCase())
    for (const [i,t] of v.tiers.entries()) {
      const s = product.pricing_summary[index++]
      if (!whole(t?.quantity) || (i && v.tiers[i-1].quantity >= t.quantity) || t.quantity !== variants[0].tiers[i].quantity ||
          !(t.costHKD>0) || !Number.isFinite(t.costHKD) || !validLead(t.lead_time_days) ||
          (v.mode==='fixed' ? !money(t.fixed_hkd) : t.fixed_hkd !== null) ||
          s?.variation !== v.label || s.quantity !== t.quantity || s.price_hkd !== sell(t,DEFAULT_MARKUP)) return null
    }
  }
  if (index !== product.pricing_summary.length) return null
  return {mode:variants.every(v=>v.mode==='fixed') ? 'fixed' : 'automatic', variants}
}

// The only set fields crossing the customer boundary.
export function buyerSets(variants, account, groups) {
  if (!Array.isArray(groups) && variants.some(v=>v.mode==='automatic')) return null
  const markup = effectiveMarkup(account,groups || [])
  const options = variants.map(v=>({pattern:v.label,packaging:'set',
    tiers:v.tiers.map(t=>({quantity:t.quantity,price_hkd:sell(t,markup),lead_time_days:t.lead_time_days}))}))
  if (options.some(o=>o.tiers.some(t=>!money(t.price_hkd)))) return null
  return {tiers:options[0].tiers,options}
}
