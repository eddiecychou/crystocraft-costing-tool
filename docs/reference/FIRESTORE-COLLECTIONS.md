# Firestore Collections Map

Released dashboard workbench (10 November, `e5d71ac`): optional internal customer
`dashboard_work` stores explicit stages (exploration/quotation/order), revision,
operation event ID and actor/time. Absent records stay absent; no backfill/new
collection/index/rule deployment. Merge unions manual stages. New open tasks
activate existing sales_pipeline + pipeline_history atomically using the existing
manual contract; notes/completion do not close/activate work or stamp contact.
Contact dates are a read-only projection of selected communication metadata,
not a new stored customer tracker. [Schema and migration review](../plans/V8.20-DASHBOARD-WORKBENCH-AUDIT.md).

Customer Pipeline (2026-10-17): customer `sales_pipeline` stores the confirmed position and separate AI proposal. `customers/{id}/pipeline_history` contains immutable before/after decisions. CRM capability only, never portal-readable. Each update requires matching revision, actor/time and atomic history; merge locks apply. Customer merges preserve both active request texts and both audit histories. Domain: `src/domain/customerPipeline.js`.

24 top-level collections, ~20 nested subcollections, and 2 collection-group
wildcard rules. Every entry below traces to a `match` block in
`firestore.rules` (~500 lines) — that file is the authority on auth
posture; this doc is the map, not a substitute for reading a rule when it
actually matters (e.g. before changing one).

**Auth key:** *admin* = admin-only. *staff* = admin **or** the V8.12
`production` role (`isStaff()` in `firestore.rules`) — the supply side of the
tool. *portal* = an approved, signed-in customer can read their own data
(never write, except the few marked). *self* = the signed-in user's own
doc/uid. *public* = written by an unauthenticated caller, always through a
specific edge function's service-account write, never directly from the
browser.

**V8.12 RBAC:** the `production` role reads/writes the supply-side
collections (catalogue, components, suppliers, purchase orders, inventory,
figurines) and is denied everything customer/finance/marketing. Anything
below still marked *admin* is a hard wall production never crosses; *staff*
marks what V8.12 opened. The capability map is `src/access.js`; the rules are
the boundary. See `PROJECT-PLAN.md` V8.12 §2.

## Core auth & catalogue

Catalogue main-image mirror (2026-10-14): corporate `products` carry
`heroImage`, `heroImage_visibility`, and `heroImage_branded_for_customer_id`,
updated atomically with the selected gallery image. These are display hints,
not document confidentiality. The admin image maintenance preview/apply
updates only these fields and referenced Storage cache metadata; no new collection.

- `users/{uid}` — one Firestore mirror of a Firebase Auth account: `role` (`admin`|`staff`|`customer`, V8.14 flat), `modules[]` (staff capability keys), `status`, `ws_discount_pct`, `pricing_group`, `customer_id`, `ui_lang` (`'en'`|`'zh-Hans'`, V8.14 — drives the partial Simplified-Chinese supply UI), and last-seen fields `last_login_at` / `login_count` (stamped by `authActivity.js` `stampLogin()` from `useAuthState`; feed `PortalLogins.jsx`). `last_login_backfilled: true` marks the 26 rows set from Firebase Auth `lastSignInTime` on 2026-09-10 (L-18) — `login_count` there is a floor of 1. Auth: admin full; self can create pending + two self-update paths — a broad edit that freezes 9 admin-mirrored fields (`role`/`status`/`modules`/`ws_discount_pct`/…, **not** `ui_lang`), and a stamp-only clause `diff().affectedKeys().hasOnly(['last_login_at','login_count'])` (V8.15, L-18 — the fragile 9-field chain was denying customer login stamps). Owned by `src/domain/customer.js` + portal-invite functions. → `customers` via `customer_id`.
- `products/{id}` — Corporate Gifts product. Raw buyer reads denied. Staff with products can edit, with pricing also required for protected publications and `corporate_options` (up to 30 pattern rows with private HKD adjustments for each packaging choice). Owned by `src/domain/customer.js` + `Products.jsx`/`ProductForm.jsx`. → `range_products`, `orders`. Optional `product_code` (2026-09-02) — the corp-gift item code, used to match to the WooCommerce listing (Woo Catalogue "In catalogue" tab) and the ERP; historically absent, added to `ProductForm.jsx`. The local corporate-gift MCP writer creates `mcp_*` IDs with `active:false`, `status:concept`, and internal `mcp_creator_uid` / `mcp_request_hash` retry-verification fields. The customer catalogue endpoint excludes inactive drafts.
- `sourcing_captures/{captureId}` — staff-only, user-triggered 1688 source captures. Stores bounded rendered listing text, selected-option evidence, source image URLs and optional screenshot metadata; `captured_by_uid` is immutable. Owned by `SourcingCaptureImport.jsx` / `SourcingCaptures.jsx`. This is an internal review inbox, not a supplier, quote or product record; Storage screenshots live at `sourcing-captures/{uid}/{captureId}/`. Auth: `supply` read/create/update; delete denied.
- `product_marketing_history/{runId}_{productId}` — immutable backup of the previous `marketing_description` and approved replacement, created in the same transaction as the product update by the bulk marketing-copy review screen. Auth: admin-only read/create; no update/delete. Owned by `src/marketingRegeneration.js`.
  - `products/{id}/images/{imageId}` — photos, screened per-customer via `branded_for_customer_id` vs the viewer's `sensitive` flag; staff (admin + production) see all unscreened. → `customers`.
  - `products/{id}/pricing_tiers/{tierId}` — tier pricing. Staff with products, pricing or quotes may read. Pricing permission is required to write.
  - `products/{id}/customer_prices/{priceUid}` — buyer prices keyed by UID. Staff with pricing, quotes or customers may read. Pricing permission is required to write. Buyers receive only their own projected selling tiers through the catalogue API.
  - `products/{id}/components/{componentId}` — BOM components. Auth: **staff** (V8.12). The restricted `mcp-product-supply` writer only creates an `mcp_*` component on an existing inactive MCP Concept product, with its quote and audit in one commit; it never updates the product or an existing component.
    - `.../images/{imageId}` — component photos. Auth: staff.
    - `.../supplier_quotes/{quoteId}` — quotes for that component (see collection-group rule below). Auth: staff.
      - `.../attachments/{attachmentId}`. Auth: staff.
