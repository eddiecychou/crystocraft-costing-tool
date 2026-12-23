import { useState, useEffect, useRef } from 'react'
import { useNavigate, useParams, useLocation, Link } from 'react-router-dom'
import { doc, getDoc } from 'firebase/firestore'
import { db } from '../firebase'
import { Store, ShoppingCart, Gift, Sparkles, ShoppingBag, Check, Star, AlertCircle, AlertTriangle, Plus, Trash2, ChevronUp, ChevronDown } from 'lucide-react'
import { saveCustomer, contactsOf, loadAllTagNames, CRM_STATUSES, CRM_CATEGORIES, CHANNELS, NO_API_CHANNELS, CUSTOMER_SOURCES, CUSTOMER_COUNTRIES, RETAIL_TAG, updateCustomerAiSummary, AI_CONTEXT_SUMMARY_MAX_WORDS } from '../domain/customer'
import { CRYSTAL_COMPONENTS_CATEGORY, normalizeCrmCategory } from '../domain/customerCategories.js'
import { authedUser } from '../firebase'

const blankContact = (isPrimary = false) => ({
  id: null, name: '', title: '', email: '', phone: '',
  whatsapp: '', whatsapp_personal: '', whatsapp_business: '', wechat: '', alibaba_id: '', address: '', is_primary: isPrimary,
})

// One WhatsApp number by default, with a way to add the second one — not
// three always-visible fields (unclassified/Personal/Business) shown blank
// for every contact regardless of whether they have one number or two.
// Still backed by the same three schema fields (whatsapp/whatsapp_personal/
// whatsapp_business in domain/customer.js's normalizeContact) — Draft Daily
// (src/marketing/DailyDrafts.jsx) branches on Personal vs Business to pick
// which WhatsApp action to show, so that distinction is kept, just not
// forced on the admin up front. `whatsapp` (unclassified) is legacy: only
// shown, still editable, when a contact already has one on file (pre-dates
// the Personal/Business split) — never offered for a new number. Owner
// feedback 2026-09-24: the old three-field layout was confusing clutter.
const WA_TYPES = [
  { field: 'whatsapp_personal', label: 'Personal' },
  { field: 'whatsapp_business', label: 'Business' },
]
function WhatsAppNumbers({ contact, onUpdate }) {
  // Which slots to render, held as field names. Seeded from whatever the
  // contact already has on file, else just the first slot.
  //
  // Deliberately NOT re-derived from the current values on every render: an
  // earlier version ordered the rows filled-first, which meant clearing the
  // only number silently re-pointed that same input at the OTHER schema
  // field — the input remounted (losing focus) and the next keystroke landed
  // in Personal when the admin was editing Business, or vice versa. That
  // distinction is what DailyDrafts.jsx branches on to pick the outreach
  // channel, so it has to be stable. Rendering always follows the canonical
  // WA_TYPES order and a slot is never dropped, so an input's field binding
  // is fixed for the life of the card.
  const [slots, setSlots] = useState(() => {
    const filled = WA_TYPES.filter(t => contact[t.field]).map(t => t.field)
    return filled.length ? filled : [WA_TYPES[0].field]
  })
  // Union with anything currently filled, so a number that exists is always
  // visible and editable even if this card was handed a different contact
  // without remounting (ContactsEditor keys by contact id, but a brand-new
  // unsaved contact has none and falls back to its index).
  const visible = WA_TYPES.filter(t => slots.includes(t.field) || contact[t.field])
  const canAddMore = visible.length < WA_TYPES.length

  // Only label rows Personal/Business once there's a second one to tell
  // apart — a contact with just one number shouldn't be forced to classify
  // it as either up front.
  const showLabels = visible.length > 1

  function addNext() {
    const next = WA_TYPES.find(t => !visible.includes(t))
    if (next) setSlots(s => [...s, next.field])
  }

  return (
    <div className="space-y-2">
      {contact.whatsapp && (
        <input className="input" value={contact.whatsapp} onChange={e => onUpdate('whatsapp', e.target.value)}
               placeholder="WhatsApp (unclassified, optional)" />
      )}
      {visible.map(t => (
        <div key={t.field} className="flex items-center gap-2">
          {showLabels && <span className="text-2xs text-ink-60 uppercase tracking-wide w-16 shrink-0">{t.label}</span>}
          <input className="input flex-1" value={contact[t.field]} onChange={e => onUpdate(t.field, e.target.value)}
                 placeholder={showLabels ? `WhatsApp ${t.label} (optional)` : 'WhatsApp number (optional)'} />
        </div>
      ))}
      {canAddMore && (
        <button type="button" onClick={addNext}
                className="text-xs text-brand-600 hover:text-brand-800 inline-flex items-center gap-1">
          <Plus size={13} /> Add another WhatsApp number
        </button>
      )}
    </div>
  )
}

