# API Reference — Netlify Edge Functions

Pipeline addition (2026-10-17): `POST /api/pipeline-suggestions` → `pipeline-suggestions.js` / `lib/pipelineSuggestions.js`. Admin or customers module; bounded saved summaries → evidence-backed AI proposals. No database writes or approvals in this endpoint; client stages proposals and human decisions through a revision-checked transaction.

39 edge functions under `netlify/edge-functions/*.js`, each proxied through
`/api/<name>` (declared in `netlify.toml`, occasionally also via the
function's own `export const config`). The browser never talks to Supabase,
Gemini, DeepSeek, Resend, or WooCommerce directly — every external call and
every secret lives behind one of these.

Grouped by feature area. Short reference only — for the exact request/response
shape or a gotcha, read the function itself; the file names below are exact.

**Auth key:**
- *admin* = admin-gated (`isAdmin()` inline or `requireAdmin()` from
  `lib/auth.js` — same effect, two implementations in the codebase).
- *module `<key>`* = V8.14 RBAC gate: **admin OR a `staff` account whose
  `users/{uid}.modules[]` contains `<key>`** (`requireModule(req, key)` from
  `lib/auth.js`, or a still-inline `isFrontOffice(uid, token, pid, key)` copy —
  see `TECH-DEBT.md`). `<key>` may be a list (any-match) when the function is
  reachable from pages in more than one module. The key MUST match the route
  `<Gate module>` its callers sit behind — grep `/api/<name>`, don't guess from
  the old `production`/`sales` role.
- *portal* = customer-portal-authenticated (a signed-in, approved portal
  customer, narrower than admin).
- *public* = no session check.

Released 10 November (`e5d71ac`): Node `/api/customer-workbench` GET supplies
B2B recorded last-contact metadata for Dashboard and quiet90 Daily Drafts. Firebase
verifyIdToken(token,true) plus fresh users profile requires admin or staff with
customers. Customer/anonymous/service/non-CRM access is denied; private/no-store,
no raw messages, no writes or shared cache. Repository selects/paginates header
metadata only and fails closed on incomplete reads. Owners: customerActivityApi.js,
functions/customer-workbench.js and functions/lib/customerWorkbench.js. See
[implementation/migration review](../plans/V8.20-DASHBOARD-WORKBENCH-AUDIT.md).

## CRM & Outreach

- **Node `/api/customer-files`** (`netlify/functions/customer-files.js`): internal Business Cards & Customer Files, separate from Brand Assets. Fresh revoked-token and current `admin` / `staff+customers` checks on every operation, including original/thumbnail chunks. GET list/content, POST begin/chunk/complete/thumbnail, PATCH details. Server-derived immutable storage paths, 20 MiB originals / 3 MiB binary chunks, SHA256, exact original filename headers and revision-checked descriptors/actual saved contact IDs. No public/token read URLs, OCR/contact mutation, subscriptions or sends. Client: `src/customerFiles.js` / `components/crm/CustomerFiles.jsx`. [Implementation, additive rules and local verification; publication pending](../plans/V8.20-CUSTOMER-FILES.md).
- **Node `/api/portal-invite` applicant follow-up:** existing admin authentication guards `get_account_followup`, `save_account_followup_draft`, `send_account_followup`, `mark_account_information_received`, `resolve_account_followup`. Existing invitation/approval/public signup actions are unchanged. New actions take `uid`; mutations require revision and send/resolution uses UUID message IDs. Registered recipient is server-derived; private application history/draft is returned without provider credentials. Caller: `portalInviteApi.js` / `PortalAccountFollowup.jsx`. Implementation/release evidence: `../plans/V8.20-PORTAL-APPLICATION-FOLLOWUP.md`.
- `compose-message.js` (`/api/compose-message`) — AI composition of a quick outbound message from a customer's detail page. Auth: module `customers`. Called from `src/pages/CustomerDetail.jsx`.
- `draft-outreach-topic.js` (`/api/draft-outreach-topic`) — Turns a free-text topic into one starting Daily Drafts outreach draft. Auth: module `marketing` through shared requireModule; method/config checks precede auth, with existing responses unchanged. Called from `src/outreachApi.js`. Contract/release evidence: `../plans/V8.20-TOPIC-AUTH-CLEANUP.md`.
- `discuss-outreach-draft.js` (`/api/discuss-outreach-draft`) — Multi-turn AI chat to conversationally refine one master or individual Daily Drafts draft. Auth: module `marketing` through shared requireModule; method/config checks precede auth, with existing history/prompts/responses preserved. Called from `src/outreachApi.js`. Evidence: `../plans/V8.20-REFINEMENT-AUTH-CLEANUP.md`.
- `generate-outreach-drafts.js` (`/api/generate-outreach-drafts`) — Turns an approved master message + candidate list into 10–20 personalized draft emails for review. Auth: module `marketing`. Called from `src/outreachApi.js`.
- `daily-drafts-exact.js` (`/api/daily-drafts-exact`) — Admin-only draft creation for selected saved customer addresses. Rechecks the exact address, suppression, outreach cooldowns and duplicate/topic history. Returns a result for each selection. Creates pending drafts without invoking AI or the sender.
- `send-personal-email.js` (`/api/send-personal-email`) — Sends one reviewed Daily Drafts email via Resend. Auth: module `customers`. Called from `src/outreachApi.js`.
- `refresh-email-summary.js` (`/api/refresh-email-summary`) — On-demand DeepSeek summary of a customer's ingested email threads. Auth: module `customers`. Called from `src/emailSummaryApi.js`.
- `refresh-whatsapp-summary.js` (`/api/refresh-whatsapp-summary`) — Same, for imported WhatsApp chats. Auth: module `customers`. Called from `src/whatsappSummaryApi.js`.
- `refresh-alibaba-summary.js` (`/api/refresh-alibaba-summary`) — Same, for manually pasted Alibaba.com chat text. Auth: module `customers`. Called from `src/alibabaSummaryApi.js`.
- `weekly-digest.js` (`/api/weekly-digest`) — Dashboard "This Month" section (V8.15, 30-day window since 2026-09-17): one batched DeepSeek call turning several customers' already-gathered CRM Interaction Log + email text (last 30 days) into a short per-customer digest each. Auth: module `customers`. Called from `src/domain/weeklySummary.js`.
- `discuss-customer-email.js` (`/api/discuss-customer-email`) — "Discover more about this customer" multi-turn chat over ingested email history. Auth: module `customers`. Called from `src/emailSummaryApi.js`.
- `route-email-question.js` (`/api/route-email-question`) — Cheap classifier routing a Discover-More question to the right email facet/time-range before the full answer runs. Auth: module `customers`. Called from `src/emailSummaryApi.js`.
- `compose-email-answer.js` (`/api/compose-email-answer`) — Merges parallel per-facet partial answers into one Discover-More reply; never sees raw email content. Auth: module `customers`. Called from `src/emailSummaryApi.js`.
- `transcribe-whatsapp-audio.js` (`/api/transcribe-whatsapp-audio`) — Transcribes one WhatsApp voice note (.opus) via Deepgram. Auth: module `customers`. Called from `src/domain/whatsappImport.js`.
- `suggest-tag-merges.js` (`/api/suggest-tag-merges`) — Suggests groupings for drifted-spelling customer tags; proposes only, never writes. Auth: module `marketing`. Called from `src/tagApi.js`.
- `jev-marketing-tags.js` (`/api/jev-marketing-tags`) — Read-only tag-cleanup cascade: JEV classifies imported Mailchimp tags; ambiguous rows alone go to DeepSeek with bounded usage evidence (sample companies, countries, co-tags, audience/status and linked-customer count); JEV then verifies each DeepSeek proposal before it can be marked machine-resolved. Disagreements remain human-review items. The endpoint never reads or writes Firestore. Auth: module `marketing`. Called in sequential 30-tag batches from `src/marketingTagJevApi.js` / `MarketingContacts.jsx`; any later human-approved write is performed separately by `src/domain/marketingContact.js`.

## Marketing & Content

- `create-corp-gift-product.js` (`/api/create-corp-gift-product`) — narrow, user-scoped Firestore REST writer for the local corporate-gift MCP tool. Auth: module `products`. Strict text-field allowlist; atomically creates `products/{mcp_*}` with `status: concept`, `active: false`, server timestamps; deterministic request ID prevents retry duplicates. Called from `mcp/product-writer/server.mjs`; setup and customer-read caveat in its README.
- `create-corp-gift-product-with-quote.js` (`/api/create-corp-gift-product-with-quote`) — user-scoped writer requiring both `products` and `supply`. Verifies an existing supplier ID, then atomically creates an inactive concept product, one component, and one preferred supplier quote using create-only preconditions. A deterministic request ID and payload hash support verified retries. Called by the second tool in `mcp/product-writer/server.mjs`; no supplier creation, image upload, pricing, or activation.
- `mcp-product-supply.js` (`/api/mcp-product-supply`) — fixed `mcp-product-writer-service` principal only, with `products` + `supply` module checks. Read-only supplier search by name/Chinese name/contact, and dry-run-first add of one component plus quote to an existing inactive `mcp_*` Concept product. Live add commits component, quote and append-only audit together, with create-only IDs and retry verification; never updates the product, tiers or published price. No PDF upload in this phase.
- `mcp-catalogue.js` (`/api/mcp-catalogue`) — local-MCP backend for compact product search/detail/readiness and `prepare_catalogue_collection`. The first release is read/dry-run only: it validates planned metadata, supplier-cost readiness, MOQ and a shared-code price preview, but cannot write, activate or publish. Auth: `products` for search; `products` + `supply` + `pricing` for costing/pricing preparation. Called only by `mcp/product-writer/server.mjs` using short-lived least-privilege service tokens.
- `mcp-figurine-range.js` (`/api/mcp-figurine-range`) — **not deployed** B0016-only Crystocraft Range MCP path. Dedicated `mcp-figurine-range-service` identity, strict operation/field allowlists, read/search plus dry-run design/component previews; create operations require owner approval, UUID/hash idempotency and a separate server-side write enablement. It creates one inactive `range_products` design with six exact SKUs and later links two distinct `range_components`/supplier quotes; never writes the source Corporate Gift Concept or publishes a price. See `mcp/figurine-range/README.md`.

- `generate-blog.js` (`/api/generate-blog`) — AI generation of blog post copy. Auth: module `marketing`. Called from `src/pages/BlogGenerator.jsx`.
- `generate-marketing-copy.js` (`/api/generate-marketing-copy`) — AI generation of product/range marketing copy. Auth: module `products` / `figurine` / `marketing` (any-match — called from both the catalogue and marketing sides). Called from `src/pages/ProductForm.jsx`, `src/pages/RangeForm.jsx`.
- `rewrite-section.js` (`/api/rewrite-section`) — AI rewrite of one section of product/range/blog text on request. Auth: module `products` / `figurine` / `marketing` (any-match). Called from `src/pages/ProductForm.jsx`, `src/pages/BlogGenerator.jsx`, `src/pages/RangeForm.jsx`.
- `publish-to-wordpress.js` (`/api/publish-to-wordpress`) — Publishes a generated blog post to crystocraft.com's WordPress via its REST API. Auth: module `marketing`. Called from `src/pages/BlogGenerator.jsx`.
- `send-campaign.js` (`/api/send-campaign`) — Sends the next batch of a marketing campaign's emails via Resend; a user clicks "Send next batch", no cron. Auth: module `marketing`. Called from `src/campaignApi.js`.
- `netlify/functions/newsletter.js` handles WordPress `POST /api/subscribe`, signed `/api/newsletter-confirm` and `/api/newsletter-unsubscribe` (GET form, POST action), and paginated `GET /api/newsletter-review` for the marketing module. The administrator-only `GET /api/newsletter-review?check=delivery` reports effective delivery switches and the OC daily limit without reading contacts. See the [newsletter handoff](../../netlify/edge-functions/subscribe.README.md). The authenticated `view=automatic-welcomes` query paginates recorded welcome sends separately from manual campaigns.
- `/api/newsletter-introduction?id={draftId}` — Admin-only recipient preview for an unsent newsletter draft. GET previews the newest 10 or reopens the frozen test group. POST with `preview: true` checks up to 20 selected addresses against newsletter consent and suppression. A POST with the preview ticket can capture mock mail only in configured staging. A shared 50-email UTC-day allowance applies across drafts. Production serves the read-only preview.
- `/api/campaign-tracking` — Read-only list of manual send counts and timing for Marketing. Supply a campaign ID for recipient outcomes. Newsletter schedule and saved-audience detail requires an administrator.
- `/api/newsletter-batches` — Admin-only list and review of saved newsletter batches. Save or edit an unsent snapshot without queuing mail. Archive or restore with the current revision. Use `view=archived` to list archived batches. Send or schedule a reviewed revision explicitly. The server checks the saved contact IDs and addresses again before each dispatch and records skips.
- `/api/newsletter-schedule?id={draftId}` — Admin-only subscriber count and manual newsletter send, scoped to the chosen OC source and any selected addresses. Starting from the saved draft freezes the subscriber list and checks opt-outs again before sending. The scheduler shares the 50-email UTC-day allowance and records each send in Campaigns.
- `unsubscribe.js` (`/api/unsubscribe`) — One-click unsubscribe link, HMAC-token verified, shows a confirmation page. Auth: public (HMAC token, not session). Called from `src/domain/campaigns.js`, `src/domain/customer.js`.

## Quotes & Documents

- `process-quote.js` (`/api/process-quote`) — AI extraction of quote documents into structured data for range/supplier quote forms. Auth: module `supply` (both quote forms sit behind `<Gate module="supply">`). Called from `src/pages/RangeQuoteForm.jsx`, `src/pages/SupplierQuoteForm.jsx`.
- `extract-pi.js` (`/api/extract-pi`) — AI extraction of a proforma invoice into structured shipment data. Auth: module `shipping`. Called from `src/pages/ShipmentForm.jsx`.
- `extract-po.js` (`/api/extract-po`) — AI extraction of a purchase order into structured data. Auth: module `supply`. Called from `src/pages/PurchaseOrderForm.jsx`.

## ERP & Finance

- `erp.js` (`/api/erp`) — Proxies curated JES ERP views (Supabase, service-role key) for the read-only legacy archive. Entities: `customer`, `supplier`, `item`, `sales_invoice`, `sales_order`, `purchase`, `warehouse`, `item_type`, `stock`, `item_history` (V8.14 — every invoice line an item appeared on + the parent invoice's date/customer/currency + a computed net unit price, for price-history / quoting; view `erp_item_sales_history`), `item_purchase_history` (V8.15 — the buy-side mirror: every purchase line an item appeared on + the parent PU's date/supplier/currency + computed net unit price; view `erp_item_purchase_history`), plus the `lines`/`bom`/`alternatives`/`codes`/`sync_status`/`item_images` sub-actions. The whitelisted-entity-search branch also accepts an optional `offset` (paging cursor alongside `limit`, added for `crystocraft-expenses`'s one-time legacy history import of `purchase`/`sales_invoice` — the only way to get past the first `limit`-sized page since there's no other cursor). Auth: module `erp` — **all-or-nothing** since V8.14: admin, or a `staff` account holding `erp`, gets the entire ERP surface. The V8.12 `production`/`sales` per-entity tiers (`PRODUCTION_ENTITIES`/`SALES_ENTITIES`) were removed with the role shim; `erp` is marked `sensitive` in `MODULE_GROUPS` (it exposes the full JES archive incl. costs/margins). **V8.15 exception:** the `item_purchase_history` entity alone is also reachable by a `staff` account holding `pricing` **or** `supply` (it exposes only what we paid for one item code — used by the Crystal costs list's inline PU-price check + its ERP Lookup tab — not the customer/margin surface). Called from `src/erpApi.js`, `src/customerOrderHistoryApi.js`, `src/pages/CustomerDetail.jsx`, and (entities `purchase`/`sales_invoice` only, one-time) `crystocraft-expenses`'s `sync-operation-center.js`.
- **Node `/api/shipping-order-request`** implements the private staff list, status, prepare and commit operations for manual orders, PI imports, Direct Invoice and Duplicate Order. Duplicate requires Shipping, Quotes and UC and uses a service-only SQL receipt. [Copy contract and local status](../plans/V8.20-DUPLICATE-ORDER-RECOVERY.md). Shipping is required, with Quotes also required to allocate an SO. Each request belongs to its operator. [Contract and release status](../plans/V8.20-MANUAL-ORDER-PI-RECOVERY.md).
- **Node `POST /api/quote-duplicate`** — verified admin or staff with Quotes. Accepts only `quote_id`, `request_id`, `source_version` and `action` (copy or read-only check). Returns the confirmed destination ID or a recovery state. See [Duplicate Quotation](../plans/V8.20-DUPLICATE-QUOTATION-FIX.md).
- **Node `/api/quote-order-conversion`** (`netlify/functions/quote-order-conversion.js`): durable Quote → Order request/history, atomic Firestore SO/order/lines/receipt/link and explicit additional orders. Fresh revoked-token verification and current internal Shipping **and** Quotes required. POST `status` (optional history cursor), `prepare` (source fingerprint, conversion revision, reviewed draft and initial/additional intent), `commit`, `cancel`; authorized `ready` performs no mutation. Input 512,000 bytes/200 lines, server-owned IDs/pointers, immutable requests and reviewed legacy links. No SQL, invoice allocation, stock or email side effects. Customer/anonymous/partial-module denial; private request data excluded from customer APIs/exports. [Migration, tests and release state](../plans/V8.20-QUOTE-ORDER-CONVERSION-RECOVERY.md).
- **Node `/api/invoice-allocation`** (`netlify/functions/invoice-allocation.js`): durable saved-order invoice claim, receipt lookup, link/recovery and staged financial/Woo follow-up. Fresh revoked-token verification and current internal Shipping profile required; mutations additionally require UC. POST actions: status, raise, resume, new (explicit split/reissue with reason and reviewed previous operation), link_review, manual_followups. Server freezes facts and operation UUID before SQL; retries reuse it. `ready` only checks the receipt lookup read-only, without issuing numbers. Customer/anonymous access denied; no customer APIs/exports expose private operations. [Contract, migration and release evidence](../plans/V8.20-INVOICE-RETRY-RECOVERY.md). The local `initial_direct` action binds the caller’s order request to its first invoice. [Direct Invoice contract](../plans/V8.20-INITIAL-DIRECT-INVOICE-RECOVERY.md).
- **Node `GET /api/invoice-followups`** (`netlify/functions/invoice-followups.js`) lists unfinished linked invoice receipts for admin and Shipping staff. The response contains a bounded, private page with an optional opaque `cursor` for the next read. A page can be empty before the scan is complete. Only verified receipts link to the order with the exact operation ID. Invoice allocation's `status` action accepts that `followup_id` for a fresh exact receipt read beyond its history preview. [Scope and verification](../plans/V8.20-SHIPPING-INVOICE-FOLLOWUP-LIST-REVIEW.md).
- Invoice allocation's read-only `status` also reports `operation.receiptStatus` as `verified`, `not_found`, `unavailable` or `conflict` for an unlinked request, and `null` for a linked one. The check uses the exact current saved operation ID and leaves the order, issued results and SQL untouched. [Receipt check and Finance workflow](../plans/V8.20-ISSUED-UNLINKED-INVOICE-REVIEW.md#second-fix--read-only-receipt-status).
- **Scheduled `invoice-followup-retry`** retries pending accounting stages of newly linked invoices. The foreground endpoint and worker share claims, and manual review closes the receipt in SQL. The worker has no public route or allocation action. [Review guard and retry policy](../plans/V8.20-INVOICE-FOLLOWUP-RELEASE.md).
- `uc.js` (`/api/uc`) — Read/write for the UC# invoice registry (Supabase `uc_registry`). Auth: module `uc` (still an inline `isFrontOffice` copy — see `TECH-DEBT.md`). Called from `src/ucRegistry.js`, `src/pages/ShipmentForm.jsx`, `src/shipping.js`. `list_invoices` also accepts an optional `since` (ISO datetime) to filter `app_sales_invoice` by `updated_at` — added for the separate Finance app's sync (below), existing callers unaffected. The SH-04 recovery correction adds optional `si_nos` (1–100 validated canonical SI numbers), existing channel/external-order fields in the select, and `complete:true` only when an exact-count targeted read is complete. Incomplete/unverifiable targeted results return 502; invalid filters return 400. Legacy limit/since callers retain their response contract. `listAppInvoicesForReconciliation`/`upsertInvoiceStrict` surface recovery failures; original best-effort clients and upsert/auth behavior remain unchanged. SH-05B retires allocate_invoice with a 409 refresh message; it never calls SQL. Current invoice allocation is owned by the Node recovery endpoint above. [Scope and release state](../plans/V8.20-INVOICE-RECONCILIATION-FIX.md).
- `finance-po-sync.js` (`/api/finance-po-sync`) — Read-only summary of `purchase_orders` (Firestore), for the separate Finance / Bookkeeping app (`crystocraft-expenses`) to pull instead of a manual CSV export/import. Auth: module `supply`, same Firebase-ID-token verification as `uc.js`/`erp.js` — the caller is a dedicated service account Finance's own server signs in as. Optional `since` (ISO datetime) filters by each doc's Firestore `updateTime`. No writes. Called from `crystocraft-expenses`'s `netlify/edge-functions/sync-operation-center.js` (different repo).
- `bank.js` (`/api/bank`) — Read/write for Crystocraft's own receiving bank accounts (Supabase `bank_accounts`). Auth: module `invoices` — admin gets all ops; a `staff` holder of `invoices` is restricted to `list`/`audit`. Called from `src/bankAccounts.js`, `src/customer/CustomerInvoicePrint.jsx`.
- `fx-rates.js` (`/api/fx-rates`) — Proxies exchangerate-api.com for CNY/USD/EUR/GBP vs HKD. **Never use these for the books** — see CLAUDE.md's exchange-rate warning; this is for UI convenience only. Auth: public. Called from `src/pages/WooCommerceSync.jsx`, `src/pages/Settings.jsx`.
- `credit-note.js` (`/api/credit-note`) — Read/write/void for posted Sales Return / Credit Note records (Supabase `app_credit_note`); Firestore `credit_notes/{id}` is the editable working doc, this is the posted financial fact. Auth: module `credit_notes`. Called from `src/creditNotes.js`, `src/pages/CreditNoteForm.jsx`.
- `oc-invoice-summaries.js` (`GET /api/oc-invoice-summaries`) — Private summary of OC invoice identities and original availability. Firebase admin or staff with `invoices`. Verifies modern ledger entries against their linked receipts and supports verified legacy summary sources. The response contains only invoice number, date, customer name, currency, total, status, source and document status. Used by Sales Invoices for staff without Shipping. [Review and scope](../plans/V8.20-INVOICE-ONLY-STAFF-REVIEW.md).
- `POST /api/document-void` uses the current Firebase staff profile. Shipping can read the saved PI revision and record a void against that revision. Sales Invoices can read SI status. Finance staff with both `invoices` and `uc`, or admins, can review and void an exact issued OC ledger row. Both writes require a reason and a reviewed document version. [Workflow and migration](../plans/V8.20-DOCUMENT-VOID.md).
- `GET /api/oc-invoice-summaries?lookup=<SI-or-saved-request-ID>` uses the same Invoices permission for the read-only Finance lookup. It checks one exact OC invoice or request, returning an evidence status and minimal verified references. It uses bounded equality reads and returns a retryable error when a needed source is unavailable. [Handoff workflow](../plans/V8.20-SHIPPING-INVOICE-FINANCE-HANDOFF-REVIEW.md).
- The local invoice PDF pilot extends this GET with `?pdf=<exact-SI>` and optional `If-Match` for the PDF version already opened. The response returns the approved original PDF bytes through the same staff gate. The server flag defaults to off. [Pilot scope and evidence](../plans/V8.20-FINANCE-ISSUED-INVOICE-ORIGINALS-REVIEW.md#local-fictional-pdf-pilot).

## Customer Portal & Auth

The scheduled `portal-access-alert-retry` function retries due owner notification emails. If the outcome of an earlier send is uncertain, an admin can check Resend and use `retry_access_alert` on `/api/portal-invite` to send again. [Portal access alerts](../plans/V8.20-PORTAL-ACCESS-ALERTS.md)

- `customer-order-history.js` (`/api/customer-order-history`) — Lets a signed-in, approved portal customer see their own issued OC and confirmed JES invoices. OC list and detail project buyer fields on the server. OC document links require both the order ID and exact issued SI. Older splits and reissues need an attributable original before print or Excel is available — deliberately narrower than `/api/erp`. Auth: portal (self-read). Called from `src/customerOrderHistoryApi.js`, `src/customer/CustomerInvoicePrint.jsx`.
- `swatch-library.js` (`/api/swatch-library?action=image&file=…`, V8.19) — Protected Firebase Storage photograph proxy for immutable `crystal-swatches/` paths. Forwards the caller’s Firebase token; Storage rules enforce `swatch` capability or current published-image access for approved customers. No Admin SDK bypass, Fly password, download-token URL or bucket CORS change. GET only, fixed bucket, redirects refused, `private, no-store`. Registry records now come from Firestore through `src/crystalSwatches.js`; old `action=list` is replaced. Shared handler: `lib/swatchImage.js`. Deployment state: `../plans/V8.19-SWATCH-MIGRATION-RELEASE.md`.
- `ga-portal-activity.js` (`/api/ga-portal-activity`) — Proxies the GA4 Data API (JWT-bearer service-account OAuth, signed with `jose`) for Portal → Login Activity's traffic panel: site-wide daily sessions/active users, plus a per-account `byUid` breakdown matched via the `app_uid` custom dimension (see `useAuthState.js`'s `gtag` calls and `LOCAL-TOOLS.md`'s GA4 section). Needs `GA_CLIENT_EMAIL`/`GA_PRIVATE_KEY`/`GA_PROPERTY_ID` env vars. Auth: module `portal`. Called from `src/gaPortalActivityApi.js`, `src/pages/PortalLogins.jsx`.

## Customizer & Product Images

- `customizer-render.js` (`/api/customizer-render`) — Proxies the customizer's render request to the Fly.io service, streaming back the PNG; keeps `RENDER_TOKEN` server-side. **Auth: public — no session check found**, mitigated only by the token staying server-side. Called from `src/customizerApi.js`.
- `customizer-palette.js` (`/api/customizer-palette`) — Proxies the Fly.io service's `/palette` endpoint for the colour picker. **Auth: public — no session check found.** Called from `src/customizerApi.js`.
- `enhance-image.js` (`/api/enhance-image`) — Sends a product image to Gemini's image model to clean/enhance it, returns edited base64. **Auth: public — no session check found**, mitigated only by `GEMINI_API_KEY` staying server-side. Called from `src/enhanceImage.js`.
- `scrape-images.js` (`/api/scrape-images`) — Server-side fetch of crystocraft.com pages to pull full-size product images (sidesteps browser CORS). Auth: module `figurine` (`/range/import-images` sits behind `<Gate module="figurine">`). Called from `src/pages/ImportImages.jsx`.
- `download-image.js` (`/api/download-image`) — Forces a "Save As" download of a file in this app's own Storage bucket, or on crystocraft.com (WordPress-hosted figurine gallery photos — same carve-out as `image-proxy.js`, added 2026-09-21 per **L-28**) (works around cross-origin `<a download>` limits). Auth: public by necessity (plain anchor click, no Authorization header) — validates the URL against that allowlist instead. Called from 10+ export/gallery components.
- `image-proxy.js` (`/api/image-proxy`) — Proxies Storage/WordPress images to the browser to dodge CORS (e.g. loading into a canvas). Auth: public, restricted to an allowlist of source hosts. Called from `src/components/ManualAdjust.jsx`, `src/pages/BlogGenerator.jsx`.
- `office-file.js` (`/api/office-file/*`) — Re-serves a Firebase Storage Office/PDF file at a clean, extension-terminated URL with the correct MIME type so Microsoft's Office Online viewer (`view.officeapps.live.com`) can fetch it (a raw Firebase download URL fails). Streams the body through. Auth: public, `src` host-allowlisted to `firebasestorage.googleapis.com`. Called from `src/components/SupplierCatalogs.jsx`.
- `seo-state.js` (`/api/seo-state`) — SEO control plane Step 1 (see `docs/skills/SEO-CONTROL-PLANE.md`). Read-only WordPress state for blog posts + pages per language: `languages`, `content_page` (id/slug/status/modified/Yoast title+desc+set-flags/`_elementor_data` FNV-1a hash), `wpml_status` (best-effort). Uses the WP Application Password (`WP_USER`/`WP_PASS`); auth: module `woo`. `op:'corpus'` is admin-only and scans one 20-row page of published posts, pages, or products for language/script mismatches; products additionally require server-side WooCommerce read credentials. Called from `src/seoStateApi.js` → `src/pages/SeoState.jsx` or an admin API client.
- **Node function** `netlify/functions/seo-batch.js` (`/api/seo-batch`) — SEO control plane Step 2. DSH-facing: `create` / `poll` / `claim` / `withdraw` / `get` / `result` for change batches in Firestore `seo_batches`. Node (Admin SDK) like `portal-invite.js`. Auth: `Authorization: Bearer <SEO_BATCH_SECRET>` (machine, not a Firebase session). The human reviews via `src/pages/SeoReview.jsx` (`/seo-review`, admin, client SDK). Not one of the 37 edge functions. **V8.15:** `create` re-runs `seo-control-plane/validate-payload.mjs` server-side — the stored `validation` is the OC's authoritative result, DSH's self-report is kept as `dsh_validation` with a `validation_mismatch` flag, `create` returns `failed_validation` + `mismatches[]`, and `poll` downgrades any approved-but-OC-failed item to `decision:'blocked'` so it can't reach a write. **2026-10-03:** `create` also rejects an item with an empty/absent `payload` (400, `indexes[]`) — such an item used to be stored as `{}`, write nothing, and be reported `ok:true/verified:true`; `create` also returns `skipped_validation` (items whose gate could not run every applicable check — a full pass is `failed_validation: 0` **and** `skipped_validation: 0`, L-48, and the validator normalises a flat `before` snapshot into the nested `meta` shape a real entity uses); and `result` keeps `verified`/`noop`/`unlanded` (per-field: the expected fields the payload asked to change that did not move, L-51) and returns `{status, executed, unverified, of}`, where `executed` requires every approved item to be `ok:true` **and not** `verified:false` (L-44).

## Integrations

- `woo-sync.js` (`/api/woo-sync`) — Read-only WooCommerce B2C sync. `list_orders`/`search_orders`/`orders_page`/`order_refunds`/`order_meta`/`probe_payout` (Phase 1): paid orders + refunds for review. `products_page` (Phase 6): one client-paginated page of the product catalogue with per-variation stock (variable products fetched via `/products/<id>/variations` in parallel batches), for `WooStockReconcile.jsx`. `catalogue_page` (2026-09-02): the same catalogue as product-shaped rows + SEO-heuristic fields (word counts, image-alt coverage) + `translations_map` (`{lang: postId}`), for `WooCatalogue.jsx` and `SeoState.jsx`. Takes **one `lang` per call** (WPML `lang=all` proved unreliable — returned English only); the client loops `seoLanguages()` and merges. `zh-hans` is skipped (not planned). `probe_i18n_seo`: diagnostic — reports whether the WP site exposes WPML/Polylang + Yoast over REST. Writes nothing to Woo. Auth: module `woo`. Called from `src/wooSyncApi.js`.
- `resend-webhook.js` (`/api/resend-webhook`) — Receives Resend's delivery webhook (delivered/opened/clicked/bounced/complained), records status on the matching `outreach_drafts` doc. Auth: public — invoked by Resend's servers, not the app. No frontend caller.

## Product Design (V8.16)

Seven text/vision Gemini calls behind the `/design/*` pages (folded in from a
standalone Next.js app). All on `gemini-3.8-flash`, all gated on the
`product_design` module, all hold `GEMINI_API_KEY` server-side. Shared helpers
in `netlify/edge-functions/lib/pdGemini.js` (base64, image fetch, generateContent
wrapper). Callers are the ported pages in `src/pages/pd/`, all through
`src/lib/pdApi.ts`'s `pdApiFetch()` — not a `*Api.js` wrapper, and not a bare
`fetch()` + `res.json()` either: it reads the body as text and parses
defensively (a raw `res.json()` on a non-JSON error response used to leak a
browser `SyntaxError` straight into the UI — `LESSONS-LEARNED.md` L-22), and
retries once, silently, on a non-JSON 5xx specifically (a platform-timeout
signature, not a real error — L-25).

- `pd-analyze-image.js` (`/api/pd-analyze-image`) — reverse-engineer a product photo into structured JSON (physical facts / graphic surface / text+logo bboxes). Caller: `TemplateNew.tsx`.
- `pd-analyze-brand-image.js` (`/api/pd-analyze-brand-image`) — extract a brand's visual identity (palette/motifs/tone) from a reference image. Caller: `CustomerBrand.tsx`.
- `pd-analyze-brand-website.js` (`/api/pd-analyze-brand-website`) — same, reading the brand's own site via Gemini's `url_context` tool; reports a retrieval failure rather than guessing. Caller: `CustomerBrand.tsx`.
- `pd-apply-brand.js` (`/api/pd-apply-brand`) — produce a new prompt JSON keeping the product's physical facts but swapping its graphic surface for a customer's brand; logos/text only ever come back as blank `reserved_areas`. Caller: `TemplateNew.tsx`.
- `pd-extract-elements.js` (`/api/pd-extract-elements`) — from a reference image + a template's current JSON, return click-to-apply field candidates. Caller: `TemplateEdit.tsx`.
- `pd-merge-elements.js` (`/api/pd-merge-elements`) — propose near-duplicate motif/colour groups to consolidate (owner accepts each). Caller: `CustomerBrand.tsx`.
- `pd-tweak-json.js` (`/api/pd-tweak-json`) — apply one owner-described change to a prompt JSON, restoring any locked field the model drifted (path helpers inlined from `src/lib/jsonPaths.ts`). Callers: `TemplateEdit.tsx`, `TemplateNew.tsx`.

---

Two things noticed while compiling this list — an auth gap in three
functions and a duplicated admin-check pattern — are recorded in
`TECH-DEBT.md` rather than here, so they don't get lost in a reference doc
that's mostly just a lookup table.

## Keeping this current

When adding a new edge function: add its `[[edge_functions]]` block to
`netlify.toml` (see `LOCAL-TOOLS.md`/`draftMemory.js`'s V8.10 review for what
happens when that step gets skipped), and add one line here in the right
feature area — name, route, one-line purpose, auth posture, caller.

## Customer availability — Node function

`/api/customer-availability` (`netlify/functions/customer-availability.js`, POST
`{productId}`) verifies an unrevoked Firebase ID token and the current user profile
(admin or approved customer), checks storefront publication, then reads only the
product's referenced components with the server Admin SDK. Uses the same pure
`src/availability.js` calculation as admin. Returns an explicit allowlist of
stock/buildable quantities, finish/colour limits and selected-finish/colour
promises/lead weeks (`finishAvailability`, `variantAvailability`); never component/supplier records, costs, bottleneck codes or stock ledgers.
Private/no-store, bounded IDs/body/component count, read-only, generic errors.
Called by `src/hooks/useCustomerAvailability.js` for FigurineDetail, refreshing
on focus and every 30s while visible. Firestore customer permissions unchanged.

**16 October local candidate — protocol 2:** poll/claim require execution_protocol:2; poll is discovery only. A transactional claim locks approved unused work as executing before any PUT. Withdraw (id + reason) and supersession accept unclaimed pending/approved batches with no receipts; claimed work is protected. Result writes serialize with state changes. DSH integration and coordinated deployment remain required. Contract: `../../seo-control-plane/README.md`.

**Release closure (16 Oct, 12:58 AEDT):** e516a1c9 deployed as 6ad183af9c09894303c35bbc; 375 CI checks passed, fresh admin/customer sign-ins passed on candidate and production. DSH producer protocol-2 integration remains required; no WP/cache/Workbench changes were made. Evidence: docs/plans/DSH-INTEGRATION-FIXES-2026-10-16.md.

## Reusable Range MCP (local candidate, not deployed)

Node `netlify/functions/mcp-range.js`, `/api/mcp-range`: separate scoped Firebase identity for five allowlisted read/prepare/commit operations. Human-only exact-preview approval is a separate admin operation, not an MCP tool. Admin SDK boundary, no-store responses, revoked-token verification, signed previews, private expiring control and write flag, transactional reservations/audit/receipts. See [operator guide](../../mcp/range/README.md). Existing B0016 and Corporate Gifts endpoints unchanged.

- `customer-merge` (`/api/customer-merge`, Node function): admin-only, revoked Firebase token checked. POST sourceId/targetId only; 202 continuations or 200 complete. Preserves both workspaces and message/interaction history with server-only audit snapshots, collisions/retries/locks. See `docs/plans/CUSTOMER-MERGE-WORKSPACE-2026-10-17.md`.


### DSH approved product images (deployed 18 October 2026)

- `netlify/functions/product-images.js` (Node / Firebase Admin Storage):
  `GET /api/oc/product-images?product_id=<products document ID>` requires the
  dedicated `OC_PRODUCT_IMAGES_TOKEN`; returns only explicit Public, unbranded
  image projections and short-lived links. No original URLs, client fields,
  costs, supplier details, internal notes or writes. `GET /api/oc/product-image`
  requires a signed five-minute capability; rechecks approval and exact owned
  object generation before bounded, hash/signature-verified byte download.
- Default disabled (`OC_PRODUCT_IMAGES_ENABLED`), separate server-only signing
  secret, no Firebase account/module grants or rule changes. Existing public
  download/image-proxy endpoints are not repurposed. Enabled in production and
  the isolated QA branch under owner authorization. Full operator contract and DSH media dedupe key:
  [DSH-PRODUCT-IMAGE-ACCESS-2026-10-18](../plans/DSH-PRODUCT-IMAGE-ACCESS-2026-10-18.md).


## V8.19 Crystal Components

- POST /api/crystal-availability (Node function): verifies revoked-token status and profile,
  accepts one exact productId/variantId, requires both published and variant confirmed,
  resolves private Supply-reviewed crystals mapping, returns only available quantity,
  unit, check time and customer message. Admin, swatch staff or approved customer;
  pending/anonymous/supply-only denied. Private no-store. No writes/reservations.
- GET /api/swatch-library?action=image&file=… retains staff readback for strict crystal-products paths. Customer product bytes
  instead use the server gate below to respect the Storage two-document lookup limit.
  action=attachment serves only strict enquiry-files paths, forces attachment download
  and PDF/JPEG/PNG/WebP MIME allowlist. Same fixed bucket, no redirects, no public tokens.

- GET /api/crystal-product-media?file=… (Node): fixed bucket and strict product/image/hash
  path, revoked-token and live profile check, parent + image publication and exact current
  media path check for approved customers. Swatch staff/admin may verify pending uploads
  under existing product/image identities. Only JPEG/PNG/WebP bytes up to 20 MB, private
  no-store, no signed or permanent public URL. The server reads bytes only after these
  checks. Direct product Storage reads remain swatch-staff-only; the three-document
  authorization cannot fit Storage's two distinct Firestore document limit.

### Invoice recovery edit baseline

The internal Shipping-gated invoice-allocation responses additionally return `editBase`, the saved order's edit/creation/commercial-attempt identity and invoice reference baseline. The initiating editor can adopt invoice-only version increments without replacing its unsaved commercial fields. This does not expand endpoint permissions or return order line/cost records.

### Portal follow-up review count

The admin-only `list_account_followup_states` action on `/api/portal-invite` accepts at most 100 UIDs and returns only UID/waiting status. `usePortalRequestCount` owns the shared menu/banner count and refreshes on pending-account changes, after follow-up actions and every five minutes in a visible tab. The function logs the action and batch size. Private correspondence remains server-only. [Scope and release evidence](../plans/V8.20-PORTAL-WAITING-REPLY-BADGE.md).


## Review corrections — 12 November 2026

- `GET /api/customer-catalogue[?id=...]` (Node): fresh verified approved-customer token; own selling tiers, allowlisted corporate fields/images and safe featured configuration. No admin impersonation/query UID. `private, no-store`; errors fail closed. No writes.
- `GET /api/customer-catalogue?view=products[&id=...]` serves the approved buyer's Corporate Gifts list or detail without reading Front Page settings or Range tiles. Price documents are requested in groups of at most 20 by exact authenticated UID and product path. An existing price document always wins, including an empty or partial one. Only a confirmed missing document may use the [last valid publication](../plans/V8.20-CORPORATE-PRICING-COVERAGE.md) with that login’s private terms. The same rule applies to the legacy full view. No catalogue writes.
- Configured products in the approved Corporate Gifts list/detail also return `options[]` with pattern, packaging and buyer-specific selling tiers only. `POST /api/customer-enquiry` verifies the optional Corporate Gifts `option_key` against the product and records its label. A removed selection returns 409. See [product options](../plans/V8.20-CORPORATE-PRODUCT-OPTIONS.md).
- `GET /api/customer-catalogue?view=proposal&id=...` requires a product ID and serves the visible product identity, status and approved gallery without looking up prices. The existing Range route is unchanged.
- `GET /api/customer-catalogue?view=brand-images` uses the same company index as brand-summary. The authenticated profile and existing company determine the scope. Only storefront-visible images on visible Corporate Gifts are returned. Unlinked buyers get an empty list. These views retain private no-store responses.
- `GET /api/customer-catalogue?view=featured` returns ordered homepage tiles from the saved Front Page selection. The handler reads the selected products and checks the selected photos against live visibility. The homepage loads on entry and refreshes on return after five minutes. Selling tiers stay on the priced catalogue views.
- `GET /api/customer-catalogue?view=brand-summary` returns one boolean for visible branded Corporate Gifts photos belonging to the linked company. The homepage and Brand Portal navigation share this check. Both views use the existing approved-customer gate and private response headers. Before releasing the app, apply the `images.branded_for_customer_id` collection-group index from `firestore.indexes.json` and verify it is ready.
- `POST /api/customer-order-history` now uses the Node handler with the existing history/lines request and response contract; authoritative linked-company ERP code/shared-code guard and invoice ownership verification. Old edge route removed. No schema or ERP writes.
- `POST /api/portal-invite`, action `approve_legacy_account`: admin-only approval of an existing legacy account, deriving current company identity transactionally. Invitation-based pending accounts continue through `approve_invitation` and its existing notification flow. No email is sent by the legacy action itself.
