import { useEffect, useId, useRef, useState } from 'react'
import { Search, X } from 'lucide-react'
import { shapeLabelFor, sizeFor } from '../crystalBom'

const RESULT_LIMIT = 80
const searchText = value => value.toLowerCase().trim().replace(/(\d)\s+mm\b/g, '$1mm')

export function describeRecipeCrystal(crystal, coloursByCode) {
  const code = (crystal.code || '').trim().toUpperCase()
  const name = crystal.name || code
  const shape = shapeLabelFor(code, name)
  const inferredSize = sizeFor(code, name)
  // Inventory's explicit size wins. Only shapes with known metric dimensions
  // get a mm suffix for inferred sizes (chaton codes can carry PP or SS sizes).
  const size = crystal.size || (/^(octagon|oval|heart)\b/.test(shape) && /^\d+$/.test(inferredSize)
    ? `${inferredSize} mm` : inferredSize)
  const colourCode = (crystal.colour || '').trim().toUpperCase()
  const colourName = coloursByCode[colourCode]?.name
  const colour = colourName && colourName.toUpperCase() !== colourCode ? `${colourName} (${colourCode})` : colourCode
  const details = [shape, size, colour].filter(Boolean).join(' · ')
  const ppSize = shape === 'chaton' && /^\d+$/.test(inferredSize) ? `PP${inferredSize}` : ''

  return { code, name, details, search: searchText([name, code, details, ppSize].join(' ')) }
}

export default function CrystalRecipePicker({ crystals, loading, selectedCode, onPick, onClose }) {
  const id = useId()
  const dialogRef = useRef(null)
  const searchRef = useRef(null)
  const resultsRef = useRef(null)
  const [query, setQuery] = useState('')
  const [manualCode, setManualCode] = useState('')
  const terms = searchText(query).split(/\s+/).filter(Boolean)
  const matches = crystals.filter(crystal => terms.every(term => crystal.search.includes(term)))

  useEffect(() => {
    const dialog = dialogRef.current
    dialog.showModal()
    searchRef.current.focus()
    return () => dialog.close()
  }, [])

  function closePicker() {
    dialogRef.current.close()
    onClose()
  }

  function chooseCrystal(code) {
    dialogRef.current.close()
    onPick(code)
  }

  function useManualCode() {
    if (manualCode.trim()) chooseCrystal(manualCode.trim().toUpperCase())
  }

  return (
    <dialog ref={dialogRef} aria-labelledby={`${id}-title`}
            onCancel={e => { e.preventDefault(); closePicker() }}
            className="card p-0 w-11/12 max-w-xl text-ink backdrop:bg-black/50">
      <div className="flex max-h-[85dvh] flex-col">
        <div className="px-4 py-3 flex items-center justify-between gap-3 border-b border-warm-grey">
          <h3 id={`${id}-title`} className="text-base">{selectedCode ? 'Change crystal' : 'Choose a crystal'}</h3>
          <button type="button" onClick={closePicker} aria-label="Close crystal picker" className="btn-ghost min-h-11 min-w-11 p-2">
            <X size={18} aria-hidden="true" />
          </button>
        </div>
        <div className="px-4 py-3">
          <label htmlFor={`${id}-search`} className="label">Search Crystal Stock</label>
          <div className="relative">
            <Search size={17} aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-60" />
            <input id={`${id}-search`} ref={searchRef} type="search" value={query}
                   className="input min-h-11 pl-9 text-base md:text-sm"
                   placeholder="e.g. Rosaline octagon 14 mm"
                   onChange={e => { setQuery(e.target.value); resultsRef.current.scrollTop = 0 }}
                   onKeyDown={e => {
                     if (e.key !== 'Enter' || e.nativeEvent.isComposing) return
                     e.preventDefault()
                     if (terms.length && matches.length === 1) chooseCrystal(matches[0].code)
                   }} />
          </div>
        </div>
        <p role="status" className="px-4 pb-2 text-xs text-ink-60">
          {loading ? 'Loading Crystal Stock…' : crystals.length === 0 ? 'Crystal Stock is unavailable or empty.'
            : matches.length === 0 ? 'No crystals match. Try a colour, shape, size or item code.'
              : matches.length > RESULT_LIMIT ? `Showing ${RESULT_LIMIT} of ${matches.length}. Refine your search to see more specific matches.`
                : `${matches.length} ${matches.length === 1 ? 'crystal' : 'crystals'}`}
        </p>
        <ul ref={resultsRef} className="min-h-0 overflow-y-auto overscroll-contain">
          {matches.slice(0, RESULT_LIMIT).map(crystal => {
            const current = crystal.code === selectedCode
            return (
              <li key={crystal.code} className="border-t border-warm-grey">
                <button type="button" onClick={() => chooseCrystal(crystal.code)} aria-current={current || undefined}
                        className={`w-full px-4 py-2.5 text-left hover:bg-ivory focus-visible:bg-ivory ${current ? 'bg-brand-50' : ''}`}>
                  <span className="block break-words text-sm font-medium">{crystal.name}</span>
                  {crystal.details && <span className="block break-words text-xs text-ink-60">{crystal.details}</span>}
                  <span className="block break-words font-mono text-xs text-ink-60">{crystal.code}{current && ' · Current'}</span>
                </button>
              </li>
            )
          })}
        </ul>
        <details className="border-t border-warm-grey px-4">
          <summary className="min-h-11 cursor-pointer py-3 text-sm text-ink-60">Enter item code manually</summary>
          <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-2 pb-3">
            <input aria-label="Crystal item code" value={manualCode} onChange={e => setManualCode(e.target.value)}
                   className="input min-h-11 font-mono text-base md:text-sm"
                   onKeyDown={e => {
                     if (e.key !== 'Enter' || e.nativeEvent.isComposing) return
                     e.preventDefault()
                     useManualCode()
                   }} />
            <button type="button" disabled={!manualCode.trim()} onClick={useManualCode} className="btn-secondary">Use code</button>
          </div>
        </details>
      </div>
    </dialog>
  )
}
