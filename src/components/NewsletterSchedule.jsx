import { useCallback, useEffect, useState } from 'react'
import { formatOcDateTime } from '../ocTime'
import { authHeader } from '../firebase'

const labels = { scheduled: 'Scheduled', paused: 'Paused', attention: 'Needs attention', complete: 'Schedule completed' }

export default function NewsletterSchedule({ id, onChange }) {
  const [plan, setPlan] = useState(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const load = useCallback(async (action, planToken, signal) => {
    const res = await fetch('/api/newsletter-schedule?id=' + encodeURIComponent(id), {
      method: action ? 'POST' : 'GET', signal, cache: 'no-store',
      headers: { ...await authHeader(), 'Content-Type': 'application/json' },
      ...(action ? { body: JSON.stringify({ action, plan: planToken }) } : {}),
    })
    const result = await res.json()
    if (!res.ok) throw Error(result.error || 'Could not read the newsletter schedule.')
    setError('')
    setPlan(result)
    return result
  }, [id])

  useEffect(() => {
    const controller = new AbortController()
    load(undefined, undefined, controller.signal).catch(err => {
      if (!controller.signal.aborted) setError(err.message)
    })
    return () => controller.abort()
  }, [load])

  useEffect(() => {
    if (plan?.state !== 'scheduled') return
    const controller = new AbortController()
    const timer = setInterval(() => load(undefined, undefined, controller.signal).then(() => onChange?.()).catch(err => {
      if (!controller.signal.aborted) setError(err.message)
    }), 20000)
    return () => { controller.abort(); clearInterval(timer) }
  }, [load, onChange, plan?.state])

  async function change(action) {
    setError('')
    setBusy(true)
    try {
      await load(action, plan?.plan)
      await onChange?.()
    } catch (err) { setError(err.message) }
    finally { setBusy(false) }
  }

  return <section className="w-full border-t border-warm-grey pt-3 text-sm space-y-2" aria-label="Newsletter schedule">
    {error && <p role="alert">{error}</p>}
    {plan?.state === 'ready' && <>
      <p>{plan.remaining} remaining on the approved list. Up to {plan.dailyLimit} newsletter emails per day, including welcomes.</p>
      <button type="button" className="btn-secondary" onClick={() => change('start')} disabled={busy}>
        Schedule remaining subscribers
      </button>
    </>}
    {plan && plan.state !== 'ready' && <>
      <p role="status">{labels[plan.state]} · {plan.sent} sent · {plan.remaining} remaining{plan.skipped ? ' · ' + plan.skipped + ' skipped' : ''}</p>
      {plan.nextAt && <p>Next run {formatOcDateTime(new Date(plan.nextAt).toISOString())}</p>}
      {plan.note && <p>{plan.note}</p>}
      {plan.state === 'scheduled' && <button type="button" className="btn-secondary" disabled={busy} onClick={() => change('pause')}>Pause schedule</button>}
      {plan.state === 'paused' && <button type="button" className="btn-secondary" disabled={busy} onClick={() => change('resume')}>Resume schedule</button>}
    </>}
  </section>
}
