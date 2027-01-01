import { RateNotice, usePortalRates } from './PortalRates'
import { setAmount } from '../domain/setSelection'
import { useEnquiryAvailability } from '../hooks/useCustomerAvailability'
import { positiveWhole, quantityIssue, rangeOrderMode, remainingStock } from '../domain/enquiryQuantity'
import { resolveRangeSelection } from '../domain/customerRangeSelection'
import { useCustomerCatalogue } from '../hooks/useCustomerCatalogue'
import { loadCustomerCatalogue } from '../customerCatalogueApi'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { collection, doc } from 'firebase/firestore'
import { db, auth } from '../firebase'
import { Gem, Package, Trash2, ClipboardList, CheckCircle2, Plus, Minus } from 'lucide-react'
import { useCart, designGroupKey, formatGroupKey, formatCodeOf, designNumberOf } from './store'
import { useFormatMoq } from '../formatMoq'
import { RANGE_FORMAT_CODES } from '../constants'
import { convertFromUSD, fmtMoney } from '../currency'
import {crystalEnquirySnapshot,CRYSTAL_UNITS} from '../domain/crystalProducts'
import {validateCrystalEnquirySelections,uploadEnquiryDrawing} from '../crystalEnquiries'
import SwatchPhoto from '../components/SwatchPhoto'
import {fabricEnquirySnapshot,FABRIC_ROUTE} from '../domain/crystalFabric'
import { notifyEmail } from '../notify'

const FORMAT_LABEL = Object.fromEntries(RANGE_FORMAT_CODES.map(f => [f.code, f.label]))

