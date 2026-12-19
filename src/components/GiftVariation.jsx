import { useEffect, useRef, useState } from 'react'
import { variationKey } from '../giftVariations.js'

// Quote labels are separate from the catalogue name. A PI already has an
// editable customer-facing description, so never try to parse a colour out of it.
export default function GiftVariation({ item, invoice = false, onSave }) {
  const [editor, setEditor] = useState(null)
  function open(adding) {
    setEditor({ source: item, adding, requestId: crypto.randomUUID() })
  }
  return (
    <div className="flex flex-wrap items-center gap-x-3 text-xs">
      {!invoice && item.gift_variation && (
        <button type="button" className="min-h-11 sm:min-h-9 min-w-0 text-left text-brand-700 hover:underline break-words"
          onClick={() => open(false)}>{item.gift_variation} · Edit</button>
      )}
      <button type="button" className="min-h-11 sm:min-h-9 text-brand-600 hover:underline" onClick={() => open(true)}>+ Add variation</button>
      {editor && <VariationDialog {...editor} invoice={invoice} onSave={onSave} onClose={() => setEditor(null)} />}
    </div>
  )
}

function VariationDialog({ source, invoice, adding, requestId, onSave, onClose }) {
  const ref = useRef(null)
  const [current, setCurrent] = useState((invoice ? source.description : source.gift_variation) || '')
  const [next, setNext] = useState(invoice ? current : '')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const title = adding ? 'Add variation' : 'Edit variation'
  const Field = invoice ? 'textarea' : 'input'
  useEffect(() => {
    const dialog = ref.current
    dialog.showModal()
    return () => dialog.close()
  }, [])
  async function save(event) {
    event.preventDefault()
    event.stopPropagation() // Never submit the parent PI form.
    if (busy) return
    if (adding && variationKey(current) === variationKey(next)) {
      setError('Enter two different variations.')
      return
    }
    setBusy(true)
    try {
      await onSave(source, { current, next: adding ? next : null, requestId })
      onClose()
    } catch (err) {
      setError(err.code ? 'Could not confirm the save. Retry to check the saved lines.' : err.message)
      setBusy(false)
    }
  }
  return (
    <dialog ref={ref} aria-label={title} onCancel={e => { e.preventDefault(); if (!busy) onClose() }}
      className="m-auto w-[calc(100%-2rem)] max-w-md max-h-[90dvh] overflow-auto bg-white text-ink p-5 backdrop:bg-ink/50">
      <div className="space-y-4" onKeyDown={event => {
        if (event.key !== 'Enter' || event.target.tagName !== 'INPUT' || event.nativeEvent.isComposing) return
        event.preventDefault()
        if (current.trim() && (!adding || next.trim())) save(event)
      }}>
        <div>
          <h2 className="text-base">{title}</h2>
          {!invoice && <p className="text-sm mt-1 break-words">{source.product_name}</p>}
        </div>
        <label className="block text-sm">
          {invoice ? 'Current description' : 'Current colour or variation'}
          <Field required className="input mt-1" maxLength={invoice ? undefined : 80} disabled={busy}
            placeholder={invoice ? 'Bottle — Navy' : 'e.g. Navy'} value={current}
            onChange={e => { setCurrent(e.target.value); setError('') }} />
        </label>
        {adding && <>
          <label className="block text-sm">
            {invoice ? 'New description' : 'New colour or variation'}
            <Field required className="input mt-1" maxLength={invoice ? undefined : 80} disabled={busy}
              placeholder={invoice ? 'Bottle — White' : 'e.g. White'} value={next}
              onChange={e => { setNext(e.target.value); setError('') }} />
          </label>
          <p className="text-xs text-ink-70">Both lines will appear on the {invoice ? 'PI' : source.gift_choice ? 'quotation. Only the selected option goes to the PI' : 'quotation and PI'}. The new line copies the original details. Check its quantity, price, photo and remarks.</p>
        </>}
        {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
        <div className="flex justify-end flex-wrap gap-2">
          <button type="button" className="btn-secondary text-xs min-h-11" disabled={busy} onClick={onClose}>Cancel</button>
          <button type="button" onClick={save} className="btn-primary text-xs min-h-11" disabled={busy || !current.trim() || (adding && !next.trim())}>
            {busy ? 'Saving…' : adding ? 'Add line' : 'Save variation'}
          </button>
        </div>
      </div>
    </dialog>
  )
}
