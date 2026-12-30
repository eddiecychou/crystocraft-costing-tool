import { useEffect, useRef, useState } from 'react'
import { linkedQuotePair } from '../quoteGiftPair.js'
import { Check, Package } from 'lucide-react'
import { sameQuoteChoice } from '../quotePickerCatalogues'
import { quotePickerRows } from '../quoteProductSearch'

export default function QuoteProductPicker({ catalogues, rangeId, existingKeys, onAdd, onClose }) {
  const [lists, setLists] = useState({})
  const [catalogue, setCatalogue] = useState(rangeId ? 'range_products' : 'products')
  const [selected, setSelected] = useState([])
  const [search, setSearch] = useState('')
  const [adding, setAdding] = useState(false)
  const [addError, setAddError] = useState('')
  const pendingAdd = useRef(false)

  const candidates = lists[catalogue]?.rows
  const loading = lists[catalogue] === undefined

  const requested = useRef(new Set())
  useEffect(() => {
    if (requested.current.has(catalogue)) return
    requested.current.add(catalogue)
    load(catalogue)
  }, [catalogue])

  async function load(key, refresh = false) {
    setAddError('')
    setLists(prev => ({ ...prev, [key]: undefined }))
    const result = await (rangeId ? catalogues.design(rangeId) : catalogues[key](refresh)).catch(() => null)
    if (refresh && result) {
      const byKey = new Map(result.rows.map(row => [row.key, row]))
      const changed = selected.filter(p => p.source === key && !sameQuoteChoice(p, byKey.get(p.key)))
      if (changed.length) {
        setSelected(prev => prev.filter(p => !changed.includes(p)))
        setAddError('Some selected products changed or were removed. Please review and reselect them.')
      }
    }
    setLists(prev => ({ ...prev, [key]: result }))
  }

  const checkingSelection = selected.some(p => !lists[p.source])
  const filtered = quotePickerRows(candidates || [], search, existingKeys)

  function toggle(p) {
    setAddError('')
    setSelected(s => s.some(x => x.key === p.key) ? s.filter(x => x.key !== p.key) : [...s, p])
  }

  function close() {
    if (!pendingAdd.current) onClose()
  }

  const pair = linkedQuotePair(selected)
  async function addSelection(compare = false, products = selected) {
    if (pendingAdd.current || checkingSelection || !products.length) return
    pendingAdd.current = true
    setAdding(true)
    setAddError('')
    try {
      await onAdd(products, compare ? products : products.filter(p => p.setKey || lists[p.source].reused), compare)
    } catch (error) {
      setAddError(error?.code || !error?.message
        ? 'Could not confirm the save. Retry to check which products were saved.'
        : error.message)
    } finally {
      pendingAdd.current = false
      setAdding(false)
    }
  }

  function productButton(p, label) {
    const isSelected = selected.some(x => x.key === p.key)
    const image = p.source === 'range_products' ? p.image : p.heroImage
    return (
      <button type="button" key={p.key} onClick={() => toggle(p)} disabled={adding} aria-pressed={isSelected}
        className={`flex items-center gap-3 p-3 w-full text-left rounded-none transition-colors focus-visible:ring-2 focus-visible:ring-brand-300 ${isSelected ? 'bg-brand-50 border border-brand-200' : 'hover:bg-ivory border border-transparent'}`}>
        <div className="w-12 h-12 rounded-none bg-ivory-dark shrink-0 overflow-hidden flex items-center justify-center">
          {image ? <img src={image} alt="" className="w-full h-full object-cover" />
            : <Package size={18} strokeWidth={1.5} className="text-platinum" />}
        </div>
        <div className="flex-1 min-w-0">
          {p.setKey && <p className="text-sm font-medium text-brand-700">{p.detail} · {p.referenceTiers[0].quantity.toLocaleString()} sets at HKD {p.referenceTiers[0].price_hkd}</p>}
          {label && <p className="text-sm font-medium text-brand-700 break-words">{label}</p>}
          <p className={label ? 'text-xs text-ink-70 break-words' : 'text-sm font-medium text-ink'}>{p.name}</p>
          {!label && <p className="text-xs text-ink-60 break-words">{p.source === 'range_products' ? [p.sku, p.detail, p.category].filter(Boolean).join(' · ') : p.category}</p>}
          {p.source === 'range_products' && <p className="text-xs text-ink-60">{Number(p.usdPrice) > 0 ? `Wholesale USD ${Number(p.usdPrice).toFixed(2)}` : 'No listed price — enter one in quote'}</p>}
        </div>
        {isSelected && <Check size={18} className="text-brand-600" />}
      </button>
    )
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={close}>
      <div className="absolute inset-0 bg-black/40" />
      <div className="relative bg-white rounded-none shadow-xl w-full max-w-lg flex flex-col max-h-[80vh]" onClick={e => e.stopPropagation()}>
        <div className="p-4 border-b border-warm-grey">
          <div className="flex items-center justify-between gap-2 mb-3">
            <h2 className="text-ink">{rangeId ? 'Add variation' : 'Add Products to Quote'}</h2>
            {!loading && <button type="button" className="text-xs text-brand-600 hover:underline"
              disabled={adding} onClick={() => load(catalogue, true)}>{candidates ? 'Refresh' : 'Retry'}</button>}
          </div>
          {!rangeId && <div className="grid grid-cols-2 gap-2 mb-3" role="tablist" aria-label="Product catalogue">
            {[["products", "Corporate Gifts"], ["range_products", "Crystocraft Range"]].map(([key, label]) => (
              <button key={key} type="button" role="tab" aria-selected={catalogue === key}
                onClick={() => { setCatalogue(key); setSearch('') }}
                className={`px-3 py-2 text-xs border rounded-none focus-visible:ring-2 focus-visible:ring-brand-300 ${catalogue === key ? 'border-brand-600 bg-brand-50 text-brand-700' : 'border-warm-grey text-ink-60 hover:bg-ivory'}`}>
                {label}
              </button>
            ))}
          </div>}
          <input type="text" placeholder={catalogue === 'range_products' ? 'Search designs or SKUs…' : 'Search products…'}
            className="input" value={search} onChange={e => setSearch(e.target.value)} autoFocus />
          {catalogue === 'products' && existingKeys.some(key => key.startsWith('products:')) && (
            <p className="text-xs text-ink-60 mt-2">For another colour of a product already on the quote, use <strong>+ Add variation</strong> on its line.</p>
          )}
          {catalogue === 'range_products' && <p className="text-xs text-ink-60 mt-2">Select one or more crystal colours under each plating. Listed wholesale USD prices are converted to this quote’s currency; review each price before export. Internal cost and margin are not auto-filled.</p>}
        </div>

        <div className="overflow-y-auto flex-1 p-2">
          {loading ? (
            <p className="text-sm text-ink-60 text-center py-8">Loading…</p>
          ) : lists[catalogue] === null ? (
            <p className="text-sm text-red-600 text-center py-8">{catalogue === 'products' ? 'Corporate gifts' : 'Crystocraft Range'} could not be loaded.</p>
          ) : filtered.length === 0 ? (
            <p className="text-sm text-ink-60 text-center py-8">{rangeId && !search ? 'No further variations available for this design.' : 'No products found.'}</p>
          ) : filtered.map(({ group, members: options }) => {
            const p = options[0]
            if (group) return (
              <section key={p.key} aria-label={group.title} className="border border-warm-grey mb-2 p-3">
                <h3 className="text-sm font-medium text-ink break-words">{group.title}</h3>
                {options.map((option, i) => productButton(option, group.labels[i]))}
                {selected.length < 2 && selected.every(row => options.some(option => option.key === row.key)) && <>
                  <button type="button" className="btn-secondary text-xs w-full min-h-11 mt-1"
                    disabled={adding || checkingSelection} onClick={() => addSelection(true, options)}>
                    Quote as alternatives
                  </button>
                  <p className="text-xs text-ink-60 mt-2">Compare both versions with their own costs. Choose one for the PI.</p>
                </>}
              </section>
            )
            if (p.group) return (
              <section key={p.group} className="p-3 border-b border-warm-grey">
                <div className="flex gap-3 items-center">
                  {p.image && <img loading="lazy" alt="" src={p.image} className="w-14 h-14 object-contain" />}
                  <div className="min-w-0 break-words">
                    <p className="text-sm font-medium">{p.name} · {p.plating}</p>
                    <p className="text-xs text-ink-60">{p.design_code} · {p.finishDetail} · {Number(p.usdPrice) > 0 ? `USD ${Number(p.usdPrice).toFixed(2)}` : 'Enter price on quote'}</p>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2 mt-3">
                  {options.map(option => {
                    const active = selected.some(row => row.key === option.key)
                    return <button key={option.key} type="button" disabled={adding} aria-pressed={active}
                      onClick={() => toggle(option)} className={`text-xs border px-2 py-1 min-h-11 break-all ${active ? 'border-brand-600 bg-brand-50 text-brand-700' : 'border-warm-grey hover:bg-ivory'}`}>
                      {active && '✓ '}{option.crystal}
                      <span className="block text-[11px] text-ink-60">{option.sku}</span>
                    </button>
                  })}
                </div>
              </section>
            )
            return productButton(p)
          })}
        </div>

        {addError && <p role="alert" className="px-4 py-2 text-sm text-red-700 break-words">{addError}</p>}
        {pair && <div className="border-t border-warm-grey bg-ivory p-3">
          <p className="text-sm text-ink">{pair.group.labels.join(' or ')}</p>
          <p className="text-xs text-ink-70 mt-1">Use each version’s own BOM and choose one for the PI. To order both, use Add 2 Products.</p>
          <button type="button" className="btn-primary text-xs mt-2 w-full" disabled={adding || checkingSelection}
            onClick={() => addSelection(true)}>Quote as alternatives</button>
        </div>}
        <div className="p-4 border-t border-warm-grey flex flex-wrap gap-3 justify-between items-center">
          <p className="text-sm text-ink-60">{selected.length} selected</p>
          <div className="flex gap-2">
            <button type="button" className="btn-secondary" disabled={adding} onClick={close}>Cancel</button>
            <button type="button" className="btn-primary" disabled={adding || checkingSelection || selected.length === 0} onClick={() => addSelection()}>
              {adding ? 'Adding…' : `Add ${selected.length || ''} Product${selected.length !== 1 ? 's' : ''}`}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
