import { RateNotice, usePortalRates } from './PortalRates'
import { optionKey } from '../domain/corporateOptions'
import { corporateCardRange } from './corporateCardRange'
import { versionCards } from '../domain/corporateGroup'
import useCatalogueFilter from '../hooks/useCatalogueFilter'
import { useState, useEffect, useMemo, useRef } from 'react'
import CatalogueDownload from './CatalogueDownload'
import { useCustomerCatalogue } from '../hooks/useCustomerCatalogue'
import { Link, useSearchParams } from 'react-router-dom'
import { ArrowLeft, ChevronDown, Download, Package } from 'lucide-react'
import { isNew, newFirst } from '../newArrivals'
import CollectionBand from './CollectionBand'
import { collectionProducts } from '../catalogueCollections'
import FavHeart from './FavHeart'
import { CatalogueCategories, CatalogueEmpty, CatalogueStatus } from './CatalogueControls'
import CardImageCarousel from '../components/CardImageCarousel'

import { giftCategory, giftDirectory, giftFilterLabel } from '../domain/giftCategories'
import { GiftDirectory, GiftSearch } from './GiftDirectory'

const PAGE_SIZE = 24

export default function CorporateShop({ profile }) {
  const { data, loading, error, retry } = useCustomerCatalogue(profile)
  const products = useMemo(() => data?.ordered ? data.products : [...(data?.products || [])].sort((a, b) => newFirst(a, b) || (a.name || '').localeCompare(b.name || '')), [data])
  const filtersReady = !loading && !error
  // Filters persist across a detail visit so returning keeps your search/category.
  const [search, setSearch] = useState(() => sessionStorage.getItem('cs-search') || '')
  const [coll, setColl] = useState(null)
  const [visibleCount, setVisibleCount] = useState(() => Number(sessionStorage.getItem('cs-visible')) || PAGE_SIZE)
  const filtersMounted = useRef(false)
  const fx = usePortalRates(profile, { gifts: true })
  const { rates } = fx
  const byId = useMemo(() => new Map(products.map(p => [p.id, p])), [products])
  const sensitive = !!profile?.sensitive

  const imagesFor = p => p.images.map(im => ({ url: im.file_url, caption: im.caption }))
  const imageFor = p => p.heroImage || ''

  // Light list the Shop-by band can render image tiles from.
  const bandItems = useMemo(() => products.map(p => ({
    id: p.id, category: p.category || '', is_new: !!p.is_new, image: imageFor(p), name: p.name || '',
  })), [products, sensitive])
  const [params, setParams] = useSearchParams()
  const heading = useRef(null)
  // Only projected cards can supply a tile, search result, count or export.
  const directory = useMemo(()=>giftDirectory(versionCards(products,products)
    .filter(p=>!sensitive || imageFor(p)), data?.giftLayout), [products,sensitive,data?.giftLayout])
  const { categories: groups, topics, entries } = directory
  const categories = groups.map(g=>g.label)
  const [cat, setCat] = useCatalogueFilter('cs-cat', categories, filtersReady, '', giftFilterLabel)
  const group = !coll && groups.find(g=>g.id===params.get('gift'))
  const section = group && group.sections.includes(params.get('section')) ? params.get('section') : ''
  const topic = !coll && !group && topics.find(t=>t===params.get('topic'))
  const all = params.get('gift')==='all'
  const selectedGroup = group || (!coll && !topic && groups.find(g=>g.label===cat))
  const hasDirectory = groups.length>1
  const landing = hasDirectory && !group && !topic && !all && !search.trim() && !cat && !coll
  const filtered = useMemo(() => {
    const words = search.toLowerCase().trim().split(/\s+/)
    const matches = entries.filter(entry =>
      (!selectedGroup || entry.group===selectedGroup.id) && (!section || entry.section===section) &&
      (!topic || entry.topics.includes(topic)) &&
      words.every(word=>entry.search.includes(word))).map(entry=>entry.card)
    if (selectedGroup?.order) {
      const byCard = new Map(matches.map(card=>[card.id,card]))
      return selectedGroup.order.map(id=>byCard.get(id)).filter(Boolean)
    }
    if (!coll) return matches
    const allowed = new Set(matches)
    return versionCards(collectionProducts(coll, products, 'corp_gift'), products).filter(p=>allowed.has(p))
  }, [products, entries, coll, search, selectedGroup, section, topic])
  const visible = filtered.slice(0, visibleCount)

  useEffect(() => {
    if (!filtersMounted.current) { filtersMounted.current = true; return }
    setVisibleCount(PAGE_SIZE)
    sessionStorage.setItem('cs-visible', String(PAGE_SIZE))
  }, [search, cat, coll, params])

  // After returning from a product detail, scroll the last-opened card back into
  // view so you can carry on browsing where you left off.
  useEffect(() => {
    if (loading) return
    const lastId = sessionStorage.getItem('cs-last-id')
    if (!lastId) return
    const el = document.getElementById(`corp-card-${lastId}`)
    if (el) { el.scrollIntoView({ block: 'center' }); sessionStorage.removeItem('cs-last-id') }
  }, [loading, filtered])

  if (loading || error) return <CatalogueStatus title="Corporate Gifts" error={error} retry={retry} />

  function selectCategory(value) {
    setColl(null)
    setCat(value)
    sessionStorage.setItem('cs-cat', value)
  }

  function onSearch(text) {
    setSearch(text)
    if (text) sessionStorage.setItem('cs-search', text)
    else sessionStorage.removeItem('cs-search')
  }
  function browse(next) {
    selectCategory('')
    onSearch('')
    setParams(next)
    heading.current?.focus({preventScroll:true})
    window.scrollTo({top:0})
  }

  const download = fx.ready && filtered.length>0 && profile?.role==='customer' && profile.status==='approved' &&
    <CatalogueDownload key={JSON.stringify([profile.id,profile.customer_id,profile.sensitive,profile.status,profile.base_currency])}
      cards={filtered} products={products} profile={profile} rates={rates}/>
  const collections = <CollectionBand catalogue="corp_gift" products={bandItems} active={coll}
    onApply={c => { selectCategory(''); setColl(c); setParams({}); window.scrollTo({top:0}) }} />
  return (
    <div className="gift-shop">
      {!landing && hasDirectory && <button className="gift-back" type="button" onClick={()=>browse({})}>
        <ArrowLeft size={16}/>All categories
      </button>}
      <div className="gift-heading">
        <h1 tabIndex={-1} ref={heading}>{group?.label || topic || (all ? 'All gifts' : 'Corporate Gifts')}</h1>
        {landing && download && <details className="gift-download">
          <summary><Download size={16}/><span><span className="hidden md:inline">Download </span>catalogue</span><ChevronDown size={14}/></summary>
          {download}
        </details>}
      </div>
      <RateNotice fx={fx}/>
      <GiftSearch search={search} onSearch={onSearch} category={group} section={section}
        topic={topic} topics={topics} browse={browse} directory={hasDirectory && !coll}/>
      {landing ? <>
        <GiftDirectory categories={groups} total={entries.length} browse={browse}/>
        {collections}
      </> : <>
      {(!hasDirectory || all || coll || (cat && !group && !topic)) && <div className="mb-4">
        {collections}
        <CatalogueCategories categories={categories} category={cat} collection={coll} onSelect={selectCategory} />
      </div>}
      {coll && <div className="flex items-center justify-between gap-2 mb-4 px-3 py-2 bg-ink/5">
        <span className="text-sm">Showing {coll.title}</span>
        <button onClick={()=>setColl(null)} className="text-sm">Clear</button>
      </div>}
      <div className="mb-5">
        <p role="status" className="text-sm text-ink-60">{filtered.length} product{filtered.length===1 ? '' : 's'}</p>
        {download}
        <p className="text-xs text-ink-60 mt-3">Made to order. Final pricing depends on specification, quantity and customisation.</p>
      </div>
      {filtered.length === 0 ? (
        <CatalogueEmpty filtered={!!(search.trim() || cat || coll || group || topic)} onClear={()=>browse(all ? {gift:'all'} : {})} />
      ) : (
        <div className="mosaic-grid auto-rows-fr grid-cols-2 sm:grid-cols-3 lg:grid-cols-4">
          {visible.map(p => (
            <CorpCard groupLabel={giftCategory(p).label} browseParams={params.toString()} pricingReady={fx.ready} key={p.id} p={p} byId={byId} rates={rates} profile={profile}
              images={imagesFor(p)} />
          ))}
        </div>
      )}
      {visible.length < filtered.length && (
        <div className="flex justify-center mt-6">
          <button type="button" className="btn-secondary text-sm"
            onClick={() => setVisibleCount(n => {
              const next = n + PAGE_SIZE
              sessionStorage.setItem('cs-visible', String(next))
              return next
            })}>
            Load more ({filtered.length - visible.length} remaining)
          </button>
        </div>
      )}
      </>}
    </div>
  )
}

