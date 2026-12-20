import { formatOcDate } from '../../ocTime.js'

function Held({ rows }) {
  return <ul className="max-h-56 overflow-y-auto divide-y divide-current/10">
    {rows.map(({ source, id, name, email, gateReasons }) => <li key={email} className="py-2 break-words">
      <a className="underline" href={source === 'customer' ? '/customers/'+encodeURIComponent(id) : '/marketing?tab=contacts'}>{name || email}</a>
      <span className="ml-2">{gateReasons.join(' · ')}</span>
    </li>)}
  </ul>
}

const date = value => value ? formatOcDate(value,{}) : '—'

export default function OutreachSafety({ green, held, busy, disabled, approve, message, retry }) {
  const red = held.filter(row=>row.gate==='red')
  const yellow = held.filter(row=>row.gate==='yellow')
  return <>
    {message && <div className="text-sm" role="status">{message}</div>}
    {(held.length>0 || green.length>0) && <div className="flex justify-end">
      <button className="text-xs text-brand-600 underline" disabled={disabled} onClick={retry}>Recheck pending drafts</button>
    </div>}
    {yellow.length>0 && <div className="bg-amber-50 text-amber-900 p-3 text-sm">
      <strong>VIP / Needs Custom Pitch (Yellow) · {yellow.length}</strong>
      <Held rows={yellow}/>
    </div>}
    {red.length>0 && <details className="text-sm text-red-800 bg-red-50 p-3">
      <summary className="cursor-pointer">Auto-Skipped ({red.length})</summary>
      <Held rows={red}/>
    </details>}
    {green.length>0 && <div className="border border-emerald-200 bg-white p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <strong className="text-emerald-800 text-sm">Green Batch Summary ({green.length})</strong>
        <button type="button" className="btn-primary" disabled={disabled} onClick={approve}>
          {busy ? 'Queueing…' : 'Approve & Queue All Green'}
        </button>
      </div>
      <p className="text-xs text-ink-60 my-2">Queues the current messages at their selected times. Safety is checked again before delivery.</p>
      <div className="overflow-auto max-h-72">
        <table className="w-full text-left text-xs">
          <thead className="sticky top-0 bg-white"><tr>{['Customer','Last Email','Last Order','Subject','Gate'].map(k=><th key={k} className="p-2 whitespace-nowrap">{k}</th>)}</tr></thead>
          <tbody>{green.map(d=><tr key={d.id} className="border-t">
            <td className="p-2">{d.customerName || d.customerEmail}</td>
            <td className="p-2 whitespace-nowrap">{date(d.safety.lastEmail)}</td>
            <td className="p-2 whitespace-nowrap">{date(d.safety.lastOrder)}</td>
            <td className="p-2 break-words">{d.subject}</td><td className="p-2 text-emerald-800">Green</td>
          </tr>)}</tbody>
        </table>
      </div>
    </div>}
  </>
}
