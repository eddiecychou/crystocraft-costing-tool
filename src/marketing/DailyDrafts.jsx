import { whatsappMode } from '../draftWhatsapp.js'
import { draftPhotoLinks } from '../dailyDraftPhotos.js'
import DailyDraftsPendingToolbar from '../components/marketing/DailyDraftsPendingToolbar'
import {isDashboardB2B,quietCustomerIds,WORK_STAGES} from '../dashboardWorkbench'
import {fetchCustomerActivity} from '../customerActivityApi'
import DailyDraftReviewCard from '../components/marketing/DailyDraftReviewCard'
import DailyDraftsMasterChat from '../components/marketing/DailyDraftsMasterChat'
import { DailyDraftsProductLinks, DailyDraftsImages } from '../components/marketing/DailyDraftsAttachments'
import { DailyDraftsTopicControls, DailyDraftsMasterFields } from '../components/marketing/DailyDraftsComposer'
import DailyDraftsStandingRules from '../components/marketing/DailyDraftsStandingRules'
import DailyDraftsSentHistory from '../components/marketing/DailyDraftsSentHistory'
import DailyDraftsTargeting from '../components/marketing/DailyDraftsTargeting'
import { COOLDOWN_DAYS, TOPIC_COOLDOWN_DAYS, outreachDaysAgo as daysAgo, outreachBlocked } from '../outreachTiming.js'
import { useRole } from '../access'
import { asOcDate, formatOcDate, formatOcDateTime } from '../ocTime.js'
import { useEffect, useMemo, useRef, useState } from 'react'
import {
  collection, collectionGroup, doc, getDoc, getDocs, query, where,
  serverTimestamp, updateDoc,
} from 'firebase/firestore'
import { ref as storageRef, uploadBytes, getDownloadURL } from 'firebase/storage'
import { db, storage, authedUser } from '../firebase'
import { primaryContact, getCustomer, saveCustomer, CRM_CATEGORIES } from '../domain/customer'
import { normalizeContact, blockContactOutreach, promoteContactsToCustomers, linkContactToCustomer } from '../domain/marketingContact'
import {
  listPendingDrafts, listScheduledDrafts, listDraftsForTopic, listSentDrafts, listRecentDecisions,
  createDrafts, saveDraftEdits, markDraftReplied, skipDraft, deleteAllPending,
  appendMemoryConclusion,
} from '../domain/outreachDrafts'
import {
  listDraftMemoryRules, createDraftMemoryRule, approveDraftMemoryRule,
  rejectDraftMemoryRule, disableDraftMemoryRule, deleteDraftMemoryRule,
  updateDraftMemoryRuleText, MAX_ACTIVE_RULES,
} from '../domain/draftMemoryRules'
import { addInteraction } from '../domain/interactionLog'
import { listTopicTemplates, saveTopicTemplate, updateTopicTemplate, deleteTopicTemplate } from '../domain/outreachTopicTemplates'
import { draftFields, engagementWindow, greetingWarning, outreachHold, recentVisitor, reviewSnapshot } from '../dailyDraftReview.js'
import OutreachSafety from '../components/marketing/OutreachSafety'
import { screenOutreach, createExactDrafts, reviewDailyDraft, generateDrafts, draftTopic, sendPersonalEmail, discussDraft } from '../outreachApi'
import { isPublicVisible } from '../constants'
import { useDraftCustomers, useDraftProducts } from './useDraftDirectory'
import { loadDraftRangeProduct, loadBlogImages } from '../productSource'

// Daily Drafts re-engagement engine — compose ANY topic (a product, "news
// and update", "invite to the portal"), refine it with AI until it's right,
// THEN target and personalize per recipient. See PROJECT-PLAN.md V7.23/V8.0
// and the plan this shipped from for the design reasoning throughout this
// file — in particular: two phases (Compose, then Target & Generate) so
// fixing the pitch happens once, not per-draft; AI fit-scoring instead of a
// hand-built category map; no persistent "recommended pick" flag; trade-
// audience-only marketing_contacts; why "reply tracking" is a manual toggle,
// not detection (Resend can't see inbound replies — see resend-webhook.js);
// and why topic-based candidate exclusion checks the CRM Interaction Log,
// not just this app's own send history (see checkAlreadyContacted below).

const MAX_CANDIDATES = 60        // sent to fit-scoring; protects DeepSeek rate limits and function run time
const MAX_HISTORY_DECISIONS = 60 // how many recent sent/skipped drafts feed the historicalHints summary
const MAX_ATTACHED_IMAGES = 2

// Direct upload (not from a product gallery) — Compose-phase images and the
// per-draft fallback when a draft has no linked product to pick from. Same
// idiom as Campaigns.jsx's Unlayer image callback (storageRef/uploadBytes/
// getDownloadURL), new path daily_draft_images/ (see storage.rules).
async function uploadImage(file) {
  const path = `daily_draft_images/${Date.now()}_${file.name}`
  const sRef = storageRef(storage, path)
  await uploadBytes(sRef, file)
  return await getDownloadURL(sRef)
}

// customers/{id} -> a common "entity" shape, or null if ineligible outright
// (no email). Kept separate from contactToEntity so each source's own
// eligibility rules stay readable, rather than one filter function branching
// on source internally.
//
// Deliberately NOT filtered by crm_status — the owner's call (2026-08):
// Active customers still belong in the pool (a few quiet months even on an
// active account is worth a nudge, especially once real email visibility
// lands — see the PST-archive idea, still deferred), and Inactive ones are
// worth trying too unless their email is actually dead. The real "don't
// suggest this person" signal is the owner's own knowledge of who they're
// already talking to manually — that's what the blockOutreachUntil action
// on each draft card is for, not a status guess.
function customerToEntity(c) {
  // email_bounced/email_complained (resend-webhook.js, on a hard bounce or
  // spam complaint reported against this customer's tagged send) is exactly
  // the "actually dead"/"stop emailing them" exception the comment above
  // describes — everything else about an inactive account still gets
  // suggested, a confirmed-dead address or a spam complaint doesn't.
  if (outreachHold(c) || c.email_bounced || c.email_complained) return null
  const contact = primaryContact(c.contacts)
  const email = contact?.email?.trim().toLowerCase()
  if (!email) return null
  return {
    source: 'customer', id: c.id, name: c.company_name, contactName: contact.name || '', email,
    // Retail Customer segment (2026-08-22) — lets the audience filter below
    // separate WooCommerce retail buyers from B2B customers. Most EXISTING
    // B2B customers have never had this set (null, not explicitly 'b2b') —
    // the filter treats "b2b" as "not retail," never "customer_type==='b2b'
    // exactly," so it doesn't suddenly exclude the entire pre-existing
    // customer base the day this field appeared.
    customer_type: c.customer_type || null,
    crm_category: c.crm_category, crm_status: c.crm_status,
    notes: c.notes, erp_code: c.erp_code, country: c.country,
    // Draft Memory Layer (V8.9) — extended from marketing_contacts to
    // customers too (see domain/customer.js's updateCustomerAiSummary),
    // same field folded into buildCustomerContext() server-side.
    aiContextSummary: c.ai_context_summary || '',
    lastOutreachAt: c.lastOutreachAt, blockOutreachUntil: c.blockOutreachUntil,
    // Draft Daily WhatsApp channel support (2026-08-19) — snapshotted at
    // draft-creation time, same posture as name/email above (not a live
    // join). whatsapp is the older, unclassified single number (Case 5:
    // shown as a neutral "WhatsApp" action, never relabeled); personal/
    // business are separate opt-in fields the admin fills in only when
    // actually known (CustomerForm.jsx's ContactsEditor).
    primaryPhone: contact?.phone || '', whatsapp: contact?.whatsapp || '',
    whatsapp_personal: contact?.whatsapp_personal || '',
    whatsapp_business: contact?.whatsapp_business || '',
    // V8.1 email ingestion — a DeepSeek read of this customer's actual email
    // history (see refresh-email-summary.js), only present once an admin's
    // generated one from CustomerDetail.jsx. Only summary/recent_activity/
    // open_commitments travel to the edge function — generated_at is a
    // Firestore Timestamp, not JSON-serializable, and thread_count isn't
    // needed for a prompt.
    emailSummary: c.email_summary
      ? { summary: c.email_summary.summary, recent_activity: c.email_summary.recent_activity, open_commitments: c.email_summary.open_commitments }
      : null,
    // V8.2 WhatsApp ingestion — same shape/posture as emailSummary above,
    // generated on-demand from CustomerDetail.jsx's WhatsApp card (see
    // refresh-whatsapp-summary.js). Only present once an admin's generated
    // one. contactToEntity() below has its own equivalent as of V8.9 — see
    // its comment for why email ingestion still doesn't (that pipeline's
    // matching logic is customers-only, a bigger change than WhatsApp's).
    whatsappSummary: c.whatsapp_summary
      ? { summary: c.whatsapp_summary.summary, recent_activity: c.whatsapp_summary.recent_activity, open_commitments: c.whatsapp_summary.open_commitments }
      : null,
    // Alibaba Messages (V8.10) — same shape/posture as whatsappSummary
    // above, generated on-demand from CustomerDetail.jsx's Alibaba Messages
    // card (see refresh-alibaba-summary.js / alibabaSummaryApi.js). Only
    // present once an admin's generated one.
    alibabaSummary: c.alibaba_summary
      ? { summary: c.alibaba_summary.summary, recent_activity: c.alibaba_summary.recent_activity, open_commitments: c.alibaba_summary.open_commitments }
      : null,
  }
}

