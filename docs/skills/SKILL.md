# Crystocraft Operation Center — Master Skill

> **This is an AI-to-AI execution guide, not a README.** It encodes the specific
> architecture, hard rules, and verified lessons of this codebase so a future
> assistant can work correctly on the first try. When a rule uses **MUST** /
> **MUST NOT** / **ALWAYS**, treat it as a boundary — each is anchored to a real
> file or a real incident.
>
> **This file supersedes the old root `INDEX.md`** (now a pointer). It is both
> the master index AND the feature-area router: §5 is the fast path from "the
> user described a bug/feature" to the exact pages, logic, edge functions and
> collections involved.
>
> **SINGLE SOURCE OF TRUTH (SSOT).** The `docs/skills/` set is the authority for
> the rules, facts, terminology, and lessons of this project. **If a fact isn't
> written here (or in a reference doc these link to), it is not a fact** — do
> not act on a half-remembered detail; find it here or verify it in the code,
> then write it here. The four files divide the authority: **SKILL.md** = what
> exists and where; **ARCHITECTURE-RULES.md** = the hard boundaries and the
> Load-Bearing Decisions that must not be undone; **MARKETING-WORKFLOW.md** =
> content/SEO/Artgen governance; **LESSONS-LEARNED.md** = every failure and its
> fix. Keep them current in the same commit as the change they describe — a
> stale SSOT is worse than none.

## 1. What the Operation Center is

Shipping SH-07 recovery and its Direct Invoice follow-up/20 MB PI limit now have
an authorized release record: [implementation, test and publication status](../plans/V8.20-SHIPPING-RECOVERY-RELEASE.md).
Do not infer completion solely from a linked SI; preserve pinned-first-operation
recovery and explicit repeat/split/reissue intents.

An internal operations app for **Crystocraft (United Art Metals Factory Ltd)** —
a crystal-giftware manufacturer. It began as a corp-gift costing tool and now
spans the whole business: **marketing → CRM → quoting → orders → production →
inventory → supply chain → accounting hand-off**, plus a customer-facing
storefront/portal and read-only access to the legacy **JES ERP**.

**Current strategic focus: retiring the legacy JES ERP.** The app is becoming
the system of record one function at a time — see `../plans/JES-RETIREMENT-PLAN.md`.

One React tree (`src/App.jsx`) serves two faces from one Netlify deployment:
- **Operation Center** — internal admin/staff shell (`AdminApp`).
- **Storefront / Customer Portal** — `portal.crystocraft.com` (`Storefront`),
  what an approved `customer` role sees.

## 2. Core technology stack

| Layer | Technology | Notes |
|---|---|---|
| UI | **React 18** + **Vite** (`@vitejs/plugin-react-swc`) | SPA; content-hashed lazy chunks (stale-chunk lesson → `LESSONS-LEARNED.md`) |
| Styling | Tailwind | `content: ['./index.html', './src/**/*.{js,jsx}']` |
| Auth | **Firebase Auth** | Email/password + Google; `browserLocalPersistence` (sessions persist) |
| Data | **Cloud Firestore** | Collection ownership in `FIRESTORE-COLLECTIONS.md`; `firestore.rules` = the security boundary |
| Files | **Firebase Storage** | `storage.rules` = a *separate* boundary that MUST track `firestore.rules` |
| Serverless | **Netlify** — Deno edge fns (`netlify/edge-functions/*.js`, `/api/*`) + Node functions (`netlify/functions/*.js`, helpers in `lib/`) | Exact-SHA CI-first release workflow; app and rules deploy separately. |
| Email | **Resend** | All sends via edge fns; tags MUST be ASCII (lesson) |
| B2C sales | **WooCommerce** | Read-only Phase-1 sync → app orders → SI/UC# |
| Legacy ERP mirror | **Supabase** (Postgres) | JES SQL-Server → Supabase; all columns `text`; views in `erp-sync/api_views.sql`; browser reaches it only via admin-gated `/api/erp`,`/api/uc`,`/api/bank` |
| Image retouch | **Gemini** image model (`enhance-image.js`) + client crop (`imageCrop.js`) | "Artgen" family → `MARKETING-WORKFLOW.md` §Artgen |
| Render prototype | **Fly.io** (`render-service/`) | Customizer render engine — PROTOTYPE, not production |
| Analytics | **GA4** (property `547709480`) | Per-account via `app_uid` custom dimension |

## 3. Source-of-truth index

The **skill layer** (this directory) is curated and rule-first. The **reference
layer** (repo root) is exhaustive and fact-first. When they disagree: reference
wins on *facts*; skill wins on *rules and lessons*.

**Skill layer — `docs/skills/`:**

| File | Governs | Read before |
|---|---|---|
| **`SKILL.md`** (this) | Overview, stack, feature-area router, session start | Every session |
| **`RELEASE-WORKFLOW.md`** | Both GitHub jobs on exact SHA BEFORE deployment; candidate + production fresh admin/customer gates | Every app release, including MCP-only/manual deploys |
| **`oc-image-downloads/SKILL.md`** | Unicode attachment headers, customer Chrome click actions, completed-file proof and browser-tool pitfalls | Product-image download failures or download release QA |
| **`ARCHITECTURE-RULES.md`** | Hard boundaries: isolation, RBAC, data lifecycles, snapshots, verify/deploy | Any change to auth, rules, roles, or cross-collection data |
| **`MARKETING-WORKFLOW.md`** | Daily Drafts, campaigns, blog→WordPress/SEO, image retouch ("Artgen") | Touching outreach, content, or product-image editing |
| **`WRITING-STYLE.md`** | Eddie's actual writing voice — tone, sentence structure, vocabulary, anti-AI-cliché list, imitation examples — derived from real sent mail | Generating any Daily Draft, customer reply, or other outbound copy meant to read as Eddie's own |
| **`SOURCING-HUB.md`** | Suppliers, 1688/Taobao/Alibaba links, comms capture | Touching suppliers, quotes, or message ingestion |
| **`UI-POLISH.md`** | The Crystocraft visual language (square/flat/hairline), storefront-vs-OpsCenter treatment, the measurable Second-Pass checklist, §7 Mobile | Any UI/layout/styling change — before "it looks fine" |
| **`DESIGN-SYSTEM.md`** | The written spec of what's shipped (V2.5): token layer, component inventory + state matrix, WCAG contrast, the OpsCenter drift baseline, the V3 open-decision list | Changing tokens / component classes, or any V2.5→V3 work |
| **`LESSONS-LEARNED.md`** | Every significant failure + permanent fix | "Fixing" anything familiar — and after any new incident |
| **[WPML-CATALOGUE.md](WPML-CATALOGUE.md)** | Multilingual category redesigns, product translation gaps, WCML checks and interrupted DSH releases | Before staging or publishing catalogue changes |
| **`SEO-CONTROL-PLANE.md`** | OC ⟷ DeepSeek Workbench contract: state store (`seo_state`/`seo_state_history`), the planned batch-review + `safeWrite` + reconciliation steps | Any work on the WordPress SEO / multilingual pipeline, or the `/seo-state` page |
| **`ATELIER-ART-ENGINE.md`** | The Claude-as-Art-Director protocol for theming a real product around a client's brand — Technical Brief, Brand Deconstruction Framework, Atelier Style Library, Coordinate Correction feedback | Product Design tweak/apply-brand work — see §5 "Product Design" for where this is actually wired in |

**Reference layer — repo root (authoritative on facts):**

