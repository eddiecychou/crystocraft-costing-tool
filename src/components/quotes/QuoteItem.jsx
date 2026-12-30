import { giftTiers, giftTierIssue } from '../../quoteGiftPricing.js'
import { useState, Fragment } from 'react'
import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { Package, X } from 'lucide-react'
import { rangeQuoteSubtitle } from '../../rangeQuote'
import GiftVariation from '../GiftVariation'
import GiftConfiguration from './GiftConfiguration'
import { tierCost } from '../../quoteGiftPair.js'
import { isGiftItem, optionAdjustment } from '../../giftVariations.js'
import ProductImagePicker from './ProductImagePicker'

const UNIT_OPTIONS = ['pcs', 'set', 'pair', 'box', 'kg', 'g', 'm']

function marginColor(m) {
  if (m == null) return 'text-ink-60'
  if (m >= 40) return 'text-green-600'
  if (m >= 25) return 'text-yellow-600'
  return 'text-red-500'
}

export default function QuoteItem({ item, quoteCurrency, customerId, rates, heroImage, onTiersChange, onUnitChange, onImageChange, onItemRemarksChange, onNameChange, onVariation, onConfigure, onSelectOption, onRangeVariation, onRemove }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: item.id })
  const currency = quoteCurrency || 'HKD'
  const baseTiers = isGiftItem(item) ? giftTiers(item).map(t => ({ ...t, currency: t.currency || currency }))
    : (item.tiers || [{ quantity: item.quantity || 200, price: item.price_hkd || 0, currency }])
    .map(t => ({ ...t, price: t.price ?? t.price_hkd ?? 0, currency: t.currency || currency }))

  const [showImgPicker, setShowImgPicker] = useState(false)

  const tiers = baseTiers

  // Recurring unit cost in quote currency (excludes tooling)
  const rate = currency === 'HKD' ? 1 : rates[currency] || 1
  const costBreaks = item.quote_cost_breaks
  const firstCost = costBreaks?.steps.findLast(step => tiers[0]?.quantity >= step.min_qty)?.hkd ?? item.unit_cost_hkd
  const baseCost = firstCost ? firstCost / rate : null
  const minimumCost = costBreaks ? Math.min(...costBreaks.steps.map(step => step.hkd)) / rate : baseCost
  const recurringCost = baseCost == null ? null : baseCost + optionAdjustment(item.gift_options, 'cost')
  const hasTooling = item.tooling_cost_hkd > 0

  function updateTier(index, field, value, commit = false) {
    const parsed = field === 'remarks' || (value === '' && (!commit || isGiftItem(item))) ? value : Number(value)
    const updated = tiers.map((t, i) => i === index ? { ...t, [field]: parsed } : t)
    if (commit && field === 'quantity') updated.sort((a, b) => a.quantity - b.quantity)
    onTiersChange(updated)
  }

  function addTier() {
    onTiersChange([...tiers, isGiftItem(item) ? { quantity: '', price: '', currency } : { quantity: 0, price: 0, currency }])
  }

  function removeTier(index) {
    if (tiers.length === 1) return
    onTiersChange(tiers.filter((_, i) => i !== index))
  }

  const displayImage = item.custom_image || heroImage

  const style = { transform: CSS.Transform.toString(transform), transition }

  return (
    <div ref={setNodeRef} style={style} className={`grid grid-cols-[auto_auto_minmax(0,1fr)] gap-x-2 sm:flex sm:gap-3 p-3 rounded-none border transition-colors ${isDragging ? 'border-brand-300 bg-brand-50 shadow-lg opacity-80' : 'border-warm-grey hover:border-warm-grey'}`}>
      {/* Drag handle */}
      <div {...attributes} {...listeners} className="flex items-start pt-1 cursor-grab active:cursor-grabbing text-platinum hover:text-ink-60 shrink-0 touch-none">
        <svg width="12" height="20" viewBox="0 0 12 20" fill="currentColor">
          <circle cx="4" cy="4" r="1.5"/><circle cx="8" cy="4" r="1.5"/>
          <circle cx="4" cy="10" r="1.5"/><circle cx="8" cy="10" r="1.5"/>
          <circle cx="4" cy="16" r="1.5"/><circle cx="8" cy="16" r="1.5"/>
        </svg>
      </div>
      {/* Image — click to open product image picker */}
      <div className="group relative w-14 h-14 sm:w-20 sm:h-20 rounded-none bg-ivory-dark shrink-0 overflow-hidden flex items-center justify-center cursor-pointer"
           onClick={() => setShowImgPicker(true)}>
        {displayImage
          ? <img src={displayImage} alt={item.product_name} className="w-full h-full object-cover" />
          : <Package size={24} strokeWidth={1.5} className="text-platinum" />}
        <div className="absolute inset-0 rounded-none bg-black/0 group-hover:bg-black/40 transition-all flex items-center justify-center opacity-0 group-hover:opacity-100">
          <span className="bg-white/90 text-xs px-1.5 py-0.5 rounded-none text-ink-80">change</span>
        </div>
        {item.custom_image && (
          <div className="absolute bottom-1 left-1 bg-brand-600/80 text-white text-2xs px-1 rounded-none leading-tight pointer-events-none">custom</div>
        )}
      </div>

      {showImgPicker && (
        <ProductImagePicker
          key={customerId}
          productId={item.product_id}
          productCollection={item.product_collection || 'products'}
          itemId={item.id}
          customerId={customerId}
          selectedUrl={item.custom_image}
          onSelect={url => { onImageChange(url); setShowImgPicker(false) }}
          onClear={() => { onImageChange(null); setShowImgPicker(false) }}
          onClose={() => setShowImgPicker(false)}
        />
      )}

      {/* Info */}
      <div className="contents sm:block flex-1 min-w-0">
        <div className="min-w-0 flex items-start justify-between gap-2 mb-2">
          <div className="min-w-0 flex-1">
            {item.is_custom ? (
              <input
                value={item.product_name || ''}
                placeholder="Item name (not in the catalogue)"
                className="font-medium text-sm text-ink w-full border-b border-dashed border-warm-grey hover:border-brand-300 focus:border-brand-400 focus:outline-none bg-transparent"
                onChange={e => onNameChange(e.target.value)}
              />
            ) : (
              <p className="font-medium text-sm text-ink">{item.product_name}</p>
            )}
            <p className="text-xs text-ink-60">
              {item.is_custom ? <span className="text-amber-600">Custom item — not in catalogue</span> : item.product_collection === 'range_products' ? rangeQuoteSubtitle(item.product_category) : item.product_category}
              {costBreaks && <span className="block mt-1">
                BOM cost by quantity{hasTooling && ' · ' + currency + ' ' + (item.tooling_cost_hkd / rate).toFixed(2) + ' tooling / samples included'}
              </span>}
              {!costBreaks && recurringCost != null && (
                <span className="ml-2 text-ink-60">
                  · Cost: {currency} {recurringCost.toFixed(2)}
                  {hasTooling && <span className="text-amber-500"> +tooling</span>}
                </span>
              )}
            </p>
            {item.product_collection === 'range_products' && item.product_id && (
              <button type="button" className="text-xs min-h-11 sm:min-h-9 text-brand-600 hover:underline" onClick={onRangeVariation}>
                + Add plating / crystal variation
              </button>
            )}
            {isGiftItem(item) && <>
              {item.set_key && costBreaks?.steps.some(s=>s.estimated) && <p className="text-xs text-amber-800">Estimated cost at {costBreaks.steps.filter(s=>s.estimated).map(s=>s.min_qty.toLocaleString()).join(' / ')} sets</p>}
              {item.gift_pair || item.set_key ? <p className="mt-1 text-sm font-medium text-brand-700">{item.gift_variation}</p>
                : <GiftVariation item={item} onSave={onVariation} />}
              {item.set_key && tiers.length>1 && <label className="block text-xs my-2">First tier for totals and PI
                <select className="input ml-2 text-xs" value={0} onChange={e=>{
                  const first=Number(e.target.value)
                  onTiersChange([tiers[first],...tiers.filter((_,i)=>i!==first)])
                }}>{tiers.map((tier,i)=><option value={i} key={i}>{tier.quantity} sets · {currency} {tier.price}</option>)}</select>
              </label>}
              {item.quote_cost_incomplete && <p className="mt-1 text-xs text-amber-800">Margin unavailable. Check the components and preferred supplier quotes.</p>}
              {costBreaks?.minimum > 0 && tiers.some(t => t.quantity > 0 && t.quantity < costBreaks.minimum) &&
                <p className="mt-1 text-xs text-amber-800">Estimated below {costBreaks.minimum.toLocaleString()} {item.product_unit || 'pcs'}. Confirm the supplier minimum before quoting.</p>}
              {onConfigure && <GiftConfiguration {...{item, currency, baseCost, minimumCost, onConfigure, onSelectOption}} />}
            </>}
            {item.product_collection === 'range_products' && (!tiers[0]?.quantity || !tiers[0]?.price) && (
              <p className="text-xs text-amber-700 mt-1">Enter and review the quantity and price before export.</p>
            )}
          </div>
          <button type="button" onClick={onRemove} className="text-red-400 hover:text-red-600 shrink-0"><X size={14} /></button>
        </div>

        {/* Tier table */}
        <div className="quote-tiers col-span-full min-w-0">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-xs text-ink-60">
              <th className="text-left font-normal pb-1 w-36">Quantity</th>
              <th className="text-left font-normal pb-1 w-32">Unit Price ({currency})</th>
              {recurringCost != null && <th className="text-right font-normal pb-1 w-24">All-in cost</th>}
              {recurringCost != null && <th className="text-right font-normal pb-1 w-16">Margin</th>}
              <th className="text-right font-normal pb-1">Subtotal ({currency})</th>
              <th className="w-6"></th>
            </tr>
          </thead>
          <tbody>
            {tiers.map((tier, i) => {
              const issue = isGiftItem(item) && giftTierIssue(tier)
              const livePrice = tier.price
              const { cost: tierAllIn, margin, belowMinimum } = tierCost(item, tier.quantity, rate, livePrice)
              const colSpan = 2 + (recurringCost != null ? 2 : 0) + 2
              return (
              <Fragment key={i}>
                <tr className="group quote-tier">
                  <td data-label="Quantity" className="pr-2 pt-1.5 pb-0">
                    <div className="flex items-center gap-1">
                      <input
                        type="number" min="1" aria-label={`Quantity for tier ${i + 1}`}
                        className="input py-1 w-20 text-sm"
                        aria-invalid={issue === 'Quantity required'}
                        value={tier.quantity ?? ''}
                        onChange={e => updateTier(i, 'quantity', e.target.value)}
                        onBlur={e => {
                          if (e.target.value === '' || tiers.some((t, n) => n > 0 && Number(tiers[n - 1].quantity) > Number(t.quantity))) {
                            updateTier(i, 'quantity', e.target.value, true)
                          }
                        }}
                      />
                      {i === 0 ? (
                        <select
                          aria-label="Product unit" className="input py-1 text-xs w-16"
                          value={item.product_unit || 'pcs'}
                          onChange={e => onUnitChange(e.target.value)}
                        >
                          {UNIT_OPTIONS.map(u => <option key={u}>{u}</option>)}
                        </select>
                      ) : (
                        <span className="quote-unit text-xs text-ink-60 w-16">{item.product_unit || 'pcs'}</span>
                      )}
                    </div>
                    {issue === 'Quantity required' && <p className="mt-1 text-xs text-amber-800">{issue}</p>}
                  </td>
                  <td data-label={`Unit price (${currency})`} className="pr-2 pt-1.5 pb-0">
                    <input
                      type="number" step="0.01" min="0" aria-label={`Unit price (${currency}) for tier ${i + 1}`}
                      className="input py-1 w-20 sm:w-28 text-sm"
                      aria-invalid={issue === 'Price required'}
                      value={tier.price ?? ''}
                      onChange={e => updateTier(i, 'price', e.target.value)}
                      onBlur={e => { if (e.target.value === '') updateTier(i, 'price', e.target.value, true) }}
                    />
                    {issue === 'Price required' && <p className="mt-1 text-xs text-amber-800">{issue}</p>}
                  </td>
                  {recurringCost != null && (
                    <td data-label="All-in cost" className="quote-tier-cost text-right pt-1.5 pb-0 whitespace-nowrap text-xs text-ink-60">
                      {belowMinimum && '≈ '}{tierAllIn != null ? tierAllIn.toFixed(2) : '—'}
                    </td>
                  )}
                  {recurringCost != null && (
                    <td data-label="Margin" className="text-right pt-1.5 pb-0 whitespace-nowrap">
                      {!issue && margin != null ? (
                        <span className={`text-xs font-semibold ${marginColor(margin)}`}>{belowMinimum && '≈ '}{margin.toFixed(1)}%</span>
                      ) : <span className="text-xs text-platinum">—</span>}
                    </td>
                  )}
                  <td data-label={`Subtotal (${currency})`} className="text-right pt-1.5 pb-0 font-semibold text-ink whitespace-nowrap">
                    {issue ? '—' : ((livePrice || 0) * (tier.quantity || 0)).toLocaleString('en-HK', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </td>
                  <td className="quote-tier-actions pl-2 pt-1.5 pb-0 text-center">
                    {tiers.length > 1 && (
                      <>
                        <span className="hidden text-xs text-ink-60">Tier {i + 1}</span>
                        <button type="button" aria-label={`Remove tier ${i + 1}`} onClick={() => removeTier(i)} className="text-ink-60 hover:text-red-600 opacity-0 group-hover:opacity-100 focus:opacity-100 transition-opacity"><X size={14} /></button>
                      </>
                    )}
                  </td>
                </tr>
                <tr>
                  <td colSpan={colSpan} className="pb-1.5 pt-0.5">
                    <input
                      type="text"
                      aria-label={`Remark for tier ${i + 1}`} placeholder="Add remark…"
                      value={tier.remarks ?? ''}
                      onChange={e => updateTier(i, 'remarks', e.target.value)}
                      className="w-full text-xs text-ink-60 placeholder-ink-60 bg-transparent border-b border-transparent hover:border-warm-grey focus:border-brand-300 focus:outline-none py-0.5 transition-colors"
                    />
                  </td>
                </tr>
              </Fragment>
            )})}
          </tbody>
        </table>
        </div>
        <button type="button" onClick={addTier} className="col-span-full justify-self-start min-h-10 sm:min-h-0 mt-1 text-xs text-brand-500 hover:text-brand-700">+ Add tier</button>

        {/* Product-level remarks */}
        <div className="col-span-full mt-3 pt-2 border-t border-warm-grey">
          <textarea
            rows={1}
            placeholder="Product remarks (e.g. customisation details, special requirements…)"
            value={item.item_remarks || ''}
            onChange={e => {
              onItemRemarksChange(e.target.value)
              e.target.style.height = 'auto'
              e.target.style.height = e.target.scrollHeight + 'px'
            }}
            className="w-full text-xs text-ink-70 placeholder-ink-60 border border-warm-grey rounded-none px-2.5 py-1.5 resize-none focus:outline-none focus:border-brand-300 focus:ring-1 focus:ring-brand-200 bg-ivory hover:bg-white transition-colors"
          />
        </div>
      </div>
    </div>
  )
}