// Several real, separate people within one company (owner, 2026-08-05) — not
// one contact_name plus a pile of un-attributed emails. Each card is one
// person; exactly one is Primary (the quote/PI default, and what print pages
// fall back to when a document isn't addressed to anyone specific).
function ContactsEditor({ contacts, onChange }) {
  const inviteContactId = useLocation().state?.inviteContactId
  function update(i, field, value) {
    onChange(contacts.map((c, j) => j === i ? { ...c, [field]: value } : c))
  }
  function add() { onChange([...contacts, blankContact(contacts.length === 0)]) }
  function remove(i) {
    const next = contacts.filter((_, j) => j !== i)
    if (next.length && !next.some(c => c.is_primary)) next[0].is_primary = true
    onChange(next)
  }
  function setPrimary(i) { onChange(contacts.map((c, j) => ({ ...c, is_primary: j === i }))) }
  // Display order is just array order — CustomerDetail and ContactPicker both
  // render contacts in the order they're stored, so moving a card here is the
  // whole feature; nothing else needs to change.
  function move(i, dir) {
    const j = i + dir
    if (j < 0 || j >= contacts.length) return
    const next = [...contacts]
    ;[next[i], next[j]] = [next[j], next[i]]
    onChange(next)
  }

  return (
    <div className="space-y-3">
      {/* Keyed by contact id, not index — move()/remove() reorder this array,
          and an index key would hand a card's component state (WhatsAppNumbers'
          visible slots) to a DIFFERENT contact instead of moving with it. A
          brand-new unsaved contact has no id yet and falls back to its index. */}
      {contacts.map((c, i) => (
        <div key={c.id || i} className="rounded-none border border-warm-grey p-3 space-y-2">
          <div className="flex items-center justify-between">
            <label className="flex items-center gap-1.5 text-xs text-ink-70 cursor-pointer select-none">
              <input type="radio" name="primary-contact" checked={c.is_primary} onChange={() => setPrimary(i)}
                     className="w-3.5 h-3.5 text-brand-600" />
              Primary contact
            </label>
            <div className="flex items-center gap-2">
              {contacts.length > 1 && (
                <div className="flex items-center">
                  <button type="button" onClick={() => move(i, -1)} disabled={i === 0}
                          className="text-ink-60 hover:text-ink-70 disabled:opacity-30 disabled:hover:text-ink-60" title="Move up">
                    <ChevronUp size={14} />
                  </button>
                  <button type="button" onClick={() => move(i, 1)} disabled={i === contacts.length - 1}
                          className="text-ink-60 hover:text-ink-70 disabled:opacity-30 disabled:hover:text-ink-60" title="Move down">
                    <ChevronDown size={14} />
                  </button>
                </div>
              )}
              {contacts.length > 1 && (
                <button type="button" onClick={() => remove(i)} className="text-ink-60 hover:text-red-500">
                  <Trash2 size={14} />
                </button>
              )}
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <input className="input" value={c.name} onChange={e => update(i, 'name', e.target.value)} placeholder="Name, e.g. Sarah Chan" />
            <input className="input" value={c.title} onChange={e => update(i, 'title', e.target.value)} placeholder="Title (optional)" />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <div>
              {inviteContactId && inviteContactId === c.id && (
                <p id="invite-email-help" className="mb-1 text-xs text-ink">
                  Add an email for {c.name || 'this contact'} and save changes. Then select Invite to portal to review pricing and send.
                </p>
              )}
              <input className="input" type="email" value={c.email || ''} onChange={e => update(i, 'email', e.target.value)} placeholder="Email"
                autoFocus={!!inviteContactId && inviteContactId === c.id}
                aria-describedby={inviteContactId && inviteContactId === c.id ? 'invite-email-help' : undefined} />
            </div>
            <input className="input" value={c.phone} onChange={e => update(i, 'phone', e.target.value)} placeholder="Phone" />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <input className="input" value={c.wechat} onChange={e => update(i, 'wechat', e.target.value)} placeholder="WeChat ID (optional)" />
            <input className="input" value={c.alibaba_id} onChange={e => update(i, 'alibaba_id', e.target.value)}
                   placeholder="Alibaba ID / account (optional)" />
          </div>

          <WhatsAppNumbers contact={c} onUpdate={(field, value) => update(i, field, value)} />
          <input className="input" value={c.address} onChange={e => update(i, 'address', e.target.value)}
                 placeholder="Address override — leave blank to use the company address" />
        </div>
      ))}
      <button type="button" onClick={add} className="text-xs text-brand-600 hover:text-brand-800 inline-flex items-center gap-1">
        <Plus size={13} /> Add another contact
      </button>
    </div>
  )
}

