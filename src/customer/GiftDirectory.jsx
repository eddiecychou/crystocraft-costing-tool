import { useState, useRef } from 'react'
import { ArrowRight, Grid2x2, Package, Search, X } from 'lucide-react'
import { cardImageUrl } from '../cardImageUrl'

function Cover({ photos }) {
  const [index, setIndex] = useState(0)
  const src = photos[index]
  const [original, setOriginal] = useState(false)
  if (!src) return <Package size={40} strokeWidth={1} aria-hidden="true" />
  const thumb = cardImageUrl(src, 480)
  return <img alt="" decoding="async" src={original ? src : thumb} onError={()=>{
    if (!original && thumb !== src) return setOriginal(true)
    setOriginal(false)
    setIndex(n=>n+1)
  }} />
}

const count = n => n + (n===1 ? ' product' : ' products')

export function GiftDirectory({ categories, total, browse }) {
  return <nav className="gift-grid" aria-label="Browse by category">
    {categories.map(({id, label, photos, count:n})=>
      <button type="button" key={id} className="gift-tile" onClick={()=>browse({gift:id})}>
        <span className="gift-art"><Cover key={photos[0]} photos={photos}/></span>
        <span className="gift-copy">
          <span className="gift-title">{label}</span>
          <span className="gift-count">{count(n)}<ArrowRight size={18} aria-hidden="true"/></span>
        </span>
      </button>
    )}
    <button type="button" className="gift-tile gift-all" onClick={()=>browse({gift:'all'})}>
      <Grid2x2 size={24} aria-hidden="true"/>
      <span className="gift-title">All gifts</span>
      <span className="gift-count">{count(total)}<ArrowRight size={18} aria-hidden="true"/></span>
    </button>
  </nav>
}

export function GiftSearch({ search, onSearch, category, section, topics, topic, browse, directory }) {
  const input = useRef(null)
  return <>
    <div className="gift-bar">
      <div className="gift-search">
        <Search size={18} aria-hidden="true"/>
        <input ref={input} type="search" aria-label="Search catalogue" placeholder={category ? 'Search this category…' : 'Search products…'}
          value={search} onChange={e=>onSearch(e.target.value)} />
        {search && <button type="button" aria-label="Clear search" onClick={()=>{
          input.current.focus()
          onSearch('')
        }}><X size={17}/></button>}
      </div>
      {!category && directory && <div className="gift-shortcuts">
        {topics.map(t=><button type="button" aria-pressed={topic===t} key={t}
          onClick={()=>browse(topic===t ? {} : {topic:t})}>{t}</button>)}
        <button type="button" onClick={()=>browse({gift:'all'})}>View all <ArrowRight size={16} aria-hidden="true"/></button>
      </div>}
    </div>
    {category?.sections.length>1 && <div className="gift-sections">
      {['',...category.sections].map(s=><button type="button" key={s} aria-pressed={section===s}
        onClick={()=>browse({gift:category.id,...(s ? {section:s} : {})})}>{s || 'All'}</button>)}
    </div>}
  </>
}
