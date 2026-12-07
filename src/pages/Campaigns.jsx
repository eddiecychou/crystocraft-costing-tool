import { AutomaticSignupEmail, AutomaticWelcomeHistory } from '../components/WebsiteNewsletter'
import { campaignOutcomes } from '../../newsletter/campaignOutcomes.js'
import { legacyCampaignEligible } from '../../newsletter/eligibility.js'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useRole } from '../access'
import { asOcDate, formatOcDateTime } from '../ocTime'
import ConfirmDialog from '../components/ConfirmDialog'
import NewsletterMockBatch from '../components/NewsletterMockBatch'
import NewsletterSchedule from '../components/NewsletterSchedule'
import { continuationIssueId } from '../../newsletter/schedule.js'
import { Link, useLocation } from 'react-router-dom'
import EmailEditor from 'react-email-editor'
import { Send, Loader2, CheckCircle2 } from 'lucide-react'
import { ref as storageRef, uploadBytes, getDownloadURL } from 'firebase/storage'
import { storage } from '../firebase'
import { contactName, useMarketingContacts, MC_AUDIENCES } from '../domain/marketingContact'
import { customerName, loadCustomers } from '../domain/customer'
import {
  listCampaigns, createCampaign, isEditableNewsletterDraft, updateNewsletterDraft, removeNewsletterDraft,
  recordBatchResults, setCampaignStatus, eligibleContacts,
  eligibleRetailCustomers, listTemplates, saveTemplate, updateTemplate, deleteTemplate, matchesSegment,
} from '../domain/campaigns'
import { sendCampaignBatch } from '../campaignApi'

// One campaign at a time — pick a segment, write one message, send it out in
// batches. No cron: batches go out when someone clicks "Send next batch",
// deliberately, since this is the app's first bulk-mail feature and a human
// watching deliverability after each batch is worth more than automation
// right now. See PROJECT-PLAN.md "Resend marketing campaigns" for the
// reasoning (Resend free plan: 1 domain, 100/day, 3,000/month).
const BATCH_SIZE = 80

function peopleByEmail(people) {
  const unique = new Map()
  for (const person of people) {
    const email = person.email?.trim().toLowerCase()
    if (email && !unique.has(email)) unique.set(email, { ...person, email })
  }
  return [...unique.values()].sort((a, b) => (a.name || a.email).localeCompare(b.name || b.email))
}

// Tags come from whatever contacts actually carry, not the fixed MC_CATEGORIES
// list — that list is only the "promoted for filtering" subset shown on the
// Contacts page; a one-off tag like "test" (added there for exactly this kind
// of dry run) still needs to be selectable here.
//
// 'selected:N' is a synthetic option only present when arriving from the
// Contacts tab with a hand-picked list (see presetContactIds) — not a real
// tag/audience, so it's prepended here rather than living in MC_AUDIENCES.
function segmentOptions(contacts, presetCount) {
  const tags = [...new Set(contacts.flatMap(c => c.tags))].sort((a, b) => a.localeCompare(b))
  return [
    ...(presetCount ? [{ v: 'selected', label: `${presetCount} selected contact${presetCount === 1 ? '' : 's'} (from Contacts)` }] : []),
    { v: 'all', label: 'All subscribed contacts' },
    ...MC_AUDIENCES.map(a => ({ v: `audience:${a}`, label: `Audience — ${a}` })),
    ...tags.map(t => ({ v: `tag:${t}`, label: `Tag — ${t}` })),
  ]
}

function segmentFromValue(v, presetIds) {
  if (v === 'selected') return { ids: presetIds || [] }
  if (v === 'all') return { all: true }
  const [kind, val] = v.split(':')
  return kind === 'tag' ? { tag: val } : { audience: val }
}

