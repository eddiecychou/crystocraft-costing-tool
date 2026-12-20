import { coverageLabel, HIDDEN, PUBLISHED } from '../domain/corporateCoverage'
import { completeGroups } from '../domain/corporateGroup'
import { visibleCorporate } from '../domain/corporatePublication'
import { useCan } from '../access'
import useCatalogueFilter from '../hooks/useCatalogueFilter'
import { useState, useEffect, useRef, useMemo } from 'react'
import { collection, query, orderBy, onSnapshot, getDocs } from 'firebase/firestore'
import { db } from '../firebase'
import { Link } from 'react-router-dom'
import { CATEGORIES, PRODUCT_STATUSES, productStatusOf } from '../constants'
import LoadingBar from '../components/LoadingBar'
import { Package } from 'lucide-react'
import CardImageCarousel from '../components/CardImageCarousel'
import { buildCardImages } from '../cardImages'
import useInViewOnce from '../hooks/useInViewOnce'

const PAGE_SIZE = 24

// Keep the first position in catalogue order, but use the configured cover.
// Validate before filtering so a match on a secondary version opens that record.
function catalogueCards(products) {
  const groups = new Map(products.map(p => [p.id, p.portal_group]))
  const byMember = new Map()
  for (const { group, members } of completeGroups(products.filter(visibleCorporate), groups)) {
    const card = {
      title: group.title,
      rows: members.map((product, i) => ({ product, label: group.labels[i] })),
    }
    for (const member of members) byMember.set(member.id, card)
  }
  return [...new Set(products.map(product => byMember.get(product.id) || { rows: [{ product }] }))]
}

// One loader per product for this visit. Filter changes may unmount the
// card while the read is pending. Share that read and discard failed loads.
function cardGallery(id, heroImage) {
  let request
  return () => {
    request ??= getDocs(query(collection(db, 'products', id, 'images'), orderBy('sort_order')))
      .then(snap => buildCardImages(snap.docs.map(d => d.data()), heroImage))
      .catch(error => { request = null; throw error })
    return request
  }
}

