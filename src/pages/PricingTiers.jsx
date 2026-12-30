import { ProductSetEditor } from '../components/ProductSets'
import CorporateGroupEditor from '../components/CorporateGroupEditor'
import CorporateOptionsEditor from '../components/CorporateOptionsEditor'
import { validateOptions } from '../domain/corporateOptions'
import { useRole } from '../access'
import { checkCorporateCoverage } from '../corporateCoverage'
import { portalPublication, fixedPriceFromPublication, fixedPublicationFields, fixedAmountFields, canSetFixedAmount, publishedBasis } from '../domain/corporatePublication'
import { costCurrencies, costSignature, pricingSignature, publishRequest } from '../domain/corporatePublishPreview'
import { formatOcDateTime } from '../ocTime.js'
import { useState, useEffect, useMemo } from 'react'
import { useParams, Link } from 'react-router-dom'
import {
  doc, getDocFromServer, collection, getDocs, onSnapshot,
  addDoc, updateDoc, deleteDoc, orderBy, query, serverTimestamp,
} from 'firebase/firestore'
import { db, authHeader } from '../firebase'
import { AlertTriangle, X, BadgeCheck } from 'lucide-react'
import ConfirmDialog from '../components/ConfirmDialog'
import LoadingBar from '../components/LoadingBar'
import {
  usePricingGroups, DEFAULT_MARKUP,
  unitCostHKDAtQty, toolingCostHKD, totalUnitCostAtQty,
} from '../pricing'
import { costToHKD, hkdRateForCostCurrency, normalizeCostCurrency } from '../costCurrency'
import useConfiguredExchangeRates from '../hooks/useConfiguredExchangeRates'

export default function PricingTiers() {
  const { id } = useParams()
  return <PricingTiersEditor key={id} id={id} />
}

function PricingCoverage({ id }) {
  const [result, setResult] = useState(null)
  const [checking, setChecking] = useState(false)
  async function check() {
    setChecking(true)
    setResult(null)
    try { setResult(await checkCorporateCoverage(id)) }
    catch { setResult({ failed: true }) }
    finally { setChecking(false) }
  }
  return (
    <section className="card p-5 mb-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-sm text-ink-80">Portal pricing coverage</h2>
        <button type="button" className="btn-secondary text-xs" disabled={checking} onClick={check}>
          {checking ? 'Checking…' : result?.failed ? 'Retry' : result ? 'Refresh coverage' : 'Check coverage'}
        </button>
      </div>
      <div className="text-xs mt-2 text-ink-60" aria-live="polite">
        {result?.failed ? 'Coverage unavailable. Please retry.' : result ? result.visible ? <>
          <p className="text-sm font-medium text-ink">{result.fixed + result.automatic} of {result.visible} approved customer logins see a price · {result.enquiry} see “Enquire for pricing”</p>
          <p>{result.automatic} Automatic · {result.fixed} Fixed</p>
          {result.currency > 0 && <p className="text-amber-800">{result.currency} need a currency or exchange rate check.</p>}
        </> : 'No approved customer logins can see this card.' : 'Counts external customer logins that can see this product. Checking does not publish prices.'}
      </div>
    </section>
  )
}