// marketing_contacts/{id} -> the same common shape. Trade-audience only (a
// personal "Hi, I'm Eddie" note is a strange fit for a retail/e-com buyer —
// agreed with the owner), subscribed+emailable (same suppression check
// domain/campaigns.js's eligibleContacts uses), and never a contact already
// linked to a customer record (possible_customer_match) — that person is
// already representable via their customer entity above, with real cooldown
// tracking; including them again here would double-message the same real
// inbox from two records with no shared suppression state.
function contactToEntity(c) {
  if (outreachHold(c) || c.source_import === 'wordpress_signup') return null
  if (c.status !== 'subscribed' || !c.emailable) return null
  if (!c.audiences.includes('trade')) return null
  if (c.possible_customer_match) return null
  const email = c.email?.trim().toLowerCase()
  if (!email) return null
  const name = [c.first_name, c.last_name].filter(Boolean).join(' ') || c.company || email
  const notes = [
    c.company && `Company: ${c.company}`,
    c.country && `Country: ${c.country}`,
    c.tags.length && `Tags: ${c.tags.join(', ')}`,
  ].filter(Boolean).join('. ')
  return {
    source: 'contact', id: c.id, name, email,
    crm_category: 'Marketing contact (trade lead, not yet a customer)', crm_status: 'Prospect',
    notes, erp_code: '', country: c.country,
    // Draft Memory Layer (V8.9) — admin-edited relationship summary (see
    // MarketingContacts.jsx's EditContactModal), folded into
    // buildCustomerContext() server-side so the AI actually knows what's
    // already been confirmed about this contact instead of guessing fresh
    // every generate. customers/ has no equivalent field yet — Phase 1 is
    // scoped to marketing_contacts, per the original ask.
    aiContextSummary: c.ai_context_summary || '',
    // V8.9 — WhatsApp summaries now reach marketing_contacts too (see
    // MarketingContacts.jsx's WhatsAppThreads "Generate/Refresh" and
    // whatsappSummaryApi.js's generateAndSaveWhatsappSummary), same shape as
    // customerToEntity's own whatsappSummary above. Only present once an
    // admin's actually generated one for this contact.
    whatsappSummary: c.whatsapp_summary
      ? { summary: c.whatsapp_summary.summary, recent_activity: c.whatsapp_summary.recent_activity, open_commitments: c.whatsapp_summary.open_commitments }
      : null,
    // Alibaba Messages (V8.10) — same shape as customerToEntity's own
    // alibabaSummary above (see MarketingContacts.jsx's AlibabaThreads
    // "Generate/Refresh" and alibabaSummaryApi.js's generateAndSaveAlibabaSummary).
    alibabaSummary: c.alibaba_summary
      ? { summary: c.alibaba_summary.summary, recent_activity: c.alibaba_summary.recent_activity, open_commitments: c.alibaba_summary.open_commitments }
      : null,
    // Email ingestion (V8.9) — now reaches marketing_contacts too (see
    // email-sync/common.py's load_marketing_contact_index), same shape as
    // customerToEntity's own emailSummary above.
    emailSummary: c.email_summary
      ? { summary: c.email_summary.summary, recent_activity: c.email_summary.recent_activity, open_commitments: c.email_summary.open_commitments }
      : null,
    lastOutreachAt: c.lastOutreachAt, blockOutreachUntil: c.blockOutreachUntil,
    // marketing_contacts has only one scalar phone field (no personal/
    // business split — see domain/marketingContact.js) — a phone-sourced
    // lead (findOrCreateLeadByPhone) IS a WhatsApp number, but with no
    // account classification, so it's neutral/unclassified here too.
    whatsapp: c.phone || '',
    whatsapp_personal: '',
    whatsapp_business: '',
  }
}

// Shared filter/dedupe/sort over the merged customer+contact entity pool.
// Excludes and dedupes by EMAIL, not just id — this CRM has known duplicate
// customer records for the same company, and a contact can independently
// share an email with a not-yet-linked customer record; either way the same
// real inbox must only get one draft. Customers are processed first (richer
// context — CRM notes, ERP history), so a same-email overlap with an
// unlinked contact resolves in the customer's favor.
function eligibleCandidates(entities, excludedIds, excludedEmails, holds) {
  const now = Date.now()
  const seenEmails = new Set()
  const pool = entities.filter(e => {
    if (!e) return false
    const reasons = []
    if (outreachBlocked(e.blockOutreachUntil, now)) reasons.push('Outreach paused')
    if (daysAgo(e.lastOutreachAt, now) < COOLDOWN_DAYS) reasons.push(COOLDOWN_DAYS+'-day outreach cooldown')
    if (excludedIds.has(e.id) || excludedEmails.has(e.email)) reasons.push('Address on hold or already contacted or drafted for this topic')
    if (reasons.length) {
      holds.push({id:e.id,email:e.email,source:e.source,name:e.name,gate:'red',gateReasons:reasons})
      return false
    }
    if (seenEmails.has(e.email)) return false
    seenEmails.add(e.email)
    return true
  })
  // never-contacted (Infinity) sorts first — but Array.sort is stable, and
  // customers are concatenated before contacts (see caller), so a plain
  // recency sort left every tie (very common: 108 never-contacted customers
  // alone, already over MAX_CANDIDATES) in source order. With more
  // never-contacted customers than MAX_CANDIDATES, marketing_contacts could
  // mathematically never reach the slice below regardless of how many were
  // eligible — confirmed live 2026-08-12, the owner had never once seen a
  // contact-sourced draft. Random tiebreaker so ties don't systematically
  // favor whichever source happened to be concatenated first.
  pool.sort((a, b) => daysAgo(b.lastOutreachAt) - daysAgo(a.lastOutreachAt) || Math.random() - 0.5)
  return pool.map(e => ({
    id: e.id, name: e.name, email: e.email, source: e.source, contactName: e.contactName || '',
    portalStatus: e.portalStatus || 'none', lastLoginAt: e.lastLoginAt || null,
    crm_category: e.crm_category, crm_status: e.crm_status, notes: e.notes, erp_code: e.erp_code,
    whatsappSummary:e.whatsappSummary, alibabaSummary:e.alibabaSummary, aiContextSummary:e.aiContextSummary,
    country: e.country, emailSummary: e.emailSummary || null,
    // Carried through so handleGenerate's post-generation re-attach step
    // (joins the AI's response back to `candidates` by id) has real values
    // to read. Without these three, that join always re-attached `undefined`
    // — found 2026-08-22: the WhatsApp quick-access chips in the review card
    // never appeared for ANY draft, customer or lead, because this trimmed
    // object was the only copy of the candidate the re-attach step could see,
    // and it never carried whatsapp data in the first place.
    primaryPhone: e.primaryPhone, whatsapp: e.whatsapp, whatsapp_personal: e.whatsapp_personal, whatsapp_business: e.whatsapp_business,
  }))
}

// A short plain-text summary of recent sent/skipped decisions, folded into
// the fit-score prompt (generate-outreach-drafts.js) as soft guidance. This
// is prompt-engineering, not fine-tuning — DeepSeek has no memory or
// training hook here; each run is still stateless, it's just told what
// happened recently.
function summarizeHistory(decisions) {
  if (!decisions.length) return ''
  const sent = decisions.filter(d => d.status === 'sent').length
  const skipped = decisions.filter(d => d.status === 'skipped')
  const reasonCounts = new Map()
  for (const d of skipped) {
    const r = (d.skipReason || '').trim()
    if (!r) continue
    reasonCounts.set(r, (reasonCounts.get(r) || 0) + 1)
  }
  const topReasons = [...reasonCounts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5)
  const parts = [`Of the last ${decisions.length} reviewed drafts: ${sent} were sent, ${skipped.length} were skipped.`]
  if (topReasons.length) {
    parts.push('Common skip reasons: ' + topReasons.map(([r, n]) => `"${r}" (${n}x)`).join(', ') + '.')
  }
  return parts.join(' ')
}

// Writes one entry to the CRM Interaction Log (domain/interactionLog.js —
// customers/{id}/enquiries, or as of V8.9 marketing_contacts/{id}/enquiries
// too, same shape either way). This used to be customers-only, inlined here
// (marketing_contacts logged to app_notes instead — a flat string, not a
// structured log). The owner asked directly for auto-logged interactions on
// contacts as well, so every call site below now logs to whichever
// collection the draft's source actually is.
//
// `productInterest` tags what this was ABOUT (a topic label or product
// name) — it's what checkAlreadyContacted() below queries on, so every
// send/reply MUST carry it or de-duplication silently stops working for
// future runs. Same requirement now applies to contact-sourced drafts too,
// which is also what makes them visible to that check for the first time.
function logInteraction(source, id, { description, channel, productInterest }) {
  return addInteraction(source === 'contact' ? 'marketing_contacts' : 'customers', id, { description, channel, productInterest })
}

async function appendNote(collectionName, id, field, text) {
  const snap = await getDoc(doc(db, collectionName, id))
  const existing = snap.exists() ? (snap.data()[field] || '') : ''
  await updateDoc(doc(db, collectionName, id), {
    [field]: [existing, text].filter(Boolean).join('\n'), updatedAt: serverTimestamp(),
  })
}

// "Don't keep re-inviting someone I already told" — checks the CRM
// Interaction Log (the actual complete history: manually logged entries,
// entries from before this feature existed, everything — not just what this
// app itself has sent) for a prior entry about this exact topicLabel, across
// EVERY customer AND marketing_contacts lead at once via a single
// collection-group query — as of V8.9, marketing_contacts/{id}/enquiries is
// the same subcollection name, so this needed no code change to start
// covering contacts too (it previously only ever matched customers/, since
// contacts had nowhere to log an entry at all). Requires firestore.rules'
// top-level `enquiries` wildcard rule AND the collection-group field index
// enabled in the Firebase console — if either isn't set up yet this throws,
// so the caller treats a failure as "couldn't check, proceeding without
// this filter" rather than crashing the whole generate.
// Returns Map<id, dateString> (most recent contact date per person, customer or contact id alike).
async function checkAlreadyContacted(topicLabel) {
  const snap = await getDocs(query(collectionGroup(db, 'enquiries'), where('product_interest', 'array-contains', topicLabel)))
  const map = new Map()
  snap.forEach(docSnap => {
    const customerId = docSnap.ref.parent.parent?.id
    if (!customerId) return
    const data = docSnap.data()
    const ts = data.date?.toMillis?.() ?? 0
    const prev = map.get(customerId)
    if (!prev || ts > prev.ts) {
      map.set(customerId, { ts, dateStr: formatOcDate(data.date?.toDate?.(), {}) || 'previously' })
    }
  })
  return map
}

// Check only engagement matches. A migrated lead keeps its own log, so
// include the previous roots. Never fall back to everyone on a failed read.
async function withoutNewInteractions(entities, sent, customers) {
  const matches = engagementWindow(sent)
  const byId = new Map(customers.map(c => [c.id, c]))
  const result = []
  for (const entity of entities) {
    const prior = matches.get(entity?.email)
    if (!prior || ![prior.personId, prior.customerId].includes(entity.id)) continue
    const roots = entity.source === 'customer'
      ? [['customers', entity.id], ...(byId.get(entity.id)?.linked_marketing_contact_ids || []).map(id => ['marketing_contacts', id])]
      : [['marketing_contacts', entity.id]]
    const sentAt = asOcDate(prior.sentAt)
    const logs = await Promise.all(roots.map(([source, id]) =>
      getDocs(query(collection(db, source, id, 'enquiries'), where('date', '>', sentAt)))))
    // Older Send wrote the interaction a moment after the sent timestamp.
    const ownLog = 'Sent Daily Drafts outreach email — ' + prior.draftSubject + '\n\n' + prior.draftBody
    if (logs.some(log => log.docs.some(doc => {
      const row = doc.data()
      return !(row.channel === 'Email' && row.description === ownLog && asOcDate(row.date) - sentAt < 60000)
    }))) continue
    result.push(entity)
  }
  return result
}