export default function EnquiryPage({ profile }) {
  const cart = useCart()
  const { moq: formatMoqMap, labels: formatLabels } = useFormatMoq()
  const cur = profile?.base_currency || 'USD'
  const [drawing,setDrawing]=useState(null)
  const [drawingId,setDrawingId]=useState(()=>crypto.randomUUID())
  const [enquiryId]=useState(()=>doc(collection(db,'enquiries')).id)
  const [message, setMessage] = useState('')
  const [sending, setSending] = useState(false)
  const [sent, setSent] = useState(false)
  const [error, setError] = useState('')
  const saved = cart?.items || []
  const hasRange = saved.some(i => i.type === 'figurine')
  const range = useCustomerCatalogue(profile, null, true, hasRange)
  const items = saved.map(i => i.type === 'figurine' ? resolveRangeSelection(i, range.data?.products || []) : i)
    .filter(Boolean)
  const fx = usePortalRates(profile, {
    range: items.some(i => i.type === 'figurine' && i.customer_price_usd != null),
    gifts: items.some(i => i.type === 'corporate' && i.set_tiers?.length),
  })
  const { rates } = fx
  const unavailable = saved.filter(i => !items.some(current => current.key === i.key))

  const rangeLines = items.filter(i => i.type === 'figurine')
  const stock = useEnquiryAvailability(rangeLines.filter(i => ['stock', ''].includes(rangeOrderMode(i))).map(i => i.id))
  const needsReview = rangeLines.some(i => quantityIssue(i, stock.values[i.id], rangeLines))
  const isConcept = i => i.status === 'concept'

  // Unit price (customer currency, account WS factor applied) for figurine lines.
  // Concept items keep their indicative unit price on display, but never
  // contribute to the line/grand total — they're not tooled or orderable yet,
  // just an estimate of interest.
  const setPrice = i => i.type==='corporate' && i.set_tiers ? setAmount(i.set_tiers,i.qty,profile,rates) : null
  const unitPrice = i => setPrice(i) ? setPrice(i).unit_price : (i.type === 'figurine' && i.customer_price_usd != null)
    ? convertFromUSD(i.customer_price_usd, profile, rates) : null
  const lineTotal = i => { if (setPrice(i)) return setPrice(i).line_total; if (isConcept(i)) return null; const u = unitPrice(i); return u == null ? null : u * (Number(i.qty) || 1) }
  const total = items.reduce((s, i) => s + (lineTotal(i) || 0), 0)
  const hasIndicative = items.some(i => !isConcept(i) && unitPrice(i) == null)
  const hasConcept = items.some(isConcept)
  const swatchOnly = items.length > 0 && items.every(i => lineTotal(i)==null)

  // MOQ is a per-design (metal-part) minimum. All plating/colour variations AND
  // formats (freestand, music box, bible…) that share the same design number
  // count toward it together, so aggregate pieces by design group. Concept
  // lines are an interest estimate, not a real order — excluded so they can
  // never silently help a real order reach a manufacturing minimum.
  const designPcs = items.filter(i => i.type !== 'figurine' || rangeOrderMode(i) === 'mto').reduce((m, i) => {
    const k = designGroupKey(i)
    m[k] = (m[k] || 0) + Math.max(1, Number(i.qty) || 1)
    return m
  }, {})

  // Second MOQ floor: the format base component (music box, bible…) pools across
  // every design sharing that format. Minimums come from admin Settings.
  const formatPcs = items.filter(i => i.type !== 'figurine' || rangeOrderMode(i) === 'mto').reduce((m, i) => {
    const k = formatGroupKey(i)
    m[k] = (m[k] || 0) + Math.max(1, Number(i.qty) || 1)
    return m
  }, {})

  async function submit() {
    if (!fx.ready || !items.length || needsReview || sending) return
    setSending(true); setError('')
    const ownerUid = cart.uid
    function checkDraftOwner() {
      if (!ownerUid || auth.currentUser?.uid !== ownerUid) throw Error('Your account changed. Reopen My Enquiry before sending.')
    }
    try {
      checkDraftOwner()
      if (hasRange) {
        const fresh = await loadCustomerCatalogue(null, true)
        if (unavailable.length || items.some(i => {
          if (i.type !== 'figurine') return false
          const live = resolveRangeSelection(i, fresh.products)
          return !live || live.customer_price_usd !== i.customer_price_usd || live.status !== i.status || live.pcs_per_carton !== i.pcs_per_carton
        })) {
          range.retry()
          throw Error('A Range design or price changed. Please review your enquiry before sending.')
        }
      }
      await validateCrystalEnquirySelections(items)
      checkDraftOwner()
      const attachments=drawing?[await uploadEnquiryDrawing(enquiryId,drawing,drawingId,ownerUid)]:[]
      checkDraftOwner()
      const enquiry = {
        attachments,
        uid: ownerUid,
        company_name: profile?.company_name || '',
        contact_name: profile?.contact_name || '',
        email: profile?.email || auth.currentUser?.email || '',
        base_currency: cur,
        items: items.map(i => ({
          type: i.type, id: i.id, name: i.name || '', code: i.code || '', design_no: i.design_no || '', format_code: i.format_code || '',
          image: i.image || '', qty: Number(i.qty) || 1, note: i.note || '',
          finish: i.finish || '', color: i.color || '', color_name: i.color_name || '',
          ...(i.type === 'corporate' && i.option_key ? { option_key: i.option_key } : {}),
          ...(i.type === 'crystal_component' ? crystalEnquirySnapshot(i) : {}),
          ...(i.type === 'crystal_fabric' ? fabricEnquirySnapshot(i) : {}),
          ...(i.type === 'swatch_sample' && i.swatch_sample_id ? { swatch_sample_id:i.swatch_sample_id, swatch_revision:i.swatch_revision || null } : {}),
          customer_price_usd: i.customer_price_usd ?? null,
          ...(i.type === 'figurine' ? { order_mode: rangeOrderMode(i), finish_sku: i.finish_sku || '', variant_index: i.variant_index ?? null } : {}),
          pcs_per_carton: Number(i.pcs_per_carton) || 0,
          cartons: i.type === 'figurine' && rangeOrderMode(i) !== 'mto' ? 0 : Number(i.cartons) || 0,
          moq: Number(i.moq) || 0,
          status: i.status || '',   // 'concept' = interest estimate, not an order line
          unit_price: unitPrice(i), line_total: lineTotal(i),
        })),
        currency: cur,
        estimated_total: swatchOnly ? null : total,
        message,
        status: 'new',
      }
      const token = await auth.currentUser.getIdToken()
      checkDraftOwner()
      const response = await fetch('/api/customer-enquiry', {
        method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
        body: JSON.stringify({enquiryId, enquiry}),
      })
      const result = await response.json()
      if (!response.ok || result.enquiryId !== enquiryId) {
        if (response.status === 409) { stock.retry(); range.retry() }
        throw Error(result.error || 'Could not send your enquiry. Please try again.')
      }
      if (result.created && auth.currentUser?.uid === ownerUid) notifyEmail('enquiry', {
        company_name: profile?.company_name || '',
        contact_name: profile?.contact_name || '',
        currency: cur,
        estimated_total: swatchOnly ? null : total,
        items: items.map(i => ({ name: i.name || i.code || '', qty: Number(i.qty) || 1 })),
      })
      cart.clear()
      setSent(true)
    } catch (e) {
      setError(e.message || 'Could not send your enquiry. Please try again.')
    } finally {
      setSending(false)
    }
  }

  if (sent) {
    return (
      <div className="text-center py-16">
        <CheckCircle2 size={36} className="mx-auto text-emerald-600 mb-3" />
        <p className="eyebrow text-emerald-600 mb-1.5">Request received</p>
        <h1 className="text-xl text-ink mb-1">Enquiry sent</h1>
        <p className="text-sm text-ink-60 mb-6">Thank you — our team will get back to you by email shortly.</p>
        <Link to="/shop/figurine" className="btn-primary">Continue browsing</Link>
      </div>
    )
  }

  if (hasRange && range.loading) return <p>Checking Range designs and prices…</p>
  if (hasRange && range.error) return <p role="alert">{range.error} <button onClick={range.retry}>Retry</button></p>
  if (!saved.length) {
    return (
      <div className="text-center py-16">
        <ClipboardList size={30} className="mx-auto text-platinum mb-3" />
        <h1 className="sr-only">Enquiry</h1>
        <p className="eyebrow text-ink-60 mb-1.5">Nothing here yet</p>
        <p className="text-sm text-ink-60">Your enquiry list is empty — add products from the catalogue to request a quotation.</p>
        <Link to="/shop/figurine" className="text-brand-600 text-sm mt-3 inline-block">Browse the catalogue</Link>
      </div>
    )
  }

  return (
    <div className="max-w-3xl">
      <h1 className="text-xl md:text-2xl mb-1">Enquiry <span className="text-ink-60 text-base">({items.length})</span></h1>
      <p className="text-sm text-ink-60 mb-5">Review your selection, add quantities and notes, then send us a request for quotation.</p>

      <RateNotice fx={fx}/>
      {unavailable.map(i => <p className="mb-3" key={i.key}>This Range selection is no longer available.{' '}
        <button type="button" className="underline" onClick={() => cart.remove(i.key)}>Remove from enquiry</button></p>)}
      <div className="card divide-y divide-ivory-dark mb-5">
        {items.map(i => {
          const Icon = i.type === 'figurine' ? Gem : Package
          const concept = isConcept(i)
          const ppc = Number(i.pcs_per_carton) || 0
          const moq = Number(i.moq) || 0
          const qtyPcs = Math.max(1, Number(i.qty) || 1)
          const isRange = i.type === 'figurine'
          const mode = isRange ? rangeOrderMode(i) : ''
          const cartons = Number(i.cartons) || 1
          const limit = mode === 'stock' ? remainingStock(i, stock.values[i.id], rangeLines) : null
          const issue = isRange ? quantityIssue(i, stock.values[i.id], rangeLines) : ''
          const manufacturing = !isRange || mode === 'mto'
          const designTotal = designPcs[designGroupKey(i)] || qtyPcs
          const belowMoq = manufacturing && moq > 0 && designTotal < moq
          const fmtCode = formatCodeOf(i)
          const fmtMoq = Number(formatMoqMap[fmtCode]) || 0
          const formatTotal = formatPcs[formatGroupKey(i)] || qtyPcs
          const belowFormatMoq = manufacturing && fmtMoq > 0 && formatTotal < fmtMoq
          const fmtLabel = formatLabels[fmtCode] || FORMAT_LABEL[fmtCode] || `Format ${fmtCode}`
          const setCartons = n => { const c = Math.max(1, Math.floor(n) || 1); cart.update(i.key, { cartons: c, qty: c * ppc }) }
          const setPcs = n => cart.update(i.key, { qty: Math.min(limit ?? Infinity, Math.max(1, Math.floor(n) || 1)) })
          return (
            <div key={i.key} className="grid grid-cols-[64px_minmax(0,1fr)] sm:grid-cols-[96px_minmax(0,1fr)_auto] items-start gap-3 p-3">
              <div className="w-16 h-16 sm:w-24 sm:h-24 bg-white border border-ivory-dark rounded-none flex items-center justify-center overflow-hidden shrink-0">
                {i.image_path && ['crystal_component','crystal_fabric'].includes(i.type) ? <SwatchPhoto path={i.image_path} alt={i.name}/> : i.image ? <img src={i.image} alt={i.name} className="w-full h-full object-contain p-1" />
                  : <Icon size={28} className="text-platinum" />}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <p className="text-sm text-ink break-words">{i.name}</p>
                  {concept && <span className="badge bg-purple-100 text-purple-700 shrink-0">Concept</span>}
                </div>
                {i.code && <p className="text-xs text-ink-60 font-mono break-words">{i.code}</p>}
                {concept && (
                  <p className="text-xs text-purple-600 mt-0.5">
                    Under development — not yet in production. Let us know your estimated interest below.
                  </p>
                )}
                {(i.finish || i.color_name || i.color) && (
                  <p className="text-xs text-ink-60 mt-0.5">
                    {i.finish && <span>{i.finish}</span>}
                    {i.finish && (i.color_name || i.color) && <span> · </span>}
                    {(i.color_name || i.color) && <span>{i.color_name || i.color}</span>}
                  </p>
                )}
                {i.description_snapshot&&<p className="text-xs text-ink-60 mt-1 break-words">{i.description_snapshot}</p>}
                {i.type==='crystal_fabric'&&<label className="block mt-2"><span className="label block mb-1">Intended application</span><textarea className="input text-sm" rows={2} value={i.application||''} onChange={e=>cart.update(i.key,{application:e.target.value})} placeholder="Tell us how and where the fabric will be used"/></label>}
                {i.type!=='crystal_fabric'&&i.application&&<p className="text-xs text-ink-70 mt-1 break-words">Application: {i.application}</p>}
                {i.type==='crystal_fabric'&&<Link className="text-xs text-brand-600 inline-flex min-h-10 items-center" to={FABRIC_ROUTE}>Browse fabric references</Link>}
                {i.type==='crystal_component'&&<Link className="text-xs text-brand-600 inline-flex min-h-10 items-center" to={'/shop/crystal-components/'+i.id}>Change component selection</Link>}
                <input type="text" placeholder="Note (extra customisation, deadlines…)"
                  value={i.note || ''} onChange={e => cart.update(i.key, { note: e.target.value })}
                  className="input py-2 text-xs mt-1 w-full" />
              </div>
              <div className="col-span-2 sm:col-span-1 flex flex-wrap sm:flex-col justify-end items-center sm:items-end gap-3 sm:gap-1">
                <span className="text-xs text-ink-60">
                  {unitPrice(i) != null ? fmtMoney(unitPrice(i), cur)+(setPrice(i)?' / set':' ea') : 'On enquiry'}
                </span>
                {isRange && !mode && <div className="flex flex-col items-end gap-1 text-xs">
                  <span>Saved quantity: {qtyPcs} pcs</span>
                  <button type="button" className="underline" disabled={cart.has({...i, order_mode:'stock'})} onClick={() => cart.update(i.key, { order_mode:'stock', cartons:0 })}>Use pieces from stock</button>
                  {positiveWhole(ppc) && <button type="button" className="underline" disabled={cart.has({...i, order_mode:'mto'})} onClick={() => {
                    const count = Math.ceil(qtyPcs / ppc)
                    cart.update(i.key, {order_mode:'mto', cartons:count, qty:count * ppc})
                  }}>Use {Math.ceil(qtyPcs / ppc)} carton(s) · {Math.ceil(qtyPcs / ppc) * ppc} pcs</button>}
                </div>}
                {mode === 'mto' ? (
                  <div className="flex flex-col items-end gap-0.5">
                    <div className="inline-flex items-center border border-ivory-dark rounded-none overflow-hidden">
                      <button type="button" onClick={() => setCartons(cartons - 1)}
                        className="min-h-[40px] min-w-[40px] flex items-center justify-center hover:bg-ivory text-ink-70" aria-label="Fewer cartons"><Minus size={12} /></button>
                      <input aria-label="Cartons" type="number" min="1" value={cartons}
                        onChange={e => setCartons(Number(e.target.value))}
                        className="w-12 text-center text-sm py-2 outline-none border-x border-ivory-dark" />
                      <button type="button" onClick={() => setCartons(cartons + 1)}
                        className="min-h-[40px] min-w-[40px] flex items-center justify-center hover:bg-ivory text-ink-70" aria-label="More cartons"><Plus size={12} /></button>
                    </div>
                    <span className="text-xs text-ink-60">{cartons} ctn · {qtyPcs.toLocaleString()} pcs</span>
                  </div>
                ) : (!isRange || mode) && (
                  <label className="text-xs text-ink-60">{concept ? 'Estimated qty' : 'Qty ('+(setPrice(i)?'sets':CRYSTAL_UNITS[i.unit]||'pcs')+')'}
                    <input type="number" min="1" max={limit ?? undefined} disabled={mode === 'stock' && !limit} value={qtyPcs}
                      onChange={e => setPcs(Number(e.target.value))}
                      className="input py-2 w-20 ml-1 inline-block" />
                  </label>
                )}
                {mode === 'stock' && limit != null && <span className="text-xs text-ink-60">From stock · {limit} pcs available</span>}
                {issue && <div className="max-w-64 text-xs text-amber-700" role="status">{stock.loading && mode === 'stock' && limit == null ? 'Checking stock…' : issue}
                  {mode === 'stock' && !stock.loading && <button type="button" className="underline ml-1" onClick={stock.retry}>Recheck stock</button>}
                  {mode === 'mto' && positiveWhole(ppc) && <button type="button" className="underline ml-1" onClick={() => setCartons(cartons)}>Confirm {cartons} × {ppc} pcs</button>}
                </div>}
                <span className="text-sm text-ink font-medium">
                  {concept ? <span className="text-ink-60 font-normal text-xs">Not in total</span>
                    : lineTotal(i) != null ? fmtMoney(lineTotal(i), cur) : '—'}
                </span>
                {belowMoq && <Link to={`/shop/figurine?design=${designNumberOf(i)}`} title={`Design total ${designTotal.toLocaleString()} of ${moq.toLocaleString()} min — add more of this design to reach it`} className="text-xs text-amber-700 hover:text-amber-900 underline decoration-dotted text-right">Design {designTotal.toLocaleString()}/{moq.toLocaleString()} · add more</Link>}
                {belowFormatMoq && <Link to={`/shop/figurine?format=${fmtCode}`} title={`${fmtLabel} total ${formatTotal.toLocaleString()} of ${fmtMoq.toLocaleString()} min — combine ${fmtLabel} designs to reach it`} className="text-xs text-amber-700 hover:text-amber-900 underline decoration-dotted text-right">{fmtLabel} {formatTotal.toLocaleString()}/{fmtMoq.toLocaleString()} · add more</Link>}
                <button onClick={() => cart.remove(i.key)} className="text-ink-60 hover:text-red-500" aria-label="Remove">
                  <Trash2 size={15} />
                </button>
              </div>
            </div>
          )
        })}
      </div>

      <div className="card p-4 mb-5">
        <div className="flex items-center justify-between">
          <span className="text-sm text-ink-70">Estimated total <span className="text-ink-60">({cur})</span></span>
          <span className="text-lg font-medium text-ink">{!fx.ready ? '—' : swatchOnly ? 'On quotation' : fmtMoney(total, cur)}</span>
        </div>
        <p className="text-xs text-ink-60 mt-2">
          Ex-factory prices — freight not included.{' '}
          {hasIndicative && 'Sample requests and made-to-order items are quoted separately and not included in this total. '}
          {hasConcept && 'Concept items are not yet in production and are excluded from this total — they register your estimated interest only. '}
          Final pricing, MOQ and availability are confirmed on quotation.
        </p>
      </div>

      <label className="label">Message (optional)</label>
      <textarea className="input min-h-[90px]" placeholder="Tell us about quantities, deadlines, branding or any questions…"
        value={message} onChange={e => setMessage(e.target.value)} />

      {items.some(i=>['crystal_component','crystal_fabric','swatch_sample'].includes(i.type))&&<label className="block mt-4"><span className="label block mb-1">Drawing / reference file (optional)</span><input disabled={sending} type="file" accept="application/pdf,image/jpeg,image/png,image/webp" className="input" onChange={e=>{setDrawing(e.target.files?.[0]||null);setDrawingId(crypto.randomUUID())}}/><span className="text-xs text-ink-60">PDF or photograph up to 20 MB. Private to your enquiry. Fabric pricing is reviewed from your drawing and application.</span></label>}
      {error && <p role="alert" className="text-sm text-red-600 mt-2">{error}</p>}

      <div className="flex items-center gap-3 mt-4">
        <button onClick={submit} disabled={!fx.ready || sending || needsReview || unavailable.length > 0} className="btn-primary">
          {sending ? 'Sending…' : 'Send enquiry'}
        </button>
        <button onClick={() => cart.clear()} className="text-sm text-ink-60 hover:text-ink">Clear list</button>
      </div>
      <p className="text-xs text-ink-60 mt-3">
        This sends a request for quotation to Crystocraft using your account details
        ({profile?.company_name || profile?.email}). No payment is taken.
      </p>
    </div>
  )
}
