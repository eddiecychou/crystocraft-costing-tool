import { coverageLabel, HIDDEN, PUBLISHED } from '../domain/corporateCoverage'
import { SetSummary } from '../components/ProductSets'
import CorporateCardPrices from '../components/CorporateCardPrices'
import { optionPrices } from '../domain/corporateOptions'
import { DEFAULT_MARKUP } from '../pricingCore'
import { giftFilterLabel, withCustomLayouts } from '../domain/giftCategories'
import { catalogueCards, coverFor, displayCategory, displayGroups, displayPlan, sortDisplay } from '../domain/corporateDisplay'
import CorporateDisplayEditor from '../components/CorporateDisplayEditor'
import { visibleCorporate, publishedBasis, portalPublication, portalPrice } from '../domain/corporatePublication'
import { useCan, useRole } from '../access'
import useCatalogueFilter from '../hooks/useCatalogueFilter'
import { useState, useEffect, useRef, useMemo } from 'react'
import { doc, collection, query, orderBy, onSnapshot, getDocs } from 'firebase/firestore'
import { db } from '../firebase'
import { Link } from 'react-router-dom'
import { PRODUCT_STATUSES, productStatusOf } from '../constants'
import LoadingBar from '../components/LoadingBar'
import { Package } from 'lucide-react'
import CardImageCarousel from '../components/CardImageCarousel'
import { buildCardImages } from '../cardImages'
import useInViewOnce from '../hooks/useInViewOnce'

