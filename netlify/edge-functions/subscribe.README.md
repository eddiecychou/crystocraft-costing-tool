# Website newsletter handoff

Release candidate, 6 December 2026. See the [rollout and rollback checklist](../../docs/plans/V8.20-NEWSLETTER-RC.md) and [full-store staging results](../../docs/plans/V8.20-NEWSLETTER-HOSTED-STAGING.md). The public URL stays `/api/subscribe`. The candidate implements it in the Node function `netlify/functions/newsletter.js` so Firestore can serialize consent and mail claims. WordPress posts to that single route. The two delivery switches default to off.

## WordPress cutover

WordPress CLI confirmed that Custom Code posts 57615 and 57616 were both published. Read-only public HTML on 6 December showed both the direct OC popup handler and the Mailchimp mirror on each of the five WPML homepages. English, Traditional Chinese, Japanese and French had a footer form posting to the Mailchimp list ending in `id=322f7737b7`. Spanish had the same HTML widget with a label and branding but no working form. The list's current account status was not tested.

| WPML language | Footer template | Newsletter HTML widget |
| --- | --- | --- |
| English | 67 | e8ee6db |
| Traditional Chinese | 20847 | e8ee6db |
| Japanese | 60856 | e8ee6db |
| French | 65275 | e8ee6db |
| Spanish | 65278 | e8ee6db |

1. On the authorized staging clone, export the current five Elementor footer templates **and** Custom Code posts 57615 (mirror) and 57616 (popup), including their content, publication state, display conditions and priority. Verify IDs, assignments and WPML relationships on that host. The corresponding Workbench procedure starts in `SEO/START-HERE.md`. Use its checked write/receipt workflow for supported edits and each linked translation's assigned WPML editor. Keep the existing newsletter headings.
2. Replace the **entire HTML content** of widget e8ee6db in each template with `<div data-cc-newsletter-footer></div>`. Remove the old form action, validation script and branding inside that widget. Keep the Mailchimp-for-WooCommerce plugin and unrelated integrations in place.
3. Set 57615 to draft. Replace **all** of 57616's code with the generated snippet below, location `<head>`, Entire Site. Stage the footer and snippet changes as one cutover. A visitor opens the popup with the email-updates button on a language homepage. The footer works wherever its template renders. Both show the same opt-in copy and optional email interests. The CSS continues to hide the old Mailchimp modal.
4. Generate the snippet for the **isolated OC preview**. The argument is the API URL, not the WordPress URL. Paste the full output including the style and script tags. The checked-in `newsletter/elementor-newsletter.html` already targets the historical production OC host and is for a separately authorized production cutover.

   ```sh
   node newsletter/build-wordpress.mjs https://YOUR-OC-PREVIEW.netlify.app/api/subscribe > /tmp/elementor-newsletter-preview.html
   ```

5. Clear the Elementor element/CSS cache and host page cache. In each language verify exactly one footer form, a homepage-only visitor-opened popup, localized privacy links and one OC POST per submit. Simulate a 503 and retry. Verify no request to Mailchimp and no automatic modal on shopping, enquiry or account pages. Stop the cutover on any live/staging configuration mismatch.

## OC behavior and rollout

