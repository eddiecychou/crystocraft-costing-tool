import { RateNotice, usePortalRates } from './PortalRates'
import ProductMedia, { hasMotionSource } from '../components/ProductMedia'
import { stockLimit, positiveWhole } from '../domain/enquiryQuantity'
import { useCustomerCatalogue } from '../hooks/useCustomerCatalogue'
import { useState, useEffect, useMemo } from 'react'
import { useParams, Link } from 'react-router-dom'
import { Gem, ArrowLeft, Check, Plus, Minus, Download, ExternalLink } from 'lucide-react'
import { designNumber, brandLetter, RANGE_CRYSTAL_BRANDS, normGallery, RANGE_STATUS_CUSTOMER, normVideos, youtubeEmbed, normBlogLinks } from '../constants'

const BRAND_NAME = Object.fromEntries(RANGE_CRYSTAL_BRANDS.map(b => [b.code, b.name]))
import { convertFromUSD, fmtMoney } from '../currency'
import { useCrystalColors, colorMap } from '../crystalColors'
import FavHeart from './FavHeart'
import { useCart, designGroupKey, formatGroupKey } from './store'
import { useFormatMoq } from '../formatMoq'
import { RANGE_FORMAT_CODES } from '../constants'

const FORMAT_LABEL = Object.fromEntries(RANGE_FORMAT_CODES.map(f => [f.code, f.label]))
import LoadingBar from '../components/LoadingBar'
import VideoEmbed from '../components/VideoEmbed'
import useCustomerAvailability from '../hooks/useCustomerAvailability'
import ImageLightbox from '../components/ImageLightbox'
import { imageDownloadUrl } from '../imageDownloadUrl'

// Forces a real "Save As" instead of opening the image in-tab — same proxy
// BrandPortalPage.jsx already uses for customer downloads (a plain
// <a download> is silently ignored for a cross-origin Firebase Storage URL).
const downloadUrl = (fileUrl, filename) => imageDownloadUrl(fileUrl, filename || 'photo.jpg', true)

function downloadPhoto(event, fileUrl, filename) {
  event.preventDefault()
  event.stopPropagation()
  // Use the same explicit, named download action as the admin image gallery.
  const link = document.createElement('a')
  link.href = downloadUrl(fileUrl, filename)
  link.download = filename
  document.body.appendChild(link)
  link.click()
  link.remove()
}

