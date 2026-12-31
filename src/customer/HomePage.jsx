import { PinnedUpdate } from './PortalUpdates'
import ProductMedia, { hasMotionSource } from '../components/ProductMedia'
import { hasCustomerBrandedImages } from '../customerCatalogueApi'
import { HomepagePriority } from './HomepagePriority'
import { useState, useEffect, useRef, useContext } from 'react'
import { Link } from 'react-router-dom'
import { Heart, ClipboardList, Receipt, Images, ArrowRight } from 'lucide-react'
import { useCustomerFeatured } from '../hooks/useCustomerCatalogue'
import { isNew } from '../newArrivals'
import { isGifImageUrl } from '../imageDownloadUrl'
import { LEAD_COUNT } from '../domain/homepagePreview'
import { videoPoster } from '../productVideo'
import { cardImageUrl } from '../cardImageUrl'
import { useCart, useFavourites } from './store'

import { loadProposal } from '../customerProposal'
import ProposalInviteCard from './ProposalInviteCard'
import { homeHero } from './homeHero'
import pillarFigurine from '../assets/customer/pillar-figurine.webp'
import pillarCorporate from '../assets/customer/pillar-corporate.webp'
import pillarCrystal from '../assets/customer/pillar-crystal.webp'
import { heroContent, pillarsSection, pillars, quickAccessSection, quickActions } from './homepageContent'

const ICONS = { Heart, ClipboardList, Receipt, Images }

// Which invite (if any) this customer should see on the homepage — a
// priority ladder, not a checklist: a published proposal outranks branded
// product photos existing, which outranks nothing extra (a brand-assets-
// only customer still reaches the portal via the quick-access tile, no
// banner needed for that quiet case — owner, post-launch feedback).
function useProposalInviteStatus(customerId, priority) {
  const [invite, setInvite] = useState(null) // 'proposal_ready' | 'collection_ready' | null
  useEffect(() => {
    let alive = true
    if (!customerId) { setInvite(null); return }
    ;(async () => {
      let next = null
      try {
        const proposal = await loadProposal(customerId)
        if (proposal?.status === 'published') next = 'proposal_ready'
      } catch { /* draft/missing — not an error, just nothing to show */ }
      if (!next && alive) {
        try {
          const images = priority ? priority.check(() => alive) : hasCustomerBrandedImages()
          if (await images) next = 'collection_ready'
        } catch { /* ignore — invite just won't show */ }
      }
      if (alive) setInvite({ customerId, priority, status: next })
    })()
    return () => { alive = false }
  }, [customerId, priority])
  return invite?.customerId === customerId && invite?.priority === priority ? invite?.status : null
}

const PILLAR_IMAGE = { figurine: pillarFigurine, corporate: pillarCorporate, crystal: pillarCrystal }

// A "New" pill for the featured tiles — square, Work Sans caps, same family as
// the storefront .badge (index.css), tinted to read on a photo.
function NewPill({ className = '' }) {
  return (
    <span className={`badge bg-white/90 text-ink backdrop-blur-sm ${className}`}>New</span>
  )
}

function FeaturedPhoto({ item, highlighted, photoRef, priority }) {
  const [previewReady, setPreviewReady] = useState(false)
  const [gifReady, setGifReady] = useState(false)
  const [nearby, setNearby] = useState(false)
  const gif = isGifImageUrl(item.image_url)
  const motion = hasMotionSource(item.image_url)
  // A video's preload="none" still fetches its poster. Keep distant media
  // unmounted until nearby, then let ProductMedia control actual playback.
  // Legacy GIF animations still wait even when the preview has priority.
  const defer = !priority || (gif && !motion)
  useEffect(() => {
    if (!defer || nearby) return
    if (!window.IntersectionObserver) {
      setNearby(true)
      return
    }
    const observer = new window.IntersectionObserver(([entry]) => {
      if (!entry?.isIntersecting) return
      setNearby(true)
      observer.disconnect()
    }, { rootMargin: '200px 0px' })
    observer.observe(photoRef.current)
    return () => observer.disconnect()
  }, [defer, nearby, photoRef])

  if (!priority && !nearby) return null
  const loading = priority ? 'eager' : 'lazy'
  const fetchPriority = priority ? 'high' : undefined

  const source = item.resizable_image && !gif ? cardImageUrl(item.image_url, highlighted ? 960 : 480) : item.image_url
  const photoClass = 'absolute inset-0 w-full h-full object-contain group-hover:scale-105 transition-transform duration-300'
  const preview = priority && item.card_preview
  if (motion) {
    const poster = preview || item.poster_url || (videoPoster(item.image_url) ? item.image_url : undefined)
    return (
      <>
        {priority && !preview && poster && <link rel="preload" as="image" href={poster} fetchpriority="high" />}
        <ProductMedia retainPoster src={item.image_url} poster={poster} alt="" className={photoClass} />
      </>
    )
  }
  if (gif && item.poster_url) {
    return (
      <>
        <img src={item.poster_url} alt="" loading={loading} fetchpriority={fetchPriority} decoding="async" className={`${photoClass} ${gifReady ? 'invisible' : ''}`}
          onLoad={() => setPreviewReady(true)} onError={() => setPreviewReady(true)} />
        {previewReady && nearby && (
          <img src={item.image_url} alt="" decoding="async" fetchpriority="low"
            className={`${photoClass} ${gifReady ? 'opacity-100' : 'opacity-0'}`}
            onLoad={() => setGifReady(true)} />
        )}
      </>
    )
  }
  if (gif && !nearby) return null
  return (
    <img src={preview || source} alt="" loading={gif ? undefined : loading} decoding="async" fetchpriority={gif ? 'low' : fetchPriority}
      className={photoClass}
      onError={preview || source !== item.image_url ? event => {
        if (event.currentTarget.getAttribute('src') !== item.image_url) event.currentTarget.src = item.image_url
      } : undefined} />
  )
}