// Canonical list lives in domain/customer.js (CUSTOMER_COUNTRIES) — this used to
// be a second, independently-maintained copy that had already drifted from the
// one in Customers.jsx (missing Cyprus, Israel, Pakistan, and 30-odd others a
// real customer or contact is actually in).

// Enum vocabularies (CRM_CATEGORIES / CHANNELS / CRM_STATUSES / CUSTOMER_SOURCES)
// are the canonical lists imported from the domain module so the form and the
// validator never drift.
const CATEGORY_ICON  = { 'Distributor': Store, 'Small B2B': ShoppingCart, 'Gift / OEM': Gift, [CRYSTAL_COMPONENTS_CATEGORY]: Sparkles }

export default function CustomerForm() {
  const { id } = useParams()
  const navigate = useNavigate()
  const isEdit = Boolean(id)
  const tagInputRef = useRef(null)

  const [form, setForm] = useState({
    company_name: '',
    erp_code: '',
    website: '',
    country: 'Hong Kong',
    address: '',
    notes: '',
    ai_context_summary: '',
    // CRM fields
    crm_category: '',
    source: '',
    outreach_manual_only: false,
    crm_status: 'Prospect',
  })
  const [channels, setChannels] = useState([])
  const [contacts, setContacts] = useState([blankContact(true)])
  const [tags, setTags]               = useState([])
  const [tagInput, setTagInput]       = useState('')
  const [tagSuggestions, setTagSuggestions] = useState([]) // every tag already in use, most-used first
  const [tagInputFocused, setTagInputFocused] = useState(false)
  const [isPersonalWa, setIsPersonalWa] = useState(false)
  const [isVip, setIsVip]             = useState(false)
  const [isSensitive, setIsSensitive] = useState(false)
  const [loading, setLoading]         = useState(false)
  const [issues, setIssues]           = useState(null)   // validation result on failed save
  const [countrySearch, setCountrySearch] = useState('')
  const [countryOpen, setCountryOpen]     = useState(false)
  const [fetching, setFetching]       = useState(isEdit)

  useEffect(() => {
    if (!isEdit) return
    getDoc(doc(db, 'customers', id)).then(snap => {
      if (snap.exists()) {
        const d = snap.data()
        setForm(f => ({
          ...f,
          company_name:    d.company_name    || '',
          erp_code:        d.erp_code        || '',
          website:         d.website         || '',
          country:         d.country || d.region || 'Hong Kong',
          address:         d.address         || '',
          notes:           d.notes           || '',
          ai_context_summary: d.ai_context_summary || '',
          crm_category:    normalizeCrmCategory(d.crm_category),
          source:          d.source          || '',
          outreach_manual_only: d.outreach_manual_only === true,
          crm_status:      d.crm_status      || 'Prospect',
        }))
        // Backwards compat: old single primary_channel → array
        setChannels(d.channels?.length ? d.channels : d.primary_channel ? [d.primary_channel] : [])
        // contactsOf() folds any legacy contact_name/contact_email(s)/etc into
        // one synthesized contact for a record saved before contacts[]
        // existed — same logic the read path (normalizeCustomer) uses.
        const existingContacts = contactsOf(d)
        setContacts(existingContacts.length ? existingContacts : [blankContact(true)])
        setTags(d.tags || [])
        setIsPersonalWa(d.is_personal_wa || false)
        setIsVip(d.is_vip || false)
        setIsSensitive(d.sensitive || false)
      }
      setFetching(false)
    })
  }, [id, isEdit])

  // Tag autocomplete source — every tag already in use across customers,
  // most-used first (Mailchimp-style: pick an existing one, or type a new
  // one). Fetched once; the fixed Industry/Client Type/Order Profile/
  // Geography picklist this replaced (owner, 2026-08-12: hard to use, and
  // Geography duplicated the Country field) is gone.
  useEffect(() => { loadAllTagNames().then(setTagSuggestions) }, [])

  function set(field) { return e => setForm(f => ({ ...f, [field]: e.target.value })) }

  // Retail Customer — a tile in the same Customer Type grid, same styling,
  // but NOT mutually exclusive with Distributor/Small B2B/Gift-OEM/Crystal
  // Fabric (owner, 2026-08-12: an existing trade-bucket customer, e.g.
  // shared ERP code C13, can ALSO buy cash/retail sometimes). Backed by the
  // same tags[] as everything else — see RETAIL_TAG in domain/customer.js.
  const isRetail = tags.includes(RETAIL_TAG)
  function toggleRetail() { setTags(t => isRetail ? t.filter(x => x !== RETAIL_TAG) : [...t, RETAIL_TAG]) }

  function toggleChannel(ch) {
    setChannels(prev => {
      const next = prev.includes(ch) ? prev.filter(c => c !== ch) : [...prev, ch]
      if (ch === 'Personal WhatsApp') setIsPersonalWa(!prev.includes(ch))
      return next
    })
  }

  // Tags
  function addTag(value) {
    const v = value.trim()
    if (v && !tags.includes(v)) setTags(t => [...t, v])
    setTagInput('')
  }
  function handleTagKeyDown(e) {
    if (e.key === 'Enter' || e.key === ',') { e.preventDefault(); addTag(tagInput) }
    if (e.key === 'Backspace' && !tagInput) setTags(t => t.slice(0, -1))
  }
  function removeTag(tag) { setTags(t => t.filter(x => x !== tag)) }


  async function handleSubmit(e) {
    e.preventDefault()
    setLoading(true)
    setIssues(null)
    try {
      // All shaping (canonical fields + denormalized mirrors) and validation lives
      // in saveCustomer — the form just hands over its raw state.
      const input = {
        ...form,
        tags,
        channels,
        is_personal_wa: isPersonalWa,
        is_vip: isVip,
        sensitive: isSensitive,
        // Drop fully-blank cards (e.g. an unused "+ Add another contact" left
        // empty) — saveCustomer/toCustomerDoc re-normalizes whatever's left.
        contacts: contacts.filter(c => c.name || c.email || c.phone || c.whatsapp || c.whatsapp_personal || c.whatsapp_business || c.wechat || c.alibaba_id),
      }
      const res = await saveCustomer(isEdit ? id : null, input)
      if (!res.ok) { setIssues(res.result); return }
      // Draft Memory Layer (V8.9) — separate write from saveCustomer's
      // whitelisted patch (own 120-word validation, own updatedAt/By
      // stamp), same pattern as MarketingContacts.jsx's EditContactModal.
      // Skipped on a brand-new customer with nothing typed, so creating a
      // customer never fires an extra write for an empty field.
      if (form.ai_context_summary.trim() || isEdit) {
        const user = await authedUser()
        await updateCustomerAiSummary(res.id, form.ai_context_summary, user?.uid)
      }
      navigate(`/customers/${res.id}`)
    } finally {
      setLoading(false)
    }
  }

  if (fetching) return <div className="p-4 text-ink-60">Loading…</div>

  return (
    <div className="p-4 md:p-6 max-w-xl">
      <div className="mb-6">
        <Link to={isEdit ? `/customers/${id}` : '/customers'} className="text-sm text-brand-600 hover:underline">
          ← {isEdit ? 'Customer' : 'Customers'}
        </Link>
        <h1 className="text-2xl text-ink mt-1">{isEdit ? 'Edit Customer' : 'New Customer'}</h1>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">

        {/* Company */}
        <div className="card p-5 space-y-4">
          <p className="text-xs font-semibold text-ink-60 uppercase tracking-wide">Company</p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label className="label">Company / Client Name *</label>
              <input className="input" value={form.company_name} onChange={set('company_name')} required placeholder="e.g. Manulife HK" />
            </div>
            <div>
              <label className="label">ERP Code <span className="text-ink-60 font-normal">(optional)</span></label>
              <input className="input" value={form.erp_code} onChange={set('erp_code')} placeholder="e.g. C-00123" />
            </div>
          </div>
          <div className="relative">
            <label className="label">Country</label>
            <input
              className="input"
              value={countryOpen ? countrySearch : (form.country || '')}
              placeholder="Search country…"
              onFocus={() => { setCountryOpen(true); setCountrySearch('') }}
              onBlur={() => setTimeout(() => setCountryOpen(false), 150)}
              onChange={e => setCountrySearch(e.target.value)}
            />
            {countryOpen && (
              <div className="absolute z-20 left-0 right-0 mt-1 border border-warm-grey rounded-none bg-white shadow-lg max-h-52 overflow-y-auto">
                {CUSTOMER_COUNTRIES.filter(c => c.toLowerCase().includes(countrySearch.toLowerCase())).map(c => (
                  <button
                    key={c}
                    type="button"
                    onMouseDown={() => { set('country')({ target: { value: c } }); setCountryOpen(false) }}
                    className={`w-full text-left text-sm px-3 py-2 hover:bg-ivory transition-colors ${form.country === c ? 'text-brand-600 font-medium' : 'text-ink-80'}`}
                  >
                    {form.country === c && <Check size={13} className="inline align-[-2px] mr-1" />}{c}
                  </button>
                ))}
              </div>
            )}
          </div>
          <div>
            <label className="label">Address</label>
            <textarea className="input" rows={2} value={form.address} onChange={set('address')} placeholder="Office address" />
          </div>
        </div>

        {/* Tags — free-typed with autocomplete over tags already in use
            elsewhere (Mailchimp-style), not a fixed picklist. Manage/clean
            up the vocabulary that builds up over time from /customers/tags. */}
        <div className="card p-5 space-y-3">
          <div>
            <label className="label mb-0">Tags</label>
            <p className="text-xs text-ink-60 mt-0.5">Pick an existing tag or type a new one.</p>
          </div>

          {/* Selected tags summary */}
          {tags.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {tags.map(tag => (
                <span key={tag} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-brand-600 text-white text-xs font-medium">
                  {tag}
                  <button type="button" onClick={() => removeTag(tag)} className="hover:text-brand-200 leading-none ml-0.5">×</button>
                </span>
              ))}
            </div>
          )}

          <div className="relative">
            <input
              ref={tagInputRef}
              type="text"
              value={tagInput}
              onChange={e => setTagInput(e.target.value)}
              onKeyDown={handleTagKeyDown}
              onFocus={() => setTagInputFocused(true)}
              onBlur={() => setTimeout(() => setTagInputFocused(false), 150)}
              placeholder="Search or add a tag…"
              className="input text-sm"
            />
            {tagInputFocused && (() => {
              const q = tagInput.trim().toLowerCase()
              const matches = tagSuggestions
                .filter(t => !tags.includes(t) && (!q || t.toLowerCase().includes(q)))
                .slice(0, 8)
              if (!matches.length) return null
              return (
                <div className="absolute z-20 left-0 right-0 mt-1 border border-warm-grey rounded-none bg-white shadow-lg max-h-52 overflow-y-auto">
                  {matches.map(t => (
                    <button
                      key={t}
                      type="button"
                      onMouseDown={e => { e.preventDefault(); addTag(t) }}
                      className="w-full text-left text-sm px-3 py-2 hover:bg-ivory transition-colors text-ink-80"
                    >
                      {t}
                    </button>
                  ))}
                </div>
              )
            })()}
          </div>
        </div>

        {/* Contacts */}
        <div className="card p-5 space-y-4">
          <div>
            <p className="text-xs font-semibold text-ink-60 uppercase tracking-wide">Contacts</p>
            <p className="text-xs text-ink-60 mt-0.5">
              Separate real people — quotes, orders and the interaction log can each be addressed to a specific one.
            </p>
          </div>
          <ContactsEditor contacts={contacts} onChange={setContacts} />
          <div>
            <label className="label">Website</label>
            <input className="input" type="url" value={form.website} onChange={set('website')} placeholder="https://www.example.com" />
          </div>
        </div>

        {/* CRM */}
        <div className="card p-5 space-y-4">
          <p className="text-xs font-semibold text-ink-60 uppercase tracking-wide">CRM</p>

          <div>
            <label className="label">Customer Type *</label>
            <p className="text-xs text-ink-60 mt-0.5">
              {CRYSTAL_COMPONENTS_CATEGORY} covers chandelier components and crystal fabric. A trade customer can also carry the Retail Customer tag.
            </p>
            <div className="grid grid-cols-2 gap-2 mt-1">
              {CRM_CATEGORIES.map(cat => (
                <button
                  key={cat}
                  type="button"
                  aria-pressed={form.crm_category === cat}
                  onClick={() => setForm(f => ({ ...f, crm_category: cat }))}
                  className={`px-3 py-2.5 rounded-none border text-sm font-medium transition-colors text-left ${
 form.crm_category === cat
                      ? 'border-brand-500 bg-brand-50 text-brand-700'
                      : 'border-warm-grey text-ink-70 hover:border-warm-grey hover:bg-ivory'
                  }`}
                >
                  {(() => { const I = CATEGORY_ICON[cat]; return I ? <I size={14} className="inline align-[-2px] mr-1" /> : null })()}{cat}
                </button>
              ))}
              <button
                type="button"
                aria-pressed={isRetail}
                onClick={toggleRetail}
                className={`px-3 py-2.5 rounded-none border text-sm font-medium transition-colors text-left ${
 isRetail
                    ? 'border-pink-500 bg-pink-50 text-pink-700'
                    : 'border-warm-grey text-ink-70 hover:border-warm-grey hover:bg-ivory'
                }`}
              >
                <ShoppingBag size={14} className="inline align-[-2px] mr-1" />{RETAIL_TAG}
              </button>
            </div>
          </div>

          <div>
            <label className="label">Channels <span className="text-ink-60 font-normal">(select all that apply)</span></label>
            <p className="text-xs text-ink-60 mt-0.5">
              Channels marked <span className="text-ink-60">manual</span> have no API integration — the app can't see messages on them; interactions are logged by hand.
            </p>
            <div className="flex flex-wrap gap-2 mt-1">
              {CHANNELS.map(ch => {
                const selected = channels.includes(ch)
                const manual = NO_API_CHANNELS.includes(ch)
                return (
                  <button
                    key={ch}
                    type="button"
                    onClick={() => toggleChannel(ch)}
                    className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${
 selected
                        ? 'bg-brand-600 text-white border-brand-600'
                        : 'bg-white text-ink-70 border-warm-grey hover:border-brand-400'
                    }`}
                  >
                    {selected && <Check size={13} className="inline align-[-2px] mr-1" />}{ch}
                    {manual && <span className={`ml-1 ${selected ? 'text-brand-100' : 'text-ink-60'}`}>· manual</span>}
                  </button>
                )
              })}
            </div>
          </div>

          <div>
            <label className="label">CRM Status</label>
            <select className="input" value={form.crm_status} onChange={set('crm_status')}>
              <option value="">— Select —</option>
              {CRM_STATUSES.map(s => <option key={s}>{s}</option>)}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">Source</label>
              {/* Retail Customer segment (2026-08-22): a WooCommerce-sourced
                  customer's Source is set by the sync/link action, not typed
                  in here — read-only so an admin edit elsewhere on this form
                  can't accidentally blur which channel this record actually
                  came from. */}
              <select className="input" value={form.source} onChange={set('source')}
                disabled={form.source === 'WooCommerce'}
                title={form.source === 'WooCommerce' ? 'Set by the WooCommerce sync — not manually editable' : undefined}>
                <option value="">— Select —</option>
                {CUSTOMER_SOURCES.map(s => <option key={s}>{s}</option>)}
              </select>
            </div>
          </div>

          <div className="space-y-2 pt-1">
            <label className="flex items-center gap-2.5 text-sm text-ink-80 cursor-pointer select-none">
              <input
                type="checkbox"
                className="w-4 h-4 rounded-none border-warm-grey text-brand-600"
                checked={isPersonalWa}
                onChange={e => setIsPersonalWa(e.target.checked)}
              />
              <span>Communicates via <strong>personal WhatsApp</strong> (not WA Business)</span>
            </label>
            <label className="flex items-center gap-2.5 text-sm text-ink-80 cursor-pointer select-none">
              <input
                type="checkbox"
                className="w-4 h-4 rounded-none border-warm-grey text-brand-600"
                checked={isVip}
                onChange={e => setIsVip(e.target.checked)}
              />
              <span className="inline-flex items-center gap-1"><Star size={14} className="fill-current text-yellow-500" />VIP customer</span>
            </label>
            <label className="flex items-center gap-2.5 text-sm text-ink-80 cursor-pointer select-none">
              <input
                type="checkbox"
                className="w-4 h-4 rounded-none border-warm-grey text-brand-600"
                checked={isSensitive}
                onChange={e => setIsSensitive(e.target.checked)}
              />
              <span>
                <strong>Sensitive</strong> — never show storefront photos tagged "Branded for" another customer
              </span>
            </label>
            <label className="mt-3 flex items-center gap-2 text-sm cursor-pointer">
              <input type="checkbox" className="accent-brand-600" checked={form.outreach_manual_only}
                onChange={e => setForm(prev => ({ ...prev, outreach_manual_only: e.target.checked }))} />
              VIP / Manual outreach only — never auto-send
            </label>
          </div>
        </div>

        {/* Notes */}
        <div className="card p-5">
          <label className="label">Notes</label>
          <textarea className="input" rows={3} value={form.notes} onChange={set('notes')} placeholder="Preferences, key occasions, gifting history, special requirements…" />
        </div>

        {/* AI writing preferences (Draft Memory Layer, V8.9) */}
        <div className="card p-5">
          <label className="label">
            AI writing preferences (Daily Drafts memory) — max {AI_CONTEXT_SUMMARY_MAX_WORDS} words
          </label>
          <textarea className="input" rows={2} value={form.ai_context_summary} onChange={set('ai_context_summary')}
            placeholder="e.g. Prefers WhatsApp over email. Distributor, price-sensitive, replies slowly." />
          <span className={`text-2xs ${
 form.ai_context_summary.trim().split(/\s+/).filter(Boolean).length > AI_CONTEXT_SUMMARY_MAX_WORDS ? 'text-red-600' : 'text-ink-60'
          }`}>
            {form.ai_context_summary.trim() ? form.ai_context_summary.trim().split(/\s+/).filter(Boolean).length : 0} / {AI_CONTEXT_SUMMARY_MAX_WORDS} words —
            fed into every Daily Drafts email to this customer.
          </span>
        </div>

        {issues && (issues.errors.length > 0 || issues.warnings.length > 0) && (
          <div className="card p-4 border border-red-200 bg-red-50/50 space-y-1.5">
            {issues.errors.map((it, i) => (
              <p key={`e${i}`} className="text-sm text-red-700 flex items-start gap-2">
                <AlertCircle size={15} className="shrink-0 mt-0.5" /> {it.message}
              </p>
            ))}
            {issues.warnings.map((it, i) => (
              <p key={`w${i}`} className="text-sm text-amber-700 flex items-start gap-2">
                <AlertTriangle size={15} className="shrink-0 mt-0.5" /> {it.message}
              </p>
            ))}
          </div>
        )}

        <div className="flex gap-3">
          <button type="submit" className="btn-primary" disabled={loading}>{loading ? 'Saving…' : isEdit ? 'Save Changes' : 'Create Customer'}</button>
          <button type="button" className="btn-secondary" onClick={() => navigate(-1)}>Cancel</button>
        </div>
      </form>
    </div>
  )
}