export default function FigurineDetail({ profile }) {
  const { id } = useParams()
  const { data, loading, error, retry } = useCustomerCatalogue(profile, id, true)
  const p = data?.products.find(product => product.id === id)
  const [pickedFinish, setPickedFinish] = useState(false)
  const [finishIdx, setFinishIdx] = useState(0)
  const [color, setColor] = useState(null)
  const [cartons, setCartons] = useState(1)
  const [stockPcs, setStockPcs] = useState(1)
  const [orderMode, setOrderMode] = useState('stock')  // 'stock' | 'mto' — for MTO products with available parts
  const [showMoqInfo, setShowMoqInfo] = useState(false)  // expandable "how minimums work"
  const [lightboxIndex, setLightboxIndex] = useState(null)
  const fx = usePortalRates(profile, { range: true })
  const { rates } = fx
  const { colors: libColors } = useCrystalColors()
  const lookup = useMemo(() => colorMap(libColors), [libColors])
  const cart = useCart()
  const { moq: formatMoqMap, labels: formatLabels } = useFormatMoq()
  const { availability: avail, loading: availabilityLoading, retry: retryAvailability } = useCustomerAvailability(id)
  const cur = profile?.base_currency || 'USD'

  // If the currently selected variant is sold out (last-stock, buildable=0), auto-advance.
  useEffect(() => {
    if (!p || p.status !== 'stock') return
    const vars = p.variants
    const av = avail
    if (!av?.byPlating || !Object.keys(av.byPlating).length) return
    const isOut = v => {
      const pc = (v?.plating_code || '').trim().toUpperCase()
      return pc && (av.byPlating[pc] ?? 1) <= 0
    }
    if (isOut(vars[finishIdx])) {
      const next = vars.findIndex(v => !isOut(v))
      if (next >= 0) setFinishIdx(next)
    }
  }, [p, avail, finishIdx])

  if (loading) return <LoadingBar />
  if (error) return <p role="alert">{error} <button onClick={retry}>Retry</button></p>
  if (!p) return <NotFound />

  const net = usd => usd == null ? null : convertFromUSD(usd, profile, rates)
  const variants = p.variants
  const fallbackBrand = brandLetter(p.design_code) || 'D'
  const designNo = p.design_no || designNumber(p.design_code)
  const brands = [...new Set(variants.map(v => v.brand_code || fallbackBrand).filter(Boolean))]
  const multiBrand = brands.length > 1
  // Product-level base code (brand prefix only when the design is single-brand).
  // brand_code already carries the full prefix (e.g. "UA"); never append a body
  // letter or it doubles up (UA + A + 062 = UAA062).
  const baseCode = [`${multiBrand ? '' : brands[0] || ''}${designNo}`, p.format_code].filter(Boolean).join('-')
  const name = p.description || p.design_name || baseCode
  const gallery = normGallery(p.gallery)
  // First gallery image is the chosen hero; variant image is only a fallback.
  const image = gallery[0]?.url || variants.find(v => v.image)?.image || ''
  const mixes = p.crystal_mixes && typeof p.crystal_mixes === 'object' ? p.crystal_mixes : {}
  const colorCodes = [...new Set(variants.flatMap(v => Array.isArray(v.crystal_colors) ? v.crystal_colors : []))]

  const selVariant = variants[finishIdx] || variants[0] || {}
  // V8.8 Phase 2 §P2.3a — when the customer has picked a crystal colour AND
  // this variant has a "usable" photo for that exact colour, show it instead
  // of the plating's generic photo. Deliberately reads colour_images, never
  // gallery[] (see docs/specs/Range_Colour_Preview_Spec.md §P2.1) — and deliberately
  // gated by the SAME crystal_colors[] list finishColors/needsColor already
  // use below, so removing a colour from that admin-curated list hides its
  // photo here too, with no separate customer-visibility flag needed.
  const colourImage = (color && selVariant.colour_images?.[color]) || null
  // Carousel order (bug-fix pack D-02): whatever's actually shown in the hero
  // box (the selected finish's own photo, when it has one) first, then the
  // reference-photos gallery — skipping a duplicate when the hero IS gallery[0].
  const heroUrl = !pickedFinish && !color && hasMotionSource(image) ? image : colourImage || selVariant.image || image
  const carouselImages = [
    ...(heroUrl && heroUrl !== gallery[0]?.url ? [{ url: heroUrl, caption: '' }] : []),
    ...gallery.map(g => ({ url: g.url, caption: g.caption || '' })),
  ]
  // Selected-finish SKU code carries the chosen brand prefix (e.g. D0002-001).
  const selBrand = selVariant.brand_code || fallbackBrand
  const code = [`${selBrand}${designNo}`, p.format_code].filter(Boolean).join('-')
  const finishColors = (Array.isArray(selVariant.crystal_colors) && selVariant.crystal_colors.length)
    ? selVariant.crystal_colors : colorCodes
  const needsColor = colorCodes.length > 0
  const colorValid = !!color && finishColors.includes(color)
  const ppc = Number(p.packing?.pcs_per_carton) || 0    // pcs per carton (0 = unknown)
  const isLastStock = p.status === 'stock'
  const isConcept = p.status === 'concept'
  const isRetired = p.status === 'retired'
  // Last-stock / concept / retired: no MOQ; active (Made to Order): use the product moq field.
  const moq = (isLastStock || isConcept || isRetired) ? 0 : (Number(p.moq) || 0)
  // Always compute availability — drives both the promise text and last-stock caps.
  const selPlating = (selVariant.plating_code || '').trim().toUpperCase()
  // Per-plating buildable: used for last-stock caps and variant availability chips.
  const platBuildable = p2 => {
    if (!avail?.byPlating || !Object.keys(avail.byPlating).length) return null
    const pc = (p2 || '').trim().toUpperCase()
    return pc ? (avail.byPlating[pc] ?? null) : null
  }
  const selectedAvailability = (color && avail?.variantAvailability?.[`${selPlating}|${String(color).trim().toUpperCase()}`]) || avail?.finishAvailability?.[selPlating] || avail
  const selectedLimit = stockLimit({ plating_code: selPlating, color }, avail) ?? 0
  const hasSelStock = !isLastStock && !isConcept && !isRetired && Number.isFinite(selectedLimit) && selectedLimit > 0   // MTO product with parts on hand for this plating
  // Effective order mode: last-stock always uses stock (pcs); MTO uses the toggle.
  // Concept/retired have no stock and no MOQ — plain optional pcs input.
  const effectiveMode = (isLastStock || isConcept || isRetired) ? 'stock' : (hasSelStock ? orderMode : 'mto')
  const maxPcs = (isConcept || isRetired) ? Infinity : ((isLastStock || effectiveMode === 'stock') ? selectedLimit : Infinity)
  const supplyMode = isConcept ? 'interest' : effectiveMode
  // In-cart status reflects the specific selected SKU (plating + colour).
  const inCart = cart?.has({
    type: 'figurine', id: p.id, order_mode: supplyMode, finish_sku: selVariant.sku || '',
    finish: selVariant.plating_name || selVariant.plating_code || '',
    color: needsColor ? (color || '') : '',
  })
  const pcs = effectiveMode === 'stock' ? stockPcs : (ppc > 0 ? cartons * ppc : cartons)
  const canAdd = (!needsColor || colorValid) && !availabilityLoading && !!avail && (!isLastStock || avail.verified)
    && positiveWhole(pcs) && (effectiveMode !== 'mto' || positiveWhole(ppc))
    && (!Number.isFinite(maxPcs) || (pcs > 0 && pcs <= maxPcs))
  // MOQ applies across every variation AND format of this design (same body /
  // design number — freestand, music box, bible, …), so include any pieces of
  // the same design already sitting in the enquiry cart.
  const lineLike = { type: 'figurine', id: p.id, design_no: designNo, code, format_code: p.format_code || '' }
  const thisGroup = designGroupKey(lineLike)
  const cartDesignPcs = (cart?.items || [])
    .filter(it => it.order_mode === 'mto' && designGroupKey(it) === thisGroup)
    .reduce((s, it) => s + Math.max(1, Number(it.qty) || 1), 0)
  const designPcs = cartDesignPcs + (inCart ? 0 : pcs)
  const belowMoq = moq > 0 && designPcs < moq

  // Format base component MOQ (e.g. music box), pooled across all designs that
  // share this format. Configured in admin Settings (settings/format_moq).
  const fmtCode = p.format_code || ''
  const fmtMoq = Number(formatMoqMap[fmtCode]) || 0
  const fmtGroup = formatGroupKey(lineLike)
  const cartFormatPcs = (cart?.items || [])
    .filter(it => it.order_mode === 'mto' && formatGroupKey(it) === fmtGroup)
    .reduce((s, it) => s + Math.max(1, Number(it.qty) || 1), 0)
  const formatPcs = cartFormatPcs + (inCart ? 0 : pcs)
  const belowFormatMoq = fmtMoq > 0 && formatPcs < fmtMoq
  const fmtLabel = formatLabels[fmtCode] || FORMAT_LABEL[fmtCode] || `format ${fmtCode}`

  const pickFinish = i => {
    setPickedFinish(true)
    setFinishIdx(i)
    const v = variants[i] || {}
    const fc = (Array.isArray(v.crystal_colors) && v.crystal_colors.length) ? v.crystal_colors : colorCodes
    setColor(c => (c && fc.includes(c)) ? c : null)
    setStockPcs(1)
    setOrderMode('stock')   // default to from-stock mode when switching plating
  }

  const addToEnquiry = () => {
    if (!canAdd) return
    cart?.add({
      type: 'figurine', id: p.id, name, code,
      design_no: designNo || '',
      format_code: p.format_code || '',
      image: colourImage || selVariant.image || image,
      finish: selVariant.plating_name || selVariant.plating_code || '',
      finish_sku: selVariant.sku || '', variant_index: finishIdx,
      color: needsColor ? color : '',
      color_name: needsColor ? (lookup[color]?.name || '') : '',
      customer_price_usd: selVariant.customer_price_usd ?? null,
      pcs_per_carton: ppc,
      order_mode: supplyMode, plating_code: selPlating,
      cartons: effectiveMode === 'mto' ? cartons : 0,
      qty: pcs,
      moq,
      status: p.status || '',   // 'concept' flags this line as an interest estimate, not orderable
    })
  }

  return (
    <div>
      <Link to="/shop/figurine" className="inline-flex items-center gap-1 text-sm text-ink-60 hover:text-ink mb-4">
        <ArrowLeft size={15} /> Back to Crystocraft Range
      </Link>
      <RateNotice fx={fx}/>
      <div className="grid md:grid-cols-2 gap-6">
        <div className="card overflow-hidden bg-white aspect-square flex items-center justify-center relative group">
          {heroUrl ? (
            <ProductMedia src={heroUrl} alt={name}
                 className="w-full h-full object-contain p-4 cursor-zoom-in group-hover:scale-[1.02] transition-transform duration-300"
                 onClick={() => setLightboxIndex(0)} />
          ) : <Gem size={56} className="text-platinum" />}
          <FavHeart item={{ type: 'figurine', id: p.id, name, code: baseCode, image }} className="absolute top-3 right-3" />
        </div>
        <div>
          {(() => {
            const st = RANGE_STATUS_CUSTOMER[p.status] || RANGE_STATUS_CUSTOMER.active
            return (
              <div className="mb-2">
                <span className={`badge ${st.cls}`}>{st.label}</span>
                <p className="text-xs text-ink-60 mt-1">
                  {availabilityLoading ? 'Checking availability…' : (selectedAvailability?.customerPromise || 'Availability temporarily unavailable. Please retry.')}
                  {!availabilityLoading && !avail && <button type="button" className="ml-2 underline" onClick={retryAvailability}>Retry availability</button>}
                </p>
              </div>
            )
          })()}
          {p.design_type && <p className="eyebrow tracking-[0.08em] text-bronze mb-1.5">{p.design_type}</p>}
          <h1 className="text-xl md:text-2xl text-ink">{name}</h1>
          <p className="text-sm text-ink-60 font-mono mt-1">{code}</p>
          {p.size && <p className="text-sm text-ink-60 mt-1">{p.size}</p>}
          {p.marketing_description && (
            <p className="text-sm text-ink-70 leading-relaxed mt-3">{p.marketing_description}</p>
          )}

          {/* Plating finish — select one (doubles as price list) */}
          <div className="mt-6">
            <p className="label mb-2">
              Plating finish {!inCart && <span className="text-brand-600">*</span>}
              <span className="normal-case text-ink-60"> · Ex-factory price ({cur})</span>
            </p>
            <div className="card divide-y divide-ivory-dark">
              {variants.map((v, i) => {
                const sel = i === finishIdx
                const vPlat = (v.plating_code || '').trim().toUpperCase()
                const vStock = isLastStock ? platBuildable(vPlat) : null
                const soldOut = isLastStock && vStock != null && vStock <= 0
                if (soldOut) return null   // hide sold-out platings for last-stock
                return (
                  <button key={i} type="button" aria-pressed={sel} onClick={() => pickFinish(i)}
                    className={`w-full flex items-center justify-between gap-3 px-3 py-2 text-sm text-left transition-colors ${sel ? 'bg-brand-50' : 'hover:bg-ivory'}`}>
                    <span className="flex items-center gap-2 min-w-0">
                      <span className={`w-3.5 h-3.5 rounded-full border shrink-0 ${sel ? 'border-brand-500 bg-brand-500' : 'border-ink-60'}`}>
                        {sel && <Check size={12} className="text-white" strokeWidth={3} />}
                      </span>
                      <span className="text-ink truncate">
                        {v.plating_name || v.plating_code || '—'}
                        {multiBrand && (v.brand_name || BRAND_NAME[v.brand_code || fallbackBrand]) &&
                          <span className="text-ink-60"> · {v.brand_name || BRAND_NAME[v.brand_code || fallbackBrand]}</span>}
                        {/* Two variants can share a plating name when one exists
                            only to carry a pricier colour at its own price
                            (RangeForm.jsx hint: "For a colour that costs more,
                            add a separate variation with its own price") — with
                            no other label, customers had no way to find that
                            second, identically-named option (found live,
                            2026-08-23, D0002-001's Chrome/AB and Gold/GT rows).
                            Name the colour(s) whenever a variant is narrow
                            enough that it's clearly one of these, not the
                            general/everything row. */}
                        {Array.isArray(v.crystal_colors) && v.crystal_colors.length > 0 && v.crystal_colors.length <= 2 && (
                          <span className="text-ink-60"> — {v.crystal_colors.map(c => lookup[c]?.name || c).join(' / ')}</span>
                        )}
                      </span>
                      {vStock != null && vStock > 0 && (
                        <span className={`text-2xs px-1.5 py-0.5 rounded-full shrink-0 ${isLastStock ? (vStock < 50 ? 'bg-amber-100 text-amber-700' : 'bg-emerald-100 text-emerald-700') : 'bg-sky-100 text-sky-700'}`}>
                          {isLastStock ? `${vStock} left` : `${vStock} in stock`}
                        </span>
                      )}
                    </span>
                    <span className="text-ink font-medium shrink-0">{fmtMoney(net(v.customer_price_usd), cur)}</span>
                  </button>
                )
              })}
            </div>
          </div>

          {/* Crystal colour — required pick */}
          {needsColor && (
            <div className="mt-6">
              <p className="label mb-1.5">
                Crystal colour {!inCart && <span className="text-brand-600">*</span>}
                {colorValid && <span className="normal-case text-ink-60"> · {lookup[color]?.name || color}</span>}
              </p>
              <div className="flex items-center gap-2 flex-wrap">
                {finishColors.map(c => (
                  <Swatch key={c} code={c} mixes={mixes} lookup={lookup}
                    selected={color === c} onClick={() => setColor(c)} />
                ))}
              </div>
              {colorValid && mixes[color] && Array.isArray(mixes[color]) && mixes[color].length > 0 && (
                <p className="text-xs text-ink-60 mt-1.5">
                  Mix: {mixes[color].map(c => lookup[c]?.name || c).join(' + ')}
                </p>
              )}
            </div>
          )}

          {/* Quantity */}
          {(!inCart || hasSelStock) && (
            <div className="mt-6">
              {/* Mode toggle — only for MTO products that have stock on hand for this plating */}
              {hasSelStock && (
                <div className="flex rounded-none border border-ivory-dark overflow-hidden mb-3 text-xs">
                  <button type="button" onClick={() => { setOrderMode('stock'); setStockPcs(1) }}
                    className={`flex-1 px-3 py-2 min-h-[40px] text-left transition-colors ${effectiveMode === 'stock' ? 'bg-brand-50 text-brand-700 font-medium' : 'hover:bg-ivory text-ink-60'}`}>
                    From stock · <span className="font-medium">{selectedLimit} pcs available</span> · any qty · fast
                  </button>
                  <button type="button" onClick={() => { setOrderMode('mto'); setCartons(1) }}
                    className={`flex-1 px-3 py-2 min-h-[40px] text-left border-l border-ivory-dark transition-colors ${effectiveMode === 'mto' ? 'bg-brand-50 text-brand-700 font-medium' : 'hover:bg-ivory text-ink-60'}`}>
                    Make to order · cartons · MOQ applies
                  </button>
                </div>
              )}
              {!inCart && <>
              {effectiveMode === 'mto' && !positiveWhole(ppc) && <p className="text-xs text-amber-800">Carton size needs confirmation. Please contact us for packing details.</p>}
              <p className="label mb-1.5">
                {effectiveMode === 'stock'
                  ? <>Quantity <span className="normal-case text-ink-60">· pcs{isLastStock && Number.isFinite(maxPcs) ? ` (max ${maxPcs})` : (isConcept || isRetired) ? ' · optional' : ''}</span></>
                  : <>Quantity {ppc > 0 && <span className="normal-case text-ink-60">· {ppc} pcs/carton</span>}</>}
              </p>
              <div className="flex items-center gap-3 flex-wrap">
                <div className="inline-flex items-center border border-ivory-dark rounded-none overflow-hidden">
                  {effectiveMode === 'stock' ? (
                    <>
                      <button type="button" onClick={() => setStockPcs(n => Math.max(1, n - 1))}
                        className="min-h-[40px] min-w-[40px] flex items-center justify-center hover:bg-ivory text-ink-70" aria-label="Decrease"><Minus size={14} /></button>
                      <input aria-label="Quantity in pieces" type="number" min="1" max={Number.isFinite(maxPcs) && maxPcs > 0 ? maxPcs : undefined} value={stockPcs}
                        onChange={e => setStockPcs(Math.min(maxPcs, Math.max(1, Math.floor(Number(e.target.value) || 1))))}
                        className="w-16 text-center text-base md:text-sm py-2 focus-visible:outline-offset-[-2px] border-x border-ivory-dark" />
                      <button type="button" onClick={() => setStockPcs(n => Math.min(maxPcs, n + 1))}
                        className="min-h-[40px] min-w-[40px] flex items-center justify-center hover:bg-ivory text-ink-70" aria-label="Increase"><Plus size={14} /></button>
                    </>
                  ) : (
                    <>
                      <button type="button" onClick={() => setCartons(c => Math.max(1, c - 1))}
                        className="min-h-[40px] min-w-[40px] flex items-center justify-center hover:bg-ivory text-ink-70" aria-label="Decrease"><Minus size={14} /></button>
                      <input aria-label="Quantity in cartons" type="number" min="1" value={cartons}
                        onChange={e => setCartons(Math.max(1, Math.floor(Number(e.target.value) || 1)))}
                        className="w-14 text-center text-base md:text-sm py-2 focus-visible:outline-offset-[-2px] border-x border-ivory-dark" />
                      <button type="button" onClick={() => setCartons(c => c + 1)}
                        className="min-h-[40px] min-w-[40px] flex items-center justify-center hover:bg-ivory text-ink-70" aria-label="Increase"><Plus size={14} /></button>
                    </>
                  )}
                </div>
                <span className="text-sm text-ink-60">
                  {effectiveMode === 'stock'
                    ? `${stockPcs.toLocaleString()} pcs`
                    : ppc > 0 ? `${cartons} carton${cartons > 1 ? 's' : ''} = ${pcs.toLocaleString()} pcs` : `${pcs.toLocaleString()} pcs`}
                </span>
              </div>
              {selVariant.customer_price_usd != null && colorValid && (
                <p className="text-sm text-ink mt-2">Subtotal: <span className="font-medium">{fmtMoney(net(selVariant.customer_price_usd * pcs), cur)}</span></p>
              )}
              {effectiveMode === 'stock' && !isLastStock && !isConcept && !isRetired && (
                <p className="text-xs mt-1.5 text-sapphire">
                  Fulfilling from available stock — no minimum quantity applies.
                </p>
              )}
              {isConcept && (
                <p className="text-xs mt-1.5 text-purple-700">
                  Concept design — add to enquiry to register interest; quantity is optional.
                </p>
              )}
              {isRetired && (
                <p className="text-xs mt-1.5 text-ink-60">
                  Retired design — no stock remaining and no further production. Enquire if you'd like us to check for any remaining pieces.
                </p>
              )}
              {effectiveMode === 'mto' && (moq > 0 || fmtMoq > 0) && (
                <div className="text-xs mt-1.5">
                  {/* Concise headline — the numbers customers scan for */}
                  <p className={belowMoq || belowFormatMoq ? 'text-amber-800' : 'text-ink-60'}>
                    Made to order
                    {moq > 0 && <> · min <span className="font-medium">{moq.toLocaleString()}</span>/design</>}
                    {fmtMoq > 0 && <> · {fmtLabel} min <span className="font-medium">{fmtMoq.toLocaleString()}</span> (shared)</>}
                    {(belowMoq || belowFormatMoq) && <span> — below minimum</span>}
                    <button type="button" onClick={() => setShowMoqInfo(v => !v)}
                      className="ml-1.5 underline text-ink-60 hover:text-ink-60">
                      {showMoqInfo ? 'less' : 'how minimums work'}
                    </button>
                  </p>
                  {/* The nuance, tucked away */}
                  {showMoqInfo && (
                    <ul className="mt-1 space-y-0.5 text-ink-60 list-disc list-inside">
                      {moq > 0 && <li>Minimum {moq.toLocaleString()} pcs per design. Below this we confirm feasibility on your quotation.</li>}
                      {fmtMoq > 0 && <li>{fmtLabel} base needs {fmtMoq.toLocaleString()} pcs total — combine with other {fmtLabel.toLowerCase()} designs to reach it.</li>}
                    </ul>
                  )}
                </div>
              )}
              </>}
            </div>
          )}

          <div className="mt-6 flex items-center gap-3">
            <button onClick={addToEnquiry}
              disabled={inCart || !canAdd}
              className={`btn-primary ${(inCart || !canAdd) ? 'opacity-60 pointer-events-none' : ''}`}>
              {inCart ? <><Check size={16} /> In enquiry</> : <><Plus size={16} /> Add to enquiry</>}
            </button>
            {!inCart && needsColor && !colorValid && <span className="text-xs text-ink-60">Select a crystal colour</span>}
            {inCart && <span className="text-xs text-ink-60">Adjust quantity in your enquiry list</span>}
          </div>

          <p className="text-xs text-ink-60 mt-5">
            Ex-factory prices — freight not included. Final pricing and availability confirmed on enquiry.
          </p>
        </div>
      </div>

      {(() => {
        const videos = normVideos(p.videos, p.video_url).filter(youtubeEmbed)
        if (!videos.length) return null
        return (
          <div className="mt-12 md:mt-16 max-w-2xl mx-auto">
            <div className="space-y-4">
              {videos.map((v, i) => <VideoEmbed key={i} url={v} title={`${name} video ${i + 1}`} />)}
            </div>
          </div>
        )
      })()}

      {(() => {
        const links = normBlogLinks(p.blog_links)
        if (!links.length) return null
        return (
          <div className="mt-12 md:mt-16 max-w-2xl mx-auto">
            <p className="eyebrow tracking-[0.08em] text-bronze mb-1.5">Learn More</p>
            <ul className="divide-y divide-ivory-dark border-t border-b border-ivory-dark">
              {links.map((l, i) => (
                <li key={i}>
                  <a href={l.url} target="_blank" rel="noopener noreferrer"
                    className="flex items-center justify-between gap-3 py-3 text-sm text-ink hover:text-brand-600 transition-colors group">
                    <span>{l.label || l.url}</span>
                    <ExternalLink size={14} className="shrink-0 text-ink-60 group-hover:text-brand-600" />
                  </a>
                </li>
              ))}
            </ul>
          </div>
        )
      })()}

      {gallery.length > 0 && (() => {
        const galleryOffset = heroUrl && heroUrl !== gallery[0]?.url ? 1 : 0
        return (
        <div className="mt-12 md:mt-16">
          <p className="eyebrow tracking-[0.08em] text-bronze mb-1.5">Gallery</p>
          <h2 className="text-lg md:text-xl text-ink mb-4">Reference photos</h2>
          <div className="mosaic-grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4">
            {gallery.map((g, i) => (
              <figure key={i} className="mosaic-tile relative group">
                <div className="aspect-square bg-white flex items-center justify-center overflow-hidden cursor-zoom-in"
                     onClick={() => setLightboxIndex(galleryOffset + i)}>
                  <ProductMedia src={g.url} alt={g.caption || name}
                       className="w-full h-full object-contain p-2 group-hover:scale-105 transition-transform duration-300" />
                </div>
                {/* Own click target, not the lightbox's — stopPropagation so
                    tapping it doesn't also open the zoom view underneath.
                    Visible on hover (desktop) and always-on for touch, since
                    there's no hover state to reveal it on mobile. */}
                <a download={`${name}${g.caption ? ` - ${g.caption}` : ''}.jpg`}
                   href={downloadUrl(g.url, `${name}${g.caption ? ` - ${g.caption}` : ''}.jpg`)}
                   onClick={(e) => downloadPhoto(e, g.url, `${name}${g.caption ? ` - ${g.caption}` : ''}.jpg`)}
                   title="Download this photo"
                   className="absolute top-1.5 right-1.5 p-1.5 rounded-full bg-white/90 text-ink-60 shadow-sm
 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity hover:text-brand-600">
                  <Download size={14} />
                </a>
                {g.caption && (
                  <figcaption className="px-2 py-1.5 text-xs text-ink-60 border-t border-ivory-dark truncate" title={g.caption}>
                    {g.caption}
                  </figcaption>
                )}
              </figure>
            ))}
          </div>
        </div>
        )
      })()}

      {lightboxIndex != null && (
        <ImageLightbox images={carouselImages} index={lightboxIndex} onIndexChange={setLightboxIndex}
                        onClose={() => setLightboxIndex(null)} altBase={name} />
      )}
    </div>
  )
}

