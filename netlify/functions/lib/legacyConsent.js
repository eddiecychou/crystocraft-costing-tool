import { FieldValue } from 'firebase-admin/firestore'
import { legacyArchiveThrough, legacyForms, legacyPageLocale } from '../../../newsletter/legacyForms.js'

export function legacyConsentEvidence(data, contact, email) {
  if (data?.checkedReceipt !== true || typeof data.receiptRef !== 'string' ||
      !/^[a-z0-9][a-z0-9._:/-]{5,119}$/i.test(data.receiptRef) ||
      typeof data.form !== 'string' || !Object.hasOwn(legacyForms, data.form)) return null
  if (contact?.email?.trim().toLowerCase() !== email || contact.source_import !== 'wordpress_signup' ||
      !Array.isArray(contact.audiences) || !contact.audiences.includes('website') ||
      contact.status !== 'subscribed' || contact.emailable !== true || contact.resubscribe_requested_at) return null
  const form = legacyForms[data.form]
  const submitted = contact.wordpress_signup_at?.toDate?.()
  if (!(submitted >= new Date(form.from) && submitted <= new Date(legacyArchiveThrough))) return null
  let page
  try { page = new URL(contact.signup_page) } catch { return null }
  if (!['https://www.crystocraft.com', 'https://crystocraft.com'].includes(page.origin) ||
      page.username || page.password || page.pathname.length > 1200) return null
  const pageLocale = legacyPageLocale(page.pathname)
  if (form.placement === 'footer' && pageLocale !== form.locale) return null
  return {
    reason: 'Explicit newsletter-only submission matched to original form receipt',
    form: data.form, template: form.template, capture: form.capture,
    placement: form.placement, wording: form.wording, locale: form.locale, pageLocale,
    archiveThrough: legacyArchiveThrough, receiptRef: data.receiptRef, submittedAt: contact.wordpress_signup_at,
    page: page.origin + page.pathname,
  }
}

export async function reviewLegacyConsent({ db, ref, email, data, reviewer, history, isSuppressed }) {
  return db.runTransaction(async tx => {
    const [signup, contact] = await tx.getAll(ref, db.doc('marketing_contacts/' + email))
    const row = signup.data()
    const proof = legacyConsentEvidence(data, contact.data(), email)
    if (!proof) return { error: 'A matching legacy newsletter form receipt is required.' }
    if (isSuppressed(row) || await history(db, tx, email) === 'suppressed') {
      return { error: 'This address is suppressed.' }
    }
    if (row?.status === 'documented' && row.legacyConsent?.form === proof.form &&
        row.legacyConsent.receiptRef === proof.receiptRef) return { status: 'documented' }
    if (signup.exists) return { error: 'An existing newsletter record needs separate review.' }

    const stamp = FieldValue.serverTimestamp()
    tx.create(ref, {
      email, status: 'documented', sources: [proof.placement], requestedAt: proof.submittedAt,
      legacyConsent: { ...proof, reviewedBy: reviewer, reviewedAt: stamp }, updatedAt: stamp,
    })
    return { status: 'documented' }
  })
}
