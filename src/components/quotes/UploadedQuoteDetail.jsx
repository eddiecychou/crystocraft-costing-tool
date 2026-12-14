import { useState, useRef } from 'react'
import { Link } from 'react-router-dom'
import QuoteSaveBar from '../QuoteSaveBar'
import { ref as storageRef, uploadBytes, getDownloadURL } from 'firebase/storage'
import { storage } from '../../firebase'
import ConfirmDialog from '../ConfirmDialog'
import { X, Paperclip, FileText } from 'lucide-react'
import { QUOTE_STATUS_OPTIONS } from '../../quotes.js'

const UPLOADED_STATUS_STYLES = {
  draft:     'bg-ivory-dark text-ink-70',
  sent:      'bg-blue-100 text-blue-700',
  confirmed: 'bg-green-100 text-green-700',
  lost:      'bg-red-100 text-red-600',
}

// One path per selection, including same-name files. Retry reuses completed
// uploads and only retries the URL lookup if that was the failing step.
function stageFile(id, file) {
  const path = `client_quotes/${id}/${crypto.randomUUID()}_${file.name}`
  let uploaded = false
  let url
  return {
    path, name: file.name,
    ready: () => !!url,
    async upload() {
      const ref = storageRef(storage, path)
      if (!uploaded) {
        await uploadBytes(ref, file)
        uploaded = true
      }
      if (!url) url = await getDownloadURL(ref)
      return { path, name: file.name, url }
    },
  }
}