- `range_products/{id}` (+ all subpaths above, mirrored) — catalogue ranges/families. Auth: portal read, **staff** write (V8.12 — production has full figurine access incl. costing, which writes here). Owned by `Range.jsx`, `RangeForm.jsx`.
  - Proposed B0016 MCP exception (**not deployed**): the dedicated modules-empty Figurine service may create only an inactive Concept `mcp_range_*` design with six exact item codes, then update only its `critical_components` once. No supplier cost, note, or price belongs in this customer-readable document; `active:false` does not block a direct-ID customer read.
- `range_sku_claims/{itemCode}` — proposed B0016-only atomic uniqueness claims, one for each of the six exact item codes. MCP create-only; no customer read, update or delete. Existing `range_products` are scanned before claiming because older designs have no claim documents.
- `range_mcp_audit/{id}` — proposed append-only Figurine MCP audit. Records service principal, action, source/target IDs, request UUID/hash and server timestamp; `requested_by` is `unknown` when no reliable human session metadata exists. Admin and dedicated service read; no update/delete.
- `range_colour_previews/{id}` — V8.8 unreviewed colour-preview drafts, deliberately a separate top-level collection so `range_products`' portal-read wildcard can't leak drafts. Auth: admin only.
- `settings/{docId}` — mixed config. *portal-readable* allowlist: `catalogue_band`, `exchange_rates`, `format_moq`, `front_page`, `productDefaults`, `quote_branding`, `crystal_colors`. *staff* (production, V8.12) read+write: `format_moq`, `crystal_unit_costs`, `component_categories`, `crystal_colors`; production also reads `exchange_rates`. **admin-only:** `pricing_groups` (customer markup table — hard wall), plus anything not listed. Owned by `Settings.jsx`, `FrontPageConfig.jsx`, `PricingTiers.jsx`, the Components hub.
- `favourites/{uid}` — a customer's saved-product list. Auth: self or admin.
- `enquiries/{eid}` — top-level general enquiry-form submissions (**distinct** from `customers/{id}/enquiries` below, which is the CRM Interaction Log — same word, different thing). Auth: self-create, self/admin read. Owned by `Enquiries.jsx`, `EnquiryForm.jsx`.
- `product_templates/{id}` — Customizer product templates. Auth: portal read, admin write.
- `customer_designs/{id}` — Customizer saved designs. Auth: owner (uid) or admin.

## Suppliers & procurement

Mixed since V8.12 — supply-side is *staff*, the sales/finance docs stay *admin*.

- `suppliers/{id}` (+ `catalogs/{catalogId}`; `images/{imageId}` + `videos/{videoId}` — exhibition/booth photo+clip gallery, `images` same shape as `products/{id}/images` minus visibility screening, `videos` a caption+order doc for a raw clip in Storage). Auth: **staff** (V8.12). Owned by `Suppliers.jsx`, `SupplierDetail.jsx`, `SupplierVideos.jsx`.
- `purchase_orders/{id}` — supplier POs. Auth: **staff** (V8.12 — procurement cost data, not sales). Owned by `PurchaseOrderForm.jsx`, `PurchaseOrders.jsx`. Each `lines[]` entry's `description` may contain newlines (V8.15 — the form field is a `<textarea>`); `cleanLines` in `src/purchaseOrders.js` trims only the ends, and detail/print render it `white-space: pre-line`.
- `orders/{id}` reserve fields — `component_lines` / `crystal_lines` / `packaging_lines` entries are `{ <idField>, code, qty }`; V8.15 adds an optional `adj_seq` (int) when a reserved line's qty is hand-edited before production-in (`adjustReservedLine` in `src/orderStock.js`, bumped every edit, part of the movement idempotency key).
- V8.20 reservation-add fix (released 29 Oct 2026): optional per-class order
  counters `component_lines_add_sequence`, `crystal_lines_add_sequence`,
  `packaging_lines_add_sequence`. `addReservedLine` increments its class counter
  atomically with the appended line and `add_v2_*` reserve movement/balance.
  Existing row shape, generation, gaps and other order fields are preserved.
