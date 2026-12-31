import { useEffect, useRef, useState } from 'react'
import { videoPoster } from '../productVideo'
import { isGifImageUrl } from '../imageDownloadUrl'

export function hasMotionSource(url) {
  return (videoPoster(url) || isGifImageUrl(url)) && url.startsWith('https://firebasestorage.googleapis.com/') && /[?&]token=/.test(url)
}

const cache = new Map()
function lookup(url) {
  const hit = cache.get(url)
  if (hit && hit.until>Date.now()) return hit.promise
  const entry = {until:Date.now()+30000}
  entry.promise = fetch('/api/product-motion',{
    method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({url}),
    cache:'no-store',signal:AbortSignal.timeout?.(10000),
  }).then(r=>r.status===200 ? r.json() : null).then(data=>{
    if (!data?.src || !data.poster) return null
    entry.until=data.expires-60000
    return data
  }).catch(()=>null)
  if (cache.size>=120) cache.delete(cache.keys().next().value)
  cache.set(url,entry)
  return entry.promise
}

function Motion({src,poster,retainPoster,alt,onLoad,onError,className,style,onClick,title,draggable}) {
  const node=useRef(null)
  const [visible,setVisible]=useState(false)
  const [reduced,setReduced]=useState(false)
  const [media,setMedia]=useState()
  const [failed,setFailed]=useState(false)
  const fallback=failed || media===null
  useEffect(()=>{
    const preference=window.matchMedia?.('(prefers-reduced-motion: reduce)')
    let inView = !window.IntersectionObserver
    const update=()=>{
      setReduced(!!preference?.matches)
      setVisible(inView && !document.hidden)
    }
    const observer=window.IntersectionObserver && new IntersectionObserver(([entry])=>{
      inView=entry.isIntersecting
      update()
    })
    observer?.observe(node.current)
    update()
    preference?.addEventListener?.('change',update)
    document.addEventListener('visibilitychange',update)
    return ()=>{
      observer?.disconnect()
      preference?.removeEventListener?.('change',update)
      document.removeEventListener('visibilitychange',update)
    }
  },[fallback])
  useEffect(()=>{
    if (!visible) return
    let cancelled=false
    lookup(src).then(data=>{ if (!cancelled) setMedia(data) })
    return ()=>{cancelled=true}
  },[visible,src])
  const active=visible && !reduced
  useEffect(()=>{
    const video=node.current
    if (!video?.play || fallback) return
    if (!active || !media) {video.pause();return}
    let cancelled=false
    video.play()?.catch(error=>{
      if (!cancelled && error.name!=='AbortError' && error.name!=='NotAllowedError') setFailed(true)
    })
    return ()=>{cancelled=true;video.pause()}
  },[active,media,fallback])
  const shared={ref:node,className,style,onClick,title,draggable}
  // The homepage already has a source-matched preview. Avoid replacing
  // it with a second signed poster when the video URL arrives.
  const still=(retainPoster && poster) || media?.poster || poster || (videoPoster(src) ? src : undefined)
  if (fallback) return <img {...shared} alt={alt} src={still || src} onLoad={onLoad} onError={onError}/>
  return <video {...shared} aria-label={alt || undefined} muted loop playsInline disablePictureInPicture
    poster={still} preload="none" src={media?.src} onLoadedData={onLoad} onError={()=>setFailed(true)} />
}

export default function ProductMedia({poster,retainPoster,...props}) {
  return hasMotionSource(props.src) ? <Motion key={props.src} poster={poster} retainPoster={retainPoster} {...props}/> : <img {...props}/>
}
