import { createHash } from 'node:crypto'
import { isGenericNewsletterAddress, newsletterAssignedName, newsletterFirstName, newsletterSalutation, sameNewsletterAssignedName } from '../../../newsletter/greeting.js'
import { newsletterContactCollections } from '../../../newsletter/batch.js'
import { isSuppressed, newsletterCustomerOptOuts } from './newsletterSuppression.js'

export const hash = value => createHash('sha256').update(value).digest('hex')
export const fail = (status, message) => Object.assign(Error(message), { status })
const normalize = value => typeof value === 'string' ? value.trim().toLowerCase() : ''
export const acceptsSubscriberEmail = (email, config) => email.length <= 254 &&
  /^[^@\s/\x00-\x1f]+@[^@\s/\x00-\x1f]+\.[^@\s/\x00-\x1f]+$/.test(email) &&
  (config.acceptsEmail ? config.acceptsEmail(email) : !/@(?:example\.(?:com|net|org|invalid)|[^@]+\.(?:test|invalid))$/.test(email))
const contactSubscriber = (row, email) => normalize(row?.email) === email && row.status === 'subscribed'
const websiteSubscriber = (row, email) => normalize(row?.email) === email &&
  ['subscribed', 'documented', 'verified'].includes(row.status)
const suppressionFields = ['status','tags','unsubscribed','unsubscribed_at','unsubscribedAt','email_bounced','email_complained']
const addressFields = ['email', ...suppressionFields]

export function subscriberMessage(row) {
  if (row?.segment?.source !== 'newsletter' ||
    typeof row.subject !== 'string' || !row.subject.trim() ||
    typeof row.bodyHtml !== 'string' || row.bodyHtml.length > 150_000 || !/<\/body>/i.test(row.bodyHtml)) {
    throw fail(409, 'Open a saved newsletter draft with a subject and message.')
  }
  return { subject: row.subject, html: row.bodyHtml,
    ...(typeof row.bodyText === 'string' && row.bodyText.length <= 10_000 ? {text: row.bodyText} : {}) }
}

export const subscriberSources = ['all','marketing','website']
const includesSource = (source, collection) => source === 'all' || source === collection

export async function subscriberAudience(db, config, source, selected) {
  if (selected) {
    const emails = [...selected].filter(email => acceptsSubscriberEmail(email, config)).sort()
    if (!emails.length) return []
    const rows = await db.runTransaction(tx => currentSubscribers(db, tx, emails, source), { readOnly:true })
    return rows.map(row => row.email)
  }

  const [contacts, signups] = await Promise.all(['marketing_contacts','website_newsletter']
    .map(collection => db.collection(collection).select(...addressFields).get()))
  const subscribed = new Set(), blocked = new Set()
  for (const [collection, rows, matches] of [
    ['marketing', contacts, contactSubscriber], ['website', signups, websiteSubscriber],
  ]) {
    for (const doc of rows.docs) {
      const row = doc.data(), email = normalize(row.email) || normalize(doc.id)
      if (!acceptsSubscriberEmail(email, config)) continue
      if (isSuppressed(row)) blocked.add(email)
      if (includesSource(source, collection) && doc.id === email && matches(row, email)) subscribed.add(email)
    }
  }
  const candidates = [...subscribed].filter(email => !blocked.has(email)).sort()
  if (!candidates.length) return []
  const [history, customerBlocks] = await Promise.all([
    db.getAll(...candidates.map(email => db.doc('contacts/' + email)), { fieldMask: suppressionFields }),
    newsletterCustomerOptOuts(db, query => query.get(), candidates),
  ])
  return candidates.filter((email, index) => !isSuppressed(history[index].data()) && !customerBlocks.has(email))
}

export async function currentSubscribers(db, tx, emails, source = 'all', {exact, personalize, salutations, compoundGivenNames = false, onSkip} = {}) {
  if (!emails.length) return []
  const collections = ['marketing_contacts','website_newsletter','contacts']
  const exactPairs = exact ? emails.filter(email => Object.hasOwn(exact, email)).map(email => [email, exact[email]]) : []
  const fields = personalize ?
    [...addressFields, 'first_name', 'company', 'role_address', ...(salutations || compoundGivenNames ? ['last_name'] : [])] : addressFields
  const [docs, customerBlocks, selectedDocs] = await Promise.all([
    tx.getAll(...emails.flatMap(email => collections.map(name => db.doc(name + '/' + email))),
      {fieldMask: fields}),
    newsletterCustomerOptOuts(db, query => tx.get(query), emails),
    exactPairs.length ? tx.getAll(...exactPairs.map(([,row]) =>
      db.doc(newsletterContactCollections[row.source] + '/' + row.id)), {fieldMask: fields}) : [],
  ])
  const selected = new Map(exactPairs.map(([email, { source }], index) => [email, {source, row: selectedDocs[index].data()}]))
  function skip(email, reason) {
    onSkip?.(email, reason)
    return []
  }
  return emails.flatMap((email,index) => {
    const rows = docs.slice(index * collections.length, (index + 1) * collections.length).map(doc => doc.data())
    const [contact, signup] = rows
    if (exact) {
      const match = selected.get(email)
      if (!match?.row) return skip(email,'The selected contact could not be found.')
      if (normalize(match.row.email) !== email) return skip(email,'The selected contact’s email address changed.')
      if (isSuppressed(match.row) || customerBlocks.has(email) || rows.some(isSuppressed)) {
        return skip(email,'The address was suppressed by an opt-out, bounce or complaint.')
      }
      if (!(match.source === 'marketing' ? contactSubscriber : websiteSubscriber)(match.row,email)) {
        return skip(email,'The selected contact no longer has an active newsletter subscription.')
      }
      const profile = exact[email]
      const currentName = newsletterFirstName(match.row, compoundGivenNames)
      const firstName = currentName === profile.firstName ? currentName : 'Hi'
      if (!salutations) return [{email, firstName}]
      const reviewed = profile.assignedName
      if (reviewed) {
        const assigned = newsletterAssignedName(match.row, compoundGivenNames)
        const salutation = sameNewsletterAssignedName(assigned, reviewed)
          ? profile.salutationOverride || newsletterSalutation(firstName, reviewed) : 'Hi'
        return [{email, firstName, salutation}]
      }
      const generic = isGenericNewsletterAddress(email)
      const override = !generic && !match.row.role_address && profile.salutationOverride
      return [{email, firstName, salutation:override || newsletterSalutation(generic ? null : firstName)}]
    }
    const marketing = includesSource(source,'marketing') && contactSubscriber(contact,email)
    const website = includesSource(source,'website') && websiteSubscriber(signup,email)
    if (customerBlocks.has(email) || rows.some(isSuppressed)) {
      return skip(email,'The address was suppressed by an opt-out, bounce or complaint.')
    }
    if (!(marketing || website)) return skip(email,'The address no longer has an active subscription in the selected audience.')
    if (!personalize) return [{email}]
    const firstName = newsletterFirstName(marketing ? contact : signup, compoundGivenNames)
    return [{email, firstName, ...(salutations && {salutation:newsletterSalutation(isGenericNewsletterAddress(email) ? null : firstName)})}]
  })
}
