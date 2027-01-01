import ProductMedia, { hasMotionSource } from '../components/ProductMedia'
import { useState, useEffect } from 'react'
import { frontPagePairing } from '../frontPagePairing'
import { createFrontPageProducts } from '../frontPageProducts'
import { LEAD_COUNT, matchesPhoto, previewFor } from '../domain/homepagePreview'
import { useFrontPageFeatured, saveLeadPreviews, saveFrontPageFeatured, replaceFrontPageFeatured, matchingPhotoCards, replaceMatchingPhotos, loadFrontPageProductImages } from '../frontPageFeatured'
import { isGifImageUrl } from '../imageDownloadUrl'
import { prepareFrontPageGifPoster } from '../frontPageGifPoster'
import FrontPageProductPicker from '../components/FrontPageProductPicker'
import LoadingBar from '../components/LoadingBar'
import ConfirmDialog from '../components/ConfirmDialog'
import { Check, AlertTriangle, ChevronUp, ChevronDown, GripVertical, Plus, Trash2, Star, Image as ImageIcon } from 'lucide-react'
import { DndContext, KeyboardSensor, PointerSensor, closestCenter, useSensor, useSensors } from '@dnd-kit/core'
import { SortableContext, arrayMove, rectSortingStrategy, sortableKeyboardCoordinates, useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'

function PairingBadge({ card }) {
  const unpaired = card.featured ? card.count % 2 === 1 : card.unpaired
  const Icon = unpaired ? AlertTriangle : Check
  return (
    <p className={`mb-2 flex items-center gap-1.5 px-2 py-1 text-xs font-medium ${unpaired ? 'bg-amber-100 text-amber-900' : 'bg-emerald-100 text-emerald-900'}`}>
      <Icon size={15} className="shrink-0" aria-hidden="true" />
      {card.featured ? (
        <span>
          {card.count} {card.count === 1 ? 'card follows' : 'cards follow'}
          {unpaired && ' · 1 unpaired'}
        </span>
      ) : (
        <span>
          <strong className="tabular-nums">{card.position}/2</strong>
          {unpaired ? ' · Unpaired' : ' · Paired'}
        </span>
      )}
    </p>
  )
}

function SortableFrontPageCard({ id, name, disabled, children }) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({ id, disabled })
  return (
    <div ref={setNodeRef} className={`card relative overflow-hidden ${isDragging ? 'z-10 opacity-75' : ''}`}
      style={{ transform: CSS.Transform.toString(transform), transition }}>
      <button ref={setActivatorNodeRef} type="button" {...attributes} {...listeners}
        disabled={disabled} aria-label={`Reorder ${name}`}
        className="absolute right-2 top-2 z-10 inline-flex h-11 w-11 touch-none items-center justify-center border border-warm-grey bg-white text-ink cursor-grab active:cursor-grabbing hover:bg-ivory focus-visible:outline-brand-600 disabled:opacity-50">
        <GripVertical size={18} aria-hidden="true" />
      </button>
      {children}
    </div>
  )
}

