import { useCallback, useEffect, useState } from 'react'
import { formatOcDateTime } from '../ocTime'
import { continuationIssueId } from '../../newsletter/schedule.js'
import { authHeader } from '../firebase'

const labels = { scheduled: 'Scheduled', paused: 'Paused', attention: 'Needs attention', complete: 'Schedule completed' }

export default function NewsletterSchedule({ id, recipients, onChange }) {
  const [plan, setPlan] = useState(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const load = useCallback(async (action, planToken, signal) => {
    const payload = action || recipients ? { action: action || 'preview', plan: planToken,
      ...(recipients ? {emails:recipients} : {}) } : undefined
    const res = await fetch('/api/newsletter-schedule?id=' + encodeURIComponent(id), {
      method: payload ? 'POST' : 'GET', signal, cache: 'no-store',
      headers: { ...await authHeader(), 'Content-Type': 'application/json' },
      ...(payload ? { body: JSON.stringify(payload) } : {}),
    })
    const result = await res.json()
    if (!res.ok) throw Error(result.error || 'Could not read the newsletter schedule.')
    setError('')
    setPlan(result)
    return result
  }, [id, recipients])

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
    } catch (err) {
      if (action === 'start') await load().catch(() => {})
      setError(err.message)
    }
    finally { setBusy(false) }
  }

  const continuation = id === continuationIssueId
  const label = plan?.remaining === 1 ? 'subscriber' : 'subscribers'
  return <section className="w-full border-t border-warm-grey mt-3 pt-3 text-sm space-y-2" aria-label={continuation ? 'Newsletter schedule' : 'Subscribers'}>
    {error && <p role="alert">{error}</p>}
    {!plan && !error && !continuation && <p role="status">Checking subscribers…</p>}
    {plan?.state === 'ready' && <>
      {continuation ?
        <p>{plan.remaining} remaining on the approved list. Up to {plan.dailyLimit} newsletter emails per day, including welcomes.</p> :
        <p>Subscribers · Up to {plan.dailyLimit} emails per day</p>}
      <button type="button" className={continuation ? 'btn-secondary' : 'btn-primary'}
        onClick={() => change('start')} disabled={busy || !plan.remaining}>
        {busy ? 'Sending…' : continuation ? 'Schedule remaining subscribers' : plan.remaining ?
          `Send to ${plan.remaining} ${recipients ? 'selected ' : ''}${label}` : 'No subscribed recipients'}
      </button>
    </>}
    {plan && plan.state !== 'ready' && <>
      <p role="status">{labels[plan.state]} · {plan.sent} sent · {plan.remaining} remaining{plan.skipped ? ' · ' + plan.skipped + ' skipped' : ''}</p>
      {plan.nextAt && <p>Next send {formatOcDateTime(new Date(plan.nextAt).toISOString())}</p>}
      {plan.note && <p>{plan.note}</p>}
      {plan.state === 'scheduled' && <button type="button" className="btn-secondary" disabled={busy} onClick={() => change('pause')}>Pause schedule</button>}
      {plan.state === 'paused' && <button type="button" className="btn-secondary" disabled={busy} onClick={() => change('resume')}>Resume schedule</button>}
    </>}
  </section>
}
