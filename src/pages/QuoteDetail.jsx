import { giftPriceIssue } from '../quoteGiftPricing.js'
import { selectionIssue, configureGift, setGiftMode, removeGiftLine } from '../giftVariations.js'
import { quoteTierTotals, QUOTE_STATUS_OPTIONS } from '../quotes.js'
import { formatOcDateTime } from '../ocTime.js'
import { galleryReference } from '../brandGalleryUrls'
import { gallerySession } from '../brandGallerySession'
import { useState, useEffect } from 'react'
import {
  DndContext, closestCenter, PointerSensor, useSensor, useSensors,
} from '@dnd-kit/core'
import {
  SortableContext, verticalListSortingStrategy,
  arrayMove,
} from '@dnd-kit/sortable'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { doc, getDoc, deleteDoc } from 'firebase/firestore'
import { db } from '../firebase'
import BankDetailsPicker from '../components/quotes/BankDetailsPicker'
import QuoteItem from '../components/quotes/QuoteItem'
import UploadedQuoteDetail from '../components/quotes/UploadedQuoteDetail'
import { Copy } from 'lucide-react'
import ConfirmDialog from '../components/ConfirmDialog'
import LoadingBar from '../components/LoadingBar'
import QuoteExport from '../components/QuoteExport'
import { listBankAccounts, formatBankDetails } from '../bankAccounts'
import { quoteItemKey, hasIncompleteRangeLine } from '../rangeQuote'
import { createQuoteCatalogues, verifyQuoteChoices } from '../quotePickerCatalogues'
import QuoteProductPicker from '../components/QuoteProductPicker'
import { customQuoteLine, prepareQuoteDraftProducts, editGiftLines } from '../quoteItems'
import useQuoteDraft from '../hooks/useQuoteDraft'
import { deleteUploadedQuote } from '../quoteDocument'
import QuoteSaveBar from '../components/QuoteSaveBar'
import useQuoteCopy from '../hooks/useQuoteCopy'
import {QuoteOrderHistory} from '../components/shipping/QuoteOrderRecovery'
import {useCan} from '../access'

export default function QuoteDetail({ uid }) {
  const { id } = useParams()
  return <QuoteEditor key={JSON.stringify([uid, id])} id={id} uid={uid} />
}