function Swatch({ code, mixes, lookup, selected, onClick }) {
  const ASSORTED = 'repeating-conic-gradient(#bbb 0% 25%, #eee 0% 50%)'
  const single = lookup[code]
  let bg = ASSORTED
  let title = single?.name ? `${code} — ${single.name}` : code
  if (single?.swatch) bg = single.swatch
  else if (mixes && Array.isArray(mixes[code]) && mixes[code].length) {
    const cols = mixes[code].map(c => lookup[c]?.swatch).filter(Boolean).slice(0, 3)
    if (cols.length >= 2) {
      const seg = 100 / cols.length
      bg = `conic-gradient(${cols.map((c, i) => `${c} ${i * seg}% ${(i + 1) * seg}%`).join(', ')})`
    } else if (cols.length === 1) bg = cols[0]
    title = `${code} (mix): ${mixes[code].join(', ')}`
  }
  // Faceted-gem swatch: octagon clip + a diagonal gloss overlay so it reads as
  // cut crystal. The outer frame (padding + clip) doubles as the border/selected
  // ring, since a clip-path would otherwise clip a normal box-shadow ring.
  const OCT = 'polygon(30% 0,70% 0,100% 30%,100% 70%,70% 100%,30% 100%,0 70%,0 30%)'
  const GLOSS = 'linear-gradient(135deg, rgba(255,255,255,.55) 0 38%, rgba(255,255,255,0) 39% 60%, rgba(0,0,0,.10) 61% 100%)'
  // Read-only swatch (no onClick): small inline gem.
  if (!onClick) {
    return (
      <span className="inline-block" title={title}
        style={{ width: 16, height: 16, clipPath: OCT, background: bg }} />
    )
  }
  return (
    <button type="button" onClick={onClick} title={title} aria-label={title}
      className="transition-transform hover:scale-110"
      style={{ width: 30, height: 30, padding: 2, clipPath: OCT,
               background: selected ? '#c8a951' : 'rgba(0,0,0,0.14)' }}>
      <span style={{ display: 'block', width: '100%', height: '100%', clipPath: OCT, background: bg, position: 'relative' }}>
        <span style={{ position: 'absolute', inset: 0, clipPath: OCT, background: GLOSS }} />
      </span>
    </button>
  )
}

function NotFound() {
  return (
    <div className="text-center py-16">
      <p className="eyebrow text-ink-60 mb-1.5">Unavailable</p>
      <p className="text-sm text-ink-60">This product is no longer available.</p>
      <Link to="/shop/figurine" className="text-brand-600 text-sm mt-3 inline-block">Back to catalogue</Link>
    </div>
  )
}