function segmentLabel(segment) {
  if (!segment) return '—'
  if (segment.source === 'newsletter') return 'Newsletter'
  // Retail Customer Campaigns (2026-08-22) — a separate audience source,
  // never mixed with the marketing_contacts segments below. v1 has no
  // sub-segmentation within it (see eligibleRetailCustomers's own comment).
  if (segment.source === 'customers') return 'Retail customers (all)'
  if (segment.all) return 'All subscribed contacts'
  if (segment.tag) return `Tag — ${segment.tag}`
  if (segment.audience) return `Audience — ${segment.audience}`
  if (segment.ids) return `${segment.ids.length} hand-picked contact${segment.ids.length === 1 ? '' : 's'}`
  return '—'
}

function CampaignRecipientHistory({ campaign, contacts, customers, sent, failed }) {
  const isCustomerCampaign = campaign.segment?.source === 'customers'
  const people = new Map((isCustomerCampaign ? customers : contacts).map(person => [person.id, person]))
  const sentNewestFirst = [...sent].map(([id, date]) => {
    const time = asOcDate(date).getTime()
    return { id, time: Number.isNaN(time) ? -Infinity : time }
  }).sort((a, b) => b.time - a.time)
  const records = [...sentNewestFirst.map(({ id }) => id), ...[...failed.keys()].filter(id => !sent.has(id))]
  return <details className="w-full text-sm">
    <summary className="cursor-pointer">Recipient history</summary>
    <ul className="mt-2 divide-y divide-warm-grey">
      {records.map(id => {
        const person = people.get(id)
        const name = person ? (isCustomerCampaign ? customerName(person) : contactName(person)) : id
        return <li key={id} className="flex flex-wrap justify-between gap-2 py-1">
          <span className="break-all">{name}{!isCustomerCampaign && name !== id ? ' · ' + id : ''}</span>
          <span className="text-ink-60">
            {sent.has(id) ? 'Sent · ' + formatOcDateTime(sent.get(id)) : 'Failed'}
          </span>
        </li>
      })}
    </ul>
  </details>
}

// Templates used to be a hardcoded JS object here — "I can't even edit and
// save the existing template 'Portal Invite'" (owner, 2026-08-07), because
// it wasn't a real record, just code. All templates now live in Firestore
// (campaign_templates, see domain/campaigns.js) and are uniformly
// save/update/delete-able from the UI below. "Portal invite" itself was
// migrated into a real template doc via a one-off script — see
// scripts/seed-portal-invite-template.mjs — rather than living here.

// Unlayer's default image upload goes through their own hosted service,
// which wants an account/project id. Overriding it to Firebase Storage
// instead matches how every other image upload in this app works (see
// ImageGallery.jsx) and keeps campaign images in the same place as
// everything else — one less external account to provision.
function handleEditorReady(unlayer) {
  unlayer.registerCallback('image', async (file, done) => {
    try {
      const path = `campaign_images/${Date.now()}_${file.attachments[0].name}`
      const sRef = storageRef(storage, path)
      await uploadBytes(sRef, file.attachments[0])
      const url = await getDownloadURL(sRef)
      done({ progress: 100, url })
    } catch {
      done({ progress: 100, url: '' })
    }
  })
}

function exportDesign(editor) {
  return new Promise((resolve, reject) => {
    if (!editor) return reject(Error('Editor not ready yet.'))
    editor.exportHtml(({ design, html }) => resolve({ design, html }))
  })
}

function newsletterBody(html) {
  if (typeof html !== 'string' || html.length > 150_000 || !/<\/body>/i.test(html))
    throw Error('The newsletter is too large or incomplete. Check the design in the editor.')
  const plain = new DOMParser().parseFromString(html, 'text/html')
  plain.querySelectorAll('script,style').forEach(node => node.remove())
  return { bodyHtml: html, bodyText: plain.body.textContent.trim().slice(0, 10_000) }
}

