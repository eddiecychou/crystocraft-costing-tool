import { useState, useEffect, useRef } from 'react'
import { doc, getDoc, collection, orderBy, query, addDoc, getDocs, serverTimestamp } from 'firebase/firestore'
import { ref as storageRef, uploadBytes, getDownloadURL } from 'firebase/storage'
import { db, storage } from '../../firebase'
import { loadCustomerAssets, TYPE_LABEL, CATEGORIES, CATEGORY_LABEL } from '../../customerAssets'
import { Check } from 'lucide-react'

async function resizeToJpeg(file, maxPx = 2400, quality = 0.93) {
  const bitmap = await createImageBitmap(file)
  const scale = Math.min(1, maxPx / Math.max(bitmap.width, bitmap.height))
  const w = Math.round(bitmap.width * scale)
  const h = Math.round(bitmap.height * scale)
  const canvas = new OffscreenCanvas(w, h)
  canvas.getContext('2d').drawImage(bitmap, 0, 0, w, h)
  return canvas.convertToBlob({ type: 'image/jpeg', quality })
}

export default function ProductImagePicker({ productId, productCollection, itemId, customerId, selectedUrl, onSelect, onClear, onClose }) {
  const [images, setImages] = useState([])
  const [loading, setLoading] = useState(true)
  const [imageError, setImageError] = useState('')
  const [uploading, setUploading] = useState(false)
  const [tab, setTab] = useState('product')   // 'product' | 'brand'
  const [gallery, setGallery] = useState({ status: 'idle', assets: [] })
  const brandAssets = gallery.assets
  // Which of the customer's asset categories to show. A quote line is itself
  // a product image, so Product Gallery is the natural default; Brand Assets
  // (the logo) stays a click away for a cover-page style use.
  const [brandCategory, setBrandCategory] = useState('product_gallery')
  const fileInputRef = useRef(null)

  // A custom (non-catalogue) quote item has no product doc to read images
  // from — collection(db, 'products', null, 'images') threw "Cannot read
  // properties of null (reading 'indexOf')" from deep inside the Firestore
  // SDK's path validation, surfacing as a page-crashing error boundary
  // rather than a normal empty state. Skip the query entirely; custom items
  // go straight to "no images yet, upload one" below.
  useEffect(() => {
    if (!productId) { setImages([]); setLoading(false); return }
    if (productCollection === 'range_products') {
      getDoc(doc(db, 'range_products', productId))
        .then(snap => {
          const p = snap.data() || {}
          const urls = [...(p.gallery || []).map(g => typeof g === 'string' ? g : g?.url),
            ...(p.variants || []).map(v => v.image)].filter(Boolean)
          setImages([...new Set(urls)].map((url, i) => ({ id: String(i), file_url: url })))
        })
        .catch(() => setImageError('Crystocraft Range images could not be loaded.'))
        .finally(() => setLoading(false))
      return
    }
    getDocs(query(collection(db, 'products', productId, 'images'), orderBy('sort_order')))
      .then(snap => { setImages(snap.docs.map(d => ({ id: d.id, ...d.data() }))) })
      .catch(() => setImageError('Product images could not be loaded.'))
      .finally(() => setLoading(false))
  }, [productId, productCollection])

  // Load only on first open or explicit retry. An empty gallery is a completed read.
  async function loadGallery() {
    if (!customerId || gallery.status === 'loading') return
    setGallery({ status: 'loading', assets: [] })
    try {
      const assets = await loadCustomerAssets(customerId)
      setGallery({ status: 'ready', assets })
      // Logo-only customers should see their assets immediately.
      if (!assets.some(a => a.category === 'product_gallery') && assets.some(a => a.category === 'brand_asset')) {
        setBrandCategory('brand_asset')
      }
    } catch (error) {
      setGallery({ status: 'error', assets: [], message: error?.message })
    }
  }

  function selectTab(next) {
    setTab(next)
    if (next === 'brand' && gallery.status === 'idle') loadGallery()
  }

  async function handleUpload(e) {
    const file = e.target.files?.[0]
    if (!file) return
    setUploading(true)
    try {
      const resized = await resizeToJpeg(file)
      // A custom item has no product doc to file this under — upload
      // straight to its own quote-item path and select it immediately as
      // that line's custom_image, rather than recording it in a
      // products/{id}/images subcollection that doesn't exist for it.
      if (!productId || productCollection === 'range_products') {
        const path = `client_quotes/custom_items/${itemId}/${Date.now()}.jpg`
        const sRef = storageRef(storage, path)
        await uploadBytes(sRef, resized, { contentType: 'image/jpeg' })
        const url = await getDownloadURL(sRef)
        onSelect(url)
        return
      }
      const path = `products/${productId}/images/${Date.now()}.jpg`
      const sRef = storageRef(storage, path)
      await uploadBytes(sRef, resized, { contentType: 'image/jpeg' })
      const url = await getDownloadURL(sRef)
      // Save to product images subcollection
      const newDoc = await addDoc(collection(db, 'products', productId, 'images'), {
        file_url: url,
        storage_path: path,
        file_name: file.name,
        type: 'reference',
        caption: '',
        sort_order: images.length,
        uploaded_at: serverTimestamp(),
      })
      const newImg = { id: newDoc.id, file_url: url, storage_path: path, file_name: file.name }
      setImages(prev => [...prev, newImg])
      onSelect(url)
    } finally {
      setUploading(false)
      e.target.value = ''
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50" onClick={onClose}>
      <div className="bg-white rounded-none shadow-xl w-full max-w-md flex flex-col max-h-[80vh]" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between px-5 py-4 border-b border-warm-grey">
          <h2 className=" text-ink text-sm">Choose Image</h2>
          <button onClick={onClose} className="text-ink-60 hover:text-ink-70 text-xl leading-none">×</button>
        </div>

        {customerId && (
          <div className="flex gap-1 px-4 pt-3">
            {[['product', 'Product images'], ['brand', 'Customer brand images']].map(([k, label]) => (
              <button key={k} type="button" onClick={() => selectTab(k)}
                className={`px-3 py-1.5 text-xs font-medium rounded-t-lg border-b-2 -mb-px ${
 tab === k ? 'border-brand-500 text-brand-700' : 'border-transparent text-ink-60 hover:text-ink-70'}`}>
                {label}
              </button>
            ))}
          </div>
        )}

        <div className="overflow-y-auto flex-1 p-4">
          {tab === 'brand' ? (
            <>
            <div className="flex gap-1 mb-3">
              {CATEGORIES.map(c => (
                <button key={c} type="button" onClick={() => setBrandCategory(c)}
                  className={`px-2.5 py-1 text-2xs font-medium rounded-full border transition-colors ${
 brandCategory === c ? 'bg-brand-50 border-brand-300 text-brand-700' : 'border-warm-grey text-ink-60 hover:text-ink-70'}`}>
                  {CATEGORY_LABEL[c]}
                </button>
              ))}
            </div>
            {gallery.status === 'loading' ? (
              <p className="text-sm text-ink-60 text-center py-8">Loading…</p>
            ) : gallery.status === 'error' ? (
              <div className="text-sm text-center py-6">
                <p role="alert" className="text-red-500">Could not load this customer's images.{gallery.message && ' ' + gallery.message}</p>
                <button type="button" className="btn-secondary mt-3" onClick={loadGallery}>Retry</button>
              </div>
            ) : brandAssets.filter(a => a.category === brandCategory).length === 0 ? (
              <p className="text-sm text-ink-60 text-center py-6">No {CATEGORY_LABEL[brandCategory].toLowerCase()} for this customer yet. Add them on the Customer page.</p>
            ) : (
              <div className="grid grid-cols-3 gap-2">
                {brandAssets.filter(a => a.category === brandCategory).map(a => {
                  const isSelected = a.file_url === selectedUrl
                  return (
                    <div key={a.id} onClick={() => onSelect(a.file_url)} title={a.title || a.filename}
                      className={`relative cursor-pointer rounded-none overflow-hidden aspect-square border-2 bg-ivory transition-all ${isSelected ? 'border-brand-500 ring-2 ring-brand-200' : 'border-transparent hover:border-brand-300'}`}>
                      <img src={a.file_url} alt={a.title || a.filename} className="w-full h-full object-contain" />
                      <span className="absolute top-1 left-1 bg-black/50 text-white text-2xs px-1 rounded-none leading-tight">{TYPE_LABEL[a.type]}</span>
                      {isSelected && (
                        <div className="absolute inset-0 bg-brand-500/20 flex items-center justify-center">
                          <span className="bg-brand-500 text-white rounded-full w-5 h-5 flex items-center justify-center"><Check size={12} /></span>
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
            )}
            </>
          ) : loading ? (
            <p className="text-sm text-ink-60 text-center py-8">Loading…</p>
          ) : imageError ? (
            <p className="text-sm text-red-600 text-center py-6">{imageError}</p>
          ) : images.length === 0 ? (
            <p className="text-sm text-ink-60 text-center py-6">{productId ? 'No images uploaded for this product yet.' : 'No image for this custom item yet.'}</p>
          ) : (
            <div className="grid grid-cols-3 gap-2 mb-3">
              {images.map(img => {
                const isSelected = img.file_url === selectedUrl
                return (
                  <div
                    key={img.id}
                    onClick={() => onSelect(img.file_url)}
                    className={`relative cursor-pointer rounded-none overflow-hidden aspect-square border-2 transition-all ${isSelected ? 'border-brand-500 ring-2 ring-brand-200' : 'border-transparent hover:border-brand-300'}`}
                  >
                    <img src={img.file_url} alt="" className="w-full h-full object-cover" />
                    {isSelected && (
                      <div className="absolute inset-0 bg-brand-500/20 flex items-center justify-center">
                        <span className="bg-brand-500 text-white rounded-full w-5 h-5 flex items-center justify-center"><Check size={12} /></span>
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          )}
        </div>

        <div className="px-4 py-3 border-t border-warm-grey flex items-center justify-between gap-2">
          <div className="flex gap-2">
            {tab === 'product' && (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={uploading}
                className="btn-secondary text-xs py-1.5 px-3"
              >
                {uploading ? 'Uploading…' : '+ Upload new'}
              </button>
            )}
            <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={handleUpload} />
            {selectedUrl && (
              <button type="button" onClick={onClear} className="text-xs text-ink-60 hover:text-red-500 py-1.5 px-2">
                Clear
              </button>
            )}
          </div>
          <p className="text-xs text-ink-60">
            {tab === 'brand' ? 'Curated on the Customer page' : productId && productCollection !== 'range_products' ? 'Uploads save to the product immediately. Save Changes applies the selection.' : 'Uploads store the file immediately. Save Changes applies it to this line.'}
          </p>
        </div>
      </div>
    </div>
  )
}