| File | Holds |
|---|---|
| `../../CLAUDE.md` | Orientation, environment quirks, JES data facts, conventions |
| `../../PROJECT-PLAN.md` | Running cycle log, newest first; permanent incident writeups near the top |
| `../reference/API-REFERENCE.md` | All edge functions — route, purpose, auth posture, caller |
| `../reference/FIRESTORE-COLLECTIONS.md` | Every collection/subcollection — auth, owning file, pointer fields |
| `../reference/DOMAIN-MODULES.md` | What each `src/domain/*.js` owns and its exports |
| `../reference/MAINTENANCE-MAP.md` | Ownership boundaries, extracted CRM viewers/cards/dialogs and maintenance verification |
| `../reference/ACCESS-CONTROL-MATRIX.md` | Bounded Daily Drafts client/helper/endpoint/rules contract matrix, test commands and migration limits; no policy change |
| `../plans/OC-MAINTENANCE-CLEANUP-PLAN.md` | Ordered behaviour-preserving cleanup batches, completed/proposed status and acceptance gates |
| `../plans/V8.20-CLEANUP-HANDOFF-2026-11-06.md` | Current cleanup stopping point through final financial Re-sync; open Shipping priorities, lessons and Crystal Components handoff |
| `../plans/V8.20-SESSION-HANDOFF-2026-11-01.md` | Latest dated handoff for portal follow-up, size review, CRM cleanup and subsequent fixes; earlier business work links back to the 31 October handoff |
| `../reference/OC-SIZE-SNAPSHOT-2026-11-01.md` | Historical per-module code/functions and Firebase size/count baseline with portable aggregate CSVs and measurement caveats |
| `../../TECH-DEBT.md` | Known footguns / deliberate tradeoffs |
| `../reference/LOCAL-TOOLS.md` | What's installed/logged-in on this Mac (Node, firebase-tools, GA4 cred, Fly) |
| `../../qa/README.md` | Headless render + the pre-push verification checks |
| `../plans/JES-RETIREMENT-PLAN.md`, `../erp/V7.15_ERP_Inventory.md`, `../erp/PBIS-IMPORT-FORMAT.md`, `../../erp-sync/ERP-SYNC-V1.0.md` | The JES-retirement track |
| Feature specs | `../specs/Corp_Gift_Customizer_Spec.md`, `../plans/Customizer_Build_Plan.md`, `../specs/Crystal_Fabric_Studio_Spec.md`, `../specs/Customer_Brand_Gallery_Spec.md`, `../specs/WooCommerce_B2C_Sync_Spec.md`, `../specs/Range_Colour_Preview_Spec.md`, `../specs/Sun-Life-Proposal-Build-Spec.md`, `../specs/Inventory_Roadmap_V7.13_Spec.md`, `../specs/Sales_Return_Credit_Note_Invoice_Spec.md` (proposed — Cindy's Amazon returns/credit-note need), `../specs/gift-selector.md` (brief), `../plans/PRODUCT-VARIANTS-PLAN.md` (SHELVED) |

Persistent AI memory: `~/.claude/projects/-Users-eddie-Developer-costing-tool/memory/MEMORY.md`.

**Codebase layout:**
- `src/pages/*.jsx` — one screen each; routed in `src/App.jsx`.
- `src/marketing/DailyDrafts.jsx`, `src/customer/*` — the marketing tab and the storefront tree.
- `src/components/*.jsx` — shared UI; `src/components/crm/` owns extracted lead viewers and customer cards/dialogs.
- `src/domain/*.js` — Firestore business logic (map: `../reference/DOMAIN-MODULES.md`).
- `src/*.js` — `*Api.js` = edge-function wrappers; the rest = feature helpers.
- `src/hooks/` — `useAuthState.js`, `useProfile.js`, `useScrollMemory.js`.
- `netlify/edge-functions/*.js` — Deno edge fns; shared helpers in `netlify/edge-functions/lib/`.
- `netlify/functions/*.js` — Node endpoints (portal, merge, media, availability, Range MCP and SEO); helpers in `lib/`, Admin SDK writes bypass client rules.
- `firestore.rules` / `storage.rules` — the real security boundary. Deploy **separately** from Netlify.
- `qa/*.mjs` — emulator + headless-render checks. `erp-sync/` + `email-sync/` — Python ingestion + ERP mirror.

## 4. Session start (do this first, every time)

1. `cd ~/Developer/costing-tool && git status && git pull` — the other Mac's work
   arrives only through git (two-Mac setup, `../../PROJECT-PLAN.md` top).
2. Read `../../CLAUDE.md`, then §5 below for the feature area in play, then the
   relevant skill file.
3. Version/cycle: `src/appInfo.js` (`APP_VERSION`). Bump at cycle **start**, not
   close (`LESSONS-LEARNED.md`).
4. Before any deploy: `ARCHITECTURE-RULES.md` §Verify-&-Deploy and
   **`RELEASE-WORKFLOW.md`** (both GitHub jobs pass on the exact commit BEFORE
   any deployment; then both fresh role sign-ins, never silently skipped). Before telling
   the user to install anything: `../reference/LOCAL-TOOLS.md`.
5. Optional orientation aid: a Graphify code graph exists at `../../graphify-out/`
   (`graphify query "<question>"`, `graphify explain "<symbol>"` — not wired
   into every tool call, see `../reference/LOCAL-TOOLS.md` "Graphify"). Useful
   for "what touches X" questions in an unfamiliar area; §5 below is still the
   authoritative feature-area router.

## 5. Feature-area router

Each entry: pages · logic modules · edge functions · collections · spec. This is
the fast path from a request to the exact code.

**Change a product video on Marketing → Front Page** — [Save the gallery first](PRODUCT-VIDEO.md#replace-a-gallery-video-and-its-front-page-card), [reselect the existing card](MARKETING-WORKFLOW.md#front-page-product-media) and [check playback by role](PRODUCT-VIDEO.md#playback-checks). See the [Crystal Fabric Rose example](LESSONS-LEARNED.md#rose-video-and-front-page).

**Product videos, GIF replacement, grouped finishes and WooCommerce playback** — [media workflow](PRODUCT-VIDEO.md) · [December release evidence](../../SEO/PRODUCT-VIDEO-20261224.md). Check OC and public media separately.

### Catalogue — Corp Gift products
- [Corporate set costing](../plans/V8.20-CORPORATE-SET-COSTING.md) — one product with independent set BOMs, pricing and lead days, estimate review and atomic publication.
- [Corporate product groups](../plans/V8.20-CORPORATE-PRODUCT-GROUPS.md) — Portal versions in PricingTiers and the admin Display order editor in Products. Keep category photos and category order separate from version covers and visibility. Use `displayGroups` for both staff category selectors and `domain/giftCategories.js` for the shared labels and membership, including exports. New/Edit Product saves the shared category via `corporateCategorySave.js`. Preserve the stored product type and keep the custom category registry private. Resolve buyer-safe layout with `domain/giftLayout.js`. See `domain/corporateDisplay.js`, `corporateDisplaySave.js` and `catalogue_display/corporate`. See `corporateGroupSave.js`, `domain/corporateGroup.js` and `customerCatalogue.js`.
- [Corporate product options](../plans/V8.20-CORPORATE-PRODUCT-OPTIONS.md) — pattern and packaging adjustments, portal comparison, independent enquiry choices.
- [Corporate portal price modes and rollout](../plans/V8.20-CORPORATE-PORTAL-PRICE-MODES.md) — live Automatic and Fixed pricing, comparison checks and saved document protection. Historical buyer lists no longer determine the portal price.
- [Corporate pricing coverage](../plans/V8.20-CORPORATE-PRICING-COVERAGE.md) — original coverage rollout, approval and currency checks. See portal price modes above for current precedence.
- Pages: `Products.jsx`, `ProductDetail.jsx`, `ProductForm.jsx`, `MarketingCopyBulk.jsx` (Settings → Products → Marketing Copy), `BulkCategoryEditor.jsx`
- Logic: `src/domain/customer.js` (owns `products/{id}`), `src/marketingRegeneration.js` + `src/marketingCopyReview.js` (V8.18 live all-product copy review, individual approval + atomic backup; `marketingRegenerationList.js` is historical only), `src/pricing.js`, `src/useProductDefaults.js`, `src/productSource.js`, `src/formatMoq.js`, `src/productCategories.js` (shared catalogue category/marketing-length constants)
- Edge fns: `generate-marketing-copy`, `rewrite-section`, `enhance-image`, `scrape-images`, `create-corp-gift-product` (user-scoped MCP draft writer), `create-corp-gift-product-with-quote` (user-scoped atomic product/component/quote writer), `mcp-product-supply` (restricted supplier search + dry-run-first atomic add of component/quote/audit to an existing MCP Concept), `mcp-catalogue` (local-MCP catalogue read/readiness and dry-run preparation; local stdio server/setup in `mcp/product-writer/`)
- Collections: `products/{id}` (+ `images`, `pricing_tiers` **admin-only**, `customer_prices`, `components/…/supplier_quotes`); `product_marketing_history/{runId}_{productId}` (admin-only, immutable backup)
- Notes: corp-gift pricing card is **hidden from `production`**; per-customer price = `customer_prices/{uid}`; tier markup formula = `settings/pricing_groups` (admin-only, hard wall). `blog_links[]` (V8.16, 2026-09-22) — always-public "Learn More" links, same shape/pattern as `videos[]`: `BlogLinksEditor.jsx` in the admin form, rendered on `src/customer/CorporateDetail.jsx` right next to the videos block. MCP drafts have `active:false` and are absent from the shop listing, but current Firestore rules still allow approved customers to read their product docs directly; do not treat these as confidential. The catalogue MCP's first release is explicitly read/dry-run only: no new tool can activate a product, change a tier, or publish customer prices until a real-record review approves the live phase.

### Crystocraft Range buyer Excel price list

`Range.jsx` → `RangeCatalogueExport.jsx` → `rangeOrderForm.js` / `rangeOrderFormExcel.js`: one Download catalogue dialog (PDF / Excel price list), filtered/all visible products and approved account prices. Two sheets: Price list (Photo, Product, Code, Size, Plating, Crystal options available with codes, Unit price) and Code guide. No quantity columns, totals, formulas or hidden order checks. Numeric design/format ordering groups U/D/A/H/M together in that order; UA/UB/other series follow. Preserve full prefixes/leading zeroes/running numbers, premium/source options, nullable prices/FX, privacy, aspect-fit photos and full labels. Existing module/export names remain stable; no order import/reservation/supplier fields or migration. [Contract and release checks](../plans/V8.20-RANGE-EXCEL-ORDER-FORM.md); `npm run test:range-order-form` is required in prebuild/GitHub.

### Catalogue — Crystocraft Range B0016 MCP (read/dry-run live; writes disabled)

The catalogue display name is **Crystocraft Range** (owner rename, 2026-10-16),
with **Range** in compact mobile navigation. The full-range PDF cover, document
title, export filename, and quote picker also use Crystocraft Range. Internal `figurine` module keys,
`/range` and `/shop/figurine` routes, and product collections stay unchanged.
- **Completed live (15 Oct), controls revoked:** design `mcp_range_70a2cc0a0ba82d0e75206c989d28800e`, six variants, shared `FM-B0016BY00-G` plus six `FM-CF003-*` panels, seven preferred quotes; C1 renamed in place retaining ID `rc_mv7xu3mmayc5g`. Inactive Concept, no screws or selling prices, Corporate source unchanged. Dedicated-token post-reads and same-UUID retries verified; both controls closed and live `WRITES_DISABLED` confirmed. See `../plans/B0016-LIVE-SETUP-COMPLETE-2026-10-15.md`. Use `get_range_design` for the completed record; historical pre-create dry-run warnings and "no records" statements below are superseded by this completed setup, not authorization for more writes.
- **Owner-approved setup release:** promoted rules/endpoint require exact expiring private owner controls for only the design UUID and FM BOM UUID/hash/range. Missing/revoked controls deny writes; close both after verified setup. Legacy two-component writer is disabled. 33 unit/MCP + 183 emulator checks and production build pass. Historical hard-false gates below are superseded by this exact owner-control gate, never by a broad write flag. Execution approval: `../plans/B0016-END-TO-END-APPROVAL-2026-10-15.md`.
- **End-to-end candidate (15 Oct, not deployed):** exact owner-controlled design/BOM requests, expiring private release control, old two-component write grants removed in generated candidate, full-precision C1 snapshot/preconditions, original RMB 8.10 retained in notes (v3 plan). 33 unit/MCP + 183 emulator + 12 browser checks pass. `scripts/prepare-b0016-setup.mjs` reads only; `provision-b0016-setup-approval.mjs` defaults to dry run and may write only two owner controls after approval; `verify-b0016-setup.mjs` is scoped-token read-only. Current production endpoint/rules remain disabled. See `../plans/B0016-END-TO-END-APPROVAL-2026-10-15.md`; obtain the one combined release/live-write approval before promotion or records.
- **Read-only rollout (15 Oct):** narrow Firestore rules deployed, dedicated modules-empty identity provisioned and Codex `oc_figurine_range` registered at a persistent runtime. Live eight-tool manifest, harmless search and FM-code preparation verified; C1 unchanged, no B0016 records/prices. 29 unit/MCP + 165 emulator assertions pass. Additional read-only rule hardening denies generic staff audit/profile/customer-self-service writes for this service and is tracked with six regression checks and the rollout evidence. Current evidence and entrypoint: `../plans/B0016-READ-ONLY-LIVE-ROLLOUT-2026-10-15.md`. Historical deployment prohibitions below are superseded only for this explicitly approved read-only rollout, never for live writes.
- **FM writer update (15 Oct):** actual preparation/writer uses `FM-CF003-*`, reusing exact C1 by atomic in-place old-P to FM rename; current release entrypoint and rules hard-disable all writes. Candidate permissions require exact code transition, typed owner plan and zero-reference/conflict/child-record usage proof at most 15 minutes old. Never grant Admin or list-all to the service. 29 unit/MCP + 159 emulator + 12 seeded browser checks passed; no records/approvals were created. Latest review: `../plans/B0016-FM-WRITER-REVIEW-2026-10-15.md`.
- **Latest owner correction:** six fabric codes must be `FM-CF003-BK/BL/C1/MT/PE/VL`; shared metal stays `FM-B0016BY00-G`. The prior P-code write plan is superseded and must NOT be enabled. `scripts/preview-b0016-colour-bom.mjs` now prepares the revised FM plan plus privileged projected downstream usage audit. See `../plans/B0016-FM-CODE-MIGRATION-REVIEW-2026-10-14.md`. No code rename, record creation, approval provisioning, rule deployment or price write is authorized; both live gates remain false.
- Colour-BOM update: `src/rangeBomScope.js` is the shared plating/colour predicate used by costing, MRP and stock/lead signals. `RangeForm` preserves explicit `crystal_code`; `RangeCosting` shows colour subtotals and blocks B0016 selling-price calculation/publication. `prepare_mezuzah_colour_bom` is read-only, fixed CF003 codes and exact C1 reuse. `create_mezuzah_colour_bom` is implemented locally: 16 atomic records, UUID/hash retry verification and private expiring admin-approved exact plan. Both Firestore and endpoint write gates remain OFF. Never provision approvals or create records during smoke tests; no screws/prices. Review: `../plans/B0016-COLOUR-BOM-DRY-RUN-2026-10-14.md`.
- The separate `mcp/figurine-range/` server and `/api/mcp-figurine-range` path are restricted to the Crystal Fabric Mezuzah Case B0016. Read its README before touching the manifest, service identity, rules or source data.
- The proposal is one inactive Concept design with six explicit variants; seven `range_components` (shared metal + six colour panels, reusing C1) each reference their preferred supplier quote. The range document holds only BOM references. No B0016 records have been created. Never copy the Corporate Gift BOM shape or its HKD 62 selling price. The Corporate Gift Concept remains unchanged source provenance.
- `B`, `000`, plating `G`, and any missing colour-library codes are review findings, not permission to alter codes or taxonomies. All live writes require a separate owner approval, dedicated modules-empty service identity, idempotent UUID, audit and phase-two write enablement.

Saved catalogue filters use `src/hooks/useCatalogueFilter.js` + `src/catalogueFilter.js` across all four grids. Validate dynamic options only after a successful snapshot; repair obsolete saved choices without discarding valid ones during loading. Customer detail availability uses `src/hooks/useCustomerAvailability.js` → `/api/customer-availability`; server and admin share `src/availability.js`. The server returns only customer-safe quantities/lead times, never the private supply subscription/migration. Release evidence: `../plans/CATALOGUE-FILTER-PERMISSION-FIX-2026-10-15.md`.

### Catalogue — Figurine / Range (Crystocraft's own crystal line)
- Pages: `Range.jsx`, `RangeForm.jsx`, `RangeCosting.jsx`, `RangeComponentForm.jsx`, `CatalogueBand.jsx`
- Logic: `src/rangeCosting.js`, `src/rangeSku.js`, `src/newArrivals.js`, `src/frontPageFeatured.js`, `src/colourPreviewApi.js`
- Collections: `range_products/{id}` (mirrors all `products` subpaths), `range_components/{id}` (+ `supplier_quotes`, `movements`), `range_colour_previews/{id}` (**admin-only**, keeps drafts out of the portal wildcard)
- Spec: `../specs/Range_Colour_Preview_Spec.md`. Note: `production` has **full** figurine access incl. wholesale price + costing (owner's call, V8.12). `blog_links[]` (V8.16, 2026-09-22) — same as Corp Gift's, rendered on `src/customer/FigurineDetail.jsx`.

### Catalogue — product images (upload + card display)
- Downloads: `src/imageDownloadUrl.js` → `/api/download-image` (`netlify/edge-functions/download-image.js`); admin `ImageGallery.jsx`, customer Range `customer/FigurineDetail.jsx`. Before download diagnosis/QA, use [OC image downloads](oc-image-downloads/SKILL.md): safe Unicode headers, explicit named normal-click action, WordPress/Firebase source distinctions, saved-file readback and page retention. `qa/download-image.test.mjs` + `qa/range-download-click.test.mjs` run in `test:product-images` and CI. Historical release: [30 Oct verified customer clicks](../plans/V8.20-RANGE-CUSTOMER-DOWNLOAD-CLICKS.md); lessons L-69–L-71.
- Performance/repair: `src/catalogueImagePolicy.js` (private one-day catalogue upload cache + narrow main-image mirror), `src/catalogueImageMaintenance.js` / `CatalogueImageMaintenance.jsx` (admin preview/apply in Settings → Products → Image Maintenance). Corporate main-image changes are atomic with the gallery; preserve visibility/branding. `cardImageUrl.js` + Netlify allowlist optimise Firebase and Crystocraft WordPress uploads to WebP. Both Figurine grids use `useCataloguePagination.js` (24 cards, filter reset, detail-return restoration); corporate grids already page. Measured diagnosis, scope and QA: `../plans/CATALOGUE-IMAGE-PERFORMANCE-2026-10-14.md`.
- Carousel response (V8.18): `CardImageCarousel.jsx` + `carouselImageLoader.js` warm only adjacent screened thumbnails after the visible photo loads; hover/focus/touch boosts intent, explicit clicks take priority, global limits are 2 background / 4 total requests. Same responsive source candidates for warm and display, bounded metadata cache, data-saver/2G suppress speculation. Decode before swap; keep current image and show status on a cold/failed target; cancelled requests cannot overwrite newer navigation. Shared by all four admin/customer Corp/Figurine grids. Evidence: `../plans/CAROUSEL-RESPONSE-2026-10-15.md`.
- Upload/gallery: `src/components/ImageGallery.jsx` → `src/imageResize.js` (`prepareCatalogueImage`). Corporate and Range uploads retain the original GIF bytes and animation for the hero, cards and downloads. Still images **downscale only** — aspect preserved, nothing cropped to square. An `orientation` field (`square` = ratio 0.85–1.18 / `landscape` / `portrait`) is auto-detected; only consumer is `BlogGenerator.jsx`. Manual crop: `ManualAdjust.jsx` / `src/imageCrop.js`.
- Card display: `src/components/CardImageCarousel.jsx` (grid-card carousel; distinct from `ImageLightbox`). All four card grids (`Products.jsx`, `Range.jsx`, `customer/CorporateShop.jsx`, `customer/FigurineShop.jsx`) use `object-cover` (uniform square crop).
- "Square as standard" is a **content convention, not enforced.** Brand proposal **banner** is NOT a product image — it's `proposal.hero_asset_id` → a `customers/{id}/assets` doc (`src/customerAssets.js`, Storage prefix `customer-assets/…`).
- ⚠️ **Before changing product/card image display, read `MARKETING-WORKFLOW.md` §6.5** — external DeepSeek editorial art (full-bleed, borderless, text-free) must not be square-cropped, letterboxed, or captioned in ways that fight the composition.

### DSH approved product image access — deployed 18 October 2026

`netlify/functions/product-images.js` / `lib/productImages.js` provide read-only
`GET /api/oc/product-images?product_id=...` and five-minute signed byte downloads
at `/api/oc/product-image`. Separate machine token, server-only signing secret,
explicit enable flag default false. Only raw `visibility:public` generic images
from the same product's owned Firebase object prefix; customer branding and
missing visibility are denied. Never use the legacy display fallback or expose
permanent download tokens. No cost, supplier, customer asset, OC/WP write access.
Stable image ID + actual content MD5 is DSH's dedupe key, never a signed URL hash.
Edited/copied images preserve branding and need Public approval again; hero
visibility mirrors edits. Guide/status: `../plans/DSH-PRODUCT-IMAGE-ACCESS-2026-10-18.md`.
Tests `qa/product-images*.mjs`, `npm run test:product-images`, existing Actions
emulator job. App and private read-only credentials deployed with fresh two-role candidate/production gates; no product/image approvals, catalogue writes or WordPress publishing. See the linked release evidence.

### Components & BOM costing
- Pages: `Components.jsx`, `ComponentDetail.jsx`, `ComponentForm.jsx`, `ComponentRequirements.jsx`, `ComponentCodeAudit.jsx`
  - `Components.jsx` tabs: Critical Components (card list + stock), **Price List** (V8.15 — dense sortable table of every `range_components` code's denormalised `unit_cost`/supplier, search + plating/supplier/costed filters + "Copy table" TSV; code → `/components/critical/:id`), Crystal Stock / Packaging Stock / Finished Goods, Crystal Colours, Crystal Costs, Format MOQs, Categories
- Components: `CrystalBomEditor.jsx`, `ComponentLinkPicker.jsx`, `LastActualPaid.jsx`
- Range Edit → Crystal BOM → Mix recipes uses `CrystalRecipePicker.jsx` to search existing Crystal Stock by name, colour, shape, size or code. Recipes still save item codes and quantities only. The manual-code option supports legacy items that are missing from stock.
- On OC Range cards, only colours selected on a variation are shown. For current mix recipes, the swatch uses their Crystal Stock colours when the viewer has Supply access. A neutral segment marks missing colours in a partial recipe, and a labelled assorted swatch marks a missing recipe. Cards still support legacy colour-code lists on older designs.
- Logic: `src/crystalBom.js`, `src/crystalCosting.js`, `src/crystals.js`, `src/crystalColors.js`, `src/componentCategories.js`, `src/criticalComponents.js`, `src/mrp.js`, `src/erpBomCoverage.js`
- Collections: `products/{id}/components/{id}`, `range_components/{id}`, `crystals/{id}`, `packaging/{id}`, `settings` (`crystal_unit_costs`, `component_categories`, `crystal_colors`)

### Suppliers & supplier quotes → see `SOURCING-HUB.md`
- For [original quote files](SOURCING-HUB.md#preserve-original-quote-images), link supplier files and verify downloaded bytes. For a missing versioned browser service, use the [Mac recovery checks](LESSONS-LEARNED.md#recover-a-missing-browser-service-on-eddies-mac).
- Pages: `Suppliers.jsx`, `SupplierDetail.jsx`, `SupplierForm.jsx`, `SupplierQuoteForm.jsx`
- Components: `SupplierCatalogs.jsx`, `SupplierVideos.jsx`, `SupplierAddQuoteModal.jsx`, `UploadQuoteModal.jsx`, `ImageGallery.jsx`
- Logic: `src/domain/supplierContacts.js`, `src/domain/supplierMerge.js`, `src/supplierProvince.js`, `src/constants.js` (`SUPPLIER_CATEGORIES`, `SUPPLIER_PROVINCES`, `isChinaCountry`)
- Edge fns: `process-quote` (AI quote extraction incl. WeChat screenshots), `enhance-image`
- Collections: `suppliers/{id}` (+ `catalogs`, `images`, `videos`), `{path=**}/supplier_quotes` (collection-group). Auth: **staff**.

### Purchase Orders
- Pages: `PurchaseOrders.jsx`, `PurchaseOrderForm.jsx`, `PurchaseOrderDetail.jsx`, `PurchaseOrderPrint.jsx` · Components: `PoReceiveStock.jsx`
- Logic: `src/purchaseOrders.js`, `src/puNumber.js` (allocates `counters/pu_<yy>`), `src/poReceive.js` · Edge fns: `extract-po`
- Collections: `purchase_orders/{id}` (**staff**; snapshots supplier name/code/address), `counters/pu_<yy>` (uniquely production-writable)
- Line `description` is a multi-line `<textarea>` (V8.15) — `\n` is preserved on save and both `PurchaseOrderDetail`/`PurchaseOrderPrint` render it `white-space: pre-line`.
- V8.20 receipt identity: `poReceiptModel.js` clears stale links on code edits,
  preserves custom descriptions, blocks conflicting/ambiguous matches, and
  groups repeated stock targets with source-line traceability. `poReceive.js`
  commits all receipt movements/balances and PO state atomically. Review receipt
  can append verified missing quantities on a full legacy receipt, preserving
  original movements and recording a guarded audit; it refuses unknown,
  partial, changed or over-received baselines. No balance overwrites or blanket
  reversals for correction. See `../plans/V8.20-PO-RECEIPT-FIX.md`.

### Inventory & stock ledger
- Pages: `InventoryStatus.jsx`, `WooStockReconcile.jsx` (`/woo-stock`, admin — Woo catalogue vs Finished Goods) · Components: `InventoryStockTab.jsx`, `StockEditor.jsx`, `StockLedger.jsx`, `ManualAdjust.jsx`, `PoReceiveStock.jsx`, `OrderStockIssue.jsx`, `OrderInventoryIssue.jsx`
- Logic: `src/stockLedger.js`, `src/orderStock.js`, `src/orderStockStatus.js`, `src/inventoryClass.js`, `src/b2cStock.js`, `src/b2cImport.js`, `src/wooCache.js`
- Collections: `crystals`, `packaging`, `b2c_stock`, `range_components` — each with an **append-only `movements/{id}` ledger** (never mutate a balance; write a movement). Spec: `../specs/Inventory_Roadmap_V7.13_Spec.md`. JES stock is stale except crystals.
- **Woo ↔ Finished Goods reconciliation** (Spec Phase 6, 2026-09-02): `b2c_stock` gets an optional one-time manual map to WooCommerce (`woo_sku`/`woo_product_id`/`woo_variation_id`, written by `setWooLink`). Match = manual link first, then exact normalised SKU. Most B2C products are Woo **variable products** with often-blank variation SKUs, so most rows link by hand. Read-only against Woo; FG→Woo push is a later phase (open owner decision).

### OC time policy (Hong Kong)
- All human date/time display uses `src/ocTime.js` (`formatOcDate`, `formatOcTime`, `formatOcDateTime`); business-date defaults, filters and year counters use Hong Kong calendar helpers. Never use device-local calendar getters/formatters or UTC today slices in screens/exports. Date-only values stay on the selected calendar date; timezone-less OC/ERP wall times are interpreted as HKT. Explicit-offset/UTC timestamps remain instants and are stored unchanged. Relative durations and machine ISO timestamps stay timezone-independent. New manual Hong Kong WhatsApp exports parse at UTC+8; no historical backfill. `qa/oc-time-audit.test.mjs` + `qa/whatsapp-import.test.mjs` run via `test:oc-time` in prebuild and GitHub Actions. See `../plans/OC-HONG-KONG-TIME-AUDIT-2026-10-17.md`.

### Client quotes
- Pages: `Quotes.jsx`, `QuoteDetail.jsx`, `QuoteForm.jsx`, `RangeQuoteForm.jsx` · Components: `QuoteProductPicker.jsx`, `QuotePDF.jsx`, `QuoteExport.jsx`, `LineImagePicker.jsx`
- Quote Detail owns navigation, draft actions, export and PI conversion. In `src/components/quotes/`, `QuoteItem`, `ProductImagePicker` and `BankDetailsPicker` feed the draft for Save Changes. `UploadedQuoteDetail` also uses Save Changes. Uploaded drafts and staged files stay in memory until saved or discarded. `commitUploadedQuote` checks the full header, updates editable fields and attachments together and retains removed originals in `removed_attachments` for Restore. Never delete Storage files during removal. Check for unlinked uploads after interrupted saves before considering any cleanup. The initial `UploadQuoteModal` allocates one ID per opening and reuses `quoteAttachment.js` for staged uploads. `createUploadedQuote` commits only after file URLs resolve and accepts an identical retry without overwriting later edits. Keep the modal open to retry. Abandoned uploads may be unlinked. Test with `qa/quote-conversion-ui.test.mjs` and `qa/quote-items-emulator.mjs`. Both editors use `QUOTE_STATUS_OPTIONS` in `src/quotes.js`.
- Quote image picker loads customer assets on first opening Customer brand images. Empty results and errors survive tab switches. Retry after an error or reopen the picker to refresh. Keep results scoped to that customer and picker instance. Regression coverage in `qa/quote-conversion-ui.test.mjs`.
- Logic: `src/quotes.js`, `src/rangeQuote.js` (Crystocraft Range variant choice, safe price snapshot, PI mapping), `src/quoteProductSearch.js` (picker search/exclusion), `src/domain/customer.js` (owns `client_quotes`) · Edge fns: `process-quote`
- Collections: `client_quotes/{id}` (+ `items`) — **quotes module; customer users excluded**. Quote items **snapshot** product data (margin column + per-customer pricing depend on the snapshot — `../plans/PRODUCT-VARIANTS-PLAN.md` §4). `product_collection` disambiguates `products` from `range_products`; old items without it are corporate gifts. Crystocraft Range quote subtitles/picker categories normalize exact legacy catalogue aliases for display; existing snapshots and free text remain unchanged (`rangeQuoteSubtitle` in `src/rangeQuote.js`). Crystocraft Range choices use product + SKU + source variant index as identity because imported SKUs can repeat; indexed quote snapshots exclude their exact variant and legacy SKU-only rows conservatively exclude that SKU. Choices use `ws_price_usd` converted by the quote's USD rate, and never copy wholesale price into internal cost. Missing quantity/price blocks export and PI conversion. Crystocraft Range image uploads are quote-line-only, not writes to the figurine catalogue. Test: `qa/range-quote.test.mjs`, `qa/quote-product-search.test.mjs`, `qa/quote-picker-smoke.mjs`; safe manual browser fixture: `node qa/quote-picker-fixture.mjs`.
- **[Explicit quotation save and local recovery](../plans/V8.20-QUOTE-EXPLICIT-SAVE.md).** Built quotations use `useQuoteDraft`, `QuoteSaveBar` and `quoteDocument.js`. Keep changes local through Save Changes, including the Show total setting. Do not invoke the older immediate line writers from the editor. Keep approved rates, bank snapshots and order conversion metadata intact. Uploaded documents and file transport are separate.
- **[Duplicate Quotation recovery](../plans/V8.20-DUPLICATE-QUOTATION-FIX.md).** Built quotes use a server transaction for the whole copy. Preserve the same request identity on Check copy and Retry copy. A new deliberate duplicate uses a new identity. Keep the source fingerprint and order consistent across browser and server.
- **Set variations.** Keep the base publish guard. Use the saved draft, exact pinned supplier quotes, `setPublicationPreview` and the server transaction for the entire matrix. Check both an unreviewed estimate and an outdated approval. For published sets, use `setChoices` and preserve the option key, per-set unit, cost steps and quoted prices. Test the same product twice with different sets, then verify the intended tier and total in the PI handoff. See [set verification](../plans/V8.20-CORPORATE-SET-COSTING.md#local-verification-and-release).
- **Corporate Gift quotation prices.** For new lines, `standardQuoteTiers` uses the last verified Automatic (standard markup) or Fixed publication. Only older products without publication metadata fall back to editable selling tiers. Manual pricing remains available. Keep saved selling prices, cost snapshots and quote rates intact. Single and paired versions use the same `captureCostBreaks` and `tierCost` calculations. An incomplete single-product BOM leaves margin unavailable.
- **Drafts and release checks.** `src/quoteGiftPricing.js` permits incomplete drafts. PDF and Excel require a positive quantity and a price that displays above zero on every Corporate Gift tier and option. Conversion checks the first tier of each included line and rechecks the edited PI on the server. Keep unselected options out of the PI. Regression coverage includes `qa/quote-items-emulator.mjs`, `qa/quote-conversion-emulator.mjs` and `qa/quote-conversion-browser.mjs` with fictional records.
- **Staff quotation totals.** `quoteTierTotals` in `src/quotes.js` compares the same tier position across products. Use “each” only for matching quantities and units, combine differing quantities of the same unit, and flag mixed units or partial tiers. The optional PDF amount uses only each line’s first tier. For narrow pricing tables, keep one set of editable fields and check the width of the individual cells, including costs and subtotals. See `qa/quote-tier-totals.test.mjs` and `qa/quote-conversion-browser.mjs`.
- **Corporate Gift colours in quotations and PIs.** See the [two-colour pencil case example and PI workflow](../plans/V8.20-QUOTE-COLOUR-VARIATIONS-RELEASE.md#quoting-two-colours-of-one-product). If a saved product disappears from **+ Add Products**, `filterQuoteChoices` excludes its key before matching search text. Use **+ Add variation** below the category and cost on its existing line. Preserve ordinary retry protection. `editGiftLines` stages the two `gift_variation` labels and copied prices. Save Changes commits both lines and the count together. Keep the same draft line ID on retry. `quoteLineName` in `src/giftVariations.js` supplies the PDF, Excel and PI description. Each line has independent tiers, remarks and image selection. Check copied details for the new colour before issuing. PI-only additions use editable descriptions and `src/giftOrderVariation.js` with a fresh line number and no copied document ID. Save the order normally. No product changes, backfill or rules changes. Tests cover competing edits and retries in `qa/quote-items-emulator.mjs`, conversion in `qa/quote-conversion-ui.test.mjs` and both document export suites.
- `QuoteForm.jsx` customer chooser mirrors the CRM's B2B `CRM_CATEGORIES` vs B2C `RETAIL_TAG` views, with searchable names/contacts and an All escape hatch for unclassified records. The groups can overlap; changing the view must preserve an already selected customer and URL-prefilled `customer_id`. Browser regression: `qa/quote-customer-smoke.mjs`.

### Shipments / Proforma Invoice / packing / UC registry
- Pages: `ShipmentForm.jsx`, `Shipping.jsx` (Orders, Requirements and Logistics tabs), `ProformaInvoicePrint.jsx`, `PackingListEditor.jsx`, `PackingListPrint.jsx`, `UcRegistry.jsx`
- Logic: `src/shipping.js` (`normLine` — **strict whitelist**), `src/packing.js`, `src/mrp.js`, `src/ucRegistry.js`, `src/soNumber.js`, `src/pdfFilename.js` · Edge fns: `extract-pi`, `uc`
- Allocator execution grants: `erp-sync/app_sales_invoice.sql`, narrow `erp-sync/migrations/20261107180016_harden_sales_invoice_execute.sql`; real PostgreSQL fixture `qa/invoice-allocator-permissions.test.mjs`. [SH-05A scope and SQL-only release](../plans/V8.20-INVOICE-ALLOCATOR-PERMISSIONS.md); durable intent/recovery remains separate.
- Presentation: `components/shipping/ShipmentReconciliation.jsx` owns ERP comparison and the stock badge, with existing callback/domain helper contracts. ShipmentForm retains all state, reads, adoption, warnings, calculations and writes. `test:shipment-display` covers the views; [scope/release](../plans/V8.20-SHIPMENT-DISPLAY-CLEANUP.md).
- Page header/navigation: `components/shipping/ShipmentPageHeader.jsx` owns controlled title/help/back-link, print/invoice/Raise controls, feedback and tabs. ShipmentForm keeps state, allocation/saves, route guards and actual tab content. Ten component/Router regressions run in test:shipment-display; [scope/release](../plans/V8.20-SHIPMENT-NAVIGATION-CLEANUP.md).
- Health/ownership checkpoint (6 November, review only): [assessment and prioritized plan](../plans/V8.20-SHIPPING-HEALTH-OWNERSHIP-REVIEW-2026-11-06.md). Existing 149 Shipping cases pass, but fictional interleave/recovery cases expose PI file/result/ERP identity, customer accounting-payable output, incomplete financial Re-sync, direct-SI recovery and quote/Create lifecycle gaps. These predate the recent extractions. Pause further presentation cleanup for separately authorized correctness work; no fix, live data repair or deployment is implied by the review.
- Subsequent authorized PI correction: [SH-01/02 source/ERP ownership](../plans/V8.20-SHIPPING-PI-OWNERSHIP-FIX.md). The `useShipmentPiImport` hook owns the committed file, extraction and ERP comparison lifecycles. ShipmentForm applies parsed fields and lines, and owns draft state and creation. Failed replacements keep the prior draft/source. Stale responses cannot clear a newer busy state or supply lines. ShipmentPiUpload renders the controlled status and filename. Real-form fictional tests run in test:shipment-display, prebuild and GitHub.
- ERP unit adoption: the sales-order comparison view omits units. `adoptErpLineUnits` prefers an explicit ERP row unit when available, then a matching current draft unit. Repeated codes require a one-to-one exact quantity and price match. Remaining lines use the same `pcs` default as `normLine` and are listed for review. Fictional `test:shipment-display` fixtures check the saved snapshot, reopened editor, PI/SI print tables and downloaded Excel values. [Release evidence](../plans/V8.20-SHIPPING-ERP-UNIT-RELEASE.md).
- Invoice retry/recovery (SH-05B, released): `ShipmentInvoiceRecovery.jsx` presents saved status/Resume, explicit split/reissue and reference/follow-up review. Node `/api/invoice-allocation` owns durable Firestore claims and service-only SQL receipts/linking/follow-ups. The original core is private and legacy UC/RPC allocation fails closed. Root reference revisions/private child rules reject stale saves and customer access. No unique order_id or historical deduplication. [Contract, migration, tests and release](../plans/V8.20-INVOICE-RETRY-RECOVERY.md).
- Quote initialization (SH-06): ShipmentForm owns Loading/Error/Retry and applies quote header/items together after startup reads before enabling the form. Route-keyed cleanup discards abandoned reads; first-tier/default/validation ownership stays in rangeQuote.js. Permanent actual-form tests extend test:shipment-display. [Scope and release state](../plans/V8.20-QUOTE-INITIALIZATION-FIX.md); conversion re-entry/backlinks remain SH-08.
- Manual/PI, Duplicate Order and Direct Invoice recovery (SH-07, released `443173e`): Direct Invoice binds the saved order to its first invoice operation and reuses the existing allocator. [Direct Invoice contract](../plans/V8.20-INITIAL-DIRECT-INVOICE-RECOVERY.md). the Shipping request endpoint owns the order snapshot and atomic order/SO commit. Duplicate Order also uses an operator/source pointer and an atomic UC receipt in PostgreSQL. [Manual and PI contract](../plans/V8.20-MANUAL-ORDER-PI-RECOVERY.md) · [Duplicate Order contract and migration](../plans/V8.20-DUPLICATE-ORDER-RECOVERY.md).
- New-order draft conflicts return a specific code from immutable request preparation. `NewShipmentEntry` keeps the losing draft in the tab and opens it in one separate request on explicit action. Create still requires submission. Clear prior SO/PI/UC/SI references in the separate draft. A reloaded PI draft requires the original file name and bytes before Create. [Review and acceptance plan](../plans/V8.20-ORDER-CREATION-RECOVERY-REVIEW.md).
- Saved Shipping requests whose linked order was removed or replaced show **Needs review** in the list and detail. The request repository derives the state from the saved order identity at read time. Commit replay stops before allocation or writes. No receipt migration is required.
- `useShipmentOrderRequest` owns client-side saved request loading, submission, retry, original PI selection, and conflict draft recovery. `NewShipmentEntry` owns route identity, navigation and rendering. `ShipmentForm` retains editing and validation. The existing request and invoice endpoints own persistence and allocation.
- Conversion recovery (SH-08, released dd053d7): `quote-order-conversion.js` and its model/repository/handler own private `client_quotes/{id}/order_conversions`, stable per-intent IDs and atomic SO/order/lines/receipt/link. ShipmentForm retains draft/init/navigation; `QuoteOrderRecovery` presents history/Resume/explicit additional orders; QuoteDetail strips conversion ownership on Duplicate. `shippingModel.js` / `soNumberModel.js` are pure browser/server contracts. Source validation blocks new Create, never saved recovery. No quote uniqueness/backfill. `test:quote-conversion` and actual SDK emulator cases join required CI. [Migration, verification and release state](../plans/V8.20-QUOTE-ORDER-CONVERSION-RECOVERY.md). Old source-less tabs require refresh; the complementary SH-07 request protocol is now released.
- Saved-order header mapping: `shipping.orderEditFields(order, blankDestination)` preserves the existing editable whitelist and legacy/PI/Woo fallbacks. ShipmentForm supplies destination defaults and owns guarded reads, source/line state, Retry and atomic-save sequencing. `qa/shipment-header-fields.test.mjs` joins real-form lifecycle/save tests in test:shipment-display. [Scope/release](../plans/V8.20-SHIPMENT-HEADER-MAPPING-CLEANUP.md).
- Document References: `components/shipping/ShipmentDocumentReferences.jsx` owns controlled references/revision/source-link markup. Allocation/revision callbacks, invoice ref/focus, state and all writes stay in ShipmentForm. Nineteen real-page cases extend test:shipment-display; [scope/release](../plans/V8.20-SHIPMENT-REFERENCES-CLEANUP.md). Existing WooCommerce total/HKD-payout whitelist gaps are separate TECH-DEBT.
- Woo metadata: [separate repair/read-only review](../plans/V8.20-WOO-INVOICE-DATA-FIX.md) preserves saved checkout total in ShipmentForm and recorded HKD payout in shipping.normOrder. Unknown total skips registry fill after allocation; zero stays valid. No inferred FX/backfill or allocator/backend/rules/manual-deposit changes. test:shipment-display includes 38 reference/Woo plus 13 display cases.
- Component reserve panel (`OrderStockIssue.jsx` → `orderStock.js` → `mrp.computeRequirements`): a figurine line explodes via its Range BOM; a line whose `item_code` is itself a `range_components` code reserves that component 1:1 × qty (V8.15, **L-19**). A figurine line with no Range match / no BOM is a visible gap, never a silent drop.
- A reserved (pre-production-in) line's qty is editable inline on all three panels (Component / Crystal / Packaging) — `adjustReservedLine` (`orderStock.js`) posts the reserve/release delta and rewrites the stored line; `EditableQty.jsx` is the cell (V8.15, `../plans/RESERVE-QTY-EDIT-AUDIT.md`).
- V8.20 released 29 Oct 2026 (`b840a711`): reserved Crystal/Packaging panels also expose
  Add to reservation. Shared `addReservedLine` atomically appends the row and
  reserve movement/balance, preserves existing lines, excludes duplicate targets
  and uses a per-class `*_lines_add_sequence` counter. Legacy unfinished additions
  require review. See `../plans/V8.20-RESERVATION-ADD-ITEM-FIX.md`.
- Collections: `orders/{id}`, `packing_lists/{id}`, `uc_invoices/{id}`, `counters/uc_<yy>`+`so_<yy>`. An invoice needs a **UC number, not an SO**; "PI"=JES **SO**, "invoice"=**SI** (`CLAUDE.md`). Quote→PI conversion uses `quoteItemToOrderLine`: explicit Crystocraft Range items become `range` with their SKU and `range_products` ref; corporate and legacy lines become `corp_gift` with `products` ref; custom items stay `ad_hoc`.

### Sales invoices & credit notes
- Pages: `SalesInvoices.jsx`, `SalesInvoicePrint.jsx`, `CreditNotes.jsx`, `CreditNoteForm.jsx`, `CreditNotePrint.jsx`
- Customer invoice payable (SH-03): [released correction and evidence](../plans/V8.20-CUSTOMER-INVOICE-PAYABLE-FIX.md). CustomerInvoicePrint uses the existing invoicePaymentTotals independently of deposit visibility for PDF/Excel Amount Payable and PDF words. Deposit/outstanding stay hidden when no positive deposit; explicit Accounting Total zero stays valid. Internal adjustment reasons/costs remain excluded. Permanent real-component/actual-Excel matrix runs in test:invoice-units/prebuild/product-search. Released as 96ba538 after both jobs and fresh candidate/production roles plus fictional saved exports; no allocation, stored financial value, rule or schema change.
- SI allocation recovery (SH-05): [7 November read-only deployed review and plan](../plans/V8.20-INVOICE-ALLOCATION-RECOVERY-REVIEW.md). Live allocator has no retry identity and retains PUBLIC EXECUTE despite named-role revokes. No numbers, grants or records changed. Prioritize separately reviewed service-only execution hardening, then durable per-intent retry/reference recovery. Preserve intentional split/reissued invoices; never infer one invoice per order or invoke the production allocator for QA.
- Financial Re-sync (SH-04): [correction and release state](../plans/V8.20-INVOICE-RECONCILIATION-FIX.md). `shipping.js` shares normal/saved financial projection; `invoiceReconciliation.js` compares original `_raw` source facts and reads fresh server sources, with review guards for unknown/ambiguous amounts, malformed identity/date and conflicting order ownership. Strict recovery clients require complete targeted UC list reads and acknowledged upsert/readback. SalesInvoices owns pending/partial failure/Retry; original best-effort clients and display normalization stay intact. Unit/integration fixtures run in prebuild/product-search; real-SDK offline cases run in customer-merge-emulator. No source-order/allocation/cash/historical write or customer export change is implied.
- Optional invoice deposit (V8.20, 30 Oct): `ShipmentForm.jsx` saves `orders.deposit_paid` (number/null), whitelisted in `shipping.normOrder`. `invoicePayments.js` derives outstanding from Accounting Total when present, otherwise the calculated invoice total. It never reduces invoice/PBIS sales value or posts a cash/UC-ledger receipt. Positive deposits add deduction/outstanding rows to admin/customer sales-invoice print and Excel output, including outstanding amount in words; blank/zero output and proformas are unchanged. Shared validation rejects invalid/negative/excessive amounts. `qa/invoice-units.test.mjs` covers save/reopen/clear and PDF-component/Excel parity. See `../plans/V8.20-INVOICE-DEPOSIT.md` for implementation/release state.
- Logic: `src/creditNotes.js`, `src/domain/salesInvoiceHistory.js` · Edge fns: `credit-note` (posted fact in Supabase `app_credit_note`)
- Collections: `credit_notes/{id}` (working doc, **admin-only**). Accounting is **not in JES** — books in PBIS on Cindy's machine; never take an FX rate from JES.

### CRM — Customers → see `ARCHITECTURE-RULES.md` §Data-lifecycles
- Maintenance ownership: [MAINTENANCE-MAP.md](../reference/MAINTENANCE-MAP.md#crm-component-ownership--first-cleanup-batch). `src/components/crm/` owns `CustomerCollapsible`, `BrandProposalCard`, `ProductDesignConceptsCard`, `MergeCustomerModal` and `InvitePricingDialog`; `CustomerDetail` keeps its page subscriptions, linked histories and save/invitation handlers. Component bodies, props and state behaviour are unchanged by extraction.
- **Customer summary previews (2026-10-18; task-first update 2026-10-20):** `CustomerWorkspace` receives `collapseSummary` on both Dashboard and Customer Detail. The shared `SummaryText` also previews individual email, WhatsApp and Alibaba summary/recent-activity text. Dashboard cards lead with To-do, then separate reference notes, then a labelled quiet Email & conversation summary panel with a 200-character preview and Read full summary. Other saved digests keep approximately 500 characters with accessible Show more / Show less; changing summary text or conversation window resets expansion. Full text is already loaded: toggling makes no AI/network request or data write. Tasks/notes and open commitments stay visible. Collapsing returns the shortened paragraph into view instead of leaving the reader below the card. Standalone summary toggles have 44px tap targets and visible keyboard focus; long references and customer names wrap without widening the page. Customer card headers wrap actions onto another row. Covered by `qa/customer-workspace.test.mjs`; repeatable actual-page + Layout phone-width browser checks: `node qa/summary-mobile-preview.mjs`, open `/audit` and Run mobile regression checks (320/375/414px, fictional reads, writers blocked).
- **Dashboard controls (2026-10-17):** Choosing a customer pins their workspace and Add task / Add note controls immediately below the picker, even outside customer-type filters, with no duplicate card. Default view is Customer to-do list; customers with unfinished tasks, including undated/Waiting work, precede summary-only context. Summary settings (period and Update AI summaries) starts collapsed after the customer picker; Pipeline appears only after clicking its figure (and disappears on Back/toggle). Conversation window selects saved 14/30/90/180/365-day summaries, not tasks or tile counts. Saved data updates automatically through listeners; there is no global partial-refresh button. Explicit **Update AI summaries** rebuilds the selected cache from already-synced conversations, without syncing inboxes or staging Pipeline suggestions. Pipeline has its own saved-summary window and explicit suggestion action. Regression: `qa/customer-pipeline.test.mjs`; cross-page sync: `qa/customer-workspace-sync-emulator.mjs` mounts the real Dashboard and CustomerDetail against local Firestore, runs via `npm run test:workspace-sync` in the existing GitHub Actions emulator job (20 real-page cases plus eleven Follow-ups Due cases repeated in UTC/Sydney/Los Angeles). Follow-ups Due counts unfinished tasks due on or before today in Hong Kong, including Waiting and legacy follow-ups; notes, future/undated and completed work are excluded. The tile and drilldown share that filtered count and separately show Overdue and Today totals and task groups. A shared `useOcToday` clock updates counts, groups, task labels and ordering at Hong Kong midnight (UTC+8, independent of device timezone/DST), on focus/pageshow/visibility return, and within a minute of a foreground system clock change; it neither refreshes the page nor fetches/saves data; Dashboard date and sidebar build time explicitly use Hong Kong time. Fictional preview: `qa/dashboard-summary-preview.mjs` (add `--midnight` for the rollover fixture).
- **Dashboard summary update status (2026-10-25):** `useSummaryUpdate` owns a tab-wide `createSummaryUpdateStore` outside page lifecycle. In-app navigation/remount retains busy state, source period, progress and errors. Both the collapsed Summary settings label and the status paragraph show Updating; Update and the period selector stay disabled. A shared in-flight promise prevents duplicate starts even before React renders, across periods. Completion uses the existing saved-cache listener; failures retain the previous cache and remain visible on return, with retry unlocked. This is in-tab state only, not a durable/background server job: reload/closing the tab can still interrupt generation and does not leave a stale running flag. The workspace emulator fixture retains this real hook/store and blocks only its AI boundary; new default hooks require an explicit fixture decision rather than a null stub. Pure tests `qa/summary-update.test.mjs` run in prebuild; actual Dashboard + Layout navigation/failure/retry/phone checks: `node qa/summary-update-navigation.mjs` (fictional Firebase/AI boundaries, no live writes).
- **Summary periods (2026-10-17):** Dashboard and Customer Detail share 14/30/90/180/365-day choices and independent caches, with fuller factual summaries on refresh. `src/customerSummary.js`, `useSummaryPeriod`, `weeklySummary.js`, edge `weekly-digest` / `lib/weeklyDigest.js`; bounded batches cover all customers, validated complete output only, previous cache survives errors. The 18 October local fix bounds requests to three customers / 24,000 source characters, splits recoverable incomplete batches, distinguishes provider failures, and assembles importer history pages before date filtering. Longer periods are rolling 180/365 days. See `../plans/CUSTOMER-SUMMARY-RELIABILITY-2026-10-18.md`; released as `4cbaddf0`, preview/production two-role verification in `../plans/SUMMARY-RELEASE-2026-10-18.md`.
- **Customer Pipeline (2026-10-17):** `CustomerPipeline.jsx`, `src/customerPipeline.js`, `src/domain/customerPipeline.js`, edge `pipeline-suggestions`. One customer per human-confirmed position; AI proposals never change the count until confirmed. Repeat requests survive order confirmation and summary age-out. Customer `sales_pipeline` + immutable `pipeline_history`. Dashboard tile details replace general summaries immediately under the figures. Guide: `../plans/CUSTOMER-PIPELINE-2026-10-17.md`; tests: `qa/customer-pipeline*.mjs`.
- **Customer Summary & To-do (17 October 2026):** `CustomerWorkspace.jsx`, `customerWorkItems.js` and `domain/customerWorkItems.js` unify dashboard/customer tasks and notes; existing dated enquiries are carried as projections with preserved history. Customer merges now use the admin-only `/api/customer-merge` server transfer; see `../plans/CUSTOMER-MERGE-WORKSPACE-2026-10-17.md`. Internal `customers/{id}/work_items` uses the customers capability. See `../plans/CUSTOMER-SUMMARY-TODO-2026-10-17.md`.
- Pages: `Customers.jsx`, `CustomerDetail.jsx`, `CustomerBrand.jsx` (V8.14 — the `/customers/:id/brand` page; Brand Gallery + Proposal editors moved off Customer Detail, which now shows the `BrandProposalCard` summary), `CustomerForm.jsx`, `CustomerAccounts.jsx`, `AccountEdit.jsx`, `Enquiries.jsx`, `EnquiryForm.jsx`
- Components: `CustomerBrandGallery.jsx`, `ProposalEditor.jsx` (both rendered by `CustomerBrand.jsx`), `BrandProposalPDF.jsx`, `ContactPicker.jsx`
- Logic: `src/domain/customer.js` (biggest module), `src/domain/interactionLog.js`, `src/customerAssets.js`, `src/customerProposal.js`, `src/sensitiveImages.js`
- Internal Business Cards & Customer Files: `components/crm/CustomerFiles.jsx`, `CustomerFileDialog.jsx`, `CustomerFilePreview.jsx`; `src/customerFiles.js`, `customerFilesModel.js`, `customerFilePreview.js`; Node `/api/customer-files` with `lib/customerFiles.js` and `customerFileObjects.js`. Dedicated `customers/{id}/files`, tokenless private `customer-files/` originals/derivatives, backend-only validated writes and per-request admin/CRM-staff reads. Never put these in Brand Assets/Product Gallery or send them to a public viewer. Saved contact IDs only; no contact/marketing/OCR side effects. Merge preserves files/contact links/storage provenance. [Local implementation, worked-case proof and pending approval](../plans/V8.20-CUSTOMER-FILES.md).
- Edge fns: `compose-message`, `refresh-email-summary`, `discuss-customer-email`, `route-email-question`, `compose-email-answer`, `customer-order-history`
- Collections: `customers/{id}` (+ `enquiries`=Interaction Log, `email_threads`, `whatsapp_threads`, `alibaba_threads`, `files`, `assets`, `proposal/current`) — internal CRM access is admin or staff with `customers`; the existing linked-customer exceptions apply only to eligible assets/published proposals, never files. Brand spec: `../specs/Customer_Brand_Gallery_Spec.md`; files: `../plans/V8.20-CUSTOMER-FILES.md`.

- **Released B2B dashboard workbench (10 November, `e5d71ac`):** `Dashboard.jsx`,
  `components/dashboard/WorkbenchTasks` / `WorkbenchCustomerDialog`, pure
  `dashboardWorkbench.js`, atomic `domain/customerWorkActivation` and explicit
  `customerWorkStages`; `customerActivityApi` → Node `/api/customer-workbench`.
  All open tasks first, B2B-only scope, parallel three-stage work, independent
  30/60/90/180/365 contact review, hidden summaries/notes, explicit quiet90 existing-
  customer targeting without changing cooldowns or send review. Preserve existing
  reviewed pipeline/history, stable retries and unsaved drafts. Optional field and
  no-bulk-migration contract: `../plans/V8.20-DASHBOARD-WORKBENCH-AUDIT.md`.

- **Dashboard UI polish (released 10 November):** shared OC
  label/tag/badge/card classes; 20px completion mark inside a 44px target;
  grid-based filters/rows, scoped 16px mobile inputs and sticky dialog Close.
  `qa/dashboard-workbench-browser.mjs` uses the real Layout; its UI-case helper
  covers seven viewports, long content, keyboard and touch. Scope/evidence:
  `../plans/V8.20-DASHBOARD-UI-POLISH.md`. Business logic and release gates remain.

- **Stage-colour / manual Exploration follow-up (released 10 November):**
  shared WorkStageBadge renders purple/amber/green existing status variants in
  rows and the customer dialog. Work stages sits below tasks outside accordions.
  Exploration stays operator-selected for discussion before quotation/PI for that
  project; recent contact/tasks do not assign it. Projection and revision-checked
  stage persistence remain unchanged. `../plans/V8.20-DASHBOARD-STAGE-COLOURS.md`.

### CRM — Marketing contacts, campaigns, Daily Drafts → see `MARKETING-WORKFLOW.md`
- Lead viewers: `components/crm/ContactEmailThreads.jsx`, `ContactWhatsAppThreads.jsx`, `ContactAlibabaThreads.jsx`, `ContactInteractionLog.jsx`. `MarketingContactDetail` imports them directly; `MarketingContacts` retains compatibility named exports. Lead/customer semantics remain distinct. `qa/crm-components.test.mjs` exercises the real components through fictional boundaries in `test:customer-workspace` (prebuild and GitHub).
- Pages: `Marketing.jsx` (tabs), `src/marketing/DailyDrafts.jsx`, `MarketingContacts.jsx`, `MarketingContactDetail.jsx`, `Campaigns.jsx`, `BlogGenerator.jsx`
- Logic: `src/domain/marketingContact.js`, `src/marketingTagCleanup.js` (bounded tag context + deterministic review decisions), `src/marketingTagJevApi.js`, `src/domain/campaigns.js`, `src/domain/outreachDrafts.js`, `src/domain/draftMemoryRules.js`, `src/domain/outreachTopicTemplates.js`, `src/outreachApi.js`, `src/campaignApi.js`
- Edge fns: `jev-marketing-tags` (JEV → DeepSeek → JEV review cascade; read-only), `draft-outreach-topic`, `discuss-outreach-draft`, `generate-outreach-drafts`, `send-personal-email`, `send-campaign`, `generate-blog`, `publish-to-wordpress`, `subscribe`, `unsubscribe`, `suggest-tag-merges`, `resend-webhook`
- Collections: `marketing_contacts/{id}` (+ same thread subcollections as customers), `audit_logs` (`kind:'marketing_tag_cleanup'` append-only backups for explicitly approved tag writes), `marketing_campaigns`, `campaign_templates`, `outreach_drafts`, `draft_memory_rules`, `outreach_topic_templates`. Three sending identities — do not merge (`email-senders` memory). The tag-review queue defaults every row to skip; model output never writes.
- ⚠️ **Before changing the Blog UI, `publish-to-wordpress.js`, or any SEO/image surface, read `MARKETING-WORKFLOW.md` §6** — the external DeepSeek SEO/Artgen engine's rules (Product Truth, locked art styles, WPML/Elementor/redirect publishing contract) live there; the OC is their custodian and can't see them from its own code.

### Message ingestion & AI summaries (email / WhatsApp / Alibaba) → see `SOURCING-HUB.md` §Comms-capture
- Pages: `WhatsAppImport.jsx` · Components: `WhatsAppAttachment.jsx`
- Logic: `src/domain/whatsappImport.js`, `src/lib/usePersistentState.js`, `src/emailSummaryApi.js`, `src/whatsappSummaryApi.js`, `src/alibabaSummaryApi.js`, `src/domain/phoneCountry.js`
- Pipeline: `email-sync/` (`sync.py` live IMAP + `archive_import.py` PST/mbox backfill) share `common.py`; `match_entity` → `customers`/`marketing_contacts` by exact email then non-freemail domain; **unmatched dropped**; written as `email_threads` docs.
- Edge fns: `refresh-email-summary`, `refresh-whatsapp-summary`, `refresh-alibaba-summary`, `transcribe-whatsapp-audio`
- **WhatsApp archive auto-import** (V8.17, 2026-10-03; inbox added 2026-10-11) — there is no WhatsApp API; the owner manually "Export Chat" `.zip`s into `~/Whatsapp Archives/{Business,Personal}/`, and **the folder IS the account**. Account is a source label: normally one subthread is shown, while genuine exports for the same customer in both folders remain two labelled Personal/Business subthreads. A mapping must agree with its folder or import fails with `ARCHIVE_ACCOUNT_MISMATCH`; never create a second thread from stale account metadata. A daily launchd job (`scripts/whatsapp-sync.sh`, 03:00) runs `scripts/import-whatsapp-archives.mjs` (text-first) then `scripts/upload-whatsapp-media.mjs` (attachments). **Matching is owner-confirmed and never auto-guessed** — legacy entries in `scripts/whatsapp-import-manifest.json` still work; an unknown file is written to `whatsapp_archive_inbox` and remains skipped until the owner approves a customer, lead, or group destination on `/customers/whatsapp-import` → **Archive inbox**. Decisions in `whatsapp_archive_mappings` are keyed by `account × filename`. A **group** (`type:'group'` + `groupName`) has many senders and no single person, so it is keyed `account × group-name`, linked to a company, `contact_id:null`. Thread identity is `{account}__{contactId}` folded into the doc id. Re-imports update in place (mtime+size skip, `scripts/.whatsapp-sync-state.json`); a migrated legacy thread leaves a `migrated_to` tombstone that **every** reader must filter. A thread whose `messages[]` would exceed Firestore's 1 MiB cap spills its attachment URLs to `whatsapp_threads/{id}/media/urls` (**L-38**, read back by `CustomerDetail.jsx`). Plan: `../plans/WHATSAPP-ARCHIVE-IMPORT-PLAN.md`. Tests: `qa/whatsapp-import.test.mjs` (68 unit), `qa/whatsapp-import-smoke.mjs` (9 browser assertions).
- **Dashboard "This Month" digest** (`src/domain/weeklySummary.js`) — a per-customer AI digest of the last 30 days across the CRM Interaction Log + ingested email + **WhatsApp** (WhatsApp and Alibaba were deliberately excluded until 2026-10-03 because they weren't "kept current"; the auto-import above removed that reason). On-demand from Dashboard’s **Update AI summaries** action; 30-day results are cached in `dashboard_cache/weekly_summary`, with separate 14/90/180/365-day caches. It reads ingested messages only, not external inboxes.

### Customer Portal, invitations, auth → see `ARCHITECTURE-RULES.md` §RBAC
- New application alerts (released 9 November 2026): both self-application actions in `portal-invite.js` queue a fixed-recipient owner notice. `portal-access-alert-retry.js` recovers due sends. Portal exposes the pending count and review queue to admins. [Contract and verification](../plans/V8.20-PORTAL-ACCESS-ALERTS.md).
- Pending-applicant follow-up (V8.20, released 1 Nov 2026 Sydney): `AccountEdit` → `PortalAccountFollowup.jsx` / `portalFollowup.js` and five admin-only `/api/portal-invite` actions in `lib/portalAccountFollowup.js`. Editable saved draft, explicit send, waiting/manual information-received and application-keyed history; approval/pricing/customer-link controls remain separate. Private `portal_account_followups/{uid}` + immutable-payload message attempts use revision/lease/provider idempotency recovery, never self-readable `users` fields or automatic CRM creation. No rules changes. Both exact-SHA GitHub jobs and fresh candidate/production roles passed; live QA opened/edited/discarded an unsent draft only. [Implementation and release evidence](../plans/V8.20-PORTAL-APPLICATION-FOLLOWUP.md).
- Pages: `Portal.jsx`, `PortalInvitations.jsx`, `PortalLogins.jsx`, `InvitationClaim.jsx`, `Login.jsx`, `SetPassword.jsx`, `AccountEdit.jsx` (per-account pricing/role editor)
- Logic: `src/portalInviteApi.js`, `src/authActivity.js`, `src/gaPortalActivityApi.js`, `src/hooks/useAuthState.js`, `src/hooks/useProfile.js`
- Edge/Node fns: `netlify/functions/portal-invite.js` (Node, Admin SDK, `jose` 5.9.6 — actions incl. public `request_password_reset`, `claim_invitation`), `swatch-library`, `ga-portal-activity`
- Collections: `users/{uid}`, `portal_invitations/{id}` (browser read-only), `favourites/{uid}`. GA4 per-account traffic via `app_uid` (details in `MARKETING-WORKFLOW.md`/`LESSONS-LEARNED.md`).
- **Admin-created invitations auto-approve at claim time** (2026-09-24, owner
  request) — `CustomerDetail.jsx`'s "Invite to portal" opens
  `InvitePricingDialog` first (base currency, fixed fx rate, WS %, corp
  markup override — same fields/defaults as `AccountEdit.jsx`'s "Pricing"
  card) so pricing is set *before* the invite goes out, since there's no
  longer a manual "Approve" click for an admin invitation to catch it at.
  `createInvitation` stores that as `pricing` on the `portal_invitations`
  doc. Manual approval and admin-invited claims share `stageApproval()` in
  `netlify/functions/lib/portalApproval.js`. The transaction saves the
  account, private markup, invitation decision and audit entry together.
  Email delivery and explicit resends run after that commit. Admin-invited
  claims still auto-approve at claim time. Self-serve applications (`source:'self'`, no customer
  link yet) are untouched and still need a human's manual Approve.
  Re-inviting an already-`pending` contact updates that invitation's
  pricing instead of silently no-op'ing (see L-30/L-31).
- **Login activity** (`PortalLogins.jsx`): `authActivity.js` `stampLogin()` writes `users/{uid}.last_login_at`/`login_count` once per fresh/restored auth transition. `useAuthState` owns the recorder across routes. Start it in AppRoutes only after a server-confirmed profile, including pending/suspended accounts. Writing earlier sets `hasPendingWrites` and blocks login verification. Use a direct transaction (no extra read on success) so rapid reloads cannot replay a persisted increment. Only on ambiguous retry, check the previously verified counter before incrementing. Keep the public InvitationClaim exception (no profile listener), token and retry user identity checks, and never relax either snapshot metadata guard. V8.15 (L-18) — it now `await`s `getIdToken()` + retries once, and `firestore.rules` has a `affectedKeys().hasOnly([...])` self-update clause for it, after 26/43 customer stamps had been failing silently.
- **Dead setup/reset link** (`SetPassword.jsx`): the "This link isn't available" screen carries an inline **"Send me a new link"** (fires `request_password_reset`) — Firebase caps these oobCodes at ~1h and admin `resend_invitation` is blocked once claimed, so a dead link must self-recover.

### Storefront / wholesale shop UI (`src/customer/*`) → see `UI-POLISH.md`
- [Portal Updates](../plans/OC-PORTAL-UPDATES.md) uses `PortalUpdates.jsx` and `portalUpdateState.js` for manual pinned headline navigation, the full updates drawer, unread count and Hong Kong expiry. Marketing editors manage `portal_updates` through `PortalUpdatesAdmin.jsx`. The position counts active pins while the bell includes unpinned notices.
- Shell: `Storefront.jsx` (routes), `CustomerLayout.jsx` (nav/footer), `store.jsx` (`CartProvider`/`FavouritesProvider` — enquiry cart in localStorage, favourites in `favourites/{uid}`).
- Pages: `HomePage.jsx` (+ `homepageContent.js`), `FigurineShop.jsx`/`FigurineDetail.jsx`, `CorporateShop.jsx`/`CorporateDetail.jsx`, `FavouritesPage.jsx`, `EnquiryPage.jsx`, `OrderHistoryPage.jsx`, `BrandPortalPage.jsx`, `SwatchLibraryPage.jsx`, `CustomizerPage.jsx`, `CustomerInvoicePrint.jsx`, `ProposalPrint.jsx`.
- Logic: `src/frontPageFeatured.js` (homepage Featured, `settings/front_page`), `src/newArrivals.js` (`isNew` — the one new-arrival flag), `src/customerProposal.js`, `src/customerAssets.js`, `src/sensitiveImages.js`.
- **This is the premium/editorial surface** — full `UI-POLISH.md` treatment (generous rhythm, `.mosaic-grid`), unlike the dense Operation Center. `/shop/*` is customer-login-gated; preview headlessly via `qa/home-preview.jsx` / `qa/home-preview-seeded.mjs` (`UI-POLISH.md §4a`).

### RBAC / access control → see `ARCHITECTURE-RULES.md` §2
- **V8.14 flat model:** roles are `admin | staff | customer`. A `staff` account's
  access is a per-user `users/{uid}.modules[]` list (17 keys), toggled by an admin
  on the account page. The old fixed `production` / `sales` roles are gone (shim
  removed 2026-09-02).
- Files that MUST agree: `src/access.js` (`MODULE_GROUPS` / `resolveModules` /
  `canAccess`), `firestore.rules` + `storage.rules` (`can(m)` / `moduleList()`),
  `netlify/edge-functions/lib/auth.js` (`requireModule(req, key)` — `key` may be a
  string or array/any-match; `erp.js` checks `erp` for the full surface, `bank.js`
  checks `invoices`). Per-fn key table in `../reference/API-REFERENCE.md`; when retagging
  a fn, match the caller's route `<Gate module>`, not the old role.
- UI: `src/components/Layout.jsx`, `src/App.jsx` (`<Gate module>`),
  `src/pages/ProductionDashboard.jsx` (fallback dashboard), `src/pages/AccountEdit.jsx`
  ("Role & access" card + the Interface-language dropdown). Test: `qa/rbac-rules.test.mjs`
  (rewritten for the flat model, 62 emulator assertions; needs a scratch JRE).

### i18n — partial Simplified-Chinese UI (supply / inventory only) → `PROJECT-PLAN.md` V8.14
- **No framework.** `src/i18n/index.js` — `t('English source')` where the English
  string IS the key; anything unwrapped or missing from the catalogue renders in
  English. `UiLangContext` (provided in `App.jsx`'s `AdminApp`) is fed from
  `users/{uid}.ui_lang` (`'en'` | `'zh-Hans'`), an admin-only dropdown in
  `AccountEdit.jsx`. Catalogue: `src/i18n/zh-Hans.js` (~570 keys).
- **Scope (deliberately narrow):** the sidebar Supply + Dashboard groups,
  `ProductionDashboard`, `InventoryStatus`, `Suppliers`/`SupplierForm`/`SupplierDetail`,
  `Components` (all tabs), `PurchaseOrders`/`PurchaseOrderForm`/`PurchaseOrderDetail`,
  `RangeComponentForm`/`RangeQuoteForm`, and the shared supply components
  (`ConfirmDialog`, `ExportFilterBar`, `StockEditor`, `StockLedger`, `PoReceiveStock`,
  `InventoryStockTab`, `ComponentLinkPicker`, `ErpDocModal`, `SupplierAddQuoteModal`,
  `LastActualPaid`, `SupplierCatalogs`, `SupplierVideos`, `ImageGallery`). Everything
  else stays English. Dates/numbers are NOT localised.
- **PO printout:** `PurchaseOrderPrint.jsx` has its own per-print EN / 简体中文 toggle
  (`PO_L` label set), independent of the user's UI language; defaults to it. Auto-print
  on page-open was removed so the language can be chosen first.
- **Translation pipeline:** `scripts/i18n-translate.mjs` scans `src/` for `t('literal')`
  keys (+ `scripts/i18n-extra-keys.json` for strings reached via a variable key —
  status/category/movement-type/merge-field labels), then fills `zh-Hans.js` via the
  DeepSeek chat API (`DEEPSEEK_API_KEY` env, same key the outreach edge fns use).
  Re-runs only add missing keys, so hand-corrections survive. `--dry` / `--all`.
- **MUST**, when wrapping a new string: use `t('the exact English text')` (not a
  semantic key), never shadow `t` with a `.map(t =>` / `.reduce((t,` param in the same
  scope, then run the pipeline to translate it.

### Customizer / Crystal Fabric Studio / swatches → see `MARKETING-WORKFLOW.md` §Artgen

**V8.19, 19 October 2026:** Firebase swatch migration and simple OC uploader
are released on production; see [release evidence](../plans/V8.19-SWATCH-MIGRATION-RELEASE.md)
for rules/import/app states and both-role verification. 17 colours / 156 photos
(468 immutable media files) migrated; full private source backup retained.
Existing swatch routes and capability remain.
`src/domain/crystalSwatches.js` owns normalization/manifest verification;
`src/crystalSwatches.js` owns transactions/verified uploads/import; `SwatchEditor`,
`SwatchMigration`, `SwatchPhoto` provide the UI. `crystal_swatches` is customer-safe;
`crystal_migration_runs` is admin-only; existing `crystal_swatch_notes` is retained.
`swatch-library` now forwards authenticated Firebase image reads, with no Fly
password, token URL or bucket CORS change. Fly renderer/template calls stay parked.
The third Crystal Components catalogue and consolidated Fabric range are released;
see the V8.19 sections below. Crystal fabric quotes
use drawings/application, with area/adhesive/effects as internal estimates and no
customer calculator. [Implementation plan](../plans/V8.19-CRYSTAL-COMPONENTS-PLAN.md).

- Pages: `SwatchLibrary.jsx`, `FrontPageConfig.jsx`, `FrontPageProductPicker.jsx`
- Front Page media → [card selection and matching](MARKETING-WORKFLOW.md#front-page-product-media) · [poster and MP4 resolution](PRODUCT-VIDEO.md#how-oc-resolves-motion).
- Logic: `src/customizerApi.js`, `src/customizerEngines.js`, `src/swatchLibraryApi.js` · Edge fns: `customizer-render`, `customizer-palette` (both **no auth check** — `TECH-DEBT.md`)
- Render service: `render-service/` (Fly.io, PROTOTYPE). Specs: `../specs/Corp_Gift_Customizer_Spec.md`, `../plans/Customizer_Build_Plan.md`, `../specs/Crystal_Fabric_Studio_Spec.md`.
- **`ATELIER-ART-ENGINE.md`** — the Claude-as-Art-Director protocol for
  theming a real product around a specific client's brand (product
  development / proposal design work — e.g. the Sun Life corp-gift example),
  not outreach copy. Technical Brief structure, Brand Deconstruction
  Framework, the Atelier Style Library, Coordinate Correction feedback. Not
  yet wired to a specific edge function — check before assuming it drives
  `enhance-image.js`.
- **The step-by-step WORKFLOW that applies `ATELIER-ART-ENGINE.md`** to one
  concept at a time (customer branding elements → supplier product
  specification → product concept spec → Gemini image prompt) is
  **Product Design, below** — see that entry for where it actually lives now.

### Product Design — brand-aware image-prompt workbench (V8.16)

For **Design files & versions**, see [Mac sync, thumbnails and date ordering](LESSONS-LEARNED.md#product-design-files--18-december-2026) and the Product Design repository’s `skills/oc-design-files/SKILL.md`.

Shared `src/components/ProductDesignNav.jsx` appears on project list/detail/editor, Gallery, JSON templates, Generations, Workbench guide, new product/template, product/template detail/edit new/existing spec sheet pages and customer brand profiles (including loading/missing records). New Template highlights JSON templates even under a product URL; spec sheets highlight Gallery. Navigation is hidden for printing. It keeps Projects reachable, highlights the current section/tool, and opens the tools grid by default on tool pages. Projects navigation uses a selected Projects link and accessible Design tools disclosure. Its full-width tools grid is a sibling below the top row, not a nested floating flex item; links wrap into one/two/four columns with 44px targets. Existing gallery/template/generation/guide routes are retained. Regressions: `qa/pd-projects.test.mjs` and `qa/pd-navigation.test.mjs` via `npm run test:design-projects` (prebuild/Actions). Repeatable actual-page desktop/mobile audit: `node qa/pd-navigation-preview.mjs`, open `/audit`; see `qa/README.md`.

**[Project design files and versions](../plans/PRODUCT-DESIGN-ASSETS.md)** · [Release evidence](../plans/PRODUCT-DESIGN-ASSETS-RELEASE.md), private file service, original and preview checks, emulator setup and recovery limits.

**Local Projects overview candidate (17 Oct, not deployed):** `/design/projects` groups design deliverables by customer/internal range, with derived waiting views, reviewable agent updates and immutable private `pd_projects` history. Existing gallery/JSON tools remain at their routes. No data migration, new MCP or catalogue/customer side effects. Read [operator/review plan](../plans/PRODUCT-DESIGN-PROJECTS-2026-10-17.md) and its draft-only starting list before any import or release.

- **History:** started as this repo's own `Product Development/` folder, was
  split out to a standalone Next.js repo (`~/Developer/Product Design`,
  2026-09-12), then **folded back into this repo** under `/design/*`
  (2026-09-18) rather than run as a second deployment/login. If a document
  or a memory says "separate repo," it predates the fold-in — the code and
  data are here now.
- Pages: `src/pages/pd/*.tsx` (the one place `.tsx` exists in this
  otherwise-`.jsx` app — Vite/SWC transpiles it, no type-check step) —
  `Products.tsx` (home: Product Design Gallery + supplier-grouped catalogue),
  `ProductDetail.tsx`, `ProductNew.tsx`/`ProductEdit.tsx`, `Templates.tsx`,
  `TemplateDetail.tsx`, `TemplateNew.tsx`, `TemplateEdit.tsx` (sticky source-
  image side-by-side with the field editor), `Generations.tsx`,
  `CustomerBrand.tsx` (`/design/customers/:id/brand`), `SpecSheetNew.tsx`/
  `SpecSheetDetail.tsx`. Mounted under `/design/*` specifically because this
  app already owns `/products`, `/customers`, `/suppliers`, `/templates`.
- Logic: `src/lib/firestore/*.ts` (not `src/domain/` — separate data layer,
  see `../reference/DOMAIN-MODULES.md`'s own scope note), `src/lib/pdApi.ts`
  (`pdApiFetch` — every `/api/pd-*` call goes through this; defensive JSON
  parsing + one silent retry on a non-JSON 5xx, see **L-22**/**L-25**),
  `src/lib/pdConcepts.ts` (`listApprovedConcepts` — shared by the global
  gallery and `CustomerDetail.jsx`'s per-customer card), `src/lib/jsonPaths.ts`
  (dot/bracket path get/set/delete for the structured field editor),
  `src/lib/jsonHighlight.tsx` (the JSON syntax-colour tokenizer, shared by
  the read-only and editable views).
- Edge fns (all Gemini, all gated `product_design`, shared helper
  `netlify/edge-functions/lib/pdGemini.js`): `pd-analyze-image`,
  `pd-analyze-brand-image`, `pd-analyze-brand-website` (Gemini `url_context`,
  no screenshot needed), `pd-apply-brand`, `pd-extract-elements`,
  `pd-merge-elements`, `pd-tweak-json` (the Coordinate Correction method —
  one specific change at a time, locked paths restored if the model drifts).
- Collections: `pd_products`, `pd_customer_brands` (keyed by the **real**
  `customers/{id}`), `pd_prompt_templates` (`status: draft|approved|archived`;
  `type`/`parentTemplateId` record lineage from "Duplicate as new version";
  `referenceImages[]` — photos uploaded on Edit for Extract/Replace, now
  persisted here (V8.16, corrected after Eddie: "the image is gone after it
  is saved" — it lived in local component state only until then) — see
  `../reference/FIRESTORE-COLLECTIONS.md`'s Product Design section for
  the full table), `pd_generations`, `pd_spec_sheet_templates` — all
  `pd_`-prefixed to avoid colliding with this repo's own `products`/
  `customers`/`templates`. Reads the real `customers`/`suppliers`
  read-only (`realCustomers.ts`/`realSuppliers.ts`) — no `pd_customers`/
  `pd_suppliers` exist. `realCustomers.ts` excludes `RETAIL_TAG` customers
  (**L-21**) — every picker/lookup built on it inherits that for free.
- Notes: a **concept** (`pd_prompt_templates`) is deliberately never mixed
  with a real, costed `products/{id}` — no schema or UI link between them.
  `TemplateDetail.tsx`'s **"+ New Corp Gift"** / **"+ New Figurine"** buttons
  (V8.16, replacing a dead "+ Add to Product Gallery" that only copied into
  the design-source `pd_products` doc — Eddie: "it doesn't do anything now")
  create the real catalogue doc and hand off to `ProductForm`/`RangeForm`'s
  own edit page for everything this page has no business collecting
  (category, price, components, plating/crystal); a human still finishes
  the product from there, same as the ordinary Products/Components flow —
  this just seeds the name + hero photo instead of starting from nothing.
  A third button, **"+ Add to Existing"** (V8.16), covers the same image
  going onto a product that already exists — `src/components/
  ExistingProductPicker.tsx` searches both catalogues at once (modelled on
  `FrontPageProductPicker.jsx`). Corp gift writes straight into the picked
  product's `images` subcollection. Figurine does **not** write
  `range_products.gallery[]` directly — `RangeForm.jsx` is the only thing
  allowed to write that field (a stale open tab's Save would silently
  clobber an external write otherwise, see **L-27**), so this hands off via
  an `addGalleryUrl`/`addGalleryCaption` query param the edit-mode fetch
  reads once and folds into local form state — it only persists once a
  human clicks Save Changes there. A `pd_generations` doc records which
  product it was pushed to as `linkedProduct?: {type, id, name}`
  (`src/types/generation.ts`), set the moment the image is actually copied;
  `TemplateDetail.tsx` shows this on the card instead of the three link
  actions once set, and hides the actions entirely — one generation links
  to at most one product at a time, by design.
  "Duplicate as new version" (both
  `TemplateDetail.tsx` and `TemplateEdit.tsx`) copies `promptJson` **and**
  `lockedPaths` together — the whole point of locking a field is to protect
  it across versions. Generated images and the source photo are downloadable
  via `/api/image-proxy` (Storage sends no CORS header, so a raw `<a
  download>` to it is silently ignored by the browser).

### ERP lookup (legacy JES, read-only)
- Pages: `ErpLookup.jsx`, `SchemaAudit.jsx`, `ComponentCodeAudit.jsx`, `BankDetailsAudit.jsx` · Components: `ErpDocModal.jsx`, `ErpProductImport.jsx`
- Logic: `src/erpApi.js`, `src/erpProductImport.js`, `src/erpSoImport.js`, `src/customerOrderHistoryApi.js` · Edge fns: `erp` (module `erp`, all-or-nothing since V8.14), `uc` (module `uc`), `bank` (module `invoices`; staff → read ops only)
- **Item price history** tab (V8.14) — `erp` entity `item_history` / view `erp_item_sales_history` (join `salesinvoicedetail`→`salesinvoice`): every invoice line an item sold on, with date/customer/currency and a computed `net_price` (line total ÷ qty). `ErpLookup.jsx`'s `PriceSummary` groups the result by item+customer+currency → first/latest/min/max/Δ%, for quoting + price-adjustment calls. Prices never FX-converted.
- **Item purchase history** tab (V8.15) — buy-side mirror: `erp` entity `item_purchase_history` / view `erp_item_purchase_history` (join `purchasedetail`→`purchase`): every PU line an item was bought on, with date/supplier/currency + `net_price`. Same `PriceSummary` (parametrised `groupField`), grouped by item+supplier+currency. Also reachable with the `pricing`/`supply` module (narrow exception in `erp.js`). Feeds the **Crystal costs** tab's inline "PU paid" readout: each `settings/crystal_unit_costs` row carries an optional one-time `erp_codes[]` link; `CrystalErpPrice` in `Components.jsx` shows the latest paid price + a "below last paid" flag + a "Use PU price" button. Reference only — never writes the costing engine.
- Mirror: `erp-sync/` — Supabase, all columns `text`, views in `api_views.sql` (every view must cast). SQL Server LAN-only (`192.168.10.251`). Prefer ledgers over balance tables; column names lie.

### WooCommerce B2C sync → see `ARCHITECTURE-RULES.md` §Woo-to-invoice
- Pages: `WooCommerceSync.jsx`, `WooStockReconcile.jsx` (Woo ↔ `b2c_stock` **stock-qty** reconcile w/ manual link), `WooCatalogue.jsx` (`/woo-catalogue` — tabs: Catalogue · **In catalogue** (Woo SKU stem ↔ `range_products`/`products`/`b2c_stock`) · SEO checklist (Yoast v28.4) · Translations (WPML, 6 langs, inline `lang`/`translations`/`yoast_head_json` on `wc/v3/products`) · Diagnostics) · Logic: `src/wooSyncApi.js`, `src/wooImport.js`, `src/wooRefundImport.js`, `src/wooCustomerSync.js`, `src/wooCache.js` · Edge fns: `woo-sync` (read-only: orders/refunds Phase 1, `products_page` Phase 6, `catalogue_page` + `probe_i18n_seo` 2026-09-02)
- Spec: `../specs/WooCommerce_B2C_Sync_Spec.md`. Pointer: `customers.woo_customer_id`. Shared shop customer: `online-crystocraft-o07`.
- **`woo_cache/{doc}`** (admin-only, pure cache): `orders`, `product_catalogue`, `customer_scan`, `catalogue_overview` (+ chunk docs) each hold the last pull so the pages restore on open instead of re-hitting WooCommerce; the fetch/scan button refreshes. Size-guarded at ~900 KB. Nothing downstream reads it — safe to wipe.

### SEO control plane (OC ⟷ DeepSeek Workbench) → `docs/skills/SEO-CONTROL-PLANE.md`
- Pages: `SeoState.jsx` (`/seo-state`), `SeoReview.jsx` (`/seo-review`), `SeoReconcile.jsx` (`/seo-reconcile`) — all Ecommerce group, `module:'woo'`, admin.
- Logic: `src/seoStateApi.js`, `src/seoCache.js`. Edge fn: `seo-state` (read-only WP posts/pages state, WP Application Password). **Node fn**: `netlify/functions/seo-batch.js` (`/api/seo-batch`, Bearer `SEO_BATCH_SECRET`) + shared `netlify/functions/lib/firebaseAdmin.js`.
- Collections: `seo_state` (chunked cache), `seo_state_history` (append-only snapshots), `seo_batches` (DSH-prepared change batches, human-approved).
- Vendored contract: `seo-control-plane/` — `validate-payload.mjs` (16 checks) and `safe-write.mjs`, plus `DSH-BRIEFING.md` and the sha256[:12] re-vendoring table in `seo-control-plane/README.md` (`validate-payload.mjs` = `8ab3fdd35671`). DSH copies both verbatim; a new failure mode adds a check here. Four rules the 2026-10-03 defects established: (1) **`ok` is not `verified`** — `ok` proves no unintended drift, which a no-op satisfies trivially; gate execution on `verified` (L-44). (2) **Every body-level check reads the RAW body** (parity, scripts/tables, and the brand/language/placeholder text scans) and **skips** when `.raw` is absent, so callers must fetch `source`/`before` with `context=edit` (L-45, L-47). (3) **Both item shapes must validate** — `payload` is nested (`meta: {…}`) while `before` is flat (`'meta._elementor_data'`), and a mismatch used to silently disable the three `_elementor_data` guards while still reporting `passed` (L-48). (4) **Skips are first-class** — `ok: null` + a reason, `{passed, checks, ran, skipped}`, `skipped_validation` on `create`, listed per item in `/seo-review` — so `passed: true, skipped: 0` (full) is distinguishable from a partial pass, and an existing-layout write without a readable baseline is **blocked**. First-layout creates/conversions and audited per-item `allow:[{check,why}]` are documented in `seo-control-plane/README.md`; `/seo-review` shows the first-layout note, exception reasons and original failures. OC-side guards are tested by `qa/seo-batch-guard.test.mjs` (empty payload → 400, a `verified:false` no-op can never report `executed`).
- Governance: `MARKETING-WORKFLOW.md` §6.6 (the mandatory WP-write loop).

### Bank / Logistics / Catalogues / Settings
- Bank: `BankAccounts.jsx`, `BankDetailsAudit.jsx`, `src/bankAccounts.js`, `bank` fn.
- Logistics: `Shipping.jsx` (Logistics tab), `LogisticsVendorForm.jsx`, `FreightComparison.jsx`, `src/logistics.js` → `logistics_vendors`, `freight_quotes`, `freight_rfqs` (admin-only).
- Marketing catalogues (printed PDF): `Catalogues.jsx`, `CatalogueForm.jsx`, `CatalogueDetail.jsx`, `CataloguePreview.jsx` → `catalogues/{id}` (admin-only). V8.20 uses `CatalogueProductPages.jsx`, `catalogueLayout.js` and page-mounted `cataloguePrintStyles.js`: real-font text measurement, overview/comparison/feature layouts, unlimited selected photos with continuation galleries, complete specifications with continuation pages, optional item `layout_mode: 'auto'|'feature'` and `page_break_before`. No live migration; preview validates images/text before printing. Browser fixture: `qa/catalogue-layout-preview.mjs`; regressions: `npm run test:catalogue-cover`. Keep print CSS page-mounted, never globally imported (L-30). Keep the document in the final sheet's named page context (landscape or portrait) to avoid a trailing blank page; each sheet still sets its own orientation. Actual PDF retest results and release state are recorded in `../plans/V8.20-CATALOGUE-PDF-REVIEW.md`. Tested mixed-size export route: Chrome Destination = Save as PDF; the macOS print-dialog Open PDF in Preview branch failed paper-size/orientation checks. Shared `CatalogueCover.jsx` preserves `cover_text_color` white (legacy/default) or black, independent of overlay. The separate `RangeCataloguePDF.jsx` export uses `qa/render-catalogue.jsx`; it is not the Marketing catalogue preview.
- Per-image sizing (V8.20): optional catalogue-item `image_layouts: [{url, size: 'standard'|'large'|'full'}]`, merged transactionally against current data; existing `selected_images` strings/order stay authoritative. Standard supporting galleries hold up to four, Large up to two, Full one per page. Full uses actual image dimensions to select portrait/landscape named print pages; text continues separately in full. Choices follow URLs across reorder/deselection, and missing choices are Standard. No live migration or rules change. See `../plans/V8.20-CATALOGUE-IMAGE-SIZES.md`; isolated `sizing` preview/builder and 22 catalogue regressions cover persistence, error states, orientation and preservation.
- Settings/tools: `Settings.jsx`, `ImportData.jsx`, `ImportImages.jsx`, `TagManager.jsx`, `PricingTiers.jsx`, `Dashboard.jsx`. Edge fns: `fx-rates` (**never for the books**), `download-image`, `image-proxy`. `settings/{docId}` auth is mixed (`../reference/FIRESTORE-COLLECTIONS.md`).

### Maintenance and behaviour-preserving refactors

Start with the [maintenance map](../reference/MAINTENANCE-MAP.md) and
[cleanup plan](../plans/OC-MAINTENANCE-CLEANUP-PLAN.md). The first CRM extraction
is released; the first [Daily Drafts targeting slice](../plans/V8.20-DAILY-DRAFTS-TARGETING-CLEANUP.md)
is released and verified. Further slices/batches remain open.
The [Sent-history slice](../plans/V8.20-DAILY-DRAFTS-SENT-CLEANUP.md) is also
released after parity, exact-SHA CI and fresh candidate/production role gates;
reply state/handlers stay in the page and only presentation/shared source badges
move. Live verification opens/changes/cancels forms without submitting replies
or sending customer emails.
The [standing-rules slice](../plans/V8.20-DAILY-DRAFTS-STANDING-RULES-CLEANUP.md)
is also released after source/visual checks, 28 real-page cases, exact-SHA CI
and fresh candidate/production role gates. Its presentation moves into
DailyDraftsStandingRules; parent rule state/handlers and explicit approval
before prompt inclusion remain unchanged. The recurring workspace CI stall is
recorded separately in TECH-DEBT; no tests/gates were skipped to release.
Workspace QA now has named async deadlines and a 90s owned-process watchdog
in qa/test-process.mjs, retaining all real page/timezone assertions. It must
fail on timeout and strip inherited NODE_TEST_CONTEXT for fresh test launchers;
never replace it with force-exit-to-success. The original intermittent trigger
remains unconfirmed. [QA repair and evidence](../plans/V8.20-WORKSPACE-CI-RELIABILITY.md).
Pin baseline behaviour and move one
responsibility at a time, keeping parent subscriptions, write/transaction
boundaries, customer/lead separation and existing props/contracts. Preserve
real stateful hooks in fixtures. Separate new bug fixes from extraction parity
and preserve their own evidence. Read the feature's existing skill/tests before
selecting a slice; do not derive permission to rewrite, delete data or deploy
from the roadmap. Every authorized release still uses RELEASE-WORKFLOW.md.

## 6. Keeping this current

When a cycle adds a feature area or a role, add/adjust one entry in §5 and the
relevant skill file. Keep §5 entries to the same shape. This file points; the
authoritative detail stays in the doc it points to. Update the Change Log below.

## Change Log

| Date | Change |
|---|---|
| 2026-08-31 | Skill system created and the root `INDEX.md` merged into it — SKILL.md absorbs the feature-area router + session start; cross-cutting/verify/deploy → `ARCHITECTURE-RULES.md`; mistakes → `LESSONS-LEARNED.md`. Grounded in codebase as of V8.12. |
| 2026-09-02 | V8.14 — added §5 feature areas: **SEO control plane** (`/seo-state` · `/seo-review` · `/seo-reconcile`, `seo-state` edge fn, `seo-batch` Node fn, `seo_state`/`seo_state_history`/`seo_batches`, vendored `seo-control-plane/`) and extended **WooCommerce B2C** (Woo Catalogue + Yoast/WPML, `woo_cache` chunked). New docs `SEO-CONTROL-PLANE.md`, `MARKETING-WORKFLOW.md` §6.6. |
| 2026-09-03 | V8.14 — **RBAC** entry rewritten for the flat `admin \| staff \| customer` + `modules[]` model (shim removed); new **i18n** entry (partial Simplified-Chinese supply/inventory UI: `src/i18n/`, `users/{uid}.ui_lang`, `scripts/i18n-translate.mjs`, per-print PO language toggle). See `PROJECT-PLAN.md` V8.14. |
| 2026-09-03 | V8.14 code-review follow-up — edge-fn module keys corrected (AI/OCR-assist fns were mis-keyed to `quotes`; `erp.js`/`bank.js` per-entity tiers removed); `requireModule` now string-or-array. `../reference/API-REFERENCE.md` auth column + `ARCHITECTURE-RULES.md` §2 / `TECH-DEBT.md` updated. |
| 2026-09-04 | **V8.14 CLOSED.** §5 CRM: new `CustomerBrand.jsx` page (`/customers/:id/brand`) — Brand Gallery + Proposal moved off `CustomerDetail`, which shows `BrandProposalCard`. §5 ERP: new `item_history` entity / `erp_item_sales_history` view + `PriceSummary`. `MARKETING-WORKFLOW.md` §4a: `enhance-image` `PROMPT_VERSION` + `ai_enhance` provenance + two prompt-writing rules. `LESSONS-LEARNED.md` L-15/16/17. `PROJECT-PLAN.md` "Current Status — V8.14 CLOSED" + "Where V8.15 starts". |
| 2026-09-20 | **V8.16 — Product Design folded back into this repo** (was a standalone Next.js repo since 2026-09-12; the Customizer §5 entry's "moved out to its own repo" note was now stale and is corrected). Added full §5 **Product Design** entry (pages, `src/lib/{pdApi,pdConcepts,jsonPaths,jsonHighlight}`, the 7 `pd-*` edge fns, the `pd_*` collections). §3 table: added the `ATELIER-ART-ENGINE.md` row it was missing. `ARCHITECTURE-RULES.md` §2: module-key count 17→18 (`product_design`). `LESSONS-LEARNED.md` L-21 through L-26 (Tailwind `content` glob per-extension gap, leaked `res.json()` exceptions, invisible-when-empty sections, `object-cover` cropping reference photos, the platform-gave-up-not-a-real-error 5xx retry pattern, `RETAIL_TAG` not auto-inheriting into a new picker). Full session narrative in `PROJECT-PLAN.md`'s V8.16 entries. |
| 2026-09-24 | §5 **Customer Portal**: admin-created invitations now auto-approve at claim time (pricing set via `InvitePricingDialog` at invite time, mirrored by `portal-invite.js`'s shared `runApproval()`); self-serve applications unchanged. `LESSONS-LEARNED.md` L-30 (an unscoped global `@media print` rule in `index.css` blanked every other print page in the app — SI/PU/credit note/proforma/packing list/catalogue/portal invoices — plus the companion fix replacing `CataloguePreview.jsx`'s brittle `#root > div > div` print selectors with `data-print-*` attributes), L-31 (re-inviting an already-pending contact silently dropped new pricing), L-32 (a modal's backdrop-click-to-close broke on a native `<select>` — fixed with the `e.target === e.currentTarget` guard), and from a code review of that work L-33 (a collapsed form input whose target field was derived from the current values re-pointed itself when cleared, filing a number as Personal instead of Business) + L-34 (`key={i}` on a reorderable list handed a card's mount-time state to a different contact, hiding a filled number). |
| 2026-10-03 | **V8.17 — WhatsApp archive import made automatic + groups + Dashboard inclusion.** §5 **Message ingestion** rewritten: the `~/Whatsapp Archives/{Business,Personal}/` folder is auto-imported by `scripts/import-whatsapp-archives.mjs` + `scripts/upload-whatsapp-media.mjs` (weekly launchd job `scripts/whatsapp-sync.sh`), manifest-driven (`scripts/whatsapp-import-manifest.json` — human-confirmed, never auto-matched), with **group chats** a third thread type (`conversationGroupId`, `thread_type`/`group_name`, `contact_id:null`) and a `whatsapp_threads/{id}/media/urls` spill for threads over Firestore's 1 MiB cap. The Dashboard "This Month" digest (`weeklySummary.js`) now includes WhatsApp. New `docs/plans/WHATSAPP-ARCHIVE-IMPORT-PLAN.md` sections; `TECH-DEBT.md` (browser import still writes attachment URLs inline); `ARCHITECTURE-RULES.md` (thread identity + the human-matching boundary + the 1 MiB rule); `../reference/LOCAL-TOOLS.md` (the weekly job + recreate commands); `LESSONS-LEARNED.md` **L-38 through L-43**. |
| 2026-10-03 | **SEO control plane — two defects fixed (same day as V8.17).** §5 SEO control plane: `validate-payload.mjs` is 16 checks and its image/heading-parity + `no_new_scripts`/`no_new_tables` checks now compare the **raw** body on both sides (`contentString()` prefers `.raw`), because a live entity's `.rendered` is the whole built Elementor page and could never match a raw payload (L-45); `safe-write.mjs` now returns `verified`/`noop` alongside `ok` — `ok` is "no unintended drift", which a no-op satisfies trivially — and callers must gate on `verified` (L-44); `seo-batch.js` `create` rejects an empty/absent payload 400 and `op:'result'` can no longer report `executed` for an unverified item. New tests `seo-control-plane/safe-write.test.mjs`, `qa/seo-batch-guard.test.mjs`; sha256[:12] re-vendoring table added to `seo-control-plane/README.md`. `ARCHITECTURE-RULES.md` §4d, `LESSONS-LEARNED.md` L-44 / L-45, `TECH-DEBT.md`.
| 2026-10-03 | **SEO control plane — four product-write gaps closed (L-50/L-51/L-52).** (1) WooCommerce carries meta as a LIST (`meta_data: [{key, value}]`), so a product payload looked textless: the three `_elementor_data` guards **did not run** and `brand_terms_preserved` falsely failed. All three shapes (nested, dotted, `meta_data[]`) now fold into one `meta`, and `safeWrite`'s `get()` reads `meta.<key>` from the list. (2) `verified` was per ITEM — `description` landing while `meta._elementor_data` silently did not returned `verified:true`; verification is now per FIELD, returning `unlanded` and naming what did not move. (3) An incomplete source (a `before` with only `_elementor_data`) made `no_new_tables` report an existing `<table>` as newly introduced — body checks now compare only the fields both sides carry and skip with a reason. Fingerprints `8ab3fdd35671` / `cdd1502769db`; tests 107 → 126 and 24 → 36. |
| 2026-10-03 | **SEO control plane — the zh-hant `SIMPLIFIED` guard is now DERIVED (L-49).** The hand-curated 193-character list was **4.9%** of the 3,803 characters OpenCC's `STCharacters.txt` marks simplified-only — it missed `订 礼` (so `訂製`/`禮品` passed) — and contained **seven characters that are valid Traditional** (`云 厂 叶 后 广 征 种`, as in 皇后/征戰), so it rejected correct text; it also had 10 duplicates. Replaced with the derived set (the rule needs no exemption list — the six B51/B53 special-cased forms fall out automatically) and `scripts/derive-zh-hant-simplified.mjs --check`, which re-derives from the dictionary and fails on drift. **MUST NOT** hand-edit a character-class guard; iterate it by code point (1,141 Extension-B characters). `validate-payload.test.mjs` 72 → 107. |
| 2026-10-03 | **SEO control plane — all three defects CLOSED, verified by DSH against the deployed build.** Final fingerprints `validate-payload.mjs` `9d5eb99c6eda`, `safe-write.mjs` `653305dd4fe8`; OC deploy `099aa2968`. The batch now passes on its own merits and the `before.content` workaround is no longer needed. Three rounds — L-44 (empty payload / a no-op reported as success), L-45 + L-47 (the render vs the body, four call sites), L-48 (the flat/nested shape asymmetry, the real cause, which had also been silently disabling three layout guards while the gate reported `passed`). Process rule recorded in L-48: a defect is not fixed until the *reporter's* reproduction passes. |
| 2026-10-03 | **SEO control plane — the real root cause: a shape asymmetry (L-48).** DSH's third pass found that `payload` is nested (`meta: {…}`) while `before` is flat (`'meta._elementor_data'`), and `revalidate()` falls back to `before` as `source`. A flat entity therefore left `parseElementor` empty — **silently skipping** `widget_count`, `element_ids_preserved` and `length_anomaly` on the *authoritative* side — while `payloadText` pushed its whole 50 KB Elementor JSON as source text, making `brand_terms_preserved` unsatisfiable. The gate was wrong in both directions and still said `passed`. `validatePayload` now normalises both shapes (`normalizeEntity`), skips are first-class (`ok: null` + reason, `{passed, checks, ran, skipped}`, `skipped_validation` on `create`, listed per item in `SeoReview.jsx`), and an existing-layout write without a readable baseline is **blocked**. First-layout creates/conversions and audited per-item `allow:[{check,why}]` are documented in `seo-control-plane/README.md`; `/seo-review` shows the first-layout note, exception reasons and original failures. L-47 is corrected — its two `.rendered` sites were real defects but neither was the cause. `validate-payload.test.mjs` 55 → 72; fingerprint `9d5eb99c6eda`. |
| 2026-10-03 | **SEO control plane — defect 2's fix completed (L-47).** DSH verified defect 1 fixed and defect 2 only *partially*: `validate-payload.mjs`'s `payloadText()` was a fourth call site of "the render is not the body" — it fed `brand_terms_preserved`, `wrong_language_chars` and `placeholder_markers` from the built Elementor page, so the source always looked richer than the payload and brand terms read as "translated away" (`Swarovski, MagSafe`). `contentString()` is now `.raw`-only: an absent `.raw` returns '' and the body-level checks **skip** rather than falling back to `.rendered` (the default for `wpEntity()` without `context=edit`, which silently restored the old behaviour). Callers must fetch `source`/`before` with `context=edit`; the `TECH-DEBT.md` entry for the text scans is closed. `validate-payload.test.mjs` 49 → 55, six new assertions verified to fail pre-fix; fingerprint `3bf6c751c578`. |

### Reusable Range MCP candidate (not deployed)

Separate `mcp/range` five-tool server, `/api/mcp-range` Node endpoint, pure `src/domain/rangeUpload.js`, shared normal-UI reservations in `src/rangePersistence.js`. Do not replace B0016/Corporate Gifts identities or activate this candidate without separately reviewed rules/app/identity release. [Operator guide](../../mcp/range/README.md), [verification report](../reviews/RANGE-MCP-IMPLEMENTATION-2026-10-16.md).

### Simple Range entry — owner and agent

Read [RANGE-PRODUCT-ENTRY.md](RANGE-PRODUCT-ENTRY.md) before new Range product work. Both entry points are supported: OC Quick Add and one natural-language agent brief. Keep optional details out of the way, gather blocking facts in one question, review/read back once, correct the same product, and retain reusable lessons. MCP live writes stay disabled until an actual product preview is approved.


### Crystal Components — V8.19 third catalogue

OC /crystal-components and /crystal-components/:id; approved portal
/shop/crystal-components and detail. Existing swatch capability now labelled Crystal
Components, with Swatch Library linked and old routes preserved. Products/actual variants
and immutable real photos are managed through src/crystalProducts.js; Supply-only mappings
resolve the existing crystals ledger via /api/crystal-availability. Original Swarovski /
Strass stock-only origin cannot be changed or published without provenance/condition,
photo, confirmed primary variant and reviewed stock mapping. No opening balances, ledger
movements, stock reservations, prices or automatic quote/order adapter are added.
Customer cart/enquiry/favourites and protected drawing/PDF exports have explicit third-source
handling. See ../plans/V8.19-CRYSTAL-CATALOGUE-RELEASE.md for staged/live evidence.

The owner-authorized V8.20 internal supplier-costing extension is tracked in
[its implementation/migration record](../plans/V8.20-CRYSTAL-SUPPLIER-COSTING.md).
`src/crystalSupplierCosting.js` and `CrystalSupplierCosting.jsx` link actual
variants to existing supply-only `range_components` and their original supplier
quotes. The shared Corporate quote editor supports a guarded range adapter;
private associations/costs/source files never belong on `crystal_products`.
`src/crystalCosting.js` remains the separate legacy stone-price library, not
this new supplier-link module. CrystalProductImages preserves immutable files
and protected reads. Consult the feature record for actual verification,
migration and verified release state (6 November: exact-commit CI, fresh
admin/customer candidate/production checks, Zfour preservation and Chrome download).

The subsequent owner-requested Delete-only image follow-up is documented in
[Crystal image deletion](../plans/V8.20-CRYSTAL-IMAGE-DELETE.md): reuse the shared
Corporate confirmation, then revision-checked image removal and scoped Storage
cleanup; protect saved/selected covers. Archive/Restore actions are removed,
while historical archived records remain manageable. Consult that record for
verified release state. The app and separate Firestore/Storage permission
changes were published after both GitHub jobs passed; fictional-image deletion
and fresh admin/customer candidate/production checks pass.

### V8.19 Crystal Fabric catalogue consolidation

Crystal Fabric is one sample-backed range in Crystal Components, not a second set
of crystal_products records or photo variants. src/domain/crystalFabric.js owns its
catalogue projection and crystal_fabric enquiry snapshots; SwatchLibraryPage.jsx is
the canonical customer Fabric page at /shop/crystal-components/fabric. /shop/swatches
redirects there; /swatch-library remains the OC uploader reached from the single
Fabric card. The project/sample intent selector shares exact Firebase references.
No area-price calculator or stock mapping is added. Release evidence:
docs/plans/V8.19-CRYSTAL-FABRIC-RELEASE.md.
#### Maintain Crystal Fabric and Crystal Fine Rock swatches

Use the [live sample chart](https://www.crystocraft.com/blog/crystal-fabric/#samples) for identity and order. The [internal design project](https://portal.crystocraft.com/design/projects/a213a448-9fb4-4428-a688-95e76724392b) records the December 2026 handoff. The customer page links to the guide through **What is Crystal Fabric?** in a new tab.

| OC style | Crystal effect (`color_name`) | Backings in display order, December 2026 |
| --- | --- | --- |
| `fabric` | Crystal AB | 01–100 with names, then White and Black (orders 101 and 102) |
| `rock` | Crystal Blue Light (001BBL) | White and Black (114 and 115), then 17 printed colours in website order (116–132) |
| `rock` | Crystal AB | White and Black only |

1. Compare `style`, `color_name` and `backing_label` together against the source photo. Check for existing drafts and published matches. The shared `rock` style alone does not identify stone size.
2. Use [Swatch Library](https://portal.crystocraft.com/swatch-library) for approved edits. Keep the sample ID, preserve unrelated fields and use the current revision. For a missing sample, upload the original linked image as a draft. Compare its downloaded SHA-256 with the source before authorised publication.
3. Set explicit `sort_order` and keep numbered labels in the form `01 · Colour name`. Check the rendered sequence and selected sample after reload in admin and the [customer catalogue](https://portal.crystocraft.com/shop/crystal-components/fabric). Verify image, label, sample ID and revision in the enquiry selection without submitting it.
4. For ordering or notes issues inspect `src/domain/crystalSwatches.js`, `src/components/SwatchEditor.jsx` and `src/customer/SwatchLibraryPage.jsx`. See [swatch lessons](LESSONS-LEARNED.md#crystal-swatch-identity-and-display-order).


The [topic-composer slice](../plans/V8.20-DAILY-DRAFTS-COMPOSER-CLEANUP.md)
separates saved-topic/topic controls and master subject/body fields into
src/components/marketing/DailyDraftsComposer.jsx. State, template CRUD, prompts,
AI and generation handlers remain in DailyDrafts; media and refinement chat
are later slices. Both exact-SHA jobs and fresh candidate/production role gates
pass; see the linked record for release evidence.

The [attachment-controls slice](../plans/V8.20-DAILY-DRAFTS-ATTACHMENTS-CLEANUP.md)
moves product/link and master image presentation into DailyDraftsAttachments.jsx.
The parent retains storage/data reads, public gallery filtering, state, image
limits and payloads. Its real-page tests use fictional uploads; deployed QA uses
unsaved controls only. Both exact-SHA jobs and fresh candidate/production role
gates pass; follow the linked record for release evidence.

The [master-refinement slice](../plans/V8.20-DAILY-DRAFTS-REFINEMENT-CLEANUP.md)
moves the master chat toggle/history/input/buttons into DailyDraftsMasterChat.jsx.
State, AI payloads/history and pending-rule review remain in DailyDrafts. Twelve
real-page cases use fictional AI/rules. Live verification uses an unsaved QA-only
master and chat, with no recipient generation, saved rule or email send. Both
exact-SHA jobs and fresh candidate/production role gates pass; follow the linked
record for release evidence.

The [Pending Review card slice](../plans/V8.20-DAILY-DRAFTS-PENDING-CLEANUP.md)
moves card markup into DailyDraftReviewCard.jsx with grouped view/actions/limits.
Page state, handlers, send/write boundaries and derived fields remain unchanged.
Twenty-two fictional cases pin sender/recipient targets, edits/attachments, CRM,
WhatsApp and AI behavior. Live QA stays read-only; an empty queue is recorded,
not populated with test records. Source/layout checks, both exact-SHA jobs and
fresh candidate/production role gates pass. Follow the linked release record for
evidence and the empty-queue verification limit.

The [bulk-toolbar slice](../plans/V8.20-DAILY-DRAFTS-BULK-CLEANUP.md) separates
Pending Review header/count, bulk editor/progress/errors and Clear controls in
DailyDraftsPendingToolbar.jsx. The page keeps state, AI sequencing, snapshots,
confirmation and writes. Twelve fictional cases pin async edit preservation,
partial failures, progress expiry and Clear outcomes. Live QA is read-only;
both exact-SHA jobs and fresh candidate/production role gates pass. Follow the
linked record for release evidence and empty-queue limits.

Shipping lifecycle correction (6 November 2026): ShipmentForm keys saved/new
editors by their entry identity, ignores abandoned reads, applies matching
header/line pairs and exposes load failures with Retry. Existing-order Save uses
shipping.saveOrderWithLines (one header/lines batch after a successful line read).
Pending is not success: await acknowledgement before registry follow-up/navigation;
a late failure must remain visible. Existing lines-only and creation APIs remain.
[Behavior, fictional/SDK tests and release limits](../plans/V8.20-SHIPPING-LIFECYCLE-FIX.md).

### 25 December cross-project handoff

See [session index](../reviews/SESSION-20261225.md) for the separate OC catalogue, public website, hosting, video, finance, inventory and outreach workstreams. For a WordPress category change, read [WPML catalogue](WPML-CATALOGUE.md) and [website pacing](../../SEO/WEBSITE-PACING.md) before testing or publication.
