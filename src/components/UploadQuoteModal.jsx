import { ocDateOnly } from '../ocTime.js'
import { useState, useEffect, useRef } from 'react'
import { collection, doc } from 'firebase/firestore'
import { db } from '../firebase'
import { stageFile } from '../quoteAttachment'
import { createUploadedQuote } from '../quoteDocument'
import { QUOTE_STATUS_OPTIONS } from '../quotes'
import useLeaveWarning from '../hooks/useLeaveWarning'
import { CURRENCIES } from '../constants'
import { loadCustomers } from '../domain/customer'
import { Image as ImageIcon, FileText, X, Paperclip } from 'lucide-react'

const todayISO = () => ocDateOnly(new Date())

export default function UploadQuoteModal({ onClose, onCreated }) {
  const [customers, setCustomers]         = useState([])
  const [selectedCustomerId, setSelectedCustomerId] = useState('')
  const [form, setForm] = useState({
    client_name: '', quote_date: todayISO(), quote_currency: 'HKD',
    amount: '', status: 'sent', notes: '',
  })
  const [pendingFiles, setPendingFiles]   = useState([])
  const [uploadProgress, setUploadProgress] = useState({})
  const [loading, setLoading]             = useState(false)
  const [error, setError]                 = useState('')
  const fileInputRef = useRef(null)
  const [quoteId] = useState(() => doc(collection(db, 'client_quotes')).id)
  const submitting = useRef(false)
  const [conflict, setConflict] = useState(false)
  const [edited, setEdited] = useState(false)
  const dirty = edited || pendingFiles.length > 0 || !!error
  useLeaveWarning(loading || dirty)

  function close() {
    if (submitting.current) return
    if (!dirty || window.confirm('Close this upload and discard your unsaved changes?')) onClose()
  }

  useEffect(() => {
    loadCustomers().then(setCustomers)
  }, [])

  function set(field) { return e => setForm(f => ({ ...f, [field]: e.target.value })) }

  function handleCustomerSelect(e) {
    const cid = e.target.value
    setSelectedCustomerId(cid)
    if (!cid) return
    const c = customers.find(c => c.id === cid)
    if (c) setForm(f => ({ ...f, client_name: c.company_name || f.client_name }))
  }

  async function handleSubmit(e) {
    e.preventDefault()
    if (submitting.current || conflict) return
    if (!form.client_name.trim()) { setError('Client name is required.'); return }
    submitting.current = true
    setLoading(true)
    setError('')
    let current
    try {
      // Finish each file before starting the next so a retry cannot overlap
      // with transfers left running by a failed batch.
      const attachments = []
      for (const file of pendingFiles) {
        current = file
        const progress = label => setUploadProgress(prev => ({ ...prev, [file.path]: label }))
        progress('Preparing…')
        attachments.push(await file.upload(percent => progress(percent + '%')))
        progress('Ready')
      }
      current = null
      await createUploadedQuote(quoteId, form, selectedCustomerId, attachments)
    } catch (err) {
      if (current) {
        const path = current.path
        setUploadProgress(prev => ({ ...prev, [path]: 'Failed' }))
        setError(`Could not upload ${current.name}. Retry to continue from this file.`)
      } else if (err.code === 'quote-conflict') {
        setConflict(true)
        setError('A different version of this quotation is already saved. Review it before starting another upload.')
      } else {
        setError('Could not confirm the save. Retry here to check and save the same quotation.')
      }
      submitting.current = false
      setLoading(false)
      return
    }
    onCreated?.(quoteId)
    onClose()
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center">
      <div className="absolute inset-0 bg-black/40" onClick={close} />
      <div className="relative w-full sm:max-w-lg bg-white rounded-t-2xl sm:rounded-none shadow-xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between px-5 py-4 border-b border-warm-grey sticky top-0 bg-white z-10">
          <h2 className="text-base text-ink">Upload Quote</h2>
          <button aria-label="Close upload" disabled={loading} onClick={close} className="text-ink-60 hover:text-ink-70 text-xl leading-none">×</button>
        </div>

        <form onSubmit={handleSubmit} onChange={() => setEdited(true)} className="p-5 space-y-4" aria-busy={loading}>
          <fieldset disabled={loading || conflict} className="min-w-0 space-y-4">

            {/* Customer */}
            <div>
              <label className="label">Customer</label>
              <select className="input" value={selectedCustomerId} onChange={handleCustomerSelect}>
                <option value="">— Select customer —</option>
                {customers.map(c => (
                  <option key={c.id} value={c.id}>{c.company_name}{c.contact_name ? ` · ${c.contact_name}` : ''}</option>
                ))}
              </select>
            </div>

            {/* Client name */}
            <div>
              <label className="label">Client Name *</label>
              <input className="input" value={form.client_name} onChange={set('client_name')} placeholder="e.g. Manulife HK" required />
            </div>

            {/* Date + Currency */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="label">Quote Date</label>
                <input className="input" type="date" value={form.quote_date} onChange={set('quote_date')} />
              </div>
              <div>
                <label className="label">Currency</label>
                <select className="input" value={form.quote_currency} onChange={set('quote_currency')}>
                  {CURRENCIES.map(c => <option key={c}>{c}</option>)}
                </select>
              </div>
            </div>

            {/* Amount + Status */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="label">Amount <span className="text-ink-60 font-normal">(optional)</span></label>
                <input className="input" type="number" min="0" step="0.01" value={form.amount} onChange={set('amount')} placeholder="e.g. 12000" />
              </div>
              <div>
                <label className="label">Status</label>
                <select className="input" value={form.status} onChange={set('status')}>
                  {QUOTE_STATUS_OPTIONS.map(status => (
                    <option key={status} value={status}>{status[0].toUpperCase() + status.slice(1)}</option>
                  ))}
                </select>
              </div>
            </div>

            {/* Notes */}
            <div>
              <label className="label">Notes <span className="text-ink-60 font-normal">(optional)</span></label>
              <textarea className="input" rows={2} value={form.notes} onChange={set('notes')} placeholder="Brief description of what was quoted…" />
            </div>

            {/* File attachments */}
            <div>
              <label className="label">Quote Files <span className="text-ink-60 font-normal">(PDF or images)</span></label>
              <div className="space-y-2">
                {pendingFiles.map((file, idx) => (
                  <div key={file.path} className="flex items-center gap-3 p-2.5 rounded-none border border-brand-200 bg-brand-50">
                    <span className="text-ink-60 shrink-0">{file.type.startsWith('image/') ? <ImageIcon size={18} /> : <FileText size={18} />}</span>
                    <span className="flex-1 text-sm text-brand-700 truncate min-w-0">{file.name}</span>
                    {uploadProgress[file.path] != null && (
                      <span className="text-xs text-brand-500 shrink-0">{uploadProgress[file.path]}</span>
                    )}
                    <button type="button" aria-label={`Remove ${file.name}`} onClick={() => setPendingFiles(f => f.filter((_, i) => i !== idx))}
                      className="text-red-400 hover:text-red-600 shrink-0"><X size={14} /></button>
                  </div>
                ))}
              </div>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="mt-2 w-full border-2 border-dashed border-warm-grey rounded-none py-3 text-sm text-ink-60 hover:border-brand-300 hover:text-brand-500 transition-colors"
              >
                <span className="inline-flex items-center gap-1.5"><Paperclip size={15} />Add PDF or image</span>
              </button>
              <input ref={fileInputRef} type="file" accept="image/*,application/pdf" multiple className="hidden"
                onChange={e => { const files = Array.from(e.target.files, file => stageFile(quoteId, file)); if (files.length) setPendingFiles(p => [...p, ...files]); e.target.value = '' }} />
            </div>
          </fieldset>
          {conflict && <a href={`/quotes/${quoteId}`} target="_blank" rel="noreferrer" className="text-brand-600 underline">Open saved quotation</a>}
          {error && <p role="alert" className="text-sm text-red-600 break-words">{error}</p>}

          <div className="flex gap-3 pt-1">
            <button type="submit" className="btn-primary flex-1" disabled={loading || conflict}>
              {loading ? 'Saving…' : error && !conflict ? 'Retry' : 'Save Quote'}
            </button>
            <button type="button" className="btn-secondary" disabled={loading} onClick={close}>Cancel</button>
          </div>
        </form>
      </div>
    </div>
  )
}
