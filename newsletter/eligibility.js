// A date from the old website popup was stamped for every submission, including
// mirrors. It is not evidence of verified website newsletter consent.
export function legacyCampaignEligible(contact) {
  return contact?.status === 'subscribed' && contact.emailable === true &&
    contact.source_import !== 'wordpress_signup' && !contact.audiences?.includes('website') &&
    typeof contact.optin_time === 'string' && Number.isFinite(Date.parse(contact.optin_time))
}

// Newsletter consent is recorded independently of the legacy outreach list.
export function newsletterConsentBasis(row) {
  if (row?.status === 'verified' && row.verifiedAt) return 'email-confirmed'
  if (row?.status === 'documented' && row.formConsentAt &&
      row.evidence?.version && ['footer', 'popup'].includes(row.evidence.source)) return 'documented-form'
  if (row?.status === 'documented' && row.legacyConsent?.receiptRef &&
      row.legacyConsent.reviewedBy && row.legacyConsent.reviewedAt) return 'documented-form'
  if (row?.status === 'documented' && row.requestedAt && row.ownerConsent?.source === 'owner-confirmed-website-newsletter-list' &&
      row.ownerConsent.attestedAt && row.ownerConsent.reviewedBy) return 'documented-form'
  return null
}
