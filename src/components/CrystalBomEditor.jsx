import { useMemo, useState } from 'react'
import { Gem, Pencil, Plus, X, AlertTriangle, Sparkles } from 'lucide-react'
import { SHAPES, totalStones, isMixCode } from '../crystalBom'
import CrystalRecipePicker, { describeRecipeCrystal } from './CrystalRecipePicker'

// Editor for a product's crystal BOM.
//
// Two halves, because crystals work in two layers:
//
//   Positions  how many stones of each shape and size the model takes, whatever
//              colour it is made in. A Fan-Out Peacock is always 13 octagon/14
//              and 9 chaton/18 — the ERP agreed across 185 job orders spanning
//              twenty years.
//   Mixes      how those stones split across colours for a mix code. Only mixes
//              need this: a mono colourway is every position in one colour,
//              which is a rule rather than data.
//
// Most of this was derived from the ERP, so the job here is correcting the
// handful that are wrong and filling the ones nobody ever ordered — not typing
// it all in.

// Shapes are free text, not an enum. The ERP carries stones nobody has
// classified — almond, cashew, snowflake, leaf, star fish — and patterns whose
// shape is unknown are labelled by pattern number ('#8015 1h'). A fixed
// dropdown would silently rewrite those to whatever happened to be first.
const SHAPE_HINT = 'octagon 2h · octagon 1h · chaton · oval 2h · heart'

