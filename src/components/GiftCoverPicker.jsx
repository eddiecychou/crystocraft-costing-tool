import { useEffect, useState, useRef } from 'react'
import { collection, getDocs } from 'firebase/firestore'
import { Check, Image as Photo } from 'lucide-react'
import { db } from '../firebase'
import { cardImageUrl } from '../cardImageUrl'
import { isGifImageUrl } from '../imageDownloadUrl'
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

export default function GiftCoverPicker({ products, photo, onChange, requested }) {
  const saved = products.find(p=>p.id===photo?.productId)
  const [productId,select] = useState('')
  const [preview,setPreview] = useState(null)
  const [open,setOpen] = useState(false)
  const picker = useRef(null)
  useEffect(()=>{
    if (!requested) return
    setOpen(true)
    select(requested.id)
    picker.current?.scrollIntoView({block:'start'})
    picker.current?.focus({preventScroll:true})
  },[requested])
  const product = products.find(p=>p.id===productId) || saved || products[0]
  const {photos,error,retry} = useGallery(open ? product?.id : saved?.id)
  const selected = photo && saved && (preview?.id===photo.imageId && preview.productId===photo.productId
    ? preview : (!open || product===saved) && photos?.find(im=>im.id===photo.imageId))
  const unavailable = photo && (!saved || (!open && photos && !selected))
  return <section ref={picker} tabIndex={-1} className="scroll-mt-44 my-4 border border-ivory-dark bg-white p-4" aria-label="Category cover">
    <div className="flex flex-wrap gap-3 items-center">
      <div className="grid place-items-center bg-ivory w-20 h-20 sm:w-24 sm:h-24">
        {selected ? <img className="w-full aspect-square object-contain" src={cardImageUrl(selected.file_url,320)} alt="Selected category cover"/> :
          <Photo size={24} className="text-ink-60"/>}
      </div>
      <div className="flex-1 min-w-36">
        <h2 className="font-medium text-base">Category cover</h2>
        <p className="text-sm mt-1">{unavailable ? 'Photo unavailable. Choose another photo.' : saved?.name || 'Automatic'}</p>
        <p className="text-xs text-ink-60 mt-1">Only for the category tile. Buyers who cannot see this photo get an eligible alternative.</p>
      </div>
      <div className="flex flex-wrap gap-2">
        {photo && <button type="button" className="underline text-xs min-h-11" onClick={()=>{onChange(null);setOpen(false)}}>Use automatic</button>}
        <button type="button" className="btn-secondary text-xs min-h-11" aria-expanded={open}
          onClick={()=>{select(saved?.id || '');setOpen(!open)}}>{open ? 'Close photos' : photo ? 'Change photo' : 'Choose photo'}</button>
      </div>
    </div>
    {error && <p role="alert">Could not load photos. <button type="button" className="underline" onClick={retry}>Retry</button></p>}
    {open && product && <div className="mt-4 border-t border-ivory-dark pt-3">
      <label className="block text-xs">Product in this category
        <select className="input w-full min-w-0 mt-1 text-sm" value={product.id} onChange={e=>select(e.target.value)}>
          {products.map(p=><option key={p.id} value={p.id}>{p.name}{p.label && ' · '+p.label}</option>)}
        </select>
      </label>
      {!error && !photos && <p role="status">Loading photos…</p>}
      {photos?.length===0 && <p role="status">No portal photos. Choose another product.</p>}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-5 gap-3 mt-3">
        {photos?.map((im,i)=>{
          const active = photo?.productId===product.id && photo.imageId===im.id
          return <button key={im.id} type="button" className={'p-1 border '+(active?'border-brand-600':'border-ivory-dark')}
            aria-label={'Use photo '+(i+1)+' of '+product.name} aria-pressed={active}
            onClick={()=>{
              setPreview({...im,productId:product.id})
              onChange({productId:product.id,imageId:im.id})
              setOpen(false)
            }}>
            <img src={cardImageUrl(im.file_url,320)} className="w-full aspect-square object-contain" alt="" loading="lazy"/>
            <span className="inline-flex gap-1 items-center text-xs py-2">{active && <Check size={14}/>}{im.branded_for_customer_id?'Branded':im.is_hero?'Main photo':'Photo '+(i+1)}</span>
          </button>
        })}
      </div>
    </div>}
  </section>
}
