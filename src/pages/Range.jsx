import { persistRangeFamily } from '../rangePersistence'
import useCatalogueFilter from '../hooks/useCatalogueFilter'
import { useState, useEffect, useMemo } from 'react'
import { collection, query, orderBy, onSnapshot, addDoc, getDocs, deleteDoc, doc, serverTimestamp } from 'firebase/firestore'
import { Link } from 'react-router-dom'
import { db } from '../firebase'
import rangeData from '../data/rangeProducts.json'
import { RANGE_PLATINGS, RANGE_STATUSES, RANGE_CRYSTAL_BRANDS, designNumber, brandLetter, galleryUrl, brandSortRank } from '../constants'

const BRAND_NAME = Object.fromEntries(RANGE_CRYSTAL_BRANDS.map(b => [b.code, b.name]))
import LoadingBar from '../components/LoadingBar'
import { Gem } from 'lucide-react'
import { useCrystalColors, colorMap } from '../crystalColors'
import { isMixCode } from '../crystalBom'
import { loadCrystals } from '../crystals'
import { useCan } from '../access'
import { useComponents, buildableFromComponents } from '../criticalComponents'
import ErpProductImport from '../components/ErpProductImport'
import RangeCatalogueExport from '../components/RangeCatalogueExport'
import CardImageCarousel from '../components/CardImageCarousel'
import useCataloguePagination from '../hooks/useCataloguePagination'

const PLATING_DOT = Object.fromEntries(RANGE_PLATINGS.map(p => [p.name, p.dot]))
const STATUS_META = Object.fromEntries(RANGE_STATUSES.map(s => [s.value, s]))

function money(v) {
  return v == null || v === '' ? '—' : `$${Number(v).toFixed(2)}`
}
function priceRange(min, max) {
  if (min == null) return '—'
  return min === max ? money(min) : `${money(min)}–${money(max)}`
}
function stockBadge(n) {
  if (n == null) return { label: 'No data', cls: 'bg-ivory-dark text-ink-60' }
  if (n <= 0) return { label: 'Out of stock', cls: 'bg-red-100 text-red-700' }
  if (n < 100) return { label: `Low · ${Math.round(n)}`, cls: 'bg-amber-100 text-amber-700' }
  return { label: `${Math.round(n)} in stock`, cls: 'bg-emerald-100 text-emerald-700' }
}

// Normalise a stored doc (new `variants` shape, or legacy `finishes`) to variants[]
function docVariants(p) {
  if (Array.isArray(p.variants) && p.variants.length) return p.variants
  return (p.finishes || []).map(f => ({
    plating_code: f.finish_code, plating_name: f.finish_name,
    crystal_code: '', crystal_name: '', running_no: '',
    sku: f.sku, ws_price_usd: f.ws_price_usd, stock_finished: f.stock_finished, image: f.image,
  }))
}

