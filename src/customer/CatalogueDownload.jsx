import { useEffect, useRef, useState } from 'react'
import { Download } from 'lucide-react'
import { auth } from '../firebase'
import { ocDateOnly } from '../ocTime'
import { mapLimit } from '../mapLimit'

// The price list is generated locally from the same approved, filtered shop
// projection. Drop the result if the session changes during a long photo export.
export default function CatalogueDownload({ range=false, cards, products, profile, rates }) {
  const [photos,setPhotos] = useState(true)
  const [progress,setProgress] = useState('')
  const [notice,setNotice] = useState('')
  const owner = useRef(null)
  useEffect(() => () => owner.current?.abort(), [])
  if (!cards.length || profile?.role !== 'customer' || profile?.status !== 'approved') return null
  async function download() {
    if (owner.current) return
    const user = auth.currentUser
    if (!user || (profile.id && user.uid !== profile.id)) {
      setNotice('Please refresh and sign in again.')
      return
    }
    const controller = new AbortController()
    const { signal } = controller
    owner.current = controller
    setProgress('Preparing Excel…')
    setNotice('')
    try {
      const [{ portalPriceList }, { readRangeOrderImage, rangeOrderFormBytes }, library] = await Promise.all([
        import('./portalPriceList'),
        import('../rangeOrderFormExcel'),
        range ? import('../crystalColors').then(m => m.loadCrystalColors()) : [],
      ])
      signal.throwIfAborted()
      const model = portalPriceList({range,cards,products,profile,rates,library})
      const urls = photos ? [...new Set(model.rows.map(r=>r.image).filter(Boolean))] : []
      const images = new Map()
      await mapLimit(urls, 4, async url => {
        signal.throwIfAborted()
        const photo = await readRangeOrderImage(url,signal)
        if (photo) images.set(url,photo)
      }, (done,total) => { if (!signal.aborted) setProgress('Photos '+done+' / '+total) })
      signal.throwIfAborted()
      setProgress('Preparing Excel…')
      const bytes = await rangeOrderFormBytes(model,{images})
      signal.throwIfAborted()
      if (auth.currentUser !== user) throw Error('Session changed')
      const url = URL.createObjectURL(new Blob([bytes],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}))
      const link = document.createElement('a')
      link.href = url
      link.download = (range ? 'Crystocraft Range' : 'Crystocraft Corporate Gifts')+' - '+model.currency+' - '+ocDateOnly(model.generatedAt)+'.xlsx'
      document.body.appendChild(link)
      link.click()
      link.remove()
      setTimeout(()=>URL.revokeObjectURL(url),1000)
      if (images.size < urls.length) setNotice('Some photos were unavailable. All matching products are included.')
    } catch {
      if (!signal.aborted) setNotice('Could not create the catalogue. Please refresh and try again.')
    } finally {
      if (owner.current === controller) {
        setProgress('')
        owner.current = null
      }
    }
  }
  return <div className="mt-3">
    <div className="flex flex-wrap items-center gap-3">
      <button type="button" className="btn-secondary inline-flex gap-2 items-center" onClick={download} disabled={!!progress}>
        <Download size={16}/>{progress || 'Download Excel catalogue'}
      </button>
      {progress ? <button type="button" className="text-brand underline text-sm" onClick={()=>owner.current?.abort()}>Cancel</button>
        : <label className="flex gap-2 items-center text-sm"><input type="checkbox" checked={photos} onChange={e=>setPhotos(e.target.checked)}/>Include photos</label>}
    </div>
    <p role="status" className="text-xs mt-1 text-ink-60">{notice || 'Includes all matching results. Turn off photos for a smaller file.'}</p>
  </div>
}
