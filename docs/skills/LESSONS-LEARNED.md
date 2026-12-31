# Lessons Learned — the Error Log (CRITICAL)

## Corporate Gifts · publishing independently costed sets

The original set draft deliberately blocked base publication. Simply unlocking that button would price all sizes from the same BOM. Rebuild the complete matrix inside one transaction with the pinned supplier quotes. A changed mould break may leave the rounded price unchanged. Include the cost inputs, previous publication and draft revision in the review check and tie the estimate acknowledgement to that exact preview. A failed review must leave the previous buyer prices intact.

Test the whole path with two sizes on the same product ID. Keep the set key through cart, quote save and retry, and verify a non-first quantity when converting the selected alternative to a PI. Changing one lead time must leave the other size untouched. Inspect the actual JSON for private fields. The presence of a valid selling price on screen cannot prove the API is safe. See [set costing](../plans/V8.20-CORPORATE-SET-COSTING.md).

## Corporate Gifts · cover and visibility

A hidden first member used to split the staff card. Check the full group before filtering. Keep hidden records available to staff, then build buyer labels and prices only for visible members. Store every member ID when ranking a group so changing its cover never moves it down the catalogue. Test a hidden preferred cover, a single visible member, zero visible members, sensitive photos and stale saves. See [Display order](../plans/V8.20-CORPORATE-PRODUCT-GROUPS.md).

## Rose video and Front Page

**25 December 2026 · D0610-001, Crystal Fabric Rose.** The first Marketing card and the Range cover both needed the faster turn. The previous Red 360° GIF had its own gallery identity.

- **Two selections need two checks.** Marketing saves a specific image URL. Save and reopen the new gallery entry, then use Change image on the intended card. Retiring the old entry first risks losing the card in the buyer catalogue. Keep unrelated cards and the second rose product untouched.
- **Keep the petal close-up when shortening the loop.** The 25 s, 24 fps master supplied 600 distinct frames. Playing those frames at 30 fps produced a 20 s loop at 640 × 640 and 4,870,044 bytes. The closest view runs from 12.6 to 16.3 s. Compare the sparkle, loop join and poster with the master before accepting a smaller encode. Choose dimensions and timing for each product.
- **Check the actual player.** The saved Range cover and first Marketing card matched. The admin player advanced from 18.90 s through rollover to 7.13 s after reload. Seven stills retained their order, captions and URLs. The old GIF was removed from the gallery. Separate buyer playback and storage deletion were unverified in this case.

