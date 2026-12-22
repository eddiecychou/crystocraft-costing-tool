import { useState, useRef, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { X, ArrowUpRight } from 'lucide-react'
import { saveCustomerWorkItem } from '../../domain/customerWorkItems'
import { company, stages, offsetDay, recordPath } from '../../myDay'

function RecordLinks({ value, change, options }) {
  const [invalid, setInvalid] = useState('')
  const [url, setUrl] = useState('')
  function add(raw) {
    try {
      const path = recordPath(raw)
      change([...new Set([...value.split('\n').filter(Boolean), path])].join('\n'))
      setUrl('')
      setInvalid('')
    } catch (e) {
      setInvalid(e.message)
    }
  }
  return (
    <div>
      {value
        .split('\n')
        .filter(Boolean)
        .map((path) => {
          let to
          try {
            to = recordPath(path)
          } catch {
            return null
          }
          return (
            <div className="flex items-center gap-2" key={path}>
              <Link
                target="_blank"
                className="flex flex-1 items-center text-brand-600 break-all min-w-0"
                to={to}
              >
                {options.find((o) => o[0] === to)?.[1] || to}
                <ArrowUpRight className="shrink-0" size={15} />
              </Link>
              <button
                type="button"
                aria-label={'Unlink ' + to}
                className="p-3"
                onClick={() =>
                  change(
                    value
                      .split('\n')
                      .filter((v) => v !== path)
                      .join('\n'),
                  )
                }
              >
                <X size={16} />
              </button>
            </div>
          )
        })}
      {options.length > 0 && (
        <select
          aria-label="Link quotation or order"
          className="input mb-2"
          value=""
          onChange={(e) => add(e.target.value)}
        >
          <option disabled value="">
            Select a quotation or order
          </option>
          {options.map(([path, label]) => (
            <option key={path} value={path}>
              {label}
            </option>
          ))}
        </select>
      )}
      <div className="flex gap-2">
        <input
          className="input min-w-0"
          aria-label="OC record link"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          placeholder="Paste an OC record link"
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault()
              add(url)
            }
          }}
        />
        <button type="button" disabled={!url} className="btn-secondary text-xs" onClick={() => add(url)}>
          Link
        </button>
      </div>
      <p className="text-xs text-ink-60 mt-2">
        Product, design, supplier, supplier quote, PO, quotation or PI
      </p>
      {invalid && <p role="alert">{invalid}</p>}
    </div>
  )
}
function DateField({ label, value, onChange, today }) {
  return (
    <div className="min-w-0">
      <label>
        <span className="label">{label}</span>
        <input
          className="input w-full min-w-0"
          type="date"
          value={value || ''}
          onChange={(e) => onChange(e.target.value)}
        />
      </label>
      {today && (
        <div className="flex gap-2 text-xs text-brand-600 flex-wrap">
          {['Today', 'Tomorrow', '+7 days'].map((s, i) => (
            <button
              type="button"
              key={s}
              className="min-h-11 whitespace-nowrap"
              onClick={() => onChange(offsetDay(today, [0, 1, 7][i]))}
            >
              {s}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

export default function PlanEditor({
  customers,
  projects,
  today,
  initialDay = today,
  item,
  customerId = '',
  projectKey = '',
  kind = 'task',
  context = '',
  onCustomer,
  warning,
  quotes = [],
  orders = [],
  close,
}) {
  const dialog = useRef(null)
  const [id] = useState(() => crypto.randomUUID()),
    [nextId] = useState(() => crypto.randomUUID())
  const [cid, setCid] = useState(item?.customerId || customerId)
  const [mode, setMode] = useState(item?.kind || kind)
  const project = mode === 'project'
  const [draft, setDraft] = useState({
    text: '',
    links: context,
    due_on: initialDay,
    project_key: projectKey,
    state: 'todo',
    ...item,
  })
  const [next, setNext] = useState({ text: '', due_on: today, state: 'todo' })
  const [addNext, setAddNext] = useState(false)
  const [busy, setBusy] = useState(false),
    [error, setError] = useState(''),
    [dirty, setDirty] = useState(false)
  const customer = customers.find((c) => c.id === cid)
  const choices = projects.filter(
    (p) => p.customerId === cid && (p.state !== 'done' || p.project_key === draft.project_key),
  )
  const options = [
    ...quotes
      .filter((q) => q.customer_id === cid)
      .map((q) => ['/quotes/' + q.id, 'Quotation · ' + (q.quote_number || q.quote_no || q.id)]),
    ...orders
      .filter((o) => o.customer_id === cid)
      .map((o) => ['/shipments/' + o.id, 'Order · ' + (o.uc_no || o.order_no || o.id)]),
  ]
  function change(fields) {
    setDirty(true)
    setDraft((prev) => ({ ...prev, ...fields }))
  }
  function cancel() {
    if (!busy && (!dirty || window.confirm('Discard unsaved changes?'))) close()
  }
  useEffect(() => {
    const el = dialog.current
    el.showModal()
    return () => el.close()
  }, [])
  const key = project ? item?.project_key || id : draft.project_key
  async function submit(e) {
    e.preventDefault()
    if (busy) return
    if (!customer) return setError('Choose a B2B customer.')
    if (e.currentTarget.querySelector('[aria-label="OC record link"]').value.trim())
      return setError('Click Link to attach the pasted record, or clear the field.')
    setBusy(true)
    setError('')
    try {
      await saveCustomerWorkItem(
        cid,
        item,
        {
          ...draft,
          kind: mode,
          plan: true,
          project_key: key,
          state: addNext && !project ? 'done' : draft.state,
        },
        id,
        addNext ? { ...next, kind: 'task', id: nextId, project_key: key } : null,
      )
      close()
    } catch (err) {
      setError(err.message)
      setBusy(false)
    }
  }
  function status(row, update) {
    return (
      <label className="block">
        <span className="label">Status</span>
        <select
          className="input"
          value={row.state === 'waiting' ? row.waiting_on || 'waiting' : row.state}
          onChange={(e) => {
            const v = e.target.value
            update({
              state: ['customer', 'supplier', 'waiting'].includes(v) ? 'waiting' : v,
              waiting_on: ['customer', 'supplier'].includes(v) ? v : '',
            })
          }}
        >
          <option value="todo">Action required</option>
          <option value="customer">Waiting for customer</option>
          <option value="supplier">Waiting for supplier</option>
          {row.state === 'waiting' && !row.waiting_on && <option value="waiting">Waiting for reply</option>}
          {item && row === draft && <option value="done">Done</option>}
        </select>
      </label>
    )
  }
  return (
    <dialog
      ref={dialog}
      aria-label={item ? 'Edit ' + mode : 'Quick Add'}
      onCancel={(e) => {
        e.preventDefault()
        cancel()
      }}
      className="m-auto w-[min(94vw,540px)] max-h-[92dvh] p-0 backdrop:bg-black/40 text-ink"
    >
      <form onSubmit={submit} className="dashboard-workbench text-sm" onChange={() => setDirty(true)}>
        <div className="sticky top-0 bg-white z-10 border-b border-line px-5 flex items-center justify-between">
          <h2 className="text-lg">{item ? 'Edit ' + mode : 'Quick Add'}</h2>
          <button type="button" aria-label="Close editor" className="p-4 -mr-3" onClick={cancel}>
            <X size={18} />
          </button>
        </div>
        <fieldset disabled={busy} className="p-5 space-y-4 min-w-0">
          {!item && (
            <div className="grid grid-cols-2 border border-line">
              {['task', 'project'].map((m) => (
                <button
                  type="button"
                  key={m}
                  aria-pressed={mode === m}
                  className={'min-h-11 ' + (mode === m ? 'bg-ink text-white' : '')}
                  onClick={() => {
                    setMode(m)
                    setAddNext(false)
                  }}
                >
                  {m === 'task' ? 'Task' : 'Project'}
                </button>
              ))}
            </div>
          )}
          <label className="block">
            <span className="label">Customer</span>
            <select
              className="input"
              required
              disabled={!!item}
              value={cid}
              onChange={(e) => {
                setCid(e.target.value)
                onCustomer?.(e.target.value)
                change({ project_key: '', contact: '', links: context })
              }}
            >
              <option value="">Choose B2B customer</option>
              {customers.map((c) => (
                <option key={c.id} value={c.id}>
                  {company(c)}
                </option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="label">{project ? 'Project name' : 'Task'}</span>
            <textarea
              rows={project ? 1 : 2}
              className="input"
              required
              maxLength={project ? 160 : 4000}
              value={draft.text}
              onChange={(e) => change({ text: e.target.value })}
              placeholder={project ? 'e.g. Leather tracker holder' : 'What needs doing?'}
            />
          </label>
          {project ? (
            <>
              <div className="grid min-[370px]:grid-cols-2 gap-3">
                <label>
                  <span className="label">Stage</span>
                  <select
                    required
                    className="input"
                    value={draft.stage || ''}
                    onChange={(e) => {
                      change({ stage: e.target.value })
                      if (e.target.value === 'Completed') setAddNext(false)
                    }}
                  >
                    <option value="">Choose stage</option>
                    {stages.map((s) => (
                      <option key={s}>{s}</option>
                    ))}
                  </select>
                </label>
                <DateField
                  label="Expected by"
                  value={draft.expected_on}
                  onChange={(v) => change({ expected_on: v })}
                />
              </div>
              <label className="block">
                <span className="label">Contact</span>
                <input
                  className="input"
                  maxLength={300}
                  list="project-contacts"
                  value={draft.contact || ''}
                  onChange={(e) => change({ contact: e.target.value })}
                />
                <datalist id="project-contacts">
                  {(customer?.contacts || []).map((c, i) => (
                    <option key={i} value={c.name || c.email} />
                  ))}
                </datalist>
              </label>
              <label className="block">
                <span className="label">Sample details & notes</span>
                <textarea
                  className="input"
                  maxLength={4000}
                  value={draft.details || ''}
                  onChange={(e) => change({ details: e.target.value })}
                />
              </label>
              {draft.stage === 'Completed' && (
                <p>Outstanding tasks will stay on My Day until you complete them.</p>
              )}
            </>
          ) : (
            <>
              {choices.length > 0 && (
                <label className="block">
                  <span className="label">Project</span>
                  <select
                    className="input"
                    value={key || ''}
                    onChange={(e) => change({ project_key: e.target.value })}
                  >
                    <option value="">No project</option>
                    {choices.map((p) => (
                      <option key={p.id} value={p.project_key}>
                        {p.text}
                      </option>
                    ))}
                  </select>
                </label>
              )}
              {!addNext && status(draft, change)}
              <div className="grid min-[370px]:grid-cols-2 gap-3">
                <DateField
                  label="Follow up on"
                  today={today}
                  value={draft.due_on}
                  onChange={(v) => change({ due_on: v })}
                />
                <DateField
                  label="Expected by"
                  value={draft.expected_on}
                  onChange={(v) => change({ expected_on: v })}
                />
              </div>
            </>
          )}
          {(item || project) && (!project || draft.stage !== 'Completed') && (
            <>
              <label className="flex items-center gap-2 min-h-11">
                <input type="checkbox" checked={addNext} onChange={(e) => setAddNext(e.target.checked)} />
                {project ? 'Add a next action' : 'Complete and schedule next action'}
              </label>
              {addNext && (
                <div className="bg-ivory p-3 space-y-3">
                  <label className="block">
                    <span className="label">Next action</span>
                    <input
                      className="input"
                      required
                      value={next.text}
                      onChange={(e) => setNext({ ...next, text: e.target.value })}
                    />
                  </label>
                  {status(next, (f) => setNext({ ...next, ...f }))}
                  <DateField
                    label="Next follow-up"
                    today={today}
                    value={next.due_on}
                    onChange={(v) => setNext({ ...next, due_on: v })}
                  />
                </div>
              )}
            </>
          )}
          <details open={!!draft.links} className="border-t border-line">
            <summary className="py-3 cursor-pointer">
              Linked records{draft.links ? ' (' + draft.links.split('\n').length + ')' : ''}
            </summary>
            <RecordLinks value={draft.links || ''} options={options} change={(links) => change({ links })} />
          </details>
        </fieldset>
        <div className="sticky bottom-0 bg-white border-t border-line p-4">
          {warning && <p role="alert">{warning}</p>}
          {error && (
            <p role="alert" className="text-brand-600 mb-2">
              {error}
            </p>
          )}
          <div className="flex justify-end gap-3">
            <button type="button" className="btn-secondary min-h-11 text-xs" onClick={cancel}>
              Cancel
            </button>
            <button disabled={busy} className="btn-primary min-h-11 text-xs">
              {busy ? 'Saving…' : addNext ? 'Save both' : 'Save ' + mode}
            </button>
          </div>
        </div>
      </form>
    </dialog>
  )
}