const PAGE_SIZE = 24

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

  const admin = useRole() === 'admin'
  const [display,setDisplay] = useState(null)
  const [editing,setEditing] = useState(false)
  const [saved,setSaved] = useState(false)
  const [displayError,setDisplayError] = useState(false)
  useEffect(() => {
    let version = 0
    const stop = onSnapshot(doc(db,'catalogue_display','corporate'), async snap=>{
      const request = ++version
      const value = snap.data() || {}
      try {
        const display = value.custom_layouts
          ? withCustomLayouts(value,(await getDocs(collection(db,'catalogue_display','corporate','custom'))).docs)
          : value
        if (version===request) { setDisplay(display); setDisplayError(false) }
      } catch { if (version===request) setDisplayError(true) }
    },()=>{version++;setDisplayError(true)})
    return ()=>{version++;stop()}
  }, [])
  const plan = useMemo(()=>displayPlan(display),[display])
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

  const cards = useMemo(() => catalogueCards(products, plan), [products, plan])
  const groups = useMemo(()=>displayGroups(cards),[cards])
  const [filterCat, setFilterCat] = useCatalogueFilter('pf-cat', groups.map(g=>g.label), !loading, '', giftFilterLabel)
  const selectedGroup = groups.find(g=>g.label===filterCat)
  const categoryPlan = display?.categories?.[selectedGroup?.id]
  const orderedCards = categoryPlan?.order?.length
    ? sortDisplay(cards,categoryPlan,c=>c.rows[0].product.id) : cards
  const term = search.trim().toLowerCase()
  const filtered = orderedCards.map(({ title, rows }) => ({
    title, category:displayCategory({title,rows}).label,
    rows: rows.filter(({ product: p, label }) => {
      if (coverage && needsPricing && !coverage.review.has(p.id)) return false
      if (filterStatus && productStatusOf(p.status).value !== filterStatus) return false
      return !term || [p.name, title, label].some(s => s?.toLowerCase().includes(term))
    }),
  })).filter(card => card.rows.length && (!filterCat || card.category===filterCat))
  const visible = filtered.slice(0, visibleCount).map(card => {
    const cover = coverFor(card.rows.map(r=>r.product),plan)
    // Keep the image and its detail link together. Never mutate the saved version order.
    return { ...card, rows:card.rows.slice().sort((a,b)=>Number(b.product === cover)-Number(a.product === cover)) }
  })

  useEffect(() => {
    if (!filtersMounted.current) { filtersMounted.current = true; return }
    setVisibleCount(PAGE_SIZE)
    sessionStorage.setItem('pf-visible', String(PAGE_SIZE))
  }, [search, filterCat, filterStatus, needsPricing])

  if (editing && admin && !displayError) return <CorporateDisplayEditor cards={cards} plan={plan} categories={display?.categories} initialCategory={selectedGroup?.id}
    revision={display?.revision ?? 0} close={didSave=>{ setSaved(didSave); setEditing(false) }}/>

  return (
    <div className="p-6">
      {saved && <p role="status" className="text-sm mb-3">Catalogue display saved.</p>}
      {displayError && <p role="alert" className="text-sm mb-3">Could not load display order. Reload to try again.</p>}
      {loading && <LoadingBar />}

      <div className="flex flex-wrap gap-2 items-center justify-between mb-4">
        <div>
          <h1 className="text-xl md:text-2xl text-ink">Products</h1>
          <p className="text-sm text-ink-60 mt-0.5">{cards.length === products.length ? `${products.length} items in catalogue` :
            `${cards.length} cards · ${products.length} product records`}</p>
        </div>
        <div className="flex gap-2">
          {admin && <button className="btn-secondary text-sm" disabled={!display || displayError || loading || !cards.length}
            onClick={()=>setEditing(true)}>Display order</button>}
          <Link to="/products/new" className="btn-primary text-sm">+ New</Link>
        </div>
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
      <div className="flex flex-col lg:flex-row gap-2 mb-5">
        <input
          type="text"
          placeholder="Search…"
          className="input w-full sm:flex-1"
          value={search}
          onChange={e => { setSearch(e.target.value); sessionStorage.setItem('pf-search', e.target.value) }}
        />
        <div className="flex flex-col sm:flex-row gap-2">
          <select aria-label="Category" className="input min-w-0 flex-1 sm:flex-none sm:w-auto" value={filterCat} onChange={e => { setFilterCat(e.target.value); sessionStorage.setItem('pf-cat', e.target.value) }}>
            <option value="">All categories</option>
            {groups.map(g => <option key={g.id} value={g.label}>{g.label}</option>)}
          </select>
          <select aria-label="Product status" className="input flex-1 sm:flex-none sm:w-auto" value={filterStatus} onChange={e => { setFilterStatus(e.target.value); sessionStorage.setItem('pf-status', e.target.value) }}>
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
          {visible.map(({ title, rows, category }) => (
            <article className="card overflow-hidden flex flex-col hover:border-brand-300" key={rows[0].product.id}>
              {rows.map(({ product, label }, i) => (
                <ProductCard key={product.id} product={product} coverage={coverage?.labels.get(product.id) ?? (!visibleCorporate(product) ? HIDDEN : null)}
                  title={title} category={category} label={label} secondary={i > 0} />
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

function ProductCard({ product: p, coverage, title, category, label, secondary }) {
  const draft = useRole() === 'admin' && p.set_costing_revision
  const [cardRef, inView] = useInViewOnce()
  const publishedTiers = Array.isArray(p.pricing_summary) ? p.pricing_summary : null
  const [legacyTiers, setTiers] = useState(null)
  const tiers = publishedTiers ?? legacyTiers
  const sets = portalPublication(p)
  const options = sets?.variants ? portalPrice(sets,null,[])?.options : tiers && p.corporate_options?.length
    ? optionPrices(p, tiers, publishedBasis(p), DEFAULT_MARKUP) : []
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
    if (inView && !draft) loadLegacyTiers()
  }, [inView, draft])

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
      <div className={label ? "px-3 py-2 flex flex-col gap-1" : "p-4 flex flex-col gap-1 flex-1"}>
        {title && !secondary && <>
          <h2 className="text-ink text-sm leading-tight">{title}</h2>
          <p className="text-xs text-ink-60 mb-2">{category}</p>
        </>}
        <div className="flex items-start justify-between gap-2">
          {label ? <span className="text-brand-600 text-sm break-words min-w-0" title={p.name}>{label} →</span>
            : <h2 className="text-ink text-sm leading-tight">{p.name}</h2>}
          <span className={`badge-${status.value} shrink-0`}>{status.label}</span>
        </div>
        {!label && <p className="text-xs text-ink-60">{category}</p>}
        {!label && p.description && <p className="text-xs text-ink-70 mt-1 line-clamp-2">{p.description}</p>}

        {coverage && <p className="text-xs text-ink-60">Portal · {coverage}</p>}
        {draft
          ? inView && <SetSummary product={p} compact />
          : <CorporateCardPrices tiers={tiers} options={options} />}
      </div>
    </Link>
  )
}