export default function Products() {
  const [products, setProducts] = useState([])
  const [loading, setLoading]   = useState(true)
  const [search, setSearch]         = useState(() => sessionStorage.getItem('pf-search') || '')
  const [filterCat, setFilterCat]   = useCatalogueFilter('pf-cat', CATEGORIES, true)
  const [filterStatus, setFilterStatus] = useCatalogueFilter('pf-status', PRODUCT_STATUSES.map(s => s.value), true)
  const [visibleCount, setVisibleCount] = useState(() => Number(sessionStorage.getItem('pf-visible')) || PAGE_SIZE)
  const filtersMounted = useRef(false)

  useEffect(() => {
    const q = query(collection(db, 'products'), orderBy('createdAt', 'desc'))
    const galleries = new Map()
    return onSnapshot(q, snap => {
      // A changed product (including a replaced or removed hero) needs a
      // fresh gallery. Keep the other cards warm across live list updates.
      for (const change of snap.docChanges?.() ?? []) galleries.delete(change.doc.id)
      setProducts(snap.docs.map(d => {
        const product = d.data()
        if (!galleries.has(d.id)) galleries.set(d.id, cardGallery(d.id, product.heroImage))
        return { ...product, id: d.id, loadGallery: galleries.get(d.id) }
      }))
      setLoading(false)
    })
  }, [])

  // After returning from a product (or its sub-pages like pricing), scroll the
  // last-opened card back into view instead of resetting to the top — so you can
  // work through products one by one. Id-based (scrollIntoView) rather than a
  // pixel scrollTop, so it survives the list height settling and deep nav.
  useEffect(() => {
    if (loading) return
    const lastId = sessionStorage.getItem('products-last-id')
    if (!lastId) return
    const el = document.getElementById(`product-card-${lastId}`) ||
      document.getElementById(`product-version-${lastId}`)
    if (el) {
      el.scrollIntoView({ block: 'center' })
      sessionStorage.removeItem('products-last-id')
    }
  }, [loading, products])

  const can = useCan()
  const canPrice = can('pricing')
  const [needsPricing, setNeedsPricing] = useState(() => sessionStorage.getItem('pf-needs-pricing') === '1')
  const coverage = useMemo(() => {
    if (!canPrice) return null
    const labels = new Map(), review = new Set()
    let published = 0
    for (const product of products) {
      const label = coverageLabel(product)
      labels.set(product.id, label)
      if (label === PUBLISHED) published++
      else if (label !== HIDDEN) review.add(product.id)
    }
    return { published, labels, review }
  }, [products, canPrice])

  const cards = useMemo(() => catalogueCards(products), [products])
  const term = search.trim().toLowerCase()
  const filtered = cards.map(({ title, rows }) => ({
    title,
    rows: rows.filter(({ product: p, label }) => {
      if (coverage && needsPricing && !coverage.review.has(p.id)) return false
      if (filterCat && p.category !== filterCat) return false
      if (filterStatus && productStatusOf(p.status).value !== filterStatus) return false
      return !term || [p.name, title, label].some(s => s?.toLowerCase().includes(term))
    }),
  })).filter(card => card.rows.length)
  const visible = filtered.slice(0, visibleCount)

  useEffect(() => {
    if (!filtersMounted.current) { filtersMounted.current = true; return }
    setVisibleCount(PAGE_SIZE)
    sessionStorage.setItem('pf-visible', String(PAGE_SIZE))
  }, [search, filterCat, filterStatus, needsPricing])

  return (
    <div className="p-6">
      {loading && <LoadingBar />}

      <div className="flex items-center justify-between mb-4">
        <div>
          <h1 className="text-xl md:text-2xl text-ink">Products</h1>
          <p className="text-sm text-ink-60 mt-0.5">{cards.length === products.length ? `${products.length} items in catalogue` :
            `${cards.length} cards · ${products.length} product records`}</p>
        </div>
        <Link to="/products/new" className="btn-primary text-sm">+ New</Link>
      </div>

      {coverage && !loading && (
        <div className="flex flex-wrap gap-2 items-center mb-4 text-sm">
          <span className="text-ink-70">Portal pricing · {coverage.published} of {coverage.published + coverage.review.size} products have published prices</span>
          <button type="button" aria-pressed={needsPricing} className={needsPricing ? 'tag-active' : 'tag-clickable'}
            onClick={() => {
              sessionStorage.setItem('pf-needs-pricing', needsPricing ? '0' : '1')
              setNeedsPricing(!needsPricing)
            }}>
            Needs pricing review ({coverage.review.size}){needsPricing ? ' ×' : ''}
          </button>
        </div>
      )}

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-2 mb-5">
        <input
          type="text"
          placeholder="Search…"
          className="input w-full sm:flex-1"
          value={search}
          onChange={e => { setSearch(e.target.value); sessionStorage.setItem('pf-search', e.target.value) }}
        />
        <div className="flex gap-2">
          <select className="input flex-1 sm:flex-none sm:w-auto" value={filterCat} onChange={e => { setFilterCat(e.target.value); sessionStorage.setItem('pf-cat', e.target.value) }}>
            <option value="">All categories</option>
            {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
          <select className="input flex-1 sm:flex-none sm:w-auto" value={filterStatus} onChange={e => { setFilterStatus(e.target.value); sessionStorage.setItem('pf-status', e.target.value) }}>
            <option value="">All statuses</option>
            {PRODUCT_STATUSES.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
          </select>
        </div>
      </div>

      {/* Grid */}
      {filtered.length === 0 && !loading ? (
        <div className="text-center py-20 text-ink-60">
          {products.length === 0 ? 'No products yet — add your first one.' : 'No products match your filters.'}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {visible.map(({ title, rows }) => (
            <article className="card overflow-hidden flex flex-col hover:border-brand-300" key={rows[0].product.id}>
              {rows.map(({ product, label }, i) => (
                <ProductCard key={product.id} product={product} coverage={coverage?.labels.get(product.id)}
                  title={title} label={label} secondary={i > 0} />
              ))}
            </article>
          ))}
        </div>
      )}
      {visible.length < filtered.length && (
        <div className="flex justify-center mt-6">
          <button type="button" className="btn-secondary text-sm"
            onClick={() => setVisibleCount(n => {
              const next = n + PAGE_SIZE
              sessionStorage.setItem('pf-visible', String(next))
              return next
            })}>
            Load more ({filtered.length - visible.length} remaining)
          </button>
        </div>
      )}
    </div>
  )
}

const fmtTierPrice = (val, cur) => {
  const dp = cur === 'HKD' ? 1 : 2
  return (Number(val) || 0).toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: dp })
}

