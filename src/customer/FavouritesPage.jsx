import { useCustomerCatalogue } from '../hooks/useCustomerCatalogue'
import { Link, useNavigate } from 'react-router-dom'
import { useState } from 'react'
import { loadCustomerCatalogue } from '../customerCatalogueApi'
import { Gem, Package, Heart } from 'lucide-react'
import { useFavourites, useCart } from './store'

export default function FavouritesPage({ profile }) {
  const fav = useFavourites()
  const cart = useCart()
  const navigate = useNavigate()
  const [checking, setChecking] = useState(null)
  async function addFavourite(item, to) {
    if (item.type !== 'corporate') return cart?.add(item)
    // Old favourites have no option metadata. Check only the clicked product.
    setChecking(item.id)
    try {
      const gift = (await loadCustomerCatalogue(item.id)).products.find(p => p.id === item.id)
      if (gift && !gift.options?.length && !gift.versions?.length) cart?.add(item)
      else navigate(to)
    } catch { navigate(to) }
    finally { setChecking(null) }
  }
  const saved = fav?.items || []
  const needsRange = saved.some(i => i.type === 'figurine')
  const { data, error, loading, retry } = useCustomerCatalogue(profile, null, true, needsRange)
  const items = saved.flatMap(i => {
    if (i.type !== 'figurine') return [i]
    const p = data?.products.find(p => p.id === i.id)
    return p ? [{ ...i, name: p.description || p.design_name || p.design_code,
      image: p.gallery[0]?.url || p.variants.find(v => v.image)?.image || '' }] : []
  })
  if (needsRange && loading) return <p>Loading favourites…</p>
  if (needsRange && error) return <p role="alert">{error} <button onClick={retry}>Retry</button></p>

  if (items.length === 0) {
    return (
      <div className="text-center py-16">
        <Heart size={30} className="mx-auto text-platinum mb-3" />
        <h1 className="sr-only">Favourites</h1>
        <p className="eyebrow text-ink-60 mb-1.5">Nothing saved yet</p>
        <p className="text-sm text-ink-60">Tap the heart on any product to save it here.</p>
        <Link to="/shop/figurine" className="text-brand-600 text-sm mt-3 inline-block">Browse the catalogue</Link>
      </div>
    )
  }

  return (
    <div>
      <h1 className="text-xl md:text-2xl mb-4">Favourites <span className="text-ink-60 text-base">({items.length})</span></h1>
      <div className="mosaic-grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4">
        {items.map(it => {
          const to = it.type === 'crystal_component' ? '/shop/crystal-components/'+it.id : it.type === 'figurine' ? `/shop/figurine/${it.id}` : `/shop/corporate/${it.id}`
          const Icon = it.type === 'figurine' ? Gem : Package
          const chooseOptions = ['figurine','crystal_component'].includes(it.type) || it.has_options
          const inCart = !chooseOptions && cart?.has({ type: it.type, id: it.id })
          return (
            <div key={`${it.type}-${it.id}`} className="mosaic-tile group flex flex-col">
              <Link to={to}
                className="aspect-square bg-white flex items-center justify-center overflow-hidden border-b border-ivory-dark focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-inset">
                {it.image ? <img src={it.image} alt={it.name} className="w-full h-full object-contain p-2 group-hover:scale-105 transition-transform duration-300" />
                  : <Icon size={28} className="text-platinum" />}
              </Link>
              <div className="p-3 flex flex-col gap-1 flex-1">
                <Link to={to}><h2 className="text-sm leading-tight text-ink line-clamp-2 hover:text-brand-600">{it.name}</h2></Link>
                {it.code && <p className="text-xs text-ink-60 font-mono">{it.code}</p>}
                <div className="mt-auto pt-2 flex items-center gap-2">
                  {inCart ? (
                    <span className="text-xs px-3 min-h-[40px] inline-flex items-center rounded-none border border-ivory-dark text-ink-60">In enquiry</span>
                  ) : chooseOptions ? (
                    <Link to={to}
                      className="text-xs px-3 min-h-[40px] inline-flex items-center rounded-none border border-brand-500 text-brand-600 hover:bg-brand-50">
                      Select options
                    </Link>
                  ) : (
                    <button disabled={checking !== null} onClick={() => addFavourite(it, to)}
                      className="text-xs px-3 min-h-[40px] inline-flex items-center rounded-none border border-brand-500 text-brand-600 hover:bg-brand-50">
                      {checking === it.id ? 'Checking…' : 'Add to enquiry'}
                    </button>
                  )}
                  <button onClick={() => fav?.toggle(it)} className="text-xs text-ink-60 hover:text-red-500 ml-auto min-h-[40px] inline-flex items-center px-1">Remove</button>
                </div>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