function QuoteEditor({ id, uid }) {
  const can = useCan()
  const navigate = useNavigate()
  const editor = useQuoteDraft(id, uid)
  const { quote, items, edit, dirty, busy } = editor
  const patchQuote = patch => edit(state => ({ ...state, quote: { ...state.quote, ...patch } }))
  const changeItems = fn => edit(state => ({ ...state, items: fn(state.items) }))
  const patchItem = (id, patch) => changeItems(rows => rows.map(row => row.id === id ? { ...row, ...patch } : row))
  const [catalogues] = useState(createQuoteCatalogues)
  const [showProductPicker, setShowProductPicker] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [showExport, setShowExport] = useState(false)
  const copy = useQuoteCopy(id, uid, editor.version, dirty || busy)
  const [actionError,setActionError]=useState('')
  const [liveImages, setLiveImages] = useState({}) // { product_id: heroImage }
  const [bankAccounts, setBankAccounts] = useState([])

  // Our receiving accounts, for the payment-details block below.
  useEffect(() => {
    listBankAccounts({ activeOnly: true })
      .then(setBankAccounts)
      .catch((e) => console.error('bank accounts failed to load', e))
  }, [])

  // Refresh display images only when product membership changes. Never let a
  // late catalogue response replace editable quote lines.
  const heroIds = JSON.stringify([...new Set(items.filter(i => i.product_collection !== 'range_products')
    .map(i => i.product_id).filter(Boolean))].sort())
  const privateImage = items.some(i => galleryReference(i.custom_image, import.meta.env?.VITE_FIREBASE_STORAGE_BUCKET))
  useEffect(() => {
    if (privateImage) gallerySession().catch(() => {})
  }, [privateImage])
  useEffect(() => {
    let active = true
    Promise.all(JSON.parse(heroIds).map(async pid => {
      const product = await getDoc(doc(db, 'products', pid)).catch(() => null)
      return [pid, product?.data()?.heroImage || null]
    })).then(entries => { if (active) setLiveImages(Object.fromEntries(entries)) })
    return () => { active = false }
  }, [heroIds])

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }))

  async function handleDragEnd(event) {
    const { active, over } = event
    if (!over || active.id === over.id) return
    const oldIndex = items.findIndex(i => i.id === active.id)
    const newIndex = items.findIndex(i => i.id === over.id)
    if (oldIndex >= 0 && newIndex >= 0) changeItems(rows => arrayMove(rows, oldIndex, newIndex))
  }

  async function handleDelete() {
    try {
      if (quote.quote_type === 'uploaded') await deleteUploadedQuote(quote)
      else await deleteDoc(doc(db, 'client_quotes', id))
      navigate('/quotes')
    } catch (error) {
      setConfirmDelete(false)
      setActionError(error.code === 'quote-conflict'
        ? 'The saved quotation changed. Reload and review it before deleting.'
        : 'This quote could not be deleted. Quotes with saved conversion requests retain their history; reload to check the current state.')
    }
  }

  function handleVariation(source, values) {
    const updated = editGiftLines(items, source, values)
    changeItems(() => updated)
  }

  async function handleAddProducts(products, reused, compare) {
    if (reused.length) await verifyQuoteChoices(reused)
    const additions = await prepareQuoteDraftProducts(quote, items, products, compare)
    if (additions.length) changeItems(rows => [...rows, ...additions])
    setShowProductPicker(false)
  }

  if (!quote) return editor.error ? <p role="alert" className="p-5">{editor.error}</p> : <LoadingBar />

  // ── Uploaded quote view ──────────────────────────────────────────────────
  if (quote.quote_type === 'uploaded') {
    return <>
      <UploadedQuoteDetail editor={editor} onDelete={handleDelete} canDelete={!Object.prototype.hasOwnProperty.call(quote,'order_conversion_version')} />
      {actionError&&<p role="alert" className="text-sm text-brand-700 p-5">{actionError}</p>}
      {can('shipping')&&can('quotes')&&(quote.converted_order_id||Object.prototype.hasOwnProperty.call(quote,'order_conversion_version'))&&<div className="max-w-4xl p-4 md:p-6"><QuoteOrderHistory quoteId={id} disabled /></div>}
    </>
  }

  const quoteCurrency = quote.quote_currency || 'HKD'
  const quoteRates = { HKD: 1, RMB: quote.rmb_to_hkd || 1.09, USD: quote.usd_to_hkd || 7.78, EUR: quote.eur_to_hkd || 8.60 }
  const pendingChoice = selectionIssue(items)
  const exportIssue = giftPriceIssue(items)
  const piIssue = giftPriceIssue(items, true)
  const incompleteRangeCount = items.filter(hasIncompleteRangeLine).length

  const tierTotals = quote.show_total && !exportIssue ? quoteTierTotals(items) : []

  return (
    <div className="p-4 md:p-6 max-w-4xl">
      <Link to="/quotes" className="text-sm text-brand-600 hover:underline">← Quotes</Link>

      {!dirty && !copy.busy && editor.recoveries.map(entry => (
        <div key={entry.key} className="card mt-3 p-3 flex flex-wrap gap-3 items-center text-sm">
          <span>Local draft · {formatOcDateTime(new Date(entry.time))} HKT</span>
          <button type="button" className="btn-secondary text-xs" onClick={() => editor.recover(entry)}>Restore draft</button>
          <button type="button" className="text-brand-700" onClick={() => {
            if (window.confirm('Remove this local draft?')) editor.forget(entry)
          }}>Remove draft</button>
        </div>
      ))}
      <fieldset disabled={busy || copy.busy} className="min-w-0" inert={busy || copy.busy ? '' : undefined}>
      {/* Header */}
      <div className="mt-2 mb-6">
        <input
          className="text-xl md:text-2xl font-bold text-ink bg-transparent border-b border-transparent hover:border-warm-grey focus:border-brand-300 focus:outline-none w-full"
          placeholder="Client name"
          value={quote.client_name || ''}
          onChange={e => patchQuote({ client_name: e.target.value })}
        />

        {/* Editable client detail fields */}
        <p className="text-xs text-ink-60 mt-2 mb-1">Use Save Changes to apply edits before exporting or converting to PI.</p>
        <div className="grid grid-cols-2 gap-x-4 gap-y-1 max-w-lg">
          {[
            { label: 'Contact',  field: 'contact_name' },
            { label: 'Email',    field: 'contact_email' },
            { label: 'Phone',    field: 'contact_phone' },
          ].map(({ label, field }) => (
            <div key={field} className="flex items-center gap-1.5">
              <span className="text-xs text-ink-60 w-14 shrink-0">{label}</span>
              <input
                className="min-w-0 text-xs text-ink-70 bg-transparent border-b border-transparent hover:border-warm-grey focus:border-brand-300 focus:outline-none flex-1 py-0.5"
                placeholder="—"
                value={quote[field] || ''}
                onChange={e => patchQuote({ [field]: e.target.value })}
              />
            </div>
          ))}
        </div>
        {/* Address — full-width textarea so long addresses can wrap across lines */}
        <div className="flex items-start gap-1.5 max-w-lg mt-1">
          <span className="text-xs text-ink-60 w-14 shrink-0 pt-0.5">Address</span>
          <textarea
            className="text-xs text-ink-70 bg-transparent border-b border-transparent hover:border-warm-grey focus:border-brand-300 focus:outline-none flex-1 py-0.5 resize-none leading-relaxed"
            rows={2}
            value={quote.contact_address || ''}
            onChange={e => patchQuote({ contact_address: e.target.value })}
          />
        </div>

        <p className="text-xs text-ink-60 mt-2">
          Currency: <span className="font-medium text-ink-70">{quoteCurrency}</span>
          {' · '}
          Date:{' '}
          <input
            type="date"
            className="text-xs font-medium text-ink-70 bg-transparent border-b border-warm-grey hover:border-brand-300 focus:border-brand-400 focus:outline-none"
            value={quote.quote_date || ''}
            onChange={e => patchQuote({ quote_date: e.target.value })}
          />
        </p>

        {/* Quote reference numbers — appear on the exported quotation header */}
        <div className="flex flex-wrap gap-x-6 gap-y-1 mt-2 max-w-lg">
          {[
            { label: 'QU P/O No.', field: 'quote_no',   ph: 'e.g. QU260602-1' },
            { label: 'Ref No.',    field: 'ref_no',      ph: 'e.g. UC4932/26' },
          ].map(({ label, field, ph }) => (
            <div key={field} className="flex items-center gap-1.5">
              <span className="text-xs text-ink-60 shrink-0">{label}</span>
              <input
                className="text-xs font-medium text-ink-70 bg-transparent border-b border-warm-grey hover:border-brand-300 focus:border-brand-400 focus:outline-none w-32"
                placeholder={ph}
                value={quote[field] || ''}
                onChange={e => patchQuote({ [field]: e.target.value })}
              />
            </div>
          ))}
        </div>
        <div className="flex flex-wrap gap-2 mt-3">
          <select
            className="input w-auto text-sm py-1.5"
            value={quote.status || 'draft'}
            onChange={e => patchQuote({ status: e.target.value })}
          >
            {QUOTE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</option>)}
          </select>
          <button className="btn-secondary text-sm" onClick={() => setShowExport(true)} disabled={dirty || incompleteRangeCount > 0 || !!exportIssue}>Export</button>
          <button className="btn-secondary text-sm inline-flex items-center gap-1.5" onClick={copy.run} disabled={copy.disabled}>
            <Copy size={14} />{copy.label}
          </button>
          {!Object.prototype.hasOwnProperty.call(quote,'order_conversion_version')&&<button className="btn-danger text-sm" disabled={dirty || copy.pending} onClick={() => setConfirmDelete(true)}>Delete</button>}
        </div>
        {copy.message && (
          <div role="alert" className="mt-3 text-sm text-brand-700 break-words">
            {copy.message}
            {copy.review && <button type="button" className="btn-secondary ml-2 text-xs" onClick={copy.dismiss}>Dismiss after review</button>}
          </div>
        )}
        {actionError&&<p role="alert" className="text-sm text-brand-700 mt-3">{actionError}</p>}
        {Object.prototype.hasOwnProperty.call(quote,'order_conversion_version')&&<p className="text-sm text-ink-60 mt-3">Saved conversion history is retained. This quote cannot be deleted.</p>}
        {exportIssue && <p role="status" className="mt-3 text-sm text-amber-800">
          {exportIssue} {dirty && 'You can save this draft. '}Complete the missing details before {piIssue ? 'exporting or converting to PI' : 'exporting'}.
        </p>}
        {pendingChoice && !exportIssue && <p className="mt-3 text-sm text-amber-800">{pendingChoice} The quotation can still be exported without a total.</p>}
        {incompleteRangeCount > 0 && <p className="text-xs text-amber-700 mt-2">{incompleteRangeCount} Crystocraft Range line{incompleteRangeCount === 1 ? '' : 's'} need a quantity and a positive price before export or conversion to PI.</p>}
        {can('shipping')&&can('quotes')&&<div className="mt-4"><QuoteOrderHistory key={editor.version} quoteId={id} disabled={incompleteRangeCount>0 || !!pendingChoice || !!piIssue} unsaved={dirty} /></div>}
      </div>

      {/* Items */}
      <div className="card p-3 sm:p-5 mb-4">
        <div className="flex flex-wrap gap-y-2 items-center justify-between mb-4">
          <h2 className="text-sm text-ink-80">Products ({items.length})</h2>
          <div className="flex items-center gap-2">
            <button className="btn-secondary text-xs py-1.5 px-3" onClick={() => {
              const line = { ...customQuoteLine(quote), id: crypto.randomUUID() }
              changeItems(rows => [...rows, line])
            }}>+ Custom Item</button>
            <button className="btn-primary text-xs py-1.5 px-3" onClick={() => setShowProductPicker(true)}>+ Add Products</button>
          </div>
        </div>

        {items.length === 0 ? (
          <p className="text-sm text-ink-60 text-center py-8">No products yet — click "Add Products" to select from your catalogue, or "Custom Item" for something that isn't in it.</p>
        ) : (
          <div className="space-y-3">
            <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
              <SortableContext items={items.map(i => i.id)} strategy={verticalListSortingStrategy}>
                {items.map(item => (
                  <QuoteItem
                    key={item.id}
                    item={{ ...item, _quoteId: id, custom_image: galleryReference(item.custom_image, import.meta.env?.VITE_FIREBASE_STORAGE_BUCKET) || item.custom_image }}
                    quoteCurrency={quoteCurrency}
                    customerId={quote.customer_id || null}
                    heroImage={item.product_collection === 'range_products' ? item.hero_image : liveImages[item.product_id] ?? item.hero_image}
                    rates={quoteRates}
                    onTiersChange={tiers => patchItem(item.id, { tiers: tiers })}
                    onUnitChange={unit => patchItem(item.id, { product_unit: unit })}
                    onImageChange={url => patchItem(item.id, { custom_image: url })}
                    onItemRemarksChange={r => patchItem(item.id, { item_remarks: r })}
                    onNameChange={name => patchItem(item.id, { product_name: name })}
                    onVariation={handleVariation}
                    onConfigure={config => {
                      const updated = configureGift(items, item, config)
                      changeItems(() => updated)
                    }}
                    onSelectOption={() => changeItems(rows => setGiftMode(rows, item, true, item.id))}
                    onRangeVariation={() => setShowProductPicker(item.product_id)}
                    onRemove={() => changeItems(rows => removeGiftLine(rows, item))}
                  />
                ))}
              </SortableContext>
            </DndContext>

          </div>
        )}

        {items.length > 0 && (
          <div className="mt-4 pt-3 border-t border-warm-grey">
            <label className="flex items-center gap-2 text-xs text-ink-70 cursor-pointer select-none mb-2">
              <input
                type="checkbox"
                disabled={!!pendingChoice} checked={!!quote.show_total && !pendingChoice}
                onChange={e => patchQuote({ show_total: e.target.checked })}
                className="rounded-none border-warm-grey"
              />
              <span>Show total <span className="text-ink-60">· {pendingChoice ? "Select one option per product first" : "First tier of included lines only"}</span></span>
            </label>
            {quote.show_total && tierTotals.length > 0 && (
              <div className="space-y-2 sm:space-y-1">
                {tierTotals.map((t, i) => (
                  <div key={i} className="grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-x-2 text-sm">
                    <span className="text-ink-60">{t.label}</span>
                    <span className="font-semibold tabular-nums text-ink">
                      {quoteCurrency} {t.total.toLocaleString('en-HK', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Payment details — picked from the bank accounts register, never typed.
          Defaults to the account matching this quote's currency. */}
      <BankDetailsPicker
        quote={quote}
        accounts={bankAccounts}
        currency={quoteCurrency}
        onChange={account => {
          // Snapshot the rendered block onto the quote: if the account is later
          // edited, an already-issued quote must still show what the customer
          // was actually given.
          const patch = {
            bank_account_id: account?.id ?? null,
            bank_snapshot: account ? formatBankDetails(account) : '',
          }
          patchQuote(patch)
        }}
      />

      {/* Quote-level remarks — payment terms, delivery, etc. Bank details are
          deliberately NOT hinted here any more; they come from the Payment
          Details block above rather than from anyone typing them.
          Renders below the table on the exported quotation. */}
      <div className="card p-4 mb-4">
        <h2 className="text-sm text-ink-80 mb-2">Remarks <span className="font-normal text-ink-60">(shown on the quotation)</span></h2>
        <textarea
          rows={4}
          placeholder={'Payment terms : 50% deposit, balance before shipment.\nDelivery : Hong Kong (one time shipment)'}
          value={quote.notes || ''}
          onChange={e => patchQuote({ notes: e.target.value })}
          className="w-full text-sm text-ink-80 placeholder-ink-60 border border-warm-grey rounded-none px-3 py-2 resize-y focus:outline-none focus:border-brand-300 focus:ring-1 focus:ring-brand-200 bg-ivory hover:bg-white transition-colors leading-relaxed"
        />
      </div>

      </fieldset>
      <QuoteSaveBar editor={editor} />
      {/* Product Picker Modal */}
      {showProductPicker && (
        <QuoteProductPicker
          key={id}
          catalogues={catalogues}
          rangeId={typeof showProductPicker === 'string' ? showProductPicker : null}
          existingKeys={items.map(quoteItemKey).filter(Boolean)}
          onAdd={handleAddProducts}
          onClose={() => setShowProductPicker(false)}
        />
      )}

      {showExport && (
        <QuoteExport
          quote={quote}
          items={items.map(i => ({ ...i, custom_image: galleryReference(i.custom_image, import.meta.env?.VITE_FIREBASE_STORAGE_BUCKET) || i.custom_image, hero_image: i.product_collection === 'range_products' ? i.hero_image : liveImages[i.product_id] ?? i.hero_image }))}
          onClose={() => setShowExport(false)}
          onQuoteChange={patch => { patchQuote(patch); setShowExport(false) }}
        />
      )}

      {confirmDelete && (
        <ConfirmDialog
          message={`Delete quote for "${quote.client_name}"? This cannot be undone.`}
          onConfirm={handleDelete}
          onCancel={() => setConfirmDelete(false)}
        />
      )}
    </div>
  )
}