function FeaturedProductCard({ item, highlighted, legacyLead, priority }) {
  const photoRef = useRef(null)
  const name = item.name || item.product_id
  const to = `/shop/${item.product_type === 'corp_gift' ? 'corporate' : 'figurine'}/${item.product_id}`
  const variant = legacyLead ? 'homepage-product-lead' : highlighted ? 'homepage-product-featured' : 'homepage-product-standard'
  return (
    <Link to={to}
      className={`mosaic-tile group focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2 ${variant}`}>
      <div className="homepage-product-content">
        <div ref={photoRef} className="homepage-product-photo relative aspect-square grow overflow-hidden">
          <FeaturedPhoto key={[item.image_url, item.poster_url].join(' ')} item={item} highlighted={highlighted} photoRef={photoRef} priority={priority} />
          {isNew(item) && <NewPill className={highlighted ? 'absolute top-3 left-3' : 'absolute top-2 left-2'} />}
        </div>
        {highlighted ? (
          <div className="flex min-w-0 flex-col justify-center gap-2 p-6 md:p-8">
            <p className="eyebrow text-bronze">Featured</p>
            <p className="text-xl md:text-3xl text-ink leading-tight break-words line-clamp-3">{name}</p>
            <span className="mt-1 inline-flex items-center gap-1.5 text-sm text-brand-600 font-medium group-hover:gap-2.5 transition-all">
              View product <ArrowRight size={15} />
            </span>
          </div>
        ) : (
          <div className="min-w-0 p-3">
            <p className="text-sm text-ink break-words line-clamp-2 leading-snug">{name}</p>
          </div>
        )}
      </div>
    </Link>
  )
}

function PillarCard({ pillar, spanFull }) {
  return (
    <Link to={pillar.to}
      className={`mosaic-tile flex flex-col group focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2 ${spanFull ? 'sm:col-span-2 lg:col-span-1' : ''}`}>
      <div className="aspect-[4/3] bg-ivory-dark overflow-hidden">
        <img src={PILLAR_IMAGE[pillar.key]} alt="" loading="lazy" decoding="async" width="800" height="600"
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
      </div>
      <div className="p-4 flex flex-col gap-1.5 flex-1">
        <h3 className="text-lg text-ink">{pillar.title}</h3>
        <p className="text-sm text-ink-60 leading-snug">{pillar.description}</p>
        <p className="text-2xs text-ink-60 uppercase tracking-wide font-label">{pillar.metadata}</p>
        <div className="mt-auto pt-3 flex items-center gap-1.5 text-sm text-brand-600 font-medium group-hover:gap-2.5 transition-all">
          {pillar.ctaLabel} <ArrowRight size={15} />
        </div>
      </div>
    </Link>
  )
}

function QuickActionTile({ action, count }) {
  const Icon = ICONS[action.iconKey]
  // Utility row, not a hero card (UI-POLISH §3): no transform / lift. Two
  // coordinated colour shifts (tile warms, icon chip deepens) are the whole
  // hover — enough to read as interactive, nothing that jitters the layout.
  // `count` (favourites / enquiry lines) turns the tile from a nav duplicate
  // into a status glance — both come free from context, no extra reads.
  return (
    <Link to={action.to}
      className="mosaic-tile group flex flex-col items-center justify-center gap-3 py-6 px-3 text-center hover:bg-ivory transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2">
      <span className="relative w-11 h-11 rounded-full bg-brand-50 flex items-center justify-center group-hover:bg-brand-100 transition-colors">
        <Icon size={20} strokeWidth={1.5} className="text-brand-600" />
        {count > 0 && (
          <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-brand-600 text-white text-2xs font-label font-medium flex items-center justify-center leading-none">
            {count}
          </span>
        )}
      </span>
      <span className="text-sm text-ink font-medium">{action.label}</span>
      <span className="text-xs text-ink-60 -mt-1.5 h-4">
        {count > 0
          ? (action.key === 'favourites' ? `${count} saved` : action.key === 'enquiry' ? `${count} item${count === 1 ? '' : 's'}` : '')
          : ''}
      </span>
    </Link>
  )
}

