// A date from the old website popup was stamped for every submission, including
// mirrors. It is not evidence of verified website newsletter consent.
export function legacyCampaignEligible(contact) {
  return contact?.status === 'subscribed' && contact.emailable === true &&
    contact.source_import !== 'wordpress_signup' && !contact.audiences?.includes('website') &&
    typeof contact.optin_time === 'string' && Number.isFinite(Date.parse(contact.optin_time))
}
