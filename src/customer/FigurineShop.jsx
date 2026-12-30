import { RateNotice, usePortalRates } from './PortalRates'
import CatalogueDownload from './CatalogueDownload'
import { useCustomerCatalogue } from '../hooks/useCustomerCatalogue'
import useCatalogueFilter from '../hooks/useCatalogueFilter'
import { useState, useEffect, useMemo } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Gem, X } from 'lucide-react'
import { designNumber, brandLetter, galleryUrl, RANGE_FORMAT_CODES, RANGE_STATUS_CUSTOMER, RANGE_STATUSES, brandSortRank } from '../constants'
import { convertFromUSD, fmtMoney } from '../currency'
import { useFormatMoq } from '../formatMoq'
import { newFirst } from '../newArrivals'
import CollectionBand from './CollectionBand'
import { collectionProducts } from '../catalogueCollections'
import FavHeart from './FavHeart'
import { CatalogueCategories, CatalogueEmpty, CatalogueStatus } from './CatalogueControls'
import CardImageCarousel from '../components/CardImageCarousel'
import useCataloguePagination from '../hooks/useCataloguePagination'

const EMPTY_PRODUCTS = []
const FORMAT_LABEL = Object.fromEntries(RANGE_FORMAT_CODES.map(f => [f.code, f.label]))
// Normalise a design number the same way designGroupKey does (strip leading zeros).
const normDesign = raw => {
  const s = String(raw ?? '').trim()
  return /^\d+$/.test(s) ? String(parseInt(s, 10)) : s
}