export default function Range() {
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)
  const [filtersReady, setFiltersReady] = useState(false)
  const [search, setSearch]     = useState(() => sessionStorage.getItem('rf-search') || '')
  const [status, setStatus]     = useCatalogueFilter('rf-status', RANGE_STATUSES.map(s => s.value), true, 'all')
  const [stockOnly, setStockOnly] = useState(() => sessionStorage.getItem('rf-stock') === '1')
  const [seeding, setSeeding] = useState(false)
  const { colors: libColors } = useCrystalColors()
  const { components: compLib } = useComponents()
  const colorLookup = useMemo(() => colorMap(libColors), [libColors])
  const canReadCrystalStock = useCan()('supply')
  const [stockColours, setStockColours] = useState(null)
  const [seedLog, setSeedLog] = useState('')

  useEffect(() => {
    const q = query(collection(db, 'range_products'), orderBy('design_code'))
    return onSnapshot(q, snap => {
      setProducts(snap.docs.map(d => ({ id: d.id, ...d.data() })))
      setFiltersReady(true)
      setLoading(false)
    }, () => setLoading(false))
  }, [])

  async function handleSeed() {
    const existingCount = products.length
    const msg = existingCount > 0
      ? `This will DELETE the ${existingCount} existing design(s) and re-import ${rangeData.products.length} fresh from the active sheet. Any manual edits will be lost. Continue?`
      : `Import ${rangeData.products.length} designs from the active sheet into the database?`
    if (!confirm(msg)) return
    setSeeding(true)
    try {
      if (existingCount > 0) {
        setSeedLog('Deleting existing designs…')
        const snap = await getDocs(collection(db, 'range_products'))
        await Promise.all(snap.docs.map(d => deleteDoc(doc(db, 'range_products', d.id))))
        setSeedLog(`Deleted ${snap.docs.length}. Importing…`)
      }
      let n = 0
      for (const p of rangeData.products) {
        const designNo = p.design_no || designNumber(p.design_code)
        // Seed the plating stock pool = sum of per-variant stock by plating.
        const platingStock = {}
        for (const v of (p.variants || [])) {
          const k = (v.plating_code || '').trim().toUpperCase()
          if (!k) continue   // unplated variants keep stock per SKU
          const q = Number(v.stock_finished)
          if (Number.isFinite(q) && q > 0) platingStock[k] = (platingStock[k] || 0) + q
        }
        // Reuse a reserved identity after this explicitly destructive seed reset.
        const claims = await getDocs(collection(db, 'range_family_claims'))
        const reserved = claims.docs.find(d => d.id === `${designNo}-${p.format_code || '001'}`)?.data().range_id
        await persistRangeFamily(db, reserved || doc(collection(db, 'range_products')).id, {
          design_no: designNo,
          body_code: p.body_code || '',
          body_name: p.body_name || '',
          design_code: p.design_code || designNo,
          design_name: p.design_name || '',
          description: p.description || '',
          category: p.category || '',
          format_code: p.format_code || '001',
          size: p.size || '',
          crystal_type: p.crystal_type || 'Bohemia',
          design_type: p.design_type || p.category || '',
          product_type: p.product_type || 'Figurine',
          status: p.status || 'active',
          plating_stock: platingStock,
          gallery: p.gallery || [],
          packing: p.packing || {
            carton_dims: '', pcs_per_carton: '', pack_box_ref: '',
            cbm_per_carton: '', weight_per_carton_kg: '', weight_per_pcs_kg: '',
          },
          active: (p.status || 'active') === 'active',
          variants: (p.variants || []).map(v => ({
            brand_code: v.brand_code || 'D',
            brand_name: v.brand_name || BRAND_NAME[v.brand_code] || '',
            plating_code: v.plating_code || '',
            plating_name: v.plating_name || '',
            crystal_code: v.crystal_code || '',
            crystal_name: v.crystal_name || '',
            running_no: v.running_no || '',
            description: v.description || '',
            sku: v.sku || '',
            ws_price_usd: v.ws_price_usd ?? null,
            stock_finished: v.stock_finished ?? null,
            packaging: v.packaging || '',
            engraving: v.engraving || '',
            image: v.image || '',
          })),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        }, true)
        n++
        setSeedLog(`Imported ${n}/${rangeData.products.length}…`)
      }
      setSeedLog(`Imported ${n} designs.`)
    } catch (err) {
      setSeedLog(`Error: ${err.message}`)
    } finally {
      setSeeding(false)
    }
  }


  // One item per product (design number + format); variations collapsed inside
  const [importing, setImporting] = useState(false)
  const [cataloguing, setCataloguing] = useState(false)

  const items = useMemo(() => products.map(p => {
    const fallbackBrand = brandLetter(p.design_code) || 'D'
    const designNo = p.design_no || designNumber(p.design_code)
    const variants = docVariants(p)
    const prices = variants.map(v => v.ws_price_usd).filter(x => x != null)
    const colorCodes = [...new Set(variants.flatMap(v => Array.isArray(v.crystal_colors) ? v.crystal_colors : []))]
    // Availability is always component-driven (finished-goods pool removed).
    const { qty: totalStock, byPlating: stockByPlating, bottleneckByPlating: stockBottleneckByPlating } = buildableFromComponents(p, compLib)
    const totalStockQty = totalStock ?? 0
    const platings = [...new Set(variants.map(v => v.plating_name).filter(Boolean))]
    const brands = [...new Set(variants.map(v => v.brand_code || fallbackBrand).filter(Boolean))]
    // The first gallery image is the chosen hero (MAIN badge in the editor);
    // fall back to the first variant image only when no gallery image exists.
    const image = galleryUrl(p.gallery?.[0]) || variants.find(v => v.image)?.image || ''
    // Every gallery photo, for the card carousel (CardImageCarousel) — free,
    // p.gallery is already on the doc. Same derivation as FigurineShop's
    // customer-facing card.
    const images = (Array.isArray(p.gallery) ? p.gallery : [])
      .map(g => ({ url: galleryUrl(g), caption: g?.caption || '' }))
      .filter(g => g.url)
    if (!images.length && image) images.push({ url: image, caption: '' })
    // Show the full SKU prefix in the code when the design has a single brand
    // (e.g. UA061-231, D0002-001). Multi-brand designs show the shared base
    // code + per-brand chips so the prefix letters aren't lost.
    const brandPrefix = brands.length === 1 ? brands[0] : ''
    // brand_code already carries the full prefix (e.g. "UA"); never append a body
    // letter or it doubles up (UA + A + 062 = UAA062).
    const code = [`${brandPrefix}${designNo}`, p.format_code].filter(Boolean).join('-')
    // Sort by the best (lowest) rank among the product's brands, so a multi-brand
    // design (e.g. D / A) sorts with its primary series instead of falling into
    // the default bucket after U/UA.
    const sortRank = brands.length ? Math.min(...brands.map(brandSortRank)) : brandSortRank(brandPrefix)
    return {
      id: p.id,
      code,
      brandPrefix,
      sortRank,
      multiBrand: brands.length > 1,
      name: p.description || p.design_name || code,
      design_type: p.design_type || p.category || '',
      product_type: p.product_type || '',
      size: p.size,
      active: p.active !== false,
      status: ['stock', 'concept', 'retired'].includes(p.status) ? p.status : 'active',
      variants, platings, brands, image, images,
      skus: variants.map(v => v.sku).filter(Boolean),
      minPrice: prices.length ? Math.min(...prices) : null,
      maxPrice: prices.length ? Math.max(...prices) : null,
      totalStock: totalStockQty,
      exportAvailability: { qty: totalStock, byPlating: stockByPlating },
      stockByPlating: stockByPlating || {},
      stockBottleneckByPlating: stockBottleneckByPlating || {},
      skuCount: variants.length,
      colorCodes,
      colorCount: colorCodes.length,
      mixes: p.crystal_mixes,
      recipes: p.crystal_components?.mixes,
    }
  }), [products, compLib])

  const hasOfferedRecipes = items.some(item => item.colorCodes.some(code => item.recipes?.[code]?.length))
  useEffect(() => {
    if (!canReadCrystalStock || !hasOfferedRecipes) return
    let active = true
    loadCrystals().then(crystals => {
      if (active) setStockColours(new Map(crystals.map(crystal => [crystal.code, crystal.colour.toUpperCase()])))
    })
    return () => { active = false }
  }, [canReadCrystalStock, hasOfferedRecipes])

  const categories = useMemo(() => [...new Set(items.map(s => s.design_type).filter(Boolean))].sort(), [items])
  const productTypes = useMemo(() => [...new Set(items.map(s => s.product_type).filter(Boolean))].sort(), [items])

  const [cat, setCat] = useCatalogueFilter('rf-cat', categories, filtersReady)
  const [ptype, setPtype] = useCatalogueFilter('rf-ptype', productTypes, filtersReady)

  const filtered = useMemo(() => items.filter(s => {
    const q = search.toLowerCase()
    const matchSearch = !q || s.name?.toLowerCase().includes(q) || s.code?.toLowerCase().includes(q)
      || s.skus.some(sku => sku?.toLowerCase().includes(q))
    const matchCat = !cat || s.design_type === cat
    const matchPtype = !ptype || s.product_type === ptype
    const matchPlating = true
    const matchStatus = status === 'all' || s.status === status
    const matchStock = !stockOnly || s.status === 'stock' && s.totalStock > 0
    return matchSearch && matchCat && matchPtype && matchPlating && matchStatus && matchStock
  })
    // B-series accessories sort after the classic figurine series; stable sort
    // keeps the Firestore design_code order within each brand-priority group.
    .sort((a, b) => a.sortRank - b.sortRank),
  [items, search, cat, ptype, status, stockOnly])

  const { visible, count: visibleCount, loadMore } = useCataloguePagination(filtered, 'rf-page', JSON.stringify([search, cat, ptype, status, stockOnly]), 'range-last-id')
  useEffect(() => {
    if (loading) return
    const lastId = sessionStorage.getItem('range-last-id')
    const el = lastId && document.getElementById(`range-card-${lastId}`)
    if (el) { el.scrollIntoView({ block: 'center' }); sessionStorage.removeItem('range-last-id') }
  }, [loading, products, visibleCount])

  const statusCounts = useMemo(() => ({
    all: items.length,
    active: items.filter(s => s.status === 'active').length,
    stock: items.filter(s => s.status === 'stock').length,
    concept: items.filter(s => s.status === 'concept').length,
    retired: items.filter(s => s.status === 'retired').length,
  }), [items])

  const totalSkus = items.reduce((n, s) => n + s.skuCount, 0)
  const totalValue = filtered.reduce((sum, s) =>
    sum + s.variants.reduce((a, v) => a + (v.ws_price_usd && v.stock_finished > 0 ? v.ws_price_usd * v.stock_finished : 0), 0), 0)

  // Empty-state: offer to seed from the bundled active sheet
  if (!loading && products.length === 0) {
    return (
      <div className="p-4 md:p-6 max-w-xl">
        <h1 className="text-xl md:text-2xl mb-4">Crystocraft Range</h1>
        <div className="card p-6">
          <p className="text-sm text-ink-80 mb-1">No figurine products in the database yet.</p>
          <p className="text-sm text-ink-60 mb-4">
            Import the active catalogue ({rangeData.products.length} designs · {rangeData.products.reduce((n, p) => n + (p.variants || []).length, 0)} SKUs)
            from your working sheet. You can then edit any of them.
          </p>
          <div className="flex gap-2">
            <button onClick={handleSeed} disabled={seeding} className="btn-primary">
              {seeding ? 'Importing…' : `Import ${rangeData.products.length} designs`}
            </button>
            <Link to="/range/new?quick=1" className="btn-secondary">+ New product</Link>
          </div>
          {seedLog && <p className="text-xs font-mono text-ink-60 mt-3">{seedLog}</p>}
        </div>
      </div>
    )
  }

  return (
    <div className="p-4 md:p-6">
      {loading && <LoadingBar />}

      {importing && (
        <ErpProductImport products={products} onClose={() => setImporting(false)} />
      )}
      {cataloguing && <RangeCatalogueExport onClose={() => setCataloguing(false)}
        filteredProductIds={filtered.map(item => item.id)}
        availabilityById={Object.fromEntries(items.map(item => [item.id,item.exportAvailability]))} />}

      <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-3 mb-1">
        <div>
          <h1 className="text-xl md:text-2xl">Crystocraft Range</h1>
          <p className="text-sm text-ink-60 mt-0.5">{filtered.length} of {items.length} products · {totalSkus} SKUs</p>
          <p className="text-xs text-ink-60">Stock value ≈ ${Math.round(totalValue).toLocaleString()} USD (WS)</p>
        </div>
        <div className="flex gap-2 shrink-0 flex-wrap justify-end">
          {/* Importing is the faster path when JES already has the design —
              it fills the code, description and the FM components from the
              ERP BOM. "New product" stays for designs the ERP has never seen. */}
          <button type="button" onClick={() => setCataloguing(true)} className="btn-secondary text-sm text-center">
            Download catalogue
          </button>
          <button type="button" onClick={() => setImporting(true)} className="btn-secondary text-sm text-center">
            Import from ERP
          </button>
          <Link to="/range/new?quick=1" className="btn-primary text-sm text-center">+ New product</Link>
        </div>
      </div>
      {seedLog && <p className="text-xs font-mono text-ink-60 mb-2">{seedLog}</p>}

      {/* Lifecycle filter. 'Retired Stock' and 'Retired — Sold Out' are the
          same state either side of the stock running out. */}
      <div className="inline-flex rounded-none border border-ivory-dark overflow-hidden mt-3">
        {[
          { v: 'all', label: 'All' },
          ...RANGE_STATUSES.map(s => ({ v: s.value, label: s.label })),
        ].map(t => (
          <button key={t.v} onClick={() => { setStatus(t.v); sessionStorage.setItem('rf-status', t.v) }}
                  className={`px-3 py-1.5 text-sm border-l first:border-l-0 border-ivory-dark transition-colors
 ${status === t.v ? 'bg-ink text-white' : 'bg-white text-ink-70 hover:bg-ivory-dark'}`}>
            {t.label} <span className="opacity-60">{statusCounts[t.v]}</span>
          </button>
        ))}
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-2 my-5 sm:flex-wrap sm:items-center">
        <input type="text" placeholder="Search name, code or SKU…" className="input w-full sm:flex-1 sm:min-w-0"
               value={search} onChange={e => { setSearch(e.target.value); sessionStorage.setItem('rf-search', e.target.value) }} />
        <div className="flex gap-2">
          <select className="input flex-1 sm:flex-none sm:w-auto min-w-0" value={ptype} onChange={e => { setPtype(e.target.value); sessionStorage.setItem('rf-ptype', e.target.value) }}>
            <option value="">All product cats</option>
            {productTypes.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
          <select className="input flex-1 sm:flex-none sm:w-auto min-w-0" value={cat} onChange={e => { setCat(e.target.value); sessionStorage.setItem('rf-cat', e.target.value) }}>
            <option value="">All design cats</option>
            {categories.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>
        <label className="flex items-center gap-2 text-sm text-ink-80 sm:px-2 cursor-pointer select-none">
          <input type="checkbox" checked={stockOnly} onChange={e => { setStockOnly(e.target.checked); sessionStorage.setItem('rf-stock', e.target.checked ? '1' : '') }} />
          In stock only
        </label>
      </div>

      {filtered.length === 0 ? (
        <div className="text-center py-20 text-ink-60">No products match your filters.</div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3 md:gap-4">
          {visible.map(s => <ProductCard key={s.id} s={s} colorLookup={colorLookup}
                                         stockColours={canReadCrystalStock ? stockColours : null} />)}
        </div>
      )}
      {visible.length < filtered.length && (
        <div className="flex justify-center mt-6">
          <button type="button" className="btn-secondary min-h-[44px]" onClick={loadMore}>
            Load more ({filtered.length - visible.length} remaining)
          </button>
        </div>
      )}
    </div>
  )
}

// Mix recipes store stock item codes; older mixes already contain colour codes.
function Swatch({ code, mixes, recipes, stockColours, lookup }) {
  const ASSORTED = 'repeating-conic-gradient(#bbb 0% 25%, #eee 0% 50%)'
  const single = lookup[code]
  let bg = single?.swatch || ASSORTED
  let title = single?.name ? `${code} — ${single.name}` : code
  let swatches = []
  const recipe = recipes?.[code]
  if (Array.isArray(recipe) && recipe.length) {
    if (stockColours) {
      const colourCodes = [...new Set(recipe.filter(line => Number(line?.qty) > 0)
        .map(line => stockColours.get(String(line.code ?? '').trim().toUpperCase())))]
      const parts = colourCodes.map(c => c && lookup[c])
      const confirmed = parts.filter(part => part?.swatch)
      const incomplete = confirmed.length !== parts.length
      if (confirmed.length) {
        swatches = confirmed.slice(0, incomplete ? 2 : 3).map(part => part.swatch)
        if (incomplete) swatches.push('#bbb')
        title = `${code} (mix) · ${confirmed.map(part => part.name || part.code).join(', ')}${incomplete ? ' · Some colours unavailable' : ''}`
      } else {
        title = `${code} (mix) · Recipe colours unavailable`
      }
    }
  } else if (!single?.swatch && Array.isArray(mixes?.[code]) && mixes[code].length) {
    swatches = mixes[code].map(c => lookup[c]?.swatch).filter(Boolean)
    title = `${code} (mix): ${mixes[code].join(', ')}`
  } else if (!single?.swatch && isMixCode(code)) {
    title = `${code} (mix) · No recipe saved`
  }
  const visibleSwatches = swatches.slice(0, 3)
  if (visibleSwatches.length > 1) {
    const segment = 100 / visibleSwatches.length
    bg = `conic-gradient(${visibleSwatches.map((c, i) => `${c} ${i * segment}% ${(i + 1) * segment}%`).join(', ')})`
  } else if (visibleSwatches.length === 1) {
    bg = visibleSwatches[0]
  }
  // Faceted-gem octagon to read as cut crystal (matches the customer storefront).
  const OCT = 'polygon(30% 0,70% 0,100% 30%,100% 70%,70% 100%,30% 100%,0 70%,0 30%)'
  return <span role="img" aria-label={title} className="inline-block shrink-0"
               style={{ width: 14, height: 14, clipPath: OCT, background: bg }} title={title} />
}

function ProductCard({ s, colorLookup = {}, stockColours }) {
  // Show buildable chips for any product with component stock data.
  // Last-stock: fixed pool. MTO: parts ready for fast assembly, reorderable when 0.
  const platingEntries = Object.entries(s.stockByPlating || {})
  const sb = !platingEntries.length && s.totalStock > 0 ? stockBadge(s.totalStock) : null
  // The card advertises the colours ticked on the product's variations.
  const crystalCodes = s.colorCodes
  const isRetired = s.status === 'retired'
  return (
    <Link to={`/range/${s.id}`} id={`range-card-${s.id}`}
          onClick={() => sessionStorage.setItem('range-last-id', s.id)}
          className={`card overflow-hidden flex flex-col hover:border-brand-300 transition-colors group ${isRetired ? 'opacity-50 grayscale' : ''}`}>
      <div className="aspect-square bg-white flex items-center justify-center overflow-hidden border-b border-ivory-dark relative">
        <CardImageCarousel images={s.images} alt={s.name} imgClassName="object-cover"
          fallback={<Gem size={30} strokeWidth={1.25} className="text-platinum" />} />
        <span className={`absolute top-1.5 left-1.5 badge ${STATUS_META[s.status]?.badge || ''}`}>
          {STATUS_META[s.status]?.label || s.status}
        </span>
        {!s.active && <span className="absolute top-7 left-1.5 badge bg-warm-grey text-ink-70">Hidden</span>}
        {(s.skuCount > 1 || s.colorCount > 0) && (
          <span className="absolute bottom-1.5 left-1.5 text-2xs bg-ink/70 text-white px-1.5 py-0.5 rounded-none">
            {s.skuCount > 1 ? `${s.skuCount} platings` : ''}
            {s.skuCount > 1 && s.colorCount > 0 ? ' · ' : ''}
            {s.colorCount > 0 ? `${s.colorCount} colours` : ''}
          </span>
        )}
        <span className="absolute bottom-1.5 right-1.5 text-2xs uppercase tracking-wide bg-ink/70 text-white px-1.5 py-0.5 opacity-0 group-hover:opacity-100 transition-opacity">Edit</span>
      </div>
      <div className="p-3 flex flex-col gap-1.5 flex-1">
        <div className="flex items-center gap-1">
          {s.platings.length > 0
            ? s.platings.map(p => (
                <span key={p} className="inline-block w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ background: PLATING_DOT[p] || '#ccc' }} title={p} />
              ))
            : <span className="inline-block w-2.5 h-2.5 rounded-full shrink-0 bg-warm-grey" />}
          <span className="text-2xs text-ink-60 uppercase tracking-wide font-label ml-1 truncate">
            {s.platings.join(' · ') || '—'}
          </span>
        </div>
        <h3 className="text-sm leading-tight text-ink line-clamp-2" title={s.name}>{s.name}</h3>
        <div className="flex items-center gap-1 flex-wrap">
          <p className="text-2xs text-ink-60 font-mono">{s.code}</p>
          {s.multiBrand && s.brands.map(b => (
            <span key={b} className="text-2xs uppercase tracking-wide bg-ivory text-ink-60 border border-ivory-dark rounded-none px-1 leading-tight"
                  title={`Also available in ${BRAND_NAME[b] || b}`}>{b}</span>
          ))}
        </div>
        <p className="text-2xs text-ink-60">{s.size}</p>
        {crystalCodes.length > 0 && (
          <div className="flex items-center gap-1 flex-wrap" title="Crystal colours">
            {crystalCodes.slice(0, 12).map(code => (
              <Swatch key={code} code={code} mixes={s.mixes} recipes={s.recipes}
                      stockColours={stockColours} lookup={colorLookup} />
            ))}
            {crystalCodes.length > 12 && <span className="text-2xs text-ink-60">+{crystalCodes.length - 12}</span>}
          </div>
        )}
        <div className="mt-auto pt-1.5 flex items-center justify-between gap-2 flex-wrap">
          <span className="text-base text-ink truncate">{priceRange(s.minPrice, s.maxPrice)}</span>
          {platingEntries.length > 0 && (
            <div className="flex items-center gap-1 flex-wrap justify-end">
              {platingEntries.map(([p, n]) => {
                const bn = s.stockBottleneckByPlating?.[p]
                const tip = bn ? `Limited by ${bn}` : `${p}: ${n} buildable`
                return (
                  <span key={p} title={tip}
                        className={`badge whitespace-nowrap shrink-0 text-2xs cursor-help ${n <= 0 ? 'bg-red-100 text-red-700' : n < 50 ? 'bg-amber-100 text-amber-700' : 'bg-emerald-100 text-emerald-700'}`}>
                    {p}: {n}
                  </span>
                )
              })}
            </div>
          )}
          {sb && <span className={`badge whitespace-nowrap shrink-0 ${sb.cls}`}>{sb.label}</span>}
        </div>
      </div>
    </Link>
  )
}