export default function HomePage({ profile }) {
  const visibleQuickActions = quickActions.filter(a => !a.requiresCustomer || profile?.customer_id)
  const fav = useFavourites()
  const cart = useCart()
  const quickCount = { favourites: fav?.count || 0, enquiry: cart?.count || 0 }
  const selection = useCustomerFeatured(profile)
  const featured = selection.data?.featured
  const items = featured?.items || []
  const priority = useContext(HomepagePriority)
  // Release even on failure. The menu must not wait for featured retries.
  const settled = !selection.loading || selection.recovering || selection.offline
  useEffect(() => { if (settled) priority?.settled() }, [priority, settled])
  const inviteStatus = useProposalInviteStatus(profile?.customer_id, priority)

  // The hero CTA is the customer's most relevant first move, not a generic
  // "explore" that echoes the heading + the pillars section below it: a
  // customer with a published proposal jumps straight there; everyone else
  // goes to the largest catalogue (a real destination, not a 200px scroll).
  const heroCta = inviteStatus
    ? { label: 'View your proposal', to: '/shop/brand-portal' }
    : { label: heroContent.primaryCta.label, to: heroContent.primaryCta.to }

  return (
    <div className="buyer-home">
      <PinnedUpdate />
      <section className="buyer-hero -mt-6">
        <picture>
          <source media={homeHero.mobileQuery} srcSet={homeHero.mobile} />
          <img src={homeHero.desktop} alt="" width="1200" height="900" fetchpriority="high" />
        </picture>
        <div className="buyer-intro">
          <p className="eyebrow break-words">
            {profile?.company_name ? `Welcome back, ${profile.company_name}` : 'Welcome back'}
          </p>
          <h1>{heroContent.heading} <em>{heroContent.emphasis}</em></h1>
          <p className="buyer-summary">{heroContent.supporting}</p>
          <Link to={heroCta.to} className="btn-primary">
            {heroCta.label} <ArrowRight size={18} aria-hidden="true" />
          </Link>
        </div>
      </section>

      {/* One section rhythm across the whole page (UI-POLISH §4.1): every
          band is `py-16 md:py-24` (V3 — the landing-page band; list/detail
          storefront pages stay tighter), and every heading→grid gap is
          `mb-6`. Storefront breathing room (§3), not OpsCenter density. */}
      {inviteStatus && (
        <section className="py-16 md:py-24">
          <ProposalInviteCard status={inviteStatus} href="/shop/brand-portal" />
        </section>
      )}

      {/* Featured Products — hand-picked by an admin in Marketing → Front
          Page (src/pages/FrontPageConfig.jsx), each a specific product AND
          a specific one of its own photos, not just its default hero image.
          Keep a successful empty selection quiet. Only slow or failed
          requests need an inline status. */}
      {(selection.error || selection.offline || selection.recovering || selection.slow) && (
        <div role="status" className="flex flex-wrap items-center gap-x-4 py-4 text-sm text-ink-70">
          {selection.error ? (
            <>
              <span>{selection.error}</span>
              <button type="button" onClick={selection.retry} className="min-h-11 text-brand-700 underline">
                Retry featured products
              </button>
            </>
          ) : selection.offline ? 'Featured products will load when you’re back online.'
            : selection.recovering ? 'Reconnecting to featured products…' : 'Loading featured products…'}
        </div>
      )}
      {items.length > 0 && (
        <section className="py-16 md:py-24">
          <p className="eyebrow tracking-[0.08em] text-bronze mb-2">Featured</p>
          <h2 className="text-xl md:text-2xl text-ink mb-1.5">This season's selection</h2>
          <p className="text-sm text-ink-60 mb-6 max-w-2xl">A closer look at new arrivals and pieces we're showing this quarter.</p>
          <div className="mosaic-grid homepage-products">
            {items.map((item, index) => {
              const legacyLead = !featured.manual_highlights && index === 0
              const highlighted = featured.manual_highlights ? item.highlighted === true : legacyLead
              return <FeaturedProductCard key={item.id} item={item} highlighted={highlighted} legacyLead={legacyLead} priority={index < LEAD_COUNT} />
            })}
          </div>
        </section>
      )}

      {/* Pillars */}
      <section id="pillars" className="py-16 md:py-24 scroll-mt-4">
        <p className="eyebrow tracking-[0.08em] text-bronze mb-2">Collections</p>
        <h2 className="text-xl md:text-2xl text-ink mb-1.5">{pillarsSection.heading}</h2>
        <p className="text-sm text-ink-60 mb-6 max-w-2xl">{pillarsSection.supporting}</p>
        <div className="mosaic-grid sm:grid-cols-2 lg:grid-cols-3">
          {pillars.map((p, i) => (
            <PillarCard key={p.key} pillar={p} spanFull={i === pillars.length - 1} />
          ))}
        </div>
      </section>

      {/* Quick access */}
      <section className="py-16 md:py-24 border-t border-ivory-dark">
        <h2 className="text-lg md:text-xl text-ink mb-6">{quickAccessSection.heading}</h2>
        <div className="mosaic-grid grid-cols-2 lg:grid-cols-4">
          {visibleQuickActions.map(a => <QuickActionTile key={a.key} action={a} count={quickCount[a.key] || 0} />)}
        </div>
      </section>
    </div>
  )
}