function PricingTiersEditor({ id }) {
  const role = useRole()
  const [setNotice, showSetNotice] = useState('')
  const [product, setProduct]       = useState(null)
  const [components, setComponents] = useState([])
  const [tiers, setTiers]           = useState([])
  const { status: rateStatus, rates, retry: retryRates } = useConfiguredExchangeRates()
  const [loading, setLoading]       = useState(true)
  const [confirmDelete, setConfirmDelete] = useState(null)
  const { groups, loading: groupsLoading, error: groupError } = usePricingGroups()
  const [tiersReady, setTiersReady] = useState(false)
  const [loadFailure, setLoadFailure] = useState(false)

  // New tier form state
  const [newQty, setNewQty]         = useState('')
  const [newLeadTime, setNewLeadTime] = useState('')
  const [adding, setAdding]         = useState(false)

  // Publish state
  const [optionsDirty, setOptionsDirty] = useState(false)
  const [savingOptions, setSavingOptions] = useState(false)
  const [publishing, setPublishing] = useState(false)
  const [fixedEdit, setFixedEdit] = useState(null)
  const [publishMsg, setPublishMsg] = useState(null)

  useEffect(() => {
    getDocFromServer(doc(db, 'products', id)).then(s => {
      if (s.exists()) setProduct({ ...s.data(), id: s.id })
      else setLoadFailure(true)
    }).catch(() => setLoadFailure(true))
  }, [id])

  useEffect(() => {
    const fetchComponents = async () => {
      const cSnap = await getDocs(query(collection(db, 'products', id, 'components'), orderBy('sort_order')))
      const comps = await Promise.all(
        cSnap.docs.map(async cDoc => {
          const qSnap = await getDocs(collection(db, 'products', id, 'components', cDoc.id, 'supplier_quotes'))
          const quotes = qSnap.docs.map(q => ({ ...q.data(), id: q.id }))
          const preferred = quotes.find(q => q.is_preferred) || null
          return { ...cDoc.data(), id: cDoc.id, quotes, preferred_quote: preferred, has_quotes: quotes.length > 0 }
        })
      )
      setComponents(comps)
      setLoading(false)
    }
    fetchComponents().catch(() => { setLoadFailure(true); setLoading(false) })
  }, [id])

  useEffect(() => {
    const q = query(collection(db, 'products', id, 'pricing_tiers'), orderBy('quantity'))
    return onSnapshot(q, snap => {
      setTiers(snap.docs.map(d => ({ ...d.data(), id: d.id })))
      setTiersReady(true)
    }, () => setLoadFailure(true))
  }, [id])

  const referenceQty = tiers[0]?.quantity || 200
  const unitCostHKD = unitCostHKDAtQty(components, rates, referenceQty)
  const hasVolumeTiers = components.some(c => c.preferred_quote?.volume_tiers?.length > 0)
  const toolingHKD = toolingCostHKD(components, rates)
  const missingPreferred = components.some(c => !c.preferred_quote)
  const requiredCurrencies = useMemo(() => costCurrencies(components, referenceQty), [components, referenceQty])
  const unavailableCurrencies = requiredCurrencies.filter(code => hkdRateForCostCurrency(code, rates) == null)
  let rateBlock = ''
  if (unavailableCurrencies.length) {
    const required = unavailableCurrencies.map(code => code || 'a quote with no currency').join(', ')
    if (rateStatus === 'loading') rateBlock = `Loading exchange rates for ${required}…`
    else if (rateStatus === 'error') rateBlock = `Could not load exchange rates from Settings. Required for ${required}.`
    else if (rateStatus === 'missing') rateBlock = `No exchange rates have been configured in Settings. Required for ${required}.`
    else rateBlock = `No valid HKD exchange rate for ${required}. Check Settings and the supplier quote currencies.`
  }
  const pricedTiers = tiers.map(tier => ({ ...tier, costHKD: totalUnitCostAtQty(components, rates, tier.quantity) }))
  const invalidCost = missingPreferred || pricedTiers.some(tier => !Number.isFinite(tier.costHKD) || tier.costHKD <= 0)
  let optionBlock = ''
  try { validateOptions(product?.corporate_options ?? [], pricedTiers) }
  catch (e) { optionBlock = e.message }
  if (optionsDirty || savingOptions) optionBlock = 'Save or cancel your options before publishing base prices.'
  const badTiers = tiers.some(t => !Number.isSafeInteger(t.quantity) || t.quantity < 1 ||
    (t.production_lead_time_days != null && (!Number.isSafeInteger(t.production_lead_time_days) || t.production_lead_time_days < 0))) ||
    new Set(tiers.map(t => t.quantity)).size !== tiers.length
  const publishBlock = product?.set_costing_revision ? 'Internal set draft saved. Base pricing excludes set variations.'
    : !product || !tiersReady || groupsLoading ? 'Loading price details…'
    : groupError ? 'Could not load pricing groups. Reload to retry.'
    : badTiers ? 'Check quantities and lead times. Use one tier per quantity.'
    : optionBlock || rateBlock || (invalidCost ? 'Check the preferred supplier costs and currencies before publishing.' : '')
  const signature = useMemo(() => costSignature(tiers, components, groups, rates), [tiers, components, groups, rates])

  const published = product?.prices_published_at != null
  const fixed = fixedPriceFromPublication(product)?.tiers[0]
  const canFix = role === 'admin' && tiers.length === 1 && !!fixedPublicationFields(product, tiers[0])
  const canSetFixed = role === 'admin' && canSetFixedAmount(product, tiers)
  const tierKey = JSON.stringify(tiers.map(t => [t.id, t.quantity, t.production_lead_time_days, t.price_hkd]))
  const fixedDraft = fixedEdit?.value ?? (canFix ? tiers[0].price_hkd : '')
  const tierChanged = fixedEdit && tierKey !== fixedEdit.tierKey
  const validFixedDraft = !tierChanged && (fixedEdit
    ? !!fixedAmountFields(product, tiers, Number(fixedDraft)) : canFix)
  const version = product?.portal_group
  const versionLabel = version?.labels?.[version.ids?.indexOf(id)]
  const title = versionLabel ? `${version.title} · ${versionLabel}` : product?.name

  async function enableFixed() {
    if (!canSetFixed || publishing || optionsDirty || savingOptions) return
    const tier = tiers[0]
    if (!validFixedDraft) return
    const amount = Number(fixedDraft)
    if (!window.confirm(`Use HKD ${amount} at ${tier.quantity} for ${title}? This sets one fixed price for all approved buyers. Their currency conversion still applies. Saved quotes, PIs and invoices stay unchanged.`)) return
    if (fixedEdit) await submitPublication('set-fixed', amount)
    else await submitPublication('fixed')
  }
  const stale = useMemo(() => {
    if (!published || !product.prices_signature) return true
    try {
      // Earlier publishes stored all configured rates, including unused currencies.
      return pricingSignature(JSON.parse(product.prices_signature), requiredCurrencies) !== signature
    } catch {
      return true
    }
  }, [published, product?.prices_signature, requiredCurrencies, signature])

  async function handleAddTier(e) {
    e.preventDefault()
    if (!newQty) return
    setAdding(true)
    try {
      await addDoc(collection(db, 'products', id, 'pricing_tiers'), {
        quantity: Number(newQty),
        production_lead_time_days: newLeadTime ? Number(newLeadTime) : null,
        createdAt: serverTimestamp(),
      })
      setNewQty('')
      setNewLeadTime('')
    } finally {
      setAdding(false)
    }
  }

  async function handleLeadTimeChange(tierId, value) {
    await updateDoc(doc(db, 'products', id, 'pricing_tiers', tierId), {
      production_lead_time_days: value ? Number(value) : null,
    })
  }

  async function handleDelete(tier) {
    await deleteDoc(doc(db, 'products', id, 'pricing_tiers', tier.id))
    setConfirmDelete(null)
  }

  async function submitPublication(mode, amount, request) {
    setPublishing(true)
    setPublishMsg(null)
    try {
      const response = await fetch('/api/publish-corporate-price', {
        method: 'POST', headers: { ...await authHeader(), 'Content-Type': 'application/json' },
        body: JSON.stringify(request || publishRequest(mode, product, tiers, components, groups, rates, amount)),
      })
      const result = await response.json()
      if (!response.ok || !result.published) {
        setPublishMsg('Error: ' + (result.error || 'Reload and check prices before retrying.'))
        return
      }
      const saved = await getDocFromServer(doc(db, 'products', id))
      if (!saved.exists()) throw Error()
      setProduct({ ...saved.data(), id })
      setFixedEdit(null)
      showSetNotice('')
      setPublishMsg('Published to the portal. Saved quotations, PIs and invoices are unchanged.')
    } catch {
      setPublishMsg('Error: Could not confirm the publication. Reload and check prices before retrying.')
    } finally {
      setPublishing(false)
    }
  }

  async function publish() {
    if (publishing || !tiers.length || publishBlock || fixedEdit) return
    if (fixed && (role !== 'admin' || !window.confirm(`Switch ${title} from fixed HKD ${fixed.price_hkd} at ${fixed.quantity} to the cost-based prices shown above? All buyers will use their own markups. Saved documents stay unchanged.`))) return
    await submitPublication(fixed ? 'switch' : 'cost')
  }

  if (loadFailure) return <p className="p-5" role="alert">Could not load the product or its pricing. Reload to retry.</p>
  if (loading) return <LoadingBar />

  // Groups (plus an implicit Default) used for the price preview columns.
  const previewGroups = [
    ...groups.map(g => ({ id: g.id, name: g.name, markup: Number(g.markup) })),
    { id: '__default', name: 'Default', markup: DEFAULT_MARKUP },
  ]

  return (
    <div className={'p-4 md:p-6 min-w-0 '+(product?.set_costing_revision?'max-w-5xl':'max-w-3xl')}>
      <Link to={`/products/${id}`} className="text-sm text-brand-600 hover:underline">← {product?.name}</Link>
      <h1 className="text-2xl text-ink mt-1 mb-6">Pricing</h1>

      {setNotice && <p role="status" className="mb-2 text-sm">{setNotice}</p>}
      {role === 'admin' && product && tiersReady && rateStatus !== 'loading' && (components.length > 0 || product.set_costing_revision) &&
        <ProductSetEditor key={id + (product.set_costing_revision || JSON.stringify(product.corporate_options))} product={product} parts={components}
          groups={groups} publishDisabled={groupsLoading || groupError || rateStatus==='error'}
          onPublish={request=>submitPublication('sets',null,request)} publishMessage={publishMsg}
          rates={rates} tiers={tiers} disabled={publishing || savingOptions || optionsDirty}
          onSaved={revision=>{
            setPublishMsg(null)
            setProduct(p=>({...p,set_costing_revision:revision}))
            showSetNotice(revision ? 'Draft saved. Portal prices unchanged.' : 'Draft removed.')
          }} />}
      {product?.set_costing_revision && <h2 className="mb-3 text-ink">Base product · separate from set drafts</h2>}
      {product && <div className="card p-5 mb-4">
        <h2 className="text-sm text-ink-80">Portal pricing · {portalPublication(product)?.variants ? 'Set variations' : fixed ? 'Fixed' : publishedBasis(product) ? 'Automatic' : 'Enquire for pricing'}</h2>
        <p className="text-xs text-ink-60 mt-2">{fixed
          ? `HKD ${fixed.price_hkd} at ${fixed.quantity} for every buyer, converted to their currency.`
          : 'Automatic prices use the last published cost and each buyer’s current markup.'}</p>
        <p className="text-xs text-ink-60">Changing the catalogue leaves saved quotations, PIs and invoices unchanged.</p>
      </div>}
      {role === 'admin' && product && <PricingCoverage key={product.prices_published_at?.valueOf()} id={id} />}
      {/* Cost Summary */}
      <div className="card p-5 mb-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-sm text-ink-80">Cost Breakdown (from preferred suppliers)</h2>
          {hasVolumeTiers && <span className="text-xs bg-brand-50 text-brand-700 px-2 py-0.5 rounded-full font-medium">Volume pricing active</span>}
        </div>

        {components.length === 0 ? (
          <p className="text-sm text-ink-60">No components yet — <Link to={`/products/${id}`} className="text-brand-600 hover:underline">add components</Link> first.</p>
        ) : (
          <>
            <div className="divide-y divide-warm-grey mb-4">
              {components.map(c => {
                const q = c.preferred_quote
                const qty = Number(c.qty_per_product) || 1
                const baseCostHKD = q?.unit_cost != null ? costToHKD(q.unit_cost, q.unit_cost_currency, rates) : null
                const costHKD = baseCostHKD == null ? null : baseCostHKD * qty
                return (
                  <div key={c.id} className="py-2.5 flex items-center justify-between gap-4">
                    <div className="min-w-0">
                      <p className="text-sm text-ink">
                        {c.name}
                        {qty > 1 && <span className="ml-1.5 text-xs font-semibold text-brand-600 bg-brand-50 px-1.5 py-0.5 rounded-none">×{c.qty_per_product}</span>}
                      </p>
                      {q ? (
                        <p className="text-xs text-ink-60">
                          {q.supplier_name} · {q.unit_cost} {q.unit_cost_currency}{qty > 1 ? ` × ${c.qty_per_product}` : ''}
                          {q.volume_tiers?.length > 0 && <span className="ml-1.5 text-brand-500">· {q.volume_tiers.length} volume tier{q.volume_tiers.length > 1 ? 's' : ''}</span>}
                        </p>
                      ) : c.has_quotes ? (
                        <Link to={`/products/${id}/components/${c.id}`} className="text-xs text-orange-500 hover:underline">
                          <AlertTriangle size={12} className="inline align-[-2px] mr-1" />Has quotes but no preferred set — click to fix
                        </Link>
                      ) : (
                        <Link to={`/products/${id}/components/${c.id}`} className="text-xs text-red-400 hover:underline">
                          <X size={12} className="inline align-[-2px] mr-1" />No supplier quotes yet — click to add
                        </Link>
                      )}
                    </div>
                    <p className="text-sm font-medium text-ink shrink-0">{costHKD != null ? `HKD ${costHKD.toFixed(2)}` : `Rate unavailable (${normalizeCostCurrency(q?.unit_cost_currency) || 'currency'})`}</p>
                  </div>
                )
              })}
            </div>

            {toolingHKD != null && toolingHKD > 0 && (
              <div className="flex items-center justify-between py-2.5 border-t border-warm-grey">
                <div>
                  <p className="text-sm text-ink">Tooling / Sample Cost</p>
                  <p className="text-xs text-ink-60">One-time — amortised per tier quantity</p>
                </div>
                <p className="text-sm font-medium text-ink">HKD {toolingHKD.toFixed(2)}</p>
              </div>
            )}
            <div className="flex items-center justify-between pt-3 border-t border-warm-grey">
              <p className="text-sm font-semibold text-ink-80">Recurring Unit Cost</p>
              <p className="text-lg font-bold text-ink">{unitCostHKD != null ? `HKD ${unitCostHKD.toFixed(2)}` : 'Rate unavailable'}</p>
            </div>

            <div className="mt-3 text-xs text-ink-60">
              Rates used: {Object.entries(rates).filter(([k]) => k !== 'HKD').map(([k, v]) => `${k}→HKD ${v}`).join(' · ') || 'HKD only'}
              {' · '}<Link to="/settings" className="text-brand-500 hover:underline">Update in Settings</Link>
            </div>
          </>
        )}
      </div>

      {missingPreferred && (
        <div className="bg-orange-50 border border-orange-200 rounded-none px-4 py-3 mb-4 text-sm text-orange-700">
          <AlertTriangle size={13} className="inline align-[-2px] mr-1" />Some components have no preferred supplier. The cost breakdown is incomplete.
        </div>
      )}

      {publishBlock && !product?.set_costing_revision && (
        <div role="status" className="bg-amber-50 border border-amber-200 rounded-none px-4 py-3 mb-4 text-sm text-amber-800">
          <AlertTriangle size={13} className="inline align-[-2px] mr-1" />{publishBlock} Cost-based publishing is paused.
          {rateBlock && rateStatus !== 'loading' && (
            <button type="button" className="ml-2 underline" onClick={retryRates}>Retry rates</button>
          )}
        </div>
      )}

      {/* Quantity Tiers — qty + lead time only; price is derived from cost × markup */}
      <div className="card p-5 mb-6">
        <h2 className="text-sm text-ink-80 mb-1">Quantity Tiers</h2>
        <p className="text-xs text-ink-60 mb-4">Set the order-quantity breakpoints. Customer prices are computed from the all-in cost at each quantity multiplied by the customer's pricing-group markup.</p>

        {tiers.length === 0 ? (
          <p className="text-sm text-ink-60 text-center py-4">No tiers yet — add your first quantity breakpoint below.</p>
        ) : (
          <div className="overflow-x-auto -mx-5 px-5">
            <table className="text-sm border-separate border-spacing-0 w-full" style={{ minWidth: '520px' }}>
              <thead>
                <tr className="text-xs text-ink-60 uppercase tracking-wide">
                  <th className="text-left pb-3 pr-4 font-semibold text-ink-70 whitespace-nowrap">Qty</th>
                  <th className="text-right pb-3 px-4 font-semibold border-l border-warm-grey whitespace-nowrap">Unit Cost<br/><span className="text-platinum font-normal normal-case tracking-normal">{hasVolumeTiers ? 'at qty' : '(HKD)'}</span></th>
                  <th className="text-right pb-3 px-4 font-semibold border-l border-warm-grey whitespace-nowrap">Tooling<br/><span className="text-platinum font-normal normal-case tracking-normal">/unit</span></th>
                  <th className="text-right pb-3 px-4 font-semibold border-l border-warm-grey whitespace-nowrap">All-in Cost<br/><span className="text-platinum font-normal normal-case tracking-normal">(HKD)</span></th>
                  <th className="text-right pb-3 px-4 font-semibold border-l border-warm-grey whitespace-nowrap">Lead Time<br/><span className="text-platinum font-normal normal-case tracking-normal">(days)</span></th>
                  <th className="pb-3 pl-3 border-l border-warm-grey"></th>
                </tr>
                <tr><td colSpan={6} className="pb-1"><div className="border-b border-warm-grey" /></td></tr>
              </thead>
              <tbody>
                {pricedTiers.map((tier, idx) => {
                  const tierUnitCost = unitCostHKDAtQty(components, rates, tier.quantity)
                  const toolingPerUnit = toolingHKD == null ? null : toolingHKD / tier.quantity
                  const allInCost = tier.costHKD
                  const rowBg = idx % 2 === 0 ? 'bg-white' : 'bg-ivory'
                  return (
                    <tr key={tier.id} className={rowBg}>
                      <td className="py-3 pr-4 font-bold text-ink whitespace-nowrap">{tier.quantity.toLocaleString()}</td>
                      <td className="py-3 px-4 text-right text-ink-70 border-l border-warm-grey whitespace-nowrap">
                        {tierUnitCost == null ? '—' : tierUnitCost.toFixed(2)}
                        {hasVolumeTiers && tierUnitCost != null && tierUnitCost !== unitCostHKD && (
                          <span className="block text-xs text-brand-500">vol. price</span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right text-ink-60 text-xs border-l border-warm-grey whitespace-nowrap">{toolingPerUnit != null && toolingPerUnit > 0 ? `+${toolingPerUnit.toFixed(2)}` : '—'}</td>
                      <td className="py-3 px-4 text-right font-semibold text-ink border-l border-warm-grey whitespace-nowrap">{allInCost == null ? '—' : allInCost.toFixed(2)}</td>
                      <td className="py-3 px-4 text-right border-l border-warm-grey">
                        <input type="number" className="input text-right w-20 py-1 text-sm" defaultValue={tier.production_lead_time_days ?? ''} placeholder="—"
                          onBlur={e => handleLeadTimeChange(tier.id, e.target.value)} />
                      </td>
                      <td className="py-3 pl-3 text-right border-l border-warm-grey">
                        <button type="button" onClick={() => setConfirmDelete(tier)} className="text-red-300 hover:text-red-500 transition-colors"><X size={14} /></button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}

        <form onSubmit={handleAddTier} className="flex gap-2 mt-4 pt-4 border-t border-warm-grey flex-wrap">
          <div>
            <p className="text-xs text-ink-60 mb-1">Quantity *</p>
            <input type="number" min="1" placeholder="e.g. 200" className="input w-28 py-1.5 text-sm" value={newQty} onChange={e => setNewQty(e.target.value)} required />
          </div>
          <div>
            <p className="text-xs text-ink-60 mb-1">Lead Time (days)</p>
            <input type="number" min="0" placeholder="e.g. 30" className="input w-28 py-1.5 text-sm" value={newLeadTime} onChange={e => setNewLeadTime(e.target.value)} />
          </div>
          <div className="flex items-end">
            <button type="submit" className="btn-primary py-1.5 text-sm" disabled={adding}>{adding ? 'Adding…' : '+ Add Tier'}</button>
          </div>
        </form>
      </div>

      {role === 'admin' && product && <CorporateGroupEditor product={product}
        onSaved={group => setProduct(p => ({ ...p, portal_group: group }))} />}
      {product && !product.set_costing_revision && !fixed && <CorporateOptionsEditor product={product} busy={publishing || savingOptions}
        onBusy={setSavingOptions} onDirty={setOptionsDirty}
        onSaved={options => setProduct(p => ({ ...p, corporate_options: options }))} />}

      {/* Fixed is a product price, independent of account markups. */}
      {!product?.set_costing_revision && (canSetFixed || fixed || fixedEdit) && (
        <section className="card p-5 mb-6">
          <h2 className="text-sm text-ink-80">{fixed ? 'Fixed price active' : 'Fixed price'}</h2>
          {fixed && <p className="mt-2">{title} · HKD {fixed.price_hkd} at {fixed.quantity}</p>}
          {(canSetFixed || fixedEdit) && <details open={canFix || !!fixedEdit} className="mt-2">
            <summary className="text-sm text-brand-600 cursor-pointer">{fixed ? 'Change fixed price' : 'Set one price for all buyers'}</summary>
            <p className="text-xs text-ink-60 mt-2">Replaces the portal price for this version. Buyer markups do not apply.</p>
            <div className="flex flex-wrap gap-3 items-end mt-3">
              <label className="text-xs text-ink-70">HKD per unit {canSetFixed && !tierChanged && `at ${tiers[0].quantity}`}
                <input type="number" className="input block w-36 mt-1" min="0.01" step="0.01"
                  aria-label="Fixed HKD price" disabled={publishing || !!tierChanged} placeholder="0.00" value={fixedDraft}
                  onChange={e => setFixedEdit({ value: e.target.value, tierKey })} />
              </label>
              <button type="button" className="btn-secondary text-sm"
                disabled={publishing || optionsDirty || savingOptions || !canSetFixed || !validFixedDraft}
                onClick={enableFixed}>{fixed ? 'Update fixed price' : 'Use fixed price'}</button>
              {fixedEdit && <button type="button" className="text-sm text-brand-600" disabled={publishing} onClick={() => setFixedEdit(null)}>Cancel</button>}
            </div>
            {fixedEdit && !validFixedDraft && <p role="alert" className="mt-2 text-xs text-red-500">{tierChanged ? 'The tier changed. Cancel this amount and review the new quantity.' : 'Use a positive HKD amount with up to two decimal places.'}</p>}
          </details>}
        </section>
      )}

      {!product?.set_costing_revision && tiers.length > 0 && !invalidCost && (
        <div className="card p-5 mb-6">
          <h2 className="text-sm text-ink-80 mb-1">{fixed ? 'Preview if switched to Automatic (HKD)' : 'Automatic price preview (HKD)'}</h2>
          <p className="text-xs text-ink-60 mb-4">
            Automatic pricing rounds up the cost multiplied by the current account or group markup. Account overrides take priority.
          </p>
          <div className="overflow-x-auto -mx-5 px-5">
            <table className="text-sm border-separate border-spacing-0" style={{ minWidth: '420px' }}>
              <thead>
                <tr className="text-xs text-ink-60 uppercase tracking-wide">
                  <th className="text-left pb-3 pr-4 font-semibold text-ink-70 whitespace-nowrap">Qty</th>
                  {previewGroups.map(g => (
                    <th key={g.id} className="text-right pb-3 px-4 font-semibold border-l border-warm-grey whitespace-nowrap">
                      {g.name}<br/><span className="text-platinum font-normal normal-case tracking-normal">{g.markup.toFixed(2)}×</span>
                    </th>
                  ))}
                </tr>
                <tr><td colSpan={previewGroups.length + 1} className="pb-1"><div className="border-b border-warm-grey" /></td></tr>
              </thead>
              <tbody>
                {pricedTiers.map((tier, idx) => {
                  const allIn = tier.costHKD
                  const rowBg = idx % 2 === 0 ? 'bg-white' : 'bg-ivory'
                  return (
                    <tr key={tier.id} className={rowBg}>
                      <td className="py-3 pr-4 font-bold text-ink whitespace-nowrap">{tier.quantity.toLocaleString()}</td>
                      {previewGroups.map(g => (
                        <td key={g.id} className="py-3 px-4 text-right text-ink border-l border-warm-grey whitespace-nowrap">{allIn == null ? '—' : Math.ceil(allIn * g.markup).toLocaleString()}</td>
                      ))}
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Publish */}
      {!product?.set_costing_revision && <div className="card p-5 mb-6">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div>
            <h2 className="text-sm text-ink-80">Automatic pricing</h2>
            <p className="text-xs text-ink-60 mt-0.5">
              {fixed ? 'Only an administrator can switch the fixed price to Automatic.'
                : !published ? 'No published price yet.'
                : publishBlock ? `Last published prices are kept · ${formatOcDateTime(product.prices_published_at)}`
                : stale ? 'Costs, rates, tiers or markups changed since the last publish.'
                : `Up to date · last published ${formatOcDateTime(product.prices_published_at)}`}
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {published && !stale && !publishBlock && <span className="inline-flex items-center gap-1 text-xs text-green-600"><BadgeCheck size={14} /> Up to date</span>}
            {stale && published && !fixed && !publishBlock && <span className="text-xs text-amber-600">Out of date</span>}
            <button onClick={publish} disabled={publishing || !!fixedEdit || !tiers.length || !!publishBlock || (!!fixed && role !== 'admin')} className="btn-primary text-sm">
              {publishing ? 'Publishing…' : fixed ? 'Switch to Automatic' : stale ? 'Publish prices' : 'Re-publish'}
            </button>
          </div>
        </div>
        <p className="text-xs mt-3 text-ink-60">{fixedEdit ? 'Save or cancel the fixed amount before publishing Automatic prices.' : 'Publishing updates current and future buyers. Account markups stay unchanged.'}</p>
        {publishMsg && <p className={`text-xs mt-3 ${publishMsg.startsWith('Error') ? 'text-red-500' : 'text-green-600'}`}>{publishMsg}</p>}
      </div>}

      {confirmDelete && (
        <ConfirmDialog
          message={`Remove the ${confirmDelete.quantity.toLocaleString()} pcs tier?`}
          onConfirm={() => handleDelete(confirmDelete)}
          onCancel={() => setConfirmDelete(null)}
        />
      )}
    </div>
  )
}