[Replacement and diagnosis](PRODUCT-VIDEO.md#replace-a-gallery-video-and-its-front-page-card) · [Front Page controls](MARKETING-WORKFLOW.md#front-page-product-media) · [Product Design master and encoding record](https://github.com/eddiecychou/product-design/blob/6ae40dbe6996e0b96713469f2d89cac45da3b9e6/projects/2026-11-large-crystal-fabric-rose/11-rose-86/turn/Surface360/Slow/README.md)

## Product video · 24 December 2026

- **Check the exact product and file.** The Smooth-Spin and Crystal Fine Rock tumblers are different products. The labelled edit, earlier decanter cut and off-centre opening all looked plausible by name. Match the approved SHA-256, runtime, source generation and visible finish.
- **Use camera footage for motion.** Raising a GIF's output fps repeats frames. Check tilt, finger placement, glass type, reflections and real finish against the original. For a single-shot correction verify every later decoded frame.
- **Preserve the still-image contract.** Legacy GIF paths can serve JPEGs. Verify MIME, actual bytes, download naming, access checks and export dependencies before archiving. One shared hero does not establish coverage for all variants.
- **Separate publication from cache refresh.** The first decanter refresh timed out after a successful install. Read back the package and canonical pages before retrying. Use a fresh public MP4 filename and keep the previous dependency available for cached pages.
- **Inspect all placements.** Gallery, description, translations and accessory images can diverge. Verify actual playback, completion, pause and inline behaviour. Report emulation separately from physical hardware.

[Repeatable workflow](PRODUCT-VIDEO.md) · [Product IDs, evidence and recovery context](../../SEO/PRODUCT-VIDEO-20261224.md)

## Crystal swatch identity and display order

24 December 2026. The indexed chart omitted printed samples. The [live chart](https://www.crystocraft.com/blog/crystal-fabric/#samples) showed 100 Crystal AB Fabric backings. We named 91 existing records and filled nine gaps (39 and 61–68). The 17 printed Fine Rock samples belonged under Crystal Blue Light (001BBL). Moving those records preserved their IDs, labels, images and publication state. Crystal AB Rock White and Black stayed in place.

- **Match the photo and the full sample identity.** Fabric / Crystal AB / 61 · Midnight teal and Fine Rock / Crystal Blue Light / Midnight Teal are different samples. Inspect the live chart’s `a[data-code]` and original `href` when available. Check spelling variants such as OC “Rodamine Red” and chart “Rhodamine Red” before creating a duplicate.
- **Check the visible sequence.** The registry sorts by display order and ID, then groups slots by backing label. JavaScript enumerates integer keys ahead of other strings, so “10” can appear before “01”. Include the descriptive name, retain leading zeros and check every tile in both views. Keep Fine Rock prints in chart order.
- **Check notes separately.** The editor can retain the previous `notes_key` when the effect changes. The first record in an effect group supplies its notes key. Some moved records still carry the legacy Crystal AB key. Check the displayed notes again if the first sample changes.
- **Keep sample and production decisions separate.** White backing does not establish transparency. Confirm the physical colour, artwork, size, adhesive and application before production. A published sample does not confirm stock or a price.

See the [maintenance workflow](SKILL.md#maintain-crystal-fabric-and-crystal-fine-rock-swatches).


## Recover a missing browser service on Eddie’s Mac

23 December 2026. A browser worker requested 26.1215.61830 after the app, config and cache had moved to 26.1218.42203. Chrome and its extension were working. Diagnose a missing versioned `browser-service.mjs` separately from OC connectivity or login errors.

Check `launchctl print "gui/$(id -u)/com.eddie.codex-browser-check"` and the requested link under `~/.codex/plugins/cache/openai-bundled/browser`. Eddie’s local login agent watches the cache and config. It checks the configured path and compares service bytes with ChatGPT.app before restoring links for recent versions. Check the actual link target even if the agent exited successfully. The script and version history live in `~/Library/Application Support/CrystocraftBrowserCheck/`. This is a local installation, independent of OC deployments.

Once the missing path resolves, retry the failed initialization with a fresh kernel in the authorized session. Verify the intended Chrome profile and read-only tab listing. Reuse a working client for tab problems. Keep the managed configuration and trust boundaries intact. A bundle path outside the trusted cache failed validation and a standalone worker lacked current-turn access. The automatic check restored a removed test link and a fresh worker connected. If the layout changes or validation fails, report the mismatch before further writes.

## Verify supplier quote files by content

23 December 2026. Three Yama quote uploads retained the PNG filename but each returned a 157,714-byte JPEG. Linking one supplier original through [Choose supplier file](SOURCING-HUB.md#preserve-original-quote-images) restored the original 552,428 bytes on all three downloads. A successful HTTP response, visible preview or filename alone cannot establish file integrity. The PU alternative preserved Feihong’s preferred status. Check the saved record after a timeout before attempting a second submission.

## Product Design files · 18 December 2026

- Mac sync uses a stable project and file ID plus SHA-256. A changed draft gets one new revision. Identical content must not create another entry. Respect the deletion register until explicit OC recovery. Test a retry, a deleted local edit and a same-ID restore using a disposable fixture.
- In `ProjectAssets.jsx`, expand **Design files & versions** before checking rows. Thumbnails default on and load near the viewport. Check an image, PDF page one and an STL-backed model on desktop and mobile. Keep separate display STL files below 3,000,000 bytes and original bytes intact. Preserve the bounded queue and unsupported-file fallback.
- Firestore returns OC save order. Sort visible rows with `latestModified` in `src/domain/pdAssets.js` after filtering. Prefer original `modifiedAt` descending, then OC `at` for missing dates and ties. Keep history ordered by version. Test an old original uploaded last.
- Pass the Mac mtime to the File constructor. The admin date operation in `netlify/functions/lib/pdAssets.js` checks active status, version and original hash in a transaction. Update only current metadata. Read back the date and verify unchanged version, checksum and save time. Preserve immutable history.
- Release 8fcb47d3 verified 231 files in 25 projects and all 14 Rose rows in Finder order. Run `node --test qa/pd-modified.test.mjs qa/pd-asset-preview.test.mjs` and the Mac watcher tests in Product Design under `tools/oc-design-sync`. Verify the installed watcher separately.

## WPML catalogue releases · 24 December 2026

- **A working URL can conceal a translation gap.** Suncatchers had 56 working URLs but only 28 native product records. Check WPML with fallback disabled. Compare raw taxonomy assignments with the language-filtered result. Spanish and Traditional Chinese needed native categories.
- **A busy server can interrupt a claimed batch.** Spanish stopped after two of four draft writes. Reconcile the two IDs and submit only the untouched pair. Keep the original partial receipt and the recovery receipt together.
- **The selector and grid have separate link sources.** Check both and the visible language switcher. A successful cache request cannot prove the right product opened.
- **WooCommerce can omit the product argument.** The first label test passed with a product object. The live template passed an empty string. Test both calls, guard the current product and check the original option value remains purchasable.
- **Compare gallery content before counting.** Translated media IDs can differ. The long teardrop page repeats the same seven images twice in the English markup too. Confirm file order before treating this as duplication.

See the [release skill](WPML-CATALOGUE.md) and [verified URL register](../../SEO/SUNCATCHERS-LINKS-20261224.csv).

## Check Chinese quotation remarks in the rendered PDF

12 November 2026. An unspaced Chinese remark flowed from Description into the
quantity and price columns. The quotation table now uses Unicode line-break
positions as invisible wrap points. Keep the original text and verify the
rendered line bounds as well as the text. The real one-page quotation and a
fictional three-page quote with long Chinese item and tier remarks passed.

## An issued invoice number is not a completed recovery request

12 November 2026: initial Direct Invoice status treated a linked SI as complete,
although its accounting update could still be pending. A retry returned success
without populating invoice amounts/references. Keep a distinct recoverable
follow-up state and resume the pinned first operation. Never switch an old
request to the latest split/reissue. Verify lost acknowledgments and exact
persisted financial values/counts, not only the issued SI or a success label.
PI original size limits must also cover frontend selection, server descriptors
and actual Storage bytes; a small JSON request can describe a very large file.
[Correction, tests and release evidence](../plans/V8.20-SHIPPING-RECOVERY-RELEASE.md).
Release probes must follow the actual role contract: customer approval status is
not an admin profile requirement. Management exports can mask server credentials;
validate the export before using it in a local probe and never treat a masked-key
401 as evidence that the deployed function is broken. Do not alter profiles or
rotate credentials just to satisfy a mistaken verification assumption.

## Remove inherited execution as well as named function grants

8 November 2026, SH-05A: revoking anon/authenticated from a PostgreSQL function
does not remove EXECUTE inherited from PUBLIC. Check effective privileges and
role inheritance, retain the existing server grant and apply the narrow ACL
change transactionally. Publish a new function definition and its private grants
in one transaction in canonical setup too. Guard overload/owner/search-path drift,
verify the unchanged function definition and roll back on unexpected inherited
access. Never test a financial permission gap by allocating a production number.
Real disposable PostgreSQL role/transaction tests provide evidence that a mocked
REST response cannot; still distinguish fictional JWT/transport from live role
and catalog verification. [Migration and checks](../plans/V8.20-INVOICE-ALLOCATOR-PERMISSIONS.md).

## Business-card files need protected bytes and actual saved contact identities

7 November 2026: reuse supplier upload ergonomics, not shareable download-token
URLs or the public Office viewer. Customer cards/documents are a separate private
subcollection/prefix, with original bytes/names preserved and independent viewing
thumbnails. Backend role checks and client rules must both enforce CRM-only access
for every preview/download; a linked customer's own company is still refused.

Contact normalizers can generate transient IDs or repair duplicates on read.
File links must use actual uniquely saved IDs, without writing normalized contacts
back as an upload side effect. Card OCR is not permission to create/merge contacts
or enroll/send marketing. Duplicate/retried originals preserve existing metadata;
explicit descriptor edits need revisions. Customer merge must carry file metadata,
remap links, preserve original storage provenance/collisions and remain resumable.

PDF.js 6 destroys the loading task rather than the document proxy. Encapsulate
that lifecycle, verify real first-page thumbnails and multi-page previews, and
retain originals after preview failure. Type binary requests explicitly and use
bounded chunks for Netlify; read saved originals back with exact filenames/hash.
[Implementation, worked case and release verification](../plans/V8.20-CUSTOMER-FILES.md).

8 November production verification: also test anonymous direct GCS object URLs,
not only Firebase media endpoints, and inspect saved object metadata for absence
of download tokens. A rules denial alone does not establish bucket/object IAM
privacy. Keep internal objects private/no-store and never broaden IAM to make a
QA upload pass.

One anonymous verification request timed out after an original was already saved
and downloaded. The app was not changed for this network failure: bounded
read-only retries and Node's longer address-family connection fallback completed
the check. Resume by inspecting the existing company/hash record; do not blindly
upload again. For PDF preview QA, wait for completed canvas rendering/pixel change
as well as the page label before saving a screenshot. This is verification
timing, not evidence that a label alone proves the next page rendered.

## Financial retry safety and effective function grants need live contract evidence

7 November 2026: a metadata-only review confirms the deployed SI allocator creates
a new number on every successful call. Its database transaction covers SI/UC,
while the later Firestore reference write is separate. A lost response or failed
link requires persistent per-operation identity and staged recovery, not another
ordinary allocation or a blanket one-invoice-per-order constraint. No live
allocation or historical duplicate audit was performed.

The function also retains PUBLIC EXECUTE: named anon/authenticated revokes did
not remove inherited execution. Inspect effective privileges and overloads before
claiming service-only access. Prepare a narrow reviewed grant change and preserve
service access; do not prove an unsafe allocator path by issuing production
numbers. The gap is documented, not repaired by the review.
[Contract, proposed hardening and recovery plan](../plans/V8.20-INVOICE-ALLOCATION-RECOVERY-REVIEW.md).

Customer invoice exports must choose approved accounting payable independently
of positive-deposit row visibility, including approved zero. Keep the actual
payment helper/renderer/exporter in fictional tests. Read saved PDF/XLSX artifacts
back and distinguish local fixtures, served-renderer read overrides, fresh real
role checks and native browser Save-dialog evidence.
[SH-03 correction and release evidence](../plans/V8.20-CUSTOMER-INVOICE-PAYABLE-FIX.md).

## Crystal costing must reuse private records and the actual permission API

6 November 2026: `useCan()` returns a predicate; `useCan('supply')` still returns
that function and is truthy for every role. Call `const can = useCan()` then
`can('supply')`. Use the actual AccessContext in privacy tests; a fixture that
substitutes a boolean can hide this error. Supply-only Firestore/Storage rules
remain the boundary, but unauthorized controls must neither mount nor fetch.

Crystal catalogue variants are customer-readable. Put supplier linkage only on
the existing private internal component, keep its original quote/PDF and use
the actual variant document ID, not its human code. Linking is not permission
to replace stock mappings, approved costs or preferred suppliers. The existing
`crystalCosting.js` is a different stone-price library; the new supplier link
module is `crystalSupplierCosting.js`.

Reuse workflows by contract, not visual resemblance: Corporate quote editing
protects attachment-only updates, while legacy Range editing auto-extracts files.
Likewise Crystal image files are immutable/protected; the Corporate gallery's
replacement/token-URL model is unsuitable. Photo refresh must retain unsaved
catalogue text and its original revision, and route changes must isolate editors.
Supplier-page reads must not delete unresolved historical quotations.
[Scope, migration and verification](../plans/V8.20-CRYSTAL-SUPPLIER-COSTING.md).

## Saved values and customer identities need distinct editing lifecycles

3 November 2026: loading a recorded Woo checkout total into a general form header
activated a stored-record validator during edits. Validate live form totals with
a current computed value while retaining saved checkout values for allocation;
keep genuine accounting reasons and stored-record audits. Error state must render
beside submit in edit/direct/quote modes as well as the import card. Test actual
failed saves, not only allocation failures. Customer route changes must isolate
page state and abandoned async reads; a storage-key initializer alone does not
react to a new customer. Use actual Router A→B→A/delayed-read cases and same-instance
section tests. [Fix and release status](../plans/V8.20-SAVE-AND-CUSTOMER-NAVIGATION-FIXES.md).

## Woo fields need normalization and page-load coverage

3 November 2026: an import mapper can carry a value that the canonical order
normalizer or header-load whitelist silently drops. Test the actual mapper →
normalizer → saved form → allocation → save/reopen chain. Checkout currency/total
and recorded HKD bank payout are distinct; never infer settlement from a rate or
transaction net. Missing is not known zero: skip unknown-total registry fill
when the endpoint coerces null to zero, preserving the issued invoice and warning.
Historical review/backfill is separate; pending un-invoiced registry blanks are
not issued-record discrepancies. [Evidence](../plans/V8.20-WOO-INVOICE-DATA-FIX.md).

## L-75 · A catalogue ending in portrait changed page context and added a blank sheet

- **Symptom (30 Oct 2026):** mixed-size catalogues retained all content but ended
  with an empty page. Assigning a landscape named page to the root fixed ordinary
  endings; a separate portrait-ending PDF still added a blank landscape sheet.
- **Root cause and fix:** Chromium returned from the final sheet's named page
  context to a different root context. `cataloguePrintStyles.js`, mounted only
  by CataloguePreview, retains the named context on html/body and selects portrait
  when `.catalogue-sheet--portrait.cat-last-sheet` is present. Sheets keep their
  individual orientation; clipping or shrinking text is not the correction.
- **Verification lesson:** save the actual PDF, including a portrait final sheet;
  a preview count or browser layout alone is insufficient. Four saved cases
  (8/13/18/13 pages, 52 total) retained all photos/text with no blanks/cropping.
  Chrome Save as PDF preserved mixed A4 sizes; this Mac's Open PDF in Preview
  export branch produced uniform Letter pages and failed. Do not generalize this
  route limitation to opening an already saved PDF. [Final PDF evidence](../plans/V8.20-CATALOGUE-PDF-REVIEW.md).

## L-74 · Navigation lost the running status; a null hook fixture missed the new state contract

- **Symptom (25 Oct 2026):** leaving Dashboard did not stop summary generation,
  but returning reset Updating and allowed another Update. After release, the
  GitHub emulator job failed because its workspace fixture replaced the new hook
  with null, despite local build and live role checks passing.
- **Fix:** `summaryUpdate.js`/`useSummaryUpdate` own a tab-wide in-flight promise,
  source period, progress and retained errors outside page lifecycle. Acquire
  that promise before notifying/rendering to prevent rapid/remounted duplicate
  starts. Keep the actual hook/store in the fixture and isolate the AI boundary.
  In-tab navigation survives; reload/closing the tab can interrupt the client job.
- **Release lesson:** verify navigation/failure/retry against the actual page and
  require both exact-SHA GitHub jobs before deployment. A local build or one job
  does not validate a changed stateful fixture. [Status implementation](../plans/V8.19-SUMMARY-UPDATE-STATUS-RELEASE.md),
  [CI incident and permanent guard](../plans/V8.19-GITHUB-RELEASE-GATE.md).

## L-73 · JSON key order made identical quote attachments appear changed

- **Symptom (29 Oct 2026):** Save Changes stayed on the quote form. Its concurrent
  attachment warning was above the screenshot/viewport. Identical nested maps
  with reordered keys reproduced the rejection in the actual transaction.
- **Fix:** `firestoreValue.js` compares values recursively, ignoring map key order
  but preserving field presence, types, array order and timestamps. Keep genuine
  conflicts blocked; focus errors beside the save controls while retaining edits.
  Attachment-only writes still preserve concurrently approved commercial fields.
- **Verification lesson:** test both equal reordered maps and real URL/metadata/
  array changes. Do not remove conflict checks or resave pricing to make a file
  addition succeed. The original tab's hidden cached baseline was not inspected;
  the reproduced bug does not prove that every historical conflict was false.
  [Actual-form/browser and release evidence](../plans/V8.20-SUPPLIER-QUOTE-SAVE-FIX.md).

## L-72 · A file attachment must not re-extract or round an existing approved quote

- **Requirement (21 Oct 2026):** support USD 1.222 unit costs while linking an
  existing supplier PDF, preserving approved prices, quantity, tooling, notes,
  supplier preference and the same hidden Concept/image.
- **Implementation lesson:** main/tier inputs use step 0.001 and display stored
  values unchanged, including higher precision. Do not round on load or write.
  Existing-quote file additions bypass AI extraction; unchanged commercial fields
  use an attachment-only transaction. Reuse the supplier file by URL/identity,
  without duplicate product/quote/upload records. New-quote extraction remains.
- **Verification:** actual-form upload/link/reopen and concurrent-edit fixtures
  cover exact values and zero extraction calls, followed by independent live
  readback of the authorized existing quote. Supplier terms belong in structured
  quote fields, not customer-facing product copy. [Precision/attachment record](../plans/V8.19-SUPPLIER-QUOTE-PRECISION-RELEASE.md).

## L-71 · Browser download observers stalled despite requested timeouts

- **Symptom (30 Oct 2026):** Cua `downloadMedia` stalled for about 50 minutes;
  a `waitForEvent('download')` attempt stalled for about 19 minutes despite a
  short requested timeout. An unawaited observer still stalled the whole cell.
  Native foreground actions also became unreliable when the owner changed work.
- **Finding:** the tool timeout was not an effective deadline in this session.
  This does not establish that all browsers/tools behave the same way. No-file
  or `ERR_BLOCKED_BY_CLIENT` output alone did not identify an application cause.
- **Working procedure:** use a dedicated authorized QA tab and supported normal/
  native clicks with bounded local file readback. Inspect for an already-arrived
  file before retrying. Coordinate native foreground use; inspect fresh AX state,
  focus/paste/read back the actual address field before navigation. Do not retry
  the stalled observer/helper loop or bypass a tool URL-policy refusal. Procedure:
  [OC image-download skill](oc-image-downloads/SKILL.md).

## L-70 · Valid image bytes and green CI did not prove a customer's download click

- **Symptom (30 Oct 2026):** the Range customer gallery endpoint returned valid
  images, but ordinary Chrome clicks did not establish a completed saved file.
  The first candidate passed both GitHub jobs and role checks and was not promoted.
- **Correction:** `FigurineDetail.jsx` now cancels navigation/propagation and
  appends, clicks and removes one temporary named native anchor, retaining the
  rendered href/download attribute. `qa/range-download-click.test.mjs` renders
  the actual page and checks exact displayed names, both source types, navigation
  prevention, a single download action and cleanup without changing product data.
- **Verification lesson:** require an ordinary customer Chrome click, newly saved
  filename, fully decoded/hash-matched image and retained product page. HTTP,
  helper-download and event-only results cannot replace that proof. A new pinned
  origin also showed Chrome's normal multiple-download prompt; allowing it only
  for that authorized test origin resolved repeated-download blocking. Do not
  infer one cause from `ERR_BLOCKED_BY_CLIENT` or disable global protections.
  Final source `20356b35` passed all 37 image regressions, exact-SHA CI and both
  roles on candidate/production; WordPress/Firebase click readbacks passed.
  [Release evidence and exact browser/origin distinctions](../plans/V8.20-RANGE-CUSTOMER-DOWNLOAD-CLICKS.md).

## L-69 · A valid image failed to download because its filename was Unicode

- **Symptom (30 Oct 2026):** Chrome showed “Site wasn't available” for the bottle
  images. The same source returned HTTP 500 with its real em-dash filename and
  HTTP 200 with an ASCII filename.
- **Root cause:** raw Unicode in `Content-Disposition` threw a ByteString error
  while constructing the response, after the upstream fetch succeeded.
- **Permanent fix:** `download-image.js` uses a quoted ASCII fallback plus RFC
  5987 UTF-8 `filename*`, sanitized controls/path separators and code-point-safe
  truncation. Preserve existing URL/bucket/redirect/size/normalization policy;
  changing product names is not the fix. Actual-handler regressions cover Chinese,
  accents, emoji, quotes, empty/long names and byte/security invariants; they run
  in `test:product-images` and required CI. All five real production bottle image
  downloads decoded and matched hashes. [Release evidence](../plans/V8.20-IMAGE-DOWNLOAD-FILENAME.md).

## L-68 · Adding a stock item disappeared at the reservation stage

- **Symptom (29 Oct 2026):** after reserving crystals, staff could edit existing
  quantities but could not add another item. Packaging had the same restriction.
- **Root cause:** `OrderInventoryIssue.jsx` put the picker/Add line controls only
  in the open-state branch. The reserved branch omitted the add control even
  though the metal-component panel already supported it. Its shared addition
  helper also posted stock before separately appending the saved order row.
- **Released fix (29 Oct 2026):** reserved Crystal/Packaging cards expose an
  additional-item picker and confirmation. `addReservedLine` commits the row,
  movement and reserved balance together, using a per-class sequence and current
  stage/code/duplicate guards. **MUST** check every stock class at both open and
  reserved stages; **MUST NOT** require releasing all existing stock to add one
  new item. Post-production edits remain locked. Fourteen actual-Firestore cases
  and isolated real-card browser checks cover additions without replacing or
  duplicating existing reservations. Released `b840a711` after both GitHub jobs
  and fresh admin/customer candidate/production gates passed. Evidence:
  `../plans/V8.20-RESERVATION-ADD-ITEM-FIX.md`.

## L-67 · A PO code change retained a stale stock link; repeated targets concealed missing receipts

- **Symptom (29 Oct 2026):** PU260076 listed six different colour codes, while
  its received rows all displayed red. Actual stock contained only the first
  102 red pieces although saved rows claimed all 416 had been received.
- **Root cause:** editing a line code kept the previous `linked.component_id`
  and default red description. Receiving trusted that stale link. Each repeated
  target then reused the same class/SKU/generation movement ID, so subsequent
  quantities were skipped as retries while all six receipt rows were saved.
  Individual movement writes and the final PO update were not one transaction.
- **Permanent fix:** `poReceiptModel.js` replaces links on code changes, validates
  identity and groups repeated targets before assigning movement IDs.
  `poReceive.js` commits balances, append-only movements and PO state atomically,
  with stale-source/retry/generation guards. Reversal reads actual ledger amounts.
  **MUST NOT** trust a link whose stock code conflicts with its PO line, or mark
  receipt rows that did not commit with their movements. **MUST** aggregate
  repeated targets, preserve source indices and test real transactions/concurrent
  retries. Legacy repair must review actual movements and add only verified
  missing deltas, retaining the original movements and audit baseline.
  Ten model and fourteen real-Firestore regressions pass. Both exact-SHA GitHub
  jobs and candidate/production role gates passed before the authorized live
  correction: only +314, original +102 red unchanged. Evidence:
  `../plans/V8.20-PO-RECEIPT-FIX.md`.

## L-66 · Product photos exceeded live Storage's two-document budget

- **Symptom (19 Oct 2026, candidate only):** staff could upload verified photographs,
  but approved-customer card photos returned 403 and catalogue PDF download failed.
- **Root cause:** Storage rules read the user, product and image documents. Live
  cross-service rules permit two distinct Firestore documents; the local emulator
  accepted three and gave a false positive. The fresh customer byte/PDF gate caught
  this before any app production push.
- **Fix:** customer product bytes use the narrow Node /api/crystal-product-media gate:
  revoked-token check, current profile/capability, published parent/image and exact
  current immutable path, fixed bucket, image MIME/size allowlist, private no-store.
  Direct customer Storage reads stay denied. Staff can verify pending bytes under
  existing product/image identities. 35 catalogue/media tests and 218 combined
  emulator assertions pass, and both actual candidate roles/photos/PDF now pass.
  **MUST NOT** add a third cross-service document to a Storage rule; **MUST** verify
  actual customer bytes and document exports on the candidate/current production.
  Source: netlify/functions/lib/crystalMedia.js; evidence:
  ../plans/V8.19-CRYSTAL-CATALOGUE-RELEASE.md.

## L-61 · A masked build key broke login and was reported as a bad password

- **Symptom (15 Oct 2026):** Eddie could not sign in after the B0016 app release.
  The page said "Invalid email or password" although the original enabled Auth
  account and approved admin profile were intact.
- **Root cause:** a manual isolated-worktree build consumed Netlify CLI's masked
  Firebase API key. The served bundle had a 20-character mask; Firebase returned
  HTTP 400 `API key not valid`. A blanket Login catch mislabelled configuration
  failure as credential failure. MCP/emulator/build checks did not test app Auth.
- **Permanent fix:** `vite.config.js` calls `scripts/firebase-build-config.mjs`
  for every build and fails closed on masked/missing/placeholder/malformed keys
  or a wrong OC project. `src/loginError.js` distinguishes configuration errors
  without enumerating accounts. Eleven regression tests cover these cases.
  **MUST NOT** build from masked secret getters. **MUST** probe Firebase using
  the actual served bundle key after release and have the owner verify password
  sign-in. Do not reset passwords or rewrite roles speculatively. This is NOT
  L-01's old self-heal demotion. Evidence: `../plans/LOGIN-CONFIG-INCIDENT-2026-10-15.md`.
  **Owner-required gate:** `RELEASE-WORKFLOW.md` now requires fresh admin AND
  approved-customer sign-ins on candidate/current production, role/data/access/
  refresh checks and per-role evidence. Missing access is BLOCKED, not SKIP. The
  earlier restored-admin-session evidence alone does not meet this stronger gate.

> Every significant failure and its **verified permanent fix**, code-linked.
> Read this before "fixing" anything that feels familiar. **After any new
> incident, add an entry** — this file is how the same mistake stops being made
> twice.
>
> **Required template (failure-driven — record the failure that caused the fix,
> never just the change):**
> - **Symptom** — the observable wrong behaviour (what broke, for whom).
> - **Root cause** — *why* it happened, at the mechanism level.
> - **Permanent fix** — what makes it structurally impossible to recur, plus the
>   **MUST/MUST NOT** rule it establishes and the exact file(s).
>
> A changelog line that says only "changed X" is not a lesson — without the
> failure and the cause, the next person re-derives the bug. Ordered roughly by
> blast radius. Related boundaries: `ARCHITECTURE-RULES.md`.

---

## L-01 · Admin account silently demoted to `pending` (TWICE)

- **Symptom.** The real admin `eddie@uart.com.hk` was found flipped to
  `role:'customer', status:'pending'` on two separate occasions, locking it onto
  `PendingScreen`.
- **Root cause.** A "self-heal" `useEffect` in `src/App.jsx` auto-created a
  pending-customer `users/{uid}` doc whenever `useProfile`'s live `onSnapshot`
  reported the signed-in user's doc as missing. A live listener can transiently
  report a real, long-lived doc as "missing" (auth-token/cache race). A first fix
  (delay + re-confirm against the server) was **not** sufficient — it fired again.
- **Permanent fix.** The effect was **removed entirely** (V8.3), not patched a
  third time. **MUST NOT** ever auto-write an existing `users/{uid}` doc from a
  live `onSnapshot`/cache signal — not `role`, not `status`, not in any project.
  See the August incident in `PROJECT-PLAN.md`. Never recreate a missing
  profile during ordinary sign-in.
- **False pending screen (2026-12-31).** A time-matched read showed an
  approved buyer while the site displayed “Awaiting approval”. Disabling
  Firestore during sign-in reproduced that screen for approved buyers, admins
  and staff. The original browser's failure trigger is unknown. Check the Auth
  UID, server profile, historical state if available and audit trail before
  considering any account action. A login stamp alone cannot prove access.
  Only a server-confirmed pending customer may see the approval message.
  Reconnect read-only, discard stale callbacks and test account switches.
  Staff without Supply must never mount the production stock listeners.
  Keep `qa/portal-profile.test.mjs`, `qa/portal-access-ui.test.mjs` and the
  required Chrome regression `qa/login-recovery-emulator.mjs`. Test both
  first login and reconnecting with a cached profile before every release.
- **Auditability (added 2026-09-02).** Both demotions were only *noticed*, never
  *explained* — there was no record of what wrote the doc or when. `AccountEdit.jsx`
  now appends to `audit_logs` on every `role`/`status`/`account_type` change
  (`../reference/FIRESTORE-COLLECTIONS.md` → `audit_logs`; append-only, admin-read). A future
  unexplained flip leaves a trail. **TODO:** the invitation-approval path
  (`netlify/functions/portal-invite.js`, Admin SDK) and price-group edits are
  not yet audited.

## L-02 · `send-email.js` was a real open relay

- **Symptom.** External review flagged, confirmed live: anyone could POST to the
  endpoint and make Crystocraft's Resend account email an arbitrary recipient.
- **Root cause.** The endpoint trusted a client-supplied `payload.email` as the
  send-to address with **zero authentication**.
- **Permanent fix.** Every call now requires a verified Firebase ID token; the
  recipient is **derived server-side** (`enquiry` → the token's own email claim;
  `account_approved` → admin + a Firestore lookup by uid), never from the request
  body. `src/notify.js` attaches the caller's ID token. **MUST** derive
  outbound-email recipients server-side from a verified identity — never trust a
  body-supplied address. (`ARCHITECTURE-RULES.md` §0; `PROJECT-PLAN.md`.)

## L-03 · Firestore open-relay analogue — the UI is not the boundary

- **Symptom / risk.** A page hidden from a role in the UI is still reachable by
  URL or by a direct SDK call; `AccessContext` even defaults to `'admin'`.
- **Root cause.** UI gates (`access.js`, `<Gate>`, sidebar filter) are
  convenience, not security.
- **Permanent fix.** `firestore.rules` + `storage.rules` are the only real
  boundary. **MUST** enforce every confidentiality/role rule there, keep the
  5-place `production` contract in sync, and re-run `qa/rbac-rules.test.mjs` on
  any rules change. (`ARCHITECTURE-RULES.md` §2.)

## L-04 · Resend 422 — tags must be ASCII (and the reversibility trap)

- **Symptom.** A campaign/personal send failed outright with Resend 422: *"Tags
  should only contain ASCII letters, numbers, underscores, or dashes."*
- **Root cause.** `marketing_contacts` doc ids **are the contact's own email
  address** (`idFromEmail` → `jane@example.com`, not an auto-id), and that raw id
  went straight into a Resend `mc_id` tag. CJK/spaces/punctuation in a
  customer/campaign name hit the same wall.
- **Permanent fix.** A shared normalizer `netlify/edge-functions/lib/resendTags.js`.
  **The first fix normalized lossily** (`customer@example.com` →
  `customer_example_com`) — sends succeeded but silently broke
  `resend-webhook.js`'s later doc lookup by that same tag value, killing every
  delivered/opened/bounced correlation. Corrected same session: **MUST** use
  `encodeTagId` (base64url — its alphabet is a subset of Resend's allowed set, so
  ASCII **and** reversible) for any id the webhook must decode back to a doc;
  `normalizeTagValue` (lossy) only for purely decorative tags. (`MARKETING-WORKFLOW.md`
  §5; `PROJECT-PLAN.md` V8.3.)

## L-05 · A shared helper with no default export broke the ENTIRE deploy

- **Symptom.** A whole Netlify deploy failed, blocking every unrelated same-day
  fix from going live.
- **Root cause.** `netlify/edge-functions/_auth.js` was a shared helper (not a
  route), but Netlify's bundler **auto-scans every top-level `.js`** under
  `netlify/edge-functions/` and requires each to export a valid default handler,
  regardless of `netlify.toml` routing.
- **Permanent fix.** Shared helpers **MUST** live in the
  `netlify/edge-functions/lib/` subdirectory (not auto-scanned). Established
  pattern: `lib/auth.js`, `lib/resendTags.js`, `lib/draftMemory.js`. When adding
  an edge function, also add its `[[edge_functions]]` block to `netlify.toml`.
  (`ARCHITECTURE-RULES.md` §6.)

## L-06 · `normLine` silently drops any un-whitelisted line field

- **Symptom.** A new field added to an order/PI line (e.g. `hide_total_qty`) just
  didn't persist — no error.
- **Root cause.** `src/shipping.js` `normLine` is a **strict allowlist**; order/
  PI/invoice lines are deliberate free-text snapshots, so anything it doesn't
  name is dropped on the way to Firestore.
- **Permanent fix.** **MUST** add the key to `normLine`'s whitelist whenever a new
  line field is introduced. Watch the same class on the corp-gift Convert-to-PI
  path (`ShipmentForm.jsx:310` tags corp lines as `range_products`, degrading the
  packing plan — known, in `TECH-DEBT.md`). (`ARCHITECTURE-RULES.md` §5.)

## L-07 · Stale-closure bug in Daily Drafts "Apply to all"

- **Symptom.** A bulk rewrite ("Apply to all") wrote stale field values for some
  drafts — the values as of the click, not the latest edits.
- **Root cause.** `DailyDrafts.jsx`'s `handleBulkRewrite` holds one `setField`
  closure across many awaited network calls (no re-render from its own
  perspective). A helper reading `edits` via that closure (`fieldsFor`) saw state
  frozen at the click. It *happened* to self-correct via `prev[draftId]` winning
  in the spread for already-touched keys — incidental, not guaranteed.
- **Permanent fix (bug-fix pack C-01).** Inside the `setField` `setEdits(prev =>
  …)` updater, base the new value on **`prev[draftId]` first**, falling back to
  the ORIGINAL Firestore draft (which never changes and needs no closure) only
  when the key was never touched. **MUST NOT** read component state via a captured
  closure inside an awaited loop — the `prev` updater argument is the only state
  safe to rely on. (`MARKETING-WORKFLOW.md` §1b; `src/marketing/DailyDrafts.jsx`
  ~line 890.)

## L-08 · `useProfile` never returns null — `!profile` checks never fire

- **Symptom.** A guard like `if (!profile) …` silently never executed for a
  signed-in user with no doc.
- **Root cause.** `src/hooks/useProfile.js` returns `{missing:true}` for "no
  doc", never `null`/`undefined` — so `!profile` is always false.
- **Permanent fix.** **MUST** check `.missing` (or the specific role/status),
  never truthiness of `profile`, to detect a missing profile. (memory
  `useprofile-missing-sentinel`.)

## L-09 · SEO title double-branding on WordPress

- **Symptom.** Published blog `<title>`s read "… | Crystocraft | Crystocraft".
- **Root cause.** The AI-generated SEO title appended `| Crystocraft`, but
  WordPress already appends the site name.
- **Permanent fix.** The blog generator **MUST NOT** append `| Crystocraft` to
  the SEO title — let WordPress add it. Also: upload images to the WP Media
  Library and set a featured image (not hotlinked); compress in-browser before
  upload; route canvas fetches through `/api/image-proxy`. (`MARKETING-WORKFLOW.md`
  §3; `PROJECT-PLAN.md` V3.0.)

## L-10 · esbuild-parse is not verification

- **Symptom.** A change "passed" (parsed clean, deployed) and was a blank page or
  a broken layout at runtime — shipped broken **three times**.
- **Root cause.** esbuild parse proves syntax only: it does not resolve
  identifiers (a missing import parses clean → runtime crash) and says nothing
  about layout.
- **Permanent fix.** **ALWAYS** run, per the change: `qa/eslint.no-undef.mjs`
  (used-but-not-imported) **and** a full `esbuild src/main.jsx --bundle`
  (unresolved imports across the graph); for UI/PDF, actually render it
  (dev-server or a `qa/*.html` harness → Chrome `--headless=new --screenshot`).
  State in the commit message what was and wasn't verified.
  (`ARCHITECTURE-RULES.md` §7; `qa/README.md`.)

## L-11 · Rules don't deploy via `git push` (permission-denied gap)

- **Symptom.** After shipping a rules-gated feature, staff/customer logins hit
  permission-denied even though the app was live.
- **Root cause.** `git push` → Netlify deploys the **app only**. `firestore.rules`
  / `storage.rules` are separate.
- **Permanent fix.** **MUST** deploy rules with `firebase-tools deploy --only
  firestore:rules` then `--only storage`, and for a rule that gates existing
  pages, **rules FIRST, then push the app**. `storage.rules` MUST track
  `firestore.rules` path-for-path (a V8.12 miss let production edit a record but
  not upload its files). (`ARCHITECTURE-RULES.md` §3; memory `rbac-production-role`.)

## L-12 · "Cropped" image was a contrast bug, not a layout bug

- **Symptom.** Carousel dots on figurine cards looked cropped/clipped.
- **Root cause.** Not overflow — contrast. Translucent `bg-white/50` dots sat on
  the white `object-contain` letterbox band, invisible except the sliver over the
  photo edge. Only figurine/range cards used `object-contain`; corp-gift's
  `object-cover` never showed it.
- **Permanent fix.** Unified all card grids to `object-cover` (square, matches
  the "square as standard" convention). Lesson: **MUST** check `object-fit` and
  what's actually *behind* an element before chasing overflow/clip on a "cropped"
  symptom. (`SKILL.md` §5 product images.)

## L-13 · GA4 "blank column" looked broken but wasn't

- **Symptom.** Portal "GA sessions (30d)" column was all "—"; the `app_uid`
  tagging looked dead.
- **Root cause.** The tagging worked (verified by querying GA4 directly). The
  page only listed `role==='customer'` accounts, so the only sessions GA4 had
  matched (all staff, right after the 2026-08-27 tag shipped) were invisible, and
  no approved customer had visited in the window.
- **Permanent fix.** `PortalLogins.jsx` now includes staff/internal via
  `roleGroupOf` and shows an "N matched / X unattributed" line so a blank column
  reads as "no traffic yet". Diagnostic lesson: **MUST** verify an integration by
  querying the source directly (`firebase-service-account.json` is a GA4 Viewer;
  recipe in `../reference/LOCAL-TOOLS.md` §GA4) before concluding the pipeline is broken.
  The `byUid` query is wrapped `.catch(()=>null)`, so a bad dimension name fails
  *silently* — check the dimension is registered (`customUser:app_uid`).

## L-14 · react-pdf: blank pages and stranded headings from `<Page>` layout

- **Symptom.** A generated Brand Proposal PDF (Sun Life, 2026-09-01) had a
  fully blank page after a premium-only section (p.20), and a section whose
  heading sat alone on one page with its products orphaned on the next, no
  heading (pp.21–22).
- **Root cause.** Two mechanisms in `src/components/BrandProposalPDF.jsx`.
  (a) `paginate([])` returns `[[]]`, so a section with a feature product and
  **no** regular products still emitted one body `<Page>` — a heading with
  no products. (b) A refactor had split the section heading and the product
  row into two *sibling* `<View>`s so the row could be vertically centred;
  when the row overflowed the page by a hair, react-pdf moved only the row,
  leaving the heading behind. Compounding it: a `flexGrow:1` centring wrapper
  around a `wrap={false}` block that is taller than the page makes react-pdf
  emit the block **and** a blank trailing page.
- **Permanent fix.** Emit body pages only when `regular.length > 0`. Keep the
  heading and the first content row **inside one `wrap={false}` block** (bind
  them — the whole unit moves together or not at all); centre *that* block
  with the `flexGrow` wrapper, and give it real headroom (feature image
  340→320, duo card 270→210) so the tallest realistic case — full heading +
  3-line captions — clears the 444pt content area. **MUST** render every
  tier with `qa/render-proposal.jsx` → `pdftoppm` before shipping a
  react-pdf layout change (esbuild parse says nothing about pagination — see
  L-10); the harness now carries a premium-only section and a
  full-heading-plus-duo section as permanent regression cases.

## L-15 · Mechanical auth migration mis-keyed edge functions

- **Symptom.** After the V8.14 RBAC flatten, several AI/OCR-assist edge fns
  (`process-quote`, `extract-pi`, `compose-message`, `generate-marketing-copy`,
  `rewrite-section`, `scrape-images`) were gated on the `quotes` module even
  though their only callers are supply / shipping / customers / product /
  figurine pages — a `staff` account with the right module for the *page* would
  still get **403** from the *helper* the page calls.
- **Root cause.** The `requireFrontOffice → requireModule(req, key)` migration
  picked `key` from the retired `sales` role's rough scope (a "front office"
  proxy that happened to include quotes), not from **who actually calls the
  endpoint**. Retagging by old-role assumption instead of by call graph.
- **Permanent fix.** Keys corrected against the real callers; `requireModule`
  now accepts a **string or an array** (any-match) for a fn reachable from
  pages in more than one module (`generate-marketing-copy` →
  `['products','figurine','marketing']`). **MUST**, when retagging an edge fn's
  auth: `grep -rn "/api/<name>"` its callers, and use the module on the
  route's `<Gate module>` in `src/App.jsx` — never the name of the old role.
  Per-fn key table in `../reference/API-REFERENCE.md`; `ARCHITECTURE-RULES.md` §2;
  `TECH-DEBT.md` "V8.14 code-review follow-up".

## L-16 · A CSS grid/flex track won't shrink below its content — `min-w-0`

- **Symptom.** The SEO Review page's right panel (a wide before→after diff
  table) pushed the **whole page** into horizontal scroll on a laptop, instead
  of scrolling inside its own `overflow-x-auto` container as intended.
- **Root cause.** A grid/flex child's default `min-width` is `auto`, which
  resolves to its **content** size. So the `1fr` track in
  `grid-cols-[240px_1fr]` grew to the table's natural width, overflowing the
  viewport, and the inner scroll container never engaged because its parent
  had already stretched.
- **Permanent fix.** `min-w-0` on the grid/flex child that holds the wide
  content; for a wide table also `table-fixed` + `break-all`/`colgroup` so
  cells wrap. **MUST** put `min-w-0` on any grid/flex column that contains a
  horizontally-scrollable or otherwise-wide child, or the child's own
  `overflow-x` is dead. Same class already load-bearing in `Layout.jsx`'s main
  column and `CustomerDetail`'s header — recurring, not a one-off.
  (`src/pages/SeoReview.jsx`, commit `a69d60b`.)

## L-17 · `serverTimestamp()` throws inside a Firestore array

- **Symptom.** Writing an `ai_enhance.enhanced_at` provenance field onto
  `RangeForm.jsx`'s `gallery[]` items would have thrown
  *"FieldValue.serverTimestamp() is not currently supported inside arrays"*.
- **Root cause.** Firestore rejects the `serverTimestamp()` (and any
  `FieldValue`) sentinel anywhere inside an **array** value — even nested in a
  map that is itself an array element. `RangeForm`'s gallery is an array of
  maps on the product doc; `ImageGallery.jsx`'s images are their own
  subcollection docs, where the sentinel is fine.
- **Permanent fix.** Per-item timestamps that live inside an array field use
  `new Date()` (client time); `serverTimestamp()` only for top-level fields or
  nested maps that are **not** under an array. **MUST** check whether the write
  target is an array element before reaching for `serverTimestamp()`.
  (`src/pages/RangeForm.jsx` vs `src/components/ImageGallery.jsx`, commit
  `baaa6ca`.)

## L-18 · Portal login stamps failed silently for most customers

- **Symptom.** Portal → Login Activity "only logs me, never my customers"
  (owner, 2026-09-10). Audit: **26 of 43 customers** had a real Firebase Auth
  `lastSignInTime` with **no `last_login_at`** on their `users/{uid}` doc —
  one as recent as the day before.
- **Root cause.** Two, compounding, both hidden by `stampLogin`'s
  `.catch(() => {})`:
  1. **Token race** — `stampLogin` fires from `useAuthState`'s
     `onAuthStateChanged` and its `updateDoc` could be issued before the
     Firestore SDK had the ID token wired to its connection →
     `permission-denied`. The owner reloads the app dozens of times a day so a
     stamp eventually lands; a customer who signs in once gets one failed shot.
  2. **Fragile rule** — the `users/{uid}` self-update path compared **nine**
     fields for equality (`ws_discount_pct`, `corp_markup_override`,
     `pricing_group`, …). Any doc with an odd/absent/null value in one denied
     the whole write.
- **Permanent fix.**
  - `authActivity.js` `stampLogin` now `await`s `auth.currentUser.getIdToken()`
    before the write and retries once after 1.5 s.
  - `firestore.rules` gained a dedicated self-update clause:
    `request.resource.data.diff(resource.data).affectedKeys()
    .hasOnly(['last_login_at', 'login_count'])` — permits the stamp whatever
    else the doc holds, still can't touch role/status/pricing. **Deployed
    separately** (`firebase deploy --only firestore:rules`).
  - 26 historical rows backfilled from Auth `lastSignInTime` (`login_count: 1`
    floor, `last_login_backfilled: true`).
  - Rules: **MUST NOT** gate a narrow self-write behind an N-field equality
    chain — use `diff().affectedKeys().hasOnly([...])`. Client: **MUST NOT**
    swallow a best-effort Firestore write's error without at least one
    token-aware retry; and a write fired straight from `onAuthStateChanged`
    **MUST** `await getIdToken()` first. Same family as L-13 — a
    `.catch(() => {})` / `.catch(() => null)` on an integration write hides
    exactly this. Verified end-to-end by minting a customer ID token and
    PATCHing the two fields via the Firestore REST API → 200.
  (`src/authActivity.js`, `firestore.rules`, commit `bf36e44`.)

## L-19 · Loose component lines on an order reserved no stock

- **Symptom.** Production colleague (XiangXia, 2026-09-10): "缺少部份 bom" —
  on a shipment's Component-stock reserve panel, parts she could see on the
  order (music-box assemblies: `P-WB051000002-WD`, `P-MMKEY-15A`, `P-MM173-02`,
  …) contributed **nothing** to the reserve. Also "1 figurine line(s) not
  matched to the Range".
- **Root cause.** `computeRequirements` (`src/mrp.js`) only ever explodes a
  line **through a matched `range_products` BOM**. A line whose own `item_code`
  *is* a stocked `range_components` code — a loose part added straight onto the
  order rather than a figurine SKU — matched no product, failed
  `looksLikeFigurineCode`, and fell into `skipped` (fully silent) or
  `unmatched` (one terse amber line). Its stock was never reserved.
- **Permanent fix.** `computeRequirements` builds `libByCode` and, in the
  `if (!product)` branch, treats a direct component-code match as a 1:1
  requirement (`bump(direct, qty * perUnit(l), code)`) before the
  figurine/skip classification. Shared with the MRP Requirements report, where
  it is likewise correct. **MUST:** an order line that names a component
  directly is a real requirement — never silently drop it because it isn't a
  figurine SKU. (`src/mrp.js`.)

## L-20 · A hand-rolled vis-network viewer left physics running forever

- **Symptom.** Owner: "the app response is slow recently." Audit found
  `corespotlightd` (macOS Spotlight) pinned at 226% CPU from this session's own
  file churn — a real, transient cause — but the owner asked a sharper
  follow-up: "could that be the graphify.html that runs locally?"
- **Root cause.** `graphify-out/graph.html` (graphify's own generated output)
  correctly does `network.once('stabilizationIterationsDone', () =>
  network.setOptions({ physics: { enabled: false } }))` — the force layout
  runs once, settles, then stops. The hand-rolled `graphify-out/merged-graph.html`
  (`scripts/build-merged-html.py`, built for the Repository-toggle view over
  the merged 5,292-node graph, V8.15) never did this: `vis.Network`'s barnesHut
  solver kept recalculating forces on every animation frame **indefinitely**,
  for as long as that tab stayed open — foreground or background, browser
  throttling only slows it, doesn't stop it. On ~5,000 nodes that's a real,
  sustained CPU cost, not a one-off spike.
- **Permanent fix.** Added the same `stabilizationIterationsDone` listener
  (`on`, not `once` — the viewer rebuilds the node/edge DataSet on every
  repo/leaf-node toggle, so physics is deliberately re-enabled for one
  re-layout pass each time, then switched off again once it resettles).
  Verified: `network.physics.physicsEnabled` → `false` ~10–14s after load.
  **MUST:** any hand-rolled `vis.Network` view must disable physics once
  stabilized — copy graphify's own pattern, don't assume the library does it
  by default (it doesn't). (`scripts/build-merged-html.py`.)

## L-21 · Tailwind's `content` glob missing an extension silently drops those classes

- **Symptom.** After porting Product Design's `.tsx` pages into this app
  (V8.16), a heading's `mt-10` computed `margin-top: 0px` live — the
  "Generations" section on `TemplateDetail.tsx` sat stuck directly against
  the JSON block above it, with no visible error anywhere.
- **Root cause.** `tailwind.config.js`'s `content: ['./index.html',
  './src/**/*.{js,jsx}']` never scanned `.ts`/`.tsx` files. Any utility class
  used **only** inside a ported `.tsx` file — never elsewhere in a `.jsx`
  file that happened to already use the same class — was invisible to
  Tailwind's JIT scanner and silently missing from the compiled CSS. This
  wasn't one broken class; it was every class across all 10 ported pages
  that no `.jsx` file happened to already use.
- **Permanent fix.** `content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}']`.
  **MUST**, when adding source files in a new extension to this repo (or any
  Tailwind v3 project): check the `content` glob covers it **before**
  debugging individual "missing style" reports one at a time — a systemic
  glob gap looks exactly like N unrelated CSS bugs. (`tailwind.config.js`.)

## L-22 · A bare `res.json()` leaks a raw browser parser exception to the user

- **Symptom.** A Product Design "Tweak with AI" call failed with the error
  text `Unexpected token 'h', "the edge fu"... is not valid JSON` — a
  literal fragment of the actual HTTP response body, not a real error
  message.
- **Root cause.** All 8 `/api/pd-*` client call sites did
  `const data = await res.json()` directly. That's fine when the server
  returns the JSON it's supposed to — but the moment it doesn't (a
  platform-level error page instead of the edge function's own JSON error
  body, a cold-start hiccup, anything upstream of the function's own
  try/catch), `res.json()` throws a native `SyntaxError` built from
  whatever text actually came back, and that exception's `.message`
  propagated straight into the UI unmodified.
- **Permanent fix.** Added `pdApiFetch()` (`src/lib/pdApi.ts`): reads the
  body as **text** first, parses it defensively, and collapses every
  failure shape into one clear, actionable message. **MUST NOT** call
  `res.json()` directly on a fetch whose failure path isn't fully
  controlled by your own code — read as text and parse defensively instead,
  for any endpoint that isn't guaranteed to always return your own JSON.
  Related: **L-25** below, on what that specific failure shape turned out
  to mean and how it's now handled automatically.

## L-23 · A card that returns `null` when empty is an invisible feature

- **Symptom.** Eddie: "I can't find that in customer, where did you put
  it?" — a newly-shipped "Product Design Concepts" section on
  `CustomerDetail.jsx` was nowhere to be found on any customer's page.
- **Root cause.** The component returned `null` entirely whenever a
  customer had zero *approved* concepts — which was every customer right
  after shipping (the one template used to verify it live had been reverted
  to `draft` afterward). A feature that renders nothing when empty is
  indistinguishable from a feature that doesn't exist.
- **Permanent fix.** Always render the section — loading / empty / populated
  states — matching every other section on that page (Purchase Orders,
  Portal Enquiries, etc.), with the empty state explaining how to populate
  it and linking to where. **MUST NOT** early-return `null` from a
  page-level section purely because it currently has no data; that's what
  an empty-state message is for. (`src/pages/CustomerDetail.jsx`.)

## L-24 · `object-cover` on a short fixed-height box crops reference photos

- **Symptom.** Eddie: "the image is cropped, it should be square" — a
  product's uploaded reference photos visibly lost their top and bottom
  edges in the Images gallery.
- **Root cause.** `w-full h-32 object-cover` on a photo whose real aspect
  ratio isn't that exact wide/short ratio center-crops away whatever
  doesn't fit — invisible until someone compares the thumbnail against the
  original. The same pattern (`w-full h-*` + `object-cover`) had been
  copy-pasted across five separate image grids in Product Design (product
  photos, brand reference images, generation thumbnails, template
  source-image panels).
- **Permanent fix.** `aspect-square` + `object-contain` on an `ivory-dark`
  plate — the whole photo is always visible, never cropped, at the cost of
  some empty margin on a non-square source. **MUST** use `object-contain`
  (never `object-cover`) for any reference/product photo where fidelity to
  the original matters — a generated or decorative image can tolerate a
  crop; a photo someone is using to judge a real physical product cannot.
  Found and fixed in all five spots at once, not just the one reported.

## L-25 · A non-JSON 5xx from an edge function usually means "the platform gave up," not "the request was wrong" — safe to retry once, silently

- **Symptom.** A Tweak instruction failed with `Request failed (500)`.
  Retrying the **exact same** instruction immediately succeeded.
- **Root cause.** The edge function's own error paths always return valid
  JSON (`jsonRes()`); a non-JSON body on a failed response means something
  upstream of that code killed the request — in this case, almost
  certainly a Netlify edge-function execution-time cutoff tripped by
  Gemini responding slowly that particular call, not a fault with the
  request itself. Reproduced live against production with the identical
  instruction to confirm this before treating it as a real fix rather than
  a guess.
- **Permanent fix.** `pdApiFetch()` (see **L-22**) now retries **once**,
  silently, but only for that exact failure shape (non-JSON body + failed
  status). A real 4xx/5xx with a proper JSON error body (bad input, access
  denied, Gemini genuinely rejecting the request) is a real answer and is
  **NOT** retried — retrying that would just waste a second Gemini call on
  a failure that will recur. **MUST**, before adding a retry to any
  failure path: confirm live that a bare retry of the *same* input actually
  fixes it — a retry that papers over a deterministic bug just hides it
  one layer deeper. (`src/lib/pdApi.ts`.)

## L-26 · A new customer picker doesn't automatically inherit the `RETAIL_TAG` exclusion

- **Symptom.** Eddie: "please ignore all the B2C customers for this" —
  Product Design's "New Template" customer dropdown listed Retail/B2C
  customers, even though the same exclusion already existed elsewhere
  (`ProductDetail.jsx`'s "branded for" picker, the Dashboard digest).
- **Root cause.** `RETAIL_TAG` (`src/domain/customer.js`) is a free-typed
  tag, not a schema field or a query filter — every place that lists
  customers for a B2B-only workflow has to remember to filter it out
  itself. `realCustomers.ts`'s `listRealCustomers()` (Product Design's one
  shared customer-list source) was written without it, because nothing
  connects it to the two places that already had the exclusion.
- **Permanent fix.** Filtered at that one shared source
  (`listRealCustomers()`) rather than per call site, so every picker built
  on it inherits the fix. **MUST**, when adding a new customer list/picker
  for a workflow that is B2B-only by *intent* (a concept, a brand profile,
  a corp-gift quote — not a transactional page like Invoices/Shipments,
  where a real B2C customer legitimately belongs): check whether
  `RETAIL_TAG` needs excluding, and prefer filtering at the shared list
  function over the individual picker. Grep `RETAIL_TAG` first — it's not
  applied automatically anywhere.

## L-27 · A form-owned array field can have an explicit "only this form writes it" rule — grep for it before adding a second writer

- **Symptom.** None visible in the UI — caught only during live verification
  of a new "+ Add to Existing Product" feature (`TemplateDetail.tsx`) by
  inspecting a figurine product's actual `<img>` list after the fact, not by
  trusting the button's own "success." The first implementation wrote a new
  photo straight onto a `range_products` doc's `gallery[]` via
  `updateDoc(..., { gallery: arrayUnion(...) })`.
- **Root cause.** `RangeForm.jsx` already has an explicit comment next to
  its own `onAddToGallery`: "unlike `colour_images`, nothing else writes to
  `gallery[]` from outside this form" — because the form loads the whole
  doc into local state on open and its Save button writes `gallery`
  wholesale back. A direct external write is invisible to an already-open
  tab; if a human has the form open and clicks Save afterward, their stale
  local `gallery` silently overwrites (loses) the external write. Missed
  this on the first pass because the write itself succeeded and looked
  correct — the race only shows up if someone has the form open at the
  wrong moment, which a same-session live test won't naturally hit.
- **Permanent fix.** Route the write through the form instead: extended
  `RangeForm.jsx`'s existing new-product query-param prefill
  (`design_no`/`description`/…) with `addGalleryUrl`/`addGalleryCaption`,
  read once in the edit-mode fetch effect and appended into local form
  state (stripped from the URL after), so it only actually persists when
  Eddie clicks Save Changes himself — same as every other gallery edit on
  that page. **MUST**, before writing to a field a form owns from outside
  that form: grep the form for an existing comment/pattern establishing who
  is allowed to write it (`colour_images` vs `gallery` in `RangeForm.jsx` is
  the precedent — one has a direct-write path *because* it was deliberately
  designed for it, the other explicitly does not). If no such comment
  exists but the field is loaded into `useState` on mount and only written
  back on Save, assume the same rule applies unless proven otherwise.

## L-28 · Two edge functions that proxy the same URLs need the same host allowlist — a security fix in one can silently break the other

- **Symptom.** Eddie, from a screenshot of Chrome's download tray: "I can't
  download the images from the figurine range product" — Chrome showed
  "無法在網站上擷取檔案" (couldn't retrieve the file from the site) for
  gallery photos on a figurine product, even though the same photos
  displayed fine on the page.
- **Root cause.** `netlify/edge-functions/download-image.js` and
  `image-proxy.js` both exist to fetch the *same* class of URLs server-side
  (one to force a download, one to sidestep CORS for display/canvas use) —
  but only `image-proxy.js` was ever given the `crystocraft.com`/
  `*.crystocraft.com` carve-out for WordPress-hosted figurine gallery
  photos (`RangeForm.jsx`'s "+ URL" button pastes exactly these). When
  `download-image.js` was SSRF-hardened (bug-fix pack A-02) to an
  allowlist of Firebase Storage hosts only, nobody re-checked its sibling
  proxy's allowlist for parity, so a URL that displays fine now 403s the
  moment the same image is downloaded.
- **Permanent fix.** Added the identical `crystocraft.com` carve-out to
  `download-image.js` — same host, same reasoning as `image-proxy.js`,
  still 403ing every other arbitrary host. **MUST**, when hardening or
  changing the host allowlist on one of a pair of URL-fetching edge
  functions serving the same data (a display proxy and a download-forcing
  proxy are the recurring pair here): grep for the other one and check its
  allowlist actually matches, rather than assuming they're already in sync.

## L-29 · `placeholder_markers` covered half the languages this site actually publishes in

- **Symptom.** A Workbench (DeepSeek harness) handoff reported 29 published
  posts serving a leaked translator instruction as their `excerpt` — e.g.
  "Please provide the text to translate." in French, Japanese, or Spanish
  instead of real copy. All 29 were already fixed by the time this reached
  the OC side; this entry is about the check that let them ship, not the
  live data.
- **Root cause.** `seo-control-plane/validate-payload.mjs`'s
  `placeholder_markers` check (`PLACEHOLDER_RX` + `SPANISH_INSTRUCTION_RX`)
  only ever covered English, Spanish, and **simplified** Chinese. French and
  Japanese had zero coverage — not a weak pattern, no pattern at all. And
  **zh-hant is a first-class language on this site (52 published posts)**,
  but the Chinese terms (`请提供`/`请输入`/`需要翻译`) were simplified-only;
  their traditional forms (`請提供`/`請輸入`/`需要翻譯`) silently never
  matched. 28 of the 29 leaks could not have been caught by any check that
  existed before this fix, regardless of how carefully anyone reviewed a
  batch — the gap was in what languages were enumerated, not a bug in any
  one pattern.
- **Permanent fix.** Added `FRENCH_INSTRUCTION_RX`, `JAPANESE_INSTRUCTION_RX`,
  `TRADITIONAL_ZH_INSTRUCTION_RX` — same co-occurrence shape the existing
  `SPANISH_INSTRUCTION_RX` already used: a request/imperative marker AND a
  translation stem together, not either alone. This mattered in practice: a
  first draft (from the handoff, caught before landing here) flagged the
  markers unconditionally and produced real false positives — "Veuillez
  indiquer votre adresse de livraison" (checkout copy) and "請提供您的訂單
  編號以便我們查詢" (a real form field) both read as leaks under the naive
  version. Verified independently before applying (not just trusted the
  handoff's own numbers): wrote a standalone test script, ran the proposed
  regexes against all 9 leak strings + 12 non-leak strings the handoff
  listed (including its own false-positive catches) — 22/22 correct. Then
  applied to the real file and ran the full `validate-payload.test.mjs`
  suite (35 tests) — 0 regressions. **MUST**, when adding language coverage
  to any check enumerated per-language (this file's `wrong_language_chars`
  has the same shape): gate an instruction/placeholder pattern on
  co-occurrence with the actual leak-indicating term, never on a polite
  opener or a common phrase alone — and add both a positive (leak) and
  negative (real copy in that language) test case, not just the positive.
- **Cross-repo note.** This file (`seo-control-plane/validate-payload.mjs`)
  is vendored verbatim by the external DeepSeek Workbench, which runs it
  before every WordPress write — this repo owns the master, the Workbench
  re-vendors on request (see `docs/skills/SEO-CONTROL-PLANE.md` §6.6 and
  `MARKETING-WORKFLOW.md`'s external-governance section for the boundary).
  New checksum after this fix: `sha256[:12] = 8f7599b1c64c` (was
  `9fa7e66955ca`) — pass this back to the Workbench side to re-vendor.

## L-30 · An unscoped global `@media print` rule blanked every OTHER print page in the app

- **Symptom.** "Print / Save as PDF" produced a completely blank page/PDF on
  the customer portal's SI invoice — reported live via a screenshot of an
  empty print preview. Confirmed the same blank-page symptom hit the PU
  print route too ("Bugs: something wrong with the print function of the
  App... Both PU and SI").
- **Root cause.** `src/index.css` had a `@media print { body * {
  visibility: hidden; } #spec-sheet-print-target, ... { visibility: visible;
  } ... @page { size: A4 landscape; margin: 0 } }` block, added for the
  Product Design spec-sheet print feature (V8.16) — but written into the
  **global** stylesheet, imported once app-wide from `src/main.jsx`, with no
  gating. `body * { visibility: hidden }` applies to literally every print
  job in the app; only the spec-sheet component ever defines
  `#spec-sheet-print-target` to satisfy the visibility exception. Every
  OTHER print page (SI/PU invoices, credit notes, proforma, packing list,
  catalogue, portal invoices) hid every element on the page with nothing to
  un-hide it. A sweep confirmed this was the ONLY instance of the pattern —
  every other print-CSS block in the app already lives inside its own
  page/component (self-contained while mounted), not the global file.
- **Permanent fix.** Moved the rule out of `index.css` entirely into a
  component-scoped `<style>` tag inside `SpecSheetEditorForm.tsx`, so it
  only exists in the DOM while that one editor is mounted. `@page` can't be
  gated by a selector/class (it's a page-level at-rule, not conditional on
  an element), so a body-class toggle would NOT have been enough — full
  removal from global scope was the only correct fix. **MUST**: any
  `@media print` rule using a broad selector (`body *`, `*`, `#root *`) or
  an unconditional `@page` belongs in a component-scoped `<style>`, never in
  a file imported app-wide — grep `src/index.css` for `@media print` before
  adding a new print feature and confirm each existing block is either
  genuinely app-wide by design (documented) or self-contained.
- **Companion fix (same sweep): brittle positional print selectors.**
  `CataloguePreview.jsx`'s own (correctly-scoped) print CSS targeted
  `Layout.jsx`'s chrome via DOM position (`#root > div > aside`, `#root >
  div > div > main`, etc.) — this would silently break (wrong elements
  hidden/shown, no error) if `Layout.jsx`'s nesting ever changed. Replaced
  with explicit `data-print-shell`/`data-print-hide`/`data-print-root`
  attributes added directly on the Layout elements the print CSS needs,
  so a future Layout refactor breaks loudly (attribute missing → catalogue
  print visibly wrong) instead of silently.

## L-31 · Re-inviting an already-invited contact silently dropped new pricing

- **Symptom.** Owner set a customer's WS discount/currency on the "Invite to
  portal" pricing dialog, but a second attempt to correct it had no visible
  effect at all — no error, no confirmation it changed.
- **Root cause.** `createInvitation`'s duplicate-invitation guard (an
  existing non-terminal invitation for the same customer+email reuses the
  record rather than creating a second one) returned the existing doc
  immediately, without ever looking at the new `pricing` argument the
  second call carried.
- **Permanent fix.** When the existing invitation is still `pending` (not
  yet claimed — nothing live to conflict with), the new pricing is now
  written onto it; once `claimed`/`approved` it's left alone, since the
  account already exists by then and pricing changes belong on
  `AccountEdit.jsx` instead. The client message now says "pricing updated"
  distinctly from the generic "already invited," so the admin can tell the
  second click actually did something.

## L-32 · A modal's backdrop-click-to-close broke on a native `<select>` dropdown, first click only

- **Symptom.** "The first time I click it, when I change the exchange rate,
  it will quit [closes the dialog]. But I go in the second time it is
  okay." — the invite-pricing dialog closed itself the moment the admin
  interacted with the currency `<select>`, but only intermittently.
- **Root cause.** The dialog's backdrop `<div onClick={onCancel}>` relied on
  the CONTENT div's `onClick={e => e.stopPropagation()}` to avoid closing
  for clicks genuinely inside the dialog. A native `<select>`'s dropdown
  list is rendered by the browser as a popup, not as a DOM descendant of
  that content div — so an option-click's resulting event could reach the
  backdrop without ever passing through the stopPropagation guard.
- **Permanent fix.** Replaced the stopPropagation pattern with the standard,
  more robust one: the backdrop only closes on a click whose `e.target ===
  e.currentTarget` (i.e. the click genuinely originated on the backdrop
  itself), which is correct regardless of where the triggering interaction
  actually came from. **MUST**: any dismissible overlay containing a native
  `<select>` (or anything else that renders outside the normal DOM
  subtree — a browser-native popup, a portal) needs the `e.target ===
  e.currentTarget` guard, not bare `stopPropagation()` on the content
  wrapper — `ConfirmDialog.jsx` uses the older pattern too and doesn't
  contain a `<select>` today, but check it again before adding one.

## L-33 · A form input whose target field is derived from the current values re-points itself when you clear it

- **Symptom.** Caught in code review, not in production — no one had hit it
  live yet, but it was already on `main` and shipped. In `CustomerForm.jsx`'s
  new `WhatsAppNumbers` (the collapsed one-field-by-default WhatsApp editor,
  L-30's cycle): a contact whose only number was `whatsapp_business` shows a
  single unlabelled input bound to that field. Select-all + delete to retype
  it, and the input silently re-bound to `whatsapp_personal` — the DOM node
  remounted (focus lost mid-edit) and every character typed afterwards went
  into the wrong field. Net effect: the business number erased, the new one
  filed as Personal.
- **Root cause.** The visible rows were computed fresh on every render and
  **ordered filled-first**: `const rows = [...filled, ...empty]`, then
  `rows.slice(0, 1)` for the collapsed view. That makes the identity of "the
  first row" a function of the current values, so emptying a field reorders
  the array underneath the input the user is typing in. The `key={t.field}`
  then correctly told React these were different elements, which is exactly
  why it remounted. This mattered beyond cosmetics because
  `DailyDrafts.jsx` branches on Personal vs Business to choose which
  WhatsApp account to send outreach from — a mis-filed number silently
  mis-routes future messages, with nothing to alert anyone.
- **Permanent fix.** Which slots are visible is now **state, seeded once**
  (`useState(() => …)` from the contact's filled fields, else the first
  slot), rendered in canonical `WA_TYPES` order, and unioned with anything
  currently filled so a row is never dropped. A slot only ever gets added
  (via "Add another"), never removed, so an input's field binding is fixed
  for the life of the card. **MUST**: when a collapsed/progressive-disclosure
  form maps one visible control onto one of several underlying fields, derive
  *which* field from stable state, never from the current values — a control
  whose binding can change as the user edits will silently write to the wrong
  field. Reordering a list by "non-empty first" is the usual way this sneaks
  in. Verified with a logic test asserting the old derivation reproduces the
  re-point and the new one doesn't (11 assertions, incl. the mirror
  personal-only case).

## L-34 · `key={i}` hands a card's component state to a different record when the list is reordered

- **Symptom.** Also caught in the same review. `ContactsEditor` renders
  `contacts.map((c, i) => <div key={i}>)` and has Move-up/Move-down buttons.
  `WhatsAppNumbers` kept its "is the second slot revealed?" flag in
  `useState(filled.length > 1)` — evaluated on mount only. Move a contact
  with **both** WhatsApp numbers into a position previously held by a
  one-number contact, and the component instance at that index is reused
  rather than remounted: the flag stays `false`, the collapsed view renders
  one row, and that contact's Business number sits in form state **rendered
  in no input at all**. It still saved correctly (no data loss), but an admin
  could neither see nor edit it, and the single unlabelled field read as if
  it were their only number.
- **Root cause.** Two things that are each individually defensible and only
  bite together: (a) an index key, so React's reconciliation treats position
  as identity and reorders mutate *which record a live component instance is
  showing*; (b) state initialised from props on mount with no path to
  re-derive when those props later describe a completely different record.
  `useState(initialValue)` re-running is a thing people assume; it isn't.
- **Permanent fix.** Two layers, deliberately. `ContactsEditor` now keys by
  `c.id || i` (contacts get a real `genContactId()` id from
  `normalizeContact`; a brand-new unsaved one falls back to its index), so
  card state follows the contact it belongs to. *And* `WhatsAppNumbers`'
  visible set is unioned with whatever is currently filled (L-33's fix), so
  even a stale slot flag can no longer hide a real value — belt and braces,
  because the key fix alone would still leave a wrong-but-invisible state
  reachable via the unsaved-contact index fallback. **MUST**: any list whose
  rows carry their own component state (an expander, a draft, a toggle, a
  focus trap) must be keyed by a stable record id, not the array index, the
  moment that list can be reordered, inserted into, or removed from — and
  **MUST NOT** rely on `useState(fromProps)` to track a prop that can change
  identity under it. Belongs on the checklist next to any new "move up /
  move down" affordance.

## L-35 · A currency with no rate on file was shown to the customer unconverted, wearing that currency's label

- **Symptom.** Found in the 2026-09-28 whole-repo review, not by a customer
  complaint — which is the worrying part, because it is silent by
  construction. A portal account whose `base_currency` was GBP, AUD, CAD or
  SGD saw HKD magnitudes labelled as their own currency: a USD 20 figurine
  displayed as **"GBP 155.60"** instead of ~GBP 15.90. ~7.8x over, and
  nothing about it looks broken — it is a plausible number in the right
  format. Verified live: the real `settings/exchange_rates` doc has no rate
  for any of those four today.
- **Root cause.** Three things lining up. `CUSTOMER_CURRENCIES`
  (`src/currency.js`) offers seven currencies and is used by
  `AccountEdit.jsx`, the signup form and the invite-pricing dialog. But
  `DEFAULT_RATES` only ever held RMB/USD/EUR/HKD, `/api/fx-rates` only
  returned RMB/USD/EUR/GBP, and — the part that made it permanent —
  `Settings.jsx`'s save was a **non-merge** `setDoc({RMB, USD, EUR})`, which
  wipes any other key in the doc on every save. So even a GBP rate that had
  been fetched could not survive. The conversion then swallowed it:
  `fromHKD` was `Number(amountHKD) / (rates[cur] || 1)` — a missing rate
  divided by 1 and returned the HKD figure unchanged. The whole failure is
  one `|| 1`: the falsy-fallback pattern applied to a value where "absent"
  and "1" mean completely different things.
- **Permanent fix.** `fromHKD` returns **null** for a currency with no rate,
  never the raw amount; `fmtMoney` already renders null as `—`, and the one
  call site doing arithmetic (`EnquiryPage`'s cart total) already coerces
  null and flags the line "indicative", so an unrated currency degrades to
  *no price shown* rather than a wrong one. `/api/fx-rates` now returns
  AUD/CAD/SGD too; `Settings.jsx` saves with `{merge: true}`, carries the
  portal-only rates through, and **shows an amber warning naming any
  customer-facing currency with no rate** — without that, a blank storefront
  has no visible explanation. The per-account fixed `fx_rate` escape hatch
  is unaffected and still works with no global rate. **MUST**: never use
  `|| <fallback>` on a rate, price, quantity or discount where the fallback
  is a *valid-looking value* — for a missing FX rate, 1 is not a safe
  default, it is a silent wrong answer. Return null and let the UI say "—".
  **MUST**: when a picker offers an enum (currencies, here), something has
  to guarantee every option is actually supported end to end — offering a
  seventh currency was free, making it work was not. Covered by
  `qa/money-fixes.test.mjs`, which asserts every `CUSTOMER_CURRENCIES` entry
  either converts or returns null, and fails if `|| 1` returns.

## L-36 · A publish step deleted a field the reader still preferred, so every quote line came in at 0

- **Symptom.** Adding any product to a client quote in HKD (the default
  currency) produced a line priced **0.00**, with the correct figure sitting
  unread in the same tier document.
- **Root cause.** Two halves of the same feature disagreed about the schema
  after a USD→HKD migration. `PricingTiers.publish()` writes
  `price_hkd: <computed>`, `sell_currency: 'HKD'` and explicitly
  `sell_price: deleteField()` ("clear legacy fields so stale values can't
  resurface"). `QuoteDetail.handleAddProducts` still read
  `td.sell_currency === quoteCurrency ? (td.sell_price || 0) :
  toQuoteCurrency(td.price_hkd || 0)`. Because the published
  `sell_currency` is `'HKD'` and the default quote currency is also `'HKD'`,
  the *common* path took the first branch, read the deleted field, and
  `undefined || 0` produced 0 — while the correct value was only reachable
  from the branch that never ran. A deliberate cleanup on the write side
  silently became a zero on the read side.
- **Permanent fix.** Only take the legacy field when it actually holds a
  value: `(td.sell_currency === quoteCurrency && td.sell_price != null)`,
  else fall through to `price_hkd`. Note `!= null` rather than truthiness, so
  a genuine `sell_price: 0` still wins — the test pins that distinction.
  **MUST**: when a write path starts deleting or renaming a field, grep every
  reader of that field in the same commit. `deleteField()` is a schema change
  with no type system to catch it, and the failure mode is a plausible
  default (`|| 0`), not an error.

## L-37 · The customer storefront rendered a zero price as free, while the admin grid hid it

- **Symptom.** A corp-gift product with no costed components published a
  customer-visible price of **HKD 0** on the product page, and "from HKD 0"
  as its headline price in the shop grid.
- **Root cause.** `PricingTiers.publish()` computes
  `Math.ceil(totalUnitCostAtQty(...) * DEFAULT_MARKUP)`, which is legitimately
  `0` when no component has a preferred supplier quote — so a zero price is a
  real, reachable state, not corrupt data. The two sides then filtered it
  differently: the customer pages used `t.price_hkd != null` (0 passes, and
  `Math.min` even elects it as the "from" price) while the admin grid used a
  truthy filter `t.price_hkd` (0 is dropped). The asymmetry ran in the worst
  possible direction — the customer saw "free", and the only person who could
  have noticed saw an empty row.
- **Permanent fix.** Customer-facing filters now use `Number(price_hkd) > 0`,
  matching the admin side, so an uncosted product shows no price at all
  rather than a free one. **MUST**: when the same data is filtered in an
  internal view and a customer-facing view, the customer-facing filter must be
  at least as strict — and when a computed price can legitimately be zero,
  decide explicitly whether zero means "free" or "not priced yet", because
  `!= null` and truthiness quietly pick opposite answers. **Worth revisiting:**
  this fixes the display, not the cause — `publish()` will still write a 0
  tier. Blocking the publish (or flagging uncosted products before publish) is
  the deeper fix and was deliberately left out of scope here.

## L-38 · A thread's `messages[]` can exceed Firestore's 1 MiB doc cap once media URLs are inline

- **Symptom.** Importing the "Prestige x UA" WhatsApp group (5,257 messages, 2,091 attachments) crashed the media pass: `Document '.../whatsapp_threads/personal__group__prestige-x-ua' cannot be written because its size (1,401,493 bytes) exceeds the maximum allowed size of 1,048,576 bytes.` The text-only import had succeeded — adding the attachment URLs is what pushed it over.
- **Root cause.** A thread doc stores the whole conversation in one `messages[]` array. Per-message overhead is ~170 bytes *before* any URL, so a few thousand messages already approach the cap, and each attachment adds a ~250-byte token URL. Prestige's text-only doc was 1,000 KB; the 2,091 URLs added ~400 KB. **Nothing in the model expected a single thread to cross 1 MiB.**
- **Permanent fix.** `scripts/upload-whatsapp-media.mjs` estimates the doc with URLs and, when it would exceed ~1 MB, writes them to a **separate map doc** `whatsapp_threads/{id}/media/urls` (`{ [attachment_filename]: downloadUrl }`) and strips them from `messages[]` — the thread stays at 1,000 KB, the URLs live in their own doc. Readers **MUST** fall back to it: `CustomerDetail.jsx` reads that doc for any thread whose messages have an `attachment_filename` but no `attachment_url`. **MUST NOT** assume "one thread = one small doc"; any new writer of `messages[]` (including the browser's `uploadAttachments`) has to respect the same cap — known remaining gap in `TECH-DEBT.md`.

## L-39 · A launchd job runs with a minimal `PATH`, so a script calling `node` by name fails into a log

- **Symptom.** The new `com.crystocraft.whatsapp-auto-import` job loaded fine, but nothing ever imported; the only evidence was `node: command not found` in `scripts/whatsapp-sync_*.log`. `launchctl list` showed no obvious failure.
- **Root cause.** launchd starts a job with a minimal environment (`PATH=/usr/bin:/bin:/usr/sbin:/sbin`), not the login shell's `PATH`. Homebrew's node (`/opt/homebrew/bin/node`) is not on it, so the wrapper `bash` script's plain `node …` call could not resolve.
- **Permanent fix.** `scripts/whatsapp-sync.sh` hardcodes `NODE=/opt/homebrew/bin/node` — exactly as `email-sync/hourly_sync.sh` already hardcodes its Python interpreter path. **MUST** use an absolute interpreter path in any launchd-run script. **MUST** verify a new/changed launchd job by `kickstart`-ing it and reading its own log, never by trusting `launchctl list`'s exit status alone.

## L-40 · Netlify's secrets scan fails the deploy on a false positive from seeded test data

- **Symptom.** Two consecutive deploys went to `state: error` ~33 s in with no application change involved; the build log pointed at a line in a **test fixture**.
- **Root cause.** Netlify's secrets scan greps the repo for values resembling the site's configured secrets. `qa/whatsapp-import-smoke.mjs` seeded a fake WhatsApp id — the literal `wa-` plus a digit string shaped like a phone number — and that byte sequence happened to match the value of `RENDER_ADMIN_PASSWORD`, so the scan flagged it as a leaked secret and failed the build. (The exact value is deliberately **not** reproduced here: see L-46.)
- **Permanent fix.** The seeded value became an obviously-fake `wa-00000000000`. **MUST NOT** seed a fixture with anything shaped like a real secret. `RENDER_ADMIN_PASSWORD` **MUST** be treated as compromised (its value is in git history) and rotated — and per the owner, secrets belong in Netlify's own env settings, not hardcoded anywhere in the repo. `SECRETS_SCAN_OMIT_KEYS` in `netlify.toml`'s `[context.production]` is the escape hatch; prefer fixing the fixture.

## L-41 · A WhatsApp group is not a person — filing one against a contact misattributes every message

- **Symptom.** Two exports were group chats ("Prestige x UA", "Intertek Sweden Event Gift"); a group's `_chat.txt` carries a different sender on every line. The importer only knew "customer + contact person" and "lead + phone", so there was no correct way to file them.
- **Root cause.** Thread identity was `account × contact_id`, which assumes exactly one person per conversation. A group has many participants and no single `contacts[]` entry; forcing it onto a person attributes the whole conversation to whichever member was picked, and collides/merges with that person's real 1:1 thread.
- **Permanent fix.** Groups are a **third thread type**: `conversationGroupId({account, groupName})` → `{account}__group__{slug}` (never collides with `{account}__{contactId}`), stored with `thread_type:'group'`, `group_name`, `contact_id:null`, linked to a CUSTOMER (company) rather than a person. `isLegacyThread` now keys on `account` **alone** — the old `!contact_id` test would have mislabelled every group as an un-migrated legacy thread. **MUST NOT** file a group against a contact person. Detect one from the content (a "you created the group" system line, >2 distinct `sender`s) — not the filename, since one group archive is named after the event.

## L-42 · A migrated-away thread stays invisible only if every reader filters its tombstone

- **Symptom.** After the legacy→`account × contact` migration, a customer's WhatsApp card (and the AI summary's candidate list) showed each migrated conversation **twice** — once as the new thread, once as the old one.
- **Root cause.** `migrateLegacyThread` deliberately **never hard-deletes**: it writes the new thread, verifies it, then stamps the old doc `migrated_to: <newId>` as a tombstone so the migration stays reversible via `undoMigrateLegacyThread`. Any reader that just listed `whatsapp_threads` therefore saw both docs.
- **Permanent fix.** Every reader of `whatsapp_threads` **MUST** skip tombstones — `.filter(d => !d.data().migrated_to)` — done in `CustomerDetail.jsx`, `MarketingContacts.jsx`, `src/whatsappSummaryApi.js`, and the Dashboard digest's `activityFromWhatsappThreads`. **MUST NOT** hard-delete on migration; reversibility is the point.

## L-43 · A test double must export every symbol its consumer imports — the smoke test silently stops building

- **Symptom.** `qa/whatsapp-import-smoke.mjs` failed at its esbuild step with an opaque stack trace, after a page change unrelated to the smoke test.
- **Root cause.** The smoke test bundles `WhatsAppImport.jsx` against hand-written stub modules. When the page began importing `mergeLegacyThread` from `../domain/whatsappImport`, the stub didn't export it, so the named import failed to resolve — and esbuild surfaced that as a stack trace, not a "missing export" line.
- **Permanent fix.** When a page adds an import from a stubbed module, add the matching export to that stub in the same change. The stubs are `../domain/whatsappImport`, `../domain/customer`, `../whatsappSummaryApi`. Treat a smoke-test esbuild failure as "a stubbed symbol changed" and read the **top** of the error, not the stack.

## L-44 · "No unintended drift" and "the intended change happened" are different questions — a no-op write answered the first and was reported as success

- **Symptom.** A `seo_batches` item was submitted with `payload` omitted (caller error). `safeWrite` returned `index 0 ok=true verified=true`, the batch result read `{"ok":true,"status":"executed","executed":1,"of":1}` — and **nothing had been written**. An `executed` + `verified:true` batch was indistinguishable from a real write. Raised by DSH while staging a WordPress content edit; the other four language versions of the same hub and the 22 Elementor posts in the corporate cluster all go through this path, so it would recur.
- **Root cause.** Two gaps compounded. `netlify/functions/seo-batch.js`'s `create` coerced a missing payload with `payload: it.payload ?? {}`, so a payload-less item was stored as a valid empty write. Then `safe-write.mjs` computed `ok = !writeErr && drift.length === 0` and returned `verified: ok` — but drift detection only answers *"did anything change that I did not ask to change?"*. It cannot answer *"did the change I asked for happen?"*, and a no-op trivially satisfies the first question. Nothing anywhere asked the second.
- **Permanent fix.** Three parts, all in the OC. (1) `seo-batch.js` `create` rejects any item whose `payload` is absent, `{}` or `[]` with 400 `{ error, indexes }` (exported `emptyPayloadIndexes`). (2) `safe-write.mjs` adds `verified` and `noop`: `intended = expectedFields` (with `*_elementor_data` folded to `meta._elementor_data`), `noop = intended.length > 0 && none of them changed`, `verified = ok && !noop`, and `result.error` explains the no-op. (3) `seo-batch.js` `op:'result'` (exported `batchOutcome`) marks a batch `executed` only when every approved item is `ok:true` **and not** `verified:false`, returns `unverified` as a count, and `/seo-review` / `/seo-reconcile` render it as a failure. **MUST** gate execution on `verified`, never on `ok` alone. **MUST NOT** turn a declared `expectedFields` into an unverifiable write — an empty `expectedFields` (no stated intent) deliberately falls back to `verified = ok` so a no-op alarm is never invented, and a result sent without `verified` at all (older DSH) is treated the same way. Tests: `seo-control-plane/safe-write.test.mjs` (24), `qa/seo-batch-guard.test.mjs` (13).

## L-45 · A parity check comparing a rendered page against a raw body can never pass — Elementor edits were unsatisfiable

- **Symptom.** OC validation blocked a correct Elementor page edit: `FAIL image_count_parity — 0 <img> vs source 36` and `FAIL heading_count_parity — 0 <h2> vs source 4`. The batch was downgraded to `blocked` (nothing unsafe written), but **no** correct Elementor text edit could pass the gate.
- **Root cause.** `validate-payload.mjs` counted `<img>`/`<h2>` with `asString(payload.content) + …` against `asString(source.content) + …`. `seo-batch.js`'s `revalidate()` falls back to `it.before` when no `source` is given, and `before.content` is the **REST `content` object** `{ rendered, raw }` — which `asString()` (a `JSON.stringify`) resolved to the whole thing, and `payloadText` to `.rendered`. For an Elementor post `.rendered` **is the entire built page** (36 images, 4 headings) while the payload's `content` is the raw `post_content` string — a short paragraph with none. The two sides were structurally incapable of agreeing, and the check was being applied to a payload shape it was never written for (for Elementor, `widget_count` + `element_ids_preserved` already guard the tree).
- **Permanent fix.** A `contentString(c)` helper — string → itself; object → `String(c.raw ?? '')` — applied to **both** sides of `image_count_parity`, `heading_count_parity` **and** the `srcBodyStr`/`bodyStr` used by `no_new_scripts`/`no_new_tables`. Preferring `.raw` keeps the check working for classic HTML posts (where `raw` *is* the body) and correctly no-ops for Elementor ones; the rendered page's inline JSON-LD `<script>` had also been suppressing the script check entirely. **MUST NOT** "fix" a parity failure by trimming `source.content` to a bare string — that deletes the source-side data the check exists to compare against (DSH's stopgap: reverted once the validator was corrected). **MUST** compare like with like whenever one side can be a REST object and the other a raw string. **This fix was itself incomplete — see L-47** (a fourth call site, `payloadText()`, and a `.rendered` fallback that quietly restored the old behaviour).

## L-46 · A lesson that quotes the secret it is about re-breaks the deploy

- **Symptom.** Every production deploy after 2026-10-03 07:55 HKT went to `state: error` ~36 s in, while `npm run build` was green locally and the change looked harmless. The site kept serving the **previous** build, so the failure was invisible from the app: it was found only by checking Netlify's deploy records (see below). The first casualty was a **docs-only** commit; the next was a code fix that silently never shipped.
- **Root cause.** **The L-40 write-up quoted the offending fixture value verbatim** — the exact byte sequence that had just failed the secrets scan — so the lesson *about* the leak re-introduced the leak. Netlify's scan matches repository bytes against the site's configured env values (the L-40 mechanism); `SECRETS_SCAN_OMIT_KEYS` did not save it. The tell is that a **docs-only** commit failed: no file that commit touched can break `vite build`, so the failure had to come from a post-build scan of the repository rather than from the build. Confirmed by checking out the last good deploy's tree — the byte sequence is absent from it and present in every failing one. (Two full 64-hex `shasum` digests added to `seo-control-plane/README.md` in the same commit were *suspected* too and were truncated to the L-29 12-char convention — but `deno.lock` is hundreds of 64-hex digests and deploys fine, so high entropy alone is **not** what the scanner keys on; that change is hygiene, not the diagnosed cause.)
- **Permanent fix.** (1) **MUST NOT** reproduce the value a secrets-scan lesson is about — describe its *shape* instead ("`wa-` + a phone-number-shaped digit string"). The same rule applies to a commit message and to any issue/PR text. (2) Hash fingerprints in the repo use the **12-hex** convention (`LESSONS-LEARNED.md` L-29 already passes one back to DSH for re-vendoring). (3) **MUST** verify a deploy actually reached `state: ready` after every push — `git push` succeeding is not a deploy. The check needs no CLI login: `curl -s "https://api.netlify.com/api/v1/sites/<siteId>/deploys?per_page=3"` → look at `state` (`ready`/`error`), and `/api/v1/sites/<siteId>`'s `published_deploy.commit_ref` says which commit is actually live (`siteId` is in the gitignored `.netlify/state.json`). The build **log** does need `netlify login`; the API returns an empty `error_message` to an unauthenticated caller, so ask the owner to paste the failing line. See `../reference/LOCAL-TOOLS.md`.

## L-47 · A same-root-cause fix at three of four call sites comes back at the fourth — and a fallback to the exact value the fix exists to avoid is not a fallback

- **Symptom.** DSH re-ran the affected batch against the deployed L-45 fix and reported defect 2 as *partially* fixed: parity and script/table checks now passed, but `brand_terms_preserved` still failed on a correct Elementor edit — `FAIL brand_terms_preserved — brand term(s) translated away: Swarovski, MagSafe`, on a post whose own text contains neither term. The other four language versions of that hub and the 22 Elementor posts all sat behind it.
- **Root cause.** Two misses, same root cause as L-45. (1) `payloadText()` — which feeds `brand_terms_preserved`, `wrong_language_chars` and `placeholder_markers` — still had its own copy of the bug: `else if (v && typeof v === 'object' && typeof v.rendered === 'string') parts.push(v.rendered)`. On the payload side `content` is a plain string; on the **source** side it is the live REST object, so the whole built page counted as *source text*. The source then always looked richer than the payload, and the brand check — `BRAND_TERMS.filter(t => srcBare.includes(t) && !payBare.includes(t))` — concluded a term was dropped. It is the same false-flag class the function already documents for `yoast_head` / `yoast_head_json` (B53). (2) `contentString()` itself ended `String(c.raw ?? c.rendered ?? '')`: when `.raw` is **absent** it fell straight back to `.rendered`, the exact value the fix exists to avoid. That matters because `wpEntity()` fetches **without `context=edit`**, which omits `.raw` — so any caller who forgot the parameter silently got the old behaviour back, which is what DSH measured: `{ rendered }` alone still failed parity; with `raw` present it correctly skipped.
- **Permanent fix.** `payloadText` now routes object fields through `contentString`, and `contentString` uses **`.raw` only** — an absent `.raw` returns `''`, meaning *"no authored body, nothing to compare"*, so the body-level checks **skip** rather than comparing against the render. Callers **MUST** fetch `source`/`before` with `context=edit` (DSH's `submit-hub-zh.mjs` now does; the check is a silent skip without it, not an error). The `before.content` trimming workaround is dropped. Two rules for next time: **MUST** grep for the *pattern*, not just fix the call site that was reported — "the render is not the body" had four call sites, and fixing three left the gate still unsatisfiable; and **MUST NOT** write a fallback to the very value a fix exists to avoid — silently restoring old behaviour for callers who miss a parameter is worse than skipping, because it reads as "checks ran". Tests: `validate-payload.test.mjs` 49 → 55, all six new assertions verified to fail against the pre-fix validator.
- **Correction (DSH's third pass, and it is right).** Both sites above were real defects and both fixes were worth making — **neither was why `brand_terms_preserved` failed.** The actual cause was a *shape asymmetry* (L-48). DSH's own summary of the process failure is the lesson to keep: *"A defect that reproduces under two different explanations has not been explained by either."* Two plausible root causes were named before the hypothesis was tested; the second fix passed its own test suite and still did not close the reported symptom, which was the signal to stop patching and go measure the data shapes.

## L-48 · `before` is a snapshot, not an entity — a flat/nested shape mismatch silently shrank the gate's own check set

- **Symptom.** DSH's third pass found the OC's authoritative verdict was wrong **in both directions** at once. Read back from the `validation` the OC had *stored* for a batch it accepted, only 12 checks had run — and the batch's item reported:
  ```
  widget_count            *** OC SKIPPED ***
  element_ids_preserved   *** OC SKIPPED ***
  length_anomaly          *** OC SKIPPED ***
  ```
  The same payload with a nested `source` ran 13 checks, all passing. So `failed_validation: 0` had marked a batch safe **having verified none of its Elementor structure**, while the one comparison that did run (`brand_terms_preserved`) failed for a bogus reason — `brand term(s) translated away: Swarovski, MagSafe` on a post whose own text contains neither term.
- **Root cause.** The two sides of an item are stored in **different shapes** and nothing reconciled them:
  ```
  payload = { content, excerpt, meta: { _elementor_data, … } }             ← NESTED
  before  = { content, title, "meta._elementor_data": …, "meta._yoast…": … } ← FLAT
  ```
  `seo-batch.js`'s `revalidate()` falls back to `it.before` when no `source` is given, and (1) `parseElementor(source?.meta?._elementor_data)` finds nothing in a flat object, so the three `_elementor_data` guards — B20 stale-copy, B6 hallucination-scale — **silently never ran**; while (2) `payloadText()` skipped the *key* `meta` but not the *dotted key* `meta._elementor_data`, so the entire Elementor JSON (50,082 chars in the measured case, including container settings, image filenames and alt text that `widgetTexts` deliberately excludes) was pushed as source **text**. The source therefore always looked richer than the payload, and `brand_terms_preserved` — `BRAND_TERMS.filter(t => srcBare.includes(t) && !payBare.includes(t))` — concluded a term had been dropped. A gate that quietly shrinks its own check set is worse than no gate: it reports `passed` with the confidence of a full validation while having run a partial one.
- **Permanent fix.** (1) `normalizeEntity()` in `validate-payload.mjs` folds dotted `meta.*` keys into a nested `meta`, applied to **both** `payload` and `source`, so every check is shape-agnostic and a flat `before` is a usable source. It lives in the **validator** rather than in `revalidate()` so the Workbench's vendored copy and any future caller are protected too; `payloadText` additionally skips `meta.*` so the raw-JSON-as-text leak cannot come back. (2) **Skips are first-class**: `checks[].ok` may be `null` ("did not run", with the reason in `detail`), `validatePayload` returns `{ passed, checks, ran, skipped }`, `create` returns `skipped_validation`, and `/seo-review` names the skipped checks against the item. `passed` still fails only on an explicit `false`, so nothing that passed before fails now — but `passed: true, skipped: 0` is a full pass and `skipped > 0` is a partial one. (3) A payload that **writes `_elementor_data` MUST carry a usable source tree**: without one the three layout guards report `ok:false` and the item is blocked — an unguarded layout write is precisely what they exist to stop, so that case fails rather than skips. Tests: `validate-payload.test.mjs` 55 → 72, the new assertions verified to fail against the pre-fix validator (three structural guards absent, brand falsely dropped, gate blocking a correct edit). **MUST NOT** pass a field *snapshot* where an entity is expected — `before` exists for the audit trail and the drift fingerprint; a type error there disables checks instead of raising. **MUST NOT** let a gate's check set shrink without saying so: if a check cannot run, that fact belongs in the result. **MUST** test the data-shape hypothesis before naming a cause — this took three passes, and the first two explanations each had a plausible mechanism and a green test suite.
- **Verified, and the process rule that came out of it (2026-10-03).** DSH re-ran the affected batch against the deployed validator (`validate-payload.mjs` fingerprint `9d5eb99c6eda`, OC deploy `099aa2968`) and it **passes on its own merits** — the three `_elementor_data` guards now run, `brand_terms_preserved` no longer false-flags, and the `before.content` trimming workaround is no longer wanted. The transferable rule, and the reason this lesson is written the long way: **MUST NOT** report a defect fixed until the *reporter's* reproduction passes. Three passes were spent here — the first two each had a plausible mechanism and a green local suite, and both were wrong. A green suite on the fixer's side proves the fix does what the fixer thought; it says nothing about whether it addresses what the reporter saw. DSH's own summary of why is worth keeping verbatim: *"A defect that reproduces under two different explanations has not been explained by either."*

## L-49 · A hand-curated guard list is a coverage claim nobody measured — 193 of 3,803 (4.9%)

- **Symptom.** DSH scanned the live site with an OpenCC-derived zh-hant guard and found **13 items carrying Simplified characters**, including a fully-Simplified product name (`38612` 「送给她的天秤座礼物金属水晶艺术音乐盒」) and `户` in the Elementor footer template's 「客户服務」 — **so every one of the 882 Chinese pages had a Simplified character in its chrome**. The existing guard had never flagged any of it. At the same time it was **refusing correct writes**: four zh-hant fixes were blocked because their corrected text contains `征` or `种`.
- **Root cause.** Two independent errors in one hand-picked list, and they pull in opposite directions. (1) **Coverage.** The 193 characters were the ones someone happened to think of — 4.9% of the 3,803 that OpenCC's `STCharacters.txt` marks simplified-only. It missed `订 礼 记 师 员 务 学 爱 给 会 时 关` and 3,617 others, so `訂製` and `禮品` — the two likeliest slips in a corporate-gift vocabulary — passed the guard. (2) **False positives.** Seven of its characters are *also valid Traditional* — `云 厂 叶 后 广 征 种` (皇后, 征戰) — so it rejected correct text. It also carried **10 duplicate characters**, which is the tell: the list had been edited by hand over time, and nothing could say whether any given character should be in it. A guard list is a *claim about a character set*; nobody had measured this one.
- **Permanent fix.** The list is **derived** from OpenCC's `STCharacters.txt` (Apache-2.0): a character `s` is simplified-only when the mapping actually changes it (`trad[0] !== s`) **and** `s` never appears on the traditional side of any mapping. The second test excludes the ambiguous forms automatically — `台 只 里 后 云 谷 回 价 …`, including the six that had been special-cased by hand (只 繁 慕 谷 回 台, B51/B53) — so the exemption list is now zero-length. One non-obvious addition: OpenCC's ST dictionary also normalises **orthographic variants** (`床 -> 牀`, `秘 -> 祕`, `群 -> 羣`, `峰 -> 峯`), where the left-hand character is *standard* Traditional, so those four are excluded or the guard false-alarms on correct text. Result: **3,803 characters**, committed inline in `validate-payload.mjs` (the file is vendored verbatim — one file, no I/O). `scripts/derive-zh-hant-simplified.mjs --check` re-derives from the dictionary and **fails if the committed list has drifted**; `qa`-style tests in `validate-payload.test.mjs` assert the size, both regression classes (the 12 previously-missed characters caught; the seven valid-Traditional characters not rejected) and Extension-B coverage — 72 → 107 assertions. **MUST NOT** hand-edit a character-class guard: derive it from a source dictionary and commit a check that re-derives. **MUST** iterate one by code point (`[...s].length`, `new Set(str)`, `[...text]`) and never by UTF-16 length — this list has **1,141 CJK Extension-B characters** (U+20000+) and `s.length`/`charCodeAt` logic silently drops every one (DSH's own first derivation undercounted 3,803 as 2,666 for exactly this reason). **MUST** measure a guard's coverage rather than trusting its size: "193 characters" reads like diligence and was 4.9%.
- **Follow-up this exposed (content, not code).** The site-wide scan (`reports/zh-simplified-scan.json` on the Workbench side) lists the 13 affected items and their corrections, and the footer template's `户` affects every Chinese page. That is DSH content cleanup and is tracked in `PROJECT-PLAN.md`, not here.

## L-50 · A validator that knows one shape of an entity is blind to the others — WooCommerce sends meta as a LIST

- **Symptom.** Product writes were being validated against nothing. `validate-payload.mjs` read the Elementor tree from `payload.meta._elementor_data`, but a WooCommerce product carries meta as `payload.meta_data = [{ key, value }]`. Measured on a real product payload: `brand_terms_preserved` **failed** — "brand term(s) translated away: Swarovski" — for a term sitting in the payload's own `meta_data`, and `json_parses`, `widget_count`, `element_ids_preserved`, `length_anomaly` and `seo_title_no_double_brand` **did not run at all** (7 checks instead of 13). The gate silently ran a reduced set *and* failed a correct write, for exactly the writes that most need the structural guards.
- **Root cause.** An entity reaches the control plane in **three** shapes and the validator only understood two of them:
  ```
  nested      { meta: { _elementor_data } }            WP posts/pages, and a payload we build
  flat        { 'meta._elementor_data': … }            the `before` snapshot (dotted keys)  — fixed by L-48
  WooCommerce { meta_data: [{ key, value }] }          wc/v3 products — meta is a LIST      — this lesson
  ```
  L-48 fixed the flat shape by folding dotted keys into `meta`; `meta_data` was not considered, so for a product payload the tree was `undefined`, `payloadText` never reached the widget text, and the Elementor-dependent checks found nothing to work with. The second-order harm is worse than the first: `brand_terms_preserved` failing is *visible*, but the structural guards simply being **absent** is not — a product layout write was being reported `passed` with none of the B20/B6 protection it exists for.
- **Permanent fix.** `normalizeEntity` folds `meta_data[]` into `meta` as well, so every check is shape-agnostic; precedence is `meta_data[]` (a carrier) → nested `meta` (deliberate) → dotted `meta.*` (an explicit snapshot). `payloadText` skips the `meta_data` key so the raw list cannot leak in as text. On the write side, `safe-write.mjs`'s `get()` resolves a dotted `meta.<key>` path from `meta_data[]` too (L-51 depends on this), and declaring the whole `meta_data` list also covers `meta._elementor_data` inside it. Tests: `validate-payload.test.mjs` 107 → 126 and `safe-write.test.mjs` 24 → 36; against the pre-fix code the new validator assertions fail 16 times. **MUST** read an entity's meta from every shape it is expressed in, and **MUST** exercise a new write path against the shape that path actually uses — a payload built for `wc/v3` and a payload built for `wp/v2` are not interchangeable, and the failure mode of treating them as such is a *silently smaller check set*, not an error.

## L-51 · `verified` was per ITEM: a field that silently did not land still reported clean

- **Symptom.** Four product fixes were reported clean while their Elementor trees were untouched. Demonstrated directly against the deployed `safeWrite`: a payload where `description` landed and `meta._elementor_data` silently did not returned `ok:true, verified:true, noop:false`, with `meta._elementor_data: null` in the fingerprint — the tree could not even be read, let alone compared.
- **Root cause.** Verification asked a coarser question than the one that matters. L-44 established that `ok` ("did anything change that I did not ask to change?") cannot answer "did the change I asked for happen?", and added `verified` as `ok && !noop` — but `noop` was `none of the expected fields moved`. So **any** expected field moving was enough to certify the whole item. `expectedFields` is a *permission* list (it must over-declare to allow a write), and it was being read as a *promise* list that a single fulfilled entry could satisfy.
- **Permanent fix.** Verification is now per field. `safeWrite` computes a fingerprint **of the payload** alongside `before`/`after`, and distinguishes three sets: `asked` (the payload supplies a value that differs from `before`), `landed` (the value differs after the write), and **`unlanded` = `asked` − `landed`** — the fields the write was asked to change and did not. `verified = ok && !noop && unlanded.length === 0`, `unlanded` is returned at the top level and inside `result`, and the error names the fields (`requested change did not land in: meta._elementor_data`). It is stored on the `seo_batches` item and shown per item in `/seo-review`. An absent payload value, or one already equal to `before`, asks for nothing and is not held against the write — so over-declaring `expectedFields` stays safe and an idempotent write is not a false alarm. L-44's no-op rule is unchanged (`noop` still means "nothing moved at all"). **MUST NOT** certify a multi-field write on "at least one expected field moved": if the payload asks for a change and the value is unchanged afterwards, the write silently did not happen and that item is a failure to report. **MUST** verify per field, not per item.

## L-52 · A source that is present but incomplete is worse than no source — the check runs and lies

- **Symptom.** `no_new_tables` reported a page's long-standing `<table>` as newly introduced, because the `before` DSH sent carried **only** `_elementor_data` — no `content`. The source side of the comparison was empty, so every table in the payload looked new.
- **Root cause.** The body-level checks built both sides by concatenating `content + description + short_description` **regardless of which fields each side actually had**. An absent field contributed `''`, which is indistinguishable from "the body is empty" — so a source missing a field read as "that field has no images/scripts/tables", and anything in the payload's version of it looked like an addition. The same flaw had a second, unreported face: a **meta-only** write (no `content` in the payload) against a source whose body had two images failed `image_count_parity` with `0 <img> vs source 2`. L-47 had already taught these checks not to compare against a *rendered* page; this is the same mistake one level down — comparing against a baseline that is not there.
- **Permanent fix.** A body-level check now compares only the fields **both** sides carry: `sharedBody = BODY_FIELDS.filter(f => payload[f] !== undefined && source[f] !== undefined)`. If that intersection is empty the check **skips** with a reason (`source carries none of the payload's body fields… an incomplete source runs the check and lies`) rather than running against nothing. Parity counts and the script/table scan are all computed over `sharedBody`; with no source at all the full payload body is judged (the documented source-less mode). A real image wipe or a newly introduced `<script>` — where both sides carry the body — is still caught, which the tests pin. **MUST NOT** run a comparison against a side that lacks the field being compared; absence of evidence is not evidence of zero. **MUST** treat a partial source as a skip with a stated reason, never as a pass or a failure.

## Operational reminders (low blast radius, high friction)

- **Bump `APP_VERSION` at cycle START**, not close (`src/appInfo.js`; corrected
  repeatedly — memory `version-bump-timing`).
- **Netlify deploy credit is limited** — batch commits, confirm before pushing to
  `main` (memory `netlify-deploy-credit`).
- **Node / firebase-tools are already on PATH** — don't re-walk install
  (`../reference/LOCAL-TOOLS.md`; memory `local-tools-available`).
- **A local `/api/* 404` is normal** — dev runs `netlify-cli dev --offline`
  (memory `edge-functions-local-dev`).
- **The QA-admin browser login may be dead** — `.env.local`'s
  `QA_ADMIN_PASSWORD` was the literal placeholder `whatever-you-set` for all of
  V8.14, so nothing that cycle was click-tested. Check the value is real before
  planning any browser verification; if it's the placeholder, say so and ask
  the owner to set one (memory `qa-admin-login`).
- **Don't revive `../plans/PRODUCT-VARIANTS-PLAN.md`** without reading its §4 audit — a
  typed per-variant price breaks the quote margin column and per-customer pricing
  (+5 landmines).

## How to add an entry

New incident → add `L-NN` with **Symptom / Root cause / Permanent fix**, link the
exact file(s), and state the **MUST/MUST NOT** rule it establishes. If it changes
a boundary, also update `ARCHITECTURE-RULES.md`; if it's worth recalling across
sessions, add an auto-memory. Then note it in the Change Log.


## L-60 · A thumbnail helper alone does not guarantee a fast catalogue

- **Symptom.** Some catalogue images became slow or disappeared after editing;
  Figurine grids did heavy work even before scrolling.
- **Root cause.** Zero-age Firebase source metadata caused repeat validation,
  WordPress originals bypassed the helper, and all 293 Figurine cards rendered.
  Gallery replacements/deletions also left legacy cached main-image URLs stale.
- **Fix.** Private one-day caching on scoped catalogue uploads and an admin
  preview/apply metadata repair; gallery and main-image mirrors updated in one
  batch (including legacy URL matches); WordPress-upload WebP delivery; 24-card
  Figurine pagination with return-position restoration. Never delete the old
  photo before the record update succeeds. Measure transferred bytes, headers,
  request latency and rendered-card counts separately. Seeded QA proves failure
  handling, not production timing. Details: `../plans/CATALOGUE-IMAGE-PERFORMANCE-2026-10-14.md`.

## L-57 · Marketplace capture is evidence capture, not catalogue ingestion

- **Symptom.** 1688 listings were slow to transcribe: browser access can be incomplete or blocked, and screenshots caused staff to manually retype facts before a candidate could enter the sourcing workflow.
- **Root cause.** A server-side scraper would not share the staff member’s selected SKU or browser session, would be brittle against marketplace UI changes, and would blur a source listing into an approved supplier/product claim. Giving a browser extension an OC credential would create a second, unnecessary authentication boundary.
- **Permanent fix.** `browser-extensions/1688-capture/` captures only the already-open listing after an explicit toolbar click, stores it locally for 30 minutes, and sends it to the signed-in OC review page. OC writes bounded source text and a supply-gated screenshot to `sourcing_captures`; it does not create a supplier, product, component or quote. **MUST** label its content as evidence, review the selected SKU and supplier facts, and obtain explicit approval before the restricted corporate-gift MCP creates an inactive draft. **MUST NOT** turn the extension into an unattended crawler, capture a page without a user action, or put OC/Firebase credentials in the extension.

## L-58 · An unfamiliar currency must never silently mean HKD 1:1

- **Symptom.** A corporate-gift supplier quote created through the product-writer MCP stored `35 CNY`, while Pricing displayed and published it as `HKD 35.00`. The configured `RMB→HKD` rate was 1.1653, so the correct recurring unit cost was HKD 40.7855.
- **Root cause.** The MCP accepted any three-letter code, including `CNY`, but the OC exchange-rate register uses the accounting label `RMB`. Costing used `rates[currency] || 1`, turning an unrecognised supplier currency into a plausible-looking but incorrect 1:1 HKD conversion.
- **Permanent fix.** `src/costCurrency.js` normalises the Chinese-yuan alias `CNY` to `RMB` before lookup and returns no value when a rate is absent. Corporate pricing visibly marks the cost unavailable and blocks publishing; catalogue-to-quote costing rejects the addition rather than persisting a false cost. The product-writer MCP now permits only `RMB`, `HKD`, `USD`, and `EUR` (accepting `CNY` only as an alias stored as `RMB`). Range costing uses the same alias. Tests pin `35 CNY × 1.1653 = HKD 40.7855` and rejection of an unconfigured `GBP` rate. **MUST NOT** use a fallback rate of `1` for an unknown source currency. **MUST** either canonicalise a documented alias or stop the operation until an explicit rate exists.
- **Live repair and audit (2026-10-09).** The affected Xincai Glassware quote was corrected through the signed-in OC form from `CNY` to stored `RMB`; its component subsequently displayed `35 RMB · MOQ 100 pcs`. A collection-group sweep of all 100 `supplier_quotes` found no remaining `CNY` value. `unit_cost_currency == CNY` was verified with a direct read-only Firestore query (0 results); the separate tooling-currency filter requires an index, so no index was created merely for this incident. Instead, both result pages of the complete 100-record list were inspected for `CNY` (0 matches). **MUST** repair the stored source code as well as making legacy reads safe, then audit both unit and tooling currency fields without adding production infrastructure solely for an ad-hoc check.

## L-59 · A reference label must not override physical provenance — stale WhatsApp account metadata manufactured duplicate conversations

- **Symptom.** Mandy Pong appeared twice (230 and 226 messages). A full mapped-archive audit then found Benjamin Chiu, Leo Wong, and Rex Wong with false Business threads that were complete subsets of larger Personal threads. The actual ZIPs existed only under `~/Whatsapp Archives/Personal/`.
- **Root cause.** The one-time legacy migration allowed an operator-selected account to become thread identity, and unattended import later trusted `entry.channel` before the containing folder. A mistaken Business selection therefore created `business__legacy`; the later correct Personal import created `personal__legacy`. Older parsing also shifted timestamps by roughly two to three hours, so the normal timestamp-bearing fingerprint reported zero exact overlap even though normalized sender/body/attachment comparison proved complete duplication.
- **Permanent fix.** `resolveArchiveAccount(folderAccount, declaredChannel)` makes the Business/Personal folder authoritative for both text and media import. Matching metadata may agree; a conflict stops with `ARCHIVE_ACCOUNT_MISMATCH`. Re-importing one account updates its existing subthread; a second labelled subthread is valid only when a ZIP genuinely exists in the other folder. Repairs prove the smaller record is a complete content subset, preserve it as a `migrated_to` tombstone, and keep the larger authoritative record active. **MUST NOT** infer account from a manifest, migration selector, filename, or display name when the physical archive folder is available. **MUST NOT** concatenate legacy arrays until overlap has been checked without the historical timestamp offset. Tests: `qa/whatsapp-import.test.mjs` 65 → 68.

## L-62 · No prior layout is different from an unreadable layout

- **Symptom:** DSH could not submit a new Elementor page or convert a plain page;
  preservation guards required an existing tree even when none existed.
- **Root cause:** absent baseline, malformed source and first-layout creation all
  shared one failure branch. Treating any source object as proof would allow
  partial snapshots to erase the protection instead.
- **Fix:** collection endpoints and confirmed empty edit-context layouts pass
  preservation checks with an explicit note; first layouts validate node shape
  and unique IDs. Missing/incomplete/malformed baselines remain blocked. Per-item
  `allow:[{check,why}]` retains original failures and appears in human review;
  it cannot waive missing evidence, invalid layout structure/JSON or unlinked
  translation publication. Approval and verified before/after writes remain.
- **Verification:** `npm run test:seo-control-plane`; handoff and fingerprints in
  `seo-control-plane/README.md`, implementation record in
  `docs/plans/ELEMENTOR-LAYOUT-WRITES-2026-10-16.md`.

## Change Log

| Date | Change |
|---|---|
| 2026-08-31 | Created by merging root `INDEX.md` §5 (mistakes table) into full Symptom/Root-cause/Permanent-fix entries, and adding the incidents the mistakes table only referenced: Resend ASCII tag + reversibility (L-04), edge-fn auto-scan deploy outage (L-05), open relay (L-02), Daily-Drafts stale closure (L-07), SEO double-branding (L-09), GA4 blank-column (L-13). |
| 2026-09-01 | Formalized the failure-driven template at the top (Symptom / Root cause / Permanent fix is now the required, explicit format — "changed X" alone is not a lesson), per the Magister failure-driven-changelog pattern. |
| 2026-09-02 | Added L-14 — react-pdf `<Page>` pagination: a blank page from a premium-only section (`paginate([])` → `[[]]`) and a stranded heading from decoupling heading/content across sibling views; the fix is to bind heading+first-row in one `wrap={false}` block and render every tier through `qa/render-proposal.jsx` before shipping. |
| 2026-09-04 | Added L-15 (mechanical `requireFrontOffice→requireModule` migration mis-keyed AI-assist edge fns to `quotes` — retag by call graph + route `<Gate module>`, not by old role; `requireModule` now string-or-array), L-16 (a grid/flex `1fr` track won't shrink below content → `min-w-0` on the child or its inner `overflow-x` is dead), L-17 (`serverTimestamp()` throws inside a Firestore array — use `new Date()` for per-item timestamps in array fields). Operational reminder: the QA-admin login was non-functional all of V8.14 (placeholder password). |
| 2026-09-10 | Added L-18 — portal login stamps failed silently for 26/43 customers (token race + a 9-field-equality self-update rule, both hidden by `stampLogin`'s `.catch(()=>{})`). Fix: `await getIdToken()` + one retry, and a `diff().affectedKeys().hasOnly(['last_login_at','login_count'])` rule clause; 26 rows backfilled from Auth `lastSignInTime`. |
| 2026-09-10 | Added L-19 — loose component lines on an order (item code = a `range_components` code, not a figurine SKU) reserved no stock; `computeRequirements` only exploded through a matched Range BOM. Fix: direct component-code match → 1:1 requirement in `src/mrp.js`. Also: PU line `description` is now a growing `<textarea>` and prints with `white-space:pre-line` (line breaks preserved — reported by XiangXia). |
| 2026-09-10 | Editable reserved quantity (XiangXia ask #2) — a reserved line's qty is now editable inline on the Component/Crystal/Packaging order-stock panels via `adjustReservedLine` (`orderStock.js`) + `EditableQty.jsx`. Movement key carries a per-line `adj_seq` so re-entering an earlier value can't collide with its earlier movement and get deduped by `postMovement`. Design record + landmines: `../plans/RESERVE-QTY-EDIT-AUDIT.md`. |
| 2026-09-11 | Added L-20 — `graphify-out/merged-graph.html`'s hand-rolled vis-network view never disabled physics after the layout settled (graphify's own `graph.html` does), so the barnesHut solver ran on ~5,000 nodes every frame indefinitely while that tab was open. Fixed in `scripts/build-merged-html.py`. Also fixed: Corp Gift product save (`ProductForm.jsx`) had a bare `finally` with no `catch` — a failed write reset the button with nothing on screen; now shows the real error. |
| 2026-09-20 | Added L-21 through L-26 from the V8.16 Product Design port + its post-launch fixes: Tailwind `content` glob missing `.ts`/`.tsx` silently dropped classes app-wide (L-21); a bare `res.json()` leaks a raw browser parser exception on a non-JSON response (L-22); a section that returns `null` when empty is an invisible, undiscoverable feature (L-23); `object-cover` on a short fixed-height box crops reference photos — use `object-contain` (L-24); a non-JSON 5xx from an edge function usually means the platform gave up, not that the request was wrong — confirmed live before adding a silent one-shot retry (L-25); a new B2B-only customer picker doesn't automatically inherit the `RETAIL_TAG` exclusion — it has to be added explicitly, ideally at the shared list source (L-26). |
| 2026-09-21 | Added L-27 — a first pass at "add a Product Design image to an existing figurine product" wrote straight to `range_products.gallery[]` via `arrayUnion`, missing `RangeForm.jsx`'s existing "only this form writes gallery[]" rule (a stale open tab's Save would silently clobber it); caught during live verification by inspecting the actual `<img>` list, not by trusting the UI. Fixed by routing through the form via a new `addGalleryUrl`/`addGalleryCaption` query-param prefill instead of a direct write. |
| 2026-09-21 | Added L-28 — `download-image.js`'s SSRF-hardened allowlist (Storage hosts only) was never given the `crystocraft.com` carve-out its sibling `image-proxy.js` already has for WordPress-hosted figurine gallery photos, so those photos displayed fine but 403'd on download. Added the matching carve-out. |
| 2026-09-23 | Added L-29 — `seo-control-plane/validate-payload.mjs`'s `placeholder_markers` check had zero French/Japanese coverage and Chinese-simplified-only terms, missing traditional Chinese (a first-class site language) entirely; 28 of 29 sitewide leaked-translator-instruction posts, reported by a Workbench handoff, predated any check that could have caught them. Added `FRENCH_INSTRUCTION_RX`/`JAPANESE_INSTRUCTION_RX`/`TRADITIONAL_ZH_INSTRUCTION_RX`, gated on co-occurrence (marker + translation stem) to avoid false-positiving on real copy, per the same shape `SPANISH_INSTRUCTION_RX` already used. Verified independently (not just trusted the handoff) with a standalone script before applying, then the full 35-test suite after. New checksum `8f7599b1c64c` to pass back for re-vendoring. |
| 2026-10-03 | Added L-38 through L-43 from the WhatsApp archive-import build (plan: `../plans/WHATSAPP-ARCHIVE-IMPORT-PLAN.md`): a thread's `messages[]` blows past Firestore's 1 MiB cap once media URLs are inline (Prestige x UA group — spill to `whatsapp_threads/{id}/media/urls`), L-39 (a launchd job's minimal `PATH` can't find Homebrew `node` — use an absolute interpreter path; verify via the job's own log), L-40 (Netlify's secrets scan failed the build on a digit-string in a smoke-test fixture that matched `RENDER_ADMIN_PASSWORD`; rotate it, and keep secrets in Netlify's env), L-41 (a WhatsApp group is not a person — new `group` thread type keyed `account × group-name`, and `isLegacyThread` now keys on `account` alone), L-42 (every `whatsapp_threads` reader must filter the `migrated_to` tombstone or migrated chats show twice), L-43 (a stubbed module must export every symbol its consumer imports — the smoke test's esbuild step is the canary). |
| 2026-10-03 | Added L-44 and L-45 from the two SEO control-plane defects DSH raised while staging a WordPress write (`docs/skills/SEO-CONTROL-PLANE.md`, brief §"After the fix"): a payload-less item became `{}`, wrote nothing, and returned `ok:true/verified:true` so the batch reported `executed` — drift detection cannot prove the *intended* change happened, so `create` now rejects empty payloads, `safeWrite` returns `verified`/`noop`, and `op:'result'` marks such a batch `partial` (L-44); and image/heading parity compared a live `.rendered` Elementor page against a raw payload body, making every correct Elementor edit unsatisfiable — both sides now read `.raw` via `contentString()`, as do the script/table checks (L-45). Both vendored files re-hashed for DSH. |
| 2026-10-03 | Added L-46 after the push for L-44/L-45 turned out **not to have deployed**: every production deploy since the L-40 write-up failed with `state: error` ~36 s in, because that lesson quoted the offending fixture value verbatim, re-introducing the byte sequence the secrets scan matches. L-40's text is now redacted to the value's *shape*, `seo-control-plane/README.md` records 12-hex fingerprints (the L-29 convention; `deno.lock` proves high entropy alone is not the trigger), and `../reference/LOCAL-TOOLS.md` documents the no-login deploy-state check — `git push` succeeding is not a deploy. |
| 2026-10-03 | Added L-48 — DSH's third pass found the real cause of the `brand_terms_preserved` failure and, underneath it, that the OC's authoritative gate had been running a **reduced check set**: `payload` is nested (`meta: {…}`) while `before` is flat (`'meta._elementor_data'`), so falling back to `before` as `source` silently skipped `widget_count` / `element_ids_preserved` / `length_anomaly` *and* pushed the whole Elementor JSON as source text. `normalizeEntity()` now folds dotted keys into a nested `meta` for both sides, skips are first-class (`ok: null` + reason, `{passed, checks, ran, skipped}`, `skipped_validation` on `create`, listed in `/seo-review`), and a layout write with no usable source tree is **blocked**. L-47 was corrected: its two sites were real defects but neither was the cause. `validate-payload.test.mjs` 55 → 72, fingerprint `9d5eb99c6eda`. |
| 2026-10-03 | Added L-50 (a validator that knows one shape of an entity is blind to the others — WooCommerce carries meta as `meta_data: [{key,value}]`, so product payloads had the three `_elementor_data` guards **absent** and `brand_terms_preserved` falsely failing; `normalizeEntity` now folds the list in too, and `safe-write.mjs`'s `get()` resolves `meta.<key>` from it), **L-51** (`verified` was per ITEM: a payload where `description` landed and `meta._elementor_data` silently did not returned `verified:true` — four product fixes were called clean with untouched trees; verification is now per field, with `unlanded` naming what did not move), and **L-52** (a source that is present but incomplete is worse than none — a `before` carrying only `_elementor_data` made `no_new_tables` report an existing `<table>` as newly introduced, and a meta-only write reported `0 <img> vs source 2`; body checks now compare only the fields both sides carry, and skip with a reason when there are none). Tests: `validate-payload.test.mjs` 107 → 126, `safe-write.test.mjs` 24 → 36; 16 validator assertions fail against the pre-fix code. |
| 2026-10-03 | Added L-49 — the zh-hant `SIMPLIFIED` guard was 193 hand-picked characters: **4.9%** of the 3,803 that OpenCC's `STCharacters.txt` marks simplified-only (missed `订 礼`, so `訂製`/`禮品` passed), containing **seven characters that are valid Traditional** (`云 厂 叶 后 广 征 种` — so `皇后`/`征戰` were rejected) and 10 duplicates. Replaced with the derived list + `scripts/derive-zh-hant-simplified.mjs --check`, which re-derives from the dictionary and fails on drift. Tests 72 → 107; against the old guard the new suite fails 26 assertions. The scan that found it also found `户` in the footer template — a Simplified character on every one of the 882 Chinese pages. |
| 2026-10-03 | **Closed — DSH confirmed the control-plane defects are fixed.** Three rounds: defect 1 (empty payload / no-op reported as success — L-44) and defect 2 fixed on the first pass; `payloadText` + the `.rendered` fallback on the second (L-47, real defects, not the cause); and the flat/nested shape asymmetry on the third (L-48 — the actual cause, which had also been silently disabling three layout guards while the gate reported `passed`). Verified against deploy `099aa2968`, `validate-payload.mjs` `9d5eb99c6eda` / `safe-write.mjs` `653305dd4fe8`. The lasting process rule is in L-48: a defect is not fixed until the reporter's reproduction passes. |
| 2026-10-03 | Added L-47 — DSH verified defect 1 fixed and defect 2 only *partially*: the "render is not the body" fix had a fourth call site (`payloadText()`, feeding `brand_terms_preserved` / `wrong_language_chars` / `placeholder_markers`) and `contentString()` still fell back to `.rendered` when `.raw` was absent — which is the default for `wpEntity()` without `context=edit`, so the fallback silently restored the old behaviour. `contentString` is now `.raw`-only (absent → '' → check skips), `payloadText` routes objects through it, and the `before.content` workaround is dropped. `validate-payload.test.mjs` 49 → 55, the six new assertions verified to fail against the pre-fix validator. `validate-payload.mjs` re-fingerprinted (`3bf6c751c578`). |
| 2026-10-09 | Expanded L-58 with the live corrective action and full supplier-quote audit: the one stored `CNY` quote was saved as `RMB`; the complete 100-record collection-group review found no remaining legacy `CNY` unit or tooling values. The tooling equality query required a new index, so the review deliberately used the existing two-page result set rather than creating production infrastructure for a one-off audit. |
| 2026-10-11 | Added L-59 after the archive-inbox rollout exposed four wrong-account duplicate WhatsApp threads. The Business/Personal folder is now authoritative, mapping disagreement is a hard failure, and verified subset duplicates are preserved as hidden tombstones rather than blindly merged. |

## L-63 · JSON encoding is not layout drift; pending snapshots can become stale

**Symptom:** DSH reported four successful Elementor saves as verified:false,
and obsolete pending layouts could later undo newer approved edits.
**Cause:** safeWrite compared serialized JSON bytes (PHP escaped slashes/Unicode);
the queue allowed overlapping same-entity work without supersession.
**Fix:** Parse/canonicalise only valid Elementor arrays for per-field comparison
and fingerprints; keep authored values/array order and exact non-layout text.
DSH passes the reviewed raw target snapshot as expectedBefore to abort stale
updates before PUT. Batch creation rejects active same-entity collisions and
atomically supersedes only explicitly named overlapping unexecuted pending
batches. Replacements need new approval. Review transactions reject stale
decisions; poll/result cannot revive superseded work. Missing page Yoast REST
registration is separate and remains a real unlanded-field failure.
**Verification:** qa/seo-write-safety.test.mjs reproduces slash/Unicode differences,
wrong values, real drift, ignored Yoast, pre-write abort, queue policy and the
actual injected transaction helper. No historical batch results are relabelled.

## L-64 — A receipt is not an execution lock; metadata visibility is not write permission

**Symptom:** unused approved SEO batches could not be withdrawn, metadata carrier
permissions falsely flagged layout drift, and metadata-only writes falsely dropped
brands. DSH also reported public private-meta responses, stale REST cache after a
privacy fix, and a vendor checker recommending an older working checkout.

**Root cause:** only pending batches could be superseded; no atomic claim marked
work in flight before receipts. `meta` and `meta_data` permission expansion differed;
brand comparison ran when no body/copy was written. Earlier page-Yoast guidance did
not explicitly require response visibility and REST cache tests. Working checkout
identity was confused with immutable release identity.

**Fix (local candidate):** transactional protocol-2 claim, withdrawal/supersession
for unclaimed pending/approved batches with zero results, transactional receipts,
all-active queue subscription and visible IDs; metadata permission parity and a
visible untouched-copy skip. Added immutable release-object vendor checker that
never prints repair copy commands. Updated DSH-only WordPress edit visibility,
canonical + cache-busted REST purge, and edit-context reviewed snapshot guidance.
No Workbench or WordPress files were modified. Producer claim integration and
coordinated deployment are still required; a local green suite is not live proof.

**Release closure (16 Oct, 12:58 AEDT):** e516a1c9 deployed as 6ad183af9c09894303c35bbc; 375 CI checks passed, fresh admin/customer sign-ins passed on candidate and production. DSH producer protocol-2 integration remains required; no WP/cache/Workbench changes were made. Evidence: docs/plans/DSH-INTEGRATION-FIXES-2026-10-16.md.

## L-65 — JSON object order is not a Firestore review revision

**29 October 2026 — supplier quote follow-up:** the same JSON.stringify mistake
in `SupplierQuoteForm.jsx` could reject an unchanged agent-created PDF as
"Attachments changed in another session". Its error was above the long form,
off-screen when clicking Save Changes. The existing comparator is now shared
through `src/firestoreValue.js` (SEO retains the `sameReviewValue` export).
Quote form/tier/attachment comparisons ignore map key order; real attachment
changes and array order still block the attachment-only transaction. Errors
receive focus beside Save Changes. Nine actual-form regressions cover map
reordering, genuine conflicts, concurrent approved terms, retry and precision.
Keep these in the GitHub/prebuild gate; an empty attachment fixture alone cannot
reproduce this failure. Release status: see V8.20-SUPPLIER-QUOTE-SAVE-FIX.md in
`../plans/`; local verification does not imply publication.

**Symptom:** Approve and Approve all passing always reported "Review decisions
changed. Reload the queue before continuing" for an unchanged pending batch.

**Root cause:** the stale-review guard compared JSON.stringify(items) from a
listener with a transaction read. Firestore maps are unordered; semantically
identical maps can enumerate keys differently. Our withdrawal UI tests never
exercised approval with realistic map reordering, so they missed the regression.

**Fix:** src/domain/seoReview.js compares actual values recursively while ignoring
map key order and preserving array order, timestamps, numeric meaning and every
reviewed field/decision/receipt. Transaction state guards still refuse stale,
superseded and claimed work. The review diff also resolves flat dotted metadata,
nested WP metadata, Woo meta_data and authored raw text, so valid baseline values
are not displayed as blanks. The original reproduction test failed before this
fix; real React click tests now cover Approve, bulk approval, Send to DSH and
concurrent changed payloads/decisions/array order/state. Never verify an approval
fix by approving an owner's live batch; use isolated data for state transitions.

### Firestore v2 recursive child wildcard bypassed parent reservation checks (Range MCP candidate)

**Symptom:** an emulator test could create an unreserved Range family despite a strict parent allow-create rule. **Cause:** nested `match /{allPaths=**}` matches zero segments in rules v2, so its broad figurine write permission also applied to the parent. **Fix:** require `/{subcollection}/{documentId}/{allPaths=**}` so child privileges remain child-only. **MUST** test denied unreserved creates and identity updates; rules are additive, so a stricter parent rule does not override a broader matching allow. This change is local/prototype, not deployed.

### Keep new Range entry simple and correct in place (16 October 2026)

Owner preference: support a direct Quick Add and a natural-language agent brief equally. Hide optional fields initially, save new quick entries as hidden/unpriced Concept, open the result for review, and offer the existing product when its family already exists. A route change from a new draft to an existing family must use the current route's document ID, never the new draft's generated ID. Emulator create → duplicate → existing-family correction proved one persisted record with its original finish chips. Read [RANGE-PRODUCT-ENTRY.md](RANGE-PRODUCT-ENTRY.md); consolidate blocking questions, retain confirmed corrections, and do not turn optional blank fields into repeated approval requests. MCP write locks remain independent of normal manual OC permissions.


### Validate the authored representation that changes (SEO follow-up, 16 October 2026)

A meta-only Elementor edit skipped image/h2/script/table checks because sharedBody
only considered raw HTML fields. Adding unchanged fallback content made the warning
disappear while certifying the wrong representation. The gate now independently
checks decoded layout settings by element ID, including native image/media and h2
controls; classic raw HTML is checked separately when written. Missing layout
baselines fail rather than borrowing a render/fallback. Declared append-only IDs
include sections/columns/containers, but only actual new widget nodes count toward
widget_count. Portable tests cover the original meta-only case and section append.

Reviewed REST body objects and live `.raw` values must be normalized symmetrically.
A private field absent from context=view is missing evidence, not content drift.
Pre-read absence refuses before PUT; post-read absence remains unverified with a
possible-write warning. Never retry a possibly completed write blindly or replace
the reviewed baseline. Stale review guards retain their transactional refusal and
now provide Reload queue. Claimed/refused receipts are inert audit history; fresh
same-entity work remains possible. Released in app commit dc3aa98f after fresh candidate/production admin and customer checks.

### Pipeline AI evidence errors can be contradictory state changes

17 October 2026: a real six-customer batch returned active/none, then inactive for an already-inactive customer; the generic evidence error concealed both. Keep the validator strict. Prompt for changes only, explicitly omit completed transactions with no outstanding request, and feed safe validation instructions into the bounded retry. Evidence passage IDs must resolve to exact original digest text; never repair an invented quote. Use small calls and singleton fallback so one unsupported response cannot block all remaining customers. No AI operation confirms or closes a Pipeline position. Regression coverage: `qa/customer-pipeline.test.mjs`; operator notes: `../plans/CUSTOMER-PIPELINE-2026-10-17.md`.


### Customer summary errors need distinct diagnostics and bounded source batches

18 October 2026 (released `4cbaddf0`, both role gates passed): the shared digest's catch-all 502
concealed timeouts, output truncation, malformed/missing customer results and
provider failures. Two identical six-customer attempts could each contain
144,000 source characters; one failed batch blocked the whole refresh. The
screenshot does not establish which failure occurred, because the old response
retained no diagnostic category. Do not claim a measured provider root cause
without evidence. Bound new requests by both count (three) and source characters
(24,000); split only recoverable failures, with singleton termination. Expose safe
failure categories without provider bodies or customer text. Keep exact-ID and
nonempty/length validation and the final save only after all batches pass.
Imported conversation history pages must be assembled by customer and parent
before filtering message dates; sync timestamps are not message dates. Missing
referenced pages fail closed. Tests cover preservation, split recovery, provider
failures, long windows, page history and real-page period selection. Rules only
extend the existing Pipeline source-cache allowlist; no new role access.


### Expiring image URLs are not stable media identities

18 October 2026, DSH image-access local implementation: signing the same object
again changes its URL, so hashing that URL duplicates WordPress media. Return a
stable image ID and actual content hash, and have DSH key its upload ledger on
product + image + hash. Five-minute URLs are transfer capabilities, not public
image sources. Legacy missing visibility defaults to public for display only;
never reuse that default for external export. Re-read approval at download,
block customer branding independently, and pin object generation. ImageGallery
Save as new previously omitted the branding tag while copying visibility;
inherit the tag and require fresh Public approval for edited bytes, including
hero mirrors. Local tests use fictional records/files and real Storage/Firestore
emulators, not production catalogue fixtures. Released 18 October under explicit
owner authorization with private read-only credentials and fresh candidate/production
two-role login gates. Existing gallery approval metadata remained unchanged; no
WordPress uploads or publishing were performed. See DSH-IMAGE-ACCESS-RELEASE-2026-10-18.md.


### Page-sync fixtures must retain stateful hooks

25 October 2026: adding useSummaryUpdate to Dashboard passed its focused tests,
actual browser navigation tests and candidate/production role gates, but the CI
workspace fixture automatically replaced every unrelated default import with
()=>null. The new hook was replaced with null, so all 21 page-sync cases failed
before exercising their assertions. Access rules, swatches, images, merges,
Pipeline and design-project emulator checks had already passed.

Keep the real status hook/store in workspaceSyncPlugin and explicitly block only
the unrelated summary-generation boundary. Unknown default useX hooks now throw
an actionable fixture-configuration error rather than returning null. A real-page
emulator regression triggers the blocked AI boundary, verifies retained error and
unlocked retry after Dashboard remount, and confirms the saved cache is unchanged.
Run the complete CI emulator command when changing Dashboard/CustomerDetail imports,
not only prebuild: prebuild does not include the page-sync emulator job.

### A polling deadline cannot interrupt the operation it is awaiting

2 November 2026: CI twice reached its job limit after the last reported
workspace case 20. The original intermittent trigger was not reproduced by
ten unchanged Node 22 runs or a phase-instrumented Linux run, so it is not
claimed repaired. A confirmed harness gap was independent of that trigger:
eventually checked time only around await act; a stuck await never returned
to the check, and no parent-process deadline bounded the suite/worker.

Named Node deadlines now fail asynchronous stages with their exact label;
the parent watchdog also interrupts a busy JS worker and cleans up its owned
process group, always failing the run. Eight fault tests verify those paths.
A real nested Node-worker test caught NODE_TEST_CONTEXT inheritance returning
false success; the new launcher strips that internal flag. Keep every original
assertion and real stateful hook; do not hide failures with force-exit, retries
or a longer job timeout. [QA repair and limits](../plans/V8.20-WORKSPACE-CI-RELIABILITY.md).

### Preserve the baseline before splitting a large page

1 November 2026: the first CRM cleanup moved independent viewers/cards/dialogs
while keeping parent subscriptions and writes in place. Fifteen extracted
function syntax trees matched their originals; real-component and workspace
tests plus fresh role checks established the release evidence. A pre-existing
history index failure was reproduced on the old build and repaired later under
separate scope. Preserve this distinction: matching extraction bodies is useful
evidence, not proof that every old feature worked, and a later bug fix must not
be described as an unchanged move. Keep stateful hooks real in CI fixtures.

2 November: the first Daily Drafts slice moved only targeting presentation.
Eight real-page cases passed on the original and extracted page; restoring the
markup recovered the entire baseline source exactly. Original/current desktop
and mobile DOM, state and geometry matched, as did paired active PNG bytes.
Keep this page-level coverage with fictional service boundaries: testing a
standalone control alone would not prove its props still drive the original
generation handler. Local parity is not GitHub CI or a live release gate.
See [targeting cleanup](../plans/V8.20-DAILY-DRAFTS-TARGETING-CLEANUP.md).

The subsequent Sent-history extraction kept reply state and handleLogReply in
the parent. Eight real-page cases pin source identity, exact CRM payloads,
optional text, per-row state, busy handling and both write-failure stages through
fictional boundaries. Preserve even existing retry behaviour during a pure
extraction; changing write ordering is a separate repair. Live QA opens and
cancels the form, while submitted replies are tested only with fictional data.
Paired original/current desktop/mobile open and closed captures were byte-
identical. [Sent cleanup evidence](../plans/V8.20-DAILY-DRAFTS-SENT-CLEANUP.md).

The standing-rules slice likewise retains all state/approval/write handlers in
the parent. Twelve new real-page cases verify that direct adds stay pending,
only explicit approval includes a rule in the next prompt, and editing/cancel,
reviewer identity, busy/error and delete confirmation stay unchanged. Live QA
uses only unsaved input and Cancel. Compare saved PNG dimensions per tab before
claiming byte parity: viewport overrides did not resize both tabs in a two-tab
check, so those unequal-size captures were excluded. Report DOM/geometry and
image-byte evidence separately. [Standing-rules evidence](../plans/V8.20-DAILY-DRAFTS-STANDING-RULES-CLEANUP.md).

The code/data-size review is a dated baseline, not a maintainability score or a
retention instruction. Label source SHA, counting boundary, metric/listing times,
root versus nested counts, and Firestore data/index bytes versus Storage file
bytes. Moving code can increase files/lines while clarifying ownership. Large
files or old prototypes need reference/usage review before any archival/deletion.
Use the [cleanup plan](../plans/OC-MAINTENANCE-CLEANUP-PLAN.md) for proposed slices
and [dated handoff](../plans/V8.20-SESSION-HANDOFF-2026-11-01.md) for released state.

### Single-field index overrides must preserve each query scope

1 November 2026: enquiries.date had only COLLECTION_GROUP indexes. A lead's
ordinary collection orderBy(date, desc) therefore failed with missing
COLLECTION_DESC even though records and dashboard-wide queries were intact.
A single-field override replaces normal indexes; adding group scope must not
silently remove collection scope. Restore both collection directions while
preserving group/live specs, patch only the exact field with indexConfig mask,
and wait for READY. Do not deploy an empty composite manifest over unrelated
live indexes. A read-only audit credential's 403 made no change; the existing
authorized Firebase deployment session applied the same additive plan without
IAM changes. Successful dry run is not evidence of write permission.

Catch read rejections separately from writes: finally alone can turn failure
into a false empty list. Expose Retry, ignore abandoned-contact responses and
do not report a successful save as failed when only its refresh failed. The
emulator cannot establish production index readiness. Real readback verified
47 existing lead histories, 358 group records and unchanged unrelated indexes;
candidate Retry recovered from the actual index-build error, then both fresh
production roles passed. [Evidence](../plans/V8.20-LEAD-INTERACTION-HISTORY.md).

### Controlled composer extraction and login QA input

3 November 2026 — Document References follows the same controlled-extraction
boundary. Keep the ordinary named invoiceFieldRef on the original input so the
parent's query-driven scroll/focus effect still runs after loading. Number
allocation, immediate invoice persistence and functional revision updates stay
in the parent. Characterize actual page/service payloads before moving markup:
the original saved Woo fixture exposed distinct missing total/HKD-payout load
fields. Record that accounting debt separately, preserving its own repair scope
and tests rather than silently changing financial behavior during extraction.
[Document References evidence](../plans/V8.20-SHIPMENT-REFERENCES-CLEANUP.md).

2 November 2026: keep Daily Drafts orchestration and template/AI handlers in the
page while moving only controlled markup. Recover moved child markup in the
parent and compare the whole baseline source; then pin real-page callbacks with
fictional boundaries and measure actual desktop/mobile DOM/geometry. Report
screenshot differences honestly rather than equating matching geometry with
pixel identity. For fresh browser role checks, replace both login fields with
fill: native typeText can append to retained/autofilled values. Browser email
validation caught one concatenated-input attempt before authentication; explicit
replacement passed without changing credentials, profiles or app code.
[Composer scope and verified release](../plans/V8.20-DAILY-DRAFTS-COMPOSER-CLEANUP.md).

### Preserve shared attachment boundaries during presentation cleanup

2 November 2026: Daily Drafts product/link/image markup moved into controlled
components while state, public/legacy gallery filtering, storage sequencing,
the shared two-image cap and createDrafts attachment payload remained in the
page. Pin the final payload in real-page fictional tests, not only selection
appearance. Existing Cancel retains unsaved link fields and unlinking a product
retains selected master images; characterization preserves those semantics.
Six desktop/mobile states matched DOM/geometry and pixels. Live role QA can
check product/link controls without uploads, AI, persistence or customer email.
[Attachment release and verification](../plans/V8.20-DAILY-DRAFTS-ATTACHMENTS-CLEANUP.md).

### Master refinement is AI chat, with a separate email boundary

2 November 2026: moving the master chat into controlled presentation preserved
its parent payload/history, redraft and closed-panel completion behavior, and
pending-rule review. Twelve real-page cases pin Enter/button, errors/busy and
explicit approval. Six desktop/mobile states matched DOM, geometry and pixels.
Live QA scoped Send to the master-chat input container and used unsaved fictional
copy; no recipient drafts or emails. Refresh discarded QA state. Read textarea
live values rather than expecting a value HTML attribute, and wait for actual
catalogue/image loading before recording a role gate.
[Verified refinement release](../plans/V8.20-DAILY-DRAFTS-REFINEMENT-CLEANUP.md).

### Pending-card extraction and faithful SDK fixtures

2 November 2026: Pending Review presentation moved into a controlled card with
grouped view/actions/limits, retaining parent state and all send/write workflows.
Recover keys and imports along with markup for whole-page parity. The new tests
caught a fixture mismatch: synchronous ref/serverTimestamp had been wrapped in
promises. Correct those contracts and provide resolveDir for a React-importing
custom namespace before trusting Node/browser fixture parity. A controlled-select
CustomerPicker fixture tests its parent contract, not its internal search. Both
live queues were empty; populated UI/actions were tested fictionally and the gap
recorded, without creating business records or sending customer mail.
[Verified Pending Review release](../plans/V8.20-DAILY-DRAFTS-PENDING-CLEANUP.md).

### Bulk rewrite extraction needs async-state characterization

2 November 2026: moving bulk controls into presentation preserved the page's
sequential target snapshot, histories/memory, partial successes, timers and Clear
confirmation. Test edits during awaits and a skipped target mid-batch, not only
button states. Keep progress expiry frozen only for disclosed visual snapshots;
test the real two-second behavior with a controlled unit-test clock. Apply and
Clear success/failure/cancel ran through fictional services. Both live queues
were empty, so populated action proof stayed fictional with no live writes/mail.
[Verified bulk-toolbar release](../plans/V8.20-DAILY-DRAFTS-BULK-CLEANUP.md).

### Route reuse and write timeouts need outcome tests

6 November 2026: a lifecycle review reproduced stale order A data under B's URL,
including a fictional Save that overwrote B's header/lines. Normal navigation
controls alone missed it. Key independent editors by record identity, guard
abandoned async responses, and block editing until a matching header/line pair
loads. Missing/read-error screens need Retry and no Save action.

A six-second Promise.race also hid late save failures and could invoke financial
updates before the existing-line query had even constructed a line batch. An
offline-capable SDK does not make every unfinished async operation a durable
write. Submit header and line reconciliation in one batch after the read; display
pending until acknowledged, preserve late rejection feedback, and guard repeated
submits and completion navigation after leaving the editor. Verify actual SDK
queue/reconnect behavior separately from mocked timing. Do not describe atomic
save as multi-user locking or durable synchronization with a second database.
[Correction evidence and limits](../plans/V8.20-SHIPPING-LIFECYCLE-FIX.md).

The real-SDK fixture initially passed assertions but retained a gRPC connection
when one cached client spanned emulator clear/reset sequences. Fresh per-case
clients and explicit termination removed that hang; test and cleanup deadlines
remain failures, with no forced successful exit. Keep the persistent browser
queue proof separate from a Node client's memory-cache fixture.

### Preserve editor mapping separately from stored-record normalization

6 November 2026: saved-header mapping extraction retains the exact editable
whitelist. Empty strings, null, zero, legacy UC precedence, imported-PI references
and Woo payout metadata have distinct existing meanings. Move the expression
intact and supply the form's destination defaults; do not replace it with
normOrder or a raw record spread. Pair focused full-field/no-mutation cases with
original/extracted real-form loading, save/reopen and delayed-response regressions.
The mapping helper has no I/O or authority to change lifecycle sequencing.
[Scope, verification and release](../plans/V8.20-SHIPMENT-HEADER-MAPPING-CLEANUP.md).

### Keep navigation presentation separate from workflow ownership

6 November 2026: Shipping page-header/tab extraction preserves ordinary print
anchors, new-tab attrs, title precedence and parent-controlled disabled/error
states. Keep actual Packing/Freight mounting, unsaved header/line state, route
identity and number/save handlers in the page. Test tab return with edited fields,
order-to-order/new resets and parent pending-save forwarding, alongside isolated
component callbacks. Check complete header/tab screenshots at desktop/mobile;
use instantaneous scroll for captures so smooth scrolling cannot omit the title.
[Source restoration, parity and release](../plans/V8.20-SHIPMENT-NAVIGATION-CLEANUP.md).

### Parity is not a combined-workflow health certificate

6 November 2026: the Shipping health/ownership checkpoint passes all 149 existing
regressions but reproduces additional source-association and financial-recovery
defects with fictional records. The affected mechanisms predate recent extractions.
Exact restoration and visual parity can faithfully preserve a pre-existing bug;
passing characterization assertions may be asserting that bug, not correct output.

Test an operation's identity through replacement, failure, completion and user
navigation. A newest-request token alone cannot fix a failed replacement whose
selected file differs from the retained parsed data. Match ERP adoption to that
same source. Test every financial writer/recovery path through the real handler,
and compare customer/admin print, words and actual Excel values with and without
deposit. A partial Re-sync can erase fields its warning does not compare.

Preserve the distinction between a repeated client allocation request and proven
live duplicate issuance; mocked I/O does not establish backend idempotency. Keep
native saved-PDF/layout proof separate from actual print-component assertions.
These are review findings with proposed fixes, **not implemented corrections**.
[Evidence, ownership and repair sequence](../plans/V8.20-SHIPPING-HEALTH-OWNERSHIP-REVIEW-2026-11-06.md).

### Commit the PI source with its parsed result; scope ERP adoption to both

6 November 2026: the authorized SH-01/02 correction keeps attempted filename and
committed attachment separate. A failed replacement preserves the current draft
and the previous successful file; a stale completion cannot clear the current
busy state. Clearing the old ERP result on selection is insufficient by itself:
both its response and the adoption callback must verify import identity and SO.
SO edits invalidate synchronously; fast ERP completion must not depend on React
already rendering the new header. A replacement without an SO must not revive
an older comparison merely because header fallbacks retain that old SO.

Test attachment/header/line payloads through fictional Create, not just filename
text (failure messages legitimately name the rejected file). Keep optional-unit
fixtures separate from the real parsed-pcs→ERP adoption control: a baseline-proven
unit warning is existing debt, not permission to suppress unexpected React errors.
[Behavior, regression evidence and release state](../plans/V8.20-SHIPPING-PI-OWNERSHIP-FIX.md).

### Recovery needs complete source facts and observable outcomes

6 November 2026: SH-04 corrects the financial copy's separate partial Re-sync
writer. Share all owned fields with ordinary saving, then compare the same raw
saved representation used for recovery. A normalized list can trim notes or
coerce whitespace Accounting Total to zero; mixing it with raw server writes
creates perpetual drift or destructive coercion. Preserve trusted document ID
after spreading `_raw`. Keep display normalization unchanged.

Treat unavailable/partial reads as unknown, not empty. SI-targeted exact-count
reads avoid calling older rows missing just because a capped list omitted them.
Reject ambiguous source accounting corrections, unknown actual totals and a
financial row owned by another order. An existing cash/status/allocation field
does not become reconciliation-owned because it appears in a returned record.
If the ledger has a known accounting amount but its own base total is unknown,
that also needs review when source accounting is blank. A missing ledger base
must not hide the authority conflict, including when the recorded amount is zero.

Keep ordinary save best-effort behavior separate from strict explicit recovery.
Show read/write/readback failures, report partial results, and verify readback
before success; a failed acknowledgement can still have committed, so first
refresh the financial check before retrying a write. Actual SDK tests must prove
cached data cannot satisfy a fresh-server requirement. A temporary Java path
from an earlier session is not proof the runtime still exists.
[Verified scope, tests and release state](../plans/V8.20-INVOICE-RECONCILIATION-FIX.md).


### An atomic allocator still needs durable cross-system recovery

8 November 2026, SH-05B: an atomic SI/UC transaction does not make its later
Firestore link atomic. Persist an operation before SQL; bind its UUID to the
exact server-frozen request; recover the same receipt after lost responses.
Separate allocation, linking and follow-up outcomes. Explicit split/reissue is
a new reviewed intent, not order_id uniqueness or a guessed historical result.
Keep legacy tabs/RPCs fail-closed across app rollback.

Do not let recursive ** rules match the protected parent at zero segments, or
let an own-customer grant expose private operation children. Use current loaded
reference revisions to reject old saves atomically. Protect a manually edited
financial row with a receipt-time full typed snapshot; an updated_at-only check
or rereading the edited row as a new baseline can still overwrite approval.
Native multi-connection PostgreSQL tests and actual Firebase SDK/rules tests
must prove these boundaries. [Design, migration and evidence](../plans/V8.20-INVOICE-RETRY-RECOVERY.md).


### Initialization and editable drafts need one handoff

8 November 2026, SH-06: independent quote-prefill and common customer startup
could complete in either order, show success before data arrived or overwrite
edits. Catch the whole read attempt, apply header/lines only when initialization
completes, and enable editing afterward. Retry starts a fresh attempt; cleanup
must discard every earlier callback, not only the quote request. Preserve optional
catalogue fallback, empty-quote entry and existing price/snapshot mapping instead
of turning source-loading repair into new conversion policy. Test delayed and
failed reads with the actual form/Router, including a pending common read from a
failed attempt that resolves after the user edits the successful retry.
[Scope, tests and release evidence](../plans/V8.20-QUOTE-INITIALIZATION-FIX.md).

### Conversion intent differs from quote identity — review finding, not a fix

8 November 2026, SH-08: current-page tests reproduce Back/two-tab extra orders,
swallowed/late quote backlinks and Duplicate quote inheriting its previous
order's link. Actual SDK concurrency preserves distinct SOs and orders, but no
conversion identity. A same-editor guard and atomic SO/order transaction do not
provide cross-tab retry recovery or atomic source linkage. A scalar backlink
also cannot prove original ownership after header copying.

Propose one durable request per intended order and atomic receipt/source linkage;
Open/Resume repeats and make additional orders explicit. Never impose unique
quote_id or deduplicate historical orders by matching notes/amounts. Do not call
a deliberately injected lost-response fixture a proven production SDK failure.
Old tabs submit manual-looking orders without a source ID: protecting only new
fields cannot enforce a universal legacy-client cutover. These are documented
findings and a proposed protocol, with no implementation in this review.
[Evidence, migration limits and acceptance plan](../plans/V8.20-QUOTE-ORDER-CONVERSION-RECOVERY-REVIEW.md).


### Persist the conversion intent; keep recovery independent of source validity

8 November 2026, subsequent SH-08 implementation: stable per-intent IDs and an
atomic SO/order/lines/receipt/source-link transaction recover lost responses
without suppressing deliberate additional orders. Keep all prior receipts,
freeze reviewed details and compare complete typed source/item fingerprints;
Firestore map order, timestamps, literal lookalike maps and null/NaN are distinct
concerns. Quote copy must omit lifecycle ownership, while preserving content.

Source validation governs fresh creation. If the source later becomes invalid
or uploaded, saved history/Resume/cancellation must remain reachable; do not
hide recovery behind the prefill error. An old source-less tab is still a manual
Create at the backend: field guards cannot promise global legacy deduplication.
Real Admin/Web SDK, separate native Chrome tabs and split/reissued-invoice
regressions complement actual-form tests. [Contract, limits and release evidence](../plans/V8.20-QUOTE-ORDER-CONVERSION-RECOVERY.md).


SH-08 release closure: dd053d7 / production 6af0400b2d921e13640ca822 passed both
exact-SHA jobs, fresh candidate/production roles, live read-only status/denial,
actual SDK Retry, rules readback and served-file/function-package equality.
Archive digests can change when repackaged without existing function source
edits; compare the actual candidate/production packages rather than assuming
baseline archive equality from source equality. No production business writes
or numbers were used; old tabs still require refresh.


### Package dependencies inside release checkouts and test the deployed mail trigger

A checkout can build with an external `node_modules` symlink while the uploaded Node function lacks Firebase Admin and returns HTTP 502 at startup. Copy physical dependencies into the release checkout, repackage, then require fresh candidate and production endpoint/role checks. Compare the actual function-package digests and schedule in the two deploy manifests.

Netlify CLI may return masked secret values. Presence alone cannot prove a mail key is usable. Exercise the deployed registration handler with a clearly labelled fictional application, check the fixed recipient and provider acceptance, then remove only the owned fixture. Preserve the distinction between provider acceptance and inbox delivery. [Portal release evidence](../plans/V8.20-PORTAL-ACCESS-ALERTS.md)

## Saved-order conflicts and actionable Portal counts — 9 November 2026

- Enforce expected edit versions with the atomic header/line write and Firestore rules. A fresh query at Save alone cannot protect an older draft. Invoice Admin writers must also invalidate an older editor; reservation flags keep their separate ownership. Preserve rejected edits before submitting and compare with the latest version explicitly.
- Read every line when building an edit snapshot: Firestore `orderBy` excludes legacy documents missing the ordered field. A header/lines/header version check prevents initializing a mixed-version form.
- Match timestamp precision across SDKs and rules. Rules `Timestamp.toMillis()` returns an integer; a microsecond-precision SDK timestamp needs a whole-millisecond comparison stamp. Test the actual SDK/rules boundary.
- Keep actual SDK scenarios isolated with an external process deadline. Avoid a redundant second network-enable call during offline cleanup. A test must finish normally after its assertions; retained sockets are a failure to investigate.
- Adapt older fixtures to the guarded contract while explicitly testing old-client refusal. Compare deployment artifact digests, routes, runtimes, schedules and static hashes; deployment IDs and creation timestamps legitimately differ.
- A Pending approval total and an operator action count serve different purposes. Confirmed Waiting for reply should leave the review badge while remaining Pending. Use a bounded admin-only projection of private follow-up state, refresh after actions, ignore late responses and retain a conservative count when status is unavailable. Status reads must not expose correspondence, send mail or change approval.


## 12 November 2026 — Review confidentiality and edit ownership

- **Symptom:** customer-readable corporate records included Internal Remarks, hidden image tokens and published markup. **Cause:** UI filtering happened after full-document delivery. **Fix:** deny raw customer reads and explicitly project eligible fields/images/prices server-side; move account markup/group to an internal record without recalculating prices. Protect featured tiles and proposal readers too. Previously issued bearer links are a separate revocation concern.
- **Symptom:** a legacy applicant could seed an ERP code that survived status-only approval. **Fix:** strict self-create/update field boundaries, server-derived approval linkage, and an independent authoritative CRM read on every ERP history request.
- **Symptom:** rename-only product save could restore an old hero or visibility. **Fix:** changed-field transaction over form-owned fields; same-field conflicts retain the draft.
- **Symptom:** customers with recent linked-lead messages could enter quiet90. **Fix:** traverse only explicit linked lead IDs, deduplicate links/paths, select metadata only, and mark missing lead roots partial. Fictional tests cover all four mechanisms and preserve unrelated records.

## 15 December 2026 — WPML currency checks before translation sync

**Bordeaux pricing.** We initially treated 538 and 593 in the Spanish parent record as evidence of a current storefront error. Those are the correct HKD equivalents of USD 68.99 and 75.99. The October defect was displaying the HKD-sized numbers as USD. DeepSeek corrected 856 translated variations on 9 October. A 7.8× ratio alone cannot tell these cases apart.

**Check the live configuration.** On 15 December WCML was set to `by_location`, but the active `crystocraft-default-currency.php` override defaults unidentified visitors to USD to match the Merchant Center feed. A saved currency choice takes precedence. With a billing or shipping country the override defers to WCML. WPML browser-language redirect was disabled. Language, IP location and currency selection are separate. Recheck these settings before diagnosing a future incident.

**Before changing any prices or synchronizing translations**

1. Match WPML groups and individual options. Read raw variation prices separately from parent price entries and lookup ranges. WCML can convert values returned by WordPress getters. Never copy a displayed amount into the base price.
2. In a fresh browser compare the same options in the same currency across languages. Use the visible switcher and verify the active currency. A URL parameter alone did not switch our session. Compare the selector, Store API and structured data with their currency codes and rounding. Verify checkout separately before making claims about charges.
3. For Bordeaux (group 67586, English 49106, Spanish 49113), active variation prices matched. Both storefronts showed USD 69–76 rounded and HKD 538–593 after switching. The Spanish parent still had a lookup maximum of 593. Russian copying and publication on staging changed that parent. Compare before and after on staging, including other languages. Establish whether WooCommerce is rebuilding a stale range before deciding on a repair. Keep the Russian release on hold pending verification.

See [Russian rollout checks](../../SEO/RUSSIAN-PILOT.md). DeepSeek Workbench references include `reports/TRANSLATED-PRICE-DEFECT-2026-10-09.md`, `SEO/STATUS.md` (14 October currency override) and `SEO/LESSONS-LEARNED.md` (B226–B227).

**Resolution on 15 December.** The staging sync had correctly rebuilt the stale Spanish parent range from its six visible variations. Restoring the old range had undone that correction. WooCommerce's native parent price sync was tested on staging and applied to Spanish 49113 on production. Use the corrected USD 68.99–75.99 baseline for future comparisons. All six English and Spanish SKUs matched in each of four selectable currencies after repair.

## WooCommerce performance and mobile cart checks · 24–25 December 2026

[Session evidence and hosting review](../../SEO/SESSION-20261224-25-HK.md) · [Publishing coordination](../../SEO/WEBSITE-PACING.md)

- Count background requests separately from page speed. Record cache age, first byte and largest contentful paint together. Retain 503s and slow samples. A successful retry cannot establish continuous availability.
- On mobile, confirm the variation, quantity, font readiness and actual hit target in the visual viewport before tapping once. When the badge times out, check the request and cart after reload before concluding the operation failed. Never repeat a cart mutation to satisfy a test.
- Coordinate bulk edits across operators. A local lock only covers participating processes. Check automatic invalidation before refreshing individual affected pages. Keep stock, price and checkout events intact.
- Compare host counters over aligned windows and check for pool restarts. Keep test delays separate from visitor timings. Record reseller terms separately from public estimates.

The cart test helpers and pacing scripts referenced in the handoff are local to the original working copy and excluded from this documentation release.

## 25 December 2026 · Storefront and buyer catalogue

A working page number does not demonstrate header parity. A page-one-only template guard and a required description both hid the corporate banner on later pages. Check the markup and compare translated destinations. First-page and paginated cache entries age independently. See [category checks](WPML-CATALOGUE.md) and [release evidence](../../SEO/STORE-FRONT-UX-20261225.md).

On the buyer portal, distinguish a failed request from zero matches. Test whitespace, long filters and tablet access with fictional buyer roles. For recovery and evidence see [the session index](../reviews/SESSION-20261225.md).
