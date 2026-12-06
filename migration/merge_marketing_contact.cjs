// A rerun may refresh Mailchimp metadata or tighten suppression. Preserve all
// staff edits, the original opt-in evidence, and the source of existing records.
async function importContact(db, id, data, timestamp) {
  const ref = db.collection('marketing_contacts').doc(id)
  await db.runTransaction(async tx => {
    const [current, historical, newsletter] = await tx.getAll(ref,
      db.collection('contacts').doc(id), db.collection('website_newsletter').doc(id))
    const statuses = [current.get('status'), historical.get('status'), data.status]
    const newsletterStatus = newsletter.get('status')
    if (newsletterStatus === 'suppressed' && newsletter.get('suppressionReason')) statuses.push('cleaned')
    else if (['unsubscribed', 'suppressed'].includes(newsletterStatus)) statuses.push('unsubscribed')
    const status = ['cleaned', 'unsubscribed', 'nonsubscribed'].find(s => statuses.includes(s))
    if (!current.exists) {
      tx.create(ref, { ...data, ...(status ? { status, emailable: false } : {}), createdAt: timestamp(), updatedAt: timestamp() })
      return
    }

    const patch = {}
    if (data.source_import && data.source_import === current.get('source_import')) {
      for (const key of ['mailchimp_notes', 'mailchimp_category', 'member_rating', 'last_changed']) {
        if (data[key] !== undefined && data[key] !== current.get(key)) patch[key] = data[key]
      }
    }
    if (status && (current.get('status') !== status || current.get('emailable') !== false)) {
      Object.assign(patch, { status, emailable: false })
    }
    if (Object.keys(patch).length) tx.update(ref, { ...patch, updatedAt: timestamp() })
  })
}
module.exports = { importContact }
