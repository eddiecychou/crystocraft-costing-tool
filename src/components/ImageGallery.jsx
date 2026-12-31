import { mp4File, productGallery, videoPoster } from '../productVideo'
import { saveThumbnail, removeThumbnail } from '../homepageThumbnail'
import { uploadProductVideo } from '../uploadProductVideo'
import ProductMedia from '../components/ProductMedia'
import { useState, useRef, useEffect } from 'react'
import { ref as storageRef, uploadBytes, getDownloadURL, deleteObject } from 'firebase/storage'
import { collection, addDoc, doc, updateDoc, serverTimestamp, writeBatch, runTransaction } from 'firebase/firestore'
import { storage, db } from '../firebase'
import ConfirmDialog from './ConfirmDialog'
import {
  DndContext, closestCenter, PointerSensor, useSensor, useSensors,
} from '@dnd-kit/core'
import {
  SortableContext, rectSortingStrategy, useSortable, arrayMove,
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { Star, X, Download, Paperclip, FolderOpen, Sparkles, Check, AlertTriangle, Plus, ChevronLeft, ChevronRight } from 'lucide-react'
import { IMAGE_ORIENTATIONS, IMAGE_VISIBILITY, imageVisibility } from '../constants'
import { enhanceProductImage } from '../enhanceImage'
import ManualAdjust from './ManualAdjust'
import { useT } from '../i18n'
import { imageDownloadUrl } from '../imageDownloadUrl'
import { prepareCatalogueImage } from '../imageResize'
import { catalogueUploadMetadata, isCurrentHero, productHeroPatch, editedImageAccess } from '../catalogueImagePolicy'

// Sample both images at 150×150 and count pixels that were clearly coloured in
// the original but became near-white in the enhanced version — that's colour loss.
// Returns true when >4% of originally-coloured pixels turned white.
async function detectColorLoss(originalSrc, enhancedDataUrl) {
  try {
    const loadImg = src => new Promise((res, rej) => {
      const img = new Image()
      img.crossOrigin = 'anonymous'
      img.onload = () => res(img)
      img.onerror = rej
      img.src = src
    })
    const [origImg, enhImg] = await Promise.all([loadImg(originalSrc), loadImg(enhancedDataUrl)])
    const W = 150, H = 150
    const canvas = document.createElement('canvas')
    canvas.width = W; canvas.height = H
    const ctx = canvas.getContext('2d')
    ctx.drawImage(origImg, 0, 0, W, H)
    const origPx = ctx.getImageData(0, 0, W, H).data
    ctx.clearRect(0, 0, W, H)
    ctx.drawImage(enhImg, 0, 0, W, H)
    const enhPx = ctx.getImageData(0, 0, W, H).data
    let coloured = 0, lost = 0
    for (let i = 0; i < origPx.length; i += 4) {
      const [or, og, ob] = [origPx[i], origPx[i+1], origPx[i+2]]
      const [er, eg, eb] = [enhPx[i], enhPx[i+1], enhPx[i+2]]
      // "Coloured" = not near-white and not near-black in the original
      const wasColoured = !(or > 225 && og > 225 && ob > 225) && !(or < 35 && og < 35 && ob < 35)
      if (wasColoured) {
        coloured++
        if (er > 225 && eg > 225 && eb > 225) lost++
      }
    }
    return coloured > 0 && (lost / coloured) > 0.04
  } catch {
    return false
  }
}


const ORIENTATION_STYLES = {
  landscape: 'bg-blue-100 text-blue-700',
  square:    'bg-purple-100 text-purple-700',
  portrait:  'bg-green-100 text-green-700',
}

function makeDownloadName(prefix, index) {
  const safe = (prefix || 'image').replace(/[/\\?%*:|"<>]/g, '-').trim()
  return `${safe} - ${index + 1}.jpg`
}

function downloadImage(img, filename) {
  const proxyUrl = imageDownloadUrl(img.file_url, filename, true)
  const a = document.createElement('a')
  a.href = proxyUrl
  a.download = filename
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
}

function SortableImageCard({ img, idx, typeOptions, captionable, showVisibility, brandedForCustomers, onHeroChange, onDelete, onLightbox, downloadPrefix, firestorePath, onEnhance }) {
  const t = useT()
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } =
    useSortable({ id: img.id })

  const [caption, setCaption] = useState(img.caption || '')
  useEffect(() => { setCaption(img.caption || '') }, [img.caption])

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.4 : 1,
  }

  async function handleTypeChange(type) {
    await updateDoc(doc(db, ...firestorePath.split('/'), img.id), { type })
  }

  async function handleOrientationChange(orientation) {
    await updateDoc(doc(db, ...firestorePath.split('/'), img.id), { orientation })
  }

  async function saveCaption() {
    if ((img.caption || '') === caption) return
    await updateDoc(doc(db, ...firestorePath.split('/'), img.id), { caption })
  }

  async function handleVisibilityChange(visibility) {
    const batch = writeBatch(db)
    batch.update(doc(db, ...firestorePath.split('/'), img.id), { visibility })
    if (img.is_hero && /^products\/[^/]+\/images$/.test(firestorePath)) {
      batch.update(doc(db, ...firestorePath.split('/').slice(0, -1)), { heroImage_visibility: visibility })
    }
    await batch.commit()
  }

  // Which client's branding appears in this photo, if any. Drives the
  // sensitive-customer screening rule (Firestore rules + Customer_Brand_Gallery
  // amendments, 2026-08): a customer flagged "sensitive" never sees a storefront
  // image tagged for a DIFFERENT customer. Blank = generic, visible to everyone.
  async function handleBrandedForChange(customerId) {
    const value = customerId || null
    const batch = writeBatch(db)
    batch.update(doc(db, ...firestorePath.split('/'), img.id), { branded_for_customer_id: value })
    // If this image is ALREADY the hero, the product doc's own mirror
    // (heroImage_branded_for_customer_id — see ProductDetail.jsx's
    // handleHeroChange) would otherwise go stale: re-tagging an existing hero
    // doesn't naturally re-trigger a hero pick. firestorePath is
    // "products/{id}/images"; its parent is the product doc itself.
    if (img.is_hero && /^products\/[^/]+\/images$/.test(firestorePath)) {
      const parentPath = firestorePath.split('/').slice(0, -1)
      batch.update(doc(db, ...parentPath), { heroImage_branded_for_customer_id: value })
    }
    await batch.commit()
  }

  const vis = imageVisibility(img)
  const visMeta = IMAGE_VISIBILITY.find(v => v.value === vis)

  return (
    <div ref={setNodeRef} style={style} className="group relative flex flex-col gap-1">
      <div className="relative">
        {img.is_hero && (
          <div className="absolute top-1 left-1 z-10 bg-yellow-400 px-1 py-0.5 rounded-none text-white leading-none"><Star size={11} className="fill-current" /></div>
        )}
        {showVisibility && (
          <div className={`absolute z-10 bottom-1 left-1 px-1.5 py-0.5 rounded-none text-2xs font-medium leading-none ${visMeta?.cls || 'bg-warm-grey text-ink-70'}`}>
            {visMeta?.short || vis}
          </div>
        )}
        {/* Drag handle — top-left grip icon, separate from lightbox click */}
        <div
          {...attributes}
          {...listeners}
          className="absolute top-1 right-1 z-10 bg-white/80 rounded-none p-0.5 cursor-grab active:cursor-grabbing opacity-0 group-hover:opacity-100 transition-opacity"
          onClick={e => e.stopPropagation()}
          title={t('Drag to reorder')}
        >
          <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
            <circle cx="4" cy="3" r="1" fill="#888"/>
            <circle cx="8" cy="3" r="1" fill="#888"/>
            <circle cx="4" cy="6" r="1" fill="#888"/>
            <circle cx="8" cy="6" r="1" fill="#888"/>
            <circle cx="4" cy="9" r="1" fill="#888"/>
            <circle cx="8" cy="9" r="1" fill="#888"/>
          </svg>
        </div>

        <ProductMedia
          src={img.file_url}
          alt={img.caption || img.file_name}
          className="w-full aspect-square object-cover rounded-none cursor-pointer"
          onClick={() => onLightbox(img)}
        />

        {/* Darken + click-to-zoom layer */}
        <div
          className="absolute inset-0 rounded-none transition-all pointer-events-none group-hover:pointer-events-auto group-hover:bg-black/30 cursor-pointer"
          onClick={() => onLightbox(img)}
        />

        {/* Action buttons — anchored bottom-right, clear of the hero star (top-left),
            drag handle (top-right) and visibility badge (bottom-left). */}
        <div className="absolute bottom-1 right-1 z-20 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none group-hover:pointer-events-auto">
          {onHeroChange && (
            <button
              type="button"
              onClick={e => { e.stopPropagation(); onHeroChange(img) }}
              className="bg-white/90 text-xs p-1 rounded-none text-yellow-600 hover:bg-white shadow-sm"
              title={t('Set as hero image')}
            ><Star size={13} /></button>
          )}
          {onEnhance && (
            <button
              type="button"
              onClick={e => { e.stopPropagation(); onEnhance(img) }}
              className="bg-white/90 text-xs p-1 rounded-none text-brand-600 hover:bg-white shadow-sm"
              title={t('Enhance image — white background + lighting (AI, review before replacing)')}
            ><Sparkles size={13} /></button>
          )}
          <button
            type="button"
            onClick={e => { e.stopPropagation(); downloadImage(img, makeDownloadName(downloadPrefix, idx)) }}
            className="bg-white/90 text-xs p-1 rounded-none text-blue-600 hover:bg-white shadow-sm"
            title={t('Download image')}
          ><Download size={13} /></button>
          <button
            type="button"
            onClick={e => { e.stopPropagation(); onDelete(img) }}
            className="bg-white/90 text-xs p-1 rounded-none text-red-600 hover:bg-white shadow-sm"
            title={t('Delete image')}
          ><X size={13} /></button>
        </div>
      </div>

      {typeOptions && (
        <select
          className="text-xs border border-warm-grey rounded-none px-1.5 py-1 text-ink-70 bg-white w-full"
          value={img.type || typeOptions[0].value}
          onChange={e => handleTypeChange(e.target.value)}
        >
          {typeOptions.map(opt => <option key={opt.value} value={opt.value}>{t(opt.label)}</option>)}
        </select>
      )}
      {captionable && (
        <input
          type="text"
          value={caption}
          onChange={e => setCaption(e.target.value)}
          onBlur={saveCaption}
          placeholder={t('Caption (optional)')}
          className="text-xs border border-warm-grey rounded-none px-1.5 py-1 text-ink-70 bg-white w-full"
        />
      )}
      {showVisibility && (
        <select
          className={`text-xs border rounded-none px-1.5 py-1 w-full font-medium ${visMeta?.cls || 'bg-white text-ink-70 border-warm-grey'}`}
          value={vis}
          onChange={e => handleVisibilityChange(e.target.value)}
          title={t('Where this image is allowed to appear')}
        >
          {IMAGE_VISIBILITY.map(v => <option key={v.value} value={v.value}>{t(v.label)}</option>)}
        </select>
      )}
      {brandedForCustomers && (
        <select
          className={`text-xs border rounded-none px-1.5 py-1 w-full ${img.branded_for_customer_id ? 'bg-red-50 text-red-700 border-red-200 font-medium' : 'bg-white text-ink-60 border-warm-grey'}`}
          value={img.branded_for_customer_id || ''}
          onChange={e => handleBrandedForChange(e.target.value)}
          title={t("Whose branding appears in this photo — a customer flagged 'sensitive' never sees another client's tagged photo")}
        >
          {/* Company name leads each option (not "Branded for: X") so typing
              jumps straight to it — a <select>'s browser-native type-ahead
              matches from the start of the option text, and every option
              sharing the same prefix defeated that. The Visibility select
              right below already sets the convention of no redundant label
              per option; this field's own tooltip explains the column. */}
          <option value="">— none (generic) —</option>
          {brandedForCustomers.map(c => <option key={c.id} value={c.id}>{c.company_name || c.id}</option>)}
        </select>
      )}
      <div className="flex gap-1">
        {IMAGE_ORIENTATIONS.map(o => (
          <button
            key={o.value}
            type="button"
            onClick={() => handleOrientationChange(o.value)}
            className={`flex-1 text-xs py-0.5 rounded-none font-medium transition-colors ${
 (img.orientation || 'square') === o.value
                ? ORIENTATION_STYLES[o.value]
                : 'bg-ivory-dark text-ink-60 hover:bg-warm-grey'
            }`}
            title={o.label}
          >
            {o.short}
          </button>
        ))}
      </div>
    </div>
  )
}

// `onExtraFiles` (+ `extraAccept`, e.g. 'video/*'): when a drop or file-pick
// includes non-image files, the images are uploaded here as usual and the rest
// are handed to onExtraFiles(files) so a page can route them elsewhere (the
// supplier gallery drops photos AND videos onto one zone). Both props optional
// — every existing caller is unaffected.
export default function ImageGallery({ images, firestorePath, storagePath, typeOptions, captionable, showVisibility, brandedForCustomers, onHeroChange, heroUrl, downloadPrefix, enhanceable, onExtraFiles, extraAccept }) {
  const t = useT()
  const allowVideo = productGallery(storagePath)
  const [uploadError, setUploadError] = useState('')
  const fileIdRef = useRef(0)
  const [uploading, setUploading]         = useState(false)
  const [lightbox, setLightbox]           = useState(null)
  const [confirmDelete, setConfirmDelete] = useState(null)
  const [dragOver, setDragOver]           = useState(false)
  const [enh, setEnh]                     = useState(null)  // { img, before, after, mode, busy, error, colorWarning }
  const [colorHint, setColorHint]         = useState('')
  const [recolorOpen, setRecolorOpen]     = useState(false)
  const [recolorPrompt, setRecolorPrompt] = useState('')
  const [editTab, setEditTab]             = useState('ai')  // 'ai' | 'adjust'

  const productParent = /^products\/[^/]+\/images$/.test(firestorePath)
    ? doc(db, ...firestorePath.split('/').slice(0, -1)) : null
  function mirrorHero(batch, image) {
    if (productParent && onHeroChange) batch.update(productParent, productHeroPatch(image))
  }
  async function notifyHero(image) {
    if (onHeroChange) await onHeroChange(image?.file_url || null, image, { persisted: !!productParent })
  }

  // Lightbox prev/next (bug-fix pack D-02) — this only had a single-image
  // view with no way to page through the rest of the gallery.
  const lightboxIdx = lightbox ? images.findIndex(i => i.id === lightbox.id) : -1
  function goLightbox(delta) {
    if (lightboxIdx < 0 || images.length < 2) return
    setLightbox(images[(lightboxIdx + delta + images.length) % images.length])
  }
  useEffect(() => {
    if (!lightbox) return
    function onKey(e) {
      if (e.key === 'Escape') setLightbox(null)
      else if (e.key === 'ArrowLeft') goLightbox(-1)
      else if (e.key === 'ArrowRight') goLightbox(1)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [lightbox, images])

  // Preserve the page's scroll position across an image edit, so replacing one
  // image doesn't jump the product page back to the top — you can edit images
  // one-by-one. Captured when the editor opens, restored when it closes (after
  // the replaced image reloads and the grid reflows, hence the rAF retry).
  const scrollBeforeEdit = useRef(0)
  function captureScroll() {
    scrollBeforeEdit.current = document.getElementById('main-scroll')?.scrollTop || 0
  }
  function closeEditor() {
    setEnh(null)
    const el = document.getElementById('main-scroll')
    if (!el) return
    const target = scrollBeforeEdit.current
    let tries = 0
    const tick = () => {
      el.scrollTop = target
      if (Math.abs(el.scrollTop - target) > 2 && tries++ < 20) requestAnimationFrame(tick)
    }
    requestAnimationFrame(tick)
  }

  async function runEnhance(img, mode, recolorInstructions = '') {
    setEnh({ img, before: img.file_url, after: null, mode, busy: true, error: '', colorWarning: false })
    try {
      const data = await enhanceProductImage(img.file_url, { mode, colorHint, recolorInstructions })
      const afterUrl = `data:${data.mimeType || 'image/png'};base64,${data.image}`
      const colorWarning = await detectColorLoss(img.file_url, afterUrl)
      setEnh(e => (e && e.img.id === img.id ? { ...e, after: afterUrl, busy: false, colorWarning, reframed: !!data.reframed, model: data.model, promptVersion: data.promptVersion } : e))
    } catch (err) {
      setEnh(e => (e && e.img.id === img.id ? { ...e, busy: false, error: err.message } : e))
    }
  }
  async function keepEnhanced() {
    if (!enh?.after) return
    setEnh(e => ({ ...e, busy: true }))
    try {
      const blob = await (await fetch(enh.after)).blob()
      const file = new File([blob], `enhanced-${Date.now()}.png`, { type: blob.type || 'image/png' })
      const { blob: outBlob, orientation } = await resizeToJpeg(file)
      const path = `${storagePath}/${Date.now()}_${++fileIdRef.current}.jpg`
      const sRef = storageRef(storage, path)
      await uploadBytes(sRef, outBlob, catalogueUploadMetadata(path))
      const url = await getDownloadURL(sRef)
      const old = enh.img
      let replacement, selected=false
      await runTransaction(db,async tx=>{
        const imageRef=doc(db,...firestorePath.split('/'),old.id)
        const snap=await tx.get(imageRef)
        if(!snap.exists() || snap.data().file_url!==old.file_url || (snap.data().storage_path || '')!==(old.storage_path || ''))throw Error('This image changed while you were editing. Reload it before saving.')
        const current=snap.data()
        const parent=productParent && onHeroChange ? await tx.get(productParent) : null
        if(parent && !parent.exists())throw Error('The product no longer exists. Reload before saving.')
        const patch={
          file_url:url, storage_path:path, orientation, ...editedImageAccess(current,showVisibility),
          ai_enhance:{mode:enh.mode,model:enh.model || null,prompt_version:enh.promptVersion || null,
            reframed:!!enh.reframed,color_warning:!!enh.colorWarning,enhanced_at:serverTimestamp()},
        }
        tx.update(imageRef,patch)
        replacement={...current,id:old.id,...patch}
        selected=!!onHeroChange && (parent?.data().heroImage ? parent.data().heroImage===current.file_url : isCurrentHero(current,heroUrl))
        if(selected)mirrorHero(tx,replacement)
      })
      if(selected)await notifyHero(replacement)
      if (allowVideo) {
        void saveThumbnail(storage, path, outBlob)
        if (old.storage_path?.startsWith(storagePath + '/')) void removeThumbnail(storage, old.storage_path)
      }
      try { if (old.storage_path) await deleteObject(storageRef(storage, old.storage_path)) } catch {}
      closeEditor()
    } catch (err) {
      setEnh(e => ({ ...e, busy: false, error: err.message }))
    }
  }

  async function saveAsNew() {
    if (!enh?.after) return
    setEnh(e => ({ ...e, busy: true }))
    try {
      const blob = await (await fetch(enh.after)).blob()
      const file = new File([blob], `enhanced-${Date.now()}.png`, { type: blob.type || 'image/png' })
      const { blob: outBlob, orientation } = await resizeToJpeg(file)
      const path = `${storagePath}/${Date.now()}_${++fileIdRef.current}.jpg`
      const sRef = storageRef(storage, path)
      await uploadBytes(sRef, outBlob, catalogueUploadMetadata(path))
      const url = await getDownloadURL(sRef)
      if (allowVideo) void saveThumbnail(storage, path, outBlob)
      // Read current labels atomically: another editor's privacy change wins.
      const old=enh.img,newRef=doc(collection(db,...firestorePath.split('/')))
      await runTransaction(db,async tx=>{
        const snap=await tx.get(doc(db,...firestorePath.split('/'),old.id))
        if(!snap.exists() || snap.data().file_url!==old.file_url || (snap.data().storage_path || '')!==(old.storage_path || ''))throw Error('This image changed while you were editing. Reload it before saving.')
        const current=snap.data()
        tx.set(newRef,{
          file_url:url,storage_path:path,orientation,
          file_name:`enhanced-${current.file_name || 'image'}.jpg`,
          type:current.type || typeOptions?.[0]?.value || 'hero',caption:current.caption || '',
          ...editedImageAccess(current,showVisibility),is_hero:false,sort_order:images.length,
          uploaded_at:serverTimestamp(),
          ai_enhance:{mode:enh.mode,model:enh.model || null,prompt_version:enh.promptVersion || null,
            reframed:!!enh.reframed,color_warning:!!enh.colorWarning,enhanced_at:serverTimestamp()},
        })
      })
      closeEditor()
    } catch (err) {
      setEnh(e => ({ ...e, busy: false, error: err.message }))
    }
  }

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }))

  async function uploadPhoto(file) {
    if (allowVideo && mp4File(file)) return uploadProductVideo(storage, storagePath, file)
    const { blob, orientation, type = 'image/jpeg' } = await prepareCatalogueImage(file, resizeToJpeg)
    const extension = type === 'image/gif' ? 'gif' : 'jpg'
    const path = `${storagePath}/${Date.now()}_${++fileIdRef.current}.${extension}`
    const sRef = storageRef(storage, path)
    await uploadBytes(sRef, blob, catalogueUploadMetadata(path, type))
    if (allowVideo) void saveThumbnail(storage, path, blob)
    return { path, orientation, url: await getDownloadURL(sRef) }
  }

  async function uploadFiles(files) {
    setUploadError('')
    if (!files.length) return
    setUploading(true)
    try {
      await Promise.all(files.map(async (file, i) => {
        const { path, orientation, url } = await uploadPhoto(file)
        const firstHero = !!onHeroChange && images.length === 0 && i === 0
        const image = {
          file_url: url,
          storage_path: path,
          file_name: file.name,
          type: typeOptions?.[0]?.value || 'hero',
          orientation,
          caption: '',
          // New corporate uploads start hidden from customers until reviewed.
          ...(showVisibility ? { visibility: 'internal' } : {}),
          is_hero: firstHero,
          sort_order: images.length + i,
          uploaded_at: serverTimestamp(),
        }
        const batch = writeBatch(db)
        batch.set(doc(collection(db, ...firestorePath.split('/'))), image)
        if (firstHero) mirrorHero(batch, image)
        await batch.commit()
        if (firstHero) await notifyHero(image)
      }))
    } catch (err) {
      setUploadError(err.message || 'Upload failed.')
    } finally {
      setUploading(false)
    }
  }

  // Route by MIME, falling back to the file extension — a drag straight out of
  // macOS Photos can arrive with a blank or misleading `type`.
  function routeFiles(all) {
    const isImage = f => (allowVideo && mp4File(f)) ||
      f.type.startsWith('image/') ||
      (!f.type && /\.(jpe?g|png|gif|webp|heic|heif|avif|bmp|tiff?)$/i.test(f.name || ''))
    const imgs = all.filter(isImage)
    const rest = all.filter(f => !isImage(f))
    if (imgs.length) uploadFiles(imgs)
    if (rest.length && onExtraFiles) onExtraFiles(rest)
  }

  function handleFiles(e) {
    routeFiles(Array.from(e.target.files))
    e.target.value = ''
  }

  function handleDrop(e) {
    e.preventDefault()
    setDragOver(false)
    routeFiles(Array.from(e.dataTransfer.files))
  }

  async function handleDelete(image) {
    const batch = writeBatch(db)
    batch.delete(doc(db, ...firestorePath.split('/'), image.id))
    const selected = onHeroChange && isCurrentHero(image, heroUrl)
    const next = images.find(i => i.id !== image.id) || null
    if (selected) {
      if (next) batch.update(doc(db, ...firestorePath.split('/'), next.id), { is_hero: true })
      mirrorHero(batch, next)
    }
    await batch.commit()
    if (selected) await notifyHero(next)
    try {
      if (allowVideo && image.storage_path?.startsWith(storagePath + '/')) void removeThumbnail(storage, image.storage_path)
      if (image.storage_path) await deleteObject(storageRef(storage, image.storage_path))
      if (allowVideo && image.storage_path?.startsWith(storagePath + '/') && videoPoster(image.storage_path)) {
        await deleteObject(storageRef(storage, image.storage_path.slice(0,-4) + '.mp4'))
      }
    } catch {}
    setConfirmDelete(null)
  }

  async function setAsHero(image) {
    const batch = writeBatch(db)
    images.forEach(img => batch.update(doc(db, ...firestorePath.split('/'), img.id), { is_hero: img.id === image.id }))
    mirrorHero(batch, image)
    await batch.commit()
    await notifyHero(image)
  }

  async function handleDragEnd(event) {
    const { active, over } = event
    if (!over || active.id === over.id) return
    const oldIdx = images.findIndex(i => i.id === active.id)
    const newIdx = images.findIndex(i => i.id === over.id)
    const reordered = arrayMove(images, oldIdx, newIdx)
    // Write new sort_order values to Firestore
    await Promise.all(
      reordered.map((img, idx) =>
        updateDoc(doc(db, ...firestorePath.split('/'), img.id), { sort_order: idx })
      )
    )
  }

  return (
    <div>
      {/* Upload */}
      <label
        className={`flex items-center justify-center gap-2 border-2 border-dashed rounded-none p-4 cursor-pointer transition-colors
 ${uploading   ? 'border-brand-300 bg-brand-50 cursor-wait' :
            dragOver    ? 'border-brand-400 bg-brand-50 scale-[1.01]' :
                          'border-warm-grey hover:border-brand-300 hover:bg-brand-50'}`}
        onDragOver={e => { e.preventDefault(); setDragOver(true) }}
        onDragLeave={() => setDragOver(false)}
        onDrop={handleDrop}
      >
        <span className="text-ink-60">{dragOver ? <FolderOpen size={20} /> : <Paperclip size={20} />}</span>
        <span className="text-sm text-ink-70">
          {uploading ? t('Uploading…') : dragOver ? t('Drop to upload')
            : allowVideo ? 'Upload images or MP4 · up to 25 MB per video' : onExtraFiles ? t('Upload photos or videos, or drag & drop') : t('Upload images or drag & drop')}
        </span>
        <input type="file" accept={allowVideo ? 'image/*,video/mp4,.mp4' : onExtraFiles && extraAccept ? `image/*,${extraAccept}` : 'image/*'}
               multiple className="hidden" onChange={handleFiles} disabled={uploading} />
      </label>

      {uploadError && <p role="alert" className="text-red-700">{uploadError}</p>}
      {/* Sortable grid */}
      {images.length > 0 && (
        <>
          <p className="text-xs text-ink-60 mt-2 mb-1">{t('Drag images to reorder')}</p>
          <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
            <SortableContext items={images.map(i => i.id)} strategy={rectSortingStrategy}>
              <div className="grid grid-cols-2 gap-2">
                {images.map((img, idx) => (
                  <SortableImageCard
                    key={img.id}
                    // `heroImage` predates the per-image `is_hero` flag. Treat
                    // either source as authoritative while editing so replacing
                    // or deleting an old hero also refreshes the product cache.
                    img={img.is_hero || img.file_url === heroUrl ? { ...img, is_hero: true } : img}
                    idx={idx}
                    typeOptions={typeOptions}
                    captionable={captionable}
                    showVisibility={showVisibility}
                    brandedForCustomers={brandedForCustomers}
                    onHeroChange={onHeroChange ? setAsHero : null}
                    onDelete={setConfirmDelete}
                    onLightbox={setLightbox}
                    downloadPrefix={downloadPrefix}
                    firestorePath={firestorePath}
                    onEnhance={enhanceable && !videoPoster(img.file_url) ? (img => { captureScroll(); setEditTab('ai'); setEnh({ img, before: img.file_url, after: null, mode: null, busy: false, error: '', colorWarning: false }) }) : null}
                  />
                ))}
              </div>
            </SortableContext>
          </DndContext>
        </>
      )}

      {/* Lightbox */}
      {lightbox && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80" onClick={() => setLightbox(null)}>
          {images.length > 1 && (
            <span className="absolute top-4 left-4 text-white/80 text-sm font-mono">{lightboxIdx + 1} / {images.length}</span>
          )}
          {images.length > 1 && (
            <button type="button" onClick={e => { e.stopPropagation(); goLightbox(-1) }}
                    className="absolute left-2 sm:left-4 top-1/2 -translate-y-1/2 text-white bg-white/15 hover:bg-white/25 rounded-full p-2 sm:p-3"
                    aria-label={t('Previous image')}>
              <ChevronLeft size={22} />
            </button>
          )}
          <ProductMedia src={lightbox.file_url} alt="" className="max-w-full max-h-full rounded-none object-contain" onClick={e => e.stopPropagation()} />
          {images.length > 1 && (
            <button type="button" onClick={e => { e.stopPropagation(); goLightbox(1) }}
                    className="absolute right-2 sm:right-4 top-1/2 -translate-y-1/2 text-white bg-white/15 hover:bg-white/25 rounded-full p-2 sm:p-3"
                    aria-label={t('Next image')}>
              <ChevronRight size={22} />
            </button>
          )}
          <div className="absolute top-4 right-4 flex gap-2">
            <button
              type="button"
              onClick={e => { e.stopPropagation(); downloadImage(lightbox, makeDownloadName(downloadPrefix, images.findIndex(i => i.id === lightbox.id))) }}
              className="text-white bg-white/20 hover:bg-white/30 px-3 py-1.5 rounded-none text-sm"
            ><span className="inline-flex items-center gap-1"><Download size={14} />{t('Download')}</span></button>
            <button className="text-white bg-white/20 hover:bg-white/30 px-3 py-1.5 rounded-none text-sm inline-flex items-center" onClick={() => setLightbox(null)}><X size={16} /></button>
          </div>
        </div>
      )}

      {enh && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70" onClick={() => !enh.busy && closeEditor()}>
          <div className="bg-white rounded-none max-w-3xl w-full p-5" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm text-ink-80 inline-flex items-center gap-1.5"><Sparkles size={15} /> {t('Edit image — review before replacing')}</h3>
              <button type="button" onClick={() => !enh.busy && closeEditor()} className="text-ink-60 hover:text-ink-80"><X size={16} /></button>
            </div>

            {/* Tabs: AI enhance vs manual adjust */}
            <div className="flex gap-1 mb-3 border-b border-warm-grey">
              {[
                { key: 'ai',     label: 'AI enhance' },
                { key: 'adjust', label: 'Adjust (manual)' },
              ].map(tab => (
                <button
                  key={tab.key}
                  type="button"
                  disabled={enh.busy}
                  onClick={() => { setEditTab(tab.key); setEnh(e => e ? { ...e, after: null, mode: null, colorWarning: false, error: '' } : e) }}
                  className={`px-3 py-1.5 text-sm font-medium border-b-2 -mb-px transition-colors ${
 editTab === tab.key
                      ? 'border-brand-600 text-brand-700'
                      : 'border-transparent text-ink-60 hover:text-ink-70'
                  }`}
                >
                  {t(tab.label)}
                </button>
              ))}
            </div>

            {editTab === 'adjust' ? (
              <ManualAdjust
                src={enh.before}
                disabled={enh.busy}
                onResult={dataUrl => setEnh(e => e ? { ...e, after: dataUrl, mode: 'adjust' } : e)}
              />
            ) : (
            <>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <p className="text-2xs uppercase tracking-wide text-ink-60 mb-1">{t('Original')}</p>
                <div className="aspect-square bg-ivory-dark border border-warm-grey rounded-none flex items-center justify-center overflow-hidden">
                  <img src={enh.before} alt="" className="w-full h-full object-contain" />
                </div>
              </div>
              <div>
                <p className="text-2xs uppercase tracking-wide text-ink-60 mb-1">{t('Enhanced')} {enh.after && `· ${enh.mode}`}</p>
                <div className="aspect-square bg-ivory-dark border border-warm-grey rounded-none flex items-center justify-center overflow-hidden">
                  {enh.busy ? <span className="text-xs text-ink-60">{t('Working… (AI, ~10–20s)')}</span>
                    : enh.after ? <img src={enh.after} alt="" className="w-full h-full object-contain" />
                    : <span className="text-xs text-ink-60">{t('Describe colours below, then pick Clean or Enhance')}</span>}
                </div>
              </div>
            </div>
            {/* Colour hint — shown before first enhancement and persists */}
            <div className="mt-3">
              <label className="text-2xs font-medium text-ink-60 uppercase tracking-wide">
                {t('Describe product colours')} <span className="normal-case font-normal text-ink-60">{t('(optional — helps AI preserve them)')}</span>
              </label>
              <input
                className="input mt-1 text-sm"
                placeholder={t('e.g. red body with gold trim, blue inner heart, clear crystal base')}
                value={colorHint}
                onChange={e => setColorHint(e.target.value)}
                disabled={enh.busy}
              />
            </div>
            {/* Recolor panel */}
            <div className="mt-3 border border-warm-grey rounded-none overflow-hidden">
              <button type="button"
                className="w-full flex items-center justify-between px-3 py-2 text-xs font-medium text-ink-60 hover:bg-ivory"
                onClick={() => setRecolorOpen(o => !o)}>
                <span className="flex items-center gap-1.5"><Sparkles size={12} /> {t('Change colours')}</span>
                <span className="text-ink-60">{recolorOpen ? '▲' : '▼'}</span>
              </button>
              {recolorOpen && (
                <div className="px-3 pb-3 pt-2 bg-ivory space-y-2">
                  <input
                    className="input text-sm"
                    placeholder={t('e.g. change the gold to silver, make the ribbon red instead of blue')}
                    value={recolorPrompt}
                    onChange={e => setRecolorPrompt(e.target.value)}
                    disabled={enh.busy}
                  />
                  <button type="button"
                    disabled={enh.busy || !recolorPrompt.trim()}
                    onClick={() => runEnhance(enh.img, 'recolor', recolorPrompt.trim())}
                    className="btn-primary text-xs py-1.5 disabled:opacity-40">
                    {enh.busy ? t('Working…') : t('Apply recolor')}
                  </button>
                  <p className="text-2xs text-ink-60 leading-snug">{t('AI changes only what you describe — shape, background, and unmentioned colours stay the same. Always review before keeping.')}</p>
                </div>
              )}
            </div>
            {enh.colorWarning && (
              <div className="flex items-start gap-2 mt-3 rounded-none border border-amber-300 bg-amber-50 px-3 py-2.5">
                <AlertTriangle size={14} className="text-amber-600 mt-0.5 shrink-0" />
                <p className="text-xs text-amber-800 leading-snug">
                  <span className="font-semibold">{t('Possible colour change detected.')}</span>{' '}
                  {t('Parts of the product that were coloured in the original appear white or transparent in the enhanced version (e.g. a red body became white, or a blue crystal detail became clear). This is a known AI limitation with certain product colours. Check carefully — if colours are wrong, discard and try again or use the original.')}
                </p>
              </div>
            )}
            {enh.reframed && (
              <div className="flex items-start gap-2 mt-3 rounded-none border border-amber-300 bg-amber-50 px-3 py-2.5">
                <AlertTriangle size={14} className="text-amber-600 mt-0.5 shrink-0" />
                <p className="text-xs text-amber-800 leading-snug">
                  <span className="font-semibold">{t('The AI reframed the shot.')}</span>{' '}
                  {t('The output aspect ratio differs from the original, so the product was cropped, zoomed, or re-centred. Check the framing before keeping — discard and retry if part of the product is cut off.')}
                </p>
              </div>
            )}
            </>
            )}

            {enh.error && <p role="alert" className="text-xs text-brand-600 mt-2">{enh.error}</p>}

            {/* Shared footer — actions apply to whatever the active tab produced */}
            <div className="flex items-center gap-2 mt-4 flex-wrap">
              {editTab === 'ai' && <>
                <button type="button" disabled={enh.busy} onClick={() => runEnhance(enh.img, 'clean')} className="btn-secondary text-sm">{t('Clean (white bg, faithful)')}</button>
                <button type="button" disabled={enh.busy} onClick={() => runEnhance(enh.img, 'enhance')} className="btn-secondary text-sm">{t('Enhance (lighting + colour)')}</button>
              </>}
              <div className="flex-1" />
              <button type="button" disabled={enh.busy} onClick={closeEditor} className="text-sm text-ink-60 hover:text-ink px-2">{t('Discard')}</button>
              <button type="button" disabled={enh.busy || !enh.after} onClick={saveAsNew} className="btn-secondary text-sm inline-flex items-center gap-1">
                <Plus size={14} /> {enh.busy ? t('Saving…') : t('Save as new')}
              </button>
              <button type="button" disabled={enh.busy || !enh.after} onClick={keepEnhanced} className="btn-primary text-sm inline-flex items-center gap-1">
                <Check size={14} /> {enh.busy ? t('Saving…') : t('Replace original')}
              </button>
            </div>
            <p className="text-2xs text-ink-60 mt-2">
              {editTab === 'ai'
                ? 'AI re-renders the image — check the shape and colours match the real product before keeping. The original isn’t changed until you Keep.'
                : 'Adjustments are applied exactly as shown. The original isn’t changed until you Keep.'}
            </p>
            {showVisibility && <p className="text-2xs text-ink-60 mt-2">Edited images need Public approval again before use on the website. Customer-branding labels are kept.</p>}
          </div>
        </div>
      )}

      {confirmDelete && (
        <ConfirmDialog
          message={t('Delete this image? This cannot be undone.')}
          onConfirm={() => handleDelete(confirmDelete)}
          onCancel={() => setConfirmDelete(null)}
        />
      )}
    </div>
  )
}

function detectOrientation(width, height) {
  const ratio = width / height
  if (ratio >= 0.85 && ratio <= 1.18) return 'square'
  return ratio > 1 ? 'landscape' : 'portrait'
}

async function resizeToJpeg(file, maxPx = 1800) {
  const bitmap = await createImageBitmap(file)
  const orientation = detectOrientation(bitmap.width, bitmap.height)
  const scale = Math.min(1, maxPx / Math.max(bitmap.width, bitmap.height))
  const w = Math.round(bitmap.width * scale)
  const h = Math.round(bitmap.height * scale)
  const canvas = new OffscreenCanvas(w, h)
  canvas.getContext('2d').drawImage(bitmap, 0, 0, w, h)
  bitmap.close()

  // Compress until under 600KB so Firebase images are manageable for WP edge function
  const MAX = 600 * 1024
  for (const q of [0.90, 0.82, 0.72, 0.60, 0.48]) {
    const blob = await canvas.convertToBlob({ type: 'image/jpeg', quality: q })
    if (blob.size <= MAX) return { blob, orientation }
  }
  const blob = await canvas.convertToBlob({ type: 'image/jpeg', quality: 0.38 })
  return { blob, orientation }
}
