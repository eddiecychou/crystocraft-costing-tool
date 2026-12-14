export default function QuoteSaveBar({ editor }) {
  const { dirty, busy, conflict, savedAt, error, localError, finish } = editor
  if (!dirty && !savedAt && !localError) return null
  return (
    <div className="sticky bottom-0 z-20 border border-warm-grey bg-white shadow-md p-3 space-y-2">
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
      {localError && <p role="alert" className="text-sm text-amber-800">Browser recovery unavailable. Keep this page open until you save.</p>}
      {conflict && <p role="alert" className="text-sm text-amber-900">The saved quotation changed. Your draft is still here. Copy your edits before discarding to reload.</p>}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span role="status" className={dirty ? 'text-sm text-amber-800' : 'text-sm text-green-800'}>
          {busy ? 'Working…' : dirty ? 'Unsaved changes' : 'All changes saved · ' + savedAt}
        </span>
        {dirty && <div className="flex flex-wrap gap-2">
          <button type="button" className="btn-secondary text-xs px-3 min-h-11" disabled={busy}
            onClick={() => { if (window.confirm('Discard these edits and reload the saved quotation?')) finish(false) }}>Discard changes</button>
          <button type="button" className="btn-primary text-xs px-3 min-h-11" disabled={busy || conflict}
            onClick={() => finish(true)}>Save Changes</button>
        </div>}
      </div>
    </div>
  )
}