- **Marketing → Contacts → Website newsletter subscriptions** opens a paginated, read-only consent view. Server-only `website_newsletter/{normalized-email}` holds submitted wording and version, locale, source, page without query/fragment, voluntary retail/trade interests, requests and confirmation time. Client Firestore rules already default-deny this collection. The review API checks Firebase authentication and the marketing module. There is no list export to personal outreach.
- **Marketing → Campaigns → Website newsletter** previews the actual welcome in each language. The monthly editor saves a normal `marketing_campaigns` document with `status: draft` and `segment.source: newsletter`. Its saved preview is available from the Campaigns list. It has no send action, recipient fan-out or schedule.
- Register the OC Functions Firebase service account with the existing server variables (`VITE_FIREBASE_PROJECT_ID` or `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY`). Use an isolated Firebase project for hosted preview. Set `SUBSCRIBE_ALLOWED_ORIGINS` to exact comma-separated WordPress origins. Preview should include only the staging origin.
- For controlled mail verification, set `NEWSLETTER_PUBLIC_URL` to the HTTPS OC origin, `NEWSLETTER_LINK_SECRET` to a persistent random server secret, and supply the existing `RESEND_API_KEY` in the Functions environment. Keep that link secret across releases so previous unsubscribe links work. Keep the signed Resend bounce/complaint webhook connected. Use a mock provider or controlled inbox and isolated credentials on staging.
- Leave `NEWSLETTER_CONFIRMATION_ENABLED` and `NEWSLETTER_WELCOME_ENABLED` unset or `false` in production. Intake-only mode records requests as pending and acknowledges receipt. Separately authorized enablement of confirmation sends a 24-hour link on eligible new requests. Opening the link shows a form. Its confirmation POST verifies the mailbox. Only a new confirmation while welcome is explicitly enabled can claim a welcome. Enabling either flag does not scan or send to existing records.
- A repeated request from a pending visitor can retry confirmation. A replay of a valid confirmation can retry an uncertain welcome with the same stored bytes and provider idempotency key for up to 23 hours from the first attempt. Beyond the safe retry window, leave the uncertain delivery for manual reconciliation in Resend. All sends recheck current suppression. A signed unsubscribe POST works with both the visible link's confirmation form and one-click email clients.
- Earlier contacts are held for newsletter review. Unsubscribe, hard bounce and complaint records keep suppression across repeat requests. Existing historical unsubscribe tombstones in `contacts/{email}` are honored on reads. Legacy campaign unsubscribe links now write the correct marketing contact and newsletter tombstone together. The import uses transactions to preserve restrictive status. No import or backfill is required for rollout.
- Existing Marketing Contact campaigns require a subscribed/emailable contact with a recorded opt-in date and exclude the old website capture. The batch sender loads the saved campaign by ID, rejects newsletter or draft records, and rechecks current address, eligibility and suppressions. Reload any old open Campaigns tab before sending an ordinary campaign. Retail Customer campaigns keep their own recipient rules. Newsletter preferences never establish a CRM relationship.
- Before any hosted release, follow `docs/skills/RELEASE-WORKFLOW.md`, including exact-commit CI and the candidate/production admin and customer sign-in gates. Verify customer denial of the private review endpoint. Obtain separate authorization for WordPress publication, OC deployment and any real delivery.

## Product content