export default function CrystalBomEditor({ bom, onChange, crystals = [], crystalsLoading, crystalsUnavailable, onOpenPicker, coloursByCode = {}, mixCodes = [] }) {
  const [picker, setPicker] = useState(null)
  function openPicker(target) {
    onOpenPicker?.()
    setPicker(target)
  }
  const positions = bom?.positions || []
  const mixes = bom?.mixes || {}
  const byCode = useMemo(() => {
    const lookup = new Map()
    for (const crystal of crystals) {
      const item = describeRecipeCrystal(crystal, coloursByCode)
      if (item.code) lookup.set(item.code, item)
    }
    return lookup
  }, [crystals, coloursByCode])

  const set = patch => onChange({ ...bom, ...patch, source: 'manual' })

  const setPosition = (i, key, value) =>
    set({ positions: positions.map((p, j) => (j === i ? { ...p, [key]: value } : p)) })
  const addPosition = () => set({ positions: [...positions, { shape: 'octagon', size: '', qty: 1 }] })
  const removePosition = i => set({ positions: positions.filter((_, j) => j !== i) })

  const setMixLine = (code, i, key, value) =>
    set({ mixes: { ...mixes, [code]: mixes[code].map((l, j) => (j === i ? { ...l, [key]: value } : l)) } })
  const addMixLine = (mixCode, code) => set({ mixes: { ...mixes, [mixCode]: [...mixes[mixCode], { code, qty: 1 }] } })
  const removeMixLine = (code, i) =>
    set({ mixes: { ...mixes, [code]: mixes[code].filter((_, j) => j !== i) } })
  const addMix = code => set({ mixes: { ...mixes, [code]: [] } })
  const removeMix = code => {
    const next = { ...mixes }; delete next[code]; set({ mixes: next })
  }

  const selectedCode = picker && mixes[picker.mixCode]?.[picker.index]?.code?.toUpperCase()
  const pickCrystal = code => {
    if (picker.index === undefined) addMixLine(picker.mixCode, code)
    else if (code !== selectedCode) setMixLine(picker.mixCode, picker.index, 'code', code)
    setPicker(null)
  }

  const total = totalStones(bom)
  const addable = mixCodes.filter(c => !(c in mixes))

  // A mix should account for exactly as many stones as the model has positions.
  // Anything else is a recipe that will over- or under-order.
  const mixTotal = code => (mixes[code] || []).reduce((n, l) => n + (Number(l.qty) || 0), 0)

  return (
    <div className="card p-5">
      <div className="flex items-center justify-between mb-1">
        <h2 className="text-base flex items-center gap-2">
          <Gem size={18} className="text-brand-500" />Crystal BOM
        </h2>
        {bom?.source === 'erp' && (
          <span className="text-2xs px-2 py-0.5 rounded-full bg-ivory text-ink-60 inline-flex items-center gap-1">
            <Sparkles size={11} />derived from ERP
          </span>
        )}
        {/* A rescue is inferred from a predecessor route or a sibling format,
            not from this product's own BOM. Worth saying so — the stone counts
            are trustworthy, the supplier of each stone may not be. */}
        {bom?.source === 'erp-rescue' && (
          <span className="text-2xs px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 inline-flex items-center gap-1"
                title={bom.rescued_from?.length ? `Copied from ${bom.rescued_from.join(', ')}` : ''}>
            <AlertTriangle size={11} />inferred — please check
          </span>
        )}
      </div>
      <p className="text-xs text-ink-60 mb-4">
        How many stones this model takes, and how a mix splits them across colours.
        A plain colour needs no recipe — every position is that colour. Plating does
        not affect crystals, so this is shared across all variations.
      </p>

      {/* ---- positions ---- */}
      <div className="flex items-baseline justify-between">
        <label className="text-2xs uppercase tracking-wide text-ink-60">Stones per unit</label>
        <span className="text-2xs text-ink-60 tabular-nums">{total} total</span>
      </div>

      <datalist id="crystal-shapes">
        {SHAPES.map(s => <option key={s} value={s} />)}
      </datalist>

      <div className="mt-2 space-y-2">
        {positions.length === 0 && (
          <p className="text-xs text-ink-60">No positions yet — add one below.</p>
        )}
        {positions.map((p, i) => (
          <div key={i} className="grid grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)_minmax(0,.9fr)_auto] items-center gap-2 text-xs sm:grid-cols-[9rem_6rem_5rem_minmax(0,1fr)_auto]">
            <input className="input min-w-0 px-2 py-1 text-base md:text-xs" value={p.shape} list="crystal-shapes"
                   onChange={e => setPosition(i, 'shape', e.target.value)}
                   placeholder="shape" aria-label={`Position ${i + 1} shape`} title={`Stone shape and hole count — ${SHAPE_HINT}`} />
            <input className="input min-w-0 px-2 py-1 text-base md:text-xs" placeholder="size" value={p.size}
                   onChange={e => setPosition(i, 'size', e.target.value)}
                   aria-label={`Position ${i + 1} size`} title="Stone size as the ERP writes it — 14, 18, 26, SS29" />
            <input type="number" min="0" step="1" aria-label={`Position ${i + 1} quantity per unit`}
                   className="input min-w-0 px-2 py-1 text-base md:text-xs tabular-nums"
                   value={p.qty} onChange={e => setPosition(i, 'qty', Number(e.target.value) || 0)} />
            <span className="hidden text-ink-60 sm:inline">per unit</span>
            <button type="button" onClick={() => removePosition(i)}
                    className="inline-grid min-h-10 min-w-10 place-items-center text-red-500 hover:text-red-700"
                    aria-label={`Remove position ${i + 1}`}>
              <X size={14} />
            </button>
          </div>
        ))}
      </div>
      <button type="button" onClick={addPosition}
              className="mt-2 inline-flex items-center gap-1 text-2xs text-ink-60 hover:text-brand-600">
        <Plus size={12} />Add position
      </button>

      {/* ---- mixes ---- */}
      <div className="mt-5 pt-4 border-t border-ivory-dark">
        <label className="text-2xs uppercase tracking-wide text-ink-60">Mix recipes</label>
        <p className="text-2xs text-ink-60 mt-0.5 mb-2">
          For mixes such as MX, M1, AX and GX. Choose each crystal from Crystal Stock and enter its quantity per unit.
        </p>

        <div className="space-y-3">
          {Object.keys(mixes).length === 0 && (
            <p className="text-xs text-ink-60">No mix recipes. Add one below if this model is sold in a mix.</p>
          )}
          {Object.entries(mixes).map(([code, lines]) => {
            const sum = mixTotal(code)
            const mismatch = total > 0 && sum !== total
            return (
              <div key={code} role="group" aria-label={`${code} recipe`} className="border border-warm-grey rounded-none p-3">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    <span className="font-mono text-sm font-semibold text-ink-80">{code}</span>
                    <span className={`text-2xs tabular-nums ${mismatch ? 'text-amber-600' : 'text-ink-60'}`}>
                      {sum} of {total} stones
                    </span>
                    {mismatch && (
                      <span className="inline-flex items-center gap-1 text-2xs text-amber-600" title="This recipe does not add up to the model's stone count">
                        <AlertTriangle size={12} />doesn't add up
                      </span>
                    )}
                  </div>
                  <button type="button" onClick={() => removeMix(code)}
                          className="text-red-400 hover:text-red-600" title="Remove this recipe"><X size={15} /></button>
                </div>

                <div className="space-y-1.5">
                  {lines.length === 0 && (
                    <p className="text-2xs text-ink-60">Empty — nobody has ordered this mix yet. Add the crystals it uses.</p>
                  )}
                  {lines.map((l, i) => {
                    const known = byCode.get(String(l.code || '').toUpperCase())
                    return (
                      <div key={i} className="grid grid-cols-[minmax(0,1fr)_4rem_auto] items-center gap-2">
                        <button type="button" onClick={() => openPicker({ mixCode: code, index: i })} aria-haspopup="dialog"
                                className="input min-h-11 flex items-center gap-2 text-left hover:bg-ivory">
                          <span className="min-w-0 flex-1 break-words">
                            <span className="block text-sm">{known?.name || l.code || 'Choose crystal'}</span>
                            {known?.details && <span className="block text-xs text-ink-60">{known.details}</span>}
                            {known && <span className="block font-mono text-xs text-ink-60">{known.code}</span>}
                            {!known && l.code && (
                              <span className={`block text-xs ${crystalsLoading ? 'text-ink-60' : 'text-amber-700'}`}>
                                {crystalsLoading ? 'Checking Crystal Stock…' : crystalsUnavailable ? 'Crystal Stock unavailable' : 'Not found in Crystal Stock'}
                              </span>
                            )}
                          </span>
                          <Pencil size={14} className="shrink-0 text-ink-60" aria-hidden="true" />
                        </button>
                        <label className="text-xs text-ink-60">
                          Qty
                          <input type="number" min="0" step="1" aria-label={`${code} crystal ${i + 1} quantity per unit`}
                                 className="input min-h-10 px-2 text-base md:text-sm tabular-nums"
                                 value={l.qty} onChange={e => setMixLine(code, i, 'qty', Number(e.target.value) || 0)} />
                        </label>
                        <button type="button" onClick={() => removeMixLine(code, i)}
                                className="inline-grid min-h-10 min-w-10 place-items-center text-red-500 hover:text-red-700"
                                aria-label={`Remove ${code} crystal ${i + 1}`}><X size={15} aria-hidden="true" /></button>
                      </div>
                    )
                  })}
                </div>
                <button type="button" onClick={() => openPicker({ mixCode: code })} aria-haspopup="dialog"
                        className="btn-secondary mt-2 min-h-11 gap-1.5 px-3 text-xs">
                  <Plus size={14} aria-hidden="true" />Add crystal
                </button>
              </div>
            )
          })}
        </div>

        {addable.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1.5 items-center">
            <span className="text-2xs uppercase tracking-wide text-ink-60 mr-1">Add recipe:</span>
            {addable.map(mc => (
              <button type="button" key={mc} onClick={() => addMix(mc)}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded-none text-2xs border border-warm-grey text-ink-60 hover:border-brand-300 hover:text-brand-600">
                <Plus size={11} /><span className="font-mono">{mc}</span>
              </button>
            ))}
          </div>
        )}
      </div>
      {picker && <CrystalRecipePicker crystals={[...byCode.values()]} loading={crystalsLoading}
                                      selectedCode={selectedCode} onPick={pickCrystal} onClose={() => setPicker(null)} />}
    </div>
  )
}

export { isMixCode }