// Matches CustomerDetail.jsx's Compose Message channel list (which already
// distinguishes WhatsApp Business from Personal WhatsApp) plus WeChat, which
// exists nowhere in this app's channel enums yet despite being a real
// channel the owner uses.
const REPLY_CHANNELS = ['Personal WhatsApp', 'WhatsApp Business', 'WeChat', 'Alibaba', 'Email']


async function loadTradeContacts() {
  const snapshot = await getDocs(query(collection(db, 'marketing_contacts'), where('audiences', 'array-contains', 'trade')))
  return snapshot.docs.map(doc => ({ ...doc.data(), id: doc.id }))
}

export default function DailyDrafts({initialContactMode='all'}) {
  const canPickExact = useRole() === 'admin'
  // ── Compose phase ──────────────────────────────────────────────────────
  const [topic, setTopic] = useState('')
  const [topicTemplates, setTopicTemplates] = useState([])
  const [selectedTemplateId, setSelectedTemplateId] = useState('')
  useEffect(() => { listTopicTemplates().then(setTopicTemplates).catch(() => {}) }, [])
  const [masterSubject, setMasterSubject] = useState('')
  const [masterBody, setMasterBody] = useState('')
  const [drafting, setDrafting] = useState(false)
  const [masterImageUrls, setMasterImageUrls] = useState([])
  const [masterUploading, setMasterUploading] = useState(false)
  const [masterLinks, setMasterLinks] = useState([]) // [{ title, url }, ...] — pasted in manually
  const [masterLinkFormOpen, setMasterLinkFormOpen] = useState(false)
  const [masterLinkUrl, setMasterLinkUrl] = useState('')
  const [masterLinkTitle, setMasterLinkTitle] = useState('')

  // Refine-with-AI chat on the MASTER message — same discuss-outreach-draft.js
  // endpoint the per-draft chat uses, called with customerContext: '' since
  // no candidate is chosen yet at this stage.
  const [masterChatOpen, setMasterChatOpen] = useState(false)
  const [masterChatHistory, setMasterChatHistory] = useState([])
  const [masterChatInput, setMasterChatInput] = useState('')
  const [masterChatBusy, setMasterChatBusy] = useState(false)

  // Optional: link a product just to unlock its photo gallery. NOT required
  // to compose a topic — most topics (news/update, portal invite) have no
  // product at all.
  const [linkedProduct, setLinkedProduct] = useState(null)
  const [linkProductOpen, setLinkProductOpen] = useState(false)
  const [linkProductQuery, setLinkProductQuery] = useState('')
  const [photoGallery, setPhotoGallery] = useState(null)
  const [autoPhotos, setAutoPhotos] = useState(true)
  const loadingPhotos = !!linkedProduct && photoGallery?.product !== linkedProduct
  const linkedProductImages = linkedProduct && !loadingPhotos ? photoGallery.images : []

  // ── Target & Generate phase ────────────────────────────────────────────
  const [targetingNote, setTargetingNote] = useState('')
  const [contactMode,setContactMode]=useState(initialContactMode==='quiet90'?'quiet90':'all')
  const [contactReview,setContactReview]=useState('')
  // Retail Customer segment (2026-08-22) — a hard pre-filter on the
  // candidate pool, not just a hint in targetingNote (which the AI can
  // ignore/misread). Defaults to 'b2b': Daily Drafts has always been a
  // trade-outreach tool, and the bulk WooCommerce sync just added a lot of
  // retail customers that would otherwise silently flood the candidate pool
  // for a personal "Hi, I'm Eddie" style note that doesn't fit them at all.
  const [audienceFilter, setAudienceFilter] = useState('b2b') // 'b2b' | 'retail' | 'all'
  const [categoryFilter, setCategoryFilter] = useState([]) // crm_category[] — empty = all, only meaningful for 'b2b'
  const [includeAlreadyContacted, setIncludeAlreadyContacted] = useState(false)
  const [generating, setGenerating] = useState(false)

  // ── Review (Pending / Sent) ─────────────────────────────────────────────
  const [drafts, setDrafts] = useState([])
  const [scheduledDrafts, setScheduledDrafts] = useState([])
  const [sentDrafts, setSentDrafts] = useState([])
  const [loading, setLoading] = useState(true)
  const [busyId, setBusyId] = useState(null)
  const [error, setError] = useState('')
  const [edits, setEdits] = useState({}) // draftId -> { subject, body, imageUrls, links }
  const latestEdits = useRef({})
  const savedCopies = useRef(new Map())
  const writes = useRef(new Map())
  const [saving, setSaving] = useState({})
  const [reviewErrors, setReviewErrors] = useState({})
  const [approving, setApproving] = useState({})
  const [sendTimes, setSendTimes] = useState({})
  // draftId of the test send that just completed — a brief inline confirmation
  // ("Sent to you@..."), not persisted anywhere (a test send is deliberately
  // invisible to Firestore/engagement tracking, see handleSendTest below).
  const [testSentId, setTestSentId] = useState(null)

  // Per-draft "discuss with AI" chat — working scratch, not persisted to
  // Firestore (see discuss-outreach-draft.js's header comment).
  const [chatOpenId, setChatOpenId] = useState(null)
  const [chatHistory, setChatHistory] = useState({}) // draftId -> [{role, content}]
  const [chatInput, setChatInput] = useState({}) // draftId -> string
  const [chatBusy, setChatBusy] = useState(null)

  // Bulk rewrite — owner's own request (2026-08-13): the same correction
  // ("wrong sign-off", "too long", "wrong angle") often applies to several
  // drafts at once, and doing it one chat at a time is slow. Reuses the
  // SAME discuss-outreach-draft.js call the per-draft chat uses (one call
  // per draft, sequentially — a real DeepSeek round trip each time, and
  // avoids racing rate limits the same way the WhatsApp bulk-summary scan
  // does), just fired once per pending draft with no prior history. Never
  // touches sent/skipped drafts — only whatever's still in `drafts`.
  const [bulkRewriteOpen, setBulkRewriteOpen] = useState(false)
  const [bulkRewriteInput, setBulkRewriteInput] = useState('')
  const [bulkRewriteBusy, setBulkRewriteBusy] = useState(false)
  const [bulkRewriteProgress, setBulkRewriteProgress] = useState(null) // { done, total }
  const [bulkRewriteError, setBulkRewriteError] = useState('')

  // Add a lead to Customers — owner's own request (2026-08-13): reviewing a
  // 'contact' (Lead) draft is often the moment worth acting on ("this is a
  // real prospect, get them into the CRM properly") rather than waiting to
  // do it separately from Marketing Contacts later. Two paths: promote the
  // lead into a brand-new customers/ record (reuses promoteContactsToCustomers,
  // same as Marketing Contacts' own bulk-promote action), or append them as
  // an extra contact on an EXISTING customer (e.g. a second person at a
  // company already in the CRM) — a plain customers/{id}.contacts[] write,
  // same shape ContactsEditor (CustomerForm.jsx) produces. Either way,
  // linkContactToCustomer marks the lead as matched, so it naturally drops
  // out of future Daily Drafts batches (contactToEntity already excludes
  // any contact with possible_customer_match set — see its own comment).
  const [addCustomerOpenId, setAddCustomerOpenId] = useState(null)
  const [addCustomerMode, setAddCustomerMode] = useState('new') // 'new' | 'existing'
  const [addCustomerPickId, setAddCustomerPickId] = useState('')
  const [addCustomerBusy, setAddCustomerBusy] = useState(false)
  const [addCustomerError, setAddCustomerError] = useState('')
  const [addCustomerDone, setAddCustomerDone] = useState({}) // draftId -> confirmation message
  // Draft Daily WhatsApp channel support (2026-08-19) — opening a wa.me link
  // is a manual action, never auto-logged; whatsappOpened just reveals the
  // "Log WhatsApp outreach" button once Eddie has actually clicked one, and
  // whatsappLogged prevents a repeat click from writing a duplicate
  // interaction (mirrors addCustomerDone's confirmation-state pattern).
  const [whatsappOpened, setWhatsappOpened] = useState({}) // draftId -> last channel opened ('personal'|'business'|'unknown')
  const [whatsappLogged, setWhatsappLogged] = useState({}) // draftId -> true once logged
  const directory = useDraftCustomers(drafts.length > 0 || contactMode === 'exact')
  const { customers: pickerCustomers, error: pickerCustomersError } = directory
  const catalogue = useDraftProducts(linkProductOpen)
  const { products } = catalogue

  // Draft Memory Layer (V8.9) — global writing rules, loaded once (small,
  // admin-curated list) and re-fetched after any approve/disable/delete so
  // the panel and the next prompt call both see the current state. Only
  // 'active' rules are ever sent to a prompt — see activeRuleTexts below.
  const [memoryRules, setMemoryRules] = useState([])
  const [memoryPanelOpen, setMemoryPanelOpen] = useState(false)
  const [memoryRuleBusy, setMemoryRuleBusy] = useState(null)
  const [newRuleText, setNewRuleText] = useState('')
  const [editingRuleId, setEditingRuleId] = useState(null)
  const [editingRuleText, setEditingRuleText] = useState('')
  function reloadMemoryRules() {
    listDraftMemoryRules().then(setMemoryRules).catch(() => {}) // never blocks the page
  }
  useEffect(() => { reloadMemoryRules() }, [])
  const activeRuleTexts = useMemo(() => memoryRules.filter(r => r.status === 'active').map(r => r.text), [memoryRules])
  const pendingRules = useMemo(() => memoryRules.filter(r => r.status === 'pending'), [memoryRules])
  const activeRules = useMemo(() => memoryRules.filter(r => r.status === 'active'), [memoryRules])

  // "Remember this rule" — the ONLY way a rule enters draft_memory_rules
  // (see domain/draftMemoryRules.js). Always lands as 'pending': it does not
  // steer any draft until approved in the review panel below, even though
  // Eddie already confirmed it here — a second, deliberate step before
  // something reshapes every future draft.
  async function handleRememberRule(text) {
    const clean = text.trim()
    if (!clean) return
    try {
      const user = await authedUser()
      await createDraftMemoryRule({ text: clean, source: 'confirmed', createdBy: user?.uid })
      reloadMemoryRules()
      setMemoryPanelOpen(true)
    } catch (e) {
      setError(e.message || 'Could not save that rule.')
    }
  }

  async function handleApproveRule(id) {
    setMemoryRuleBusy(id)
    try {
      const user = await authedUser()
      await approveDraftMemoryRule(id, user?.uid)
      reloadMemoryRules()
    } catch (e) {
      setError(e.message || 'Could not approve that rule.')
    } finally {
      setMemoryRuleBusy(null)
    }
  }
  async function handleRejectRule(id) {
    setMemoryRuleBusy(id)
    try {
      const user = await authedUser()
      await rejectDraftMemoryRule(id, user?.uid)
      reloadMemoryRules()
    } finally {
      setMemoryRuleBusy(null)
    }
  }
  async function handleDisableRule(id) {
    setMemoryRuleBusy(id)
    try { await disableDraftMemoryRule(id); reloadMemoryRules() }
    finally { setMemoryRuleBusy(null) }
  }
  async function handleDeleteRule(id) {
    if (!window.confirm('Delete this rule permanently?')) return
    setMemoryRuleBusy(id)
    try { await deleteDraftMemoryRule(id); reloadMemoryRules() }
    finally { setMemoryRuleBusy(null) }
  }
  async function handleSaveRuleEdit(id) {
    try {
      await updateDraftMemoryRuleText(id, editingRuleText)
      setEditingRuleId(null)
      reloadMemoryRules()
    } catch (e) {
      setError(e.message || 'Could not save that edit.')
    }
  }
  async function handleAddRuleDirect() {
    const clean = newRuleText.trim()
    if (!clean) return
    try {
      const user = await authedUser()
      await createDraftMemoryRule({ text: clean, source: 'admin', createdBy: user?.uid })
      setNewRuleText('')
      reloadMemoryRules()
    } catch (e) {
      setError(e.message || 'Could not save that rule.')
    }
  }

  function openAddCustomer(d) {
    setAddCustomerOpenId(addCustomerOpenId === d.id ? null : d.id)
    setAddCustomerMode('new'); setAddCustomerPickId(''); setAddCustomerError('')
  }

  async function handleCreateNewCustomer(d) {
    setAddCustomerBusy(true); setAddCustomerError('')
    try {
      const snap = await getDoc(doc(db, 'marketing_contacts', d.customerId))
      if (!snap.exists()) throw new Error('This lead record no longer exists.')
      const lead = normalizeContact(snap.id, snap.data())
      if (lead.possible_customer_match) throw new Error('This lead is already linked to a customer.')
      const { created, skipped } = await promoteContactsToCustomers([lead])
      if (skipped.length || !created.length) throw new Error('Could not create a customer for this lead.')
      const msg = `Added as a new customer: ${created[0].companyName}` +
        (created[0].historyWarning ? ' (notes/WhatsApp history may not have fully carried over — check the Interaction Log)' : '')
      setAddCustomerDone(prev => ({ ...prev, [d.id]: msg }))
      setAddCustomerOpenId(null)
      await directory.refresh()
    } catch (e) {
      setAddCustomerError(e.message || 'Could not create the customer.')
    } finally {
      setAddCustomerBusy(false)
    }
  }

  async function handleAddAsContact(d) {
    if (!addCustomerPickId) { setAddCustomerError('Pick a customer first.'); return }
    setAddCustomerBusy(true); setAddCustomerError('')
    try {
      const leadSnap = await getDoc(doc(db, 'marketing_contacts', d.customerId))
      if (!leadSnap.exists()) throw new Error('This lead record no longer exists.')
      const lead = normalizeContact(leadSnap.id, leadSnap.data())
      if (lead.possible_customer_match) throw new Error('This lead is already linked to a customer.')
      const customer = await getCustomer(addCustomerPickId)
      if (!customer) throw new Error('That customer no longer exists.')
      const newContact = {
        name: [lead.first_name, lead.last_name].filter(Boolean).join(' ') || lead.company || lead.email,
        email: lead.email,
        phone: lead.phone,
        is_primary: false,
      }
      const res = await saveCustomer(addCustomerPickId, { ...customer, contacts: [...customer.contacts, newContact] })
      if (!res.ok) throw new Error(res.result.errors?.[0]?.message || 'Could not save that contact.')
      const { historyWarning } = await linkContactToCustomer(d.customerId, addCustomerPickId, customer.company_name)
      const msg = `Added as a contact on ${customer.company_name}` +
        (historyWarning ? ' (notes/WhatsApp history may not have fully carried over — check the Interaction Log)' : '')
      setAddCustomerDone(prev => ({ ...prev, [d.id]: msg }))
      setAddCustomerOpenId(null)
    } catch (e) {
      setAddCustomerError(e.message || 'Could not add this contact.')
    } finally {
      setAddCustomerBusy(false)
    }
  }

  // Per-draft attachment editing — separate from the compose-phase default.
  // Each draft's photos/links can be added to or removed from independently.
  const [productImagesCache, setProductImagesCache] = useState({}) // "source:productId" -> images[]
  const [photoPickerOpenId, setPhotoPickerOpenId] = useState(null)
  const [linkFormOpenId, setLinkFormOpenId] = useState(null)
  const [draftLinkUrl, setDraftLinkUrl] = useState({}) // draftId -> string
  const [draftLinkTitle, setDraftLinkTitle] = useState({}) // draftId -> string
  const [uploading, setUploading] = useState({})

  // "Log a reply" mini-form on Sent cards — channel + optionally the pasted
  // reply text, since replies mostly land on WhatsApp/WeChat/Alibaba, not
  // this app's inbox (see handleLogReply).
  const [replyFormOpenId, setReplyFormOpenId] = useState(null)
  const [replyChannel, setReplyChannel] = useState({}) // draftId -> string
  const [replyText, setReplyText] = useState({}) // draftId -> string

  useEffect(() => {
    reload()
    reloadSent()
  }, [])

  // Ignore late gallery responses after unlinking or switching products.
  useEffect(() => {
    let current = true
    setPhotoGallery(null)
    if (!linkedProduct) return
    loadBlogImages(linkedProduct.source, linkedProduct).then(imgs => {
      if (current) setPhotoGallery({ product: linkedProduct, images: imgs.filter(isPublicVisible) })
    }).catch(() => {
      if (current) {
        setPhotoGallery({ product: linkedProduct, images: [] })
        setError('Could not load product photos. Unlink and select the product again.')
      }
    })
    return () => { current = false }
  }, [linkedProduct])

  const filteredLinkProducts = useMemo(() => {
    const q = linkProductQuery.trim().toLowerCase()
    if (!q) return products.slice(0, 50)
    return products.filter(p => (p.name || '').toLowerCase().includes(q)).slice(0, 50)
  }, [products, linkProductQuery])

  function toggleMasterImage(url) {
    setMasterImageUrls(prev =>
      prev.includes(url) ? prev.filter(u => u !== url) : prev.length < MAX_ATTACHED_IMAGES ? [...prev, url] : prev
    )
  }

  async function handleMasterUpload(file) {
    if (!file || masterImageUrls.length >= MAX_ATTACHED_IMAGES) return
    setMasterUploading(true); setError('')
    try {
      const url = await uploadImage(file)
      setMasterImageUrls(prev => [...prev, url])
    } catch (e) {
      setError(e.message || 'Upload failed.')
    } finally {
      setMasterUploading(false)
    }
  }

  function handleSelectTopicTemplate(id) {
    setSelectedTemplateId(id)
    const t = topicTemplates.find(t => t.id === id)
    if (t) setTopic(t.text)
  }

  async function handleSaveTopicTemplate() {
    if (!topic.trim()) return
    const existing = topicTemplates.find(t => t.id === selectedTemplateId)
    const name = window.prompt('Save this topic as:', existing?.name || topic.trim().slice(0, 40))
    if (!name?.trim()) return
    try {
      if (existing) {
        await updateTopicTemplate(existing.id, { name: name.trim(), text: topic.trim() })
        setTopicTemplates(prev => prev.map(t => t.id === existing.id ? { ...t, name: name.trim(), text: topic.trim() } : t))
      } else {
        const id = await saveTopicTemplate({ name: name.trim(), text: topic.trim() })
        setTopicTemplates(prev => [{ id, name: name.trim(), text: topic.trim() }, ...prev])
        setSelectedTemplateId(id)
      }
    } catch (e) {
      setError(e.message || 'Could not save that template.')
    }
  }

  async function handleDeleteTopicTemplate() {
    const existing = topicTemplates.find(t => t.id === selectedTemplateId)
    if (!existing) return
    if (!window.confirm(`Delete the "${existing.name}" template? This cannot be undone.`)) return
    try {
      await deleteTopicTemplate(existing.id)
      setTopicTemplates(prev => prev.filter(t => t.id !== existing.id))
      setSelectedTemplateId('')
    } catch (e) {
      setError(e.message || 'Could not delete that template.')
    }
  }

  async function handleDraftTopic() {
    if (!topic.trim()) return
    setDrafting(true); setError('')
    try {
      const result = await draftTopic(topic.trim(), { globalRules: activeRuleTexts })
      setMasterSubject(result.subject)
      setMasterBody(result.body)
      setMasterChatHistory([])
    } catch (e) {
      setError(e.message || 'Could not draft a starting message.')
    } finally {
      setDrafting(false)
    }
  }

  async function handleMasterChatSend() {
    const message = masterChatInput.trim()
    if (!message) return
    setMasterChatBusy(true); setError('')
    try {
      const result = await discussDraft({
        productContext: topic.trim() || linkedProduct?.name || '',
        customerContext: '',
        draftSubject: masterSubject,
        draftBody: masterBody,
        history: masterChatHistory,
        message,
        memory: { globalRules: activeRuleTexts },
      })
      setMasterChatHistory(prev => [...prev, { role: 'user', content: message }, { role: 'assistant', content: result.reply }])
      setMasterChatInput('')
      if (result.subject) setMasterSubject(result.subject)
      if (result.body) setMasterBody(result.body)
    } catch (e) {
      setError(e.message || 'Chat failed.')
    } finally {
      setMasterChatBusy(false)
    }
  }

  function applyMasterLink() {
    const url = masterLinkUrl.trim()
    if (!url) return
    setMasterLinks(prev => [...prev, { title: masterLinkTitle.trim() || url, url }])
    setMasterLinkUrl(''); setMasterLinkTitle(''); setMasterLinkFormOpen(false)
  }
  function removeMasterLink(url) {
    setMasterLinks(prev => prev.filter(l => l.url !== url))
  }

  const [gates,setGates] = useState({})
  const [screenedHolds,setScreenedHolds] = useState([])
  const [batchBusy,setBatchBusy] = useState(false)
  const [batchMessage,setBatchMessage] = useState('')
  const batchLock = useRef(false)
  const screenRevision = useRef(0)
  const manual = drafts.filter(d=>!d.reviewDate && whatsappMode(d,gates[d.id]))
  const green = drafts.filter(d=>!d.reviewDate && gates[d.id]?.gate==='green' && !whatsappMode(d,gates[d.id]))
  const dated = drafts.filter(d=>d.reviewDate).sort((a,b)=>a.reviewDate.localeCompare(b.reviewDate))
  const heldByAddress = new Map(screenedHolds.map(row=>[row.email,row]))
  for (const d of drafts) {
    if (gates[d.id]?.gate==='green') heldByAddress.delete(d.customerEmail)
    else if (gates[d.id]) heldByAddress.set(d.customerEmail,{
      id:d.customerId, source:d.source, name:d.customerName, email:d.customerEmail,...gates[d.id],
    })
  }
  const batchDisabled = !!(batchBusy || generating || busyId || chatBusy || bulkRewriteBusy ||
    [saving,approving,uploading].some(map=>Object.values(map).some(Boolean)))

  async function reload() {
    const revision = ++screenRevision.current
    setLoading(true)
    setGates({})
    try {
      const [pending,scheduled]=await Promise.all([listPendingDrafts(),listScheduledDrafts()])
      if (revision!==screenRevision.current) return
      setDrafts(pending)
      setScheduledDrafts(scheduled)
      const recipients=pending.map(d=>({id:d.customerId,email:d.customerEmail,source:d.source || 'customer'}))
      const checks=await screenOutreach(recipients)
      if (revision===screenRevision.current) setGates(Object.fromEntries(pending.map((d,i)=>[d.id,checks[i]])))
    } catch(e) {
      if (revision===screenRevision.current) setError(e.message || 'Could not verify pending drafts.')
    } finally {
      if (revision===screenRevision.current) setLoading(false)
    }
  }

  async function approveGreen() {
    if (batchLock.current || batchDisabled || !green.length) return
    batchLock.current=true
    setBatchBusy(true)
    let queued=0
    try {
      for (const d of green) {
        setBatchMessage('Checking and queueing '+d.customerName+'…')
        if (await handleSend(d,'schedule')) queued++
      }
      setBatchMessage(queued+' queued. '+(green.length-queued)+' not confirmed. Check pending and scheduled drafts before retrying.')
      if (queued!==green.length) await reload()
    } finally {
      setBatchBusy(false)
      batchLock.current=false
    }
  }

  function reloadSent() {
    listSentDrafts().then(setSentDrafts).catch(() => {}) // engagement/sent history is a nicety — never blocks the page
  }

  function resetCompose() {
    setAutoPhotos(true)
    setTopic(''); setMasterSubject(''); setMasterBody(''); setMasterChatHistory([]); setMasterChatOpen(false)
    setMasterImageUrls([]); setMasterLinks([]); setMasterLinkFormOpen(false); setMasterLinkUrl(''); setMasterLinkTitle('')
    setLinkedProduct(null); setLinkProductQuery(''); setLinkProductOpen(false)
    setTargetingNote(''); setIncludeAlreadyContacted(false)
  }

  async function handleCreateSelectedDrafts(recipients, reviewDate) {
    if (!canPickExact || !masterSubject.trim() || !masterBody.trim()) throw new Error('Draft and approve a message first.')
    setGenerating(true)
    try {
      const results = await createExactDrafts({
        reviewDate,
        recipients,
        master: { subject: masterSubject, body: masterBody },
        topicLabel: (topic.trim() || linkedProduct?.name || masterSubject).slice(0, 200),
        productId: linkedProduct?.id,
        productName: linkedProduct?.name,
        productSource: linkedProduct?.source,
        imageUrls: masterImageUrls,
        links: [...masterLinks, ...photoLinks],
      })
      if (results.some(row => row.status === 'created')) reload()
      return results
    } finally {
      setGenerating(false)
    }
  }

  async function handleGenerate() {
    if (!masterSubject.trim() || !masterBody.trim()) { setError('Draft and approve a message first.'); return }
    const topicLabel = (topic.trim() || linkedProduct?.name || masterSubject).slice(0, 200)
    setGenerating(true); setError(''); setScreenedHolds([]); setBatchMessage('')
    try {
      const [customers, contactDocs, existingDrafts, recentDecisions] = await Promise.all([
        directory.refresh(),
        getDocs(collection(db, 'marketing_contacts')),
        listDraftsForTopic(topicLabel),
        listRecentDecisions(MAX_HISTORY_DECISIONS),
      ])
      // A failed or superseded read is not an empty directory. Without it
      // we cannot screen leads against held customers' email addresses.
      if (customers === null) return
      const contacts = contactDocs.docs.map(d => normalizeContact(d.id, d.data()))

      // Exclude anyone already sitting in pending_review for this topic
      // outright (regenerating must never duplicate an unreviewed draft), and
      // anyone sent this topic within the cooldown window. Excluded by both
      // id and email — see eligibleCandidates' comment on duplicate records.
      const alreadyDrafted = existingDrafts.filter(d =>
        ['pending_review','scheduled'].includes(d.status) || (['sent','sent_whatsapp'].includes(d.status) && daysAgo(d.sentAt) < TOPIC_COOLDOWN_DAYS)
      )
      const excludedIds = new Set(alreadyDrafted.map(d => d.customerId))
      const excludedEmails = new Set(alreadyDrafted.map(d => (d.customerEmail || '').trim().toLowerCase()).filter(Boolean))

      // A duplicate lead at a held company's address must not slip back in
      // after the primary customer was filtered out.
      for (const row of [...customers, ...contacts]) {
        if (!outreachHold(row)) continue
        for (const email of [row.email, row.contact_email, ...(row.contact_emails || []), ...(row.contacts || []).map(c => c.email)]) {
          if (email) excludedEmails.add(email.trim().toLowerCase())
        }
      }

      const alreadyContactedMap = await checkAlreadyContacted(topicLabel)
      if (!includeAlreadyContacted) {
        for (const customerId of alreadyContactedMap.keys()) excludedIds.add(customerId)
      }

      // Audience filter (2026-08-22) — a hard pre-filter, applied before
      // eligibility/cooldown checks so it can never be second-guessed by the
      // AI. contactToEntity() only ever returns 'trade' marketing_contacts
      // leads (retail leads are already excluded upstream) — there is no
      // such thing as a "retail contact" in this pool, so the retail
      // audience is customer-sourced only.
      const { customers: portals } = await reviewDailyDraft({ action: 'portal' })
      if (!portals || typeof portals !== 'object') throw Error('Portal history unavailable. Try again.')
      let sourceCustomers=customers
      if (contactMode === 'visitors') {
        const activity = await fetchCustomerActivity()
        const history = new Map(activity.customers.map(row => [row.customerId, row]))
        const now = Date.now()
        sourceCustomers = customers.filter(c => isDashboardB2B(c) && recentVisitor(portals[c.id], history.get(c.id), now))
      }
      if(contactMode==='quiet90'){
        setContactReview('')
        const activity=await fetchCustomerActivity()
        const quiet=quietCustomerIds(activity.customers)
        sourceCustomers=customers.filter(c=>isDashboardB2B(c)&&quiet.has(c.id))
        setContactReview(`${sourceCustomers.length} B2B customers have no recorded contact in 90 days. Unknown or partial histories are excluded; existing cooldowns still apply.`)
      }
      let customerEntities = sourceCustomers.map(c=>{
        const entity=customerToEntity(c)
        if (entity && portals[c.id]) Object.assign(entity, portals[c.id])
        if(entity&&contactMode==='quiet90'){
          const current=[c.sales_pipeline?.status==='active'?c.sales_pipeline.detail:'',...(c.dashboard_work?.stages||[]).map(s=>WORK_STAGES[s])].filter(Boolean).join(' · ')
          if(current)entity.notes=[entity.notes,`Current ongoing work (preserve this context): ${current}`].filter(Boolean).join('\n')
        }
        return entity
      })
      if (contactMode==='quiet90' || contactMode==='visitors') {
        if(categoryFilter.length)customerEntities=customerEntities.filter(e=>e&&categoryFilter.includes(e.crm_category))
      } else if (audienceFilter === 'retail') {
        customerEntities = customerEntities.filter(e => e && e.customer_type === 'retail')
      } else if (audienceFilter === 'b2b') {
        customerEntities = customerEntities.filter(e => e && e.customer_type !== 'retail')
        if (categoryFilter.length) customerEntities = customerEntities.filter(e => categoryFilter.includes(e.crm_category))
      }
      let entities = contactMode==='quiet90' || contactMode==='visitors' || audienceFilter === 'retail'
        ? customerEntities
        : [...customerEntities, ...contacts.map(contactToEntity)]
      if (contactMode === 'engaged') {
        const matches = entities.filter(e => e && !excludedIds.has(e.id) && !excludedEmails.has(e.email) &&
          !outreachBlocked(e.blockOutreachUntil) && daysAgo(e.lastOutreachAt) >= COOLDOWN_DAYS)
        entities = await withoutNewInteractions(matches, await listSentDrafts(), customers)
      }
      const holds = []
      const pool = eligibleCandidates(entities, excludedIds, excludedEmails, holds)
      setScreenedHolds([...holds])
      let candidates = []
      // Bound each sweep to avoid reading an entire cold lead database in one click.
      for (let i=0;i<Math.min(pool.length,MAX_CANDIDATES*3) && candidates.length<MAX_CANDIDATES;i+=MAX_CANDIDATES) {
        const sample=pool.slice(i,i+MAX_CANDIDATES)
        const checks=await screenOutreach(sample)
        sample.forEach((row,j)=>{
          if (checks[j].gate==='green') {
            if (candidates.length<MAX_CANDIDATES) candidates.push(checks[j].recommendedChannel==='whatsapp'
              ? {...row,recommendedChannel:'whatsapp',whatsappLatest:checks[j].whatsappLatest} : row)
          } else holds.push({id:row.id,name:row.name,email:row.email,source:row.source,...checks[j]})
        })
        setScreenedHolds([...holds])
      }
      if (includeAlreadyContacted) {
        candidates = candidates.map(c => {
          const prior = alreadyContactedMap.get(c.id)
          return prior ? { ...c, previouslyContactedAt: prior.dateStr } : c
        })
      }
      if (!candidates.length) { setError('No Green recipients in this selection. Check the safety results below.'); return }

      const historicalHints = summarizeHistory(recentDecisions)
      const generated = await generateDrafts(
        { subject: masterSubject, body: masterBody },
        topicLabel,
        candidates,
        historicalHints,
        targetingNote.trim(),
        { globalRules: activeRuleTexts },
      )
      if (!generated.length) { setError('DeepSeek returned no usable drafts — try again.'); return }
      // generateDrafts is a server round-trip (generate-outreach-drafts.js) —
      // it only echoes back what the AI needed, not every field `candidates`
      // carried. Re-attach whatsapp/whatsapp_personal/whatsapp_business from
      // the original candidate by id so createDrafts can snapshot them.
      const candidatesById = new Map(candidates.map(c => [c.id, c]))
      const withWhatsapp = generated.filter(d => candidatesById.has(d.customerId)).map(d => {
        const cand = candidatesById.get(d.customerId)
        // Only include links previewed in Compose that still fit the personalised copy.
        const matching = autoPhotos && !linkedProduct && photoLinks.length
          ? draftPhotoLinks({ subject:d.draftSubject, body:d.draftBody, links:masterLinks, imageUrls:masterImageUrls })
          : photoLinks
        const approved = photoLinks.filter(link => matching.some(match => match.url === link.url))
        return { ...d, photoLinks: approved, customerEmail: cand.email, source: cand.source, contactName: cand.contactName,
          primaryPhone: cand.primaryPhone || (cand.source==='contact' ? cand.whatsapp : ''), whatsapp: cand.whatsapp, whatsapp_personal: cand.whatsapp_personal, whatsapp_business: cand.whatsapp_business }
      })
      if (!withWhatsapp.length) throw Error('No matching recipients returned. Please try again.')
      await createDrafts(
        { topicLabel, productId: linkedProduct?.id || null, productName: linkedProduct?.name || null, productSource: linkedProduct?.source || null },
        withWhatsapp,
        { imageUrls: masterImageUrls, links: masterLinks },
      )
      resetCompose()
      reload()
    } catch (e) {
      setError(e.message || 'Could not generate drafts.')
    } finally {
      setGenerating(false)
    }
  }

  // Async uploads and bulk rewrites must use the latest previous fields,
  // including edits made while awaiting a response. No writes inside React updaters.
  function fieldsFor(d) {
    return latestEdits.current[d.id] || draftFields(d)
  }

  function setField(draftId, key, value) {
    const d = drafts.find(row => row.id === draftId)
    if (!d) return
    if (!savedCopies.current.has(draftId)) savedCopies.current.set(draftId, d)
    const update = prev => {
      const current = prev[draftId] || draftFields(d)
      const next = typeof value === 'function' ? value(current[key]) : value
      return { ...prev, [draftId]: { ...current, [key]: next } }
    }
    latestEdits.current = update(latestEdits.current)
    setEdits(prev => update(prev))
    if (key === 'imageUrls' || key === 'links') handleSaveDraft(d)
  }

  function persist(d, fields) {
    const id = d.id
    const changes = { draftSubject: fields.subject, draftBody: fields.body, imageUrls: fields.imageUrls, links: fields.links }
    setReviewErrors(prev => ({ ...prev, [id]: '' }))
    setSaving(prev => ({ ...prev, [id]: true }))
    // Serialize per card so an earlier attachment save cannot land last.
    const write = (writes.current.get(id) || Promise.resolve()).catch(() => {}).then(async () => {
      await saveDraftEdits(id, changes, savedCopies.current.get(id) || d)
      savedCopies.current.set(id, { ...d, ...changes })
      setDrafts(prev => prev.map(row => row.id === id ? { ...row, ...changes } : row))
    }).finally(() => {
      if (writes.current.get(id) !== write) return
      writes.current.delete(id)
      setSaving(prev => ({ ...prev, [id]: false }))
    })
    writes.current.set(id, write)
    return write
  }

  async function handleSaveDraft(d) {
    setError('')
    try { await persist(d, fieldsFor(d)) }
    catch (e) { setReviewErrors(prev => ({ ...prev, [d.id]: e.message || 'Could not save. Your edits are still here.' })) }
  }

  async function changeWhatsApp(d, action) {
    const fields = fieldsFor(d)
    setApproving(prev => ({ ...prev, [d.id]: action }))
    try {
      if (JSON.stringify(reviewSnapshot(d)) !== JSON.stringify(reviewSnapshot(d,fields))) await persist(d,fields)
      if (fields !== latestEdits.current[d.id] && latestEdits.current[d.id]) throw Error('Review your latest edit first.')
      const result = await reviewDailyDraft({ action, draftId:d.id, reviewed:reviewSnapshot(d,fields), previousOverride:d.channelOverride || '' })
      if (result.logged) setDrafts(prev => prev.filter(row => row.id !== d.id))
      else if (result.changed) setDrafts(prev => prev.map(row => row.id===d.id
        ? {...row,recommendedChannel:'whatsapp',channelOverride:result.channelOverride} : row))
      else throw Error('Reload to check the draft.')
      setReviewErrors(prev=>({...prev,[d.id]:''}))
    } catch (e) {
      setReviewErrors(prev=>({...prev,[d.id]:e.message || 'Could not update this draft.'}))
    } finally { setApproving(prev=>({...prev,[d.id]:null})) }
  }

  async function handleSend(d, action = 'send') {
    if (whatsappMode(d,gates[d.id])) return false
    const fields = fieldsFor(d)
    if (!fields.subject?.trim() || !fields.body?.trim()) {
      setReviewErrors(prev => ({ ...prev, [d.id]: 'Enter a subject and message first.' }))
      return
    }
    setApproving(prev => ({ ...prev, [d.id]: action }))
    setError('')
    try {
      await persist(d, fields)
      if (latestEdits.current[d.id] && fields !== latestEdits.current[d.id]) throw Error('Draft changed. Review it again before approving.')
      const tomorrow = action === 'schedule' && sendTimes[d.id] === 'tomorrow'
      const result = await reviewDailyDraft({ action, draftId: d.id, reviewed: reviewSnapshot(d, fields),
        ...(tomorrow ? { sendAt: (Math.floor(Date.now() / 86400000) + 1) * 86400000 } : {}) })
      if (!result.queued && !result.sent) throw Error('Reload to check the delivery status.')
      setDrafts(prev => prev.filter(row => row.id !== d.id))
      if (result.queued) {
        setScheduledDrafts(prev => [...prev.filter(row => row.id !== d.id),
          { ...d, queuedSubject: fields.subject, scheduledAt: result.nextAt }])
      } else reloadSent()
      return true
    } catch (e) {
      setReviewErrors(prev => ({ ...prev, [d.id]: e.message || 'Approval failed.' }))
    } finally {
      setApproving(prev => ({ ...prev, [d.id]: null }))
    }
  }

  async function handleCancel(d) {
    setBusyId(d.id); setError('')
    try {
      await reviewDailyDraft({ action: 'cancel', draftId: d.id })
      savedCopies.current.delete(d.id)
      const clear = prev => { const next = { ...prev }; delete next[d.id]; return next }
      latestEdits.current = clear(latestEdits.current)
      setEdits(clear)
      reload()
    } catch (e) { setError(e.message || 'Could not cancel the send.') }
    finally { setBusyId(null) }
  }

  // "Send test to myself" (owner, 2026-08-22) — Mailchimp used to offer
  // exactly this: see how the actual email renders before it goes to a real
  // customer. The self-test and reviewed queue share one renderer. An inbox
  // shows the subject line, image sizing, link formatting, and the
  // reply-to address all look right, the way DailyDrafts.jsx's own on-screen
  // edit form cannot.
  //
  // Three things keep this from being a real send in disguise:
  //   1. Goes to the SIGNED-IN ADMIN's own address (their Firebase Auth
  //      email), never the customer's — hardcoded here, not a field the
  //      owner could fat-finger into actually emailing the customer twice.
  //   2. No draftId/recipientKind/recipientId passed to sendPersonalEmail —
  //      without a draftId, send-personal-email.js attaches no Resend tags,
  //      so a test send can never surface as a false "delivered/opened" event
  //      on the real draft via resend-webhook.js.
  //   3. The self-test never writes the draft or interaction log. The
  //      draft stays exactly where it was, in pending_review, fully editable
  //      and re-testable as many times as needed before the real Send.
  async function handleSendTest(d) {
    const { subject, body, imageUrls, links } = fieldsFor(d)
    const user = await authedUser()
    if (!user?.email) { setError('Could not determine your own sign-in email.'); return }
    setBusyId(`test-${d.id}`); setError('')
    try {
      await sendPersonalEmail({ customerEmail: user.email, subject: `[TEST] ${subject}`, body, imageUrls, links })
      setTestSentId(d.id)
      setTimeout(() => setTestSentId(id => (id === d.id ? null : id)), 5000)
    } catch (e) {
      setError(e.message || 'Test send failed.')
    } finally {
      setBusyId(null)
    }
  }

  // Opens the given WhatsApp number in a new tab and marks which channel was
  // opened (so "Log WhatsApp outreach" can appear with the right label) — it
  // does NOT log anything itself. Opening a link is not evidence a message
  // was actually sent; only Eddie's own explicit "Log" click is.
  function handleWhatsappOpen(d, channel, number) {
    window.open(`https://wa.me/${number.replace(/\D/g, '')}`, '_blank', 'noopener')
    setWhatsappOpened(prev => ({ ...prev, [d.id]: channel }))
  }

  // Manual, explicit confirmation only — mirrors handleSend's Email logging
  // exactly (same logInteraction call, now to either collection as of
  // V8.9). Guarded by whatsappLogged so a repeat click can't create a
  // duplicate entry.
  async function handleLogWhatsapp(d) {
    if (whatsappLogged[d.id]) return
    const channel = whatsappOpened[d.id] === 'personal' ? 'Personal WhatsApp'
      : whatsappOpened[d.id] === 'business' ? 'WhatsApp Business'
      : 'WhatsApp'
    setWhatsappLogged(prev => ({ ...prev, [d.id]: true }))
    try {
      await logInteraction(d.source, d.customerId, {
        description: `WhatsApp outreach opened via Daily Drafts (${d.topicLabel || d.productName || 'general'})`,
        channel,
        productInterest: d.topicLabel || d.productName,
      })
    } catch (e) {
      setWhatsappLogged(prev => ({ ...prev, [d.id]: false })) // failed — let Eddie retry
      setError(e.message || 'Could not log that outreach.')
    }
  }

  async function handleClearAllPending() {
    if (!drafts.length) return
    if (!window.confirm(`Delete all ${drafts.length} pending drafts? This can't be undone — use this for clearing out test/duplicate runs, not for real review.`)) return
    setError('')
    try {
      await deleteAllPending()
      reload()
    } catch (e) {
      setError(e.message || 'Could not clear pending drafts.')
    }
  }

  // No confirmation prompt — Skip is reviewing 10-20 of these at a time and a
  // blocking native dialog on every click was the complaint. skipReason stays
  // blank; historicalHints (see summarizeHistory) just has less to say about
  // WHY this one was skipped, which is an acceptable trade for not annoying
  // the one person actually using this daily.
  async function handleSkip(d) {
    setBusyId(d.id); setError('')
    try {
      const user = await authedUser()
      await skipDraft(d.id, user?.uid, '')
      setDrafts(prev => prev.filter(x => x.id !== d.id))
      setScheduledDrafts(prev => prev.filter(x=>x.id !== d.id))
    } catch (e) {
      setError(e.message || 'Could not skip.')
    } finally {
      setBusyId(null)
    }
  }

  const BLOCK_DAYS = 90 // "I'm already talking to this person" pause — see customerToEntity's comment

  // The real "don't suggest this person" signal isn't a CRM status, it's the
  // owner's own knowledge of who they're already emailing manually — nothing
  // in the app can detect that (no email visibility yet). This is that
  // knowledge made actionable: pause them for BLOCK_DAYS and skip the
  // current draft in the same action.
  async function handleBlockOutreach(d) {
    setBusyId(d.id); setError('')
    try {
      const until = new Date(Date.now() + BLOCK_DAYS * 86400000)
      if (d.source === 'contact') {
        await blockContactOutreach(d.customerId, until)
      } else {
        await updateDoc(doc(db, 'customers', d.customerId), { blockOutreachUntil: until })
      }
      const user = await authedUser()
      await skipDraft(d.id, user?.uid, `Already in direct contact — paused ${BLOCK_DAYS} days`)
      setDrafts(prev => prev.filter(x => x.id !== d.id))
    } catch (e) {
      setError(e.message || 'Could not pause this person.')
    } finally {
      setBusyId(null)
    }
  }

  // Replies very often land somewhere other than email (WhatsApp/WeChat/
  // Alibaba, not this app's inbox — Resend's webhook only ever sees the
  // OUTBOUND send, never a reply on another channel). This logs the reply
  // both on the draft itself (a Daily-Drafts-local record) and — the part
  // that actually matters — onto the real CRM Interaction Log (either
  // collection as of V8.9), the same one CustomerDetail.jsx's "+ Log
  // Interaction" writes to for customers, so it shows up there regardless
  // of which channel it came in on.
  async function handleLogReply(d) {
    const channel = replyChannel[d.id] || REPLY_CHANNELS[0]
    const text = (replyText[d.id] || '').trim()
    setBusyId(d.id); setError('')
    try {
      await markDraftReplied(d.id, { channel, replyText: text })
      const description = `Replied via ${channel}${text ? `: ${text}` : ''}`
      await logInteraction(d.source, d.customerId, { description, channel, productInterest: d.topicLabel || d.productName })
      setSentDrafts(prev => prev.map(x => x.id === d.id ? { ...x, repliedAt: new Date(), repliedChannel: channel, replyText: text } : x))
      setReplyFormOpenId(null)
      setReplyText(prev => ({ ...prev, [d.id]: '' }))
    } catch (e) {
      setError(e.message || 'Could not log that reply.')
    } finally {
      setBusyId(null)
    }
  }

  // Range galleries live on the product. Corporate photos use a subcollection.
  async function ensureProductImages(pid, source = 'corporate') {
    const key = `${source || 'corporate'}:${pid}`
    if (!pid || productImagesCache[key]) return
    try {
      const product = source === 'range'
        ? products.find(p => p.id === pid && p.source === source) || await loadDraftRangeProduct(pid)
        : { id: pid }
      const imgs = product ? await loadBlogImages(source || 'corporate', product) : []
      setProductImagesCache(prev => ({ ...prev, [key]: imgs.filter(isPublicVisible) }))
    } catch {
      setProductImagesCache(prev => ({ ...prev, [key]: null }))
    }
  }

  function toggleDraftImage(d, url) {
    setField(d.id, 'imageUrls', cur => cur.includes(url) ? cur.filter(u => u !== url) :
      (cur.length < MAX_ATTACHED_IMAGES ? [...cur, url] : cur))
  }
  function removeDraftImage(d, url) {
    setField(d.id, 'imageUrls', cur => cur.filter(u => u !== url))
  }
  function removeDraftLink(d, url) {
    setField(d.id, 'links', cur => cur.filter(l => l.url !== url))
  }
  function applyDraftLink(d) {
    const url = (draftLinkUrl[d.id] || '').trim()
    if (!url) return
    const title = (draftLinkTitle[d.id] || '').trim() || url
    setField(d.id, 'links', cur => [...cur, { title, url }])
    setDraftLinkUrl(prev => ({ ...prev, [d.id]: '' }))
    setDraftLinkTitle(prev => ({ ...prev, [d.id]: '' }))
    setLinkFormOpenId(null)
  }

  // Draft has no linked product to pick a photo from (a generic topic) —
  // direct upload instead, same helper the Compose phase uses.
  async function handleDraftUpload(d, file) {
    if (!file || (fieldsFor(d).imageUrls || []).length >= MAX_ATTACHED_IMAGES) return
    setUploading(prev => ({ ...prev, [d.id]: true })); setError('')
    try {
      const url = await uploadImage(file)
      setField(d.id, 'imageUrls', cur => cur.length < MAX_ATTACHED_IMAGES ? [...cur, url] : cur)
    } catch (e) {
      setError(e.message || 'Upload failed.')
    } finally {
      setUploading(prev => ({ ...prev, [d.id]: false }))
    }
  }

  // Draft Memory Layer (V8.9) — live contact summary at send time, not just
  // whatever was baked into customerContext when the draft was generated
  // (which could be stale if the summary's been edited since). Only
  // marketing_contacts has this field in Phase 1 — see contactToEntity's
  // comment on why customers/ isn't wired up yet.
  async function contactSummaryFor(d) {
    if (d.source !== 'contact') return ''
    try {
      const snap = await getDoc(doc(db, 'marketing_contacts', d.customerId))
      return snap.exists() ? (snap.data()?.ai_context_summary || '') : ''
    } catch { return '' }
  }

  async function handleChatSend(d) {
    const message = (chatInput[d.id] || '').trim()
    if (!message) return
    const history = chatHistory[d.id] || []
    const fields = fieldsFor(d)
    setChatBusy(d.id); setError('')
    try {
      const contactSummary = await contactSummaryFor(d)
      const result = await discussDraft({
        productContext: d.productName || d.topicLabel,
        customerContext: d.customerContext,
        draftSubject: fields.subject,
        draftBody: fields.body,
        history,
        message,
        memory: { globalRules: activeRuleTexts, contactSummary, recentConclusions: d.memory_conclusions || [] },
      })
      const changed = !!(result.subject || result.body)
      // Heuristic mismatch flag (2026-08-22 — a real observed failure): the
      // system prompt now tells the model never to claim a change while
      // returning null/null, but this catches it in the UI if it slips
      // anyway, rather than the draft silently not moving with no signal why.
      const claimsChange = /\b(updated?|added|changed|rewrote|revised|here'?s the (updated|new))\b/i.test(result.reply || '')
      setChatHistory(prev => ({
        ...prev,
        [d.id]: [...history, { role: 'user', content: message },
          { role: 'assistant', content: result.reply, applied: changed || !claimsChange }],
      }))
      setChatInput(prev => ({ ...prev, [d.id]: '' }))
      if (result.subject) setField(d.id, 'subject', result.subject)
      if (result.body) setField(d.id, 'body', result.body)
    } catch (e) {
      setError(e.message || 'Chat failed.')
    } finally {
      setChatBusy(null)
    }
  }

  async function handleBulkRewrite() {
    const instruction = bulkRewriteInput.trim()
    if (!instruction || bulkRewriteBusy) return
    setBulkRewriteBusy(true); setBulkRewriteError('')
    const targets = green // snapshot — sent/skipped mid-run naturally drop out of `drafts` but this loop already captured its list
    let failCount = 0
    for (let i = 0; i < targets.length; i++) {
      const d = targets[i]
      setBulkRewriteProgress({ done: i, total: targets.length })
      const fields = fieldsFor(d)
      const history = chatHistory[d.id] || []
      try {
        const contactSummary = await contactSummaryFor(d)
        const result = await discussDraft({
          productContext: d.productName || d.topicLabel,
          customerContext: d.customerContext,
          draftSubject: fields.subject,
          draftBody: fields.body,
          history,
          message: instruction,
          memory: { globalRules: activeRuleTexts, contactSummary, recentConclusions: d.memory_conclusions || [] },
        })
        if (result.subject) setField(d.id, 'subject', result.subject)
        if (result.body) setField(d.id, 'body', result.body)
        // Recorded on each draft's own chat thread too — so opening it
        // afterward shows the bulk instruction was what changed it, not a
        // silent edit with no explanation.
        setChatHistory(prev => ({
          ...prev,
          [d.id]: [...history, { role: 'user', content: instruction }, { role: 'assistant', content: result.reply }],
        }))
      } catch {
        failCount++
      }
    }
    setBulkRewriteProgress({ done: targets.length, total: targets.length })
    setBulkRewriteBusy(false)
    setBulkRewriteInput('')
    if (failCount) setBulkRewriteError(`${failCount} of ${targets.length} draft(s) could not be rewritten — the rest were updated.`)
    setTimeout(() => setBulkRewriteProgress(null), 2000)
  }

  // Pushes the owner's OWN message text onto the customer/contact's CRM
  // notes, verbatim — no AI involved in deciding what's worth keeping (see
  // discuss-outreach-draft.js's header comment on why this is a separate,
  // explicit action rather than something the AI does automatically).
  async function handleSaveNote(d, text) {
    try {
      if (d.source === 'contact') await appendNote('marketing_contacts', d.customerId, 'app_notes', text)
      else await appendNote('customers', d.customerId, 'notes', text)
    } catch (e) {
      setError(e.message || 'Could not save that note.')
    }
  }

  // Draft Memory Layer (V8.9) — "remember this for THIS draft only": a short
  // conclusion fed back into this draft's own rewrite prompt (see
  // handleChatSend's memory.recentConclusions), not every future draft the
  // way handleRememberRule's global rules are. Updates local state too so
  // the very next chat turn on this draft already has it, without a reload.
  async function handleRememberConclusion(d, text) {
    try {
      const next = await appendMemoryConclusion(d.id, d.memory_conclusions, text)
      setDrafts(prev => prev.map(x => x.id === d.id ? { ...x, memory_conclusions: next } : x))
    } catch (e) {
      setError(e.message || 'Could not save that for this draft.')
    }
  }

  if (loading) return <div className="p-6 text-sm text-ink-60">Loading…</div>

  const hasMaster = masterSubject.trim() && masterBody.trim()
  const photoLinks = autoPhotos && hasMaster ? draftPhotoLinks({
    product: linkedProduct, images: linkedProductImages, bucket: storage.app?.options?.storageBucket,
    subject: masterSubject, body: masterBody, links: masterLinks, imageUrls: masterImageUrls,
  }) : []

  return (
    <div className="p-4 md:p-6 max-w-4xl space-y-8">
      <p className="text-sm text-ink-60">Dates use Hong Kong time. Drafts stay here until you review them; generation and sending are manual. Outreach cooldowns do not reset at midnight.</p>
      {error && <div className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-none px-3 py-2">{error}</div>}

      {/* ── Draft Memory Layer (V8.9) — global writing rules review ──────
          Nothing here reaches a prompt until approved (activeRuleTexts
          filters to status:'active' only) — pending is just a holding pen
          for what handleRememberRule() proposed. */}
      <DailyDraftsStandingRules
        memoryPanelOpen={memoryPanelOpen}
        setMemoryPanelOpen={setMemoryPanelOpen}
        pendingRules={pendingRules}
        activeRules={activeRules}
        memoryRuleBusy={memoryRuleBusy}
        editingRuleId={editingRuleId}
        setEditingRuleId={setEditingRuleId}
        editingRuleText={editingRuleText}
        setEditingRuleText={setEditingRuleText}
        newRuleText={newRuleText}
        setNewRuleText={setNewRuleText}
        handleApproveRule={handleApproveRule}
        handleRejectRule={handleRejectRule}
        handleDisableRule={handleDisableRule}
        handleDeleteRule={handleDeleteRule}
        handleSaveRuleEdit={handleSaveRuleEdit}
        handleAddRuleDirect={handleAddRuleDirect}
        maxActiveRules={MAX_ACTIVE_RULES}
      />

      {/* ── 1. Compose ─────────────────────────────────────────────────── */}
      <div className="card p-5 space-y-4">
        <h2 className="text-sm text-ink">1. What do you want to say?</h2>

        <DailyDraftsProductLinks
          linkedProduct={linkedProduct} setLinkedProduct={setLinkedProduct}
          linkProductOpen={linkProductOpen} setLinkProductOpen={setLinkProductOpen}
          masterLinks={masterLinks} removeMasterLink={removeMasterLink}
          masterLinkFormOpen={masterLinkFormOpen} setMasterLinkFormOpen={setMasterLinkFormOpen}
          linkProductQuery={linkProductQuery} setLinkProductQuery={setLinkProductQuery}
          productStatus={catalogue.status} retryProducts={catalogue.retry}
          filteredLinkProducts={filteredLinkProducts} masterLinkUrl={masterLinkUrl}
          setMasterLinkUrl={setMasterLinkUrl} masterLinkTitle={masterLinkTitle}
          setMasterLinkTitle={setMasterLinkTitle} applyMasterLink={applyMasterLink}
        />

        <DailyDraftsTopicControls
          topicTemplates={topicTemplates} selectedTemplateId={selectedTemplateId}
          handleSelectTopicTemplate={handleSelectTopicTemplate} topic={topic} setTopic={setTopic}
          setSelectedTemplateId={setSelectedTemplateId} handleDraftTopic={handleDraftTopic}
          drafting={drafting} hasMaster={hasMaster} handleSaveTopicTemplate={handleSaveTopicTemplate}
          handleDeleteTopicTemplate={handleDeleteTopicTemplate}
        />

        {hasMaster && (
          <>
            <DailyDraftsMasterFields
              masterSubject={masterSubject} setMasterSubject={setMasterSubject}
              masterBody={masterBody} setMasterBody={setMasterBody}
            />

            <DailyDraftsMasterChat
              masterChatOpen={masterChatOpen} setMasterChatOpen={setMasterChatOpen}
              masterChatHistory={masterChatHistory} handleRememberRule={handleRememberRule}
              masterChatInput={masterChatInput} setMasterChatInput={setMasterChatInput}
              masterChatBusy={masterChatBusy} handleMasterChatSend={handleMasterChatSend}
            />

            <div className="space-y-2 text-sm">
              <label className="flex items-center gap-2">
                <input type="checkbox" className="h-4 w-4" checked={autoPhotos}
                  onChange={e => setAutoPhotos(e.target.checked)} disabled={generating} />
                Automatically include up to two product photo links
              </label>
              {autoPhotos && (loadingPhotos ? <p role="status">Checking product photos…</p> :
                photoLinks.length ? photoLinks.map(link => (
                  <a key={link.url} className="block break-words text-brand-700 underline" href={link.url}
                    target="_blank" rel="noopener noreferrer">{link.title}</a>
                )) : <p className="text-xs text-ink-70">{linkedProduct || masterImageUrls.length
                  ? 'No additional public photos selected.'
                  : 'No photo match. Link a product above to use its public photos.'}</p>)}
            </div>

            <DailyDraftsImages
              masterImageUrls={masterImageUrls} setMasterImageUrls={setMasterImageUrls}
              masterUploading={masterUploading} handleMasterUpload={handleMasterUpload}
              linkedProduct={linkedProduct} linkedProductImages={linkedProductImages}
              toggleMasterImage={toggleMasterImage} maxAttachedImages={MAX_ATTACHED_IMAGES}
            />

          </>
        )}
      </div>

      {/* ── 2. Target & Generate ───────────────────────────────────────── */}
      <DailyDraftsTargeting
        exactRecipients={canPickExact ? {
          loadTradeContacts, customers: pickerCustomers, customersError: pickerCustomersError, retryCustomers: directory.refresh, create: handleCreateSelectedDrafts,
        } : undefined}
        contactMode={canPickExact || contactMode !== 'exact' ? contactMode : 'all'} setContactMode={mode=>{setContactMode(mode);setContactReview('')}} contactReview={contactReview}
        hasMaster={hasMaster && !(autoPhotos && loadingPhotos)}
        audienceFilter={audienceFilter}
        setAudienceFilter={setAudienceFilter}
        categoryFilter={categoryFilter}
        setCategoryFilter={setCategoryFilter}
        targetingNote={targetingNote}
        setTargetingNote={setTargetingNote}
        includeAlreadyContacted={includeAlreadyContacted}
        setIncludeAlreadyContacted={setIncludeAlreadyContacted}
        generating={generating}
        handleGenerate={handleGenerate}
        categories={CRM_CATEGORIES}
      />

      {pickerCustomersError && contactMode !== 'exact' && <div role="alert" className="text-sm text-red-700">
        {pickerCustomersError} <button type="button" className="underline" disabled={generating} onClick={directory.refresh}>Retry customers</button>
      </div>}

      <fieldset className="space-y-3 min-w-0" disabled={batchBusy}>
        <OutreachSafety green={green.map(d=>({...d,safety:gates[d.id],subject:(edits[d.id] || draftFields(d)).subject}))}
          held={[...heldByAddress.values()]} busy={batchBusy} disabled={batchDisabled}
          message={batchMessage} approve={approveGreen} retry={()=>{setError('');reload()}} />
        {drafts.some(d=>!gates[d.id]) && <button type="button" className="underline text-brand-600" onClick={reload}>Retry safety check</button>}
        <DailyDraftsPendingToolbar
          datedCount={dated.length + manual.length} pendingCount={green.length} canClear={green.length===drafts.length} bulkRewriteOpen={bulkRewriteOpen}
          setBulkRewriteOpen={setBulkRewriteOpen} bulkRewriteInput={bulkRewriteInput}
          setBulkRewriteInput={setBulkRewriteInput} bulkRewriteBusy={bulkRewriteBusy}
          bulkRewriteProgress={bulkRewriteProgress} bulkRewriteError={bulkRewriteError}
          handleBulkRewrite={handleBulkRewrite} handleClearAllPending={handleClearAllPending}
        />

        {drafts.length === 0 && <div className="text-sm text-ink-60">No drafts waiting — generate some above.</div>}
        {[...dated, ...manual, ...green].map(d => {
          const fields = edits[d.id] || draftFields(d)
          const isBusy = busyId === d.id || !!approving[d.id]
          const dirty = JSON.stringify(reviewSnapshot(d)) !== JSON.stringify(reviewSnapshot(d, fields))
          const contact = pickerCustomers?.find(c => c.id === d.customerId)?.contacts?.find(c =>
            c.email?.trim().toLowerCase() === d.customerEmail?.toLowerCase())
          const warning = greetingWarning(d.customerEmail, contact?.name || d.contactName || (d.source === 'contact' ? d.customerName : ''))
          const isChatOpen = chatOpenId === d.id
          const isChatBusy = chatBusy === d.id
          const history = chatHistory[d.id] || []
          const isAddCustomerOpen = addCustomerOpenId === d.id
          return (
            <DailyDraftReviewCard key={d.id} d={d} fields={fields}
              view={{
                safety: gates[d.id], dirty, warning, reviewError: reviewErrors[d.id], saving: saving[d.id], approving: approving[d.id], sendTime: sendTimes[d.id] || 'next',
                rewriting: bulkRewriteBusy, isBusy, isChatOpen, isChatBusy, history, isAddCustomerOpen, draftUploading: uploading[d.id] ? d.id : null,
                photoPickerOpenId, linkFormOpenId, productImagesCache, draftLinkUrl,
                draftLinkTitle, busyId, testSentId, addCustomerDone, whatsappOpened,
                whatsappLogged, addCustomerMode, addCustomerBusy, pickerCustomers: pickerCustomers || [],
                addCustomerPickId, addCustomerError, chatInput,
              }}
              actions={{
                handleSaveDraft, setSendTime: time => setSendTimes(prev => ({ ...prev, [d.id]: time })),
                setField, removeDraftImage, setPhotoPickerOpenId, ensureProductImages,
                handleDraftUpload, removeDraftLink, setLinkFormOpenId, toggleDraftImage,
                setDraftLinkUrl, setDraftLinkTitle, applyDraftLink, changeWhatsApp, handleSend, handleSkip,
                handleBlockOutreach, handleSendTest, openAddCustomer, setChatOpenId,
                handleWhatsappOpen, handleLogWhatsapp, setAddCustomerMode, setAddCustomerError,
                handleCreateNewCustomer, setAddCustomerPickId, handleAddAsContact,
                handleSaveNote, handleRememberConclusion, handleRememberRule, setChatInput,
                handleChatSend,
              }}
              limits={{ maxAttachedImages: MAX_ATTACHED_IMAGES, blockDays: BLOCK_DAYS }}
            />
          )
        })}
      </fieldset>

      {scheduledDrafts.length > 0 && <section className="card p-4 space-y-2">
        <h3 className="font-medium">Scheduled Daily Drafts</h3>
        {scheduledDrafts.map(d => <div key={d.id} className="border-t border-warm-grey py-2 flex flex-wrap items-center justify-between gap-2">
          <div><p>{d.queuedSubject || d.draftSubject}</p><p className="text-sm text-ink-60">{d.customerName || d.customerEmail}</p>
            {d.scheduledAt && <p className="text-xs text-ink-60">Scheduled from {formatOcDateTime(d.scheduledAt)} HKT · subject to daily allowance</p>}
            {d.queuedMailError && <p role="alert">{d.queuedMailError}</p>}</div>
          <button type="button" className="btn-secondary" disabled={busyId === d.id} onClick={() => handleCancel(d)}>Cancel scheduled send</button>
        </div>)}
      </section>}

      <DailyDraftsSentHistory
        sentDrafts={sentDrafts}
        replyFormOpenId={replyFormOpenId}
        busyId={busyId}
        setReplyFormOpenId={setReplyFormOpenId}
        replyChannel={replyChannel}
        setReplyChannel={setReplyChannel}
        replyText={replyText}
        setReplyText={setReplyText}
        handleLogReply={handleLogReply}
        replyChannels={REPLY_CHANNELS}
      />
    </div>
  )
}
