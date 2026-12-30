import { useEffect, useState, useRef } from 'react'
import { collection, getDocs } from 'firebase/firestore'
import { Check, Image as Photo } from 'lucide-react'
import { db } from '../firebase'
import { cardImageUrl } from '../cardImageUrl'
import { isGifImageUrl } from '../imageDownloadUrl'
import { fallbackPhoto } from '../domain/giftLayout'
import { visibleCorporateImage } from '../domain/corporatePublication'

// Read only the product being inspected. Never show the previous product's
// gallery while a new one loads, even when the requests finish out of order.
function useGallery(id) {
  const [state,setState] = useState(null)
  const [attempt,retry] = useState(0)
  useEffect(()=>{
    if (!id) return
    let live = true
    setState(null)
    getDocs(collection(db,'products',id,'images')).then(snap=>{
      if (!live) return
      const photos = snap.docs.map(d=>({...d.data(),id:d.id}))
        .filter(im=>visibleCorporateImage(im,{sensitive:false}) && !isGifImageUrl(im.file_url))
        .sort((a,b)=>(a.sort_order || 0)-(b.sort_order || 0))
      setState({id,photos})
    }).catch(()=>{ if (live) setState({id,error:true}) })
    return ()=>{live=false}
  },[id,attempt])
  return {...(state?.id===id ? state : null),retry:()=>retry(n=>n+1)}
}

function CoverRow({ title, pick, products, gallery, secondary, open, toggle, reset }) {
  const product = products.find(p=>p.id===pick?.productId)
  const selected = gallery.photos?.find(im=>im.id===pick?.imageId && (!secondary || !im.branded_for_customer_id))
  const unavailable = pick && (!product || (gallery.photos && !selected))
  const action = secondary ? (pick ? 'Change fallback' : 'Choose fallback') : (pick ? 'Change photo' : 'Choose photo')
  return <div className="flex flex-wrap gap-3 items-center">
    <div className="grid place-items-center bg-ivory w-16 h-16 sm:w-20 sm:h-20">
      {selected ? <img className="w-full aspect-square object-contain" src={cardImageUrl(selected.file_url,320)}
        alt={secondary ? 'Selected fallback cover' : 'Selected category cover'}/> :
        <Photo size={24} className="text-ink-60"/>}
    </div>
    <div className="flex-1 min-w-36">
      <h2 className="font-medium text-base">{title}</h2>
      <p className="text-sm mt-1">{unavailable ? 'Photo unavailable. Choose another photo.' : product?.name || 'Automatic'}</p>
      <p className="text-xs text-ink-60 mt-1">{secondary
        ? 'Shown when the main photo is unavailable. Choose a photo without a logo.'
        : 'Only for the category tile. Buyers who cannot see this photo get an eligible alternative.'}</p>
    </div>
    <div className="flex flex-wrap gap-2">
      {pick && <button type="button" className="underline text-xs min-h-11" onClick={reset}>
        {secondary ? 'Automatic fallback' : 'Use automatic'}</button>}
      <button type="button" className="btn-secondary text-xs min-h-11" aria-expanded={open} onClick={toggle}>
        {open ? 'Close photos' : action}</button>
    </div>
    {gallery.error && <p role="alert">Could not load cover. <button type="button" className="underline" onClick={gallery.retry}>Retry</button></p>}
  </div>
}

export default function GiftCoverPicker({ products, photo, fallback:ref, onChange, requested }) {
  const fallback = fallbackPhoto(ref)
  const [slot,setSlot] = useState(null)
  const [productId,select] = useState('')
  const picker = useRef(null)
  useEffect(()=>{
    if (!requested) return
    setSlot('photo')
    select(requested.id)
  },[requested])
  useEffect(()=>{
    if (!slot) return
    picker.current?.scrollIntoView({block:'start'})
    picker.current?.focus({preventScroll:true})
  },[slot,requested])

  const secondary = slot==='fallback'
  const pick = secondary ? fallback : photo
  const other = secondary ? photo : fallback
  const find = id=>products.find(p=>p.id===id)
  const product = find(productId) || find(pick?.productId) || find(photo?.productId) || products[0]
  // Share the same gallery when the two covers and picker use one product.
  const primaryId = find(photo?.productId)?.id
  const fallbackId = find(fallback?.productId)?.id
  const primary = useGallery(primaryId)
  const extra = useGallery(fallbackId!==primaryId ? fallbackId : null)
  const backup = fallbackId===primaryId ? primary : extra
  const activeId = slot && product?.id
  const browsing = useGallery(activeId!==primaryId && activeId!==fallbackId ? activeId : null)
  const gallery = activeId===primaryId ? primary : activeId===fallbackId ? backup : browsing
  const photos = gallery.photos?.filter(im=>!secondary || !im.branded_for_customer_id)
  function toggle(key) {
    select('')
    setSlot(slot===key ? null : key)
  }
  function apply(change) {
    onChange(change)
    setSlot(null)
  }
  return <section className="my-4 border border-ivory-dark bg-white p-4" aria-label="Category cover">
    <CoverRow title="Category cover" products={products} pick={photo} gallery={primary}
      open={slot==='photo'} toggle={()=>toggle('photo')} reset={()=>apply({photo:null,fallback:null})}/>
    {photo && <div className="mt-3 border-t border-ivory-dark pt-3">
      <CoverRow title="Unbranded fallback" secondary products={products} pick={fallback} gallery={backup}
        open={secondary} toggle={()=>toggle('fallback')} reset={()=>apply({fallback:null})}/>
    </div>}
    {slot && product && <div ref={picker} tabIndex={-1} className="scroll-mt-44 mt-4 border-t border-ivory-dark pt-3">
      <label className="block text-xs">{secondary ? 'Fallback photo · unbranded only' : 'Product in this category'}
        <select className="input w-full min-w-0 mt-1 text-sm" value={product.id} onChange={e=>select(e.target.value)}>
          {products.map(p=><option key={p.id} value={p.id}>{p.name}{p.label && ' · '+p.label}</option>)}
        </select>
      </label>
      {gallery.error && gallery===browsing && <p role="alert">Could not load photos. <button type="button" className="underline" onClick={gallery.retry}>Retry</button></p>}
      {!gallery.error && !photos && <p role="status">Loading photos…</p>}
      {photos?.length===0 && <p role="status">{secondary ? 'No unbranded photos. Choose another product or leave Automatic.' : 'No portal photos. Choose another product.'}</p>}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-5 gap-3 mt-3">
        {photos?.map((im,i)=>{
          const active = pick?.productId===product.id && pick.imageId===im.id
          const used = other?.productId===product.id && other.imageId===im.id
          return <button key={im.id} type="button" disabled={used} className={'p-1 border disabled:opacity-50 '+(active?'border-brand-600':'border-ivory-dark')}
            aria-label={'Use '+(secondary?'fallback ':'')+'photo '+(i+1)+' of '+product.name} aria-pressed={active}
            onClick={()=>apply(secondary ? {fallback:product.id+'/'+im.id} : {photo:{productId:product.id,imageId:im.id}})}>
            <img src={cardImageUrl(im.file_url,320)} alt="" loading="lazy" className="w-full aspect-square object-contain"/>
            <span className="inline-flex gap-1 items-center text-xs py-2">{active && <Check size={14}/>}{used?'Already in use':im.branded_for_customer_id?'Branded':im.is_hero?'Main photo':'Photo '+(i+1)}</span>
          </button>
        })}
      </div>
    </div>}
  </section>
}
