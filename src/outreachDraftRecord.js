export function outreachDraftFields(meta, d, { imageUrls, links }) {
  return {
    customerId: d.customerId,
    // Separate from customerId above (which stays whatever it was at SEND
    // time — the accurate historical record of who this specific draft
    // targeted) — personId is the CURRENT correlation key for this
    // person, repointed by repointDraftsToCustomer() below when a
    // contact-sourced draft's person later converts to a real customer.
    // Without this, a draft's engagement/reply history stayed permanently
    // attached to the old marketing_contacts id even after conversion —
    // found during the SU-08 interaction-log audit, 2026-08-18.
    personId: d.customerId,
    customerEmail: d.customerEmail,
    customerName: d.customerName,
    contactName: d.contactName || '',
    customerContext: d.customerContext || '',
    // 'customer' | 'contact' — which collection customerId points into,
    // so send-time knows whether to stamp lastOutreachAt on customers/ or
    // marketing_contacts/ (see DailyDrafts.jsx's handleSend).
    source: d.source || 'customer',
    topicLabel: meta.topicLabel,
    productId: meta.productId || null,
    productName: meta.productName || null,
    // 'corporate' | 'range' — which product catalogue this came from (see
    // productSource.js); needed at review time to fetch the RIGHT product's
    // images when adding a photo to this specific draft. Null when this
    // wasn't linked to a product at all.
    productSource: meta.productId ? (meta.productSource || 'corporate') : null,
    fitScore: d.fitScore ?? null,
    fitReason: d.fitReason || '',
    // Which context sources actually fed this draft (see
    // generate-outreach-drafts.js's contextSources()) — shown as a small
    // indicator on the review card so "was the email history actually
    // used?" has a real answer instead of the owner having to guess.
    contextSources: d.contextSources || [],
    ...(d.recommendedChannel==='whatsapp' ? {recommendedChannel:'whatsapp',whatsappLatest:d.whatsappLatest || null} : {}),
    primaryPhone: d.primaryPhone || '',
    draftSubject: d.draftSubject || '',
    draftBody: d.draftBody,
    imageUrls: imageUrls || [],
    links: links || [],
    // Draft Daily WhatsApp channel support (2026-08-19) — snapshotted at
    // creation time, same posture as customerName/customerEmail above.
    // whatsapp is the older unclassified number; personal/business are
    // only set when the admin actually knows which is which.
    whatsapp: d.whatsapp || '',
    whatsapp_personal: d.whatsapp_personal || '',
    whatsapp_business: d.whatsapp_business || '',
    status: 'pending_review',
    // Draft Memory Layer (V8.9) — short, latest-only rewrite conclusions
    // for THIS draft (e.g. "wanted the portal link, not a product photo"),
    // not the chat transcript. Appended only via appendMemoryConclusion()
    // below, capped at MAX_MEMORY_CONCLUSIONS, oldest dropped first.
    memory_conclusions: [],
  }
}