// Homepage (/shop) "Featured Products" — 8+ hand-picked showcase cards, each
// a specific product AND a specific one of its own photos (owner,
// 2026-08-11). See src/frontPageFeatured.js for the storage shape and
// src/components/FrontPageProductPicker.jsx for the product+photo picker.
export default function FrontPageConfig({ embedded = false }) {
  const cfg = useFrontPageFeatured()
  const [catalogue, setCatalogue] = useState(createFrontPageProducts)
  const [warnings, setWarnings] = useState({})
  const [products, setProducts] = useState(null)
  const [loadFailed, setLoadFailed] = useState(false)
  const [attempt, setAttempt] = useState(0)
  const [pickerFor, setPickerFor] = useState(null) // null | 'new' | original featured card
  const [confirmRemove, setConfirmRemove] = useState(null)
  const [status, setStatus] = useState(null)
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  )

  useEffect(() => {
    if (!cfg) return
    let active = true
    setLoadFailed(false)
    catalogue.namesFor(cfg.items).then(map => {
      if (!active) return
      setProducts(map)
      setWarnings({})
      // Do not delay rendering the cards while the Corporate Gift checks run.
      return Promise.all(cfg.items.map(async item => {
        const meta = map[item.product_type + ':' + item.product_id]
        return [item.id, await catalogue.warningFor(item, meta)]
      })).then(entries => {
        if (active) setWarnings(Object.fromEntries(entries.filter(([, message]) => message)))
      })
    }).catch(() => { if (active) setLoadFailed(true) })
    return () => { active = false }
  }, [catalogue, cfg, attempt])

  const items = cfg?.items || []
  const productName = item => products?.[`${item.product_type}:${item.product_id}`]?.name || item.product_id

  async function persist(save) {
    if (status === 'saving') return
    setStatus('saving')
    try {
      await save()
      setStatus('saved')
    } catch (e) {
      setStatus('Error: ' + (e?.message || 'could not save'))
    }
  }

  async function gifPreviewFor(item) {
    const photos = await loadFrontPageProductImages({ id: item.product_id, type: item.product_type })
    if (!photos.some(photo => photo.url === item.image_url)) throw Error('Choose a photo eligible for the buyer homepage.')
    return { source: item.image_url, url: await prepareFrontPageGifPoster(item.image_url) }
  }

  function toggleHighlight(item, highlighted) {
    persist(async () => {
      const gif_preview = !highlighted && isGifImageUrl(item.image_url) && !item.gif_preview
        ? await gifPreviewFor(item) : item.gif_preview || null
      await replaceFrontPageFeatured(item, { highlighted: !highlighted, gif_preview }, true)
    })
  }

  function preparePreview(item) {
    persist(async () => {
      const gif_preview = await gifPreviewFor(item)
      await replaceFrontPageFeatured(item, { gif_preview })
    })
  }

  // Prepare only authorised gallery selections, never on an editor page view.
  // Failures leave the original image path and the save workflow intact.
  async function prepareCard(item, picked) {
    if (isGifImageUrl(item.image_url) || !item.image_url.startsWith('https://firebasestorage.googleapis.com/')) return null
    try {
      const photos = picked ? [picked] : await loadFrontPageProductImages({ id: item.product_id, type: item.product_type })
      if (!photos.some(p => p.url === item.image_url && (item.product_type === 'range' || p.publicImage))) return null
      const { prepareThumbnail } = await import('../homepageThumbnail')
      const { storage } = await import('../firebase')
      return await prepareThumbnail(storage, item)
    } catch { return null }
  }

  const lead = items.slice(0, LEAD_COUNT)
  const missing = lead.filter((item, i) => !warnings[item.id] && catalogue.canPreview(item) &&
    item.image_url.startsWith('https://firebasestorage.googleapis.com/') && !isGifImageUrl(item.image_url) &&
    !previewFor(item, cfg?.lead_previews) && !lead.slice(0, i).some(other => matchesPhoto(item, other)))

  async function prepareMissing() {
    if (status === 'saving') return
    setStatus('saving')
    try {
      const prepared = (await Promise.all(missing.map(item => prepareCard(item)))).filter(Boolean)
      if (prepared.length) await saveLeadPreviews(lead, prepared)
      const skipped = missing.length - prepared.length
      setStatus(skipped ? 'Prepared ' + prepared.length + ' of ' + missing.length + '. ' + skipped +
        ' unavailable or restricted. Existing images are unchanged.' : 'Homepage previews ready.')
    } catch (error) { setStatus('Error: ' + error.message) }
  }

  async function handlePicked({ product_type, product_id, image_url }, position = 'end', replaceCards, picked) {
    const after = items.findIndex(item => position === `after:${item.id}`)
    if (pickerFor === 'new' && position?.startsWith('after:') && after < 0)
      throw Error('That product is no longer on the front page. Choose another position.')
    const gif_preview = isGifImageUrl(image_url) ? { source: image_url, url: await prepareFrontPageGifPoster(image_url) } : null
    const selection = { product_type, product_id, image_url, gif_preview }
    const inLead = pickerFor === 'new' ? (position === 'end' ? items.length : after + 1) < LEAD_COUNT
      : lead.some(item => item.id === pickerFor.id || (replaceCards && matchesPhoto(item, pickerFor)))
    const prepared = []
    if (inLead && !previewFor(selection, cfg.lead_previews)) {
      // A poor connection must not hold a photo selection hostage.
      const preview = await Promise.race([
        prepareCard(selection, picked),
        new Promise(resolve => setTimeout(() => resolve(null), 3000)),
      ])
      if (preview) prepared.push(preview)
    }
    if (pickerFor === 'new') {
      const next = [...items]
      next.splice(position === 'end' ? items.length : after + 1, 0, selection)
      await saveFrontPageFeatured(next, cfg, prepared)
    } else if (replaceCards) {
      await replaceMatchingPhotos(pickerFor, selection, replaceCards, prepared)
    } else {
      await replaceFrontPageFeatured(pickerFor, selection, false, prepared)
    }
    setStatus('saved')
    setPickerFor(null)
  }

  function move(from, to) {
    if (from < 0 || to < 0 || to >= items.length || from === to) return
    persist(() => saveFrontPageFeatured(arrayMove(items, from, to), cfg))
  }

  function handleDragEnd({ active, over }) {
    if (over) move(items.findIndex(item => item.id === active.id), items.findIndex(item => item.id === over.id))
  }

  function remove(id) {
    persist(() => saveFrontPageFeatured(items.filter(it => it.id !== id), cfg))
    setConfirmRemove(null)
  }

  if (loadFailed) return (
    <div role="alert">Could not load featured products. <button className="btn-secondary" onClick={() => setAttempt(n => n + 1)}>Retry</button></div>
  )
  if (cfg === null || products === null) return <LoadingBar />

  const { cards, leadingCount } = frontPagePairing(items, cfg.manual_highlights)

  return (
    <div className={embedded ? 'p-4 md:p-6' : 'p-4 md:p-6 max-w-4xl'}>
      {!embedded && <h1 className="text-xl md:text-2xl mb-1">Front Page Configuration</h1>}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-2">
        <p className="text-sm text-ink-60">
          Drag to arrange products. Pair standard cards (1/2 and 2/2) before the next featured product.
        </p>
        {missing.length > 0 && (
          <button type="button" className="btn-secondary text-xs" disabled={status === 'saving'}
            title="Prepare small copies of the first three cards without changing the originals" onClick={prepareMissing}>
            Prepare homepage previews ({missing.length})
          </button>
        )}
        <button type="button" className="btn-secondary text-xs" disabled={status === 'saving'}
          onClick={() => setCatalogue(createFrontPageProducts())}>Recheck images</button>
        <button type="button" disabled={status === 'saving'} onClick={() => setPickerFor('new')} className="btn-primary">
          <Plus size={16} aria-hidden="true" /> Add product
        </button>
      </div>
      {status === 'saving' && <p role="status" className="text-xs text-ink-60 mb-4">Saving…</p>}
      {status === 'saved' && <p role="status" className="text-xs text-emerald-600 mb-4">Saved.</p>}
      {status && typeof status === 'string' && status.startsWith('Error') && <p role="alert" className="text-xs text-red-600 mb-4">{status}</p>}
      {status && status !== 'saving' && status !== 'saved' && !status.startsWith('Error') &&
        <p role="status" className="text-xs text-ink-60 mb-4">{status}</p>}
      {!status && <div className="mb-4" />}
      {items.some(item => warnings[item.id]) && (
        <section aria-label="Review display images" className="mb-4 bg-amber-50 border border-amber-200 p-3 text-sm text-amber-900">
          <h2 className="font-medium">Review display images</h2>
          {items.map((item, i) => warnings[item.id] && (
            <div key={item.id} className="flex flex-wrap items-center justify-between gap-x-3 border-t border-amber-200 mt-2 pt-2">
              <div className="min-w-0 flex-1 basis-56 break-words">
                <p className="font-medium">Position {i + 1} · {productName(item)}</p>
                <p>{warnings[item.id]}</p>
              </div>
              <button type="button" className="min-h-11 underline text-brand-700" disabled={status === 'saving'}
                aria-label={`Change image at position ${i + 1} for ${productName(item)}`}
                onClick={() => setPickerFor(item)}>Change image</button>
            </div>
          ))}
        </section>
      )}
      {leadingCount % 2 === 1 && (
        <p className="mb-4 border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
          {leadingCount} standard {leadingCount === 1 ? 'card' : 'cards'}{leadingCount < items.length && ' before the first featured product'} · 1 unpaired
        </p>
      )}

      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
        <SortableContext items={items.map(item => item.id)} strategy={rectSortingStrategy}>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3 mb-4">
            {items.map((it, i) => {
              const meta = products[`${it.product_type}:${it.product_id}`]
              const highlighted = cards[i].featured
              const saving = status === 'saving'
              return (
                <SortableFrontPageCard key={it.id} id={it.id} name={productName(it)} disabled={saving || items.length < 2}>
                  <button type="button" onClick={() => setPickerFor(it)} aria-label={`Change display image for ${meta?.name || 'featured product'}`}
                    disabled={saving} className="block w-full aspect-square bg-ivory-dark overflow-hidden focus-visible:outline-brand-600">
                    <ProductMedia src={it.gif_preview && !hasMotionSource(it.image_url) ? it.gif_preview.url : it.image_url}
                      poster={it.gif_preview?.url} alt="" loading="lazy" decoding="async" className="w-full h-full object-cover" draggable={false} />
                  </button>
                  <div className="p-3">
                    <p className="text-sm text-ink truncate" title={meta?.name}>{meta?.name || '(product not found)'}</p>
                    <p className="text-2xs text-ink-60 uppercase tracking-wide mb-2">{it.product_type === 'range' ? 'Figurine' : 'Corporate'}</p>
                    {warnings[it.id] && (
                      <p className="mb-2 bg-amber-50 p-2 text-xs text-amber-900">
                        Position {i + 1} · {warnings[it.id]}
                      </p>
                    )}
                    <div className="flex flex-wrap items-center gap-1.5 mb-2">
                      <button type="button" aria-pressed={highlighted} disabled={saving}
                        onClick={() => toggleHighlight(it, highlighted)}
                        className={`inline-flex min-h-10 items-center gap-1.5 px-2 border text-xs focus-visible:outline-brand-600 disabled:opacity-50 ${highlighted ? 'border-brand-300 bg-brand-50 text-brand-700' : 'border-warm-grey text-ink hover:bg-ivory'}`}>
                        <Star size={15} fill={highlighted ? 'currentColor' : 'none'} aria-hidden="true" /> Feature product
                      </button>
                      {isGifImageUrl(it.image_url) && !it.gif_preview && (
                        <button type="button" disabled={saving} onClick={() => preparePreview(it)}
                          className="min-h-10 px-2 border border-warm-grey text-xs text-brand-600 hover:bg-ivory disabled:opacity-50">
                          Prepare GIF preview
                        </button>
                      )}
                    </div>
                    <PairingBadge card={cards[i]} />
                    <div className="flex flex-wrap items-center gap-1.5">
                      <button type="button" onClick={() => move(i, i - 1)} disabled={saving || i === 0}
                        className="inline-flex items-center justify-center size-11 md:size-8 border border-ivory-dark text-ink-60 hover:text-ink disabled:opacity-30" title="Move earlier">
                        <ChevronUp size={13} />
                      </button>
                      <button type="button" onClick={() => move(i, i + 1)} disabled={saving || i === items.length - 1}
                        className="inline-flex items-center justify-center size-11 md:size-8 border border-ivory-dark text-ink-60 hover:text-ink disabled:opacity-30" title="Move later">
                        <ChevronDown size={13} />
                      </button>
                      <button type="button" disabled={saving} onClick={() => setPickerFor(it)}
                        className="inline-flex min-h-11 md:min-h-9 items-center gap-1.5 px-2 border border-warm-grey text-xs text-brand-600 hover:bg-ivory">
                        <ImageIcon size={15} aria-hidden="true" /> Change image
                      </button>
                      <button type="button" disabled={saving} onClick={() => setConfirmRemove(it.id)}
                        className="inline-flex items-center justify-center size-11 md:size-8 border border-ivory-dark text-ink-60 hover:text-red-600 ml-auto" title="Remove">
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>
                </SortableFrontPageCard>
              )
            })}
          </div>
        </SortableContext>
      </DndContext>

      {items.length === 0 && (
        <p className="text-sm text-ink-60">No featured products yet — click "Add product" to pick your first one.</p>
      )}

      {pickerFor && (
        <FrontPageProductPicker loadProducts={catalogue.picker} initialProduct={pickerFor === 'new' ? null : {
          id: pickerFor.product_id, type: pickerFor.product_type,
          name: products[`${pickerFor.product_type}:${pickerFor.product_id}`]?.name || pickerFor.product_id,
        }} currentImage={pickerFor.image_url}
          matchingCards={pickerFor === 'new' ? [] : matchingPhotoCards(items, pickerFor)}
          positions={pickerFor === 'new' ? items.map((item, index) => ({
            value: `after:${item.id}`,
            label: `${index + 1}. ${productName(item)}`,
          })) : undefined}
          onSelect={handlePicked} onClose={() => setPickerFor(null)} />
      )}

      {confirmRemove && (
        <ConfirmDialog
          message="Remove this product from the homepage Featured Products section?"
          onConfirm={() => remove(confirmRemove)}
          onCancel={() => setConfirmRemove(null)}
        />
      )}
    </div>
  )
}