- `client_quotes/{id}` (+ `items/{itemId}`) — Auth: module **quotes**, customer denied. Owned by `src/domain/customer.js` + `QuoteDetail.jsx`, `RangeQuoteForm.jsx`. SH-08 conversion pointer/version fields (`converted_order_id`, `order_conversion_version`, `active_order_conversion_id`, `latest_order_conversion_id`, `legacy_converted_order_id`) are server-owned; ordinary quote/items edits retain their prior path. Quotes with saved recovery history cannot be deleted.
- `client_quotes/{id}/copy_requests/{uuid}` — server-only receipt for Duplicate. Holds UID, source and destination fingerprints, destination ID, count and timestamp. Created atomically with the draft and its lines. Retain across destination deletion. No client read or write. See [recovery workflow](../plans/V8.20-DUPLICATE-QUOTATION-FIX.md).
- `client_quotes/{id}/order_conversions/{operationId}` — private SH-08 frozen order/line payload, canonical source/payload fingerprints, prepared/committed/cancelled state, stable IDs, receipt, additional-order reason and legacy/cancellation audit. Reads require both Shipping and Quotes plus parent existence; client writes denied, Node Admin-only mutations. Never customer-readable order children/API/export data. No unique quote ID or automatic historical migration. [Contract and release state](../plans/V8.20-QUOTE-ORDER-CONVERSION-RECOVERY.md).
- `credit_notes/{id}` — combined sales-return + credit-note working doc — the *posted* financial fact lives in Supabase (`credit-note.js`/`app_credit_note`, see API-REFERENCE.md), not here. Auth: **admin** (hard wall). Owned by `CreditNoteForm.jsx`, `CreditNotes.jsx`.
- `portal_signup_retries/{emailHash}` — server-private, temporary checkpoint for email registration. Records the original submitted details, reserved Firebase UID, invitation and retry-key hash before creating a sign-in. The application transaction removes it when it saves the profile, invitation and alert.
- `portal_access_alerts/{invitationId}` — server-private email job, immutable in-flight payload, retry state and provider acceptance for a new application. The invitation carries the admin-visible `access_alert_status`. [Local implementation](../plans/V8.20-PORTAL-ACCESS-ALERTS.md).
- `portal_invitations/{id}` — SU-07A invite records, admin-**read-only** from the browser — the actual claim/approve write path bypasses rules entirely via the Admin SDK in `netlify/functions/portal-invite.js`. Owned by `PortalInvitations.jsx`.
- `portal_account_followups/{uid}` (+ `messages/{uuid}`) — private application email draft/review state and frozen send attempts, independent of a CRM customer link. Server-only under current default-deny rules; no direct browser read/write for applicants or administrators using the browser SDK. Admin-authenticated `/api/portal-invite` actions own all access through `netlify/functions/lib/portalAccountFollowup.js`. Revision-checked drafts, immutable provider payload/key, active send lease and manual resolution audit. This never changes account approval or pricing. See `docs/plans/V8.20-PORTAL-APPLICATION-FOLLOWUP.md` for implementation/release state.
- `audit_logs/{id}` — **append-only** change trail. Auth: create = any internal login (`isStaff() || isFrontOffice()`), read = admin only, update/delete = never. Writers: `AccountEdit.jsx` logs account-role changes; `applyReviewedMarketingTagChange()` writes `kind:'marketing_tag_cleanup'` snapshots; `mcp-product-supply` atomically creates `kind:'mcp_supplier_quote'` with service principal, target IDs, request hash and server timestamp when adding a component/quote. The MCP audit records `requested_by:'unknown'` rather than impersonating a human. None of these writers updates or deletes audit rows.

## Customers & CRM

- `whatsapp_archive_inbox/{archiveId}` — pending, local-folder WhatsApp exports that have no owner-approved routing decision. Each record identifies the archive by `account:filename`, preserving Business and Personal separation. Auth: module `customers`. Owned by `WhatsAppArchiveInbox.jsx` and written by `scripts/import-whatsapp-archives.mjs`.
- `whatsapp_archive_mappings/{archiveId}` — an owner-approved, account-scoped archive routing decision (`customer`, `lead`, or `group`) that the local text and media importers reuse. Auth: module `customers`. This is explicitly not an automatic match table.