function ProductCard({ product: p, coverage, title, label, secondary }) {
  const [cardRef, inView] = useInViewOnce()
  const publishedTiers = Array.isArray(p.pricing_summary) ? p.pricing_summary : null
  const [tiers, setTiers] = useState(publishedTiers)
  const tiersRequested = useRef(false)
  const status = productStatusOf(p.status)
  const isRetired = status.value === 'retired'

  // Newly published products carry the small card-ready price summary on the
  // parent document. Legacy products fetch their tiers only when the card is
  // about to be seen, rather than all catalogue cards querying at once.
  const loadLegacyTiers = () => {
    if (tiers !== null || tiersRequested.current) return
    tiersRequested.current = true
    getDocs(query(collection(db, 'products', p.id, 'pricing_tiers'), orderBy('quantity')))
      .then(snap => setTiers(snap.docs.map(d => d.data()).filter(t => t.price_hkd)))
      .catch(() => setTiers([]))
  }

  useEffect(() => {
    if (inView) loadLegacyTiers()
  }, [inView])

  // A cached hero buys time until the photo actually enters the viewport.
  // Missing heroes retain the early lookup. Visible cards still verify the
  // live gallery for stale URLs, dots and touch navigation without hover.
  const [photoRef, photoVisible] = useInViewOnce('0px')
  const [intent, setIntent] = useState(0)
  const failed = useRef(false)
  const [loaded, setLoaded] = useState(null)
  const showGallery = !secondary && (photoVisible || (!p.heroImage && inView) || intent > 0)
  const fallback = p.heroImage ? [{ url: p.heroImage, caption: '' }] : []
  const images = loaded?.source === p.loadGallery ? loaded.images : fallback

  useEffect(() => {
    if (!showGallery) return
    let active = true
    failed.current = false
    const source = p.loadGallery
    source().then(result => {
      if (active) setLoaded({ source, images: result })
    }).catch(() => {
      // Leave the cached hero visible. A later interaction can retry.
      if (active) failed.current = true
    })
    return () => { active = false }
  }, [showGallery, p.loadGallery, intent])

  const requestGallery = () => {
    if (!showGallery || failed.current) setIntent(n => n + 1)
  }
  const interact = () => { loadLegacyTiers(); requestGallery() }

  return (
    <Link to={`/products/${p.id}`} id={`${secondary ? 'product-version' : 'product-card'}-${p.id}`}
      onMouseEnter={interact} onFocus={interact}
      ref={cardRef}
      onClick={() => sessionStorage.setItem('products-last-id', p.id)}
      className={`transition-colors flex flex-col ${secondary ? 'border-t border-ivory-dark' : ''} ${label ? 'hover:bg-brand-50' : 'flex-1'} ${isRetired ? 'opacity-50 grayscale' : ''}`}>
      {!secondary && <div ref={photoRef} onTouchStart={requestGallery} className="aspect-square bg-ivory-dark flex items-center justify-center overflow-hidden relative">
        <CardImageCarousel images={images} alt={p.name}
          onImageError={requestGallery}
          fallback={<Package size={40} strokeWidth={1.25} className="text-platinum" />} />
      </div>}
      <div className="p-4 flex flex-col gap-1 flex-1">
        {title && !secondary && <>
          <h3 className="text-ink text-sm leading-tight">{title}</h3>
          <p className="text-xs text-ink-60 mb-2">{p.category}</p>
        </>}
        <div className="flex items-start justify-between gap-2">
          {label ? <span className="text-brand-600 text-sm break-words min-w-0" title={p.name}>{label} →</span>
            : <h3 className="text-ink text-sm leading-tight">{p.name}</h3>}
          <span className={`badge-${status.value} shrink-0`}>{status.label}</span>
        </div>
        {!label && <p className="text-xs text-ink-60">{p.category}</p>}
        {!label && p.description && <p className="text-xs text-ink-70 mt-1 line-clamp-2">{p.description}</p>}

        {coverage && <p className="text-xs mt-2 text-ink-60">Portal · {coverage}</p>}
        {/* Pricing tiers */}
        {tiers && tiers.length > 0 && (
          <div className="mt-2 pt-2 border-t border-warm-grey flex flex-wrap gap-x-3 gap-y-1">
            {tiers.map(t => (
              // price_hkd (written fresh on every publish, always in HKD) is the single
              // source of truth. Legacy sell_price/sell_currency fields are ignored —
              // they were never updated on publish and caused stale/mislabelled prices.
              <span key={t.quantity} className="text-xs text-ink-80">
                <span className="font-semibold text-ink">HKD {fmtTierPrice(t.price_hkd, 'HKD')}</span>
                <span className="text-ink-60"> @ {t.quantity.toLocaleString()} pcs</span>
              </span>
            ))}
          </div>
        )}
        {tiers && tiers.length === 0 && (
          <p className="mt-2 pt-2 border-t border-warm-grey text-xs text-platinum italic">No pricing set</p>
        )}
      </div>
    </Link>
  )
}
