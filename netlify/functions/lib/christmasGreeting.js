import { hash } from './subscriberCampaign.js'

// One owner-reviewed greeting, 23 December 2026 in Hong Kong. No switch on
// user-editable templates. Bind each exception to its original *full* snapshot,
// including the saved contact IDs. Pending shrinks as the scheduler makes progress.
const approvals = new Map([
  ['49ab9079-aec0-429d-a6d6-b8272090a094', { digest:'cfbd08ea366e301636ebc360aee557d3c03d658e865093b03877cc13f1278aa9' }],
  // Zero-based position in the digest-bound sorted list. Keep the owner's
  // exclusion even if the original suppression is removed before dispatch.
  ['1b8f6923-8824-4bbe-9783-a0b4c1f4003c', { digest:'9955dfc1a3ff006f105d52b427d77d7bbe2d24fa0a6847575c7f93bf4c422ee7', exclude:12 }],
  ['3e17ea53-b897-430a-bdb1-6e98f22ee526', { digest:'f36beddc712e1fe332dee998d96c94c072175dd48a7953056712e9cfea5e7300' }],
])

export function christmasGreeting(id, job, now) {
  const approval = approvals.get(id)
  if (!approval) return null
  const refs = job.recipientRefs || {}
  const frozen = Object.keys(refs).sort().map(email => [email,refs[email]?.id,refs[email]?.source])
  if (now < Date.parse('2026-12-23T00:00:00Z') || now >= Date.parse('2026-12-23T16:00:00Z') ||
      hash(JSON.stringify([id,job.messageHash,frozen])) !== approval.digest ||
      new Set(job.pending).size !== job.pending.length ||
      ![...job.pending,...(job.batch?.recipients || [])].every(email => Object.hasOwn(refs,email))) {
    return { hold:'Christmas greeting approval expired or no longer matches this batch.' }
  }
  return { excluded:frozen[approval.exclude]?.[0] }
}