function CorpCard({ groupLabel, browseParams, pricingReady, p, byId, rates, profile, images: initialImages }) {
  const images = [...initialImages].sort((a, b) => Number(b.url === p.heroImage) - Number(a.url === p.heroImage))
  const sets = p.options?.filter(o=>o.packaging==='set')
  const [choice, choose] = useState('')
  const selected = sets?.find(o=>optionKey(o)===choice)
  const { count, price, caption } = corporateCardRange(selected ? {...p,versions:null,options:[selected]} : p, byId, profile, rates)
  const displayImage = images[0]?.url || null
  return (
    <div className="mosaic-tile flex flex-col">
    <Link state={{giftBrowse:browseParams}} id={`corp-card-${p.id}`} to={`/shop/corporate/${p.id}`+(selected?'?option='+encodeURIComponent(optionKey(selected)):'')}
      onClick={() => sessionStorage.setItem('cs-last-id', p.id)}
      className="flex-1 flex flex-col group focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2">
      <div className="aspect-square shrink-0 bg-white flex items-center justify-center overflow-hidden border-b border-ivory-dark relative">
        <CardImageCarousel images={images} alt={p.name}
          imgClassName="object-cover group-hover:scale-105 transition-transform duration-300"
          fallback={<Package size={32} strokeWidth={1.25} className="text-platinum" />} />
        {isNew(p) && (
          <span className="absolute top-1.5 left-1.5 badge-active" title="New arrival">New</span>
        )}
        <FavHeart item={{ type: 'corporate', has_options: !!p.options?.length || !!p.versions, id: p.id, name: p.name, code: '', image: displayImage || '' }}
          className="absolute top-1.5 right-1.5" />
      </div>
      <div className="p-2 sm:p-3 flex flex-col gap-1 flex-1">
        <h3 className="text-xs sm:text-sm leading-tight sm:leading-tight min-h-[2.5em] text-ink line-clamp-3 break-words" title={p.group_title || p.name}>{p.group_title || p.name}</h3>
        <p className="text-xs text-ink-60">{groupLabel}</p>
        <div className="mt-auto pt-2">
          <p className="text-sm font-medium text-ink tabular-nums [overflow-wrap:anywhere]">
            {!pricingReady ? "—" : price ? <>{price}<span className="text-xs text-ink-60">{sets?.length?' / set':' / pc'}</span></> : 'Enquire for pricing'}
          </p>
          <p className="text-xs text-ink-60 mt-0.5 min-h-4">{caption}</p>
          <p className="mt-2 border-t border-ivory-dark pt-2 text-xs text-brand-600 flex justify-between">
            <span>{count > 1 ? 'View ' + count + ' options' : 'View details'}</span>
            <span aria-hidden="true">→</span>
          </p>
        </div>
      </div>
    </Link>
    {!!sets?.length && <label className="px-2 pb-2 sm:px-3 sm:pb-3">
      <select className="input text-xs min-h-11 w-full" aria-label={'Set variation for '+p.name} value={selected?choice:''} onChange={e=>choose(e.target.value)}>
        <option value="">All set sizes</option>
        {sets.map(o=><option key={optionKey(o)} value={optionKey(o)}>{o.pattern}</option>)}
      </select>
    </label>}
    </div>
  )
}