- `customers/{id}` — the master customer record: `erp_code`, `erp_code_shared`, `sensitive`, `woo_customer_id`, `linked_marketing_contact_ids`. Auth: admin only. Owned by `src/domain/customer.js` (`normalizeCustomer`). → `users` (back-reference via `customer_id`), `marketing_contacts` (`linked_marketing_contact_ids[]`), `orders`/`client_quotes` (`customer_id`).
  - `customers/{id}/enquiries/{eid}` — CRM **Interaction Log** entries (not the top-level `enquiries` form collection above). Auth: admin only. Owned by `src/domain/interactionLog.js`, shared with `marketing_contacts`' own copy. Also reachable via the `{path=**}/enquiries` collection-group rule for Daily Drafts' topic-dedup query.
  - `customers/{id}/email_threads/{threadId}` — IMAP-ingested correspondence (V8.1).
  - `customers/{id}/whatsapp_threads/{threadId}` — manually-exported WhatsApp chat imports (V8.2), written by `WhatsAppImport.jsx` and, for the bulk `~/Whatsapp Archives/` folders, `scripts/import-whatsapp-archives.mjs`; owned by `src/domain/whatsappImport.js`. `thread_type` is `'direct' | 'group'` — a **direct** chat's doc id is `{account}__{contact_id}` (`conversationThreadId`), while a **group**'s is `{account}__group__{slug}` (`conversationGroupId`) with `contact_id: null` + `group_name`, keyed `account × group-name` instead of `account × contact_id` so a group can never collide with a person's thread (added 2026-10-03 for the "Prestige x UA" / "Intertek Sweden Event Gift" group exports). `migrated_to` marks a re-keyed legacy tombstone (`migrateLegacyThread`) — `loadLegacyWhatsappThreads`/`isLegacyThread` skip those, and `isLegacyThread` is now keyed on `account` **alone** since a group legitimately has no `contact_id`.
    - `.../media/urls` (fixed doc id) — a single map doc `{ [attachment_filename]: downloadUrl }`, written only when a thread's `messages[]` is too large to hold `attachment_url` inline (Firestore's 1 MiB/doc cap — the 5,257-message Prestige x UA group with 2,091 attachments hit 1.4 MB with URLs inline). `CustomerDetail.jsx` merges them back at render time; written by `scripts/upload-whatsapp-media.mjs`.
  - `customers/{id}/alibaba_threads/{threadId}` — manually pasted Alibaba buyer-seller chat (V8.10, no export exists — see `alibabaSummaryApi.js`).
  - `customers/{id}/assets/{assetId}` — Brand Gallery logos/images. Auth: admin full; the linked customer can read only non-`internal_only` items.
  - `customers/{id}/files/{fileId}` — internal Business Cards & Customer Files, separate from assets. Admin / staff with `customers` read metadata; all client writes denied. The authenticated Node backend owns validated file metadata, saved contact-ID links, front/back/set, source/referrer, original name/type/size/SHA256, server times and revisions. Storage `customer-files/{originalCustomerId}/{sha256}/…` denies every direct client operation; no token/public links are stored. Customer merge carries file metadata/contact links while preserving storage provenance and collisions. No OCR, parent/contact write or marketing enrollment. [Local implementation/rules and verification; not published](../plans/V8.20-CUSTOMER-FILES.md).
  - `customers/{id}/proposal/current` (fixed doc id) — customer-specific presentation built from assets. Auth: the linked, approved customer can read only when `status == 'published'`.

  **Pattern to know**: `email_threads`/`whatsapp_threads`/`alibaba_threads` all exist under **both** `customers/{id}` and `marketing_contacts/{id}` with the identical doc shape. When a lead is promoted to a customer, these are deliberately **left in place** on the old `marketing_contacts` doc, not copied — `CustomerDetail.jsx` live-merges them in via `linked_marketing_contact_ids` instead (see this session's Alibaba-carry-forward fix). Don't "fix" a promoted customer's missing history by copying docs; the merge is the fix.

- `marketing_contacts/{id}` — the cleaned Mailchimp list, CRM leads and historical WordPress signups. App access uses the customers module. Owned by `src/domain/marketingContact.js` (`normalizeContact`). Its Manage Tags panel has a JEV → DeepSeek → JEV analysis cascade; AI output is advisory, every human-review action defaults to skip, and only explicitly approved rename/removal choices call the audited write path. → `customers` via `possible_customer_match` (set at import/link time) and the reverse `linked_marketing_contact_ids` pointer on the customer.
  - `.../whatsapp_threads/{threadId}` — "weak lead" chats saved via "Save as Lead", same shape as the customer subcollection above.
  - `.../alibaba_threads/{threadId}` — same shape, extended to leads.
  - `.../email_threads/{threadId}` — email ingestion extended to leads (V8.9), matched via `email-sync/common.py`.
  - `.../enquiries/{enquiryId}` — same Interaction Log module/shape as customers.
- `website_newsletter/{normalized-email}` — server-owned signup evidence, mailbox confirmation, suppression and idempotent delivery claims. OC Marketing reads a projection through the authenticated newsletter review endpoint. No direct client access.
- `newsletter_manual_dispatches/{draftId}` — Server-only mock dispatches and the authorized first-ten website introduction. The live dispatch is bound to one saved draft, one expiring grant and one durable provider attempt.
- `newsletter_batches/{batchId}` — Admin API only. Saves an unsent content snapshot, source draft, revision, and exact recipient IDs, sources and addresses. Archiving adds archive and restore metadata while retaining the original batch and any linked delivery history. Launch creates the linked campaign and schedule atomically. No direct client access.
- `newsletter_schedules/{draftId}` — Server-owned schedule created when an admin sends a newsletter draft. Stores the approved audience, pending addresses, provider receipts and status. It shares the OC email allowance and stops when the issue completes.
- `oc_mail_queue/{jobId}` — Server-owned proof and fixed content for a Daily Draft or campaign recipient explicitly approved with Send when the allowance was full. The queue checks suppression and the saved item again before dispatch.
- `newsletter_send_quota/{YYYY-MM-DD}` — Server-only reservations per UTC day shared by newsletter welcomes, scheduled newsletters, Daily Drafts and marketing campaigns. The first reservation counts tracked personal and campaign sends earlier that day.
- `marketing_campaigns/{id}` — batched Resend sends to a contact segment. Auth: admin only; unsubscribes write directly onto `marketing_contacts` server-side. Owned by `src/domain/campaigns.js`.
- `campaign_templates/{id}` — reusable Unlayer editor templates. Auth: admin only. Owned by `src/domain/campaigns.js`.
- `outreach_drafts/{id}` — Daily Drafts' AI-generated outreach pending review. Auth: admin only. Owned by `src/domain/outreachDrafts.js`.
- `draft_memory_rules/{id}` — admin-confirmed writing rules fed into Daily Drafts prompts; `status`: pending/active/disabled. Auth: admin only. Owned by `src/domain/draftMemoryRules.js`.
- `outreach_topic_templates/{id}` — saved reusable "what do you want to say?" topics for Daily Drafts (V8.11). Auth: admin only. Owned by `src/domain/outreachTopicTemplates.js`.
- `{path=**}/enquiries` — **not its own collection** — a collection-group rule authorizing a cross-collection query over every `enquiries` subcollection (customers + marketing_contacts) at once, for Daily Drafts' topic-dedup check.
- `{path=**}/email_threads` — same pattern (V8.15): a collection-group query over every customer's/lead's `email_threads` at once, for the Dashboard "This Month" digest to find who had new email in the last 30 days without reading one customer at a time. Auth: module `customers`.
- `{path=**}/supplier_quotes` — same pattern, for querying every `supplier_quotes` subcollection across products/components and range_components at once. Auth: **staff** (V8.12).
- `dashboard_cache/weekly_summary` (fixed doc id, V8.15) — cached output of the Dashboard's "This Month" AI digest: `{ generatedAt, weekStart, items: [{customerId, customerName, channels, lastActivity, digest}] }`. Regenerated only when the Dashboard's "Refresh" button is clicked (no scheduled job). Auth: module `customers`. Owned by `src/domain/weeklySummary.js`.

## Costing & catalogue documents

- `catalogues/{id}` (+ `items/{itemId}`) — Auth: **admin** only. Owned by `Catalogues.jsx`, `CatalogueForm.jsx`, `CataloguePreview.jsx`.
- `range_components/{id}` — component costing for ranges. Auth: **staff** (V8.12).
  - V8.20 Crystal supplier costing optionally adds supply-only `crystal_product_id`,
    `crystal_variant_id`, `crystal_catalogue_unit`, code snapshots and
    `crystal_linked_at`. One exact catalogue variant reuses this existing component
    and its original nested quotes; these fields never belong on public Crystal
    documents. A reviewed transaction writes only the six link fields, preserving
    costing/stock. Existing descriptor merge saves retain them. See
    [implementation and exact migration](../plans/V8.20-CRYSTAL-SUPPLIER-COSTING.md).
  - Proposed B0016 MCP exception (**not deployed**): only two narrowly shaped component creates with matching nested preferred `supplier_quotes`; Feihong RMB 11.30/MOQ 500 and RMB 2,912 one-time metal fee, Ryan RMB 8.10 source versus RMB 9.00 working/MOQ 100 per colour. No MCP update/delete or customer read. The preferred quote amounts are denormalized onto the component for `rangeCosting.js` and not counted twice.
  - `.../supplier_quotes/{quoteId}` — covered by the collection-group rule above. Auth: staff.
  - `.../movements/{movementId}` — append-only stock ledger (V7.13a) — see the inventory pattern below. Auth: staff.

## Inventory (staff since V8.12, same doc + append-only `movements/{movementId}` ledger shape throughout)

- `crystals/{id}` — per-colour crystal SKUs. Auth: staff (+ `movements`).
- `crystal_swatches/{sampleId}` (V8.19) — customer-safe photographed sample, separate from sellable inventory. Stable ID, colour/material/backing, description, notes key, order, publication, revision and immutable original/display/thumbnail media paths/hashes. `swatch` staff/admin read and create/update; approved customers query/read published records only; no deletes. New uploads start as drafts. `src/crystalSwatches.js` owns transactions and verified upload; `src/domain/crystalSwatches.js` owns normalization/legacy mapping. Storage `crystal-swatches/{sampleId}/{revisionHash}/` is create-only; customers read only currently referenced published images.
- `crystal_migration_runs/{manifestHash}` (V8.19) — admin-only manifest, source checksums, exact legacy mappings/calibration, progress and verification/conflict state. No customer/staff access or delete. In-app reviewed import, no service-account migration writer.
- `crystal_swatch_notes/{colorId}` — existing curated legacy-Swarovski references. Admin/staff with `swatch` read/write; approved customers read. Samples retain `notes_key` so changing a display name does not orphan existing notes. No collection migration/rewrite. Release state: `../plans/V8.19-SWATCH-MIGRATION-RELEASE.md`.
- `packaging/{id}` — gift boxes/cartons/inserts. Auth: staff (+ `movements`).
- `b2c_stock/{id}` — retail finished-goods stock; per project memory, ChunCi's 卡斯库存 XLS is the real source, this collection doesn't connect to the production process. Auth: staff (+ `movements`). Optional `woo_sku` / `woo_product_id` / `woo_variation_id` / `woo_linked_at` — a one-time manual mapping to the WooCommerce catalogue, set from `WooStockReconcile.jsx` (`setWooLink` in `b2cStock.js`); `save()`/`importStock()` write from their own field whitelists so neither clobbers these.

## Shipping & logistics

- `shipping_create_operators/{uid}/requests/{UUID}` and its `lines` subcollection store prepared manual and PI order snapshots and committed receipts. A Direct Invoice receipt stores its first-issue instruction and the claimed invoice operation ID. [Direct Invoice contract](../plans/V8.20-INITIAL-DIRECT-INVOICE-RECOVERY.md). Duplicate requests also freeze source details and the UC request. The operator’s private sibling `copies/{sourceId}` points to that source’s latest request. [Duplicate Order contract](../plans/V8.20-DUPLICATE-ORDER-RECOVERY.md). The Admin service owns the records. The endpoint limits access to the owning Shipping operator. [Contract and release status](../plans/V8.20-MANUAL-ORDER-PI-RECOVERY.md).

- `orders/{orderId}` — owned by `src/shipping.js` / ShipmentForm. Internal Shipping reads/commercial writes; approved customers may read only their own order/ordinary children. Server-owned `invoice_allocation_id` and `invoice_reference_revision` protect durable allocation and stale reference saves. Pending allocation deletion is denied; tracked reference changes require a linked operation and next loaded revision.
- SH-08 new converted orders also carry `source: in_app_quote`, immutable `client_quote_id` and opaque `quote_conversion_id`. Creation/provenance/deletion are server-controlled; commercial edits and own-customer order reads remain. Private conversion details stay under the customer-denied source quote, not this root or ordinary children. Existing legacy/manual/Woo/Direct Invoice records are not backfilled.
- `orders/{orderId}/invoice_allocations/{UUID}` — private SH-05B operation snapshot, result, linking/review audit and independent follow-up outcomes/plans. Internal Shipping reads, Node Admin-only writes; excluded from own-customer recursive access, portal APIs and exports. Durable UUID joins private SQL receipts, never one-per-order uniqueness. [Lifecycle and migration](../plans/V8.20-INVOICE-RETRY-RECOVERY.md).
- `invoice_followup_jobs/{UUID}_{stage}` — server-only due time, claim, retry count and source revision for a linked invoice stage. Created with the link transaction, removed after completion or review, and paused on conflicts or exhausted retries. [Review guard and retry policy](../plans/V8.20-INVOICE-FOLLOWUP-RELEASE.md).
- `oc_invoice_originals/{SI}` — local private PDF pilot approval metadata. Binds an exact OC invoice source identity to an approved Storage generation, digest and provenance. Client reads and writes are denied. `/api/oc-invoice-summaries` limits PDF reads to admin or Invoices staff. [Pilot scope and evidence](../plans/V8.20-FINANCE-ISSUED-INVOICE-ORIGINALS-REVIEW.md#local-fictional-pdf-pilot).
- `packing_lists/{plId}` (+ subpaths) — Shipping staff and admins. The editor and print route use these saved scenarios and their carton contents. Older `selected` flags supply a read-only fallback.
- `packing_selections/{orderId}` — Shipping-only working plan. `scenario_id` points to one saved scenario on the order, or is null after the final scenario is deleted. First save and explicit selection use transactions; guarded deletion updates the same record. Freight keeps its own decision.
- `logistics_vendors/{id}` — admin only.
- `freight_quotes/{id}`, `freight_rfqs/{id}` — Shipping access. Freight quotes retain their saved currency, comparison amount, and cargo snapshot.
- `freight_decisions/{orderId}` — Shipping-only choice for one order. `quote_id` points to that order's saved freight quote or is null for an explicit unmark. Until a decision exists, Freight Comparison reads the legacy quote flags.

## ERP / financial registry (admin only)

- `uc_invoices/{id}` — UC# invoice registry mirroring app-generated invoices — the team's "PI"/"invoice"/JES-SO/SI distinctions from CLAUDE.md apply here. Auth: admin only.
- `counters/{name}` — atomic per-year allocation counters: `uc_<yy>` (UC#, `uc.js`), `so_<yy>` (sales order, `soNumber.js`), `pu_<yy>` (purchase order, `puNumber.js`). Auth: admin, **except `pu_<yy>` which is also production-writable** (V8.12 — needed to number a new PO); the rule matches `name.matches('pu_[0-9]+')`.
- `seo_state/{doc}` — SEO control plane Step 1 (`docs/skills/SEO-CONTROL-PLANE.md`). Chunked (`head` + `c0..cN`) cache of the live WordPress state for blog posts + pages (slug/status/Yoast meta/`_elementor_data` hash, per language). Mutable, admin r/w, written by `src/seoCache.js`. Products are the separate `woo_cache/catalogue_overview`.
- `seo_state_history/{autoId}` — **append-only** timestamped snapshots of `seo_state` (`{rows, row_count, note, taken_at}`) — the rollback reference before a bulk WordPress change. Admin read + create; update/delete denied.
- `seo_batches/{autoId}` — SEO control plane Step 2. DSH-prepared batches of intended WordPress writes (`{status, note, items:[{payload, before, validation, decision, result}]}`). Created by the `seo-batch` Node function (Admin SDK, Bearer-secret auth); the human sets per-item `decision` + `status` from `/seo-review`. Rules: admin read+update, create/delete denied (client can't create). Each item's `validation` is `{passed, checks, ran, skipped, by, at}` — a check that could not run is `{ok:null, detail}` rather than absent, so `passed:true` with `skipped>0` is a PARTIAL pass (L-48). Each `result` is `{ok, after, verified, noop, unlanded, error, at}` — `ok` = no *unintended* drift, `verified` = the *intended* change actually happened (**gate on `verified`**, L-44); `noop:true` means nothing in `expectedFields` moved at all, and `unlanded` lists the expected fields the payload *asked* to change that did not move — verification is per **field**, not per item, so a payload where `description` lands and `meta._elementor_data` silently does not is **not** verified (L-51) — and the batch is `executed` only when every approved item is `ok` and not `verified:false`, else `partial`. See `docs/skills/SEO-CONTROL-PLANE.md`.
- `woo_cache/{doc}` — **pure cache**, admin only. Docs: `orders`, `product_catalogue`, `customer_scan`, and `catalogue_overview` (+ `catalogue_overview_0`, `_1`, … chunk docs, since ~1k products exceed one Firestore doc; the head doc holds `chunks`). Each holds the last WooCommerce pull so `WooCommerceSync.jsx` / `WooStockReconcile.jsx` / `WooCatalogue.jsx` restore on open instead of re-hitting WooCommerce (the fetch/scan button refreshes). Written by `src/wooCache.js`, size-guarded at ~900 KB per doc. Nothing downstream reads it — safe to wipe.

---

## The pointer fields that actually connect these collections

The single most useful thing in this doc if you're tracing data across
collections:

| Field | On | Points to | Meaning |
|---|---|---|---|
| `customer_id` | `users/{uid}`, `orders/{id}` | `customers/{id}` | which customer this login/order belongs to |
| `linked_marketing_contact_ids[]` | `customers/{id}` | `marketing_contacts/{id}` | leads folded into this customer on promotion — drives the thread-merge pattern above |
| `possible_customer_match` | `marketing_contacts/{id}` | `customers/{id}` | reverse of the above, set when a contact is linked/promoted |
| `branded_for_customer_id` | `products/{id}/images/{id}` | `customers/{id}` | which customer a "sensitive" product image is restricted to |
| `woo_customer_id` | `customers/{id}` | (external WooCommerce, not Firestore) | drives `/api/woo-sync`'s order lookups — see API-REFERENCE.md |

## Product Design (`pd_*`, V8.16)

The `/design/*` pages' own collections — folded in from a standalone app,
`pd_`-prefixed so `pd_products` doesn't collide with this repo's own
`products` catalogue. All gated on the `product_design` module; owning data
layer is `src/lib/firestore/*.ts` (not `src/domain/`). Storage blobs live
under matching `pd_*` paths (see `storage.rules`).

| Collection | Purpose | Owning file | Pointer fields |
|---|---|---|---|
| `pd_products/{id}` | Product Design's own product catalogue (photos + analysis), separate from `products` | `src/lib/firestore/products.ts` | `supplierId` → real `suppliers/{id}` |
| `pd_customer_brands/{customerId}` | a customer's Visual Tokens (palette/motifs/tone) for brand-applying; **keyed by the real `customers/{id}`** | `src/lib/firestore/customerBrands.ts` | doc id **is** `customers/{id}` |
| `pd_prompt_templates/{id}` | per-customer image-prompt template (the JSON) for a product | `src/lib/firestore/promptTemplates.ts` | `productId` → `pd_products/{id}`; `customerId` → real `customers/{id}` |
| `pd_generations/{id}` | uploaded render results per template | `src/lib/firestore/generations.ts` | `templateId` → `pd_prompt_templates/{id}`; `productId`, `customerId` |
| `pd_spec_sheet_templates/{id}` | printable product spec-sheet layouts | `src/lib/firestore/specSheetTemplates.ts` | `productId` → `pd_products/{id}` |

Product Design reads the live `customers`/`suppliers` collections read-only
(`realCustomers.ts`/`realSuppliers.ts`) — there is deliberately no
`pd_customers`/`pd_suppliers`.

The reverse pointer also exists now (V8.16): `CustomerDetail.jsx`'s
"Product Design Concepts" card reads `pd_prompt_templates` filtered to
`customerId == this customer` and `status == 'approved'`, cross-repo from
`src/pages/CustomerDetail.jsx` into `src/lib/firestore/promptTemplates.ts` —
the one place a `.jsx` page reads a Product Design `.ts` collection directly
rather than through the `/design/*` pages.

## Keeping this current

When adding a new collection: add its `match` block to `firestore.rules`,
deploy it (`LOCAL-TOOLS.md`), and add one line here in the right section —
name/path, purpose, auth, owning domain file, and any pointer field to
another collection. That last part is the part worth not skipping — an
undocumented pointer field is exactly how the Alibaba-carry-forward bug
happened (a merge pattern existed for two collections but a third was never
told about it).

**16 October local candidate — seo_batches execution lifecycle:** adds executing/execution_started_at and withdrawn/withdrawn_at/withdrawn_by/withdrawal_reason. Claim, machine withdrawal, supersession and receipts use transactions; UI withdrawal also re-reads transactionally. Any claim or receipt prevents withdrawal. No rules changes or production migration performed.

**Release closure (16 Oct, 12:58 AEDT):** e516a1c9 deployed as 6ad183af9c09894303c35bbc; 375 CI checks passed, fresh admin/customer sign-ins passed on candidate and production. DSH producer protocol-2 integration remains required; no WP/cache/Workbench changes were made. Evidence: docs/plans/DSH-INTEGRATION-FIXES-2026-10-16.md.

## Reusable Range MCP candidate collections (not deployed)

`range_family_claims/{design-format}`: immutable shared family reservation; normal figurine writers can atomically create only with matching product. `range_component_claims/{alphanumeric-code}`: immutable punctuation-aware component reservation; supply writers create with matching component. Normal UI/import persistence is `src/rangePersistence.js`. Legacy collision scans remain necessary until all records have claims.

Backend-only writes: `range_upload_controls/service` (separate capability/window), `range_upload_approvals/{preview-hash}` (single-use exact owner review), `range_upload_receipts/{actor-uuid-hash}` (durable retry result), `range_upload_audit/{same-hash}` (actor/operator, field diffs, versions/outcome), `range_upload_code_claims/{code-hash}` (full-code reservation). Controls/approvals/receipts/audit are admin-readable only; code claims are figurine-readable. New `mcp-range-upload-service` has no direct collection/storage mutation permission. No rules deployed. See [operator guide](../../mcp/range/README.md).

## Customer workspace (17 October 2026)

`customers/{customerId}/work_items/{uuid}` — internal task/reference note, state, optional due_on, revision and creator/updater server audit fields. Read/write uses customers capability; customer portal never reads it. Archive/reopen, no hard delete. Legacy enquiry follow-ups remain in enquiries with additive todo_* fields. Details: `docs/plans/CUSTOMER-SUMMARY-TODO-2026-10-17.md`.

## Customer merge audit and locks

`customer_merges/{sourceId}` + `snapshots`, `history`, `entries`: server-only lease, pre-merge customer snapshots, unmodified original history and fingerprint/destination receipts. No client grant. `customers/{id}.customer_merge_lock` is server-owned; clients may read but not forge/clear it or mutate locked workspaces. Either customer may survive a merge.


## pd_projects — local candidate, not deployed

Private Product Design project register and `/updates/{eventId}` immutable revision history. Existing `product_design` capability only; no customer/anonymous/unrelated-staff/MCP grant. Root create/update must atomically append actor-stamped snapshots; bounded optional fields and four typed references; creator immutable, revision checked. Queries list roots and page history ordered by revision descending (50 per page). No delete, importer, product/customer/price/gallery side effect. Owner: `src/domain/pdProjects.js`. See `../plans/PRODUCT-DESIGN-PROJECTS-2026-10-17.md`.


## V8.19 Crystal Components catalogue

- crystal_products/{id}: strict customer-safe product fields, immutable origin, publication
  and revision; swatch manages, approved customers read published only. Child variants
  hold only explicit combinations; child images hold immutable verified Firebase media.
  Publishing requires a real cover and confirmed primary variant. Product/variant deletion
  remains denied. The released Delete-image follow-up allows swatch staff/admin to remove
  a non-cover image only; see ../plans/V8.20-CRYSTAL-IMAGE-DELETE.md for release state.
- crystal_product_private/{productId}/variants/{variantId}: Supply-only canonical crystals
  ID, explicit stock pieces per catalogue unit, review and private provenance notes.
  No editable balances. Original-stock publication requires this reviewed primary mapping.
  This is stock availability only; supplier costing uses the private range component
  link above and does not extend or replace this strict stock mapping.
- Storage crystal-products/{productId}/{imageId}/{hash}/: immutable original/display/thumb;
  customer bytes go through /api/crystal-product-media, which checks the live profile,
  published parent and current published image path. Direct customer Storage reads denied.
  Released Delete-image rules allow only swatch staff/admin cleanup of exact raster paths
  after that image document is removed; uploads remain immutable and listing denied.
- Storage enquiry-files/{uid}/{enquiryId}/{fileId}.{ext}: immutable private PDF/image drawing,
  approved submitting user or admin reads; approved submitting user creates. No token URLs.
- enquiries: component lines snapshot source_collection=crystal_products, variant and sample
  IDs/revisions, unit, description, application and image path. attachments stores private
  paths, original filenames and content hashes. All-unpriced estimated_total is null.

### Saved-order edit metadata

Existing `orders` adopt internal `edit_revision`, `last_edit_id`, and `edit_origin_ms` lazily. Full header/line edits must advance the root version atomically, enforced by rules. Invoice claim/link Admin transactions also advance the version, retaining the last commercial attempt ID. Printed revisions and stock reservation flags retain their existing meaning. No new collection or bulk record migration. See [concurrent-edit release](../plans/V8.20-SAVED-ORDER-CONCURRENT-EDIT-FIX.md).


### `account_pricing/{uid}` (review corrections, 12 November 2026)

Internal account markup/group settings moved out of self-readable users. Admin writes; admin/pricing/CRM reads; customer denied. `legacy_profile_pricing` preserves migrated values, `migratedAt` records the atomic move. No sale-price recalculation. Customer catalogue projection reads selling tiers from protected `products/{id}/customer_prices/{authenticatedUid}` and omits markup. See `docs/plans/V8.20-REVIEW-FIVE-FIXES.md` before applying the migration.
