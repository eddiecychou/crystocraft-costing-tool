import { collection, doc, getDocFromServer, getDocsFromServer, runTransaction, serverTimestamp } from 'firebase/firestore'
import { getMetadata, ref } from 'firebase/storage'
import { db, storage } from '../firebase'
import { normGallery } from '../constants'
import { reviewedRoseHtml, roseIssue } from '../../newsletter/roseIssue'

const photoError = 'The approved MAIN rose photo could not be verified. Check the catalogue before saving.'
const conflict = 'An existing campaign may already contain this issue. Review it in Campaigns before saving.'

async function approvedPhoto() {
  const listing = await getDocFromServer(doc(db, 'range_products', roseIssue.rangeId))
  const [main] = normGallery(listing.data()?.gallery)
  if (!main || main.caption !== roseIssue.caption) throw Error(photoError)
  const url = new URL(main.url)
  if (url.origin !== 'https://firebasestorage.googleapis.com' || url.username || url.password ||
    url.pathname !== '/v0/b/' + roseIssue.bucket + '/o/' + encodeURIComponent(roseIssue.path) ||
    url.searchParams.get('alt') !== 'media') throw Error(photoError)
  const file = ref(storage, roseIssue.path)
  if (file.bucket !== roseIssue.bucket || file.fullPath !== roseIssue.path) throw Error(photoError)
  const meta = await getMetadata(file)
  if (meta.generation !== '1791364191400768' || meta.contentType !== 'image/jpeg' ||
      meta.size !== 73178 || meta.md5Hash !== roseIssue.md5) throw Error(photoError)
  return url.href
}

function existingIssue(snap) {
  const data = snap.data()
  return snap.id === roseIssue.id || data.issue_key === roseIssue.id || data.subject === roseIssue.subject ||
    data.name?.includes(roseIssue.subject) || data.bodyHtml?.includes('utm_campaign=crystal_fabric_rose_intro') ||
    data.bodyHtml?.includes('A rose made to hold a message.')
}

function verifyExisting(snap, bodyHtml) {
  const data = snap.data()
  if (data.subject !== roseIssue.subject || data.bodyHtml !== bodyHtml || data.status !== 'draft' ||
      (data.preheader != null && data.preheader !== roseIssue.preheader) ||
      data.segment?.source !== 'newsletter' || Object.keys(data.segment).length !== 1 ||
      Object.keys(data.sent || {}).length || Object.keys(data.failed || {}).length || data.scheduled_at || data.sent_at) {
    throw Error(conflict)
  }
  return snap.id
}

export async function saveReviewedRoseDraft() {
  const campaigns = collection(db, 'marketing_campaigns')
  const candidates = (await getDocsFromServer(campaigns)).docs.filter(existingIssue)
  if (candidates.length > 1) throw Error(conflict)
  let photoUrl
  try { photoUrl = await approvedPhoto() }
  catch { throw Error(photoError) }
  const bodyHtml = reviewedRoseHtml(photoUrl)
  const target = candidates[0]?.ref || doc(campaigns, roseIssue.id)
  return runTransaction(db, async transaction => {
    const current = await transaction.get(target)
    if (current.exists()) return verifyExisting(current, bodyHtml)
    if (candidates.length) throw Error(conflict)
    transaction.set(target, {
      issue_key: roseIssue.id, name: roseIssue.subject, subject: roseIssue.subject, preheader: roseIssue.preheader,
      bodyHtml, design: null, segment: { source: 'newsletter' }, status: 'draft', sent: {}, failed: {},
      created_at: serverTimestamp(), updated_at: serverTimestamp(),
    })
    return target.id
  })
}