export default function FigurineShop({ profile }) {
  const { data, loading, error, retry } = useCustomerCatalogue(profile, null, true)
  const products = data?.products || EMPTY_PRODUCTS
  const filtersReady = !!data
  // Filters persist across a detail visit (sessionStorage) so returning to the
  // catalogue keeps your search/category/status instead of resetting.
  const [search, setSearch] = useState(() => sessionStorage.getItem('fs-search') || '')
  const [statusFilter, setStatusFilter] = useCatalogueFilter('fs-status', RANGE_STATUSES.filter(s => s.value !== 'retired').map(s => s.value), true)   // '' = all lifecycle statuses
  const [coll, setColl] = useState(null)   // applied Shop-by collection
  const [params, setParams] = useSearchParams()
  const { labels: formatLabels } = useFormatMoq()
  const designFilter = params.get('design') ? normDesign(params.get('design')) : ''
  const formatFilter = params.get('format') || ''
  const fx = usePortalRates(profile, { range: true })
  const { rates } = fx
  const cur = profile?.base_currency || 'USD'

  const net = usd => usd == null ? null : convertFromUSD(usd, profile, rates)

  const items = useMemo(() => products.map(p => {
    const designNo = p.design_no || designNumber(p.design_code)
    const variants = p.variants
    const fallbackBrand = brandLetter(p.design_code) || 'D'
    const brands = [...new Set(variants.map(v => v.brand_code || fallbackBrand).filter(Boolean))]
    const prices = variants.map(v => v.customer_price_usd).filter(x => x != null)
    // First gallery image is the chosen hero; variant image is only a fallback.
    const image = galleryUrl(p.gallery?.[0]) || variants.find(v => v.image)?.image || ''
    // Every gallery photo, for the card carousel (CardImageCarousel). Free —
    // p.gallery is already on the product doc, unlike the corp catalogue's
    // images subcollection, so this needs no extra reads. Falls back to the
    // single variant image when a design has no gallery at all.
    const images = (Array.isArray(p.gallery) ? p.gallery : [])
      .map(g => ({ url: galleryUrl(g), caption: g?.caption || '' }))
      .filter(g => g.url)
    if (!images.length && image) images.push({ url: image, caption: '' })
    // Use variant brand_code (single-brand) or fallbackBrand (multi-brand) as prefix.
    // Never include body in the listing code — product codes are brand+design+format only.
    const brandPrefix = brands.length === 1 ? brands[0] : fallbackBrand
    const code = [`${brandPrefix}${designNo}`, p.format_code].filter(Boolean).join('-')
    // Rank by the best (lowest) rank among the product's brands so a multi-brand
    // design sorts with its primary series. Matches the admin product manager.
    const sortRank = brands.length ? Math.min(...brands.map(brandSortRank)) : brandSortRank(brandPrefix)
    return {
      id: p.id, code, brandPrefix, sortRank,
      design_key: normDesign(designNo),
      format_code: String(p.format_code || '').trim(),
      name: p.description || p.design_name || code,
      design_type: p.design_type || p.category || '',
      // Retired designs never reach this point (filtered out above).
      status: ['stock', 'concept'].includes(p.status) ? p.status : 'active',
      is_new: !!p.is_new,
      size: p.size, image, images,
      platings: [...new Set(variants.map(v => v.plating_name).filter(Boolean))],
      minNet: prices.length ? net(Math.min(...prices)) : null,
      maxNet: prices.length ? net(Math.max(...prices)) : null,
    }
  }), [products, rates, profile])

  const categories = useMemo(() => [...new Set(items.map(s => s.design_type).filter(Boolean))].sort(), [items])
  const [cat, setCat] = useCatalogueFilter('fs-cat', categories, filtersReady)
  const filtered = useMemo(() => {
    // A Shop-by collection narrows (and, for manual, orders) the base set.
    const q = search.trim().toLowerCase()
    const base = coll ? collectionProducts(coll, items, 'range') : items
    const out = base.filter(s => {
      const ms = !q || s.name?.toLowerCase().includes(q) || s.code?.toLowerCase().includes(q)
      const md = !designFilter || s.design_key === designFilter
      const mf = !formatFilter || s.format_code === formatFilter
      const mst = !statusFilter || s.status === statusFilter
      return ms && md && mf && mst && (coll || !cat || s.design_type === cat)
    })
    if (coll?.type === 'manual') return out
    return out.sort((a, b) => {
      // Customer discovery: NEW designs lead the list whatever their crystal
      // brand. Ranking by brand first (D/Bohemia → U/Swarovski → A/Asfour → M)
      // buried a new Swarovski or Asfour design below the entire Bohemia block
      // — a customer expects "what's new" up top regardless of code. Within
      // the new group, and within the rest, the brand-series order still holds.
      // Matches CorporateShop, which already sorts new-first.
      const byNew = newFirst(a, b)
      if (byNew) return byNew
      return a.sortRank - b.sortRank
    })
  }, [items, coll, search, cat, statusFilter, designFilter, formatFilter])

  const { visible, count: visibleCount, loadMore } = useCataloguePagination(filtered, 'fs-page', JSON.stringify([search, cat, statusFilter, designFilter, formatFilter, coll?.id || null]), 'fs-last-id')

  // After returning from a product detail, scroll the last-opened card back into
  // view so you can carry on browsing where you left off (not jump to the top).
  useEffect(() => {
    if (loading) return
    const lastId = sessionStorage.getItem('fs-last-id')
    if (!lastId) return
    const el = document.getElementById(`fig-card-${lastId}`)
    if (el) { el.scrollIntoView({ block: 'center' }); sessionStorage.removeItem('fs-last-id') }
  }, [loading, filtered, visibleCount])

  const formatName = formatLabels[formatFilter] || FORMAT_LABEL[formatFilter] || `Format ${formatFilter}`
  const clearMoqFilter = () => {
    const next = new URLSearchParams(params)
    next.delete('design'); next.delete('format')
    setParams(next, { replace: true })
  }

  const priceLabel = s => {
    if (!fx.ready) return '—'
    if (s.minNet == null) return 'Enquire'
    return s.minNet === s.maxNet ? fmtMoney(s.minNet, cur) : `${fmtMoney(s.minNet, cur)}–${fmtMoney(s.maxNet, cur)}`
  }

  if (loading || error) return <CatalogueStatus title="Crystocraft Range" error={error} retry={retry} />

  function selectCategory(value) {
    setColl(null)
    setCat(value)
    sessionStorage.setItem('fs-cat', value)
  }

  function clearFilters() {
    selectCategory('')
    setSearch('')
    sessionStorage.removeItem('fs-search')
    setStatusFilter('')
    sessionStorage.removeItem('fs-status')
    if (designFilter || formatFilter) clearMoqFilter()
  }

  return (
    <div>
      <div className="mb-5">
        <p className="eyebrow tracking-[0.08em] text-bronze mb-1.5">Catalogue</p>
        <h1 className="text-2xl md:text-3xl text-ink">Crystocraft Range</h1>
        <p className="text-sm text-ink-60 mt-0.5">{filtered.length} design{filtered.length === 1 ? '' : 's'}</p>
        <RateNotice fx={fx}/>
        {fx.ready && <CatalogueDownload key={JSON.stringify([profile?.id,profile?.customer_id,profile?.sensitive,profile?.status,profile?.base_currency])} range cards={filtered} products={products} profile={profile} rates={rates}/>}
      </div>
      {!designFilter && !formatFilter && (
        <CollectionBand catalogue="range" products={items} active={coll}
          onApply={c => { setColl(c); setCat(''); window.scrollTo({ top: 0 }) }} />
      )}
      {coll && (
        <div className="flex items-center justify-between gap-2 mb-4 px-3 py-2 bg-ink/5 border border-ivory-dark">
          <span className="text-sm text-ink-80">Showing <span className="font-medium">{coll.title}</span></span>
          <button onClick={() => setColl(null)} className="inline-flex items-center gap-1 text-sm text-ink-60 hover:text-ink shrink-0">
            <X size={14} /> Clear
          </button>
        </div>
      )}
      {(designFilter || formatFilter) && (
        <div className="flex items-center justify-between gap-2 mb-4 px-3 py-2 bg-gold/10 border border-gold/40">
          <span className="text-sm text-ink-80">
            Showing {designFilter ? <>designs in number <span className="font-mono font-medium">{designFilter}</span></> : <>all <span className="font-medium">{formatName}</span> designs</>} to help reach the minimum order quantity.
          </span>
          <button onClick={clearMoqFilter} className="inline-flex items-center gap-1 text-sm text-ink-60 hover:text-ink shrink-0">
            <X size={14} /> Clear
          </button>
        </div>
      )}
      <div className="mb-5 space-y-4">
        <input type="search" aria-label="Search catalogue" placeholder="Search name or code…" className="input w-full sm:max-w-xs"
          value={search} onChange={e => { setSearch(e.target.value); sessionStorage.setItem('fs-search', e.target.value) }} />
        <CatalogueCategories categories={categories} category={cat} collection={coll} onSelect={selectCategory} />
        {/* Lifecycle status filter — All / Made to Order / Retired Stock / Concept.
            Sold-out retired designs are filtered out of the list entirely. */}
        <div>
          <p className="label mb-1.5">Availability</p>
          <div className="flex flex-wrap gap-1.5">
            {/* Retired designs never reach `products` (filtered out above), so
                offering a Retired chip here would always show zero results. */}
            {[{ value: '', label: 'All' }, ...RANGE_STATUSES.filter(s => s.value !== 'retired')].map(s => (
              <button key={s.value || 'all'} onClick={() => { setStatusFilter(s.value); sessionStorage.setItem('fs-status', s.value) }}
                className={statusFilter === s.value ? 'tag-active' : 'tag-clickable'}>
                {s.label}
              </button>
            ))}
          </div>
        </div>
      </div>
      {filtered.length === 0 ? (
        <CatalogueEmpty filtered={!!(search.trim() || cat || coll || statusFilter || designFilter || formatFilter)} onClear={clearFilters} />
      ) : (
        <div className="mosaic-grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4">
          {visible.map(s => (
            <Link key={s.id} id={`fig-card-${s.id}`} to={`/shop/figurine/${s.id}`}
              onClick={() => sessionStorage.setItem('fs-last-id', s.id)}
              className="mosaic-tile flex flex-col group focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2">
              <div className="aspect-square bg-white flex items-center justify-center overflow-hidden border-b border-ivory-dark relative">
                <CardImageCarousel images={s.images} alt={s.name}
                  imgClassName="object-cover group-hover:scale-105 transition-transform duration-300"
                  fallback={<Gem size={30} strokeWidth={1.25} className="text-platinum" />} />
                {/* Badges stack top-left in a flex column — no magic top-8 offset
                    (UI-POLISH §3): status pill (when set) above the New pill. */}
                <div className="absolute top-1.5 left-1.5 flex flex-col items-start gap-1">
                  {RANGE_STATUS_CUSTOMER[s.status] && (
                    <span className={`badge ${RANGE_STATUS_CUSTOMER[s.status].cls}`}
                          title={RANGE_STATUS_CUSTOMER[s.status].tip}>
                      {RANGE_STATUS_CUSTOMER[s.status].label}
                    </span>
                  )}
                  {s.is_new && <span className="badge-active" title="New arrival">New</span>}
                </div>
                <FavHeart item={{ type: 'figurine', id: s.id, name: s.name, code: s.code, image: s.image }}
                  className="absolute top-1.5 right-1.5" />
              </div>
              <div className="p-3 flex flex-col gap-1 flex-1">
                <h3 className="text-sm leading-tight text-ink line-clamp-2" title={s.name}>{s.name}</h3>
                <p className="text-xs text-ink-60">
                  <span className="font-mono">{s.code}</span>{s.size ? ` · ${s.size}` : ''}
                </p>
                {s.platings.length > 0 && (
                  <p className="text-xs text-ink-60 truncate">{s.platings.join(' · ')}</p>
                )}
                <div className="mt-auto pt-1.5">
                  <span className="text-base text-ink font-medium">{priceLabel(s)}</span>
                </div>
              </div>
            </Link>
          ))}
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