export default function UploadedQuoteDetail({ editor, onDelete, canDelete = true }) {
  const { quote: q, edit, busy, dirty, files } = editor
  const [deleting, setDeleting] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const fileInputRef = useRef(null)
  const atts = q.attachments || []
  const removed = q.removed_attachments || []

  function change(field, value) {
    edit(state => ({ ...state, quote: { ...state.quote, [field]: value } }))
  }

  function handleAddFiles(e) {
    const added = Array.from(e.target.files, file => stageFile(q.id, file))
    e.target.value = ''
    if (added.length) edit(state => ({ ...state, files: [...(state.files || []), ...added] }))
  }

  function moveFile(index, restore) {
    const [from, to] = restore ? ['removed_attachments', 'attachments'] : ['attachments', 'removed_attachments']
    edit(state => {
      const quote = state.quote
      return { ...state, quote: { ...quote,
        [from]: quote[from].filter((_, i) => i !== index),
        [to]: [...(quote[to] || []), quote[from][index]],
      } }
    })
  }

  return (
    <div className="p-4 md:p-6 max-w-2xl">
      <Link to="/quotes" className="text-sm text-brand-600 hover:underline">← Quotes</Link>

      <div className="flex items-start gap-3 mt-3 mb-1">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="text-xl md:text-2xl text-ink">{q.client_name}</h1>
            <span className="inline-flex items-center gap-1 text-xs px-1.5 py-0.5 rounded-none bg-amber-50 text-amber-600 font-medium"><Paperclip size={11} />Uploaded</span>
          </div>
          <p className="text-xs text-ink-60 mt-0.5">Choose Save Changes to save edits and upload new files. Unsaved changes stay in this tab.</p>
        </div>
      </div>

      <fieldset disabled={busy || deleting} className="min-w-0">
        <div className="card p-5 mb-4 space-y-4">
          <label className="block text-xs text-ink-60">Client Name
            <input className="input text-sm mt-1" value={q.client_name ?? ''} onChange={e => change('client_name', e.target.value)} />
          </label>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <p className="text-xs text-ink-60 mb-0.5">Date</p>
              <input type="date" className="input text-sm" value={q.quote_date ?? ''}
                onChange={e => change('quote_date', e.target.value)} />
            </div>
            <div>
              <p className="text-xs text-ink-60 mb-0.5">Currency</p>
              <select className="input text-sm" value={q.quote_currency || 'HKD'} onChange={e => change('quote_currency', e.target.value)}>
                {['HKD', 'USD', 'EUR', 'RMB', 'GBP', 'AUD', 'SGD', 'JPY'].map(c => <option key={c}>{c}</option>)}
              </select>
            </div>
          </div>
          <div>
            <p className="text-xs text-ink-60 mb-0.5">Amount <span className="text-platinum">(optional)</span></p>
            <input type="number" min="0" step="0.01" className="input text-sm w-48" value={q.amount ?? ''}
              placeholder="e.g. 12000"
              onChange={e => change('amount', e.target.value === '' ? null : Number(e.target.value))} />
          </div>
          <div>
            <p className="text-xs text-ink-60 mb-1">Status</p>
            <div className="flex flex-wrap gap-2">
              {QUOTE_STATUS_OPTIONS.map(s => (
                <button key={s} type="button" onClick={() => change('status', s)}
                  className={`px-3 py-1 rounded-full text-xs font-medium border transition-colors capitalize ${
                    (q.status || 'draft') === s
                      ? UPLOADED_STATUS_STYLES[s] + ' border-transparent'
                      : 'border-warm-grey text-ink-60 hover:border-warm-grey'
                  }`}>{s}</button>
              ))}
            </div>
          </div>
          <div>
            <p className="text-xs text-ink-60 mb-0.5">Notes</p>
            <textarea className="input text-sm" rows={2} value={q.notes || ''} placeholder="Brief description…"
              onChange={e => change('notes', e.target.value)} />
          </div>
        </div>

        <div className="card p-5 mb-4">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm text-ink-80">Quote Files ({atts.length + files.length})</h2>
            <button onClick={() => fileInputRef.current?.click()}
              className="text-xs text-brand-600 hover:underline font-medium">
              + Add files
            </button>
            <input ref={fileInputRef} type="file" accept="image/*,application/pdf" multiple className="hidden" onChange={handleAddFiles} />
          </div>
          {atts.length === 0 ? (
            <button onClick={() => fileInputRef.current?.click()}
              className="w-full border-2 border-dashed border-warm-grey rounded-none py-6 text-sm text-ink-60 hover:border-brand-300 hover:text-brand-500 transition-colors">
              <span className="inline-flex items-center gap-1.5"><Paperclip size={15} />Tap to add PDF or image files</span>
            </button>
          ) : (
            <div className="space-y-2">
              {atts.map((att, i) => (
                <div key={i} className="flex items-center gap-3 p-2.5 rounded-none border border-warm-grey bg-ivory">
                  {att.name?.match(/\.(jpg|jpeg|png|webp|gif)$/i)
                    ? <a href={att.url} target="_blank" rel="noreferrer" className="shrink-0"><img src={att.url} alt="" className="h-12 w-16 object-cover rounded-none border border-warm-grey" /></a>
                    : <FileText size={24} className="text-ink-60 shrink-0" />
                  }
                  <a href={att.url} target="_blank" rel="noreferrer" className="flex-1 text-sm text-brand-600 hover:underline truncate min-w-0">
                    {att.name || `File ${i + 1}`}
                  </a>
                  <button onClick={() => moveFile(i, false)} aria-label={`Remove ${att.name || i + 1}`}
                    className="text-xs text-red-400 hover:text-red-600 shrink-0 px-1">
                    <X size={14} />
                  </button>
                </div>
              ))}
              <button onClick={() => fileInputRef.current?.click()}
                className="mt-1 w-full border-2 border-dashed border-warm-grey rounded-none py-2.5 text-sm text-ink-60 hover:border-brand-300 hover:text-brand-500 transition-colors">
                <span className="inline-flex items-center gap-1.5"><Paperclip size={15} />Add more files</span>
              </button>
            </div>
          )}
          {files.map(file => (
            <div key={file.path} className="flex items-center gap-3 py-2 text-sm">
              <span className="flex-1 truncate">{file.name}</span>
              <span className="text-xs text-ink-60">Pending save</span>
              <button aria-label={`Cancel upload of ${file.name}`} className="text-red-600 p-2"
                onClick={() => edit(state => ({ ...state, files: state.files.filter(row => row !== file) }))}>
                <X size={14} />
              </button>
            </div>
          ))}
          {removed.length > 0 && (
            <details className="mt-4 text-sm">
              <summary className="cursor-pointer">Removed files ({removed.length})</summary>
              <p className="text-xs text-ink-60 my-2">Originals are retained. Restore a file and save to attach it again.</p>
              {removed.map((file, index) => (
                <div key={index} className="flex items-center gap-3 py-2">
                  <a href={file.url} target="_blank" rel="noreferrer" className="flex-1 truncate">{file.name || 'File'}</a>
                  <button type="button" onClick={() => moveFile(index, true)} className="btn-secondary text-xs">Restore</button>
                </div>
              ))}
            </details>
          )}
        </div>
      </fieldset>

      <QuoteSaveBar editor={editor} />

      {canDelete?<button disabled={busy || dirty || deleting} onClick={() => setConfirmDelete(true)} className="text-sm text-red-500 hover:text-red-700">Delete this quote</button>:<p className="text-sm text-ink-60">Saved conversion history is retained. This quote cannot be deleted.</p>}

      {confirmDelete && (
        <ConfirmDialog
          title="Delete Quote"
          message={`Delete uploaded quote for "${q.client_name}"? This cannot be undone.`}
          busy={deleting}
          onConfirm={async () => {
            setDeleting(true)
            try { await onDelete() } finally { setDeleting(false); setConfirmDelete(false) }
          }}
          onCancel={() => setConfirmDelete(false)}
        />
      )}
    </div>
  )
}