function NewsletterDraftForm({ draft, onSave, onCancel }) {
  const [name, setName] = useState(draft.name || '')
  const [subject, setSubject] = useState(draft.subject || '')
  const [html, setHtml] = useState(draft.bodyHtml || '')
  const [ready, setReady] = useState(!draft.design)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const editorRef = useRef(null)

  function loadDraftDesign(editor) {
    handleEditorReady(editor)
    editor.addEventListener('design:loaded', () => setReady(true))
    editor.loadDesign(draft.design)
  }

  async function save(event) {
    event.preventDefault()
    if (saving || !ready || !name.trim() || !subject.trim()) return
    setSaving(true)
    setError('')
    try {
      const message = draft.design ? await exportDesign(editorRef.current?.editor) : { design: null, html }
      await updateNewsletterDraft(draft, {
        name: name.trim(), subject: subject.trim(), design: message.design, ...newsletterBody(message.html),
      })
    } catch (e) {
      setError(e.message || 'Could not save the newsletter draft.')
      setSaving(false)
      return
    }
    onSave()
  }

  return <form aria-label="Edit newsletter draft" aria-busy={saving} onSubmit={save} className="space-y-3">
    {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
    <div className="grid md:grid-cols-2 gap-4">
      <label className="block"><span className="label">Draft name</span>
        <input value={name} onChange={e => setName(e.target.value)} className="input w-full" disabled={saving} required />
      </label>
      <label className="block"><span className="label">Subject</span>
        <input value={subject} onChange={e => setSubject(e.target.value)} className="input w-full" disabled={saving} required />
      </label>
    </div>
    {draft.design ? <div className="border border-ivory-dark overflow-hidden" style={{ height: 600 }}>
      <EmailEditor ref={editorRef} onReady={loadDraftDesign} minHeight="600px" />
    </div> : <label className="block"><span className="label">Email HTML</span>
      <textarea value={html} onChange={e => setHtml(e.target.value)} rows={14} spellCheck={false}
        className="input w-full font-mono text-sm" disabled={saving} required />
    </label>}
    <div className="flex flex-wrap gap-2">
      <button type="submit" className="btn-primary" disabled={saving || !ready || !name.trim() || !subject.trim()}>
        {saving ? 'Saving…' : 'Save changes'}
      </button>
      <button type="button" className="btn-secondary" onClick={onCancel} disabled={saving}>Cancel</button>
    </div>
  </form>
}

function NewsletterDraftCard({ draft, onSaved, onRemoved, children }) {
  const [editing, setEditing] = useState(null)
  const [removal, setRemoval] = useState(null)
  const [removing, setRemoving] = useState(false)
  const [error, setError] = useState('')

  async function remove() {
    if (removing) return
    setRemoving(true)
    setError('')
    try {
      await removeNewsletterDraft(removal)
      onRemoved(draft.id)
    } catch (e) {
      setError(e.message || 'Could not remove the newsletter draft.')
      setRemoval(null)
    } finally {
      setRemoving(false)
    }
  }

  return <details id={'draft-' + draft.id} className="card p-4">
    <summary className="cursor-pointer font-medium break-words">{draft.name}</summary>
    {error && <p role="alert" className="text-sm text-red-700 mt-2">{error}</p>}
    {editing ? <div className="mt-3">
      <NewsletterDraftForm draft={editing} onCancel={() => setEditing(null)} onSave={async () => {
        await onSaved()
        setEditing(null)
      }} />
    </div> : <>
      <div className="my-2 flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-ink-60">Subject · {draft.subject}</p>
        {isEditableNewsletterDraft(draft) && <div className="flex gap-2">
          <button type="button" className="btn-secondary" onClick={() => { setError(''); setEditing(draft) }}>Edit</button>
          <button type="button" className="btn-secondary" onClick={() => { setError(''); setRemoval(draft) }}>Remove</button>
        </div>}
      </div>
      <iframe title="Newsletter draft preview" sandbox="" className="w-full h-96" srcDoc={draft.bodyHtml} />
      {children}
    </>}
    {removal && <ConfirmDialog message={`Remove “${removal.name}”? This permanently deletes the draft.`}
      confirmLabel="Remove draft" busy={removing} onConfirm={remove} onCancel={() => setRemoval(null)} />}
  </details>
}

export default function Campaigns({ presetContactIds, onConsumedPreset }) {
  const canPreviewRecipients = useRole() === 'admin'
  const { contacts, loading: contactsLoading } = useMarketingContacts()
  // Retail Customer Campaigns (2026-08-22) — loaded once, same pattern
  // DailyDrafts.jsx already uses for the full customers list. Needed
  // regardless of which audience source is currently selected in the "New
  // campaign" form, because the campaigns LIST below must compute the
  // correct "remaining" count for any already-created customer-sourced
  // campaign too.
  const [allCustomers, setAllCustomers] = useState([])
  const [customersLoading, setCustomersLoading] = useState(true)
  useEffect(() => { loadCustomers().then(setAllCustomers).finally(() => setCustomersLoading(false)) }, [])
  const retailCustomers = useMemo(() => allCustomers.filter(c => c.customer_type === 'retail'), [allCustomers])
  const newsletterPeople = useMemo(() => canPreviewRecipients ? {
    contacts: peopleByEmail(contacts.map(c => ({ name: contactName(c), email: c.email }))),
    customers: peopleByEmail(allCustomers.flatMap(c => c.contacts.map(person => ({
      name: [person.name, customerName(c)].filter(Boolean).join(' · '), email: person.email,
    })))),
  } : null, [canPreviewRecipients, contacts, allCustomers])

  const [campaigns, setCampaigns] = useState([])
  const [loading, setLoading] = useState(true)
  const [sendingId, setSendingId] = useState(null)
  const [error, setError] = useState('')

  // 'contacts' (default — existing marketing_contacts targeting, unchanged)
  // or 'customers' (retail customers — owner, 2026-08-22: "campaigns will be
  // more targeting B2C retail because i personally don't know the customers
  // unlike the b2b" — Daily Drafts is the personal-note tool for B2B, this
  // bulk path is for retail).
  const [audienceSource, setAudienceSource] = useState('contacts')
  const [segValue, setSegValue] = useState('all')
  const [tagSearch, setTagSearch] = useState('')
  const [name, setName] = useState('')
  const [subject, setSubject] = useState('')
  const [creating, setCreating] = useState(false)
  const [savedDraft, setSavedDraft] = useState('')
  const [historyFilter, setHistoryFilter] = useState('all')
  const editorRef = useRef(null)

  const { hash, key: navigationKey } = useLocation()
  useEffect(() => {
    if (!hash.startsWith('#draft-')) return
    const detail = document.getElementById(hash.slice(1))
    if (detail) {
      detail.open = true
      detail.scrollIntoView({ block: 'start' })
    }
  }, [hash, navigationKey, campaigns, contactsLoading, customersLoading, loading])

  const reload = useCallback(() => listCampaigns().then(setCampaigns).finally(() => setLoading(false)), [])
  useEffect(() => { reload() }, [reload])

  const [templates, setTemplates] = useState([])
  const [savingTemplate, setSavingTemplate] = useState(false)
  // The template currently loaded into the editor, if any — lets "Update
  // this template" overwrite it in place instead of always creating a new
  // one. Cleared whenever a DIFFERENT template loads or a campaign starts
  // from scratch; NOT cleared just by editing (that's the whole point).
  const [loadedTemplateId, setLoadedTemplateId] = useState(null)
  const reloadTemplates = () => listTemplates().then(setTemplates)
  useEffect(() => { reloadTemplates() }, [])

  // Arriving from the Contacts tab with a hand-picked list — select that
  // segment automatically. Kept in its own state (not read straight off the
  // prop) because onConsumedPreset clears the prop in the parent right away
  // (so switching tabs and back doesn't keep re-triggering this) — reading
  // the prop directly for segment matching would lose the ids the moment
  // that happens.
  const [localPresetIds, setLocalPresetIds] = useState(null)
  useEffect(() => {
    if (presetContactIds && presetContactIds.length) {
      setLocalPresetIds(presetContactIds)
      setSegValue('selected')
      onConsumedPreset()
    }
  }, [presetContactIds])

  const presetEmails = useMemo(() => {
    if (!localPresetIds?.length) return []
    const ids = new Set(localPresetIds)
    return [...new Set(contacts.filter(contact => ids.has(contact.id))
      .map(contact => contact.email.trim().toLowerCase()).filter(Boolean))]
  }, [contacts, localPresetIds])
  const segOptions = useMemo(() => segmentOptions(contacts, localPresetIds?.length), [contacts, localPresetIds])
  const segment = audienceSource === 'customers'
    ? { source: 'customers', all: true }
    : segmentFromValue(segValue, localPresetIds)
  const previewCount = useMemo(() => {
    if (audienceSource === 'customers') {
      return retailCustomers.filter(c => !c.unsubscribed && !c.email_bounced && !c.email_complained && c.contact_emails?.[0]).length
    }
    return contacts.filter(c => legacyCampaignEligible(c) && matchesSegment(c, segment)).length
  }, [contacts, segValue, localPresetIds, audienceSource, retailCustomers])

  function applyTemplate(id) {
    if (!id) return
    const t = templates.find(x => x.id === id)
    if (!t) return
    setSubject(t.subject)
    editorRef.current?.editor?.loadDesign(t.design)
    setLoadedTemplateId(id)
  }

  // "Where do I add a template?" (owner, 2026-08-07) — captures whatever's
  // currently in the editor (same exportDesign() the Create button uses) as
  // a new reusable starting point, not tied to any one campaign.
  async function handleSaveAsTemplate() {
    const name = window.prompt('Name this template (e.g. "Autumn newsletter"):')
    if (!name || !name.trim()) return
    setSavingTemplate(true); setError('')
    try {
      const { design } = await exportDesign(editorRef.current?.editor)
      const id = await saveTemplate({ name: name.trim(), subject: subject.trim(), design })
      await reloadTemplates()
      setLoadedTemplateId(id)
    } catch (e) {
      setError(e.message || 'Could not save this template.')
    } finally {
      setSavingTemplate(false)
    }
  }

  // "I can't even edit and save the existing template" (owner, 2026-08-07) —
  // overwrites the currently-loaded template with whatever's in the editor
  // now, rather than forcing a new template every time.
  async function handleUpdateTemplate() {
    if (!loadedTemplateId) return
    setSavingTemplate(true); setError('')
    try {
      const { design } = await exportDesign(editorRef.current?.editor)
      await updateTemplate(loadedTemplateId, { subject: subject.trim(), design })
      await reloadTemplates()
    } catch (e) {
      setError(e.message || 'Could not update this template.')
    } finally {
      setSavingTemplate(false)
    }
  }

  async function handleDeleteTemplate(id, name) {
    if (!window.confirm(`Delete the template "${name}"? This can't be undone.`)) return
    await deleteTemplate(id)
    if (loadedTemplateId === id) setLoadedTemplateId(null)
    await reloadTemplates()
  }

  async function handleCreate(newsletterDraft) {
    if (!name.trim() || !subject.trim()) {
      setError('Name and subject are required.'); return
    }
    setCreating(true); setError(''); setSavedDraft('')
    try {
      const { design, html } = await exportDesign(editorRef.current?.editor)
      const draft = { name:name.trim(), subject:subject.trim(), bodyHtml:html, design, segment }
      if (newsletterDraft) {
        Object.assign(draft, newsletterBody(html))
        draft.segment = { source:'newsletter' }
      }
      const id = await createCampaign(draft)
      if (newsletterDraft) setSavedDraft(id)
      setName(''); setSubject(''); setLoadedTemplateId(null)
      editorRef.current?.editor?.loadDesign({ body: { rows: [] } })
      await reload()
    } catch (e) {
      setError(e.message || 'Could not create the campaign.')
    } finally {
      setCreating(false)
    }
  }

  async function handleSendBatch(campaign) {
    if (campaign.status === 'draft' || campaign.segment?.source === 'newsletter') return
    const isCustomerCampaign = campaign.segment?.source === 'customers'
    const { batch, remaining } = isCustomerCampaign
      ? eligibleRetailCustomers(campaign, allCustomers, BATCH_SIZE)
      : eligibleContacts(campaign, contacts, BATCH_SIZE)
    if (!batch.length) return
    setSendingId(campaign.id); setError('')
    try {
      const { results, unscheduled } = await sendCampaignBatch({
        campaignId: campaign.id,
        contacts: isCustomerCampaign
          // Retail customer recipient — `id` IS the customer's own doc id
          // (see eligibleRetailCustomers/customer.js), not a marketing_contacts
          // id. recipientKind tells send-campaign.js to patch customers/{id}
          // on unsubscribe and tag the Resend send with customer_id, not
          // mc_id (see that function's own comment).
          ? batch.map(c => ({
              id: c.id, email: c.contact_emails[0],
              first_name: (c.contact_name || '').split(' ')[0] || '',
              last_name: (c.contact_name || '').split(' ').slice(1).join(' '),
              recipientKind: 'customer',
            }))
          // customerId: only present when this contact is already linked to a
          // real customers/ record (possible_customer_match — see
          // domain/marketingContact.js) — lets send-campaign.js tag the send
          // with BOTH mc_id and customer_id, so a bounce/complaint reaches
          // resend-webhook.js's customer-side handling too, not just the
          // marketing_contacts one (found during the SU-08 interaction-log
          // audit, 2026-08-18: a campaign bounce against an already-linked
          // customer never surfaced on their customer record at all before).
          : batch.map(c => ({
              id: c.id, email: c.email, first_name: c.first_name, last_name: c.last_name,
              customerId: c.possible_customer_match?.customer_id || null,
            })),
      })
      await recordBatchResults(campaign.id, results)
      if (remaining - results.length <= 0 && !campaignOutcomes(campaign.queued).size) await setCampaignStatus(campaign.id, 'completed')
      if (unscheduled) setError(unscheduled + ' recipients could not be scheduled and remain unsent.')
      await reload()
    } catch (e) {
      setError(e.message || 'Send failed.')
    } finally {
      setSendingId(null)
    }
  }

  if (loading || contactsLoading || customersLoading) return <div className="p-6 text-sm text-ink-60">Loading…</div>

  return (
    <div className="p-4 md:p-6 max-w-5xl space-y-8">
      <AutomaticSignupEmail />
      {localPresetIds?.length > 0 && <p className="text-sm" role="status">
        {presetEmails.length} {presetEmails.length === 1 ? 'contact' : 'contacts'} with email selected from Contacts. Open a newsletter draft to review the recipients.
      </p>}
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
      <section className="card p-5 space-y-4">
        <h2 className="text-lg">Newsletter editor</h2>

        <div className="grid md:grid-cols-2 gap-4">
          <div>
            <label htmlFor="newsletter-name" className="label">Draft name</label>
            <input id="newsletter-name" value={name} onChange={e => setName(e.target.value)} className="input w-full" />
          </div>
          <div>
            <label htmlFor="newsletter-subject" className="label">Subject</label>
            <input id="newsletter-subject" value={subject} onChange={e => setSubject(e.target.value)} className="input w-full" />
          </div>
        </div>

        <div>
          <label htmlFor="newsletter-template" className="label">Template</label>
          <div className="flex items-center gap-2 flex-wrap">
            <select id="newsletter-template" value={loadedTemplateId || ''} onChange={e => applyTemplate(e.target.value)} className="input w-full md:w-96">
              <option value="" disabled>Choose a saved template</option>
              {templates.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
            </select>
            <button type="button" onClick={handleSaveAsTemplate} disabled={savingTemplate} className="btn-secondary">
              Save as new template
            </button>
            {loadedTemplateId && <>
              <button type="button" onClick={handleUpdateTemplate} disabled={savingTemplate} className="btn-secondary">
                Update template
              </button>
              <button type="button" onClick={() => handleDeleteTemplate(loadedTemplateId, templates.find(t => t.id === loadedTemplateId)?.name)}
                className="text-xs text-red-700">Delete selected template</button>
            </>}
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-ink-60 mb-1">Message</label>
          {/* Unlayer drag-and-drop email builder — proper columns, images,
              buttons, exported as mobile-responsive/Outlook-safe HTML.
              Unsubscribe link + List-Unsubscribe header are added
              server-side (send-campaign.js) regardless of what's built here,
              so compliance doesn't depend on the sender remembering it. */}
          <div className="border border-ivory-dark rounded-none overflow-hidden" style={{ height: 600 }}>
            <EmailEditor ref={editorRef} onReady={handleEditorReady} minHeight="600px" />
          </div>
        </div>

        <div className="flex flex-wrap gap-3 items-center">
          <button onClick={() => handleCreate(true)} disabled={creating || !name.trim() || !subject.trim()} className="btn-primary">
            {creating ? 'Saving…' : 'Save newsletter draft'}
          </button>
          {savedDraft && <Link className="underline text-sm" to={'?tab=campaigns#draft-' + savedDraft}>Open saved newsletter draft</Link>}
        </div>

        <details className="space-y-3">
          <summary className="cursor-pointer text-sm">Other campaign tools</summary>
          <div>
            <label className="block text-xs font-medium text-ink-60 mb-1">Audience</label>
            <div className="flex items-center gap-4">
              <label className="flex items-center gap-1.5 text-sm text-ink-80">
                <input type="radio" name="audienceSource" checked={audienceSource === 'contacts'}
                  onChange={() => setAudienceSource('contacts')} />
                Marketing Contacts
              </label>
              <label className="flex items-center gap-1.5 text-sm text-ink-80">
                <input type="radio" name="audienceSource" checked={audienceSource === 'customers'}
                  onChange={() => setAudienceSource('customers')} />
                Retail Customers
              </label>
            </div>
          </div>

          {audienceSource === 'contacts' ? (
            <fieldset className="space-y-2">
              <legend className="label">Contact group</legend>
              <div className="flex flex-wrap gap-2">
                {segOptions.filter(option => !option.v.startsWith('tag:')).map(option => (
                  <button key={option.v} type="button" className={`btn-secondary text-sm ${segValue === option.v ? 'ring-1 ring-brand-600' : ''}`} aria-pressed={segValue === option.v}
                    onClick={() => setSegValue(option.v)}>{option.label}</button>
                ))}
              </div>
              <details className="space-y-2">
                <summary className="cursor-pointer text-sm">{segValue.startsWith('tag:') ? segmentLabel(segment) : 'Find a tag'}</summary>
                <label className="block">
                  <span className="label">Search tags</span>
                  <input className="input w-full md:w-96" value={tagSearch} onChange={e => setTagSearch(e.target.value)} />
                </label>
                {tagSearch.trim() && <div className="flex flex-wrap gap-2">
                  {segOptions.filter(option => option.v.startsWith('tag:') &&
                    option.v.slice(4).toLowerCase().includes(tagSearch.trim().toLowerCase())).slice(0, 20).map(option => (
                    <button key={option.v} type="button" className={`btn-secondary text-sm ${segValue === option.v ? 'ring-1 ring-brand-600' : ''}`} aria-pressed={segValue === option.v}
                      onClick={() => setSegValue(option.v)}>{option.v.slice(4)}</button>
                  ))}
                </div>}
              </details>
              <div className="text-xs text-ink-60">{previewCount.toLocaleString()} subscribed contact{previewCount === 1 ? '' : 's'} match this group</div>
            </fieldset>
          ) : (
            <div>
              {/* No sub-segmentation yet — see eligibleRetailCustomers's own
                  comment for why v1 is "every retail customer," full stop. */}
              <div className="text-sm text-ink-80">All retail customers</div>
              <div className="text-xs text-ink-60 mt-1">
                {previewCount.toLocaleString()} retail customer{previewCount === 1 ? '' : 's'} eligible to receive email
                (excludes anyone unsubscribed, bounced, or without an email on file)
              </div>
            </div>
          )}


          <button onClick={() => handleCreate(false)} disabled={creating} className="btn-secondary">Create contact campaign</button>
        </details>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg">Newsletter drafts</h2>
        {campaigns.filter(c => c.segment?.source === 'newsletter' && c.status === 'draft').map(c => (
          <NewsletterDraftCard key={c.id} draft={c}
            onSaved={() => reload().catch(() => setError('Draft saved. Reload Campaigns to see the changes.'))}
            onRemoved={id => {
              setCampaigns(current => current.filter(draft => draft.id !== id))
              setSavedDraft(current => current === id ? '' : current)
            }}>
            {canPreviewRecipients && <NewsletterMockBatch key={presetEmails.join(',')} id={c.id} people={newsletterPeople}
              initialEmails={presetEmails} />}
          </NewsletterDraftCard>
        ))}
        {!campaigns.some(c => c.segment?.source === 'newsletter' && c.status === 'draft') &&
          <p className="text-sm text-ink-60">No newsletter drafts yet.</p>}
      </section>

      <section className="space-y-3">
        <h2 className="text-lg">Email activity</h2>
        <div className="flex flex-wrap gap-2" aria-label="Email activity filter">
          {[['all','All emails'],['automatic','Automatic welcomes'],['manual','Manual campaigns']].map(([id,label]) => (
            <button key={id} type="button" className={`btn-secondary text-sm ${historyFilter === id ? 'ring-1 ring-brand-600' : ''}`}
              aria-pressed={historyFilter === id} onClick={() => setHistoryFilter(id)}>{label}</button>
          ))}
        </div>
        {historyFilter !== 'manual' && <AutomaticWelcomeHistory />}
        {historyFilter !== 'automatic' && <div className="space-y-3">
          <h3 className="font-medium">Manual campaigns</h3>
          {!campaigns.some(c => c.status !== 'draft') && <p className="text-sm text-ink-60">No manual campaigns yet.</p>}
          {campaigns.filter(c => c.status !== 'draft').map(c => {
          const { remaining } = c.segment?.source === 'customers'
            ? eligibleRetailCustomers(c, allCustomers, BATCH_SIZE)
            : eligibleContacts(c, contacts, BATCH_SIZE)
          const sent = campaignOutcomes(c.sent)
          const failed = campaignOutcomes(c.failed)
          const sentCount = sent.size
          const scheduledCount = campaignOutcomes(c.queued).size
          const failedCount = [...failed.keys()].filter(id => !sent.has(id)).length
          const isSending = sendingId === c.id
          return (
            <div key={c.id} className="card p-4 flex flex-wrap items-center justify-between gap-4">
              <div className="min-w-0">
                <div className="font-medium text-ink truncate">{c.name}</div>
                <div className="text-xs text-ink-60 mt-0.5">
                  {c.segment?.source === 'newsletter' && c.status === 'draft' && 'Draft · '}{segmentLabel(c.segment)} · {sentCount} sent{scheduledCount ? ', ' + scheduledCount + ' scheduled' : ''}{failedCount ? `, ${failedCount} failed` : ''}
                  {c.status === 'completed' && <span className="ml-2 inline-flex items-center gap-1 text-green-700"><CheckCircle2 size={12} /> Completed</span>}
                </div>
              </div>
              {c.status !== 'completed' && c.status !== 'draft' && c.segment?.source !== 'newsletter' && (
                <button onClick={() => handleSendBatch(c)} disabled={isSending || remaining === 0} className="btn-secondary shrink-0 inline-flex items-center gap-1.5">
                  {isSending ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />}
                  {isSending ? 'Sending…' : remaining === 0 ? 'Nothing left to send' : `Send next batch (${Math.min(remaining, BATCH_SIZE)})`}
                </button>
              )}
              {canPreviewRecipients && c.id === continuationIssueId && <NewsletterSchedule id={c.id} onChange={reload} />}
              {(sentCount > 0 || failedCount > 0) && <CampaignRecipientHistory campaign={c} contacts={contacts} customers={allCustomers} sent={sent} failed={failed} />}
            </div>
          )
          })}
        </div>}
      </section>
    </div>
  )
}