The retail and trade buttons point to the [shop](https://www.crystocraft.com/products/) and [wholesale and corporate gifts](https://www.crystocraft.com/wholesale/). The December preview uses two existing product photos from the published [Crystal Fabric rose feature](https://www.crystocraft.com/blog/crystal-fabric-rose-figurine/), WP post 56842. Both the [red](https://www.crystocraft.com/wp-content/uploads/2026/05/CrystalFabricRoseRed1_1000x1000.jpg) and [light pink](https://www.crystocraft.com/wp-content/uploads/2026/05/CrystalFabricRoseLightPink1_1000x1000.jpg) photos were present in the rendered article and returned HTTP 200 as JPEG. Shop, wholesale, the article and all five privacy destinations returned HTTP 200. The monthly email is an unpublished draft for editorial approval.

## Rollback

1. Turn both newsletter mail switches off first. Preserve the newsletter records, signed link secret, unsubscribe handlers and webhook suppression. Keep the newsletter-aware unsubscribe/review service available for any already-issued mail.
2. Disable the newsletter UI and intake on WordPress together if needed. Restore the saved Elementor template/snippet revisions only as a coordinated change, purge both caches, and verify every language. Restoring historical code restores the old Mailchimp footer behavior. An interim plain footer without signup is safer if the historical intake is unavailable.
3. For OC, restore the last approved UI/build with the subscription and old-link suppression fixes retained if any links have issued. If restoring the entire historical OC build would lose suppression coverage, keep mail off and use a forward fix. Preserve all records and campaign drafts. Recheck with fictional data in the isolated environment.

## Reproduce local checks

With a fresh loopback Firestore emulator and a demo project, run the emulator suite. The browser test uses the installed Chrome and Playwright Core under `.qa-playwright`, an intercepted preview origin, the actual versioned Elementor payload and the real Marketing pages. It substitutes local services and the unrelated Unlayer editor. To replay from downloaded WordPress HTML, set `WP_NEWSLETTER_SNAPSHOTS` to a directory containing `en.html`, `zh-hant.html`, `ja.html`, `fr.html`, `es.html`. Without the snapshots it uses minimal local templates. The tests clear only their dedicated demo project IDs on loopback.

```sh
FIRESTORE_EMULATOR_HOST=127.0.0.1:8080 node --test qa/website-newsletter-emulator.mjs
FIRESTORE_EMULATOR_HOST=127.0.0.1:8080 node qa/website-newsletter-browser.mjs
npm run build
```

## Changed files

Paths are relative to the OC repository.

| Area | Files |
| --- | --- |
| WordPress and shared copy | `newsletter/wordpress.js`, `newsletter/build-wordpress.mjs`, `newsletter/elementor-newsletter.html`, `newsletter/content.js` |
| OC intake and private review | `netlify/functions/newsletter.js`, `netlify/functions/lib/newsletter.js`, `netlify.toml`; retires `netlify/edge-functions/subscribe.js` |
| Eligibility, unsubscribe and delivery | `newsletter/eligibility.js`, `netlify/edge-functions/lib/campaignEligibility.js`, `netlify/edge-functions/lib/firestoreService.js`, `netlify/edge-functions/send-campaign.js`, `netlify/edge-functions/unsubscribe.js`, `netlify/edge-functions/resend-webhook.js` |
| Legacy import | `migration/import_marketing_contacts.cjs`, `migration/merge_marketing_contact.cjs` |
| OC interface | `src/components/WebsiteNewsletter.jsx`, `src/pages/MarketingContacts.jsx`, `src/pages/Campaigns.jsx`, `src/domain/marketingContact.js`, `src/domain/campaigns.js`, `src/campaignApi.js`, `src/marketing/DailyDrafts.jsx` (excludes historical website-only leads) |
| QA | `qa/website-newsletter-emulator.mjs`, `qa/website-newsletter-browser.mjs` |
| References | This handoff, `docs/reference/API-REFERENCE.md`, `docs/reference/FIRESTORE-COLLECTIONS.md`, and the newsletter section of `docs/skills/MARKETING-WORKFLOW.md` |

## Local verification on 6 December 2026

- All 15 Firestore-emulator tests passed using fictional addresses. They exercised the configured Netlify function, the signed Resend webhook, existing campaign unsubscribe links, suppression across import, role checks, concurrent intake and idempotent welcome delivery after an ambiguous provider response.
- Chrome exercised footer and popup failure and retry in English, Traditional Chinese, Japanese, Spanish and French using copies of the published homepages, the replacement widget and the generated snippet. The tests used 390 px and 1280 px viewports. A simulated 503 carrying a misleading success body correctly displayed an error. Each retry produced one request to OC.
- Chrome followed an actual signed confirmation URL from the mock inbox, confirmed with a button, opened the welcome unsubscribe link and completed the opt-out. OC Contacts displayed the recorded evidence. Campaigns previewed the welcome and saved and reopened the monthly draft. Local checkout, enquiry and wholesale page fixtures retained their own form and had no popup launcher.
- The repository build and its prebuild suite passed, as did `git diff --check`. External WordPress scripts, hosted sign-ins, live WooCommerce transactions and real inbox delivery were outside the local preview. No hosted release, production send, migration or scheduled send was performed.
