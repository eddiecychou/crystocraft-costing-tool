## 14 December 2026 · Corporate Gift colours on quotations and PIs

Released `42b5ff74`. **+ Add variation** gives each colour its own quotation and PI line while keeping one catalogue product. [Pencil case example, search behaviour and release checks](docs/plans/V8.20-QUOTE-COLOUR-VARIATIONS-RELEASE.md#quoting-two-colours-of-one-product)

## 7 December 2026 — Newsletter and Campaigns session handoff

The WordPress intake and OC newsletter handoff records the single opt-in welcome, draft editor, audience source selection, shared email queue, verified releases and completed campaign history. [Session handoff](docs/plans/V8.20-NEWSLETTER-SESSION-HANDOFF-2026-12-07.md)

## 20 November 2026 · OC session handoff

The V8.19–V8.20 handoff covers catalogue, CRM, Shipping and Finance work, all 11 closed portal findings, and the verified portal invitation cleanup at `864371eb`. The next proposed Shipping review concerns the EUR 460 4PX quote for SO260026. [Session handoff, release evidence and open decisions](docs/plans/V8.20-SESSION-HANDOFF-2026-11-20.md)

## 2026-11-12 — Shipping recovery and PI upload limit released

Released `443173e`, production `6af49af233e344fb714e28fa`. Direct Invoice keeps its first request resumable until required accounting follow-ups finish, without issuing another SI. Manual/PI/copy recovery retains deliberate repeats and split/reissued invoices. New originals have a consistent 20 MB selection/server/Storage limit; oversized replacement preserves the previous file and entered lines. Both exact-SHA GitHub jobs, full build/prebuild, 36 fictional recovery cases, 14 Chrome scenarios and existing compatibility/access suites pass. Fresh candidate/production admin and approved-customer checks pass. Additive private UC receipts and Storage rules are published/read back; Firestore unchanged. No production financial issuance or customer email in verification. [Release, migration and lessons](docs/plans/V8.20-SHIPPING-RECOVERY-RELEASE.md). A separate existing credit-note RPC privilege review is recorded as the next priority in TECH-DEBT; no credit-note writes/grant changes were performed.

## 2026-11-12 — Shipping recovery readiness reviewed; hold publication

The combined local SH-07 recovery work passes the existing unit/build, 29 new-recovery emulator, 11 Chrome and related save/quote/invoice/RBAC checks. A new fictional probe confirms that initial Direct Invoice can report completion while its accounting follow-up is still pending; the original request cannot finish it, although saved-order Resume safely completes the same SI. Correct this before release. Also bound PI original upload size. No app code, production data, rules or SQL changed in this review; no commit/push/deploy. The saved-order concurrent-edit fix is already released and is not pending cleanup. [Findings, evidence and ordered release prerequisites](docs/plans/V8.20-SHIPPING-RECOVERY-RELEASE-READINESS.md).

## 2026-11-12 — Five review corrections released

Released `fffe1d2`, production `6af48a2bfe505b6564a25518`: trusted portal/ERP identity, filtered Corporate Gift customer reads, private costing markup, conflict-safe ProductForm saves, and explicitly linked lead contact dates. Both exact-SHA GitHub jobs, full prebuild/build and fictional rules/form/API/history cases passed. Fresh candidate/production admin and approved-customer sign-ins, ordinary Chrome image downloads, read-only pricing editor and five live customer-access denials passed. Firestore rules published and read back; Storage/SQL unchanged. Moved 57 private pricing records across 73 checked accounts, with exact values and unrelated fields preserved. No emails or real order/product edits. All 53 unrelated Shipping/workspace files preserved. [Plan, migration, limitations and release evidence](docs/plans/V8.20-REVIEW-FIVE-FIXES.md).

# V8.20 — Coloured work stages and manual Exploration, released 10 November 2026

Released `0358ce4`, production `6af28b834554fad71fd70848`. Exploration
is purple, Quotation amber and Order & Production green, using existing badges.
Manual stage controls are visible below customer tasks, with project-specific
Exploration guidance and 44px editor actions. Existing stage transactions,
quote/order projection and parallel projects remain. Both exact-SHA jobs, full
build and fresh candidate/production admin/customer gates pass. Live stage UI
checks at 320/375/1440 and overall seven-width checks pass; cancelled drafts
preserve the stored manual stages. No production stage saves, customer emails,
rules or migrations. All 53 unrelated work files preserved. [Scope, lessons and
release evidence](docs/plans/V8.20-DASHBOARD-STAGE-COLOURS.md).

# V8.20 — Dashboard design-system polish, released 10 November 2026

Released `d2668c2`, production `6af27daebe072d8e2531c70a`. The task
mark is 20px inside its 44px hit area, phone search uses the full row, mobile
fields are 16px, customer columns align, and the dialog keeps Close visible.
Shared OC labels/chips/badges/cards/fonts/spacing are reused. Both exact-SHA jobs,
full build, fictional long-content/touch/draft/error checks and fresh candidate /
production admin and approved-customer gates pass. Live checks cover seven widths
and populated short-dialog scrolling. No business edits, customer emails, rules,
API/domain changes or migration. Unrelated Shipping work preserved. [Audit,
lessons, limits and release evidence](docs/plans/V8.20-DASHBOARD-UI-POLISH.md).

# V8.20 — B2B dashboard workbench, released 10 November 2026

Released `e5d71ac`, production `6af20a21ecee31b8d292e3e8`. All open B2B tasks lead,
with Due/Waiting filters and compact parallel Exploration / Quotation / Order &
Production customer work. Contact review (1/2/3/6/12 months) is separate from
summaries and due dates; summaries/notes stay in the detail layer. Quiet90 Daily
Drafts remains explicit and human-reviewed. Both exact-SHA jobs, build, fictional
transaction/UI tests and fresh candidate/production admin/customer smoke checks
pass. Metadata access is admin 200 / customer 403 / anonymous 401. No customer
emails, production business edits, bulk migration or Firebase rules changes.
All 53 unrelated work files are preserved. [Workflow, schema review, lessons and
release evidence](docs/plans/V8.20-DASHBOARD-WORKBENCH-AUDIT.md).

# V8.20 — Buyer Excel price list, released 10 November 2026

Released `5026121`, production `6af1e20b0c5e72f0d37fbc68`. Price list now has separate Product/Code/Size, Plating, available crystal names/codes and customer Unit price, plus Code guide. Quantity columns, totals and hidden order logic are removed. Design-number/format sorting groups U/D/A/H/M versions together, then UA, UB and other series. Both exact-SHA jobs, build/tests, fresh candidate/production roles and actual Chrome price/colour/sort/download checks pass. No migration/rules/business-data changes. [Contract, history and release evidence](docs/plans/V8.20-RANGE-EXCEL-ORDER-FORM.md).

# V8.20 — Compact buyer Excel order form, released 10 November 2026

Released `6ee3bbb`, production `6af1d758861b26cec21909ff`. One sheet with a small header, photos/product codes, crystal option/finish, customer prices, colour quantities and automatic totals replaces the large form, separate guide, filter arrows and counters. Both exact-SHA GitHub jobs, build/tests, fresh candidate/production roles, real Chrome downloads and independent calculations pass. Compact native Excel UI connection remains unavailable; the earlier header revision's native checks passed with Automatic already on. No migrations, rule changes or business-record writes. [Contract, lessons and release evidence](docs/plans/V8.20-RANGE-EXCEL-ORDER-FORM.md).

# V8.20 — Crystocraft Range Excel order form, released 9 November 2026

Released source `25118b4`, production `6af1b4b5802a65a5f0a911ab`. Download catalogue now offers PDF or a buyer Excel order form with colour quantity columns, customer prices/currency and automatic totals. Both exact-SHA GitHub jobs, 1,162 prebuild cases, fresh candidate/production roles, ordinary Chrome downloads and independent workbook calculations pass. No migration, rules or business-data writes; native Excel interaction remains pending while the Mac is locked. [Workflow, privacy and release evidence](docs/plans/V8.20-RANGE-EXCEL-ORDER-FORM.md).

# V8.20 — Portal waiting-for-reply badge corrected, released 9 November 2026

Source `3359487`, production `6af18fc6fcdbce8ae2761e2d`. The Portal menu/banner count excludes confirmed Waiting for reply applications and keeps them in Pending. Existing live case: five pending, five waiting, zero needing review; desktop/mobile badge hidden. Both exact-SHA jobs, 1,144 prebuild cases, 24 backend cases and fresh candidate/production admin/customer checks pass. Verification sent no customer email and changed no approvals. [Scope and release evidence](docs/plans/V8.20-PORTAL-WAITING-REPLY-BADGE.md).

# V8.20 — Saved-order conflict protection, released 9 November 2026

Source `55ee1d3`, production `6af18b007feb292997899b95`. Atomic version checks reject stale header/line edits, including offline reconnects. Conflicting drafts remain on the operator's device for comparison and explicit reapplication. Both required jobs, fresh candidate/production admin/customer checks and published Firestore rules readback pass. [Release and migration evidence](docs/plans/V8.20-SAVED-ORDER-CONCURRENT-EDIT-FIX.md).

The owner's subsequent Portal badge correction follows the recorded Waiting for reply state, retaining accounts in Pending. [Scope and verification](docs/plans/V8.20-PORTAL-WAITING-REPLY-BADGE.md).

# V8.20 — Corporate image download diagnosis, manual comparison pending

The Metal Enamel Tag hero download returned HTTP 200 with JPEG data and a
correct attachment filename. A normal click under browser-agent control was
blocked by Chrome's security policy, while Chrome also showed an earlier
completed file with the same name. The owner will retest manually after the
other agent finishes. Browser-agent download restrictions are a hypothesis.
[Observed evidence and pending comparison](docs/plans/V8.20-IMAGE-DOWNLOAD-AGENT-REVIEW.md).

# V8.20 — Saved-order concurrent editing, reviewed 9 November 2026

Two fictional Shipping operators reproduced stale commercial overwrites,
deleted/restored lines, mixed-version loading and offline total/line mismatch.
Ten review scenarios and existing controls verify the findings. A guarded
commercial revision, coherent baseline and draft-preserving conflict workflow
are proposed before changing the save contract.
[Findings, proposed repair and acceptance plan](docs/plans/V8.20-SAVED-ORDER-CONCURRENCY-REVIEW.md).

# V8.20 — Saved-order request list loading, corrected locally 9 November 2026

The shared Shipping/Direct Invoice panel ignores abandoned reads, clears state
on operator change, prevents overlapping pagination and retries the failed page.
Ten focused regressions and the full 1,141-test prebuild/build pass. This is
part of the local Shipping recovery work awaiting release.
[Scope, verification and next cleanup](docs/plans/V8.20-SAVED-ORDER-REQUESTS-LOADING.md).

# V8.20 — Portal access request alerts, released 9 November 2026

Released source `531796b`, production `6af15481db54e221227144a1`. New email and
Google applications notify eddie@uart.com.hk. Admin Portal shows the live pending
count and Review requests. Both exact-SHA GitHub jobs, fresh candidate/production
roles and a deployed fictional signup with one Resend acceptance passed.
[Implementation and release evidence](docs/plans/V8.20-PORTAL-ACCESS-ALERTS.md).

# V8.20 — Initial Direct Invoice recovery, implemented locally (9 November 2026)

Direct Invoice recovers one saved order and its first SI after interruption.
Sales Invoices and Shipping list the operator’s saved requests. Supplied invoice
numbers, independent new sales and deliberate split/reissued invoices are preserved.
[Implementation and fictional verification](docs/plans/V8.20-INITIAL-DIRECT-INVOICE-RECOVERY.md).

# V8.20 — Duplicate Order UC recovery (SH-07), implemented locally

Duplicate Order now saves a request for the operator and source. A retry resumes
that copy with its issued UC and SO. Make another copy opens a separate request.
The additive SQL migration has only been exercised with fictional records.
[Implementation, migration and checks](docs/plans/V8.20-DUPLICATE-ORDER-RECOVERY.md).

# V8.20 — Manual order and PI recovery (SH-07), implemented locally

New Order, Import PI and customer-prefilled New PI recover the operator’s saved request.
An interrupted submission can resume with the same order, SO and original PI.
Shipping lists the operator’s requests. Duplicate Order and initial Direct Invoice
are separate follow-ups. [Implementation, fictional checks and release boundary](docs/plans/V8.20-MANUAL-ORDER-PI-RECOVERY.md).

# V8.20 — General order creation and retry recovery (SH-07) review, 8 November 2026

Fictional tests reproduced duplicate orders after a lost Create confirmation,
repeated PI uploads and an unattached UC after a failed Duplicate Order.
Chrome confirmed the Retry, Back, reload and two-tab cases. The documented
proposal starts with recoverable manual and PI drafts, then extends the same
request to Duplicate and initial Direct Invoice. This is a review-only entry.
[Findings, verification and implementation plan](docs/plans/V8.20-GENERAL-ORDER-CREATE-RECOVERY-REVIEW.md).

# V8.20 — Quote → Order recovery (SH-08) — released, 8 November 2026

Live as **`dd053d79d1161e61f4f55420c321dcf5d462cbda`**, production
`6af0400b2d921e13640ca822`. Both exact-SHA jobs PASS in
[run 42466019092 / attempt 1](https://github.com/eddiecychou/crystocraft-costing-tool/actions/runs/42466019092),
with immediate preflights before every publication. Fresh candidate/production
admin and approved-customer sign-in, data/access/refresh/runtime and real SDK
Retry checks PASS. Live existing-quote status/history is 200 read-only; customer
endpoint/private-operation access is 403. Served frontend and all 11 function
packages match the tested candidate; published Firestore source matches, Storage
and SQL unchanged. Verification changed no business records/numbers and sent no outreach.

Saved per-intent requests atomically commit SO/order/lines/receipt/link; ordinary
re-entry Open/Resumes, explicit additional orders remain separate, legacy links
are retained/unverified, and Duplicate quote drops conversion ownership. Source
validity never hides saved recovery. Thirty unit/page cases, 29 real SDK cases,
13 native Chrome scenarios, 191 Shipping, 112 RBAC, four save and 23 real invoice
compatibility cases, full prebuild/build/lint PASS.
[Contract, migration, lessons and release evidence](docs/plans/V8.20-QUOTE-ORDER-CONVERSION-RECOVERY.md).

Refresh open OC tabs. Old source-less/manual Create prevention remains SH-07;
no quote-level uniqueness, historical dedup/backfill or stock policy change.
Closeout documentation pushes use `[skip netlify]`; runtime source remains above.

# V8.20 — Quote → Order recovery (SH-08) — review only, 8 November 2026

The owner requested fictional-record review and a proposed fix before code
changes. [Findings, proposed protocol and migration/acceptance plan](docs/plans/V8.20-QUOTE-ORDER-CONVERSION-RECOVERY-REVIEW.md)
cover Back/direct-entry/two-tab creation, swallowed or late backlinks, missing
structured provenance and Duplicate quote inheriting its old order link.
Sixteen current-form/Router characterizations, seven actual SDK/current-rules
emulator cases and all 191 existing Shipping cases pass. Defect assertions are
reproductions, not implemented repairs; no live duplicate diagnosis is claimed.

Proposed next slice: one saved request per intended order, atomic order/lines/
SO/receipt/link, Open/Resume on re-entry, explicit reviewed additional orders,
and quote-copy ownership reset. No quote-level uniqueness or historical dedup.
Documented legacy-tab and ambiguous-link limits require explicit handling.
Only review documentation changed; no application/rules/SQL/production writes,
commit, push or deployment. Implementation awaits the next owner instruction.

# V8.20 — Quote to Order initialization (SH-06) — released, 8 November 2026

Live as **`97cbf5d868842cd0df4c2c1772f4f76e44f6f47e`**, production
`6af0018353779a88119df400`. Both required GitHub jobs PASS in
[run 42448353913 / attempt 1](https://github.com/eddiecychou/crystocraft-costing-tool/actions/runs/42448353913),
with immediate pre-upload checks. Fresh candidate/production admin/customer
sign-in, data, access, refresh and runtime gates PASS. Actual SDK missing-source
alert/Retry/no form/refresh and customer route refusal PASS without creating
quotes/orders or financial numbers. Served hashes match the tested candidate;
all ten backend function digests match prior production. No SQL/rules migration.

Quote header/items now apply together after startup reads, before editing/Create.
Loading/error/Retry are explicit and abandoned responses cannot replace edits.
First-tier/default/precision/validation and empty-quote manual entry remain.
Twenty new fictional cases, 41 lifecycle / 191 Shipping cases, twenty Chrome
cases and 1,099 prebuild cases/build/lint PASS.
[Ownership, verification, lessons and release evidence](docs/plans/V8.20-QUOTE-INITIALIZATION-FIX.md).

Next: bounded SH-08 conversion re-entry/backlink review, preserving intentional
multiple orders. Existing SH-05B Create-submit/navigation and invoice recovery
remain intact. Documentation closeout uses `[skip netlify]`; runtime source is
the release SHA above.

# V8.20 — Invoice retry/recovery (SH-05B) — released, 8 November 2026

**Live and verified:** release SHA `9a5d93a40c8201544a090f6cdacd4cb9cc744152`,
production `6aefde0cde2e82d8e4dbb8d0`. Both required GitHub jobs passed in
[run 42437701089 / attempt 1](https://github.com/eddiecychou/crystocraft-costing-tool/actions/runs/42437701089),
with repeated immediate preflights before each publication. The same candidate
assets and all ten Node function digests are verified in production. Fresh
admin/customer sign-in, data, access, refresh, runtime and safe API gates pass
before/after backend migration and on production.

Saved invoice requests now recover the same SI/UC after lost responses and
link/follow-up failures. Split/reissue is an explicit separate intent; historical
invoices remain intact. Root reference versions and private operation rules
reject stale saves; manual finance edits and unknown/zero amounts are protected.
SQL/rules are separately published/read back; Storage is unchanged. All 56 app
invoices, 3,755 UCs and 139 invoice audits are unchanged; no production number or
customer email was used in verification.

Verification: 18 native PostgreSQL cases, 23 actual backend/Firebase/SQL cases,
existing form/source/save/RBAC tests, ten desktop/mobile Chrome cases, 1,079
prebuild cases/build/lint and both exact-SHA jobs PASS. CI caught and the follow-up
commit fixed a Linux test teardown race before any deployment.
[Full migration, ownership, tests, lessons and release evidence](docs/plans/V8.20-INVOICE-RETRY-RECOVERY.md).
General Create/conversion lifecycle policy remains SH-06/07/08. Closeout pushes
use `[skip netlify]`; the runtime release remains the SHA above.

# V8.20 — Invoice allocator permissions (SH-05A) — released, 8 November 2026

Owner approved the bounded permission-only cleanup. The reviewed DCL transaction
is now live: PUBLIC/anon/authenticated cannot execute the SI allocator, while
service_role retains execution. Readback confirms the same OID, definition MD5,
owner, SECURITY DEFINER and pinned search path. Canonical setup now publishes
both historical/final allocator definitions with atomic private grants.
[Release and migration evidence](docs/plans/V8.20-INVOICE-ALLOCATOR-PERMISSIONS.md).

Released SQL source `47d9809d1570707cf7ff6d27ac6a199d0427a5ff` after both exact-SHA
jobs passed in [run 42400035795 / attempt 1](https://github.com/eddiecychou/crystocraft-costing-tool/actions/runs/42400035795),
with another immediate pre-application gate. All 18 actual PostgreSQL permission,
rollback, behavior and client/gateway cases, 58 combined cases and 1,071 prebuild
cases/build/lint pass. Fresh candidate and production admin/customer role,
data/access/refresh/runtime and safe UC gateway probes pass. No production
allocator call or invoice/UC number, financial-row write, role change or email.

This is SQL-only: the existing app production `6aef4852a8483858c119204f`, runtime
source `b719c7f016dafe2823a921c23951f21d2ca54c68`, and Firebase rules remain
unchanged. Runtime source/dependency equivalence and served main/Shipping/UC
hashes pass. Existing direct-SQL ERP workflow is preserved; no hosted migration
ledger was introduced. Durable per-intent allocation recovery remains the next
separate SH-05B task, preserving intentional split/reissued invoices. Historical
duplicate issuance has not been established.

# V8.20 — Internal Business Cards & Customer Files — released, 8 November 2026

Released the dedicated Customer Details section with multiple image/PDF uploads,
original filenames/bytes, categories, optional saved-contact links, grouped card
sides, notes/source/referrer/date, local previews and original downloads. Files
stay separate from Brand Assets/Product Gallery. No automatic OCR/contact changes,
marketing enrolment or outreach. [Implementation and release evidence](docs/plans/V8.20-CUSTOMER-FILES.md).

Source `b719c7f016dafe2823a921c23951f21d2ca54c68` was committed/pushed with
`[skip netlify]`; both required jobs passed in [run 42387274799 / attempt 1](https://github.com/eddiecychou/crystocraft-costing-tool/actions/runs/42387274799)
before candidate/rules/production uploads. All 1,053 prebuild tests, build and lint
pass, alongside 26 focused/UI, 13 feature emulator, 112 RBAC, seven merge and eight
local Chrome workflow checks. Candidate `6aef46cb78bedada76b0aa14` and production
`6aef4852a8483858c119204f` pass fresh admin/approved-customer configuration,
routing/data/access/refresh/runtime checks and fictional original-file checks.
The same frozen artifact is served; additive Firestore/Storage rules were
published separately and their source hashes read back exactly. QA checks confirm
real Node/Storage permissions, binary transport, tokenless objects and direct GCS
privacy. No IAM/account-permission change.

The approved [Corp Prospect attachment plan](docs/plans/V8.20-CORP-PROSPECT-ATTACHMENT-PLAN.md)
is complete: **14 file records from eight originals in 11 existing companies**,
linked to 14 saved contact IDs. All 14 reloads/previews/thumbnails and ordinary
Chrome downloads pass original name/byte/SHA256 checks. There are no missing or
duplicate file records; the seven shared original PDFs are deliberate, labelled
company associations. All original Desktop files and complete parent/contact/
notes hashes/update times are unchanged. Each file refuses customer/anonymous
API, Firestore, Storage and direct GCS access. One read-only network timeout was
recovered by reusing the saved hash record, without another upload. No real
customer/contact edits, enrolment or emails. Release/attachment documentation is
pushed separately with `[skip netlify]`; it does not redeploy the app.

Shipping allocator hardening/recovery remains a separate open plan.

# V8.20 — Customer invoice payable exports (SH-03) — released, 7 November 2026

Owner authorized the next documented Shipping correction. Customer PDF/Excel
now disclose approved Accounting Total independently of deposit visibility;
PDF words use approved payable without a deposit and outstanding with a deposit.
Absent/zero deposits still hide deposit/outstanding rows. The existing payment
helper, internal adjustment privacy and numeric precision are preserved.
[Implementation and export evidence](docs/plans/V8.20-CUSTOMER-INVOICE-PAYABLE-FIX.md):
five customer failures reproduced before the fix; all 68 invoice cases pass,
including 26 new parity cases. All 1,027 prebuild tests/build/lint pass. Twenty-six
fictional Chrome PDFs and 26 actual Excel downloads have correct totals, words,
privacy and layout. No live financial records, numbers, rules or schema changed.
Released source `96ba538ad074b16f305bc8ac351c04eadd61159e` after both jobs passed
in [run 42349909136, attempt 1](https://github.com/eddiecychou/crystocraft-costing-tool/actions/runs/42349909136).
Candidate `6aeecf97c752b76b040baf23` and canonical production
`6aeed0f424153a45fea9bb45` pass fresh admin/customer configuration, role, data,
access and refresh/runtime gates. Ten further served-renderer fictional PDF/Excel
pairs pass saved-file readback, totals/words/privacy and layout checks. The linked
release record distinguishes real sign-ins from fictional order-read overrides;
no real financial records/numbers or rules/schema changed.

The authorized [SH-05 read-only allocator review and recovery plan](docs/plans/V8.20-INVOICE-ALLOCATION-RECOVERY-REVIEW.md)
is complete. Metadata confirms a fresh SI on every call, no retry identity, and
effective PUBLIC execution despite named-role revokes. No RPC allocation or SQL
write was performed. Next: separately review/test narrow service-only privilege
hardening, then durable per-intent recovery without prohibiting split/reissued
invoices. No SH-05 implementation is included in the export release.

# V8.20 — Crystal image Delete action — released, 7 November 2026

Owner requested an actual Delete button, inspection of Corporate Gifts and
Crystocraft Range first, and removal of Archive/Restore. The
[implementation record](docs/plans/V8.20-CRYSTAL-IMAGE-DELETE.md) explains the
existing methods and the Corporate confirmation/record-first cleanup approach.
The saved/selected cover is protected, stale edits are refused and failed file
cleanup can be retried. Existing archived records remain manageable; no real
records or files were removed in development. Released source `3549d8eb552df36b7b4695d30e9f94edab152e1b`
after both jobs passed in [run 42237940132](https://github.com/eddiecychou/crystocraft-costing-tool/actions/runs/42237940132).
Firestore and Storage rules are published and read back against the source.
Production deploy `6aeded125a5cd2b7406cd6c3` passes fresh admin/customer checks and
fictional upload/cancel/delete/reload/file-cleanup verification. All four test
images/twelve files were removed; one empty hidden QA parent remains archived
for reuse. Zfour's real photographs/quote are unchanged. Full evidence is in
the implementation record.

# V8.20 — Crystal supplier costing and image management — released, 6 November 2026

Owner authorized internal per-variant supplier quotes/costing, exact Zfour reuse
and easier images, plus a study of further improvements. The
[feature record](docs/plans/V8.20-CRYSTAL-SUPPLIER-COSTING.md) documents scope,
private ownership, migration before application, verification and proposed next
improvements. Existing supplier/quote/attachment workflows are reused; customer
catalogue/API/export fields stay public-only. Image upload/retry, description,
preview/download, cover and non-destructive crop copies are released.

The reviewed in-app migration linked the existing Zfour component to the exact
Rosaline variant. Server readback preserves RMB 14.20, RMB 1,400, unknown MOQ/
lead times, notes, preference, PDF and the public draft product/variant/photos.
No duplicate records or stock changes. Local build/tests and admin/customer
read/access verification pass; the linked feature record retains evidence limits.
**Released source `65f55fcf296810544f1d30ced492e8ee96ae4227` after both required GitHub jobs passed
in [run 42215073157](https://github.com/eddiecychou/crystocraft-costing-tool/actions/runs/42215073157).**
Production deploy `6aedc4abae369969d7e55c7e` is verified on the canonical site:
fresh admin/customer access, exact Zfour quote and PDF preservation, ordinary
Chrome original-image download with byte/hash readback, and customer access
restrictions all pass. Build includes 998 passing prebuild tests. The initial
emulator-fixture project mismatch was reproduced and corrected before any
deployment; application rules were unchanged. Full evidence is in the feature record.

# V8.20 — Cleanup handoff and Crystal Components focus — 6 November 2026

Owner requested documentation before switching modules. The
[cleanup handoff](docs/plans/V8.20-CLEANUP-HANDOFF-2026-11-06.md) consolidates
completed CRM/Daily Drafts/auth/Shipping work, the final 3022bfe release, evidence
limits, lessons and open priorities. SH-03 customer no-deposit payable exports,
SI recovery and subsequent lifecycle/design work remain open; no further
Shipping correction is bundled with the focus change.

The owner then authorized internal Crystal Components supplier quotes/costing
per actual variant and easier image management, reusing existing workflows and
the specified Zfour records/PDF. Document linking before applying it; keep costs
and supplier attachments private. **Do not deploy this feature without approval.**
The handoff records business decisions and entrypoints;
[feature scope, study and pre-application migration](docs/plans/V8.20-CRYSTAL-SUPPLIER-COSTING.md)
track implementation separately. This documentation does not deploy.

# V8.20 — Financial Re-sync ownership correction — released, 6 November 2026

Owner approved the next financial Re-sync batch. Normal saving/recovery now
share the full financial projection; recovery compares raw saved facts, uses
fresh server sources and complete targeted ledger reads, skips review-required
records, and exposes read/write/readback failures and partial retry outcomes.
No historical repair, allocation, source-order write or customer export change
is included. Normal list display/exports and best-effort save clients remain.

All 40 actual UI/client/edge integration cases, two real-SDK/current-rules
fictional emulator cases and 38 desktop/mobile Chrome cases pass. Build and 916
prebuild tests, lint and 11 configuration tests pass. The exact-SHA two-job and
candidate/production gates are recorded in the
[implementation/release record](docs/plans/V8.20-INVOICE-RECONCILIATION-FIX.md).
The final authority guard also requires review when the ledger has a known
Accounting Total (including zero) but no base total and the source accounting
field is blank. Its final release supersedes the initial verified 04a713e build;
all financial writes in verification remain fictional.
Released as 3022bfe after both exact-SHA jobs in run 42200763068/attempt 1 and
fresh candidate/production admin/customer plus complete financial-read/API gates.
Production 6aedaa36685b16f6596b98e9 serves the unchanged verified candidate artifact;
source/rules/schema and historical repair boundaries are in the release record.
Next separately proposed correction is customer no-deposit accounting-payable
print/Excel parity (SH-03).

# V8.20 — Shipping PI source/ERP ownership correction — released, 6 November 2026

Owner authorized the review's SH-01/02 fixes, fictional tests, push/deployment
after both required GitHub jobs and verification. Each import now owns its
file/result/busy state and ERP comparison. Failed replacement keeps the prior
attachment and draft, and stale comparisons/adoption cannot cross imports or SOs.
All 149 existing plus 22 new Shipping regressions, 22 fictional Chrome cases and
876 prebuild tests/build pass; lint and 11 configuration cases pass. Release
checks are tracked in the
[correction record](docs/plans/V8.20-SHIPPING-PI-OWNERSHIP-FIX.md).
Released as 6f3ec3e after both exact-SHA GitHub jobs and fresh candidate/production
admin/customer checks pass. Production 6aed66d05bac0556f9ab58e0 serves the frozen
artifact. Six additional actual production PI stages pass with intercepted
fictional extraction/ERP responses and zero mutation attempts. First-attempt
production browser timeouts are retained; unchanged sequential checks pass.
The financial, SI recovery and quote/Create review findings remain separately
scoped. No live PDF upload, order/invoice creation, stock write or email is a QA
action. The preceding review documentation is preserved with this release work.
Next proposed work is the financial Re-sync projection/comparison/recovery
correction, followed by customer accounting-payable export parity. No financial
code change or historical repair is included in this PI release.

# V8.20 — Shipping health/ownership review — completed, fixes proposed, 6 November 2026

Owner requested fictional records, documented gaps and a prioritized plan before
code changes. Clean review baseline dbd107ae; all 149 existing Shipping tests pass.
Thirty-three additional current-behavior characterizations reproduce normal controls
and uncovered intersections: PI file/result and ERP-check identity, customer
accounting-total exports without deposit, incomplete financial Re-sync, direct-SI
recovery, quote initialization and Create/conversion re-entry ownership.

The affected mechanisms predate recent extractions; this is not evidence that the
presentation cleanup introduced them. Keep the saved-order isolation/atomic-save
protections. Pause further markup extraction; proposed order is PI matching and
financial contract corrections, SI recovery, then quote/Create lifecycle, followed
by separately designed concurrency/durable synchronization and broader maintenance.
No application/test/config edits, live business data changes, commit, push or
deployment are included in this review. New diagnostics remain ignored/local;
the ownership, reproduction steps, evidence limits and proposed acceptance gates
are [documented here](docs/plans/V8.20-SHIPPING-HEALTH-OWNERSHIP-REVIEW-2026-11-06.md).

# V8.20 — Shipping page header/navigation cleanup — released, 6 November 2026

Owner-authorized presentation extraction is released as af53c1b3. Both
exact-SHA jobs, 854 prebuild tests and fresh candidate/production role gates pass.
Production 6aed52a2648f23bb80c1247e. ShipmentPageHeader owns title/actions/feedback/
tabs; ShipmentForm retains all state, allocation, guarded loading, atomic saves
and actual tab content. All 139 original/extracted shipping cases and 10 new
navigation cases pass, with independent source restoration, 17 Chrome cases,
44 identical screenshot pairs and 854 prebuild tests/build.
[Scope, ownership, verification and release state](docs/plans/V8.20-SHIPMENT-NAVIGATION-CLEANUP.md).

# V8.20 — Shipping saved-header mapping cleanup — released, 6 November 2026

Owner-authorized extraction is released as 6a232360. Both exact-SHA GitHub
jobs, 844 prebuild tests and fresh candidate/production admin/customer gates pass.
Production 6aed4723913fa98c970baa10. orderEditFields owns the exact saved-header
whitelist and fallbacks;
ShipmentForm retains guarded loading, state, allocation and atomic-save workflow.
All 128 original/extracted shipping cases and 11 new mapping cases pass.
[Scope, parity, tests and release state](docs/plans/V8.20-SHIPMENT-HEADER-MAPPING-CLEANUP.md).

# V8.20 — Shipping loading and atomic save correction — released, 6 November 2026

Owner-authorized repair is released as 0fec1ff9. Both exact-SHA GitHub jobs,
833 prebuild tests, actual SDK/offline/browser cases and fresh candidate/production
admin/customer gates pass. Production 6aed3f2ad3f91761546b936e.
Editors are scoped to order identity, incomplete/failed reads block editing with
Retry, and existing-order header/lines commit as one batch. Slow saves remain
pending until acknowledged; failures retain edits, and financial follow-up is
ordered after the commit. No historical order/stock data repair is included.
[Behavior, tests, limits and release evidence](docs/plans/V8.20-SHIPPING-LIFECYCLE-FIX.md).

# V8.20 — Shipping lifecycle review completed — 6 November 2026

Review on 4d675ce reproduced six faulty loading states with two normal controls.
One fictional Save confirmed stale A data can target B's order and lines.
Eight save diagnostics characterized partial completion, timeout navigation
and financial invocation, including delayed line queries. The relevant loader
and save primitives match pre-extraction source. Proposed repairs begin with
order-loading isolation, followed by a separate save-consistency review.
[Evidence and repair sequence](docs/plans/V8.20-SHIPPING-LIFECYCLE-REVIEW-2026-11-06.md). Review documentation is included with the subsequent authorized correction.

# V8.20 — Shipping line classification cleanup — released, 6 November 2026

Shipping line classification uses a dedicated payload helper.
ShipmentForm owns allocation, persistence and failure handling. All 77 form
cases, fictional Chrome checks and 805 build tests passed. Both GitHub jobs passed on c6a7dc93;
candidate and production passed fresh admin/customer verification.
Production 6aec9dda3a8399cb30f36448. [Release evidence](docs/plans/V8.20-SHIPMENT-LINE-CLASSIFICATION-CLEANUP.md).

# V8.20 — Shipping new-order mapping cleanup — released, 6 November 2026

Shipping new-order mapping uses a dedicated payload helper.
ShipmentForm owns allocation, persistence and failure handling. All 77 form
cases, fictional Chrome checks and 803 build tests passed. Both GitHub jobs passed on d1c0a435;
candidate and production passed fresh admin/customer verification.
Production 6aec987306e868ea5269745c. [Release evidence](docs/plans/V8.20-SHIPMENT-CREATE-PAYLOAD-CLEANUP.md).

# V8.20 — Shipping invoice registry mapping cleanup — released, 5 November 2026

Shipping invoice registry mapping uses a dedicated payload helper.
ShipmentForm owns allocation, persistence and failure handling. All 77 form
cases, fictional Chrome checks and 799 build tests passed. Both GitHub jobs passed on a3cacc55;
candidate and production passed fresh admin/customer verification.
Production 6aec66088e27e1d8a201310b. [Release evidence](docs/plans/V8.20-INVOICE-REGISTRY-MAPPING-CLEANUP.md).

# V8.20 — Shipping saved-order fields cleanup — released, 5 November 2026

Shipping saved-order fields uses a dedicated payload helper.
ShipmentForm owns allocation, persistence and failure handling. All 77 form
cases, fictional Chrome checks and 796 build tests passed. Both GitHub jobs passed on 6b36fa4b;
candidate and production passed fresh admin/customer verification.
Production 6aec44cca5d8b1b026a78fd2. [Release evidence](docs/plans/V8.20-SHIPMENT-SAVE-PAYLOAD-CLEANUP.md).

# V8.20 — WooCommerce UC Registry autofill cleanup — released, 5 November 2026

WooCommerce UC Registry autofill uses a dedicated payload helper.
ShipmentForm owns allocation, persistence and failure handling. All 77 form
cases, fictional Chrome checks and 795 build tests passed. Both GitHub jobs passed on 23debc73;
candidate and production passed fresh admin/customer verification.
Production 6aec3b10782eca949f64f77c. [Release evidence](docs/plans/V8.20-WOO-REGISTRY-PAYLOAD-CLEANUP.md).

# V8.20 — Shipping PI field mapping cleanup — released, 5 November 2026

PI header mapping now uses a dedicated helper. ShipmentForm owns the
request, line matching, ERP comparison and persistence. All 75 form cases,
Chrome parity checks and 793 build tests passed. Both GitHub jobs passed on f1a316a7;
candidate and production passed fresh admin/customer verification.
Production 6aebe37b4a3c371c3da21646. [Release evidence](docs/plans/V8.20-SHIPMENT-PI-HEADER-MAPPING-CLEANUP.md).

# V8.20 — Shipping PI file preparation cleanup — released, 5 November 2026

PI upload file encoding now has a dedicated helper. ShipmentForm owns
the request, matching, ERP comparison and persistence. All 73 form cases,
seven Chrome file cases and 791 build tests passed. Both GitHub jobs passed on 13693b6a;
candidate and production passed fresh admin/customer verification.
Production 6aeb68cb73451dbe389b5a19. [Release evidence](docs/plans/V8.20-SHIPMENT-PI-FILE-PREPARATION-CLEANUP.md).

# V8.20 — Shipping PI Upload cleanup — released, 5 November 2026

The PI Upload panel now has a dedicated component. ShipmentForm owns the
import handlers, matching, ERP comparison logic and persistence. All 72 form
cases, visual parity checks
and 790 build tests passed. Both GitHub jobs passed on 96d51845;
candidate and production passed fresh admin/customer verification.
Production 6aeb5f2194bdfa2c2fdb0d43. [Release evidence](docs/plans/V8.20-SHIPMENT-PI-UPLOAD-CLEANUP.md).

# V8.20 — Shipping Customer card cleanup — released, 5 November 2026

The Customer card now has a dedicated component. ShipmentForm owns selection,
destination autofill, creation and persistence. All 69 form cases, ten visual pairs
and 787 build tests passed. Both GitHub jobs passed on e01dc0c4;
candidate and production passed fresh admin/customer verification.
Production 6aeb55a99dea3a414a3ffd88. [Release evidence](docs/plans/V8.20-SHIPMENT-CUSTOMER-CARD-CLEANUP.md).

# V8.20 — Shipping Deposit Paid cleanup — released, 4 November 2026

Deposit Paid now has a dedicated component. ShipmentForm owns state,
validation and persistence. All 68 form cases, ten visual pairs
and 786 build tests passed. Both GitHub jobs passed on 9f33eb9c;
candidate and production passed fresh admin/customer verification.
Production 6aea882fa16e96fd3e96b166. [Release evidence](docs/plans/V8.20-SHIPMENT-DEPOSIT-PAID-CLEANUP.md).

# V8.20 — Shipping Accounting Total cleanup — released, 4 November 2026

Accounting Total now has a dedicated component. ShipmentForm owns invoice
visibility, calculation, validation and persistence. All 67 form cases, 12 visual pairs
and 785 build tests passed. Both GitHub jobs passed on f6f1d078;
candidate and production passed fresh admin/customer verification.
Production 6aea8261562bea3f869a5d24. [Release evidence](docs/plans/V8.20-SHIPMENT-ACCOUNTING-TOTAL-CLEANUP.md).

# V8.20 — Shipping Discount cleanup — released, 4 November 2026

The Discount row now has a dedicated component. ShipmentForm owns the
conversion, rounding and persistence. All 65 form cases, 12 visual pairs
and 783 build tests passed. Both GitHub jobs passed on b16004ff;
candidate and production passed fresh admin/customer verification.
Production 6ae9feb7e1db50d4ecd49917. [Release evidence](docs/plans/V8.20-SHIPMENT-DISCOUNT-CLEANUP.md).

# V8.20 — Read-only Order Totals cleanup — released, 3 November 2026

The subtotal, PI comparison, charges and final total use display components.
ShipmentForm owns calculation, formatting and edit controls. Source restoration,
62 before/after form cases, ten visual pairs and the 780-test build pass.
Both required GitHub jobs passed on 53a79502; fresh admin/customer
checks passed on candidate and production. Production 6ae9c8ca390ffb9f923f82d6.
[Release evidence](docs/plans/V8.20-ORDER-TOTALS-ROWS-CLEANUP.md).

# V8.20 — Line row editor cleanup — released, 3 November 2026

ShipmentLineRow renders the editable row. ShipmentForm owns row identity,
matching, the picker and writes. Source restoration, 60 before/after form cases,
visual comparisons and the 778-test build pass. Both required GitHub jobs passed on ff833872; fresh admin/customer
checks passed on candidate and production. Production 6ae9bce8cfeedc7b6609824c.
[Release evidence](docs/plans/V8.20-LINE-ROW-EDITOR-CLEANUP.md).

# V8.20 — Line Items & Reconciliation header cleanup — released, 3 November 2026

The header now renders through a controlled component. ShipmentForm owns
line state and callbacks. Source restoration, 58 before/after form cases,
visual comparisons and the 776-test build pass. Both required GitHub jobs passed on 02c7be0e; fresh admin/customer
checks passed on candidate and production. Production 6ae9b6305c8f573357f5f9fe.
[Release evidence](docs/plans/V8.20-LINE-ITEMS-HEADER-CLEANUP.md).

# V8.20 — Destination and Remarks cleanup — released, 3 November 2026

Destination and Remarks moved into controlled components. The parent
owns customer autofill and persistence. Source restoration, 56 form cases,
42 invoice cases and the 774-test build pass. Both required GitHub jobs passed on 4fb06ded; fresh admin/customer
checks passed on candidate and production. Production 6ae9a8054e1578552fdd391f.
[Release evidence](docs/plans/V8.20-DESTINATION-REMARKS-CLEANUP.md).

# V8.20 — Schedule & Terms cleanup — released, 3 November 2026

Schedule & Terms moved to a controlled presentation component. The parent
retains status confirmation, state, validation and saves. Exact restoration,
54 baseline/current form cases, eight Chrome visual pairs and 770 build tests
pass. Both required GitHub jobs passed on ea02b563; fresh admin/customer
checks passed on candidate and production. Production 6ae9790eb203a227882af51a.
[Release evidence](docs/plans/V8.20-SCHEDULE-TERMS-CLEANUP.md).

# V8.20 — Save and customer navigation corrections — released, 3 November 2026

Owner approved all four audit findings. Current-total invoice save validation,
submit-adjacent errors, customer-ID page isolation/abandoned-read guards and
storageKey-scoped section preferences are corrected. Baseline red/green actual-
page/component proof; 64 shipping, 115 customer-workspace and complete 767-test
prebuild/build pass, with no-undef/config checks. Both exact-SHA GitHub jobs pass
for 37ea5b2a in run 41580400699, attempt 1. Candidate 6ae969218f8c560b1f3abec1 and
production 6ae96a0cb0c9affe796b5b93 pass all fresh core/shipping roles and QA
customer preference/return/mobile checks. Same artifact reused, CSS/server/rules
unchanged; served index-CGe-TLx8.js and config verified. Final fresh check 3 Nov 16:01:36 AEDT / 3 Nov 13:01:36 HKT.
No QA business saves, allocations, stock changes, AI calls or emails. Normal QA
login telemetry may update. Historical financial review remains separate; next
proposed cleanup is Schedule & Terms. Closeout docs skip deployment.
[Scope and release evidence](docs/plans/V8.20-SAVE-AND-CUSTOMER-NAVIGATION-FIXES.md).

# V8.20 — Cleanup health review — open corrections, 3 November 2026

Owner requested current cleanup success/regression assessment and next steps.
Existing prebuild/build (740 TAP assertions plus script checks), no-undef,
11 config checks, both exact-SHA GitHub jobs and fresh production admin/customer
core/read-only shipping checks pass. No regression found in the reviewed
presentation/auth extractions. New actual-form assertions nevertheless confirm
an invoice-save regression from the separate Woo total preservation repair;
an older hidden save-error path masks it. Actual customer-page diagnostics also
confirm pre-existing late-response A/B data mismatch and per-customer collapse
state leakage. No live writes beyond normal QA sign-in telemetry, app changes,
push or deployment. Correct save validation/feedback and customer navigation
isolation before resuming Schedule & Terms. Findings remain open; review notes
are local until committed. [Assessment and evidence](docs/plans/V8.20-CLEANUP-HEALTH-REVIEW-2026-11-03.md).

# V8.20 — Woo invoice metadata — released/read-only review, 3 November 2026

Owner approved the focused checkout-total/HKD-payout fix and read-only audit.
Seven added app lines preserve values and skip registry fill when the saved
total is unknown; allocation, backend, rules and calculations remain. Frozen
original fails 18 targeted assertions; fixed code passes all 38 reference/Woo
cases, shipping 51, invoice 40, packing 30, config 11 and no-undef. Review of 12
Woo orders found three invoiced registry discrepancies, six separate pending
blank entries, one unmatched application invoice and absent structured historical
HKD payouts. No historical correction. Detailed references stay in ignored QA
output. Both exact-SHA jobs pass for 159c4d8d in run 41572034209, attempt 1;
full build/preflights pass. Candidate 6ae955196e758e46b20491fc and production
6ae9569d43464c76270ec92e pass all fresh role/core/read-only Woo gates. Frozen
artifact reused, CSS/server/rules unchanged, index-C22C7ABs.js/config verified.
Final fresh check 3 Nov 14:39:46 AEDT / 11:39:46 HKT.

The follow-up at 14:41:58 AEDT / 11:41:58 HKT observes concurrent non-QA activity:
11 invoiced/1 pending, eight registry review entries and one unmatched app invoice.
All five newly observed allocations predate publication. Both snapshots and
actor flags are preserved; no historical writes by this task. Docs closeout skips
deploy. [Scope/audit/release](docs/plans/V8.20-WOO-INVOICE-DATA-FIX.md).

# V8.20 — Document References cleanup — released, 3 November 2026

Owner approved a careful, bounded extraction of the shipping/order Document
References panel. New controlled component; all allocation, revision state,
focus, validation, saves and stock/financial logic stay in ShipmentForm. Exact
source restoration, 507 other protected files unchanged; parent 1420→1359 lines.
Nineteen actual-page cases pass against original/extracted source, existing
40 invoice/30 packing cases and no-undef pass, and eight desktop/mobile states
are pixel/DOM/geometry identical. Fresh baseline shipping checks pass with
unsaved blank-form edits and view/focus/refresh only on saved orders. A separate
pre-existing WooCommerce whitelist gap is recorded in TECH-DEBT, with no live
financial audit/correction. Both exact-SHA jobs pass for 42fdaa51 in run
41566591374, attempt 1; full prebuild/build and immediate upload preflights pass.
Candidate 6ae948c9247cc9b0d26c9439 and production 6ae94a7cb69292fea7bcb354 pass
all fresh admin/approved-customer core and shipping/reference/focus gates.
Same frozen artifact reused, CSS/server source unchanged, served index-DLJqFLKx.js
and Firebase probes verified; production ready/current. Final fresh check
3 Nov 13:48:03 AEDT / 10:48:03 HKT. No live numbers, orders, invoices, stock or
emails were created/changed by QA. Docs closeout skips deployment; Schedule &
Terms and the separate Woo accounting repair remain proposed.
[Scope and release evidence](docs/plans/V8.20-SHIPMENT-REFERENCES-CLEANUP.md).

# V8.20 — Shipment display cleanup — released, 3 November 2026

The docs-only closeout 4ca351b2 later failed customer-merge-emulator in the Los
Angeles task-mirroring cases (run 41493089982); product-search passed. Separate
QA-only work resets the page SDK/cache along with server data and adds an
isolation regression that fails against the old harness. All 22 prior case
bodies remain byte-identical; 67 local guards/page/timezone cases pass. Production
and all frozen shipping artifacts remain unchanged. QA source 97547527 passes
both required jobs on attempt 1 in run 41495678616; all 67 Linux workspace cases
and all subsequent emulator suites pass. release:ci -- --wait passes. The old
intermittent SDK trigger remains unconfirmed; the isolation gap is closed.
[Investigation and limits](docs/plans/V8.20-WORKSPACE-CI-RELIABILITY.md#3-november-documentation-closeout-failure--reset-the-page-client-too).

First authorized shipping presentation slice moves ERP comparison and stock
status badge to components/shipping/ShipmentReconciliation.jsx. Parent owns all
reads/state/adoption, status warnings, totals, deposits, allocation/saves and
stock transactions. Restoring markup/imports recovers the full page exactly;
page 1484→1420 lines, other 506 protected files unchanged. Thirteen component
cases pass against original/extracted JSX, 40 invoice and 30 packing/PO cases
pass before/after, lint passes, and eight desktop/mobile pairs are pixel/DOM /
geometry identical. Read-only live checker baseline passes; no business writes.
Both exact-SHA jobs PASS for 8551bc98 in run 41490522130, attempt 1; full build
and immediate CI preflights pass. Candidate 6ae8c8267c8fe2fc6a1a2daf and production
6ae8c93578ac83f9425cab85 pass fresh admin/approved-customer and read-only shipping
gates. Same static/server inputs reused; both CSS assets and all server source
unchanged. Served index-CpYTLU-M.js and Firebase probes verified; production
ready/current. Final fresh check 3 Nov 04:34:59 AEDT / 01:34:59 HKT. No order,
stock, invoice, import or email action was performed. Docs closeout skips deploy.
[Scope and evidence](docs/plans/V8.20-SHIPMENT-DISPLAY-CLEANUP.md).

# V8.20 — Refinement shared-auth cleanup — released, 3 November 2026

The authorized discuss-outreach-draft cleanup delegates its existing marketing
gate to requireModule. Master/per-draft chat history, writing memory, prompts,
provider/retry settings, null unchanged fields and validation remain identical.
Restoring only auth blocks reproduces the endpoint exactly; other 506 protected
files are unchanged. All 38 contracts pass before/after, plus 119 AI-writer,
11 configuration and whole-source lint checks. Shared live QA now supports both
AI endpoints with empty input and never generates drafts or sends mail.
Initial 3b51c605 correctly blocked on an existing workspace audit
read timeout in run 41475038991; product-search passed. A QA-only independent
server read retains the original assertion/deadlines and passes all 63 local
workspace/guard/timezone cases. The low-level SDK trigger remains unconfirmed.
Both exact-SHA jobs then PASS for 671f5e51 in run 41477279696, attempt 1;
the Linux audit completes and all assertions/deadlines remain. Full build and
immediate preflights pass. Candidate 6ae8b58feccaf7aa781cd616 and production
6ae8b6a3e47a34e85211e79c pass fresh admin/approved-customer checks, both API
auth probes, routing/data/access/refresh/runtime gates. Same static/server inputs
reused; served index-Nat4uT0B.js and Firebase probes verified; production current.
Final fresh check 3 Nov 03:15:18 AEDT / 00:15:18 HKT. Rules unchanged; docs
closeout skips deployment. Other auth migrations and shipping display work remain
proposed, with no financial/stock logic changes authorized by this slice.
[Scope and release record](docs/plans/V8.20-REFINEMENT-AUTH-CLEANUP.md).

# V8.20 — Topic-drafting shared-auth cleanup — released, 3 November 2026

Owner approved the next single-endpoint migration. draft-outreach-topic now
delegates to existing requireModule(req, 'marketing'); method/config ordering,
prompts, model settings, retries and responses remain identical. Reversing only
the auth extraction restores the original file exactly; other 506 protected
app/rule files are unchanged. All 34 contracts pass before/after on Node 22,
plus 119 AI-writer, 11 config and whole-source lint checks. No live model calls
or customer emails are used by QA. Both exact-SHA jobs PASS for 1e54da81 in run
41464002344, attempt 1; full build and immediate CI preflights pass. Candidate
6ae8a1d74b12188fcd1b4803 and production 6ae8a2edc2ddfe6934a13904 pass fresh QA
admin/customer sign-in, profile, data/access/refresh/runtime and safe endpoint
checks. Identical static/server inputs were reused; main asset index-loDf9w29.js
and both Firebase probes verified. Production ready/current; final fresh check
3 Nov 01:51:35 AEDT / 2 Nov 22:51:35 HKT. Rules unchanged, docs closeout skips
deployment. Next proposed migration is the refinement endpoint only.
[Scope and release evidence](docs/plans/V8.20-TOPIC-AUTH-CLEANUP.md).

# V8.20 — Access-control contract matrix — QA only, 3 November 2026

Owner-approved tests/docs batch pins existing human role/module decisions across
the real client/shared helper, both Daily Drafts master-message AI endpoints and
relevant Firebase rules. Node 22 passes 31 offline cases; isolated Firestore/Storage
passes 15 cases / 180 read/create authorization decisions. Marketing draft/AI access
and customers CRM access remain distinct. Profile-error, service-identity and
account-lifecycle limits are documented; no app/auth/rules/permission changes.
Both required GitHub jobs now run the new checks; prebuild runs the offline suite.
QA/docs commit fbca48fe is pushed with [skip netlify]; both exact-SHA jobs PASS
in run 41460026338, attempt 1, confirmed by release:ci -- --wait. All 507 protected
application/rule files remain byte-identical. Netlify readback still reports
ready/current 6ae886d9008d59024fdead2f; no app deployment occurred. The published
app remains the prior verified bulk-toolbar release below; docs closeout also
skips deployment.
[Matrix](docs/reference/ACCESS-CONTROL-MATRIX.md),
[scope and verification](docs/plans/V8.20-ACCESS-CONTRACTS.md),
[remaining cleanup plan](docs/plans/OC-MAINTENANCE-CLEANUP-PLAN.md).
Next proposed slice is one draft-outreach-topic shared-helper migration, separately
authorized; no real customer email or AI request is involved in this batch.

# V8.20 — Daily Drafts bulk-toolbar cleanup — released, 2 November 2026

Pending Review heading/count, bulk editor/progress/errors and Clear controls now
live in DailyDraftsPendingToolbar.jsx. State, sequential AI calls, target snapshots,
edit/history updates, timers and confirmation/delete remain unchanged in the page.
Restoring 44 markup lines/imports recovers the baseline exactly. All 94 baseline
real-page and 119 post-extraction AI-writer cases pass; 12 new cases pass on Node
22. Full build, lint/config and six pixel-identical desktop/mobile states pass.
Both exact-SHA GitHub jobs PASS on 24b6e10b in run 41446795119, attempt 1, with
immediate preflight before both uploads. Candidate 6ae885d5d149a96441e4be3f and
production 6ae886d9008d59024fdead2f pass fresh admin/customer routing, data,
access, refresh and runtime gates; identical artifact, CSS/server unchanged.
Served bundle /assets/index-B-KKw-76.js; final role check 2 Nov 23:53:05 AEDT /
20:53:05 HKT. Both live queues were empty, correctly hiding Bulk/Clear; populated
controls/actions were verified fictionally, without live rewrites/deletions,
emails or business writes. Production ready/current; docs closeout [skip netlify].
Next proposed debt work: access-control contract matrix before shared-auth changes.
[Scope, verification limits and release evidence](docs/plans/V8.20-DAILY-DRAFTS-BULK-CLEANUP.md).

# V8.20 — Daily Drafts Pending Review cleanup — released, 2 November 2026

Pending Review card markup now lives in DailyDraftReviewCard.jsx. State, derived
fields, callbacks and all send/write workflows remain in the page. Restoring 345
markup lines/imports recovers the whole baseline exactly. All 82 baseline real-page
and 107 post-extraction AI-writer cases pass, including 22 new cases on Node 22;
full build, lint/config and six pixel-identical desktop/mobile states pass.
Both exact-SHA GitHub jobs PASS on 21dbd35b in run 41431411116, attempt 1, with
immediate preflight before both uploads. Candidate 6ae86ab33d1e0c912f7aa4ad and
production 6ae86b8db605d6feb9109b12 pass fresh admin/customer routing, data,
access, refresh and runtime gates; identical artifact, CSS/server unchanged.
Served bundle /assets/index-BTr-hBtc.js; final fresh role check 2 Nov 21:55:59 AEDT /
18:55:59 HKT. Both live queues were empty (Sent 188); populated cards/actions
were verified with fictional services, not seeded records or live customer sends.
No live emails, AI calls, uploads or business writes. Production ready/current;
documentation closeout uses [skip netlify].
[Scope, limits and release evidence](docs/plans/V8.20-DAILY-DRAFTS-PENDING-CLEANUP.md).

# V8.20 — Daily Drafts master refinement cleanup — released, 2 November 2026

Master chat presentation now lives in DailyDraftsMasterChat.jsx. State, AI
requests/history/prompt payloads, master updates and pending-rule approval remain
unchanged in DailyDrafts. Restoring 38 markup lines reproduces the whole baseline
exactly. All 60 baseline real-page and 85 post-extraction AI-writer cases pass;
full build, lint/config and six pixel-identical desktop/mobile states pass.
Both exact-SHA GitHub jobs PASS on 88c3908f in run 41426640839, attempt 1, with
immediate preflight before both uploads. Candidate 6ae8626db77f4d72d057b30e and
production 6ae863fb6fc701247f722ade pass fresh admin/customer routing, data,
access, refresh and runtime gates using the identical artifact; CSS/server unchanged.
Served bundle /assets/index-BTdjZ3UT.js; final fresh role check 2 Nov 21:25:13 AEDT /
18:25:13 HKT. Live QA exercised a fictional unsaved master/chat on each origin
(button on candidate, Enter on production); pending/sent UI counts stayed 0/188.
No recipient drafts, emails, rule/template saves or uploads. QA state cleared by
refresh; production ready/current. Documentation closeout uses [skip netlify].
[Scope and release evidence](docs/plans/V8.20-DAILY-DRAFTS-REFINEMENT-CLEANUP.md).

# V8.20 — Daily Drafts attachment-controls cleanup — released, 2 November 2026

Product/link controls and master image upload/gallery/selection markup now live
in DailyDraftsAttachments.jsx. State, storage, public-image filtering, the two-image
cap and generated-draft payloads remain unchanged in DailyDrafts; refinement chat
is the next proposed slice. Restoring 107 markup lines reproduces the baseline
exactly. All 48 baseline real-page and 73 post-extraction AI-writer cases pass;
full build, lint/config and six pixel-identical desktop/mobile screenshot pairs pass.
Both exact-SHA GitHub jobs PASS on 8d374b2f in run 41419241784, attempt 1, with
immediate preflight before both uploads. Candidate 6ae855a551cc1baef0753002 and
production 6ae856cd6949380e82014b89 pass fresh admin/customer routing, data,
access, refresh and runtime gates; identical artifact, CSS/server unchanged.
Served bundle /assets/index-hQwgjLHL.js; final role verification 2 Nov 20:27:52 AEDT /
17:27:52 HKT. Live QA used unsaved product/link controls only: no uploads, AI calls,
template/business writes or customer emails. Production is ready/current;
documentation closeout uses [skip netlify].
[Scope and release evidence](docs/plans/V8.20-DAILY-DRAFTS-ATTACHMENTS-CLEANUP.md).

# V8.20 — Daily Drafts topic-composer cleanup — released, 2 November 2026

Saved-topic/topic controls and master subject/body markup now live in two
controlled components in DailyDraftsComposer.jsx. State, AI/prompt/template
handlers and payloads remain unchanged in DailyDrafts; attachments and refinement
chat stay for later slices. Whole-page source recovery is exact. Nine new + 28
existing real-page cases pass against the baseline; all 62 AI-writer cases,
full prebuild/build, lint/config and desktop/mobile DOM/control/geometry pass.
Both required GitHub jobs PASS on c862d75e in run 41414342463, attempt 1, with
immediate preflight before each upload. Candidate 6ae84c787326baeb323bf812 and
production 6ae84dc8285ac6ba3878747c pass fresh admin/customer routing, data,
access, refresh and runtime gates; identical artifact, CSS/server unchanged.
Served bundle /assets/index-KHQETcTh.js; final role check 2 Nov 19:50:47 AEDT /
16:50:47 HKT. Safe live composer checks used selection and unsaved text only;
no AI calls, template/business writes or customer emails. Production ready/current;
release documentation is pushed with [skip netlify].
[Scope and evidence](docs/plans/V8.20-DAILY-DRAFTS-COMPOSER-CLEANUP.md).

# V8.20 — workspace CI deadline repair — verified, QA only, 2 November 2026

Owner approved the next cleanup priority: diagnose/fix the recurring workspace
emulator stall while preserving app behaviour and all assertions. Ten unchanged
Node 22.23.4 workspace runs and the full UTC emulator sequence pass locally;
cause remains unconfirmed. Named, bounded QA steps now expose the missing phase
on the Linux runner; local diagnostics + all workspace/timezone cases pass.
Diagnostic Linux run 41404582774 passed both jobs first attempt. Confirmed
unbounded-await/process gaps are now repaired with named deadlines and a 90s
parent watchdog, preserving all assertions. Eight guard regressions include a
real blocked test worker, false-success prevention and descendant cleanup;
the full guarded local emulator sequence and final workspace command pass.
Both required GitHub jobs PASS on final QA source 31dbd725 in run 41407404097,
attempt 1; exact-SHA release checker PASS. Linux retains all 22 real-page and
33 timezone cases, plus eight safeguard cases, with zero failures/skips. The
intermittent trigger is still unconfirmed and remains recorded for observation.
Production 6ae8075a5dbf2de9ce84e74f stays ready/current (2 Nov, 18:41 AEDT /
15:41 HKT); src/server/rules/workflow are unchanged and no app was deployed.
[Investigation and evidence](docs/plans/V8.20-WORKSPACE-CI-RELIABILITY.md).

# V8.20 — Daily Drafts standing-rules cleanup — released, 2 November 2026

Standing-rules presentation moves into DailyDraftsStandingRules; all state,
loading, approvals, rule writes and prompt assembly remain in DailyDrafts.
Restoring the 73 markup lines/imports recovers the original page exactly.
Twelve new + sixteen existing real-page cases pass before/after; all 53
AI-writer cases, full prebuild/build, lint/config and desktop/mobile DOM/control/
geometry checks pass. Both exact-SHA GitHub jobs PASS on c5fdc13f (run
41383016404, attempt 2), rechecked immediately before both uploads. Candidate
6ae8061b68d6e35567109c93 and production 6ae8075a5dbf2de9ce84e74f pass fresh
admin/customer routing, data, access, refresh and runtime gates using the same
artifact; served bundle /assets/index-BMmsRtnh.js. Both origins load three active
rules and pass unsaved-input retention/editor Cancel checks. No live rule or
business record changed, and no email sent. Production is ready/current; final
role verification 2 Nov, 14:49:43 AEDT / 11:49:43 HKT. The recurring workspace
CI stall needed an unchanged-SHA retry and is recorded separately in TECH-DEBT;
it remains a proposed QA reliability follow-up, not a presentation change.
[Scope and release evidence](docs/plans/V8.20-DAILY-DRAFTS-STANDING-RULES-CLEANUP.md).

# V8.20 — Daily Drafts Sent-history cleanup — released, 2 November 2026

The next slice extracts Sent rows/engagement badges/reply presentation and the
shared Lead/Customer badge. All state, reply channels, logging, reads, generation
and sending remain in the original page. Restoring moved source/imports recovers
the entire baseline page exactly. Eight Sent + eight targeting real-page cases
pass before/after; desktop/mobile closed/open DOM/control/geometry and PNG bytes
match. Full build, 41 AI-writer cases, lint/config and complete local emulator
command pass. Both exact-SHA GitHub jobs PASS on d3afd4c3 (run 41376548278,
attempt 2), rechecked immediately before candidate/production uploads.
Candidate 6ae7f57e7ef9c6e7979349dc and production 6ae7f6d3a23873c972a1727d pass
fresh admin/customer routing, data, access, refresh and runtime gates using the
same artifact; served bundle /assets/index-DfJEcGJX.js. Both origins load 188 Sent
rows and pass reply-form open/channel/cancel checks. No reply logged, draft
generated or email sent; Firebase rules/indexes and business records unchanged.
Production is ready/current; last role verification 2 Nov, 13:39:15 AEDT /
10:39:15 HKT. Broader Daily Drafts batch remains open.
[Scope and release evidence](docs/plans/V8.20-DAILY-DRAFTS-SENT-CLEANUP.md).

# V8.20 — Daily Drafts targeting cleanup — released, 2 November 2026

The next maintenance slice extracts audience/category controls, targeting note,
prior-contact opt-in and generation-button markup into DailyDraftsTargeting.
The parent keeps all state, filtering, generation and sending. Fifty markup
lines moved unchanged apart from indentation; restoring them reproduces the
original whole page source exactly. Eight real-page cases pass before/after;
all 33 AI-writer cases, full prebuild/build, whole-source no-undef and 11 Firebase
configuration cases pass. Original/extracted DOM, control states and geometry
match in empty/active states at 1280px and 375px; paired active PNGs are identical.
Both required GitHub jobs PASS on a0a837ce (run 41333897585, attempt 1), rechecked
before each upload. Candidate 6ae77dded7781365c8799c29 and production
6ae77fbd8c17fd401ca01747 pass fresh admin/customer routing, data, access and
refresh gates using the same 431-file artifact. Live Daily Drafts loads its lists
and gating at desktop/375px without overflow or runtime errors. No real emails,
live AI/draft generation or business-record writes; rules/indexes unchanged.
Verified 2 Nov 2026, 05:12:27 AEDT / 02:12:27 HKT.
[Implementation and release evidence](docs/plans/V8.20-DAILY-DRAFTS-TARGETING-CLEANUP.md).
The broader Daily Drafts batch remains open in the maintenance plan.

# V8.20 — documentation and cleanup handoff — 1 November 2026

[Current handoff](docs/plans/V8.20-SESSION-HANDOFF-2026-11-01.md) consolidates portal
follow-up, the size review, released CRM maintenance, customer spacing and lead
history repair, while linking the earlier V8.19/V8.20 business/release record.
The [cleanup roadmap](docs/plans/OC-MAINTENANCE-CLEANUP-PLAN.md) records the completed
first batch and proposed Daily Drafts presentation, server auth-helper, shipping/
finance, prototype/import and separate retention work with unchanged-function
contracts and release gates. Remaining batches are not implementation approval.
[Historical size baseline](docs/reference/OC-SIZE-SNAPSHOT-2026-11-01.md) and two
portable aggregate CSVs preserve per-module functions/code, record counts and
Storage bytes with dates/scope; no private raw records are committed. The master
skill, ownership map, onboarding, lessons and historical-report pointers agree.
Documentation only: no app, rules, index, business-data or deployment change.
Production readback still identifies ready/current 6ae61e0528a560aa63a019b0;
source/release verification remains the next entry, not a new test claim.

# V8.20 — lead interaction history — released, 1 November 2026

The enquiries.date override had disabled the collection date-desc query used by
individual lead history. Both collection directions are restored and READY,
with both group indexes preserved. All 47 existing lead histories load correctly;
the ordered group query still returns 358 records. The viewer distinguishes
loading errors from empty history and provides Retry with stale-response guards.
Candidate live Retry recovered after backfill, and populated/empty histories plus
refresh pass on production. All 101 workspace cases, full prebuild/build, whole-
source no-undef and 11 config cases pass. Both GitHub jobs PASS on d99b8fc4
(run 41221184871, attempt 1), before index/app releases. Candidate
6ae61c8691844cf3323bf709 and production 6ae61e0528a560aa63a019b0 pass fresh
admin/customer gates using the same 431-file artifact. Verified 1 Nov 2026,
04:00:38 AEDT / 01:00:38 HKT. Rules, business records and sending remain unchanged.
[Repair and release record](docs/plans/V8.20-LEAD-INTERACTION-HISTORY.md).

# V8.20 — customer section spacing — released, 1 November 2026

Expanded customer sections inherited `px-5 pb-5 -mt-1`: no top padding and
a 4px upward pull put contact-card borders/company details against the header
divider. The shared default now uses `px-5 py-4` (20px horizontal, 16px vertical).
Compose Message uses the same inset and no negative intro margin; table sections
with their own body spacing are unchanged. Populated Contacts, Company Details,
Storefront Accounts, Compose and empty Contacts measure a 16px content gap.
Desktop/375px inspection has no section/page horizontal overflow; expand/collapse,
all 12 CRM component cases, full prebuild/build and changed-file no-undef pass.
Evidence: ignored `qa/out/customer-spacing-release/`. No business records edited
or sends triggered. Both GitHub jobs PASS on c40b8f52 (run 41218446747, attempt 1).
Candidate 6ae614301f2c4d16649967d8 and production 6ae615dd9fa7d893cdf5bf16 pass
fresh admin/customer routing, catalogue/product, access and refresh checks.
The same 431-file artifact was reused; both live builds measure 16px gaps at
1280px and 375px, with no overflow and collapse state retained after refresh.
Final production verification: 1 Nov 2026, 03:28:55 AEDT / 00:28:55 HKT.
[Release evidence](docs/plans/V8.20-CUSTOMER-SECTION-SPACING.md).

# V8.20 — CRM maintenance — released, 1 November 2026

Owner-authorized maintenance cleanup separates lead correspondence/history
viewers and independent customer cards/dialogs into src/components/crm while
retaining existing bodies, props, state and data paths. CustomerDetail keeps
its page subscriptions, task/summary composition, saves and invitation handler.
[Maintenance map](docs/reference/MAINTENANCE-MAP.md) records ownership/checks;
the master router and onboarding references are refreshed. Real-component
checks use fictional boundaries in the customer-workspace command. Release
gates/evidence: [CRM maintenance](docs/plans/V8.20-CRM-MAINTENANCE.md).
Both required GitHub jobs pass on c21856f7 (run 41214581240, attempt 1).
Candidate 6ae608d71d2a87eb561f83ad and production 6ae60b2a7592a00ca8d84270 pass
fresh admin/customer routing, catalogue/data, access and refresh checks; the
same 431-file artifact was reused. All 15 extracted function syntax trees match
their originals; 12 component and 93 workspace checks, full build, no-undef and
11 Firebase configuration cases pass. Final roles checked 1 Nov, 02:44:52 AEDT /
31 Oct, 23:44:52 HKT. No real emails or business-record edits. The existing lead
interaction-history index error was reproduced on old production before
publication and documented as a separate repair, not claimed fixed here.

# V8.20 — portal applicant follow-up — released, 1 November 2026

Pending portal accounts now have an editable Request more information email,
saved drafts and application-keyed sent history without requiring a CRM customer.
Explicit sending shows Waiting for reply; manual Information received keeps
approval separate. Server-derived recipient, revision checks and an immutable
message/key protect against concurrent edits and duplicate/interrupted sends.
Current rules keep correspondence server-only. Both GitHub jobs passed on source
`aac91fee` (run `41205818154`, attempt 1), then fresh admin/customer checks passed
on candidate `6ae5ee9edf5ad95a8d83cec7` and production `6ae5f06f9e7149b67ecb7e2f`.
The same 431-file candidate was reused; full build/lint/config and 32 focused
follow-up checks pass. Live QA opened/edited/discarded an unsent draft, preserving
Pending Approval; no emails, saved applicant drafts, approvals, customer/price
records or rules were changed. Final checks: 1 Nov, 00:49:48 AEDT / 31 Oct,
21:49:48 HKT. See [implementation and release evidence](docs/plans/V8.20-PORTAL-APPLICATION-FOLLOWUP.md).

# V8.20 — documentation and handoff — 31 October 2026

[Session handoff](docs/plans/V8.20-SESSION-HANDOFF-2026-10-31.md) indexes the
V8.19/V8.20 business decisions, shipped fixes, release evidence and remaining
owner-dependent stock questions. New reusable
[image-download skill](docs/skills/oc-image-downloads/SKILL.md) and lessons
L-69–L-75 cover Unicode headers, ordinary Chrome clicks, completed-file proof,
per-origin prompts, tool stalls, quote preservation/conflicts, navigation state,
CI fixtures and mixed-orientation PDF blanks. The master router, UI skill, QA
guide and release workflow link the procedures. This is documentation only;
application release identity and last recorded verification remain in the next entry.

# V8.20 — customer Range download clicks released — 30 October 2026

Range customer gallery clicks now cancel page navigation and start the same
explicit named download action as the admin gallery. Normal/native Chrome clicks
on both WordPress and Firebase photos save complete matching 1000 × 1000 images
and keep the product page open. All 37 image tests, full build, lint and config
checks pass. Both GitHub jobs PASS on source `20356b35` (run `41043547109`,
attempt 1), repeated before each upload. Fresh admin/customer checks PASS on
candidate `6ae47766c30e1c89837240dc` and production `6ae47f3906b5dc1e377d5eda`;
same 431-file artifact reused. Verified 30 Oct, 22:45 AEDT / 19:45 HKT.
Chrome's repeated-download permission was allowed only for the version-specific
QA address; no global protections, rules or business records changed. See
[customer download click verification](docs/plans/V8.20-RANGE-CUSTOMER-DOWNLOAD-CLICKS.md).

# V8.20 — image download filename fix released — 30 October 2026

The bottle product's em dash in its name causes the download service to return
HTTP 500 when constructing its attachment header. The same live image downloads
with an ASCII name. The shared endpoint now encodes Unicode filenames safely;
all five real photos pass actual production Chrome downloads and JPEG decoding,
with original image hashes preserved. All
32 image tests, full prebuild/build and lint pass; download regressions now run
in the existing build/CI image suite. Both required GitHub jobs pass on source
`6d5bed52` (run `41028849470`, attempt 1); preflights repeated before each upload.
Fresh admin/customer checks pass on candidate `6ae45a8fb3c107d008d375e5` and
production `6ae45c60c7a045a28ce624cd`, using the same 431-file artifact. Verified
30 Oct, 20:05 AEDT / 17:05 HKT. No product data or security rules changed; the
owner's existing Chrome session was preserved. See
[diagnosis and release evidence](docs/plans/V8.20-IMAGE-DOWNLOAD-FILENAME.md).

# V8.20 — optional invoice deposit released — 30 October 2026

Sales invoices now support Deposit paid and a conditional Total outstanding,
including customer/admin printed invoices and Excel. Empty/zero deposits add no
output rows. The full invoice/accounting amount and PBIS export stay intact.
Real editor save/reopen/clear, print/Excel parity and invalid amounts are covered
by 40 passing invoice regressions; full prebuild/build, lint and Firebase config
checks pass. Desktop/375px layout reviewed; document buttons now wrap on phones.
Both GitHub jobs PASS on source `403a1407` (run `41010845540`, attempt 1), pushed
with `[skip netlify]` and rechecked immediately before both uploads. Candidate
`6ae432278bf7425cb105e46d` and production `6ae434054f45beed0b9a83c8` pass fresh
admin/customer checks; the exact 431-file candidate was reused. Production
verified 30 October, 17:10 AEDT / 14:10 HKT. An initial candidate customer profile
load needed a reload; a separate fresh repeat and first production customer
sign-in passed without account/permission changes. Unsaved QA invoice examples
were discarded; no real invoice, payment, stock or security rule was changed. See
[invoice deposit implementation and verification](docs/plans/V8.20-INVOICE-DEPOSIT.md).

Export retest completed: three native Chrome PDFs and five real Excel downloads
pass. USD 2,000 on USD 7,613.94 leaves USD 5,613.94 outstanding; blank and zero
omit both optional rows. Full-payment/adjusted Excel balances also pass. PDFs
have no blank pages or cropping; native Excel appearance checked. All 40 invoice
regressions pass again. Review used fictional data with the deployed source;
no application fix, real invoice edit or additional deployment was needed.

# V8.20 — PDF retest complete; portrait-ending correction released — 30 October 2026

All 52 actual saved-PDF pages pass: current 8, mixed sizes 13, long specs 18 and
portrait-ending 13. All 13 original photos remain intact and in order; complete
text, clear footers and no blanks/cropping. Retesting found a final portrait sheet
still added a blank landscape page; source `cf8f2b7c` fixes that case. Both
GitHub jobs pass (run `41003350463`) and fresh candidate admin/customer checks pass
on Netlify `6ae41ec555eec67136bc05d5`. After explicit owner approval, the exact
431-file candidate artifact was published as `6ae428f4485c6ec0a5fe68b9` following
another exact-SHA CI pass. Fresh production admin/customer checks both pass,
including data, access separation, refresh and runtime health (30 October,
16:22 AEDT / 13:22 HKT). Use Chrome Save as PDF for mixed sizes; the macOS print
dialog's Open PDF in Preview route failed the paper-size check. No live catalogue
choices changed. See [PDF results and release evidence](docs/plans/V8.20-CATALOGUE-PDF-REVIEW.md).

# V8.20 — Catalogue trailing blank page — released 30 October 2026

The document root retains the catalogue's named page context, avoiding an empty
anonymous page after the final sheet. Native preview counts changed 9 → 8 for
Corp Gift Collection, 14 → 13 for the mixed-size copy and 19 → 18 for long specs.
No clipping or live catalogue edits. Released `42a68f1b` / Netlify
`6ae40b4679f90dff96723fdb` after both GitHub jobs passed on that SHA (run
`40995217281`) and fresh admin/customer gates passed on candidate and production.
The same 431-file build was reused; live preview retained all 13 photos and full
original copy. The extended saved-PDF retest remains deferred by owner choice.
See [review and release evidence](docs/plans/V8.20-CATALOGUE-PDF-REVIEW.md).

# V8.20 — Per-image catalogue sizing — released 30 October 2026

Owner-approved Standard / Large / Full page controls save against image URLs,
surviving reorder and reload. Standard supporting images now use readable
galleries, Large uses up to two per page, and Full page creates an uncropped
dedicated portrait page for tall graphics (landscape for square/wide images).
Text still continues in full, product/image order is retained, and transactional
choice updates preserve other item data and concurrent choices. Builder phone
header wraps. All 22 catalogue regressions, browser mixed-size/save/readback and
375px checks pass. Released `52f0f77a` / Netlify `6ae3ec5eb4c7f66f5e44ba15`
after both GitHub jobs passed on that SHA (run `40982185711`) and fresh admin /
customer gates passed on candidate and production. Same 431-file artifact reused;
all original live catalogue copy and 13 images retained. No live data migration,
image-choice edits during QA, or rules change.
See [release record](docs/plans/V8.20-CATALOGUE-IMAGE-SIZES.md).

# V8.20 — Flexible marketing catalogues — released 30 October 2026

Owner-approved flexible overview/comparison/feature layouts replace photo-count
slots. Product images remain complete; selection beyond six uses continuation
galleries. Actual bundled-font text measurements promote long descriptions/specs
or continue them without shortening stored content. The builder offers optional
Feature product / Start on a new page, and Preview validates text bounds and
image loading before print. Local regressions/browser checks cover preservation,
long CJK/emoji/unbroken specs, mixed image shapes, phone preview and error states.
No live record migration or rules changes. Released `1201de87` / Netlify
`6ae3811076b7c44200c772f1` after both GitHub jobs passed on that SHA (run
`40919473118`) and fresh admin/customer candidate and production gates passed.
Same 431-file candidate artifact reused; live original copy and all 13 selected
catalogue photos verified. See [release record](docs/plans/V8.20-FLEXIBLE-CATALOGUE-LAYOUTS.md).

# V8.20 — Add items after reservation — released 29 October 2026

Crystal/Packaging Add line disappeared after Reserve because only the open-state
UI rendered a picker. Reserved panels now offer Add to reservation and confirmation,
preserving existing quantities and showing available stock. Shared additions now
commit the order row and reserve movement/balance together, serialize concurrent
additions and refuse duplicates/unfinished legacy additions. Fourteen real-SDK
emulator cases and actual local browser checks cover stock/row preservation,
permissions, release/production-in, mobile and desktop. Build/lint pass. Released
`b840a711` / Netlify `6ae2d83eea26ecaa7f71df8c` after both GitHub jobs passed
(run `40821881030`) and fresh admin/customer candidate and production gates passed.
Live reserved-order UI shows the new control; no live stock/order saves or rules
changes. See [release evidence](docs/plans/V8.20-RESERVATION-ADD-ITEM-FIX.md).

# V8.20 — All-PO stock receipt audit — 29 October 2026

Read-only fixed-time audit of all 36 OC POs, 1,738 stock identities and 3,470
movements found no duplicate, wrong-item, orphaned or missing saved PO receipts.
All 29 saved receipt rows (6,965 net pieces) reconcile; prior PU260061 receipts
were fully reversed. Eight POs cover all ordered lines; PU260053 has 200 owl
components without a PO receipt. Its separate manual count of 200, subsequent
production of 192 and remaining stock of 8 are preserved. Owner answered
“Not sure — leave pending”; do not post another 200 or re-receive the PO.
All 27 stock items on received POs reconcile with chronological ledgers.
No live data/app changes or deployment. See [audit](docs/plans/PO-RECEIPT-AUDIT-2026-10-29.md).

# V8.20 — PO receipt matching, posting and PU260076 correction — 29 October 2026

PO code edits now replace stale links safely, receiving validates stock identity,
and repeated stock targets are summed before atomic receipt posting. A guarded
in-app receipt review adds only proven missing quantities and preserves original
movements, balances, commercial terms and an audit snapshot. Reversal uses actual
posted movements. Ten model and fourteen real-Firestore transaction cases, full
existing emulator workflow, build/config/lint and actual-screen local checks pass.
Released `23170bf8` / Netlify `6ae2c1d726c76881a986f610` after both GitHub jobs
passed (run `40813226924`) and fresh admin/customer candidate and production gates
passed. Owner-authorized in-app PU260076 correction is complete: RE 102, PI 60,
FU 64, VL 65, PE 60, C1 65 = 416. Only 314 were added; independent ledger readback
confirms the original red parent/movement unchanged, five new receipts, intact
prices/terms/reservations and no duplicates. Reload/review matches the ledger.
Rules unchanged. See [PO receipt fix](docs/plans/V8.20-PO-RECEIPT-FIX.md).

# V8.20 — Supplier quote false save conflict — 29 October 2026

Fixed the attachment guard rejecting identical Firestore maps with reordered
keys. Save errors now appear/focus beside Save Changes. Genuine attachment
conflicts remain blocked; attachment-only writes preserve approved/concurrent
pricing, MOQ, tooling, notes and preference. Shared value comparison retains the
existing SEO API. Nine form and three SEO regressions, full build and 11 Firebase
config tests pass; isolated Chrome confirms successful navigation and visible
conflict errors. Tests join the GitHub/prebuild gate. No live quote edits or
rules changes. Released d10bf9cf / Netlify 6ae209f884ef480f80f5a990 after both
GitHub jobs passed (run 40705266027) and fresh admin/customer candidate and
production gates passed. Quote/PDF readback, mobile layout, access separation,
refresh and runtime checks pass; the owner's browser session is untouched. See
[save fix evidence](docs/plans/V8.20-SUPPLIER-QUOTE-SAVE-FIX.md).

# V8.20 — Homeware supplier category — 26 October 2026

Added `Homeware` to the supplier form, detail and list filter through the shared
category list, with a dedicated list badge and Simplified Chinese label. Empty
categories remain visible in the list filter with a count of zero, so new
categories can be found before any supplier is assigned. This
groups finished homeware/food-storage suppliers used for corporate gifts,
whether wholesale or manufacturing. The category does not assert stock,
existing-mould access, customization, MOQ, or production ownership; confirm
those per supplier. Requested for Neoflam and Shanghai Feiyu. Release and live
category updates remain subject to the required CI, candidate and production
verification gates.

# V8.19 — Both GitHub jobs required before deployment — 25 October 2026

Owner requested that CI catch regressions before any future release. The release
workflow now requires product-search AND customer-merge-emulator to pass on the
exact commit before candidate/production upload. Netlify runs a fail-closed GitHub
preflight before building; manual prebuilt uploads require the same check.
The latest run/current attempt and both named job conclusions are checked; pending,
missing, failed/skipped/cancelled jobs, dirty checkout, mismatched SHA or API errors
block release. Existing fresh admin/customer gates remain mandatory afterward.
GitHub workflow now runs for every push/PR so configuration/docs-only commits cannot
silently lack checks. 40 guard tests pass, including the real Netlify-command build sentinel and
checkout changes during a wait. Bootstrap GitHub run 40190870248 passes both jobs;
the live preflight waited for its exact SHA and returned PASS. Guard tests are
included in CI/prebuild; no live app change.
Final guard commit 8241d439: both jobs pass in GitHub run 40191153475; the real
preflight returned PASS for that exact SHA/attempt 1 with a clean checkout.
The [required release checklist](docs/skills/RELEASE-WORKFLOW.md#required-release-checklist)
and evidence template are linked from CLAUDE.md for every future release.
Implementation/verification: [CI gate evidence](docs/plans/V8.19-GITHUB-RELEASE-GATE.md).

# V8.19 — Dashboard summary updating status across navigation — 25 October 2026

Summary update ownership now lives outside the dashboard component. Returning to
Dashboard while an update runs retains Updating and the customer progress count,
with Update and period selection disabled. A shared lock prevents duplicate runs;
completion uses the saved-cache listener, and failure while away stays visible
with retry available. Collapsed Summary settings also shows Updating.
No AI prompt, source/cache format, task, Pipeline or permission changes. Refresh
and closing the tab still interrupt the browser job; this adds no server queue.
Local store, actual Dashboard/Layout navigation, failure/retry and four-width
checks pass. Released d8faf93b / Netlify 6addd8a377b9f6d71afb3888 after fresh admin
and approved-customer sign-ins on candidate and production. Dashboard/customer
records, catalogue, access separation, refresh and four widths pass. No live AI
summary update, task/note/Pipeline change or rules deployment during release QA.
CI follow-up: the workspace test fixture had replaced the new hook with null.
The fixture now retains the real hook/store, blocks AI generation explicitly and
fails clearly on unconfigured hooks. Full local CI emulator command passes
112 rule + 39 swatch assertions and 82 Node cases (including 22 page-sync and
three 11-case timezone runs). Correction b221c500: GitHub run 40189560280 passes
both jobs, including all emulator cases. Test-only correction; no app/rules deployment.
See [release evidence](docs/plans/V8.19-SUMMARY-UPDATE-STATUS-RELEASE.md).

# V8.19 — Corporate Gift quote precision and safe attachments — 21 October 2026

SupplierQuoteForm now accepts three-decimal main/tier costs and preserves saved
precision. Existing-quote uploads no longer trigger AI pricing replacement.
Attachment-only saves update only attachments transactionally, preserving all
approved terms and concurrent pricing edits; concurrent attachment changes require
reopening. Choose supplier file reuses an existing supplier PDF/image without
uploading it again. Narrow-screen cost inputs and action buttons fit at 320px.
Eight isolated real-form browser cases pass. Released 226110ff / Netlify
6ad76ca6ef1b60863e4fe5be after fresh admin/customer candidate and production gates.
The existing Feihong PDF is linked to the existing quote. Reopen and full readback
confirm USD 1.222 / quantity 1000 / USD 155, exact notes and preferred supplier,
hidden Concept and original image; no duplicate product, quote or upload.
See [release evidence](docs/plans/V8.19-SUPPLIER-QUOTE-PRECISION-RELEASE.md).

# V8.19 — Dashboard customer actions first — 20 October 2026

Each customer card now leads with To-do, followed by separate reference notes and
a quieter Email & conversation summary panel. Dashboard summaries preview up to
200 characters with Read full summary; saved full text is retained. Customers with
unfinished tasks (including undated/Waiting) precede customers with only summaries,
while the chosen customer stays pinned once. Summary period/update controls are
under a collapsed Summary settings disclosure, after the customer picker.
The shared customer page also places tasks before context, keeping its existing
500-character summary preview. No task data, summary caches, AI prompts, ingestion,
due counts or access rules are changed. Released: ddf0475d / Netlify
6ad61e993a30c3fb3e803924. Fresh admin/customer sign-ins, 24 real customer cards,
summary review/manual editors, customer detail, catalogue, refresh and four
dashboard widths pass on candidate and production. Release evidence:
[dashboard actions first](docs/plans/V8.19-DASHBOARD-TASK-FIRST-RELEASE.md).

# V8.19 — Crystal Fabric merged into Crystal Components — 19 October 2026

Crystal Fabric now has one catalogue card in OC and the customer portal, derived
from the existing published Firebase swatches. The former standalone customer
swatch URL redirects to /shop/crystal-components/fabric. OC's Fabric card opens
the existing uploader; no duplicate navigation/range, product masters, images or
inventory records are created. Project quotations retain optional exact sample
identity/revision, intended application and notes; the existing private drawing
control remains on Enquiry. Physical sample requests remain available in the
same form. Pricing stays on quotation from actual drawings/application.
The combined catalogue PDF includes one Fabric page.
Released: f97b230c / Netlify 6ad52d74f682b72b45f98944. Fresh admin/customer
sign-ins, protected photos, exact Fabric/physical sample enquiries (without live
submission), refresh, four responsive widths and actual four-page PDF pass on
candidate and production. No Firebase rules change was needed.
See [Fabric merge evidence](docs/plans/V8.19-CRYSTAL-FABRIC-RELEASE.md).

# V8.19 — Crystal Components catalogue — 19 October 2026

The owner requested the third catalogue after the Firebase swatch delivery.
OC product/variant/photo management, separate Supply-reviewed canonical stock links,
approved-customer browse/details/favourites, enquiry snapshots, private project drawings
and branded unpriced PDF downloads are implemented. Own producible parts and original
Swarovski / Strass stock-only clearance are separate immutable origins. No stock counts,
reservations, movements or selling prices are created by catalogue edits/enquiries.
The owner has no clearance codes available now: original stock remains unlisted until
its identity, condition and count are reviewed. Existing Swatch Library URLs remain.
Released: three own components (octagon 14mm, heart 14mm, pear 22mm), each with a
real Clear variant and verified Firebase photos. No guessed inventory links or prices.
Original-stock tools are ready; actual Swarovski/Strass listings await the owner's
stock references and review. The extra setup draft was archived with owner approval.
Production a96cb1ca / Netlify 6ad50a91bb8fe7eec5c9e5cb is verified with fresh admin
and customer sign-ins, actual PDF download, protected photos, refresh and four widths.
All 322 crystal balances/reservations/movement sequences are unchanged.
See [catalogue release evidence](docs/plans/V8.19-CRYSTAL-CATALOGUE-RELEASE.md).

# V8.19 — Firebase swatch migration and OC uploader — 19 October 2026

Owner agreed the Crystal Components business direction and requested an
implementation plan, including Firebase Storage for swatch photographs. Launch
is enquiry first; approved selling prices follow later where appropriate.
Crystal fabric is quoted against actual drawings and application, with area,
adhesive and effects used for internal estimates; keep the customer brief simple
and do not build an automatic area-price calculator. The plan covers the
existing producible crystal parts, fabric/surface samples and separately
identified original Swarovski/Strass clearance stock, sharing existing physical
inventory where applicable. Start with the verified Fly export and independent
Firebase swatch management, then the third catalogue and enquiry/PDF workflow.
See [V8.19 implementation plan](docs/plans/V8.19-CRYSTAL-COMPONENTS-PLAN.md).
First delivery is released: **17 colours / 156 original swatch photos** in
Firebase, with display/thumbnail versions and a simple OC upload/edit screen.
Use **Swatch Library → Upload swatch**; new uploads are drafts until published.
Originals and the full 170-file Fly backup are preserved; the renderer stays
parked. No stock or selling prices changed. App source `7c8389c6`, production
`6ad4f0818b356a3a0183e951`; additive rules and complete data readback passed.
Fresh admin/customer checks passed on candidate and production at all four
widths, including loaded photos and sample enquiry “On quotation”. See
[release evidence](docs/plans/V8.19-SWATCH-MIGRATION-RELEASE.md).
The third catalogue continuation is recorded above; fabric quotes still use actual
drawings and application details. Automatic order/stock fulfilment remains operator-reviewed.


# 17 October 2026 — Customer merge preserves both workspaces

## Customer-based Pipeline — 17 October 2026

Replaces historical interaction counting with human-confirmed customer buying positions, separate AI suggestions, repeat-request retention, atomic review history and merge preservation. Figure drill-downs now replace general summaries immediately below the figures. Implementation, operator workflow and release evidence: `docs/plans/CUSTOMER-PIPELINE-2026-10-17.md`.

Admin-reviewed server transfer replaces the task merge restriction, preserves both histories/notes and handles same-ID collisions and retries. See [release evidence](docs/plans/CUSTOMER-MERGE-WORKSPACE-2026-10-17.md).

# 17 October 2026 — Customer Summary & To-do

Shared dashboard/customer tasks and reference notes, legacy follow-up carry-over without rewriting history, revision-protected saves and internal CRM rules. Release evidence: [Customer Summary & To-do](docs/plans/CUSTOMER-SUMMARY-TODO-2026-10-17.md).

# Crystocraft Corporate Gift Costing Tool — Project Plan

## Released — SEO Elementor body gate (2026-10-16)

DSH e516a1c9 integration response addressed: layout-only body checks run against
authored Elementor settings; section/column IDs do not inflate widget_count;
missing private pre/post read fields get context=edit diagnostics; reviewed REST
raw objects compare symmetrically; stale-review errors offer Reload queue.
Existing approval/backup/claim safeguards retained. SEO checks 284 passing, no
live batch/WordPress changes. Isolated branch `codex/seo-elementor-body-gate`; app commit `dc3aa98f` pushed/deployed,
fresh admin/customer logins PASS on candidate and production, 429 prebuild checks
and release CI green. Firebase rules unchanged. See [verification and hashes](docs/plans/SEO-BODY-GATE-FOLLOWUP-2026-10-16.md).


## Unreleased candidate — reusable Crystocraft Range MCP (2026-10-16)

Implemented on isolated `codex/reusable-range-mcp` from current upstream `f2742198`; primary dirty checkout preserved. Five separate scoped tools, read-only signed previews, private human approval, atomic idempotent commits, shared normal-UI family/component reservations, version/media preservation, prototype rules, portable MCP locks and operator docs. Existing eight B0016 tools retain their implementation and manifest behavior. All focused emulator/MCP/legacy/RBAC checks, full prebuild/build and lint pass; actual Range and component forms checked against emulator-created records.

**LOCAL ONLY.** No push, rules/app deployment, capability provisioning, live fixture or publication. Hosted fresh candidate/production admin+customer login remains blocked pending separately authorized release. See [implementation and verification](docs/reviews/RANGE-MCP-IMPLEMENTATION-2026-10-16.md) and [operator/live-use gates](mcp/range/README.md).


> **Canonical plan lives in Obsidian:** `Crystocraft/Operations/Costing Tool - Project Plan.md`
> and `Costing Tool - Issues & Bugs Log.md`. This in-repo copy is a convenience snapshot.

## Working across two Macs (2026-07-17)

This project is worked on from two Macs. **Do not rely on iCloud Drive to keep
them in sync** — an iCloud-synced `Documents/Coding/...` folder was found to be
silently corrupting `.git` internals (duplicate `main 2`/`main 3`/… ref and
index files dating back weeks, from iCloud racing with git writes). It hadn't
broken anything visibly until a `git fetch` finally tripped on it.

**The fix: git is the sync mechanism, not the folder.** Each Mac keeps its own
local clone **outside** `~/Documents` and `~/Desktop` (e.g. `~/Developer/`, since
iCloud's "Desktop & Documents Folders" sync only watches those two locations) —
`git pull` before starting work, `git push` when finishing. All project
markdown docs (this file included) are tracked in git, so documentation/context
travels automatically with the code — no separate sync step needed. The
`erp-sync/.env` credentials are the one deliberate exception: gitignored on
purpose, they live only on whichever Mac is physically on the Crystocraft LAN
(see `erp-sync/RUNBOOK-mac.md`).

Both Macs' canonical path is now **`~/Developer/costing-tool`**. Checklist for
resuming on a Mac you haven't used in a while (new Claude Code conversation —
it has no memory of prior sessions, so start here):

1. `cd ~/Developer/costing-tool && git status` — if that path doesn't exist yet
   on this Mac, see step 5.
2. If `status` shows anything modified/untracked that matters and isn't pushed
   yet, deal with it first (commit + push, or copy it out) — don't overwrite it.
3. `git pull` to get everything done on the other Mac.
4. If the old iCloud copy (`~/Documents/Coding/Crystocraft/Operation/Costing
   Tool`) still exists on this machine, ignore/remove it — it's stale and
   liable to iCloud-corrupt `.git` again; the real copy is in `~/Developer/`.
5. **First time on this Mac / folder missing:** `mkdir -p ~/Developer && git
   clone https://github.com/eddiecychou/crystocraft-costing-tool.git
   ~/Developer/costing-tool`, then `npm install`. For the ERP sync also:
   `cd erp-sync && python3 -m venv .venv && .venv/bin/pip install -r
   requirements.txt`, then recreate `.env` (not in git — copy the values from
   the other Mac or from your password manager, see `RUNBOOK-mac.md`).
6. If `git fsck --full` (run occasionally, cheap) ever reports errors, look for
   stray `<file> 2`/`<file> 3`-style duplicates nearby — that's iCloud
   contamination, safe to delete once you confirm the real file still works.

## Incident: admin account silently demoted to pending — RESOLVED 2026-08-19

`eddie@uart.com.hk` (the real admin account) was found flipped to
`role:'customer', status:'pending'` on **two separate occasions** — once
before 2026-08-12 (undocumented at the time) and again reported by the owner
on 2026-08-19. Root cause: a "self-heal" `useEffect` in `src/App.jsx`
(`AppRoutes`) that auto-created a `users/{uid}` doc whenever `useProfile`'s
live `onSnapshot` reported the signed-in user's doc as missing — intended for
a genuinely orphaned Auth account (e.g. created directly in the Firebase
console), but the "missing" signal from `onSnapshot` is not trustworthy for
something this destructive: a transient auth-token/cache race can make a
real, long-lived doc briefly look absent to the live listener. A first fix
(2026-08-12) added a delay + re-confirm-against-the-server check before
writing — **this was not sufficient**; whatever condition caused the false
"missing" signal survived the re-check closely enough to fire a second time
against the same real admin account.

**Fix (2026-08-19, explicit owner instruction — "don't ever do that
again"):** the self-heal effect was removed entirely, not further patched.
No code in this app now auto-writes a `users/{uid}` doc for an existing
signed-in session under any circumstance. A genuinely orphaned Auth account
(no matching Firestore doc) now just sits on `PendingScreen` indefinitely —
rare enough (a console-created account, or a signup that failed after the
Auth step but before the Firestore write) that it needs a human to notice
and create the doc by hand, which is a far smaller cost than silently
demoting a real account. See the git history around commit message "Remove
users/ self-heal — caused a second silent admin demotion" for the exact
diff.

**For any future session:** never write to an existing `users/{uid}` doc
based on a live `onSnapshot`/cache signal alone, especially not to
`role`/`status`. If a similar "orphaned account" problem resurfaces, the
right fix is a manual admin action or a one-off script with a human
double-checking the target uid first — not another automatic client-side
self-heal.

**Postscript (V8.5):** this exact symptom — "my account shows Awaiting
approval" — recurred twice more during V8.5, from two entirely DIFFERENT
causes, neither a repeat of this incident. See V8.5 §5 below for both.
The lesson generalises: the PendingScreen message is generic by design (any
signed-in user with `role:'customer'`/`status` not `'approved'` sees it),
so "same screen" does not mean "same bug" — check what's actually different
about the account before assuming the mechanism.

## V8.18 — Live catalogue marketing copy review (2026-10-15)

**Released and verified 2026-10-15.** Main `b5d9b122`; Netlify production
`6ad0594ac4ea2f259d89b404`. Fresh admin and customer sign-ins, customer route
isolation, and the live 140-product review pass. Existing browser progress
(110 saved / 4 awaiting approval) retained. See
`docs/plans/V8.18-MARKETING-COPY-RELEASE-2026-10-15.md` for evidence and the
fixture-only secret-scanner build repair. No rules deployment or live copy saves.

Replaced the historical 114-ID workbook scope with an admin-only live subscription
on the full `products` collection, without an ordered-field filter. All statuses
and products without `createdAt` are included; newly created products appear
while the page is open. Bulk generation also starts with a fresh server scan.

Separate filters/counts show Needs copy, Awaiting approval, Approved, Already
compliant, Saved, and Failed. Compliance means non-empty copy at <=300 characters,
not AI/content verification. Bulk generation leaves compliant saved copy alone;
individual rewrites remain available. Historical browser run IDs, previews and
approval progress are retained under the same storage key. Changed saved copy
blocks stale preview approval; transaction conflict checks remain authoritative.

Every save still needs individual approval and unchanged rewrite instructions,
creates the immutable previous/replacement backup and updates copy atomically,
then re-reads the saved value. Retry IDs remain idempotent. Failure messages
and retry/return-to-review actions remain visible. Catalogue read failures pause
review actions rather than presenting cached results as a successful full scan.

Validation: 10 domain/transaction tests pass; 22 seeded browser checks pass
(11 each at true 375px and 1280px content widths), including live additions,
legacy previews, retry, approval and backup. Mobile/desktop screenshots inspected.
Changed-file no-undef lint and production Vite build pass (existing chunk-size
warning only). Fixtures replace Firebase/AI, so this is not a live Firebase, AI
or fresh-login test. See `tests/marketingCopyReview.test.mjs`,
`tests/marketingCopyTransaction.test.mjs`, and `qa/marketing-copy-smoke.mjs`.
Release preparation uses an isolated checkout based on latest main. The original
dirty checkout is preserved. No rules changes are needed. Follow the two-role
login gate; final release evidence is recorded separately in docs/plans/.

## V8.17 follow-up — WhatsApp archive inbox (2026-10-11)

The daily local archive importer now records unknown ZIPs in an OC review inbox
instead of requiring a code/manifest edit. The inbox is part of the existing
`/customers/whatsapp-import` screen as the default **Archive inbox** tab; manual
upload, legacy migration, and summary tools remain together under **Manual
upload & tools**. Each human decision is scoped to `Business|Personal ×
filename` and may target an existing customer contact, marketing lead, or a
named customer group. No filename/name fuzzy match can approve an import.

The account is a source tag, not a reason to manufacture duplicates. A
customer normally shows one subthread; two labelled Personal/Business
subthreads appear only when exports genuinely exist in both folders. The
folder is authoritative. Import now rejects a conflicting saved channel with
`ARCHIVE_ACCOUNT_MISMATCH` instead of writing a wrong-account thread. This was
added after three legacy migrations (Benjamin Chiu, Leo Wong, Rex Wong) had
created false Business subsets of their complete Personal archives.

The first release exposed the inbox as a second page and committed its Firestore
rules without deploying them, so production returned `permission-denied`. It
also left the Mac's dirty canonical checkout on the older importer. The repair
adds a visible permission error, makes mapping + inbox-state updates one atomic
batch, validates the strict mapping schema and the `pending → mapped` rule
transition, preserves the legacy filename-keyed sync state during migration,
and keeps one Customers-page entry point. Build, 68 parser assertions, and 9
responsive browser assertions pass; the rules compile in Firebase dry-run.

The archive inbox now also carries an **Export checkpoints** ledger. Every new
or replaced ZIP records two separate times: the file's own modified time
(`source_file_modified_at`, when the export was placed/replaced) and the newest
message inside it (`last_message_at`, the useful WhatsApp high-water mark).
Staff can open WhatsApp, check whether a conversation has anything newer than
that displayed message time, and re-export only the chats that changed. The
daily/Desktop sync backfills checkpoints for previously imported unchanged
archives without rewriting their thread documents. The first backfill recorded
all 24 current ZIPs: 0 imported, 0 updated, 24 tracked/skipped, 0 failed.

## V8.17 — WhatsApp archive import becomes automatic; group chats; Dashboard inclusion (2026-10-03)

### 0. Same-day companion fix: two SEO control-plane defects (raised by DSH)

DSH raised two defects while staging a WordPress write through the control plane
(`seo-control-plane/`); both would have recurred on the other four language
versions of the same hub and the 22 Elementor posts in the corporate cluster.
Fixed in the OC, lessons **L-44 / L-45**, contract + hashes in
`seo-control-plane/README.md` and `docs/skills/SEO-CONTROL-PLANE.md`.

1. **A write with no payload was accepted, wrote nothing, and reported
   success.** `seo-batch.js` coerced a missing `payload` to `{}`, and
   `safeWrite` set `verified: ok` where `ok` only means "no *unintended* drift" —
   which a no-op satisfies trivially. So a caller error came back
   `{"ok":true,"status":"executed","executed":1,"of":1}` with nothing written.
   Now: `create` rejects an empty/absent payload with 400 and the offending
   indexes; `safeWrite` also computes `verified` (did any declared
   `expectedField` actually move?) and `noop`, with `expectedFields: []`
   deliberately falling back to `ok` so no false alarm is invented; and
   `op:'result'` marks a batch `executed` only when every approved item is
   `ok:true` **and not** `verified:false`, returning an `unverified` count.
   `/seo-review` and `/seo-reconcile` render a no-op as a failure.
2. **Image/heading parity was unsatisfiable for Elementor edits.** The validator
   counted `<img>`/`<h2>` in a live entity's REST `content` object via
   `asString`/`payloadText`, resolving to `.rendered` — for an Elementor post the
   *entire built page* (36 images, 4 headings) — against a payload `content`
   that is the raw `post_content` string. No correct Elementor text edit could
   pass. Both sides now go through a `contentString()` helper that prefers
   `.raw`, applied also to `srcBodyStr`'s `no_new_scripts`/`no_new_tables`, which
   the rendered page's inline JSON-LD `<script>` had been suppressing entirely.
   (DSH's stopgap — trimming `before.content` to a bare string so both sides
   count 0 — is to be dropped once it re-vendors.)

   **Follow-up, same day (L-47): DSH verified the first pass was incomplete.**
   `payloadText()` was a fourth call site of the same bug — the source's
   `.rendered` counted as *source text*, so the source always looked richer than
   the payload and `brand_terms_preserved` reported `Swarovski, MagSafe`
   "translated away" on a post whose body had never contained them. And
   `contentString()` still fell back to `.rendered` when `.raw` was absent —
   which is the default for `wpEntity()` without `context=edit`, so the fallback
   silently restored the old behaviour for any caller that forgot the parameter.
   `contentString` is now `.raw`-only (absent → `''` → the body-level checks
   **skip**), `payloadText` routes object fields through it, and callers **must**
   fetch `source`/`before` with `context=edit`. New `validate-payload.mjs`
   fingerprint `3bf6c751c578`.

   **Third pass, and the actual root cause (L-48): a SHAPE ASYMMETRY.** DSH's
   next report corrected itself — the two `.rendered` fixes above were real
   defects but neither was why the brand check failed. An item's `payload` is
   **nested** (`meta: { _elementor_data }`) while its `before` snapshot is
   **flat** (`'meta._elementor_data'`), and `revalidate()` falls back to
   `before` as the `source`. So with a flat `before`: `parseElementor` found no
   tree, **silently skipping `widget_count` / `element_ids_preserved` /
   `length_anomaly`** on the authoritative side (confirmed by reading the OC's
   own stored `validation`), while `payloadText` pushed the whole 50,082-char
   Elementor JSON as source *text* — container settings, image filenames and alt
   text that `widgetTexts` deliberately excludes — so the source always looked
   richer than the payload and the brand check could never pass. **The gate was
   wrong in both directions and still reported `passed`.** Fixed: `normalizeEntity()`
   folds dotted `meta.*` keys into a nested `meta` for both `payload` and
   `source` (in the validator, not in `revalidate()`, so DSH's vendored copy is
   covered and a flat `before` becomes usable); `payloadText` also skips `meta.*`;
   **skips are first-class** (`ok: null` + a reason, `{ passed, checks, ran,
   skipped }`, `skipped_validation` on `create`, and the skipped check names shown
   per item in `/seo-review`) so `passed: true, skipped: 0` — a full pass — is
   finally distinguishable from a partial one; and a payload that writes
   `_elementor_data` with no usable source tree now **fails** (unguarded layout
   write) instead of skipping. New fingerprint `9d5eb99c6eda`.

New tests: `seo-control-plane/safe-write.test.mjs` (24),
`qa/seo-batch-guard.test.mjs` (13), `validate-payload.test.mjs` 40 → 49 → 55 → 72
(the assertions added in the later passes were each run against the
pre-fix validator and fail there, reproducing DSH's exact `Swarovski, MagSafe`,
`0 <img> vs source 36` and `*** OC SKIPPED ***` output). `seo-batch.js`'s create guard + batch verdict were extracted as
`emptyPayloadIndexes` / `batchOutcome` so they are testable without Firestore
credentials. **DSH must re-vendor both files** (sha256[:12] fingerprint table in
`seo-control-plane/README.md`) and gate execution on `r.verified`, not `r.ok`;
the OC must tell DSH when it is deployed.

**Closed and verified 2026-10-03.** DSH re-vendored both files (hash-identical)
and re-ran the affected batch against the deployed validator: it **passes on its
own merits** — the three `_elementor_data` guards run, `brand_terms_preserved` no
longer false-flags, and the `before.content` workaround is no longer needed. Live in OC
deploy `099aa2968`; `validate-payload.mjs` `9d5eb99c6eda`, `safe-write.mjs`
`653305dd4fe8`. It took **three rounds** — defect 1 and part of defect 2 on the
first, `payloadText` + the `.rendered` fallback on the second (real defects, but
not the cause), and the shape asymmetry on the third. The process rule that came
out of it is now in **L-48**: a defect is not fixed until the *reporter's*
reproduction passes — a green suite on the fixer's side proves the fix does what
the fixer thought, and says nothing about what the reporter saw. The other
lasting change is that the gate can no longer shrink its own check set silently
(`skipped` is reported per item, per batch and in the review UI).

**Later the same day — the zh-hant guard itself was the next limiting factor
(L-49).** The `SIMPLIFIED` list behind `wrong_language_chars` was **193
hand-picked characters, 4.9% of the 3,803** that OpenCC's `STCharacters.txt`
marks simplified-only. It missed `订 礼` (so `訂製` and `禮品` passed the guard)
and it contained **seven characters that are valid Traditional** — `云 厂 叶 后
广 征 种` (皇后, 征戰) — so it was *refusing four correct zh-hant writes*, the
immediate complaint. It also carried 10 duplicates, which is what a list looks
like after enough hand-editing. Replaced with the derived list (mapping changes
it AND it never appears on the traditional side of any mapping; plus four
orthographic variants OpenCC also normalises — `床 秘 群 峰`). The derivation
needs **no exemption list**: the six forms B51/B53 had special-cased by hand (只
繁 慕 谷 回 台) fall out automatically. `scripts/derive-zh-hant-simplified.mjs
--check` re-derives from the dictionary and fails on drift, so the constant
cannot silently rot again; `validate-payload.test.mjs` went 72 → 107, and run
against the old guard the new suite fails 26 assertions.

**Open (DSH content work, not OC code):** the scan that found this
(`reports/zh-simplified-scan.json` on the Workbench side) lists **13 zh-hant
items carrying Simplified characters**, including a fully-Simplified product name
(`38612`) — and `户` in the Elementor footer template's 「客户服務」, which puts a
Simplified character on **every one of the 882 Chinese pages**. None of it was
visible with a 4.9%-coverage guard. New `validate-payload.mjs` fingerprint
`94ee16af51bc`.

**Later still — four gaps on the PRODUCT path (L-50 / L-51 / L-52).** All four
came from DSH's product writes, and all four are the same shape of mistake: the
gate's model of its input was narrower than the input, so it gave a confident
answer about something it had not actually looked at.

1. **WooCommerce carries meta as a LIST** — `meta_data: [{ key, value }]`, not
   `meta: { _elementor_data }`. A product payload therefore looked *textless*:
   `brand_terms_preserved` falsely failed on a term sitting in the payload's own
   `meta_data`, and `json_parses`, `widget_count`, `element_ids_preserved`,
   `length_anomaly` and `seo_title_no_double_brand` **did not run at all** — 7
   checks instead of 13, on the writes that most need the structural guards.
   `normalizeEntity` now folds all three shapes (nested, dotted, `meta_data[]`)
   into one `meta`.
2. **`verified` was per ITEM.** `ok` proves no *unintended* drift (L-44), but
   "at least one expected field moved" is still not "the change happened": a
   payload where `description` landed and `meta._elementor_data` silently did not
   returned `ok:true, verified:true, noop:false` with the tree unreadable in its
   own fingerprint. Four product fixes were reported clean with untouched
   Elementor trees. `safeWrite` now fingerprints the payload too and returns
   **`unlanded`** — expected fields the payload asked to change that did not move
   — with `verified` requiring it empty.
3. **An incomplete source ran the check and lied.** A `before` carrying only
   `_elementor_data` left the source side of `no_new_tables` empty, so a page's
   long-standing `<table>` was reported as newly introduced.
4. **…and a latent third case**, found while fixing 3: a **meta-only** write
   against a source whose body had two images failed `image_count_parity`
   (`0 <img> vs source 2`).

Body-level checks now compare only the fields **both** sides carry, and skip with
a reason when there are none. Tests: `validate-payload.test.mjs` 107 → 126,
`safe-write.test.mjs` 24 → 36; against the pre-fix code the new validator
assertions fail 16 times. Fingerprints `8ab3fdd35671` / `cdd1502769db`.

WhatsApp correspondence had been importable since V8.2, but only the hard way:
open `WhatsAppImport.jsx`, hand-pick a `.zip` per chat, match it to a contact,
repeat. This cycle turned that into a folder you drop exports into, fixed the
identity model so two accounts can't blend, taught it that a **group is not a
person**, and let the Dashboard digest see WhatsApp at all. Plan + design:
`docs/plans/WHATSAPP-ARCHIVE-IMPORT-PLAN.md` (§11 records what shipped).
Lessons: **L-38 … L-43**.

### 1. Thread identity — `account × contact_id`, folded into the doc id

A thread's doc id is now `${account}__${contactId}` (`conversationThreadId`,
account normalised to `business`/`personal`) rather than a slug of the filename.
The display name stays in `subject`, **never** in the id — names change, and the
old filename-keyed ids silently split one relationship across several threads
whenever a chat was renamed. Per the owner, **Business and Personal WhatsApp are
two separate conversations for the same person and must never merge**, and two
contacts under one customer stay separate threads too. The
`~/Whatsapp Archives/{Business,Personal}/` folder is the source of truth for
which of the owner's two accounts a chat belongs to (this is how Heymans Ho,
migrated under `business` by mistake, was moved to `personal` — the existing
wrong-account thread and its tombstone were deleted after the correct one was
imported).

### 2. A group is not a person — a third thread type

Two of the exports were group chats ("Prestige x UA", 5,257 messages;
"Intertek Sweden Event Gift", 23). A group's `_chat.txt` carries a different
sender on every line and there is no single `contacts[]` entry to attach it to,
so filing one against a person would both misattribute the whole conversation
and collide with that person's real 1:1 thread. Groups are now their own type:
`conversationGroupId({account, groupName})` → `${account}__group__${slug}`,
stored `thread_type:'group'`, `group_name`, `contact_id:null`, linked to a
**customer (company)**, never a person. `isLegacyThread` was moved to key on
`account` **alone** — its old `!contact_id` test would have flagged every group
as an un-migrated legacy thread (**L-41**).

### 3. Legacy migration, and the collision that produced "Merge"

The pre-V8.17 filename-keyed threads were migrated to `account × contact_id`
one at a time from the WhatsApp Import page. `migrateLegacyThread` never
hard-deletes — it writes the new thread, verifies it, then stamps the old doc
`migrated_to:<newId>` as a reversible tombstone — which meant every reader had
to start filtering those tombstones or migrated chats appeared twice
(**L-42**). Two legacy archives for the same person ("shajin-raja" 34 msgs
already migrated, "shajin-raja-2" 147 msgs still legacy) collided on the same
target id and surfaced as `Cannot migrate: target-exists`; the resolution was a
**Merge** action (`mergeLegacyThread`) that folds the colliding archive into the
target, unioning/deduplicating messages by fingerprint rather than dropping
either.

### 4. Text-first, then media — and the 1 MiB wall

Import now has two passes. The first writes the messages with
`media:'none'` (no attachment upload), which is fast and can be re-run safely;
the second (`scripts/upload-whatsapp-media.mjs`) uploads the attachments and
backfills `attachment_url`, skipping anything already stored. That split is what
makes a 3,000-message, 1,400-attachment export practical at all. It also ran
into a structural limit: the Prestige x UA group's document reached **1,401,493
bytes** once its 2,091 attachment URLs were inline, over Firestore's 1 MiB
per-doc cap. Oversized threads now spill their URLs to a separate
`whatsapp_threads/{id}/media/urls` map doc (`{filename: url}`) and strip them
from `messages[]`; `CustomerDetail.jsx` merges that doc back at render time so
attachments still resolve (**L-38**).

### 5. The folders self-import (weekly)

`scripts/whatsapp-sync.sh` runs the importer then the media uploader; a launchd
job (`com.crystocraft.whatsapp-auto-import`) runs it **Sundays 03:00**, since
the owner exports weekly, not daily. Matching is deliberately **not** automatic —
`scripts/whatsapp-import-manifest.json` is an owner-confirmed map of filename →
customer/contact/account (or group), and an unknown filename prints
`SKIP (no manifest entry)` rather than guessing whose chat it is. Each file's
mtime+size is recorded in `scripts/.whatsapp-sync-state.json`, so a run with
nothing changed is a no-op. The first launchd run failed silently with
`node: command not found` — launchd's minimal `PATH` doesn't include Homebrew
(**L-39**); the script now hardcodes the interpreter, exactly as the email sync
already did. Local-tool notes + recreate commands:
`docs/reference/LOCAL-TOOLS.md`.

### 6. The Dashboard "This Month" digest can finally see WhatsApp

`src/domain/weeklySummary.js` excluded WhatsApp with the note "not the most
updated communication channels" — true while imports were manual, false the
moment they became a weekly job. The digest now reads `whatsapp_threads`
alongside the Interaction Log and email (per-customer, 30-day lookback, 8,000-
char cap), lights up the `WhatsApp Business` / `Personal WhatsApp` badges the
Dashboard already had, and skips tombstones. Alibaba stays excluded (still
manually pasted).

### 7. Security (companion work)

The four edge-function SSRF/allowlist fixes from the bug-fix pack were verified
live this cycle (direct endpoint probes plus Rules-API checks) rather than by
inspection. One deploy failed twice for an unrelated reason — Netlify's secrets
scan flagged a digit-string in a *smoke-test fixture* as `RENDER_ADMIN_PASSWORD`
(**L-40**); the fixture was made obviously fake, and that password is to be
rotated since its value is in git history.

### State

20 archives live (6 Business, 14 Personal) — imported text-first with all media
uploaded; the two groups are filed under their companies. `qa/whatsapp-import.test.mjs`
(65 unit assertions, no Firebase imports — pure-function coverage of the parser,
identity, overlap/merge, and group keys) and `qa/whatsapp-import-smoke.mjs`
(7 headless-browser assertions) both pass; `vite build` green.

## V8.16 — Product Design folded into Operation Center (2026-09-18)

The standalone **Product Design** app (`~/Developer/Product Design`, a separate
Next.js 16 project) was ported into this repo as first-class `/design/*` pages,
replacing the option of running it as a second deployment/login. It's a
brand-aware image-prompt workbench: analyse a product photo into structured
JSON, extract a customer's brand identity (from an image or their website),
apply that brand onto a product's prompt while keeping physical facts intact
(logos/text only ever come back as blank `reserved_areas` for manual
compositing), and manage spec sheets + generations.

**Why it was cheap:** the standalone app already shared this Firebase project,
kept its own data in `pd_`-prefixed collections (`pd_products`,
`pd_customer_brands`, `pd_prompt_templates`, `pd_generations`,
`pd_spec_sheet_templates` — no collision with the ops schema), and read the
live `customers`/`suppliers` collections read-only. So there was no data
migration and no sync layer — only a code port.

**What the port did:**
- **Pages** → `src/pages/pd/*.tsx` (kept as TypeScript — Vite/SWC transpiles it
  with no type-check, same posture as the JS app; a few `.tsx` files among
  `.jsx`). Next App-Router → React-Router (`useRouter`→`useNavigate`,
  `next/link`→RR `Link`, `useSearchParams` tuple). Mounted under **`/design/*`**
  because this app already owns `/products`, `/customers`, `/suppliers`,
  `/templates`, and even `/customers/:id/brand` (a *different* brand feature).
- **Lib/types** → `src/lib/{jsonHighlight.tsx,jsonPaths.ts}`,
  `src/lib/firestore/*.ts`, `src/types/*.ts`. `@/lib/firebase` is a shim
  re-exporting the one real `src/firebase.js` (added `ignoreUndefinedProperties`
  there for the ported modules' `{x: v || undefined}` payloads). `@`→`src` Vite
  alias added.
- **7 Gemini routes** (Next API) → Netlify Deno edge functions `pd-*.js`, now
  gated on `requireModule('product_design')` (they had **no** auth as Next
  routes); client calls repointed to `/api/pd-*` with `authHeader()`. Shared
  `lib/pdGemini.js`.
- **RBAC:** new `product_design` module key (access.js), nav entry (Catalogue
  group, Palette icon), routes wrapped in `<Gate>`, `pd_*` Firestore + Storage
  rules widened from `isAdmin()` → `can('product_design')`.
- **Folded entry points:** a "Brand (Design)" link on `CustomerDetail` →
  `/design/customers/:id/brand`, and a "Design mockup" link on `SupplierDetail`
  → `/design/products/new?supplierId=:id` (both gated on the module). PD's own
  parallel customer/supplier *browse* pages were dropped in favour of these.

**Verified live** (QA admin, dev server): nav integration, products browse +
detail (live `pd_products` + real supplier cross-read), template detail with
JSON syntax highlighting, template edit field editor + lock toggles,
generations, and the full brand-profile editor with live `pd_customer_brands`
data — no console errors, `npm run build` green. The `/api/pd-*` calls are
wired but not fired in QA (would burn Gemini credit).

**New dependency:** `html-to-image@^1.11.13` (spec-sheet PNG export).

**Not done / open:** the `product_design` Firestore + Storage rule changes
must be deployed (rules-first, before/independent of the Netlify push, per the
standing RBAC deploy rule) for a *staff* account granted the module to use it —
admin already works via `can()`. No staff account has the module ticked yet.

### V8.16 post-launch fixes (2026-09-19)

Four rounds of fixes reported live against the just-shipped port, each
verified against real data before pushing:

1. **Fold-in entry points** (`a44bd8a`) — the header buttons added for
   "Design mockup"/"Brand (Design)" squeezed long supplier/customer titles
   down to one word per line (the extra button collapsed the title's flex
   column to its longest word — `flex-1 min-w-0` on the title container
   fixes it generally). Replaced with real content sections instead of bare
   links: `SupplierDetail.jsx` gained a **Product Design** card listing that
   supplier's `pd_products` (thumbnail + link), `CustomerDetail.jsx` gained a
   **Brand Profile (Design)** section reusing `BrandQuickView`. Also added
   the two Tailwind tokens the ported components needed (`border-line`,
   `text-ink-40`) that were missing from the v3 config.
2. **Tag overflow + section grouping** (`f16eec6`) — `CustomerBrand.tsx`'s
   core-motif chips used the shared `.tag` class (nowrap, right for short
   filter chips elsewhere, wrong for a long AI-extracted phrase) — one long
   motif forced the whole editor to scroll horizontally instead of wrapping;
   overridden to wrap for this one call site. The new "Brand Profile
   (Design)" section also duplicated the existing "Brand & Proposal" card as
   a second top-level section — nested it inside instead
   (`BrandProposalCard` now takes a `showDesignProfile` prop).
3. **Spec sheet PNG/PDF export** — `Download PNG` failed with a CORS error:
   `html-to-image` fetches the product photo itself to inline it in the
   canvas, and Firebase Storage sends no `Access-Control-Allow-Origin`
   header. Routed the photo through the app's existing `/api/image-proxy`
   edge function (same pattern as `BlogGenerator.jsx`/`ManualAdjust.jsx`).
   Separately, `Print / Save as PDF` was printing the whole Operation Center
   page (sidebar included) because the `@media print` rule that isolates
   `#spec-sheet-print-target` — present in the original standalone app's
   `globals.css` — never made it into this repo's `index.css` during the
   port; added it (landscape `@page` size, see next point).
4. **Spec sheet visual redesign** (Eddie: "spec words are very small... make
   it landscape and have the Spec table and title on right side... too much
   white space") — `SpecSheetLayout.tsx` rebuilt landscape A4
   (1754×1240 @150dpi, was portrait 1240×1754): the photo now bleeds full
   sheet-height on the left, and the spec column runs top-to-bottom with a
   burgundy "Specification" eyebrow, the DS's own bronze facet-divider glyph,
   and field rows stretched with `flex-1` to fill the remaining height
   evenly (no dead gap regardless of field count) — value text 18px→28px.
   Built from the Crystocraft Design System's existing tokens throughout
   (brand-600, bronze, ivory-mid, Questrial/Work Sans), not a new palette.
   `SpecSheetEditorForm.tsx`'s `SHEET_W`/`SHEET_H` swapped accordingly and
   `PREVIEW_SCALE` reduced (0.5→0.4) so the wider preview still fits its
   editor column; the two spec-sheet pages widened `max-w-5xl`→`max-w-6xl`
   to give it room.
5. **Structured field editor could only delete, not add** (Eddie: "make this
   edit mode be able to add new fields as well") — `TemplateEdit.tsx`'s
   per-field editor (lock/edit/delete) had no way to add a field; only the
   raw-JSON toggle could. Added a "+ Add field" row per section (plain
   `key` or `materials[4]`-style path, via the existing `setPath` helper).
   Found a real bug while building it: a *section itself* can be a JSON
   array (`reserved_areas`, a list of `{label, bbox, note}` entries, not an
   object of scalar leaves like the others) — joining `${section}.${key}`
   for that case sets a plain property on the array, which
   `JSON.stringify` silently drops (arrays only serialize index entries),
   so the field would vanish with no error shown. Fixed by detecting an
   array-shaped section and switching to "+ Add item (like the last one)"
   instead — appends a new element cloned from the last one's shape with
   every leaf blanked (`blankLeaves`), so it arrives with real editable
   sub-fields rather than an empty `{}` that would render nothing
   (`flattenLeaves` skips empty containers entirely).
6. **Systemic missing-spacing bug across every ported page** (Eddie: the
   "Generations" section on `TemplateDetail.tsx` stuck directly to the JSON
   block above it) — root cause was `tailwind.config.js`'s `content` glob:
   `'./src/**/*.{js,jsx}'` never scanned `.ts`/`.tsx` files, so ANY utility
   class used only inside a ported Product Design file (all `.tsx`/`.ts`)
   was silently missing from the compiled CSS — confirmed live,
   `mt-10`'s computed `margin-top` was `0px`. Fixed at the config level
   (`'./src/**/*.{js,jsx,ts,tsx}'`) rather than patching the one spot, since
   this affected potentially any class across all 10 ported pages, not just
   this heading. Verified no ported file builds a class name dynamically at
   runtime (the one thing a content-glob fix can't catch) — every
   interpolated `className` uses a complete literal string from a lookup
   object or constant, so this is a full, one-shot fix. Re-verified live
   afterward: the same `mt-10` now computes `40px`, and a full section-gap
   audit of `ProductDetail.tsx` (Images → Templates → Spec Sheets) showed
   correct 16–40px gaps throughout.
7. **Duplicate-with-locks for template versioning** (Eddie: "When I have a
   success one, I want to duplicate to a new version while keeping the
   locks... Right now I have to copy the json to a new one but the lock is
   gone") — `PromptTemplate` already had unused `type: "base"|"variant"` and
   `parentTemplateId` fields (set nowhere until now — looks like this was
   designed for and never built). Added `duplicateTemplate()` in
   `promptTemplates.ts`: deep-copies `promptJson` **and** `lockedPaths`
   together into a new `draft`, auto-incrementing the name
   (`"...— v2"` → `"...— v3"`, or appending `"— v2"` to an un-versioned
   name), and records the lineage via those two existing fields. Wired to a
   **"Duplicate as new version"** button on both `TemplateDetail.tsx` and
   `TemplateEdit.tsx` — the Edit page's version passes the *current
   in-editor state* (including unsaved changes) rather than re-fetching the
   last save, since the point is branching off the version you're looking
   at right now.

All seven verified live (QA admin, dev server) before pushing: exact
screenshots of the reported bug, then of the fix.

### V8.16 further features (2026-09-19)

Three more requests, same day:

1. **Downloadable generated images** — each generation card on
   `TemplateDetail.tsx` gained a "Download" link, routed through
   `/api/image-proxy` (same as the PNG export and the earlier CORS fix) so
   the browser's `download` attribute actually forces a save instead of
   navigating to the cross-origin Storage URL directly (`download` is
   ignored cross-origin unless the response opts in, which Storage doesn't).
2. **"Add to Product Gallery" on a generation** (Eddie, mid-turn follow-up:
   "more convenience") — copies the generated image's actual bytes (fetched
   through the same proxy) into the product's own `pd_products/{id}/`
   Storage folder via the existing `addProductImage()`, captioned with the
   template name. Deliberately a real copy, not just re-pointing the
   product at the generation's existing Storage file — that file lives
   under `pd_generations/{templateId}/` and gets deleted by
   `deleteGeneration`, which would silently break the product's photo the
   moment that generation is later removed.
3. **"Product Design Concepts" on the customer page** (Eddie: "show the
   approved product in the customer section... since they are not yet
   product, they will be under product design concept... do not mix this
   product design concept with actual product") — a new card on
   `CustomerDetail.jsx`, gated on `product_design`, listing that customer's
   `approved`-status templates (thumbnail from the best generation, else
   the product's own source image) with an explicit caption that a concept
   isn't a real product until it's picked for a quotation. Deliberately its
   own card, not folded into the existing "Brand & Proposal" card like the
   Brand Profile section was — a design concept isn't brand data, and
   mixing it in would blur exactly the line Eddie asked to keep clear.
   `PromptTemplate` already had unused `type`/`parentTemplateId` fields
   (used by V8.16 fix #7 above) but nothing for "approved and customer-
   facing" — this reads the existing `status` field instead, no schema
   change needed.

All three verified live (QA admin, dev server): Download link produced a
real `/api/image-proxy` URL; Add to Product Gallery took a product from 3
images to 4 (caption matching the template name), confirmed then reverted
(deleted the test image, no genuine gallery addition was intended this
session); Product Design Concepts correctly showed one card after setting a
template to `approved`, and correctly disappeared again after reverting it
to `draft` — confirming both the populated and empty states.

4. **Product Design Concepts card was invisible when empty** (Eddie: "I
   can't find that in customer, where did you put it") — it returned `null`
   entirely with zero approved concepts, which was every customer right
   after shipping (the verification template above got reverted to draft).
   Now always renders — loading / empty / populated states, matching every
   other section on the page — with the empty state linking to Product
   Design and explaining how a template gets there.
5. **B2C/Retail customers leaking into Product Design's customer picker**
   (Eddie: "Please also ignore all the B2C customers for this... check for
   other similar module that we only target B2B customers") —
   `listRealCustomers()` in `realCustomers.ts` is the ONE shared source
   every Product Design customer picker/lookup reads from (New Template,
   Edit Template, the Templates/Generations list labels), and unlike
   `ProductDetail.jsx`'s "branded for" picker and the Dashboard digest
   (`weeklySummary.js`), it had no `RETAIL_TAG` filter. Fixed at that one
   source rather than per call site. Searched the rest of the app for a
   similarly B2B-only-by-intent picker with the same gap (every other full
   customers-collection read — Quotes, Shipments, Invoices, Credit Notes,
   WhatsApp import, Woo sync, the CRM list itself — legitimately needs
   B2C too, since retail customers have real transactions) and found
   nothing else missing it; the `branded_for`/`ImageGallery.jsx` pattern
   only exists in the one already-fixed spot. Verified live: the New
   Template customer dropdown (136 entries) includes "La Salle" but not
   "Tiffany" (the same Retail-tagged example used throughout this cycle).

### V8.16 more fixes (2026-09-20)

1. **Generation action row squeezed** — the badge/Download/Approve/Reject
   row on a generation card (`TemplateDetail.tsx`) used `justify-between`
   with no gap and no wrap, so on a narrow grid-cols-3 card the four items
   ran together edge-to-edge and "Reject" got cut off. Switched to
   `flex-wrap gap-x-2 gap-y-1` — wraps onto a second line instead.
2. **Raw `res.json()` leaked browser parser exceptions to the UI** (Eddie:
   a Tweak call failed with `Unexpected token 'h', "the edge fu"... is not
   valid JSON` — a literal fragment of the response body, not a real error
   message) — every one of the 8 `/api/pd-*` call sites across
   `TemplateNew.tsx`/`TemplateEdit.tsx`/`CustomerBrand.tsx` did
   `const data = await res.json()` directly, so any response that wasn't
   valid JSON (a platform-level error page instead of the edge function's
   own JSON error body, a cold-start hiccup — anything upstream of its own
   try/catch) surfaced a raw `SyntaxError` straight into the error text.
   Added a shared `pdApiFetch()` helper (`src/lib/pdApi.ts`) that reads the
   body as text first and parses it defensively, turning any failure mode
   into one clear message; replaced all 8 call sites. Verified against a
   real Gemini call reproducing the exact reported instruction, both on
   production (confirming the original failure mode) and again locally
   against the refactored code with an even longer instruction — succeeded
   cleanly both times.
3. **Image cropping across every Product Design image grid** (Eddie: "the
   image is cropped, it should be square") — `ProductDetail.jsx`'s own
   Images gallery used `w-full h-32 object-cover` (product photos, brand
   reference images, generation thumbnails, template source-image panels
   all shared the same short, wide box that chopped the top/bottom off
   anything not already that exact ratio). Found and fixed the same pattern
   in five places: `ProductDetail.tsx`, `CustomerBrand.tsx`'s reference
   images, `Generations.tsx`, and both image spots in `TemplateDetail.tsx`
   — all switched to `aspect-square` + `object-contain` on an `ivory-dark`
   plate, so the whole photo is always visible, never cropped.
4. **Product Design home page redesigned** (Eddie: "see the product based
   on supplier catalog and also the product design gallery that shows all
   the approved designs of each customer") — `Products.tsx` now has two
   sections: **Product Design Gallery**, every `approved`-status template
   across every customer grouped by customer name (the global overview —
   distinct from `CustomerDetail.jsx`'s own card, which is the same data
   scoped to one customer), and **Products**, now grouped by supplier
   (a catalogue, not a flat list) instead of one undifferentiated list.
   Extracted the concept-resolution logic (template → product → best
   generation/source-photo thumbnail) that was duplicated between this new
   gallery and `CustomerDetail.jsx`'s card into one shared
   `src/lib/pdConcepts.ts`, and refactored `CustomerDetail.jsx` to use it
   too — one source of truth instead of two copies to keep in sync.
5. **Downloadable approved-concept images** (Eddie, mid-turn follow-up)
   — every thumbnail in both the new gallery and the Customer page's card
   got the same image-proxy Download link already used for generations and
   the spec-sheet PNG export.

All five verified live (QA admin, local dev + one real Gemini call against
production to reproduce #2) before this commit.

6. **Source Image not downloadable** (Eddie: "I will copy the json and use
   this image as reference for Gemini in my Gemini Plus app" — the template
   detail page's Source Image panel had no way to save the photo itself,
   only "Copy JSON" for the prompt). Added the same image-proxy Download
   link already used for generations, right under the photo next to
   Copy JSON — the two together are exactly what that external workflow
   needs. Verified live: link renders with the correct proxied Storage URL.
7. **Edit Template had no source photo at all** (Eddie: "when I edit the
   parameter, I need to be able to see the image side by side... so I know
   which parameter relates to which") — `TemplateEdit.tsx` never fetched
   the product or showed its source image; only `TemplateDetail.tsx` (the
   read-only view) did. Added the product fetch and restructured the page
   into a two-column layout (widened `max-w-3xl`→`max-w-6xl`): the source
   photo + Download link pinned in a `sticky top-6` left column, the
   existing field editor unchanged on the right. `sticky` (not a fixed
   split-screen) so the image stays in view while the field list — often
   dozens of rows across several sections — scrolls past beside it.
   Verified live: confirmed against the real scroll container (`#main-scroll`,
   not `window` — this app's own dvh-driven scroll shell) that the image's
   `getBoundingClientRect().top` stays pinned at the `top-6` offset as the
   container scrolls, rather than assuming from CSS alone.

8. **Tweak occasionally 500s with no JSON body — added a silent auto-retry**
   (Eddie hit `Request failed (500) — please try again...` on a real Tweak
   instruction) — reproduced live on production with the exact same
   instruction and confirmed: the 500 had a non-JSON body (the platform-
   error shape `pdApiFetch` was built to catch cleanly, per fix #2 above,
   rather than leak a raw parser exception), and retrying the identical
   request immediately succeeded — a Netlify edge-function execution-time
   cutoff tripped by Gemini being slow that particular call, not a fault
   with the request itself. Added one silent automatic retry inside
   `pdApiFetch` for exactly this shape (non-JSON body + non-ok status) —
   a real 4xx/5xx with a proper JSON error body (bad input, access denied,
   Gemini genuinely rejecting the request) is a real answer and does NOT
   get retried, so this doesn't waste a second Gemini call on a failure
   that would just recur. Verified live afterward that the ordinary
   success path (a normal Tweak call, no failure involved) still returns
   correctly on the first attempt.

9. **Skill-system documentation pass** (Eddie: "document everything and
   skills and lesson learned... recheck the skills description and make
   sure it reflects the actual content") — audited every `docs/skills/*.md`
   file's own description against its real content. Found a genuinely
   misleading stale claim: `SKILL.md` and `ATELIER-ART-ENGINE.md` both said
   the Product Design workflow "now lives in its own separate repo" — true
   as of 2026-09-12, false since the V8.16 fold-in on 2026-09-18. Fixed
   both precisely (the historical worked-example docs/JSON genuinely still
   live in `~/Developer/Product Design` — confirmed the folder still exists
   — but the running app and its data do not). Added a full §5 "Product
   Design" entry to `SKILL.md` (nothing existed there for it at all), added
   the `ATELIER-ART-ENGINE.md` row §3's own table was missing, corrected
   `ARCHITECTURE-RULES.md`'s module-key count (17→18), corrected
   `API-REFERENCE.md`'s stale "callers use `authHeader()`" note, and added
   six new lessons (L-21 through L-26) to `LESSONS-LEARNED.md` covering the
   generalizable rules from this whole V8.16 arc.
10. **Extract Elements — drag-and-drop** (Eddie: "this will save me some
    time trying to extract elements") — the file input was a bare
    `<input type="file">`, click-only. Replaced with the same drag-and-drop
    dropzone pattern already established in `ImageGallery.jsx` (a `<label>`
    wrapping a hidden file input, `onDragOver`/`onDragLeave`/`onDrop`,
    drag-over visual state) rather than inventing a new one. Verified live:
    dispatching a real `dragover` event flips the zone to its
    `border-brand-400 bg-brand-50 scale-[1.01]` highlighted state.
11. **"Replace Whole JSON" + persistent, removable reference-image gallery**
    (Eddie's real workflow: start from the supplier's photo → JSON, take
    that + the JSON into Gemini Plus externally, iterate there over several
    loops, then bring the *latest* generated image back — "instead of
    adding the field to the JSON... can I replace the whole JSON with it?
    So there are two options" — then, mid-turn: "the uploaded images also
    needs to stay on the screen, and they can be removed as well") —
    reshaped `TemplateEdit.tsx`'s single-purpose "Extract Elements" upload
    into a **Reference Images** gallery: upload once (drag-and-drop, and
    now `multiple`), each image stays visible as a persistent thumbnail
    with three actions — **Extract Elements** (existing, additive
    candidates), **Replace Whole JSON** (new — re-analyzes the image from
    scratch via `pd-analyze-image` and replaces `promptJson` entirely,
    restoring any locked field to its prior value the same way `Tweak`
    already does, confirmed with a destructive-action prompt), and
    **Remove** (drops it from the list; best-effort deletes the
    `pd_extraction_scratch` Storage object, swallowing the error since it's
    genuinely scratch space). Reuses the existing `previousJson`/`Undo`
    mechanism for both Tweak and Replace, rather than building a second
    undo path. Also widened `TemplateDetail.tsx` (the read-only view) to
    `max-w-6xl` and made its Source Image panel sticky too, matching the
    fix already shipped for the Edit page, since Eddie's "I find it very
    difficult to relate the parameters to the image" complaint applies to
    both. Verified live end-to-end: uploaded a synthetic test image,
    confirmed it persists as a thumbnail with all three buttons; **Replace
    Whole JSON** genuinely replaced every field (`materials`, `shape`,
    `color_palette[0]` etc. all changed to describe the new image, not the
    original pencil case); **Undo** correctly restored the original JSON
    including its locked fields; **Remove** cleared the thumbnail from the
    list.
12. **Reference images weren't actually saved anywhere** (Eddie: "The image
    is gone after it is saved. I think it should remain there") — item #11
    above kept `uploadedRefs` in local component state only; `handleSubmit`
    (Save Changes) navigates straight to the read-only `TemplateDetail.tsx`,
    which had no reference-image UI at all, so the images looked deleted the
    moment Save actually worked correctly. Added `referenceImages` to the
    `PromptTemplate` type and persist it on save (`updateTemplate`), load it
    back into `uploadedRefs` when the Edit page fetches the template, and
    carry it through `duplicateTemplate` too (from the current in-editor
    state when duplicating from Edit, from the saved value when duplicating
    from Detail) — same "branches off the version you're looking at" pattern
    already used for `promptJson`/`lockedPaths`. Added a read-only Reference
    Images section to `TemplateDetail.tsx` (thumbnails + Download, a
    "Manage →" link back to Edit) so they're visible immediately after Save
    navigates there, not just the next time Edit is reopened. Verified live
    end-to-end: uploaded a test image on Edit, clicked Save Changes for
    real, confirmed "Reference Images (1)" appeared on the Detail page
    immediately, confirmed it was still there on a fresh page load of Edit,
    then removed it and saved again to leave no test data behind.
13. **"Add to Product Gallery" was a dead end** (Eddie: "I think it is wrong
    and it doesn't do anything now. For this approved product design, it
    needs to have a button to add new to corporate gift or figurine
    product.") — the per-generation button on `TemplateDetail.tsx` copied
    the image into `product` — the `pd_products` design-source doc this
    template was created from — which is Product Design's own working
    material, not a real sellable catalogue item, so nothing downstream
    (Corp Gifts, Figurine Gifts) ever saw it. Replaced with two real
    actions: **"+ New Corp Gift"** creates an actual `products` doc
    (`status: 'concept'`, the same shape `ProductForm.jsx`'s "New Product"
    writes), uploads the generation's image into its `images` subcollection
    exactly the way `ImageGallery.jsx`'s own upload does (`file_url` /
    `storage_path` / `visibility: 'internal'` / `sort_order`), sets it as
    `heroImage`, and navigates straight to that product's real edit page —
    prompts for a name (defaulting to the template name) since that's the
    one required field `ProductForm` has. **"+ New Figurine"** hands off to
    `RangeForm`'s own `/range/new` flow instead of hand-writing a
    `range_products` doc — that collection's shape (per-variant
    crystal/plating fields, packing, a plating-stock pool) is much deeper
    than a corp gift and a generic design photo doesn't map onto any single
    one of its per-variant image slots, so this only prefills the
    `description` query param `RangeForm` already reads and lets Eddie
    attach the photo to the right variant himself once plating/crystal are
    picked. Verified live: created a real Corp Gift product from the
    approved "Pencil Stationery Case" pouch generation shown in Eddie's
    screenshot, confirmed the image actually landed in Storage (200 on the
    image-proxy fetch) and the product doc got `heroImage` set, then deleted
    the test product; separately confirmed `/range/new?description=...`
    prefills correctly with no console errors.
14. **"Add to Existing Product"** (Eddie: "Please also added a button to add
    the product design image to an existing product in either figurine or
    corporate gift") — item #13's two actions only cover starting a
    brand-new catalogue entry; this adds a third, **"+ Add to Existing"**,
    for dropping the same approved image onto a product that already
    exists. New `ExistingProductPicker.tsx` (modelled on
    `FrontPageProductPicker.jsx`'s dual-collection search) is a one-step
    modal searching both `products` and `range_products` at once, so the
    button doesn't need to ask which catalogue first. Corp gift: same
    images-subcollection write as "+ New Corp Gift", just against the
    picked product's existing id, and only sets `heroImage` if the product
    didn't already have one (an existing chosen hero photo shouldn't be
    silently replaced by whatever gets added to the gallery). Figurine
    needed real care: `range_products`' `gallery[]` has no subcollection —
    it's a plain array on the doc — and `RangeForm.jsx` has an explicit
    existing comment that IT is the only thing allowed to write that field
    ("unlike colour_images, nothing else writes to gallery[] from outside
    this form"), specifically so a stale open tab's Save can't silently
    clobber an external write. First implementation missed this and wrote
    `arrayUnion` directly — caught it during verification (an old test
    write from that first pass really did end up orphaned in a live
    figurine product's gallery, only found by inspecting the doc's actual
    image list rather than trusting the picker's "success"). Fixed by
    extending `RangeForm.jsx`'s existing query-param prefill (used for
    `/range/new`) with `addGalleryUrl`/`addGalleryCaption`, read once in the
    edit-mode fetch effect, appended into local form state exactly like any
    other gallery edit, and stripped from the URL — so it only actually
    persists once Eddie reviews it and clicks Save Changes himself, same as
    everything else on that page. Verified live end-to-end: corp gift path
    added the pouch photo onto "Bracelet for Private Event" alongside its
    existing photo without touching its hero, then deleted it; figurine
    path landed on "Sacred Angel(Lyre)"'s edit page as an unsaved gallery
    entry, confirmed by inspecting the live `<img>` list (not just the UI)
    that a leftover entry from the first buggy pass had also made it into
    Storage/Firestore, removed both test entries in the form, and saved —
    confirmed the figurine's gallery was back to just its original photo
    afterward.
15. **Show whether a generation is already linked** (Eddie: "can you show
    that this product design image is linked to the product? Without this I
    don't know whether I have linked yet or not. Also each image will only
    link to 1 product so this should be the right way to do") — items #13/14
    performed the link but gave no lasting feedback: once the modal closed
    or the page navigated away, nothing on the generation card said whether
    it had actually been pushed anywhere. Added `linkedProduct?: { type,
    id, name }` to the `Generation` type (`src/types/generation.ts`), set by
    `handleCreateCorpGift` and both branches of `handleAddToExisting` right
    when each image actually gets copied. The card now shows either the
    three link actions OR — once linked — a single "✓ Linked to `<name>`"
    (corp gift) / "Sent to `<name>`" (figurine, since that one isn't
    guaranteed persisted until Eddie saves `RangeForm` — see #14) line with
    a link straight to the product and a small "Unlink" to clear a mistaken
    link (clears only the pointer, not the image already copied onto that
    product — for correcting the record, not undoing the copy). Enforces
    Eddie's "each image only links to 1 product" rule by hiding the link
    actions entirely once `linkedProduct` is set, rather than just leaving
    them there to be clicked again. Verified live: added the pouch image to
    "Bracelet for Private Event" via "+ Add to Existing," confirmed the card
    immediately showed "✓ Linked to Bracelet for Private Event" linking to
    `/products/{id}` and the three buttons were gone, clicked Unlink and
    confirmed the buttons came back, then cleaned up the actual test image
    left on that product.
16. **Backfill for pre-existing links** — Eddie, right after #15 shipped:
    "I made 3 changes before in the product design, but it is not linked,"
    then "it was the pencil case created before and 2 more pencil case
    images link to the same product" — `linkedProduct` didn't exist until
    #15, so three real generations he'd already pushed onto his "Pencil
    Stationery Case" corp gift product (before that field existed to record
    it) showed as unlinked. Both write paths name the uploaded file
    deterministically (`generation-${id}.jpg` for corp gift images,
    `...-generation-${id}.jpg` inside the range gallery URL), so the
    original generation id is recoverable from the file name/URL alone —
    wrote `scripts/backfill-generation-links.mjs` (dry-run by default,
    `--apply` to write) to scan both catalogues for that pattern and set
    `linkedProduct` on any matching `pd_generations` doc that doesn't
    already have one. Dry run found exactly 3 matches, all pointing at the
    same "Pencil Stationery Case" product id — matched Eddie's own
    description exactly before anything was written. Ran with `--apply`;
    verified live that the v1 template (the one already open from earlier
    testing) now shows "✓ Linked to Pencil Stationery Case." Kept the
    script in the repo (safe to re-run — skips anything already linked) in
    case more pre-#15 links turn up.
17. **Figurine gallery images (Bug report from a screenshot: "I can't
    download the images from the figurine range product")** — Chrome showed
    "無法在網站上擷取檔案" (couldn't retrieve the file from the site) for two
    images on "Guardian Angel with Crystal Bible." Root cause:
    `netlify/edge-functions/download-image.js`'s SSRF-hardening allowlist
    (bug-fix pack A-02) only ever allowed Firebase Storage hosts, but that
    figurine's gallery photos are `crystocraft.com/wp-content/…` URLs —
    pasted via `RangeForm.jsx`'s existing "+ URL" button, imported from the
    WordPress catalogue blog. `image-proxy.js` (used to *display* these same
    photos) already carries an explicit `crystocraft.com`/`*.crystocraft.com`
    carve-out for exactly this reason; `download-image.js`'s own SSRF fix
    was never extended to match, so every such photo 403'd the moment
    someone tried to actually download it, even though it displayed fine.
    Added the identical carve-out to `download-image.js` — it's a fixed,
    known first-party host, not user-controlled, so it doesn't reopen the
    SSRF hole the bucket-scoping closed for everything else. Verified live:
    fetched `/api/download-image` directly for the exact failing URL — 200,
    real JPEG bytes, correct `Content-Disposition: attachment` — and
    confirmed an arbitrary non-crystocraft host is still 403'd.

### "Learn More" links on Corp Gift / Figurine products (2026-09-22)

Eddie: "I have some blogs and links that I want to include in the product
section for both figurine and corporate gift for customers if they want to
understand more... always public." A new `blog_links: []` field
(`{label, url}`) added to both `products` (Corp Gift) and `range_products`
(Figurine), following the existing `videos: []` (YouTube) field's pattern
exactly rather than inventing a new one:
- **Admin edit:** new `src/components/BlogLinksEditor.jsx` (sibling of
  `VideoUrlsEditor.jsx`) dropped into `ProductForm.jsx` and `RangeForm.jsx`
  right after the videos editor. Two inputs per row (link text + URL) since
  a raw URL isn't friendly customer-facing copy the way a YouTube embed is.
- **Normalisation:** `normBlogLinks()` added to `src/constants.js` next to
  `normVideos()` — tolerates legacy plain strings, drops empty URLs,
  de-dupes by URL.
- **Customer-facing render:** `src/customer/CorporateDetail.jsx` and
  `src/customer/FigurineDetail.jsx` each gained a "Learn More" block
  (identical IIFE pattern to the existing videos block, right next to it,
  hidden entirely when empty) — a simple divided list of links, each
  opening in a new tab, falling back to showing the raw URL when no label
  was set. No visibility gate (unlike images' internal/storefront/public)
  — every link is public the moment it's saved, per Eddie's answer.
- Verified via the existing headless preview harness (`qa/corp-detail-
  preview-seeded.mjs` / `qa/fig-detail-preview-seeded.mjs`, `UI-POLISH.md`
  §4a) rather than a live customer login (none available in this
  environment) — seeded fake `blog_links` into both, rebuilt with esbuild +
  the real Tailwind CLI, and screenshotted both actual pages: the "Learn
  More" section renders correctly in both, with the label/URL fallback
  behaving as designed. Also round-tripped a real link through the live
  admin form (save → reload → confirmed persisted) before removing the
  test data.

### Email sync now hourly, not just weekly (2026-09-23)

Eddie: "For customer page, the email summary if I click refresh, can it
refresh the latest update?" Traced the architecture: `CustomerDetail.jsx`'s
Email Summary "Refresh" always summarizes whatever's *already* in
`customers/{id}/email_threads` (a live Firestore read) — but that
collection is only populated by a **separate** ingestion step,
`email-sync/sync.py`, polling the live IMAP mailbox. Checked this Mac's
`launchd`/`crontab` and found exactly one scheduled email job,
`com.crystocraft.email-rescan` — a **full** rescan (`sync.py --rescan` +
`archive_import.py --rescan --all`), Sunday 3am only. So a Monday email
wouldn't reach Firestore (and therefore Refresh) until the following
Sunday. Eddie confirmed the live source is the `mbox.uart.com.hk` mailbox
(IMAP backend `mail.s406.sureserver.com`) — the PST archive
`archive_import.py` reads is static and doesn't need frequent re-runs, only
`sync.py` does.

Added a second `launchd` job, `com.crystocraft.email-hourly-sync`
(`email-sync/hourly_sync.sh`, `StartInterval: 3600`) — plain `sync.py` (no
`--rescan`), a fast UID-incremental fetch of only new mail since
`state.json`'s last-seen UID. Confirmed DeepSeek cost is completely
unaffected by this — `sync.py` never calls DeepSeek; summarization only
happens on an admin's manual Refresh click, same as before, and `sync.py`'s
own comment says so explicitly. Firestore write cost is trivial (single-
digit-to-low-tens new messages/week company-wide, per the existing weekly
logs) and IMAP load is a routine mail-check, same as any client. Loaded and
verified live: first hourly run (right after setup) picked up 52 new
messages since last Sunday's rescan, matched 12 to real customers/leads,
finished in ~3.5 min. Documented both schedules — the existing weekly one
was previously undocumented anywhere — in `docs/reference/LOCAL-TOOLS.md`'s
new "Scheduled email sync" section (incl. the exact commands to recreate
the hourly job on the other Mac, since `~/Library/LaunchAgents/` isn't
git-synced) and `docs/skills/SOURCING-HUB.md`'s email capture entry.

### Blank Save-as-PDF on SI/PU invoices — a global print-CSS leak (2026-09-24)

Eddie reported: "something wrong with the print function of the App. Shows
nothing when print, even in PDF" — a screenshot of the SI portal invoice's
print dialog showing a completely blank page. Traced it to `src/index.css`:
a `@media print { body * { visibility: hidden; } #spec-sheet-print-target
{ visibility: visible; } ... @page { size: A4 landscape; margin: 0 } }`
block added for the Product Design spec-sheet print feature (V8.16), but
written into the **global** stylesheet with no gating — it hid every
element on every print job app-wide, and only the spec-sheet component
ever defines the one id that would un-hide anything. Confirmed the same
would blank PU/credit-note/proforma/packing-list/catalogue/portal-invoice
prints too, since none of them define that id either.

Moved the whole block out of `index.css` into a `<style>` scoped inside
`SpecSheetEditorForm.tsx` itself, so it only exists in the DOM while that
one editor is mounted — `@page` can't be gated by a class/selector, so a
body-class toggle wouldn't have been enough; full removal from global
scope was the only correct fix. A follow-up sweep for the same bug class
(a feature-specific rule left unscoped in shared code) found the app's
other print-CSS blocks were all already correctly self-contained, except
one **fragile-but-not-leaking** one: `CataloguePreview.jsx` targeted
`Layout.jsx`'s chrome via brittle DOM-position selectors (`#root > div >
div > main`, etc.) that would silently break if Layout's nesting ever
changed. Replaced with explicit `data-print-shell`/`data-print-hide`/
`data-print-root` attributes on the Layout elements themselves. See
`LESSONS-LEARNED.md` L-30. Verified live in the browser dev server
(customer contact form's WhatsApp fields were also simplified same
session — see below — unrelated fix, same conversation).

### Portal invitations: admin-created ones now auto-approve at claim time (2026-09-24)

Eddie: "I wonder if invite a customer to portal can already set the markup
and pricing so that there is no need for another access approval, just
enter set password and can go in?" Traced the existing SU-07A flow: an
admin invitation already carries a `customer_id` chosen at invite time
(`createInvitation` requires one) — the separate "Approve" click in
`PortalInvitations.jsx` was re-confirming a decision already made, not
making a new one. The one genuine reason a review gate exists at all
(self-serve applications, `source:'self'`, which start with NO customer
link — an admin must pick one before approval can mean anything) doesn't
apply to the admin-invite path.

Extracted `approveInvitation`'s core (mirror `sensitive`/`erp_code`/
`erp_code_shared`/`company_name` onto the user doc, flip both docs to
`approved`, send the password-setup/Google-approved email) into a shared
`runApproval()` helper in `portal-invite.js`, now called from THREE places:
`approveInvitation` (manual path, unchanged), and a new branch inside
`claimInvitation`/`claimInvitationGoogle` for `source:'admin'` invitations
— which is every real caller of those two functions, since self-serve
applications write `status:'claimed'` directly in their own
`applyForAccount`/`applyForAccountGoogle` and never reach them.
`InvitationClaim.jsx` now shows "You're in" instead of "pending review" for
the normal case.

This surfaced a real gap: with no manual approval step left, a newly-
approved account had no source for `ws_discount_pct`/`base_currency`/
`fx_rate`/`corp_markup_override` except `AccountEdit.jsx`'s own defaults
(100% list price, USD, no override) until an admin remembered to set it
separately — the customer could see full list price immediately. Fixed by
letting the admin set pricing **at invite time**: `CustomerDetail.jsx`'s
"Invite to portal" now opens `InvitePricingDialog` first (same fields/
defaults as `AccountEdit.jsx`'s own "Pricing" card), `createInvitation`
stores it on the invitation doc, `runApproval()` mirrors it onto the
account when present. Two real bugs found and fixed along the way — see
`LESSONS-LEARNED.md` L-31 (re-inviting an already-pending contact silently
dropped the new pricing) and L-32 (the pricing dialog closed itself on the
first click into the currency `<select>`, fixed with the standard
`e.target === e.currentTarget` backdrop guard). Confirmed working live by
the owner: "The invitation is working, my customer can login without my
authorization."

### Contact form: WhatsApp fields simplified; redundant channel pill removed (2026-09-24)

Eddie, from a screenshot of the customer contact form: "There is a repeat
of whatsapp (unclassified) / Personal / business — I think just need to
keep one whatsapp number and add more if the contact has more. Also in the
channel there is a whatsapp manual which is redundant." Confirmed
`whatsapp_personal`/`whatsapp_business` genuinely drive Draft Daily's
outreach-channel choice (real logic, not just display) — so the fix was UI
progressive-disclosure, not a schema merge: `CustomerForm.jsx`'s new
`WhatsAppNumbers` component shows one number field by default, with an
"Add another WhatsApp number" link revealing the second (now labelled
Personal/Business) once there's a reason to tell them apart; the legacy
unclassified `whatsapp` field only shows when a contact already has one.
`domain/customer.js`'s `CHANNELS`/`NO_API_CHANNELS` lost the redundant
plain `'WhatsApp'` entry — confirmed safe since `EnquiryForm.jsx`/
`CustomerDetail.jsx` already render an unrecognized saved channel value as
"(legacy)".

## V8.15 — Crystal costing: PU-price lookup (2026-09-06)

`APP_VERSION` bumped to `V8.15` (cycle start). Also folded in the pending
`docs/reference/LOCAL-TOOLS.md` note that the QA-admin password is now set
(verified login).

### Docs reorg — 22 loose root `.md` files moved under `docs/` (2026-09-10)

The repo root had 27 `.md` files; navigation was by grep. Moved 22 with
`git mv` (history preserved) into four folders, rewrote every reference —
doc↔doc links **and** the ~20 source-file breadcrumb comments — in the same
commit. Root now keeps only the agent entry points: `CLAUDE.md`, `AGENTS.md`,
`INDEX.md`, `PROJECT-PLAN.md`, `TECH-DEBT.md` (+ all build config).

| New home | Files |
|---|---|
| `docs/reference/` | API-REFERENCE, DOMAIN-MODULES, FIRESTORE-COLLECTIONS, LOCAL-TOOLS |
| `docs/plans/` | JES-RETIREMENT-PLAN, RBAC-FLEX-PLAN, PRODUCT-VARIANTS-PLAN, Customizer_Build_Plan, RESERVE-QTY-EDIT-AUDIT |
| `docs/specs/` | Corp_Gift_Customizer_Spec, Crystal_Fabric_Studio_Spec, Customer_Brand_Gallery_Spec, Range_Colour_Preview_Spec, Sun-Life-Proposal-Build-Spec, WooCommerce_B2C_Sync_Spec, Inventory_Roadmap_V7.13_Spec, gift-selector |
| `docs/erp/` | V7.15_ERP_Inventory, PBIS-IMPORT-FORMAT |
| `docs/archive/` | costing-tool-Perplexity-input-June1, ERP-coding-summary, TECHNICAL-Expense-Tool (zero inbound refs) |

`docs/skills/` unchanged. Convention held: backtick paths in docs are
repo-root-relative; markdown `[]()` links between `docs/` subfolders use `../`.
This PROJECT-PLAN's own historical entries below were **not** rewritten — a bare
`Foo_Spec.md` mention still resolves with `grep -r`.

### Graphify — a code-graph orientation tool, set up (2026-09-10)

Owner asked to index the repo for AI-agent use. Installed `graphifyy` (PyPI,
via `uv tool install "graphifyy[openai,sql]"`) — turns code + docs into a
queryable graph: communities, god nodes, doc↔code links. Full detail lives in
`graphify-out/README.md` and `docs/reference/LOCAL-TOOLS.md` "Graphify"
(install, gotchas, the two deliberately-skipped auto-wiring steps); this entry
is the pointer + the decision record.

- **Full semantic extraction** (DeepSeek backend, `DEEPSEEK_API_KEY` from
  `.env.local`): 4,401 nodes / 10,094 edges / 298 communities, 98% EXTRACTED,
  ~$0.05. God nodes: `react`, `db` (Firestore — confirms no data-access layer
  between components and Firestore), `lucide-react`, `useT()`, `authedUser()`.
  It reconstructed real workflows unprompted as hyperedges (the SEO
  control-plane write loop, the Sales Invoice/Credit Note/UC allocation flow,
  the ERP read-only sync steps) and linked `LESSONS-LEARNED.md` entries to the
  code they describe.
- **`graph.html` fixed to work offline** — it defaults to loading vis-network
  from `unpkg.com`, which every non-browser viewer blocks. Vendored the
  library in (`graphify-out/vendor/`); `scripts/graphify-localize.sh`
  re-applies this after any rebuild.
- **Cross-repo merge with the Crystocraft Expense Tool** (separate repo,
  `~/Documents/Coding/Crystocraft/Accounting/Expense Tool V1` —
  `github.com/eddiecychou/crystocraft-expenses`; linked via an HTTP sync,
  `finance-po-sync.js` ↔ `sync-operation-center.js`, not shared code). Indexed
  it too (498 nodes / 1205 edges, ~$0.05), then `graphify merge-graphs`
  unioned both into `graphify-out/merged-graph.json` (5,292 nodes — **no
  cross-repo edges**, the link is an HTTP boundary). Built a hand-rolled
  viewer, `merged-graph.html`, with a **Repository toggle** (graphify's own
  `export html` collapses anything over 5,000 nodes to a community blob, so
  it can't render this one) — unchecking either repo shows the other alone.
  Rebuild both: `scripts/graphify-merge.sh`.
- **Deliberately not installed:** `graphify claude install` (CLAUDE.md
  section + a PreToolUse hook that nudges/blocks file reads toward
  `graphify query` first) and `graphify hook install` (git hooks that
  auto-rebuild the graph on every commit). The git-hook path fights the choice
  to keep `graph.json`/`graph.html` tracked (~9 MB churn per commit); the
  CLAUDE.md+hook path adds read-gating friction for a graph that isn't
  continuously kept fresh. Revisit either if usage patterns change.
- Indexed via `SKILL.md` §4 step 5 as an optional orientation aid — not a
  replacement for §5's feature-area router.

### Crystal costs ↔ JES purchase prices — the buy-side mirror of V8.14's Item price history

The owner sets `settings/crystal_unit_costs` by hand. For big facet stones
(octagons) he knows the number and adds a fixed material cost mentally — the PU
in JES only carries his supplier's *processing fee*, not the stone — so that
stays a manual assumption. The pain is the small Swarovski / Preciosa pavé
(PP18/26/32): no price in his head, so every costing pass meant leaving the app
to dig through PU lines in the ERP. This surfaces that number where the cost is
set, without modelling anything.

- **New view `erp_item_purchase_history`** (`erp-sync/api_views.sql`) — the exact
  twin of `erp_item_sales_history`: `raw.purchasedetail ⋈ raw.purchase` on
  `puno`, one row per PU line with the header's date / supplier / currency, a
  computed `net_price` = line amount ÷ qty (buy-side markup is normally 1, but
  `unit_price` + `markup` are exposed too). Index `ix_pd_itemcode`. Applied to
  Supabase (37,538 lines, 5,018 distinct item codes; BDC crystal codes show
  real RMB 0.75–0.90/stone). Prices never FX-converted (CLAUDE.md).
- **New `/api/erp` entity `item_purchase_history`** (`netlify/edge-functions/erp.js`).
  RBAC: the whole ERP surface is still all-or-nothing `erp`, but this one entity
  is also reachable by a `staff` account holding `pricing` **or** `supply` — it
  exposes only what we paid for one item code, not the customer / margin
  surface. The role gate now parses the payload first so it can see the entity.
- **ERP Lookup → "Item purchase history" tab** (`ErpLookup.jsx`), next to Item
  price history. `PriceSummary` was parametrised (`groupField` customer|supplier,
  labels) and reused verbatim — groups by item + supplier + currency →
  first / latest / min / max / Δ%.
- **Crystal costs tab — inline "PU paid" readout** (`Components.jsx`,
  `CrystalErpPrice`). Each `crystal_unit_costs` row gains an optional
  `erp_codes[]` (one-time link via an ERP item search; `norm()` in
  `crystalCosting.js` normalises it). Once linked: latest paid price +
  date + supplier + PU no., a range line when there's history, a **"Use PU
  price"** button that fills the editable cost field, and an amber **"your cost
  is below the last price paid"** flag (same-currency only; a note when
  currencies differ). Reference only — it never writes the costing engine;
  `rangeCosting.js` is untouched. No material/processing modelling, no auto-fill.

**Verified:** `vite build` + `qa/eslint.no-undef.mjs` clean. Crystal Costs tab
and the new ERP Lookup tab render and switch with no console error (QA-admin
login, local dev). The view was checked with a real Supabase query. **Not**
verified live: the actual PU-price fetch — local dev has no Supabase creds so
`/api/erp` returns "Server not configured"; the end-to-end readout only works
after deploy. Same standing gap as prior cycles: no new automated tests.

### SEO control plane — server-side re-validation (2026-09-06)

Prompted by a DSH note ("if the OC re-validates server-side, sync your
validate-payload.mjs copy — it changed 4× this session"). The OC did **not**
re-validate: `seo-batch.js` `create` stored DSH's self-reported `validation`
block on trust, so the "no payload reaches a write without passing the code
gate" guarantee rested entirely on DSH's honesty.

- `seo-batch.js` now imports the OC's own `seo-control-plane/validate-payload.mjs`
  (the SSOT, unchanged since commit `0f88497`) and re-runs it on every item in
  `create`. Stored `validation` = the OC's result (`by:'oc'`); DSH's is kept as
  `dsh_validation`; `validation_mismatch:true` where the two `passed` verdicts
  differ. `create` returns `failed_validation` (count) + `mismatches` (indexes).
- `poll` hard-gates: an item approved in `/seo-review` but with
  `validation.passed === false` is handed back as `decision:'blocked'`
  (+`block_reason`, +`blocked_count`), which DSH's `decision === 'approve'`
  filter already skips.
- `SeoReview.jsx` surfaces the mismatch ("DSH self-reported passed — disagrees
  with the OC re-check"); `bulk('approve', true)` now keys off the OC verdict.
- `DSH-BRIEFING.md` §2–7 + the `create` contract updated: send `source` (the
  EN original) on every translation item so the structure/parity/brand checks
  can run server-side; the OC won't pull a diverged DSH fork — send a diff to
  fold into the master, then re-vendor.

**Verified:** `validate-payload.test.mjs` 11/11 green; the relative import
resolves; a scratch harness exercised `revalidate()` + the poll gate against
sample items (placeholder + publish-translation + broken-Elementor all caught,
`validation_mismatch` set where DSH lied, `poll` downgraded the approved
failures to `blocked`). Not run against live Firestore — `initAdminApp` needs
the service-account env vars that aren't in local dev.

### The DSH drift — folded into the master (2026-09-06)

DSH sent its 4 local fixes (all false-positive reductions). Applied to
`seo-control-plane/validate-payload.mjs` verbatim in intent:

1. `payloadText()` skips the `yoast_head` / `yoast_head_json` keys — Yoast's
   generated head (og + JSON-LD, `"name":"Crystocraft"`) is read-only and was
   tripping `brand_terms_preserved` on Woo products (B53).
2. `brand_terms_preserved` now strips `<script>`/`<style>` bodies then tags on
   both sides before the compare — inline JSON-LD embeds brand names (B53).
3. zh-hant `SIMPLIFIED` set: removed `只 繁 慕 谷 回 台` — all valid Traditional
   forms (舞台 / 回顧 / 繁體 / 山谷 / 羨慕), false positives (B51/B53).
4. ja `wrong_language_chars` now uses a separate curated `SIMPLIFIED_JA`
   (PRC-only) list — the zh-hant set is ~90% valid Japanese kanji so every ja
   payload was flagged (B54).

A 5th fix followed (`fad3ddf`): the blanket `por favor` match in
`PLACEHOLDER_RX` false-positived polite Spanish ("por favor contáctenos");
`por favor` now only flags via `SPANISH_INSTRUCTION_RX` when it fronts a
translator-instruction verb (B51).

7 regression tests added (`validate-payload.test.mjs`, 18/18 green). The
server-side re-validation in `seo-batch.js` picks these up automatically (same
file). **DSH re-vendors from `fad3ddf` and re-runs validation on the in-flight
batches** (diff `SPANISH_INSTRUCTION_RX` — our instruction-verb set may not
match DSH's char-for-char).

### Customer contact — Alibaba ID field (2026-09-08)

`customers.contacts[]` entries gain an optional `alibaba_id` (the person's
Alibaba account handle, for matching an Alibaba Messages / RFQ contact back to
a customer). Added to `normalizeContact` in `src/domain/customer.js` (the
single read/write choke point — merge and the scalar-mirror path inherit it),
the `ContactsEditor` in `CustomerForm.jsx` (full-width input under the
WhatsApp/WeChat row; folded into the drop-blank-card filter), and the contact
display on `CustomerDetail.jsx` ("Alibaba: …"). No new collection, no rules
change, no top-level mirror.

### Figurine component prices — 昌乐/潇洒 quote import + Price List tab (2026-09-09)

Production staff keep supplier processing quotes in an Excel (`昌乐,潇洒,加工报价.xlsx`,
sheet `报价明细`, 226 rows). Two suppliers, told apart by the `生产需求` column:
`生产…` → **Xin Chang Le Metals (信昌乐五金)** (`a2KeIFYp…`, C85), `锌合金…` →
**Xiaosa Metals (潇洒五金)** (`FHCTZLFj…`, D15). Plating from the same column:
`铬/电铬/镀铬` → C, `仿金/电仿金/仿金色/金` → G. Price = the all-in casting+plating
cost.

Imported via a one-off `firebase-admin` script (service-account key in the repo
root, `.gitignore`d), matching each row to a `range_components` doc by code
(exact → NFKC/full-width fix → `-1G`↔`-1(G)` plating-suffix norm → alnum stem),
then writing one `supplier_quotes` subdoc per component with `is_preferred:true`
and running the same denorm the UI's `saveComponentQuote` does (copies the
quote's `unit_cost` onto the component). Owner-approved dry-run first.

**Result (196 / 226 rows):** 160 quotes on existing components + 5 the matcher
first missed + **31 new `range_components` created** (code + name from the
sheet + plating + supplier + preferred quote; no BOM link yet, so they don't
touch any product cost until attached). `range_components` 792 → 823. Two
review CSVs were sent to the owner.

**Not imported (30 rows), owner input needed:** 10 plating-only prices
(`电铬`/`镀铬` alone — a re-plate cost, not the part cost); 4 non-`FM-` codes
(`K-71`/`C-71` music-box bases); 1 zinc/nickel plating (`FM-081PT02`); 8
name-in-code-cell / blank-code rows; 6 blank-price rows.

**Price List tab** (`Components.jsx` → `ComponentPriceList`, commit `dc39ad6`):
a dense sortable table of every `range_components` code's denormalised
`unit_cost` + supplier — search (code/name/supplier/category), filters
(plating, supplier, costed/missing-price), sort by any column, "Copy table" →
TSV to clipboard. Code links to `/components/critical/:id`. Built because
checking a part price otherwise meant opening each figurine's costing page.
`normComponent` now surfaces `preferred_supplier_name` (read-only; the editor
still doesn't write it).

### Production feedback from XiangXia — PU description line breaks + loose-part reserve (2026-09-10)

Two items from a screenshot report by the production colleague (`~/Desktop/app问题.xlsx`):

- **PU line description ate line breaks** ("文字内容不能分行"). The description
  cell in `PurchaseOrderForm.jsx` was a single-line `<input>` — you couldn't
  even type a newline. Now a growing `<textarea>` (auto-height on input,
  `rows=1` min). `\n` survives save (`cleanLines` only trims the ends).
  `PurchaseOrderPrint.jsx` line cell and `PurchaseOrderDetail.jsx` line cell
  now render with `white-space: pre-line` / `whitespace-pre-line`.
- **Loose component lines on an order reserved nothing** ("缺少部份 bom").
  `computeRequirements` (`src/mrp.js`) only exploded a line through a matched
  Range BOM; a line whose `item_code` is itself a `range_components` code (loose
  music-box parts, etc.) matched no product and fell into `skipped`/`unmatched`,
  so its stock was never reserved on the shipment's Component-stock panel. Now a
  direct component-code match becomes a 1:1 requirement (`qty × perUnit`) before
  the figurine/skip split. See **L-19**. Shared with the MRP Requirements report
  (verified it still computes clean — 8 PIs, no errors).

**Editable reserved quantity (2026-09-10)** — "可以修改数量吗". A reserved
line's qty is now editable inline on all three order-stock panels (Component,
Crystal, Packaging) up until Production-In. `adjustReservedLine(cfg, orderId,
label, lineId, newQty)` in `orderStock.js` posts the difference as a `reserve`
(increase) or `release` (decrease) movement on that item's ledger and rewrites
the stored `*_lines[i].qty` — the number `produceForOrder`/`releaseForOrder`
already trust. Retry-safe via a per-line `adj_seq` in the movement key (an
earlier value re-entered can't collide with its earlier movement and get
deduped). Shared cell component `EditableQty.jsx`. No `firestore.rules` or
schema change. Full design + landmines in `RESERVE-QTY-EDIT-AUDIT.md`; verified
end-to-end on a live order (reserve → 1→5→3→5→3 → release; ledger
`reserved_after` tracked every step, on-hand untouched, four distinct movements
for the repeat-value cycle, stored qty == component `reserved_qty` throughout).

Still open from her report (not yet built): per-run BOM override for
non-standard products, PO-list dedupe check against JES, PO-list sort by PU
number.

### Portal login activity — customer stamps were silently failing (2026-09-10)

Owner: "login activity only logs me, never my customers." Audit (Firebase
Auth `lastSignInTime` vs `users/{uid}.last_login_at`): **26 of 43 customers
had a real sign-in with no doc stamp**, including one the day before. Two
causes:
- **Token race** — `stampLogin` fires from `useAuthState`'s
  `onAuthStateChanged` and the `updateDoc` could go out before the Firestore
  SDK had the ID token on its connection → `permission-denied`, swallowed by
  the `.catch(() => {})`. The owner reloads all day so a stamp eventually
  lands; a customer gets one shot.
- **Fragile rule** — the `users/{uid}` self-update path compared 9 fields for
  equality (`ws_discount_pct`, `corp_markup_override`, …); any doc with an
  odd/absent/null value in one of them denied the whole stamp.

Fixes: `authActivity.js` `stampLogin` now `await`s `getIdToken()` first and
retries once after 1.5s. `firestore.rules` gains a dedicated self-update
clause — `diff(resource.data).affectedKeys().hasOnly(['last_login_at',
'login_count'])` — that permits the stamp regardless of the rest of the doc
and can't touch role/status/pricing. **Rules deployed** (`firebase deploy
--only firestore:rules`). Verified end-to-end: a real customer uid can now
PATCH those two fields via the Firestore REST API → 200. The 26 historical
mismatches were backfilled from Firebase Auth `lastSignInTime` (one-off
script): `last_login_at` set to the Auth date, `login_count: 1` (floor),
`last_login_backfilled: true` for provenance. Roster now shows 38/43
customers with a last-seen date (5 genuinely never signed in).

### Set-password page — self-serve "send me a new link" (2026-09-09)

A customer's setup link had expired (Firebase hard-caps password-reset
oobCodes at ~1h and there's no admin resend once an invitation is claimed),
and `SetPassword.jsx`'s dead-link screen just said "ask Crystocraft to resend
it" — a dead end for the owner too. It now shows an email field + **"Send me a
new link"** that fires the same public `request_password_reset` action as
Login's "Forgot password?" (branded mail via `portal-invite.js`, never leaks
whether the address has an account). A code that dies between page-load and
submit now flips to the same screen. No back-end change.

### Merchant Center — killed the autofeed that resurrected ghost offers (2026-09-09)

Not a code change — an ops fix on Google Merchant Center account `121226469`
(the crystocraft.com Shopping feed; **no MC code in this repo** — `gla_`
products come from the Google for WooCommerce plugin). DSH reported ~1,500–1,700
numeric-ID offers that kept returning after every manual deletion, assumed to
be a retired Shopify feed.

Diagnosed via the Merchant API (v1, `content` scope, the Firebase service
account added as an MC user + the GCP project registered — see `LOCAL-TOOLS.md`):
the offers were **Autofeed** — data source `10429850171` "crystocraft.com"
`input:AUTOFEED`, `autofeedSettings.enableProducts:true`, 1,689 offers across
15 locale combos. Fixed by `enableProducts → false` then deleting the data
source (owner ran the `--commit` script; API writes are classifier-blocked
from here). The `gla_` products (~1,180) were untouched. Full detail:
`merchant-center-autofeed` memory + `LOCAL-TOOLS.md`.

## V8.14 — Ecommerce catalogue visibility + the SEO control plane (2026-09-02)

One long session, several threads. The headline is the **SEO control plane** —
a structured contract between the Operation Center and the external DeepSeek
Workbench (DSH) so DSH's WordPress writes stop being "written live, damage found
days later, no restorable state" (its own `SEO/LESSONS-LEARNED.md` B1–B53).

### RBAC V8.14 — flat `admin | staff | customer` + per-user modules[]

The fixed `production` (V8.12) and `sales` (V8.13) roles are retired. Now every
non-customer non-admin account is `role:'staff'` with a `users/{uid}.modules[]`
array of module keys an admin toggles on the account page (`AccountEdit.jsx` →
"Role & access" card). 17 keys grouped in `src/access.js` `MODULE_GROUPS`
(`supply` is one key for Components+Suppliers+POs+Inventory; `erp` is
all-or-nothing). Contract: `firestore.rules`/`storage.rules` `can(m)` + `moduleList()`;
`lib/auth.js` `requireModule(req, key)` with 26 edge functions retagged off
`requireFrontOffice`/inline `isFrontOffice`/inline role checks (`erp.js` →
`erp` = full surface; `bank.js` → `invoices`). Commits 49a90cb (refactor +
rules deploy), then migration + shim removal same day.

**Migration done 2026-09-02.** The two legacy accounts were converted to
`role:'staff'` and the `production`/`sales` shim deleted entirely:
- `pack5@uart.com.hk` → `dashboard, supply, products, figurine, swatch,
  catalogues` (owner spec; dropped `erp` + `pricing` vs the old production set,
  so it lost ERP Lookup + figurine costing — admin re-adds with a tick).
- `2647939198@qq.com` → `dashboard, products, figurine, swatch, catalogues,
  pricing, customers, quotes, marketing, portal, shipping, invoices,
  credit_notes, supply` (no `uc`/`woo`/`erp`/`settings`).

Smoke-tested with `qa/rbac-rules.test.mjs` rewritten for the flat model (62
emulator assertions, all pass — the two real migrated shapes, escalation
blocks, storage path parity). Full spec: `docs/skills/ARCHITECTURE-RULES.md`
§2; `RBAC-FLEX-PLAN.md`. Staff should log in and confirm access looks right.

### Partial Simplified-Chinese UI — supply / inventory only

For staff who only read 简体中文 and only use the supply side. **No i18n
framework** — `src/i18n/` has a ~30-line `t('English source')` (the English
string IS the key; anything unwrapped or missing from the catalogue renders in
English) + `UiLangContext` fed from a new `users/{uid}.ui_lang` field an admin
sets on the account page (EN / 简体中文 dropdown, audit-logged).

Scope wrapped in `t()` (~479 keys): the sidebar nav (Supply + Dashboard
groups), Production dashboard, Inventory Status, Suppliers list + form +
detail, Components (all 8 tabs), the Purchase Order list / form / detail, the
Range component + quote forms, and the shared supply components (ConfirmDialog,
ExportFilterBar, StockEditor, StockLedger, PoReceiveStock, InventoryStockTab,
ComponentLinkPicker, ErpDocModal, SupplierAddQuoteModal, LastActualPaid,
SupplierCatalogs, SupplierVideos). Everything else stays English.

`PurchaseOrderPrint` gets its own **per-print EN / 简体中文 toggle** (`PO_L`
label set) independent of the user's UI language — defaults to it, overridable
each print, since most POs go to China suppliers but some don't. Auto-print on
open was removed so the language can be picked first.

Translation: `scripts/i18n-translate.mjs` scans `src/` for `t()` keys and fills
`src/i18n/zh-Hans.js` via the DeepSeek chat API (`DEEPSEEK_API_KEY` env, same
key the outreach edge fns use) with a supply/procurement glossary; re-runs only
add missing keys so hand-corrections in the file survive. Owner runs it and
reviews the file.

**Open / follow-up:** deeper corner strings still fall through to English (some
merge-preview pluralisation in SupplierDetail, `ImageGallery`, a few AI-result
composed messages); MOVEMENT_TYPES / PO_PAYMENT_TERMS / SUPPLIER_CATEGORIES
config labels are translated at their display sites but a couple of `.map(t =>`
shadowing spots were left English. `qa/eslint.no-undef.mjs` + `npm run build`
green throughout.

### The SEO control plane — Steps 1–4, all built

Full spec: **`docs/skills/SEO-CONTROL-PLANE.md`**; DSH handoff:
**`seo-control-plane/DSH-BRIEFING.md`**; governance: `MARKETING-WORKFLOW.md` §6.6.
The OC never writes WordPress; DSH stays the sole writer but goes through:
snapshot → validate → batch → human approval → `safeWrite` → reconcile.

1. **State store** — `/seo-state` (Ecommerce, admin) reads live WordPress
   state for blog posts + pages per language (slug, status, Yoast title/desc
   + whether hand-written, FNV-1a hash of `_elementor_data` as a layout
   fingerprint) via the new `seo-state` edge fn (WP Application Password, not
   the WooCommerce key). Cached chunked in `seo_state`; **"Save snapshot"**
   writes an append-only `seo_state_history` doc — the rollback reference to
   take before any bulk change.
2. **Batch / review** — DSH posts a batch of intended writes to the new
   `/api/seo-batch` **Node function** (Bearer `SEO_BATCH_SECRET`); it lands in
   `seo_batches` as `pending_review`. The owner approves/rejects per item at
   **`/seo-review`** against a real `before → after` field diff, then "Send to
   DSH" flips it to `approved`. DSH `poll`s, executes, posts `result` back.
   New shared `netlify/functions/lib/firebaseAdmin.js` (portal-invite migrates
   to it later — TECH-DEBT).
3. **The code gate** — `seo-control-plane/` (dependency-free ESM, OC-owned
   SSOT, DSH vendors verbatim): `validate-payload.mjs` — 15 checks each mapped
   to a B-lesson (B6 length anomaly, B12 placeholder, B20 stale-layout, B33/B35
   CJK leak, L-09 double-brand, Rule 4 never-publish-unlinked-translation…),
   11-case test all green; `safe-write.mjs` — snapshot → write → re-read →
   abort on drift outside `expectedFields`, with a dedicated variation
   id/price-hash guard for B52 (the whiskey-3194 price wipe).
4. **Reconciliation** — `/seo-reconcile`: current state vs a history snapshot
   ("has anything drifted since T?") or vs an executed batch ("did our approved
   changes land and stay?"). Buckets: changed/new/gone, or held/drifted/failed.

**Deploy note:** this cycle changed `firestore.rules` **three times**
(`woo_cache`, `seo_state`/`seo_state_history`, `seo_batches`) — each deployed
`--only firestore:rules` **before** the Netlify push (L-11). `SEO_BATCH_SECRET`
was set on Netlify + the Workbench `.env` by the owner.

**Still to do (DSH side):** vendor the two `.mjs` files, wrap its `wp-api.mjs`
write path so nothing writes WordPress except through `safeWrite`, add the
batch calls to its pipeline, paste the `§4c` block into its
`MASTER-SKILL-ALIGNMENT.md`, and run one small real batch end-to-end first.

### Ecommerce catalogue visibility (the reason the owner can now *see* Woo)

- **Woo Catalogue** (`/woo-catalogue`) — every product regardless of status,
  variations nested, price range, sales, stock; **SEO checklist** tab (real
  Yoast title/meta-desc + heuristics: missing alt, thin description, no
  category, weak slug, over-long title); **Translations** tab — the site runs
  **WPML** (en/es/zh-hant/ja/fr) + **Yoast v28.4**, both exposed inline on
  `wc/v3/products` as `lang`/`translations`/`yoast_head_json` (confirmed by the
  Diagnostics probe). New `catalogue_page` + `probe_i18n_seo` ops on
  `woo-sync.js`. Sortable columns, chunked cache.
- **Woo Stock Match** (`/woo-stock`) — WooCommerce catalogue stock vs the
  `b2c_stock` Finished Goods collection. Match = one-time manual SKU link
  first (most B2C products are variable products with blank variation SKUs),
  then exact normalised SKU. `products_page` op; `setWooLink` on `b2c_stock`.
- **`woo_cache/{doc}`** — pure cache (admin only): `orders`,
  `product_catalogue`, `customer_scan`, `catalogue_overview` (+ chunks).
  WooCommerce Sync, the "Scan order history" bulk scan, Stock Match and
  Catalogue all **restore on open** instead of re-hitting WooCommerce every
  visit; the fetch/scan button refreshes. Size-guarded ~900 KB/doc.

### Other threads

- **Supplier document viewer** — `SupplierCatalogs.jsx` "View" opens a modal:
  Office files (≤10 MB) via Microsoft's Office Online embed through a new
  `/api/office-file/*` proxy (a raw Firebase download URL fails MS — no
  extension, octet-stream Content-Type); PDF at any size; larger Office files
  just download (MS caps at ~10 MB — the two live supplier decks are 53/98 MB).
  Upload now sets an accurate `contentType`.
- **Password reset** — the login page's "Forgot password?" now sends a branded
  email from `noreply@crystocraft.com` via Resend (new public
  `request_password_reset` action in `portal-invite.js`) instead of Firebase's
  default `noreply@<project>.firebaseapp.com` template, which was landing in
  junk. Never reveals whether an account exists.
- **Blog publish quality** (generator side — audit of two live posts in
  `MARKETING-WORKFLOW.md` §3): CTA is a burgundy square `<a>` not `wp:button`
  (the theme renders `wp:button` as a hard-black rounded pill); gallery columns
  capped at 2, `is-cropped` dropped, captions kept; `paraBlock` trims + `\n`→`<br>`;
  publish blocked until a hero + ≥1 content image. The washed-out `#666`
  body/heading colour and tight line-height are theme-side (DSH).
- **Sidebar regroup** — Catalogue order Figurine → Corp Gifts → Swatch; new
  **Finance** group (Sales Invoices, Credit Notes, UC Registry — pulled out of
  Sales); new **Ecommerce** group (Woo Catalogue, SEO State, SEO Review, SEO
  Reconcile, WooCommerce Sync, Woo Stock Match).

### V8.14 follow-ups (2026-09-03)

A second session on the same cycle — a pasted code review, a bug scan, and a
run of small UI asks found through live use.

- **RBAC code-review follow-up** (`f643c57`, docs `23f08d4`). The mechanical
  `requireFrontOffice → requireModule` migration had keyed several AI/OCR-assist
  edge fns to `quotes` (the ex-`sales` proxy) even though their only callers
  live in other modules — over-restriction, dead features for the staff meant to
  use them. Fixed by grepping each `/api/<name>` caller and using the route
  `<Gate module>` it sits behind: `process-quote`/`extract-po` → `supply`,
  `extract-pi` → `shipping`, `compose-message` → `customers`,
  `generate-marketing-copy`/`rewrite-section` → `['products','figurine','marketing']`
  (any-match), `scrape-images` → `figurine`, `woo-sync`/`seo-state` → `woo`.
  `requireModule(req, key)` now takes a string **or an array**. `API-REFERENCE.md`
  auth column, `ARCHITECTURE-RULES.md` §2 and `TECH-DEBT.md` updated to match.
  Owner-decision items left as-is: `erp` stays all-or-nothing; the three
  unauthenticated customizer/enhance-image fns stay open (both already in
  `TECH-DEBT.md`).
- **i18n bug scan** (`a634529`). No functional bugs. Three `reduce`/`map`
  accumulators named `t` were shadowing the translator in the same scope —
  renamed to `acc`/`term`/`tot`. The PO printout's auto-`window.print()` on page
  open was removed on purpose so the EN/中文 toggle can be set first.
- **UI, found through use** (`a69d60b`, `8f0208e`):
  - *SEO Review* right panel overflowed — the `[240px_1fr]` grid's `1fr` track
    won't shrink below content without `min-w-0`, so the wide before→after diff
    pushed the page sideways. Added `min-w-0`, made the diff `table-fixed` +
    `break-all`, and added a Hide-list / Show-batches toggle so the diff can use
    the full width.
  - *Operation Center sidebar* is now collapsible to a `w-16` icon rail
    (`localStorage: oc_nav_collapsed`) — collapse arrow top-right on the logo
    row; when collapsed the logo is dropped, just the expand arrow.
- **ERP Lookup → Item price history** (`d9852ee`, layout `3d3c465`/`536acd2`).
  New tab, sitting next to Invoices. Search an item code / description /
  customer → every sales-invoice line it appeared on, with the parent invoice's
  date / customer / currency joined on and a computed **net unit price**
  (line total ÷ qty — the real transacted price after per-line markup; JES's
  `unit_price` is only the list reference). A `PriceSummary` strip groups the
  result by item + customer + currency → first / latest / min / max unit price
  and the % change — the input to a quote or a price-adjustment call. Prices
  stay in each invoice's own currency, never FX-converted.
  - New curated view `erp_item_sales_history` (join `salesinvoicedetail` →
    `salesinvoice`) + index on `salesinvoicedetail(sditemcode)` + grants, in
    `erp-sync/api_views.sql`; applied to Supabase (130,510 rows). New
    whitelisted `item_history` entity in `erp.js`. The entity tab bar was
    reworked from a one-row scroll to an even 2/4-col grid (8 tabs overran a
    laptop viewport).
- **Mobile responsive fixes** — `SupplierDetail` / `MarketingContactDetail`
  headers stack on phones (the pinned action-button group was overflowing);
  `EnquiryForm` (Log Interaction) Date+Channel and the MC field grids collapse
  to one column below `sm`.
- **Brand & Proposal split off Customer Detail** (`/customers/:id/brand`, new
  `CustomerBrand.jsx`). `CustomerBrandGallery` + `ProposalEditor` (~1,200 lines
  of curation UI) were rendered inline on the ~2,000-line `CustomerDetail`.
  Customer Detail now shows a `BrandProposalCard` — a thumbnail strip of the
  customer's own brand assets + the proposal status — that links to the new
  page. Both child components already took only `customerId`; the move was
  routing + the card.
- **`enhance-image` prompt provenance** (`baaa6ca`) — lifted from an external
  image-generation skill the owner shared, cross-checked against what §6
  already documents for the Artgen engine. `enhance-image.js` gained a
  `PROMPT_VERSION` constant (bump on any `PROMPTS`/`FRAMING`/`EXCLUDE`/
  `COLOR_RULES` edit) and returns it + `model` with the image; `ImageGallery`
  / `RangeForm` write an `ai_enhance` record (mode / model / prompt_version /
  reframed / color_warning / timestamp) on Keep. Plus two prompt-writing rules
  commented into `enhance-image.js` and folded into `MARKETING-WORKFLOW.md`
  §4a: don't name an example object in style text unless it's already part of
  the product; don't let a prompt invite text.

## Current Status — V8.14 CLOSED as of 2026-09-04

**Shipped this cycle** (see the `## V8.14` section + `### V8.14 follow-ups`
above for detail on each):
- **SEO control plane** Steps 1–4 — the structured OC⟷DeepSeek-Workbench
  contract (`/seo-state`, `/seo-review`, `/seo-reconcile`, `seo-state` edge fn,
  `seo-batch` Node fn, `seo_state`/`seo_state_history`/`seo_batches`, vendored
  `seo-control-plane/`). New docs `SEO-CONTROL-PLANE.md`, `MARKETING-WORKFLOW.md`
  §6.6.
- **RBAC flattened** — fixed `production`/`sales` roles retired; every internal
  account is now `staff` + a per-user `users/{uid}.modules[]` list (17 keys).
  Both live accounts migrated 2026-09-02, shim deleted. Code-review follow-up:
  edge-fn module keys corrected (AI/OCR-assist fns had been mis-keyed to
  `quotes`), `requireModule` takes a string or array, `erp.js`/`bank.js`
  per-entity tiers removed.
- **Partial Simplified-Chinese UI** — supply/inventory pages only. `src/i18n`
  (`t('English')=key`), `users/{uid}.ui_lang` (admin-set), per-print PO EN/中文
  toggle, `scripts/i18n-translate.mjs` (DeepSeek). Bug scan clean (three
  `reduce`/`map` accumulators renamed off `t`).
- **Ecommerce catalogue visibility** — Woo Catalogue + Yoast/WPML, `woo_cache`
  chunked, per-language `catalogue_page`.
- **ERP Lookup — Item price history** — new tab + `erp_item_sales_history`
  view (invoice lines × their header, computed net unit price), `PriceSummary`
  strip grouping by item + customer + currency. For quoting / price-adjustment
  decisions.
- **UI / mobile polish found through live use** — SEO Review overflow +
  Hide-list toggle; collapsible Operation Center sidebar; ERP Lookup tab grid;
  Supplier / Marketing-Contact detail headers + the Log Interaction form made
  responsive; Marketing Contact detail split.
- **Brand & Proposal moved to `/customers/:id/brand`** (`CustomerBrand.jsx`),
  Customer Detail shows a summary card.
- **`enhance-image` provenance** — `PROMPT_VERSION` + `ai_enhance` record +
  two prompt-writing guardrails.

**Honest gaps:**
- **No automated tests added** beyond the rewritten `qa/rbac-rules.test.mjs`
  (62 emulator assertions, flat model) — same standing gap as every prior
  cycle.
- **Nothing this cycle was click-tested in the running app.** `.env.local`'s
  `QA_ADMIN_PASSWORD` is still the literal placeholder `whatever-you-set`, so
  the QA-admin browser login does not work. Everything shipped is
  esbuild-parsed + `vite build`-clean only; the RBAC rules are emulator-tested;
  the ERP view was verified with a real Supabase query (130,510 rows). The
  owner / staff verify the UI in production. **Set a real QA password to
  restore Claude's self-verify path** (see the `qa-admin-login` memory).
- **`firestore.rules` / `storage.rules` deploy separately** from Netlify and
  must go first. The V8.14 flat-model rules were deployed during the cycle; if
  V8.15 touches `access.js` module keys, re-deploy rules and re-run the
  emulator test.

## Where V8.15 starts

- **Bump `APP_VERSION` to `V8.15`** in `src/appInfo.js` as the first commit
  (cycle-start convention — never at close).
- **Owner decisions still open from the V8.14 code review** (both already in
  `TECH-DEBT.md`, neither is a bug):
  - `erp` module is **all-or-nothing** — a `staff` account holding `erp` sees
    the entire JES archive incl. costs/margins. Confirm that's intended or
    split it back into entity tiers.
  - `customizer-render.js` / `customizer-palette.js` / `enhance-image.js` still
    have **no auth check** (quota/CPU abuse only — the secrets stay
    server-side). Recorded, accepted since V8.13; revisit only if abuse shows.
- **QA login** — set `QA_ADMIN_PASSWORD` so UI changes can be self-verified
  again instead of shipped parse-only.
- **Carried-forward, not started:**
  - `portal-invite.js` still carries its own PEM-repair idiom instead of the
    shared `netlify/functions/lib/firebaseAdmin.js` — migrate when next
    touched (`TECH-DEBT.md`).
  - 13 CRM/outreach edge fns still have an inline `isFrontOffice()` copy
    instead of the shared `requireModule()` — converge when next touched.
  - Physical Design Workbench (Crystal Fabric Studio) still paused mid-build —
    workstreams 3/5 (mode-unification, photo-compositing) never started.
- **i18n** — the zh-Hans catalogue is scoped to supply/inventory only. If the
  owner wants it wider, `scripts/i18n-translate.mjs` + wrapping is the process;
  add variable-key config labels to `scripts/i18n-extra-keys.json` or they stay
  English.

## V8.12 — Role-Based Access Control (the `production` role) + PI print fix — UNDER REVIEW as of 2026-08-28

Two unrelated threads in one session (2026-08-28):

1. A follow-up **PI print bug** — the section-grouping fix that shipped in
   V8.11 made a *short* proforma worse, not better — plus the repeating
   footer V8.11 had explicitly deferred.
2. The cycle's real work: **Role-Based Access Control**. A new internal
   staff role, `production` (factory floor), that sees only the supply side
   of the Operation Center and never customers, finance, quotes, proposals
   or marketing. Built Phase 1 (UI/routes) → Phase 2 (Firestore rules) as
   planned, then grew by three incremental owner requests once a real
   factory-staff account was waiting (ERP Lookup, the Figurine catalogue,
   Purchase Orders).

**Status: pushed and live; DeepSeek review done, one fix applied
(`storage.rules`, see §2.10), findings 2/3/5 are owner decisions left
as-is.** The one thing no automated check could cover — a live signed-in
`production` session click-tested through every screen — was done by the
owner after the final push and reported working; everything else was
verified headlessly (see §2.8).

### The numbers

| | |
|---|---:|
| Commits | 6 (`7e5be5a` … `c2b56c6`) |
| Files changed | 14 · +658 / −163 |
| New files | `src/access.js`, `src/pages/ProductionDashboard.jsx`, `qa/rbac-rules.test.mjs` |
| New role | `production` (roles are now `admin` \| `production` \| `customer`) |
| New Firestore rules helpers | `isProduction()`, `isStaff()` (= admin OR production) |
| Rules-test assertions | 35, all green against the Firestore emulator |
| New `settings` docs readable by a non-admin | `exchange_rates` (production, read-only) + the four Components-hub config docs |

---

### 1. PI print — page break + repeating footer (`7e5be5a`)

`ProformaInvoicePrint.jsx`, from a real 2-line proforma (SO260041 / Allie
Corporate Consulting):

- **The `.pi-closing` wrapper added in V8.11 (`7ed41ac`) backfired.**
  `page-break-inside: avoid` on the *entire* Subtotal→footer run meant that
  when the whole closing block didn't fit the space left on page 1, the
  browser moved **all of it** — subtotal, amount-in-words, remittance,
  signatures — to page 2, leaving page 1 half empty. Dropped the wrapper.
  Each closing block keeps its own `break-inside: avoid` (nothing splits
  mid-block), but they flow independently again, so a short PI is one page.
- **Repeating footer — the thing V8.11 deliberately did NOT attempt.**
  V8.11's close note argued a true `position: fixed` footer on this
  `window.print()` pipeline needed cross-browser testing first, because
  this file had regressed twice before on unverified print-CSS
  assumptions. This cycle it shipped anyway, but **verified**, not
  guessed: `.pi-foot` is `position: fixed; bottom: 0` scoped inside
  `@media print` only (screen view keeps the plain in-flow footer), with
  `.pi-doc { padding-bottom: 68px }` so the last flowing line can't collide
  with it. Matches the fixed footer `QuotePDF.jsx` got in V8.11.
- **Verification:** a scratch adaptation of `qa/pi-pagination.mjs` renders
  the real extracted print CSS headlessly through Chrome. A 2-line PI now
  prints as one page with the footer pinned to the bottom; a 40-line PI
  paginates to 3 pages with the footer at the bottom of every page and no
  row running into it. Not exercised: Safari print / iOS Share Sheet print
  (the two paths this file was burned on before) — the `@media print` scope
  and the on-screen fallback are the hedge, but a reviewer should know
  those two remain untested here.

---

### 2. RBAC — the `production` role

#### 2.1 Design — one capability map, `src/access.js` (new)

`canAccess(role, moduleKey)` is the **single source of truth**. It drives
BOTH the sidebar filter (`Layout.jsx`) and the route guards (`App.jsx`'s
`<Gate module>`), so a hidden menu item can never point at a still-live
URL. A `moduleKey` is an abstract capability, not a route — several routes
share one (`/products`, `/products/:id`, `/products/:id/edit` are all
`products`).

```
admin       → canAccess returns true for everything
production  → true only for keys in PRODUCTION_MODULES
anyone else → false  (closed default — the safe direction)
```

`AccessContext` (React context, default `'admin'`) provides the role near
the top of the tree so descendants gate themselves without prop-drilling.
Default `'admin'` means a provider-less render fails *open* for staff
tooling rather than white-screening — deliberately, because **the Firestore
rules are the real boundary regardless** (§2.4).

Role helpers `isProduction` / `isStaff` live in `hooks/useProfile.js`
alongside the existing `isAdmin` / `isApproved` / `isPending`.

#### 2.2 Phase 1 — UI isolation & route protection (`a254542`)

Navigation + route guards only. **Explicitly not a security boundary** at
this commit — the Firestore rules still gated every internal collection on
`isAdmin()`, so a `production` login literally couldn't read the
collections it was meant to until Phase 2. Committed but push held for
review, per the owner.

- **`App.jsx`** — `production` now resolves as a *staff* role (it was
  falling through to `PendingScreen`); routed into the Operation Center
  app; every route wrapped in `AccessContext` + a `<Gate module>` that
  redirects unauthorised direct-URL hits to `/dashboard`. `/dashboard`
  itself resolves per role.
- **`pages/ProductionDashboard.jsx` (new)** — the real `Dashboard` is all
  sales data (customers / quotes / orders / enquiries) that Phase 2 rules
  refuse a `production` login, so production gets its own landing page:
  inventory counts + reorder alerts, reading only production-readable
  collections.
- **`Layout.jsx`** — each nav entry tagged with a `module` key; sidebar
  (desktop + mobile "More" sheet) filtered by role, dropping a group
  heading when the role can see none of its items.
- **`AccountEdit.jsx`** — admin can assign / revoke `production` ("Make
  production staff" on an approved customer; promote/revoke on a production
  account). Staff-account delete-confirm generalised from admin-only.
- **`CustomerAccounts.jsx`** — the "Admins" tab became "Staff" and now
  includes `production` logins, so a factory account isn't invisible.
- **`appInfo.js`** — `APP_VERSION` → `V8.12` (bump at cycle start per
  convention).

#### 2.3 Phase 2 — Firestore rules, the real boundary (`3ca1be3`)

`firestore.rules` gains `isProduction()` and `isStaff()` (= `isAdmin() ||
isProduction()`).

**Opened to `isStaff()`** (read + write unless noted): `products` (+ its
`images` / BOM `components` / `supplier_quotes`; `products` *read* also
still allows approved customers via `canShop()`), `suppliers` (+
`catalogs`), `range_components` (+ `supplier_quotes` / `movements`),
`crystals`, `packaging`, `b2c_stock`, and the `{path=**}/supplier_quotes`
collection-group rule.

**`settings`** — the allowlist gains a production-only branch for exactly
the docs behind the Components-hub tabs: `format_moq`, `crystal_unit_costs`
(the factory's own raw crystal price list — supply-side, not customer
markup), `component_categories`, `crystal_colors` — plus `exchange_rates`
read-only (added in §2.6 for figurine costing). **`pricing_groups` — the
customer-tier markup table — stays owner-only.**

**Hard walls, unchanged (`isAdmin()` only):** `customers` (+ every
subcollection: brand-gallery assets, proposal, email/WhatsApp/Alibaba
threads, enquiries), `client_quotes`, `orders`, `credit_notes`, all
`marketing_*` / `outreach_*` / `draft_memory_rules` /
`outreach_topic_templates`, `uc_invoices`, and product `pricing_tiers` /
`customer_prices`. `purchase_orders` was here at this commit; moved in
§2.6.

**Self-escalation:** the existing `users/{uid}` self-update rule already
freezes `role` (a user may update their own doc only if
`request.resource.data.role == resource.data.role`), so a `production`
login cannot promote itself. No change needed; covered by a test.

**App-code guards** — two production-reachable *pages* read owner-only
collections, so they carry client guards to avoid a wall of
permission-denied errors in the console:

- **`ProductDetail.jsx`** — the `customers` fetch (only used for the
  "branded-for" image-tag picker, an admin concern) and the Pricing Tiers
  card are now `isAdmin`-only; `/products/:id/pricing` gated to a new
  admin-only `pricing` module key.
- **`SupplierDetail.jsx`** — the Purchase Orders fetch + section + "New PO"
  were made admin-only here… then un-done in §2.6 when POs were granted to
  production. Net effect in the shipped code: no guard (the page is
  staff-only anyway). A reviewer diffing `3ca1be3` alone will see the
  guard; `c2b56c6` removes it.

**Verification:** `qa/rbac-rules.test.mjs` (new) — 27 assertions at this
commit, run with `firebase-tools emulators:exec` against a real Firestore
emulator. Production allowed on every supply collection; denied on
customers / quotes / orders / purchase_orders / credit_notes / marketing /
pricing_groups / pricing_tiers; blocked from self-escalating; admin
access unchanged.

#### 2.4 Two-layer model — why both

Phase 1 (UI) is convenience and defence-in-depth, **not** a boundary: a
`<Gate>` redirect and a filtered sidebar stop an honest misclick, not a
crafted request. Phase 2 (rules, + the `/api/erp` edge function in §2.5)
is the enforcement. Everything in §2.5–2.6 that says "hidden in the UI"
also says "and refused server-side" — that pairing is the design, not
belt-and-braces excess.

#### 2.5 Grant: ERP Lookup, Items/Inventory only (`64d2b12`)

Factory staff asked to look up JES item/stock data. The ERP mirror also
holds customers, invoices and sales orders — exactly what `production` must
not see — so ERP Lookup opens to production with a hard scope of **Items +
Inventory tabs only**, enforced on both sides:

- **`ErpLookup.jsx`** — for a `production` role, the entity-tab list is
  filtered to `PRODUCTION_ERP_ENTITIES` (`item`, `stock`); default tab is
  Items; the customers / suppliers / invoices / sales-orders / purchases
  tabs are not rendered. The on-mount `loadCustomers()` call (a
  customer-import helper) is skipped for production.
- **`netlify/edge-functions/erp.js` — THE boundary.** The blanket
  admin-only gate becomes role-aware: `getRole()` replaces `isAdmin()`.
  Admin hits every entity; `production` is restricted to
  `PRODUCTION_ENTITIES` (`item`, `stock`, `warehouse`, `item_type`, `bom`,
  `alternatives`, `codes`, `sync_status`, `item_images`) and gets a 403 for
  any `customer` / `supplier` / `sales_invoice` / `sales_order` /
  `purchase` / `lines` request — so a hand-crafted POST can't reach the
  hidden data. Anyone not admin/production is still refused outright.
- `/api/uc` and `/api/bank` stay admin-only (UC Registry is not a
  production module). No Firestore rules change (a user reads their own
  `users/{uid}` doc as before).

#### 2.6 Grants: Figurine catalogue (full) + Purchase Orders

**Figurine Gifts (`54ee9b8`)** — Crystocraft's own crystal-figurine line,
which the factory makes. **Owner's explicit call: full access including
wholesale prices and the markup/costing page** — production edits
figurines like admin. This is a different decision from Corp Gifts, where
the pricing card is hidden from production; it's recorded as a deliberate
acceptance of price exposure to factory staff, not an oversight.
- `access.js`: `figurine` added to `PRODUCTION_MODULES` (all `/range`
  routes already gated `module="figurine"`).
- `firestore.rules`: `range_products` read+write → `isStaff` (was
  read-`isProduction`, write-admin) because the costing page writes back
  there. `settings` read gains `exchange_rates` for production (read-only —
  figurine costing converts HKD→USD). `RangeCosting.jsx` imports only the
  `DEFAULT_MARKUP` constant from `pricing.js`, never the function that
  reads `settings/pricing_groups`, so that doc stays sealed.

**Purchase Orders (`c2b56c6`)** — reverses the Phase-2 decision to keep
POs owner-only. POs are supplier/procurement cost data, not customer or
sales data, so `production` gets the full module.
- `access.js`: `purchase_orders` added to `PRODUCTION_MODULES`.
- `firestore.rules`: `purchase_orders` read+write → `isStaff`. The
  `counters` rule is **scoped** — production may write only the PO counter
  `pu_<yy>` (needed to number a new PO); `so_<yy>` (sales order) and
  `uc_<yy>` (UC registry) counters stay owner-only, matching those
  admin-only modules: `allow write: if isAdmin() || (isProduction() &&
  name.matches('pu_[0-9]+'))`.
- `SupplierDetail.jsx`: the §2.3 admin-only guard on the PO section
  removed (page is staff-only regardless).

#### 2.7 Final access map (as shipped)

**`production` sees:** Dashboard (its own), Corp Gifts, Figurine Gifts
(full, incl. prices + costing), Components, Suppliers, Purchase Orders,
Inventory, ERP Lookup (Items + Inventory tabs only).

**`production` is walled off from:** Customers, Quotes, Sales Invoices,
Credit Notes, Portal, Marketing, Settings, UC Registry, WooCommerce Sync,
product Pricing Tiers, `settings/pricing_groups`, and every `customers/*`
subcollection.

#### 2.8 Testing

`qa/rbac-rules.test.mjs` — **44 assertions** (35 Firestore + 9 Storage,
the latter added after the DeepSeek review — see §2.10), green against the
Firestore + Storage emulators. Covers every production-allowed collection
(read + write where applicable), file uploads to every supply-side Storage
path, every hard-wall denial (Firestore and Storage), the counter scoping
(`pu_` allowed, `so_`/`uc_` denied), self-escalation denial, and
admin-unchanged. Deliberately **not** a project dependency (same posture
as `qa/eslint.no-undef.mjs`); the header documents the run recipe.
Prerequisite: a real JRE — this Mac's `/usr/bin/java` is the macOS stub, so
a Temurin JRE was fetched to a scratch dir to run the emulator. Also run
each commit: per-file esbuild parse, `qa/eslint.no-undef.mjs` on changed
files, and a full `main.jsx` bundle to confirm every import resolves.

**Not covered by any automated check:** the live click-test of a real
signed-in `production` account — the QA credential on this machine is a
placeholder (`claude-qa@crystocraft.com` with an unset password), so I
cannot sign in as anyone. The owner created a production account after the
final push and reported it "working well" through the UI.

#### 2.9 Deploy model — a real gotcha

**Firestore AND Storage rules do NOT deploy via Netlify.** `git push`
deploys the app only; rules ship separately —
`npx firebase-tools deploy --only firestore:rules` and
`--only storage`. For a rules change that gates *existing* pages, the order
is **rules first, then push the app**, or a production login hits
permission-denied in the gap. Done together for each rules-touching commit
this cycle (`3ca1be3`, `54ee9b8`, `c2b56c6`, and the §2.10 `storage.rules`
fix); `64d2b12` was app-only.

---

### Review notes for V8.12

- **The live production click-test is the owner's, not automated** (§2.8) —
  a reviewer wanting independent confirmation would need to flip a spare
  approved account to `production` and walk the screens.
- **`SupplierDetail.jsx` PO guard appears then disappears** across
  `3ca1be3` → `c2b56c6` (§2.3, §2.6) — review the *net* diff, not the
  intermediate.
- **Figurine price exposure to `production` is intentional** (§2.6), decided
  by the owner mid-session, and is the one place production sees sell-side
  pricing.
- **PI repeating footer is verified on Chrome only** (§1); Safari / iOS
  Share Sheet print unverified, mitigated by `@media print` scoping.
- Standing gaps unchanged: no unit/integration tests in the app itself
  (only the emulator rules test + parse/lint/bundle gates); the two
  `isAdmin()` implementations and three unguarded customizer edge functions
  from V8.11's `TECH-DEBT.md` are untouched.

#### 2.10 DeepSeek code review — findings & responses (2026-08-28)

The owner ran an external review of the V8.12 diff. Outcome:

- **Finding 1 (🟠) — `storage.rules` not extended to `production`. FIXED
  (`<this commit>`).** Real incomplete rollout: Firestore writes opened for
  `production` on the supply-side collections, but `storage.rules` still
  required `role == 'admin'` on every path, so a production user could edit
  a product / figurine / component / supplier *record* but every file
  attach (gallery image, supplier catalog, BOM-quote attachment) was
  denied. Added an `isStaff()` helper to `storage.rules` (mirrors
  `firestore.rules`, `role in ['admin','production']`) and applied it to
  exactly the paths whose Firestore records are `isStaff()`:
  `products/**` (covers product images + BOM-component images + BOM-quote
  attachments), `components/**`, `supplier_quotes/**`, `suppliers/**`,
  `range_products/**`, `range_components/**`. Every admin-only object
  domain (`customers`, `customer-assets`, `marketing_contacts`,
  `catalogues`, `settings` branding, `orders`, `freight_quotes`,
  `client_quotes`, `daily_draft_images`, `campaign_images`) and the
  uid-owned `customer_uploads/**` / `renders/**` are unchanged. Verified:
  9 new Storage assertions in `qa/rbac-rules.test.mjs` (prod can upload to
  each supply path; denied `customers/`, `settings/`, `client_quotes/`;
  customer denied `products/`) — 44/44 green against the Storage emulator.
  **Deploy note:** `storage.rules` also does not ship via Netlify —
  `npx firebase-tools deploy --only storage` (see §2.9).
- **Finding 2 (🟡) — `erp_item.srp` + BOM unit costs visible to
  `production`. OWNER DECISION, deferred.** `PRODUCTION_ENTITIES` allows
  `item` and `bom`; the `erp_item` matview carries `srp` (suggested retail)
  and `explode_bom()` carries unit costs. SRP is a sales/margin number, not
  a supply fact — but the owner already accepted full sell-side pricing
  exposure for the Figurine module (§2.6), so item SRP is consistent with
  that. Left as-is pending an explicit "yes, hide SRP for production" — if
  wanted, the fix is a production-only `select` list in `erp.js` that drops
  `srp` / cost columns, not an entity block.
- **Finding 3 (🟡) — `range_colour_previews` still admin-only while
  `production` can write `range_products`. Accepted (over-restriction).**
  Production can edit `variants[].colour_images` by hand but can't run the
  colour-preview generation tool (its drafts are admin-only). Not a leak;
  the mismatch with "edits figurines like admin" is real but minor. Left
  admin-only — the preview tool also calls an admin-gated render endpoint,
  so opening just the Firestore side wouldn't make it work anyway.
- **Finding 4 (🟡) — the sync surface is 4–5 sites, not 3. `TECH-DEBT.md`
  UPDATED.** `erp.js`'s own comment adds `ErpLookup.jsx`'s
  `PRODUCTION_ERP_ENTITIES` as another partial copy of the allowlist; the
  tech-debt entry now lists `access.js`, `firestore.rules`, `storage.rules`,
  `erp.js`, and `ErpLookup.jsx`.
- **Finding 5 (🟡) — `AccessContext` defaults to `'admin'` ("fails open").
  Kept, by design.** A provider-less render would show full nav to a
  production user and rely on per-request permission-denied. This is
  deliberate (documented in `access.js`): the default only matters if the
  provider is missing, which doesn't happen in the app, and defaulting to
  a hide-everything value would white-screen a real bug instead of
  degrading. The Firestore/Storage rules are the boundary regardless. A
  reviewer who disagrees would change the default to `null` and have
  `canAccess` treat unknown roles as deny (it already does) — a one-line
  change if the owner wants it.

**Also confirmed correct by the review (kept as-is):** the Firestore rules
are precisely scoped to supply-side; `pricing_tiers` / `customer_prices` /
`pricing_groups` correctly stay admin-only; `erp.js` enforces the entity
restriction before any dispatch branch; the `<Gate>` map is single-source
for UI; self-escalation is blocked and asserted.

## V8.11 — Login Activity fixed, GA4 wired in, Quote/PI workflow gaps closed, PDF layout fixes

A long single-session cycle (2026-08-26/27), most of it started from live bug
reports and small workflow asks rather than a spec. Grouped by area below;
see git log for exact commits.

### Environment/tooling groundwork (the reason the rest of this cycle could
### move fast)

Four new repo-root docs, all linked from `CLAUDE.md`'s reading table, built
because re-deriving this every session was the actual bottleneck:
- **`LOCAL-TOOLS.md`** — what's already installed/logged-in on this Mac's
  shell (Node, `firebase-tools`, `flyctl`, git via keychain, Netlify's
  git-integration deploy model, and now GA4 read access — see below). Also
  documents that `.claude/start-dev.sh` now runs `netlify-cli dev --offline`
  instead of plain `vite` — the local dev server used to have NO route for
  any `/api/*` edge function at all, which looked exactly like a real
  WooCommerce bug ("WooCommerce sync failed (404)") before being traced to
  this. Every edge function is testable locally now, not just Firestore-only
  pages.
- **`API-REFERENCE.md`** — all edge functions (`/api/*`), grouped by feature
  area: route, purpose, auth posture, caller. Flagged two things worth a
  deliberate look rather than silently fixing: three functions
  (`customizer-render.js`, `customizer-palette.js`, `enhance-image.js`) with
  no admin check at all, and two parallel `isAdmin()` implementations across
  the codebase.
- **`FIRESTORE-COLLECTIONS.md`** — every collection/subcollection, auth
  posture, owning domain file, and a table of the pointer fields that
  actually connect collections to each other
  (`linked_marketing_contact_ids`, `possible_customer_match`,
  `branded_for_customer_id`, `woo_customer_id`).
- **`DOMAIN-MODULES.md`** — what each `src/domain/*.js` file owns and its
  main exports, distinct from the `src/*Api.js` edge-function wrappers
  already covered in `API-REFERENCE.md`.
- **`TECH-DEBT.md`** — a running list for exactly the kind of thing noticed
  in passing during this cycle: the two `isAdmin()` implementations, the
  three unguarded edge functions, duplicated tag-bookkeeping between
  `customer.js`/`marketingContact.js`, and the carried-over
  `SummaryScanSection`/`ContactSummaryScanSection` duplication from V8.10's
  own review.

Also: a dedicated **QA admin login** (`claude-qa@crystocraft.com`, real
Firebase account, `role: admin`) so Claude can sign in and click-test a
change in the actual app before reporting it done, instead of always asking
the owner to verify — this was an explicit ask ("you always say you can't
see what's in the Operation Center"). Read-only-verification posture: used
for navigating/clicking/screenshotting, never for real sends/syncs/deletes
unless specifically asked to test that action. Every feature below marked
"verified live" in this write-up went through this account.

### Login Activity showed nothing for real, active customers

Reported live: a customer was actively using the portal, Login Activity
showed no sign of it. Root cause: `authActivity.js`'s `stampLogin()` was
only ever called from `Login.jsx`/`SetPassword.jsx`'s own
`signInWithEmailAndPassword` success handlers — i.e. only a **fresh**
interactive sign-in. Firebase Auth's default persistence keeps a session
alive indefinitely, so a customer who already has a live session (the
common case — sign in once, never explicitly sign out) opens the portal and
browses/orders without ever touching those code paths. Moved the stamp into
`useAuthState.js`'s `onAuthStateChanged` listener instead, which fires for
BOTH a fresh sign-in and a restored/persisted session — the one place that
actually covers "is this customer using the portal right now." Removed the
now-redundant explicit calls (which also fixed a latent double-count,
since `onAuthStateChanged` already fires again right after a fresh
sign-in). Verified live: reloading with an existing persisted session (no
password re-entry) bumped `login_count` and refreshed `last_login_at` —
exactly the case that was previously invisible.

### GA4 wired in as a second data source, then merged per-account

Off the back of the Login Activity fix, the owner asked to bring in Google
Analytics for a cross-check. GA4 was already installed
(`G-HRTV0QWTNG` in `index.html`, property `547709480`) but never queried
from the app. Set up:
- The existing Firebase service account
  (`firebase-adminsdk-fbsvc@crystocraft-costing.iam.gserviceaccount.com`)
  granted Viewer on the GA4 property, and the Google Analytics Data API
  enabled on the `crystocraft-costing` Cloud project — see
  `LOCAL-TOOLS.md`'s GA4 section for the exact query pattern and the "has
  not been used... or is disabled" error that's actually just propagation
  delay, not a real failure.
- New edge function **`ga-portal-activity.js`** (admin-gated, JWT-bearer
  service-account OAuth flow signed with `jose` — same dependency
  `lib/auth.js` already uses) proxies the GA4 Data API, since the browser
  can never call it directly. Client wrapper `src/gaPortalActivityApi.js`.
- `PortalLogins.jsx` (the Login Activity tab) shows a "Site traffic (Google
  Analytics)" panel: sessions/active users for the last 7/30 days, busiest
  day — explicitly labelled as aggregate, every visitor to the whole site
  (staff included), not matched to any account.
- **Real per-account merge, not just a cross-check**: `useAuthState.js` now
  also calls `gtag('set', {user_id})` AND `gtag('set', 'user_properties',
  {app_uid})` with the signed-in Firebase uid on every auth transition
  (cleared on sign-out). `user_id` is GA4's own reserved built-in field
  (cross-device reporting) and — discovered live, from GA4's console
  literally rejecting the registration attempt — **cannot** also be
  registered as a custom dimension under that name; `app_uid` is the
  non-reserved property that actually can be, and is what the Data API can
  query. Registered as a User-scoped custom dimension in the GA4 console,
  confirmed queryable within minutes. `ga-portal-activity.js` now returns a
  `byUid` map alongside the site-wide trend, and `PortalLogins.jsx`'s roster
  table has a new "GA sessions (30d)" column, looked up by each row's own
  account id. Only covers sessions from 2026-08-27 onward — a "—" means
  "predates tagging," not "inactive," and both panel captions say so
  directly rather than implying more precision than the data has.

### Quote workflow gaps

- **"Convert to PI" button** on the Quote page (`QuoteDetail.jsx`) —
  navigates to `/shipments/new?from_quote={id}`, which `ShipmentForm.jsx`
  reads to prefill customer/currency/lines from the quote's items (each
  defaulting to its lowest-quantity tier). Most quotes have no UC number
  yet by design; the quote's free-text Ref No. only carries over into the
  new order's `uc_no` when it actually matches a `UC<digits>` pattern, so a
  blank or unrelated reference never masquerades as one.
  `converted_order_id` is written back onto the quote once the order is
  created, flipping the button to "View PI →" so a second order can't be
  created from the same quote by accident.
- **Custom (non-catalogue) line items on quotes** — a "+ Custom Item"
  button drops a blank, auto-focused row directly into the item list (no
  `window.prompt()` — that shipped first, then got replaced after the owner
  flagged it as looking like a raw browser dialog next to the rest of the
  page's styled UI). `is_custom: true`, `product_id: null`; the item's name
  becomes an editable inline field. Also fixed the Convert-to-PI mapping so
  a custom item correctly becomes an `ad_hoc` order line instead of falsely
  claiming a catalogue match (`match_status: 'matched'` was hardcoded
  regardless of whether `product_id` existed).
  Adding an image to a custom item crashed the whole page
  (`collection(db, 'products', null, 'images')` — Firestore throws on a
  null path segment; `ProductImagePicker` now skips that query and routes
  custom-item uploads to their own storage path instead). That path had no
  matching Storage rule either — `storage.rules` had no `client_quotes/`
  entry at all, which would have failed the upload with Storage's silent
  default-deny even after the crash was fixed. **Also wired `storage.rules`
  into `firebase.json`/CLI deploy** while fixing this — it was previously a
  "reference copy" requiring a manual console paste (the file's own old
  comment), the same gap that caused the `campaign_images` bug it already
  documents. Verified via the Rules API that nothing manually added in the
  console was lost before deploying.
- **Quote totals** — the page had no total anywhere in the live editing
  view; the only total was an opt-in "Include grand total on PDF" checkbox
  buried in the export dialog, reset to unchecked every time the dialog
  reopened. Added a totals summary under the item list (one line per
  matching tier quantity across items, "for reference only") gated behind
  a **single persisted "Show total" checkbox** (`quote.show_total`) shared
  by both the quote page and the export dialog — checking either one
  updates Firestore and the other picks it up immediately. Previously the
  export checkbox was pure local state with no memory at all, which is
  what "export doesn't have the total" actually was.

### Order form (PI/Invoice) workflow gaps

- **Manual UC# allocation** — SO/Doc No and Invoice No both already had an
  "Allocate" link for getting a number without waiting for the automatic
  path; UC# had none, so a Direct Invoice sitting un-invoiced had no way to
  get a UC# at all. Wired up `allocateOrderUc` (same allocator
  `Shipping.jsx`'s "Duplicate order" already uses — always mints fresh,
  never reuses).
- **"Hide Total Qty" checkbox** for the printed PI/Invoice — useful when a
  summed quantity across mixed units doesn't mean anything. Hit the exact
  "field the whole codebase keeps warning about" trap while building
  this: `hide_total_qty` was added to the write paths but not to
  `shipping.js`'s `normOrder()` read-side whitelist, so the checkbox saved
  fine but the print pages kept showing Total Qty regardless — same class
  of bug `contact_id`/`channel`/`woo_fee` hit before, documented in that
  function's own comments.
- **Revision numbering** — a "Revision" field + "+ New Rev" button, never
  bumping automatically. Shows "PROFORMA INVOICE — REV 2" / "INVOICE — REV
  2" on the printed documents once bumped, so a customer holding an older
  PDF can tell it's been superseded.
- **Header layout split into four labelled cards** (Customer / Document
  References / Schedule & Terms / Destination) — was one long undivided
  card, with Invoice No and Revision squeezed into the same 3-column grid
  as SO/UC/Customer PO, which truncated the Revision placeholder and
  wrapped "+ New Rev" onto two lines.
- **Portal Accounts search box** — 37 accounts and growing had no way to
  find one except scrolling; searches name/email/country across whichever
  tab/filter is active.

### PDF layout fixes (quote PDF, then checked against PI/Invoice)

Three fixes to `QuotePDF.jsx` (`@react-pdf/renderer`), reported from a real
printed quote:
1. **Image/description gap** — the 70×70 product photo sat right against
   the description text. Fixed with a dedicated spacer column, not padding
   on the photo cell — react-pdf/Yoga sizes a fixed-width View as
   border-box, so padding there would have shrunk the image instead.
2. **Company info as a real page footer** — was plain flowing content
   landing wherever the signature block happened to end up, only ever
   appearing on the LAST page of a multi-page quote. Now a `fixed` View
   pinned to the page bottom, printed on every page.
3. **Page breaks no longer split a section that belongs together** —
   payment details/remarks/terms/signatures wrapped in one
   `wrap={false}` View, so react-pdf moves the whole block to the next
   page instead of splitting it.

Added `qa/render-quote.jsx` (same headless-render-and-rasterise pattern as
`qa/render-catalogue.jsx`) and verified all three visually against a
worst-case 7-item test quote before shipping.

**Checked whether the same three applied to the PI/Invoice print pages**
(`ProformaInvoicePrint.jsx`/`SalesInvoicePrint.jsx`) when asked directly
afterward:
1. Image/description gap — already fine; these use real `<table>` cells
   with existing padding, unlike the quote PDF's bare flexbox Views.
2/3. Page-break grouping — `.pi-totals`/`.pi-words`/`.pi-bank`/`.pi-sign`/
   `.pi-foot` each already resisted splitting internally, but nothing
   stopped a break landing BETWEEN them (signatures on one page, the
   footer orphaned onto the next). Wrapped all five in one `.pi-closing`
   (`.si-closing`) group.
   **Deliberately did NOT** attempt a true `position: fixed` repeating
   footer here like QuotePDF got — these are plain browser-printed HTML
   pages (`window.print()`), a fundamentally different and less
   controllable pipeline this exact file has already been burned by twice
   (documented in its own comments: a card-style regression on iOS Share
   Sheet print, twice). Grouping solves the reported symptom without
   risking a new cross-browser bug on unproven ground — a true repeating
   footer would need real testing across desktop Chrome/Safari/iOS Share
   Sheet print before shipping, not a guess.

## V8.10 — Landscape Brand Proposal PDF

Owner's spec (2026-08-24, verbatim brief): a curated landscape (16:9) PDF
sales proposal for clients, explicitly **not** a paginated screenshot of the
customer portal's responsive grid — adaptive page templates by product
count (1/2/3-4/5-8/9-12+), no placeholder cards, VIP/premium products get
their own large feature treatment, cards show only image+name+one
caption+optional tag (no specs/MOQ/supplier), everything inside a safe
margin, and an explicit requirement to render and visually QA every page
before calling it done.

**Investigated first** (background agent) rather than guessed: found an
untracked `Crystocraft Design System V2.5/` folder at the repo root
(tokens/colours/typography/spacing CSS + component specs + a portrait
proposal template reference — never wired into the app), the existing
Sun-Life-Proposal-Build-Spec.md data model (`customers/{id}/proposal/current`,
already live via `customerProposal.js`'s resolvers — hero/tagline/briefing/
sections with resolved images+products, no new admin work needed), the
current export (`ProposalPrint.jsx` — portrait A4, fixed 3-column CSS grid,
`window.print()`, not adaptive, not landscape — the thing this replaces),
and the two existing `@react-pdf/renderer` precedents (`QuotePDF.jsx`,
`RangeCataloguePDF.jsx`) whose own hard-won comments about react-pdf's flex
layout quirks turned out to be directly relevant (see below).

**Built:**
- `src/components/BrandProposalPDF.jsx` — pure presentation, 960×540pt
  (16:9) pages. Colour/type/spacing tokens translated 1:1 from Design
  System V2.5 (`DS_COLORS`), kept deliberately neutral — no customer-specific
  colour hardcoded; `accentColor`/`division` are the one customer-specific
  knob, passed in by the caller, per the brief's explicit instruction.
  Adaptive tiers: solo (1) → large image+text feature; duo (2) → two-column
  feature; quad (3–4) → balanced 2×2, short final row centred not stretched;
  grid8 (5–8) → 4-across landscape grid; 9–12+ → chunked into multiple
  grid8/duo pages rather than shrinking cards. Any product flagged
  `premium` gets pulled out onto its own dedicated feature page ahead of
  the regular grid, at a larger scale, regardless of section size.
- `src/brandProposalExport.jsx` — the data-resolution half: loads the
  proposal, resolves product refs (reusing `customerProposal.js` as-is),
  inlines every image as a data URI via the download proxy (same
  `imageToDataURL` split `RangeCatalogueExport.jsx` already established —
  react-pdf can't reliably follow a Firebase Storage URL from inside
  `pdf().toBlob()`), flags a product `premium` via a keyword heuristic
  (`vip|hnw|signature|premium` in its caption/name — documented as a
  heuristic, not a real schema field, since `product_refs` has no
  dedicated boolean for this yet).
- Wired into both `BrandPortalPage.jsx`'s customer-facing "Download PDF"
  button (was a static link to the old print route, now builds this PDF
  client-side with busy/error state) and `ProposalEditor.jsx`'s new
  "Download PDF preview" button (works on a draft, `allowDraft:true`, so
  it can be QA'd before publishing — the old print route required a
  published proposal and a customer login to ever see it).

**QA pass, as the brief explicitly required** — rendered real PDFs (Node +
`@react-pdf/renderer`'s Node API, `pdftoppm` to PNG, visually inspected
every page) against synthetic data covering every tier before calling this
done, not just reading the diff. Found and fixed three real layout bugs
this way, all the same root cause: **stray `flex: 1` used for "fill
available space" sizing, which react-pdf's yoga layout does not compute
the way CSS flexbox does** — `RangeCataloguePDF.jsx`'s own comments already
warned about exactly this, and it was reintroduced anyway:
1. `ProductCard`'s root had `flex: 1` inside a plain-width column — every
   grid card's image collapsed to nothing and every row's captions
   overlapped the row below it.
2. `FeatureSolo`'s row had `flex: 1` trying to fill "remaining page height"
   — instead of filling correctly, the block silently sized itself bigger
   than any single page and split across three (image alone, then text
   alone, on separate pages), stranding the section heading on an empty
   first page.
3. Headings not bound into the same `wrap={false}` unit as their first
   content block let a heading and its grid/feature split across two pages
   independently — same lesson `RangeCataloguePDF.jsx` already documents
   ("the heading is bound INTO the same wrap={false} block as its first
   row... minPresenceAhead does not hold here").

Fix, applied uniformly: every sized block in this file uses an **explicit
height**, never `flex: 1`; every section's heading+tagline+briefing+first
content block is one `wrap={false}` unit. Also caught and fixed live: a
hard visible seam in the cover's photo-darkening scrim (react-pdf has no
CSS gradient — two flat opacity layers left a visible edge; four
overlapping bands blend it smoothly), and the section heading rendering in
a tiny uppercase "eyebrow" style instead of the actual title style.

**Not done / deferred:** no admin UI field for `premium` (relies on the
caption/name keyword heuristic); no appendix page for procurement details
(brief marks this optional, "if required" — nothing in the current data
model needs it yet); the old `ProposalPrint.jsx` portrait route was left
in place, unlinked, rather than deleted (lower risk than removing a route
outright).

### Two real bugs found against the ACTUAL generated PDF, not the synthetic QA one

The synthetic QA pass above used a flat grey placeholder image and caught
real layout bugs, but missed two more that only showed up against an
actual real proposal (owner attached the real generated PDF, 2026-08-24 —
United Art / Sun Life):

1. **Visible horizontal stripes across the cover photo.** The QA-pass fix
   for the scrim (stacked flat-opacity bands, since react-pdf has no CSS
   gradient support) looked smooth against a flat grey rectangle but left
   clearly visible seams against a real photo's actual tonal variation.
   Fixed properly with a real SVG gradient (`<Svg><Defs><LinearGradient>`)
   — react-pdf supports SVG gradients even though it doesn't support CSS
   ones; the band approach was a worse tool for the job, not just an
   under-tuned one.
2. **"All the product photos are cropped and should be square"** (owner,
   verbatim). Grid cards had a fixed pixel HEIGHT paired with a
   percentage WIDTH, so the actual aspect ratio silently varied by tier
   (wider for grid8, narrower for quad) and `objectFit: 'cover'` cropped
   every real photo to whatever that mismatched shape happened to be —
   invisible against a solid-colour placeholder, obvious against real
   product photography. Fixed with `aspectRatio: 1` on the image frame
   (derives height from width, always square) and fixed pixel WIDTHs
   instead of percentages (220pt for quad, 165pt for grid8) — tuned by
   re-running the same render-and-inspect QA loop, since a square frame
   is taller than the old rectangle at the same width and the original
   sizes no longer fit a page.

Same lesson as the flex:1 bugs above, one level up: **a synthetic QA
placeholder proves the LAYOUT MATH works, not that the visual result is
right** — a flat grey rectangle can't reveal a gradient seam or an
aspect-ratio mismatch the way real content does. Worth re-running the
visual QA pass against a real document (not just synthetic data) before
calling a PDF feature done in future cycles.

### Second round of real feedback — 4 more fixes, one design revision

Owner sent a second real generated PDF (United Art → Sun Life test account)
with four issues:

1. **Cover showed "United Art" instead of "Sun Life"** — the real bug
   behind this: `client.name` was read from `profile.name` (whoever is
   CURRENTLY LOGGED IN to the portal), not from the customer the proposal
   is actually for. Owner: "United Art is my testing account... I use my
   testing account to link to Sun Life." Fixed by fetching
   `customers/{customerId}.company_name` directly in
   `brandProposalExport.jsx`, independent of the viewing session — the
   proposal's identity should never depend on who happens to be logged in
   to view/download it.
2. **"Prepared for X" removed** from the section-page header text.
3. **Logo moved to the footer, bottom-right** (next to the page number),
   out of the header entirely — it was sitting directly above the section
   title and reading as "tightly squeezed together" with it.
4. **Section header removed entirely; spacing widened.** With the logo and
   "Prepared for" gone, there was nothing left to justify a header bar at
   all — removed it outright so the section title gets the page's own top
   margin as real breathing room, and widened the title/tagline/briefing
   margins (4/6/14pt → 8/10/26pt).

Plus one real design revision, not just a bug: **"I think it is better to
keep 1-3 max items in 1 page for this landscape... single item page
product image is cropped and should be square."** The 2×2/4×2 multi-row
grids (`GridQuad`/`Grid8`) were removed outright, not tuned — replaced
with `MAX_PER_PAGE = 3` and a single `Triple` component for any 3-item
row; `paginate()` now chunks at 3, not 8, so a 7-product section becomes
three pages (3+3+1) rather than one dense grid. `FeatureSolo` (the
1-product layout) also switched from a wide rectangle to
`aspectRatio: 1` — the owner's square-image feedback applied to every
tier, not just the grid cards from the first round.

Re-verified with the same render-and-inspect QA loop as before (9-page
synthetic document covering solo/duo/triple/7-item-split/premium) — zero
"bigger than page" warnings this time, a first for this feature.

### Third round of real feedback — bigger images, fixed title hierarchy

Owner sent a third real generated PDF, this time the LIVE Sun Life
proposal (20 pages) rather than a synthetic/test one:

1. **"The product images need to be bigger, there are lots of empty space
   for page 3, page 4, 5, 6.. and basically all the pages."** With the
   MAX_PER_PAGE=3 cap from round 2, every card's width had been left at
   its old (pre-cap) size — 190pt for `Triple`, 220pt for `FeatureDuo`,
   260/340pt for `FeatureSolo` — which made sense when up to 8 cards
   shared a row but left most of the 864pt usable page width and ~350pt
   usable height empty once the cap forced a max of 3. Widths increased
   (`Triple` 190→250, `FeatureDuo` 220→270, `FeatureSolo` 260→300 when
   paired with a heading+tagline+briefing block, 340→380 on its own
   dedicated premium feature page which has more vertical room to spend).
2. **"the single item page has the product title same size and font as
   the section title and the layout is strange. Need to standardize the
   section / product title and description with proper spacing."** —
   `featureName` (the product's own title on solo/duo pages) was 22pt
   Questrial, one point off `sectionTitle`'s 24pt Questrial, so the two
   read as the same heading repeated. `featureName` is now 16pt Work Sans
   SemiBold — the same typeface/weight relationship `cardName` already
   has to the grid tier — so a product title reads as a product name
   under a section heading, not a second heading of equal weight.

Widths were re-tuned against the render QA loop's own "Node of type VIEW
can't wrap between pages and it's bigger than available page height"
warning: an initial pass to 400/310pt overflowed the `wrap={false}` block
on the solo (heading+tagline+briefing+image) and duo pages once the text
block above ate into the ~350pt vertical budget — pulled back to
300/270/380pt (the last only on the header-less dedicated premium page)
until the warning cleared and the 7-page synthetic render (solo, duo,
triple, and a premium+triple split) showed every image filling its page
without clipping.

## Alibaba Messages — manual-paste enrichment, plus "what's new" watermarks (2026-08-24)

Owner requirement, following on from the Alibaba API research (see below):
Alibaba.com gives no export for its buyer-seller chat, so the only way to
get that correspondence into the app is copy-pasting it by hand off the
site. Built a new feature on the same summarize-and-store pattern
WhatsApp/Email already use, but with a genuinely new front end since
neither of those has a paste-a-blob-of-text entry point to copy —
WhatsApp imports structured export files, Email syncs via IMAP.

**New:** `customers/{id}/alibaba_threads` and `marketing_contacts/{id}/
alibaba_threads` — one doc per pasted batch, additive (re-pasting never
overwrites — the owner may paste again weeks later as new messages come
in). `netlify/edge-functions/refresh-alibaba-summary.js` mirrors
`refresh-whatsapp-summary.js`'s exact auth/DeepSeek-call structure with a
new system prompt describing raw Alibaba.com B2B buyer-seller chat text
(UI-chrome noise from copy-paste, mixed languages, product/pricing/MOQ
negotiation context). `src/alibabaSummaryApi.js` mirrors
`whatsappSummaryApi.js`'s collection-agnostic shape
(`generateAndSaveAlibabaSummary(collectionName, id, threads)`). New
"Alibaba Messages" card on `CustomerDetail.jsx` and a matching
`AlibabaThreads` component on `MarketingContacts.jsx` — deliberately
ALWAYS visible (unlike the WhatsApp/Email cards, which hide until
something's already imported): pasting into this card IS how content
gets in, there's no separate import page to populate it first.
`alibaba_summary` added to both `domain/customer.js` and
`domain/marketingContact.js`'s normalize whitelists (the exact
"missing here silently vanishes on reload" trap `whatsapp_summary` hit
before it was added — see those files' own comments), and forwarded into
Daily Drafts' `customerToEntity`/`contactToEntity` alongside
`whatsappSummary`/`emailSummary`. `firestore.rules` gained matching
`alibaba_threads` admin-only blocks under both collections.

**Also fixed, same request**: owner, 2026-08-24 — *"we need to log the
time for importing whatsapp messages and alibaba messages so that next
time we import we will not import the old contents, just the new
ones."* Investigated WhatsApp's existing re-import behavior first
(background agent): re-importing an export already fully OVERWRITES the
thread doc by deterministic ID rather than duplicating, and an
`imported_at` timestamp already exists on the thread doc and is shown on
the WhatsApp Import page itself — but nowhere on the customer/contact's
own page, where the owner would actually be looking before deciding what
to re-export/re-paste. Added a "latest message {date}" watermark to the
WhatsApp card's header on both `CustomerDetail.jsx` and
`MarketingContacts.jsx` (derived from the already-tracked
`date_range[1]`, no new field needed), and a "Last pasted: {date}"
watermark above the Alibaba paste box in both places (from the newest
`alibaba_threads` doc's `pasted_at`) — since Alibaba's own UI always
shows the FULL conversation with no way to filter by date, this is the
only way the owner can tell at a glance what's already captured before
copying again.

**Alibaba API registration — researched, not started.** Separately,
looked into actually registering for Alibaba.com's Open Platform API
(the proper, non-manual route) at the owner's request. Verified the real
4-step registration flow by driving the actual (JS-rendered,
un-fetchable-by-plain-HTTP-tool) docs site page by page: developer
account + profile (GGS-team-reviewed) → application category approval
(Commercial vs Individual Developer) → App Key/Secret → per-API-group
permission requests, then a standard OAuth2 "code for token" flow to
authorize access to the seller's own business data. Two separate admin
approval gates before any API call works, no stated timelines. Notes
written up in the owner's own research file
(`~/Downloads/Alibaba API research notes.md`). Owner found this "bit
complicated" and asked for the manual-paste path instead (this section)
as the near-term way to get value out of the chat data — the API route
remains available to revisit later, nothing here forecloses it.

## Alibaba inbox reconciliation — all 160 messages, 8 pages (2026-08-25)

Owner ask, following directly from the Alibaba Messages paste feature above:
go through the real Alibaba.com message center (160 inquiries, paginated
20/page) by hand, match each buyer against `customers`/`marketing_contacts`,
and either paste their conversation into the matching existing record or
create a new `marketing_contacts` lead for them. Owner corrected the initial
one-by-one approach early on: *"I think first you scrape messages in
alibaba. then you save all the messages first... Then you do the matching to
the portal customer and marketing contact. Instead of asking me one by
one."* — the workflow settled into: scrape a full page → fuzzy-match by
name/email against both collections → present a summary → get approval →
batch-create and paste → next page.

**Scraping technique**: `navigate()` to the full token-bearing thread URL
always reports "navigation... denied or failed" — expected and safe to
ignore, the SPA's hash router still updates underneath; the recipe is
navigate → wait 2s → `get_page_text()`. Pagination via `data-page` link
clicks (through `javascript_tool`, not the `computer` click tool, which
didn't reliably land on this UI); bulk `href` extraction per page (one JS
call for all 20 `maDetail.htm` links + tokens) rather than crawling row by
row.

**Result across all 8 pages**: ~140 new `marketing_contacts` leads created
(tagged `alibaba`, `source: 'Alibaba.com'`), a handful of existing records
matched and had their chat pasted in instead of duplicated, and a recurring
set of scam threads identified and skipped — Alibaba's own "account
cancelled/controlled" flag combined with a templated
catalog-request-to-an-off-platform-email script, or outright identity
impersonation ("Elon Musk" from Nigeria) — never created as contacts.
Fuzzy name-matching had a real false-positive class (bare first-name
substring matches, e.g. "Sho" inside "Montsho", "Andy Masson" vs "andy
ma") — every fuzzy hit was cross-checked against `find-email` before being
treated as real. Reconciliation scripts (`scripts/_alibaba_reconcile*.mjs`)
were written fresh per page against `firebase-service-account.json` and
always deleted after that page's work — never committed.

Two buyers had genuine paid/pending Alibaba order history and were
upgraded from `marketing_contacts` to full `customers` records (per the
owner's standing rule: new customers from Alibaba get `crm_category:
'Small B2B'` + the `alibaba` tag) — **Amirparsa Jalali** (completed order,
$399.25) and **Williams Ekotson** (completed order, $304.32, Alibaba's own
"Paid customers" buyer tag). Names in mixed/inconsistent case from
Alibaba's raw display (`amirparsa jalali`, `emma james`, `yana yana`, …)
were normalized to Title Case at creation and in a follow-up cleanup pass
(20 more, plus 20 unrelated pre-existing Mailchimp contacts with the same
casing bug, found via a full-collection scan and hand-reviewed to avoid
"fixing" legitimate lowercase name particles like "da Cunha"/"van Dyk").

**Bug found and fixed**: the two upgraded customers' Alibaba chat threads
had been pasted into their OLD `marketing_contacts` doc during
reconciliation, but never copied to the NEW `customers/{id}` doc on
upgrade — so their Customer Detail page showed an empty Alibaba Messages
card despite real data existing, one directory over. Fixed by copying the
`alibaba_threads` subcollection + `alibaba_summary` field across for both
(plus a third customer, Emmanuel Biyermann, added below).

## Alibaba CRM real-spend survey — 5,000 of 8,443 records (2026-08-25)

Separately from the message-center inbox, Alibaba's own CRM tool ("My
Alibaba > Customers", `alicrm.alibaba.com`) turned out to hold a much
larger, richer dataset — 8,443 total customer records vs. the 160-message
inbox, most attributed to different lead sources (`Alibaba` generic
storefront visits: 4,541; `name_card` business-card exchanges: 2,008;
`inquiry`: 1,190; `tm` chat — roughly the inbox: 989; `rfq`: 625; `Ta`
Trade Assurance real orders: 180). Found via
`alicrm.alibaba.com/eggCrmQn/crm/customerQueryServiceI/queryCustomerList.
json`, a real internal API pulled directly with `fetch()` from the browser
console rather than clicking through 845 pages of UI — 100 records per
call, batched ~8 pages per `javascript_tool` invocation to stay under its
30s timeout.

**Hard-capped at 5,000 results** — Alibaba's own search backend rejects any
page request beyond that with `HSF_CRM_B_SEARCH_OVER_LIMIT`. Tried several
plausible filter/sort parameter names (date-range, country, customer
source, ascending sort) guessed from the UI's own `searchConditionServiceI`
endpoint to get past it; none were recognized by the query endpoint —
extra params were silently ignored rather than erroring, so each attempt
had to be confirmed against the unchanged `total` count. Abandoned rather
than reverse-engineering the exact undocumented request shape further —
the remaining ~3,443 records are almost certainly the same source/country
mix as the sampled 59%.

**The real signal**: 62 records in the 5,000-record sample carry a real
`annualProcurementOnline` dollar value — confirmed actual spend through
Alibaba, not just conversation, sorted top to bottom from Terence Lam
($9,861) down to $6.97. Owner flagged two as known middleman accounts for
a different real buyer (Widdop Bingham) and excluded them, leaving 60.
Reconciled the same way as the inbox pages: 44 already existed in the app
(mostly from the earlier Mailchimp import) and were left alone; 14 were
genuinely new and created as `marketing_contacts` with the real spend
amount noted in `app_notes` (emails stay masked — Alibaba's own privacy
protection, e.g. `a***o@gmail.com`, is server-side redaction that never
sends the real address to the browser at all; no scraping technique
defeats that). One more owner-directed accuracy pass followed: of the 60
real-spend names, only **16 turned out to genuinely have no email on file
anywhere in the app** once actually checked — the owner's own instinct
("most of them I recognise, I think they already have email") was right;
an initial list handed over unfiltered was corrected down from 60 to 16
candidates worth an Alibaba "Request business card" ask, plus 3 not found
in the app at all worth a manual name-format check.

## Two real bugs found and fixed — DailyDrafts and Firestore rules (2026-08-25)

1. **DailyDrafts never actually read the Alibaba summary it was building.**
   `DailyDrafts.jsx` already packaged `alibabaSummary` onto every candidate
   from `customers`/`marketing_contacts`' `alibaba_summary` field (client
   side, correct), but `netlify/edge-functions/generate-outreach-drafts.js`
   — the server-side draft generator — never once referenced it: Alibaba
   message history was silently dropped before ever reaching DeepSeek.
   Fixed by adding it everywhere `whatsappSummary` already appears:
   `hasWritingContext()`'s context-penalty gating, the fit-score prompt,
   `buildCustomerContext()`, and the `contextSources` list the review UI
   shows as chips.
2. **The `alibaba_threads` Firestore rules were committed but never
   deployed.** Owner reported the pasted Alibaba threads showing empty on
   every customer/contact, even ones confirmed to have real data written.
   Root cause: the admin-only rules for `alibaba_threads` were added to
   `firestore.rules` in the commit that built the feature, but Netlify only
   deploys the app code — Firestore security rules need a separate
   `firebase deploy --only firestore:rules`, which had never run. Every
   read was silently permission-denied (the app's `onSnapshot` calls have
   no error handler, so a denial just renders as "nothing here" rather
   than an error) — this affected every customer and contact, not a subset.
   Deployed directly via `npx firebase-tools deploy --only
   firestore:rules --project crystocraft-costing`; confirmed fixed on
   re-check.

## Marketing Contacts: full detail page, replacing the edit modal (2026-08-25)

Owner ask: the contact "second page" was a centered modal overlay
(`EditContactModal`, blocking the list behind it); wanted it to work like
Customers' own detail page instead — land on a real page, edit inline, hit
Save. `EditContactModal`'s ~200 lines were extracted out of
`MarketingContacts.jsx` into a new route `src/pages/
MarketingContactDetail.jsx` (`/marketing-contacts/:id`, registered in
`App.jsx` next to `/customers/:id`), field set and save/delete behavior
carried over unchanged. `EmailThreads`/`WhatsAppThreads`/`AlibabaThreads`/
`InteractionLog` — previously local to `MarketingContacts.jsx` — are now
`export`ed so both the list and the new detail page use the same
components rather than duplicating them. List rows' name/Edit links now
`<Link>` to the new route instead of `setEditing(c)`.

**Also widened, same conversation**: a marketing contact previously
required email OR phone to save (`saveContact()`) — Alibaba-sourced leads
routinely carry neither but do have a WhatsApp or WeChat identifier, and
one such contact (Kathy Lopez, no email/phone captured from Alibaba at
all) couldn't be re-saved through the new page at all. Added `whatsapp`/
`wechat` as real fields on the schema (`domain/marketingContact.js`'s
`normalizeContact`) and widened the validation to require ANY ONE of the
four, not just the first two.

**Follow-up audit**: a full-collection scan found 78 `marketing_contacts`
records (all Alibaba-sourced, none from Mailchimp) with none of the four
contact methods at all — genuinely unreachable except through Alibaba
itself. Considered inviting them to self-register on the customer portal
(`portal.crystocraft.com`) via a message sent through Alibaba, but found a
real gap first: self-registered portal signups land unlinked
(`customer_id: null`) and the existing admin approval UI
(`PortalInvitations.jsx`) only offers linking to a `customers` record, never
to a `marketing_contacts` one — so even a successful self-registration
wouldn't automatically close the loop back to the CRM lead. Not built this
cycle; flagged for the owner rather than half-solved.

**Automation limits hit and not solved**: both sending a message through
Alibaba's own compose box and clicking its "Request business card" button
proved unreliable to drive by browser automation — the compose box is a
legacy TinyMCE iframe whose real Send button sits underneath an overlapping
toolbar (clicks land on the toolbar instead), and "Request business card"
produced no network request or visible change from either a real click or
a JS-dispatched one, with nothing informative in the console. No message
was ever actually sent and no business card request ever actually fired —
confirmed by re-checking the thread afterward, not assumed. Owner chose to
send/request these manually rather than keep debugging the automation;
delivered as reference lists (name + direct Alibaba thread link where
findable) rather than as executed actions.

## Current Status — V8.10 CLOSED as of 2026-08-25

**Shipped this cycle**: the landscape Brand Proposal PDF (adaptive tiers,
three rounds of real owner feedback, see above); the Alibaba Messages
manual-paste feature (customers + marketing_contacts, DeepSeek summaries);
WooCommerce SI/UC follow-ups for Cindy (plain buyer name, HKD net payout
note); the full 160-message Alibaba inbox reconciliation (~140 new leads,
2 upgraded to customers, scam pattern identified and skipped); a 5,000-
record survey of Alibaba's separate CRM tool (62→60 real-spend leads
reconciled, 16 confirmed genuinely contactless); two real bugs fixed
(DailyDrafts never reading `alibabaSummary`; `alibaba_threads` Firestore
rules committed but never deployed); Marketing Contacts converted from an
edit-modal to a full detail page matching Customers' own pattern, with
WhatsApp/WeChat added as valid contact-identifying fields.

**Two things attempted and NOT shipped, worth being honest about**: sending
a portal-invite message through Alibaba's compose box, and clicking
Alibaba's "Request business card" button — both fought browser automation
hard enough (a legacy TinyMCE iframe with a genuinely unreachable Send
button; a Request button that fires nothing detectable) that continuing to
debug them stopped being a good use of time. Owner chose to do these
manually; delivered as reference lists instead of executed actions. Worth
knowing before assuming any Alibaba message-center UI action can be
scripted reliably in a future cycle — it may need a different technique
entirely (a real trusted-input harness, or accepting it's manual-only).

**No automated tests added this cycle** — consistent with prior cycles,
worth naming again rather than re-discovering. Alibaba reconciliation
scripts were one-off (`scripts/_alibaba_reconcile*.mjs`), written fresh per
page/task and deleted immediately after — never committed, so nothing here
is repeatable without rebuilding the script from this write-up.

## Current Status — V8.11 CLOSED as of 2026-08-27

**Shipped this cycle**: five new repo-root reference docs plus a QA admin
login, built specifically so Claude could self-verify changes instead of
always asking the owner to test (see above); the Login Activity fix
(persisted sessions were never being stamped); GA4 wired in as both an
aggregate cross-check and — after registering `app_uid` as a GA4 custom
dimension — a real per-account merge; Quote workflow gaps closed (Convert
to PI, custom line items, quote totals, unified "show total" toggle);
order-form gaps closed (manual UC# allocation, hide-total-qty, revision
numbering, header regrouped into four cards); Portal Accounts search; and
three PDF layout fixes to the quote PDF (image/description gap, footer as
a real repeating page element, page-break section grouping), checked
against and partly applied to the PI/Invoice print pages too. See the full
`## V8.11` entry above for detail on each.

**Two things worth being honest about**: no automated tests added, same
standing gap as every prior cycle. And the PI/Invoice pages deliberately
did NOT get the same `position: fixed` repeating footer the quote PDF got
— see that section above for why (a file already burned twice by
cross-browser print inconsistencies is not where to risk an unverified
guess).

## Where V8.13 starts

- **The `sales` (front-office) RBAC role is BUILT and live** — `admin` /
  `production` / `sales` / `customer`, enforced across all five boundaries
  (Firestore, Storage, `erp.js`, `access.js`, edge functions). Full contract
  in `docs/skills/ARCHITECTURE-RULES.md` §2a. Owner-confirmed this cycle:
  `sales` sees **all** customers (no per-account scoping — fine for one
  person, revisit if the team grows), and **may post** credit notes /
  invoices / bank-account records (front office owns the customer money
  relationship, not read-only).
- **Code-review (V8.13) actioned:**
  - `isAdmin()` → `isFrontOffice()` in 14 edge functions whose local helper
    had quietly widened to `['admin','sales']` — the name no longer lies.
    `send-email.js` keeps `isAdmin` (genuinely `=== 'admin'`).
  - Convert-to-PI (`ShipmentForm.jsx`) was tagging every converted quote
    line `line_type:'range'` + `range_products/` ref; a client quote is
    always a **corp-gift** product, so `packing.js` found nothing and
    silently fell back to 1 carton / no dims under a green ✓. Now
    `corp_gift` + `products/`.
  - `users/{uid}` role/status/account_type changes now append to an
    append-only `audit_logs` collection (closes the L-01 blind spot — the
    two silent admin demotions were noticed but never explained).
  - `isStaff` name-collision (client = admin+prod+sales, rules =
    admin+prod) — warning comments added on both sides; no behaviour change.
- **Still open (owner decisions, not touched):**
  - The 3 unguarded edge functions (`customizer-render/palette.js`,
    `enhance-image.js`) — owner confirmed "not important, leave"; quota/CPU
    abuse only, no secret reaches the browser. Recorded in `TECH-DEBT.md`.
  - `audit_logs` does **not** yet cover the invitation-approval path
    (`netlify/functions/portal-invite.js`, Admin SDK) or price-group edits.
- **Deploy note:** this cycle changed `firestore.rules` (the `audit_logs`
  block). Rules deploy **separately** and **first** —
  `npx firebase-tools deploy --only firestore:rules` before the Netlify
  push, or the audit writes permission-deny (silently — the account change
  still works, you just get no log). See L-11.

## Where V8.12 starts

- **PI/Invoice repeating footer** — DONE for the PI (`ProformaInvoicePrint.jsx`,
  V8.12 §1): `position: fixed` footer scoped to `@media print`, verified
  headless on Chrome. **`SalesInvoicePrint.jsx` was NOT touched** — it still
  has only the V8.11 `.si-closing` section-grouping fix. If the same
  repeating footer is wanted there, copy the PI approach, but Safari print
  and iOS Share Sheet print remain untested on either file.
- **GA4 `app_uid` per-account data is brand new** — only covers sessions
  from 2026-08-27 onward, so the "GA sessions (30d)" column on Login
  Activity will look mostly empty for a few days. Worth a second look once
  there's a real week of tagged traffic to confirm the numbers make sense
  against the roster's own sign-in counts.
- **Two `isAdmin()` implementations and three unguarded edge functions**
  (`customizer-render.js`, `customizer-palette.js`, `enhance-image.js`) —
  flagged in `TECH-DEBT.md` while building `API-REFERENCE.md`, not fixed;
  the unguarded-function question in particular needs an owner decision
  (deliberate for a public-facing feature, or an oversight), not a
  unilateral code change.
- **62 marketing_contacts still have no way to be reached** — the 78 found
  contactless minus the 16 flagged for a "Request business card" follow-up
  (58 firmly Alibaba-only, plus the 3 in the 16 that came back "not found in
  app" and need a manual name-format check first). No plan yet beyond
  "owner requests business cards / messages manually" — worth revisiting
  once some of those responses come back, to build the marketing_contacts
  linking gap noted below if the self-serve portal path turns out to be
  worth it.
- **Portal self-registration has no path back to marketing_contacts.**
  `PortalInvitations.jsx`'s approval flow only links a self-registered
  signup to a `customers/{id}` record — if the owner starts routing
  contactless Alibaba leads through portal self-signup instead of manual
  business-card requests, this gap becomes the actual blocker, not a
  side note.
- **The remaining ~3,443 Alibaba CRM records (beyond the 5,000-record
  search cap) were never seen.** No filter/sort parameter guess got past
  Alibaba's own `HSF_CRM_B_SEARCH_OVER_LIMIT` wall. Likely low marginal
  value (same source/country mix expected) but unconfirmed.
- **Alibaba message-center UI automation (compose box, Request business
  card) does not work reliably** — carried forward from V8.10's close note.
  Don't re-attempt the same click-coordinate approach without a new idea;
  it already failed twice.
- **WooCommerce SI/UC flow (V8.9 §7) still hasn't been walked through
  live** — carried forward unresolved since V8.9's own "Where V8.10 starts"
  note; the next real WooCommerce sync should be run through Allocate once
  with Cindy watching.
- **No automated tests added anywhere this cycle**, same standing gap as
  every prior cycle's close note.

## Current Status — V8.9 CLOSED as of 2026-08-24

Started as one feature (a memory layer so Daily Drafts stops needing the
same correction every session) and grew into a full pass at
`marketing_contacts`' biggest weakness — almost no interaction data —
followed by a real accounting integration for Cindy. The throughline across
all of it: build a slice, then go check the *actual* data/behavior rather
than trust the plan, which is what surfaced most of the real bugs below
before they became live complaints (and a few after, fixed the same day).

### The numbers

| | |
|---|---:|
| Commits | 11 |
| New files | `src/domain/draftMemoryRules.js`, `src/domain/interactionLog.js`, `netlify/edge-functions/lib/draftMemory.js` |
| New Firestore collections | `draft_memory_rules`; `marketing_contacts/{id}/enquiries` (shares the `enquiries` name with `customers/` on purpose — see §3); `marketing_contacts/{id}/email_threads` |
| New customer/contact fields | `ai_context_summary` (both collections), `whatsapp_summary`/`email_summary`/`has_email_threads` (contacts), `memory_conclusions` (`outreach_drafts`) |
| marketing_contacts leads matched to real email history | 250 (previously ~0 — see §6) |
| Real bugs found & fixed | 7 (§8) |

### 1. Draft Memory Layer for Daily Drafts

**Problem:** confirmed writing preferences and corrections given during a
Daily Drafts session (compose chat, per-draft rewrite chat, bulk rewrite)
were never retained — no chat is persisted (deliberate, see
`discuss-outreach-draft.js`'s header), so Eddie repeated the same guidance
("they prefer WhatsApp not email", "never sign off as The Crystocraft Team")
every session.

**Design constraint, explicit:** no full conversation replay, no vector
database. Three small, capped, human-curated scopes instead:

1. **Global rules** (`draft_memory_rules` collection) — max 8 active, each
   ≤40 words. Never written automatically: only via "Remember this rule" in
   the chat UI (✨ icon on any of Eddie's own chat messages, both the
   compose-phase master chat and per-draft rewrite chat) or a direct add in
   the review panel. Either way lands as `status:'pending'` — **it does not
   reach a prompt until a second, separate approval** in the new collapsible
   "Draft memory — standing rules" panel at the top of `DailyDrafts.jsx`
   (approve/dismiss pending; edit/disable/delete active). This two-step gate
   was an explicit requirement, not a default — a rule silently steers every
   future draft, so one click confirming it in a chat isn't enough on its
   own.
2. **Contact-specific context** — `marketing_contacts/{id}.ai_context_summary`
   (≤120 words, validated on save), edited directly in
   `MarketingContacts.jsx`'s EditContactModal, same posture as the existing
   `app_notes` field but written via its own `updateContactAiSummary()`
   (own word-cap validation, own `ai_context_updated_at/_by` stamp) rather
   than through `saveContact`'s whitelisted patch. **Scoped to
   `marketing_contacts` only in Phase 1** — `customers/` has no equivalent
   field yet; a real customer's Daily Drafts personalization doesn't get
   this input. Worth adding in Phase 2 if the trade-lead case proves out.
3. **Current-draft conclusions** — `outreach_drafts/{id}.memory_conclusions`,
   max 5 short strings, FIFO. A second, distinct chat-message action (a
   dimmed bookmark icon, separate from "Remember this rule") saves a
   correction for *this draft only* — feeds only that draft's own rewrite
   chat, never leaves it.

**Where the packet gets built:** `netlify/edge-functions/lib/draftMemory.js`
exports `buildMemoryBlock({ globalRules, contactSummary, recentConclusions })`
— pure formatting, no Firestore reads (these are Deno edge functions with no
Admin SDK; the client already did the capped read). Folded into all three
Daily Drafts prompts: `draft-outreach-topic.js` (global rules only — no
contact chosen yet), `discuss-outreach-draft.js` (all three scopes),
`generate-outreach-drafts.js` (global rules in both the fit-score and
personalize prompts; per-candidate `aiContextSummary` folded into
`buildCustomerContext()` directly, ranked above CRM notes same as
email/WhatsApp history). **Hard ~250-word server-side cap independent of
what the client sends** — verified by direct test: 20 oversized rules + a
300-word summary + 20 conclusions truncates to 248 words, dropping oldest
conclusions first, then the summary, then excess rules, keeping at least one
rule. Small/normal inputs pass through untouched.

**No new LLM calls added anywhere** — the packet only rides along on calls
that already fire (Generate, Draft Again, an explicit rewrite turn). Opening
a saved draft, switching tabs, or viewing Sent/history still touches zero
edge functions, same as before this cycle.

**Migration:** fully additive — `memory_conclusions: []` defaults on new
drafts (`createDrafts()`), missing `ai_context_summary`/`draft_memory_rules`
docs just mean an empty memory block, no backfill needed for the ~2.4k
existing `marketing_contacts` docs or any existing `outreach_drafts`.
`firestore.rules` gained one new admin-only match block
(`draft_memory_rules/{ruleId}`), same posture as every other Daily Drafts
collection.

**Verified so far:** `vite build` clean, `node --check` on every touched
edge function, `buildMemoryBlock()` truncation logic tested directly (see
above). **Not yet verified against a live Netlify deploy** — no DeepSeek
call was actually fired end-to-end from the browser this session; that's
the next thing to confirm once pushed.

**Deferred to Phase 2 (not built):** bulk-approve/reject in the rules panel;
`customers/`-side `ai_context_summary` (see point 2 above); surfacing
`memory_conclusions` anywhere in the UI besides feeding the prompt (no list
view of a draft's own conclusions yet); no automated test suite added —
Firestore-rules and truncation behavior were checked manually/by script,
not committed as repeatable tests.

### 2. Interaction richness gap in marketing_contacts — measured, then acted on

Owner's observation confirmed with a live read-only Firestore check: 303/366
customers have CRM notes vs 3/2,635 marketing_contacts; 0/2,635 contacts had
any email/WhatsApp summary or Interaction Log entry, because both pipelines
were hardcoded to `customers/` only (`email-sync/sync.py`'s matching index;
`refresh-email-summary.js`/`refresh-whatsapp-summary.js`'s Firestore writes).
Sharper problem: **124 of the last 135 sent Daily Drafts went to
marketing_contacts leads, only 11 to customers** — the tool was drafting
almost entirely to the group with the least context.

A proposed quick fix (backfill `ai_context_summary` from the 702 contacts
carrying `mailchimp_notes`) was abandoned after sampling real values —
`mailchimp_notes` is stale Mailchimp import metadata (2006-2017 exhibition
tags, `MEMBER_RATING`/`CONFIRM_TIME` system fields, in several cases literal
`ClientID`/`ClientPW` pairs from Mailchimp's own reseller-portal era), not
relationship data. Feeding it into the AI prompt as "known writing
preferences" would have taught the model the wrong thing. **Nothing was
backfilled from it.**

Two things were built instead:

1. **Deterministic fit-score deprioritization**, not a prompt instruction —
   `generate-outreach-drafts.js`'s `hasWritingContext()` checks for a real
   signal (`aiContextSummary`, an email/WhatsApp summary, or genuine CRM
   notes on a customer) and applies a ×0.7 multiplier when none exists,
   after the model returns its score (not asking the model to
   self-penalize — cheaper and reliable in a way a prompt instruction
   isn't). `fitReason` gets `"— no interaction data on file, scored
   cautiously"` appended so it's visible in the review UI.
2. **WhatsApp summaries extended to marketing_contacts** —
   `refresh-whatsapp-summary.js` (the edge function) never touched
   Firestore either way, so no server change was needed there.
   `whatsappSummaryApi.js`'s `generateAndSaveWhatsappSummary()` gained a
   `collectionName` parameter (existing `customers/` call site in
   `CustomerDetail.jsx` updated to pass `'customers'` explicitly — the only
   caller, so no compatibility shim needed); `MarketingContacts.jsx`'s
   existing-but-read-only `WhatsAppThreads` card gained the same
   Generate/Refresh button and summary display `CustomerDetail.jsx` has.
   `contactToEntity()` (`DailyDrafts.jsx`) now forwards
   `whatsappSummary` the same way `customerToEntity()` already did.

### 3. CRM Interaction Log extended to marketing_contacts (owner's own request)

Owner asked directly to be able to "log findings" on a contact quickly, and
to have Daily Drafts auto-log interactions the way it already does for
customers. Investigated first (background agent): `customers/{id}/enquiries`
had no dedicated domain module anywhere — every writer (`EnquiryForm.jsx`,
`CustomerDetail.jsx`, `DailyDrafts.jsx`'s own file-private `logInteraction`)
inline-called Firestore directly. `marketing_contacts` had no equivalent at
all — a contact-sourced Daily Drafts send/reply/WhatsApp-log only ever
appended to the flat `app_notes` string field, and the "Log WhatsApp
outreach" button was a hard no-op for contacts (`d.source !== 'customer'`
early return).

Built:
- **`domain/interactionLog.js`** (new) — `addInteraction`/`listInteractions`/
  `deleteInteraction`, parameterized by collection name. A deliberate
  SUBSET of `EnquiryForm.jsx`'s full schema (no attachments/
  `linked_quote_ids`/status-pill workflow — those are quote-sales concepts
  that don't fit a marketing lead); covers exactly what a quick manual log
  and an automatic system entry both need.
- **Same subcollection name (`enquiries`) reused for `marketing_contacts`**,
  not a differently-named collection — deliberate, because
  `checkAlreadyContacted()`'s `collectionGroup('enquiries')` query matches
  by subcollection name across every parent at once. This means
  marketing_contacts leads became visible to topic-deduplication with zero
  query changes, closing the gap the 124-vs-11 send numbers above surfaced.
  `firestore.rules` gained one nested `match /enquiries/{enquiryId}` block
  under `marketing_contacts/{contactId}`; the existing top-level
  `{path=**}/enquiries` wildcard rule already covered the collection-group
  read with no change.
- **`DailyDrafts.jsx`'s `logInteraction`** now dispatches to either
  collection by `d.source`, and all three call sites
  (`handleSend`/`handleLogWhatsapp`/`handleLogReply`) log for BOTH sources
  — the customer-only guards (`if (d.source !== 'contact') else …` in
  `handleSend`; `if (d.source !== 'customer') return` in
  `handleLogWhatsapp`, including the button's own render condition) were
  removed. `handleLogReply`'s contact branch switched from `appendNote`
  (flat text) to the same structured `logInteraction` customers get, for
  parity.
- **`MarketingContacts.jsx`'s new `InteractionLog` component** — a
  collapsible section in `EditContactModal` (channel select + one-line
  description + Log button, entries listed newest-first, delete per entry)
  for logging a finding by hand, same posture/placement as the
  `WhatsAppThreads` card above it.

**Not done:** no bulk view/report of Interaction Log entries across all
contacts; `EnquiryForm.jsx`/`CustomerDetail.jsx` were left untouched (still
their own inline Firestore calls) rather than migrated onto the new shared
module — lower-risk to leave working code alone than to refactor it as a
side effect of this feature.

### 4. WooCommerce as a marketing_contacts enrichment source — investigated, ruled out

Owner asked whether WooCommerce order data could enrich `marketing_contacts`
for the `retail` audience. Investigated (background agent) rather than
assumed. Finding: **structurally close to disjoint by design, not an
oversight** —

- `wooCustomerSync.js` writes ONLY to `customers/` (explicit comment,
  line 13: "NEVER touches marketing_contacts, never assumes marketing
  consent"). No WooCommerce code has ever written to `marketing_contacts`.
- It DOES cross-reference by email (`classifyWooCustomers`, doc-ID lookup
  via `idFromEmail`) — but only to detect an existing lead worth *linking
  and promoting out* of `marketing_contacts` via `linkContactToCustomer`.
  Once linked, `possible_customer_match` makes `contactToEntity()` exclude
  that contact from ever surfacing again — they're represented by their
  `customers/` record from then on.
- `marketing_contacts`' `retail`/`trade` audience tags are signup-channel
  labels from Mailchimp/WordPress, not derived from WooCommerce purchase
  behavior — and Daily Drafts' retail segment is already sourced
  exclusively from `customers/` (`customer_type === 'retail'`), never from
  `marketing_contacts`.
- Net effect: any real email overlap between the two populations already
  gets caught and converted into a `customers/` record by the existing
  sync. What's left tagged `retail` in `marketing_contacts` is, by
  construction, people WooCommerce has no order data for. **No untapped
  dataset exists to backfill from — nothing built, nothing to build here.**

Owner separately flagged Alibaba as another possible contact-enrichment
source, but wants it deferred — a known technical import challenge there,
not scoped for this cycle.

### 5. `ai_context_summary` extended to `customers/` (parity with marketing_contacts)

The Draft Memory Layer's per-contact writing-preference field previously
only existed on `marketing_contacts` (Phase 1 was scoped there
deliberately — see the Phase 1 section above). Extended to real customers
so personalization isn't lopsided toward leads:

- `domain/customer.js` — `ai_context_summary`/`ai_context_updated_at` added
  to `normalizeCustomer()`, plus `updateCustomerAiSummary()` (own 120-word
  validation, own `updatedAt/By` stamp), exact mirror of
  `marketingContact.js`'s version. Written separately from `saveCustomer`'s
  whitelisted patch, same reasoning as the contact version.
- `CustomerForm.jsx` — new "AI writing preferences" card next to Notes,
  with a live word count; saved via a second call after `saveCustomer`
  succeeds (using the new/existing customer's real id either way), skipped
  entirely on a brand-new customer if the field was left blank (no empty
  write on create).
- `DailyDrafts.jsx`'s `customerToEntity()` now forwards `aiContextSummary`
  the same way `contactToEntity()` already did — no edge-function changes
  needed, since `generate-outreach-drafts.js`'s `buildCustomerContext()`/
  `hasWritingContext()` were already written source-agnostic in Phase 1.

### 6. email-sync extended to marketing_contacts

Real number checked first (live, read-only, against the actual mailbox and
Firestore): 832 distinct external addresses in the mailbox, 116 exact-match
a `marketing_contacts` email, 56 of those already linked to a customer
(already covered) — **60 genuinely unmatched**, previously silently
discarded (`match_and_upsert`'s `if not hit: continue` in
`email-sync/common.py`). Modest but real — not the transformative fix
WhatsApp/Interaction Log were for the whole 2,635-contact pool, worth doing
for those 60 specifically.

Built:
- **`common.py`** — `load_marketing_contact_index()` (mirrors
  `load_customer_index`, EXCLUDES any contact with `possible_customer_match`
  set — that person's already matched via their linked customer record, see
  `contactToEntity`'s identical exclusion reasoning). `match_customer()` →
  `match_entity()`, now returns `(collection, entityId, reason, addr)` with
  customer matches outranking contact matches at every tier (exact-customer
  > exact-contact > domain-customer > domain-contact) — verified live: two
  addresses that also happen to sit in a customer's `contacts[]` correctly
  resolved to `customers`, not `marketing_contacts`, despite also having a
  contact doc. `upsert_thread()`/`match_and_upsert()` generalized to take a
  collection name; `contact_index` is an optional param so old call sites
  keep working without immediate changes (none needed — both `sync.py` and
  `archive_import.py` were updated to load and pass it).
- **`firestore.rules`** — new `marketing_contacts/{contactId}/email_threads`
  nested rule, same admin-only posture as the customer version; the
  existing `email_threads` reads/writes only ever happen server-side via
  Firebase Auth REST (email-sync itself) or the SDK (MarketingContacts.jsx),
  same as customers/.
- **`domain/marketingContact.js`** — `email_summary` added to
  `normalizeContact()`. **`DailyDrafts.jsx`**'s `contactToEntity()` forwards
  `emailSummary` the same way it already forwards `whatsappSummary`/
  `aiContextSummary` — no edge-function changes needed, `buildCustomerContext()`/
  `contextSources()`/`hasWritingContext()` were already source-agnostic.
- **`MarketingContacts.jsx`**'s new `EmailThreads` component — same
  Generate/Refresh pattern as its WhatsAppThreads sibling, reading
  `marketing_contacts/{id}/email_threads` and writing
  `marketing_contacts/{id}.email_summary`; `emailSummaryApi.js` needed NO
  changes at all (`refreshEmailSummary`/`renderThreadsText` were already
  collection-agnostic — the Firestore write always lived in the calling
  page, not that file).
- **Ran the actual backfill**, not just shipped the code: `weekly_rescan.sh`
  (`sync.py --rescan` + `archive_import.py --rescan --all` — the exact same
  operation the launchd cron already runs unattended weekly, documented
  "safe to re-run") was run manually right after deploying, so the 60
  already-identified contacts get their threads immediately rather than
  waiting for the next scheduled Sunday run.

### 7. WooCommerce Sync → Sales Invoice / UC Registry (Cindy's spec)

Cindy asked (relayed by the owner, 2026-08-24) for a specific field mapping
from a synced WooCommerce order onto its Sales Invoice and UC Registry
entry, plus an exception: 3 already-known orders (57669/57670/57844,
already carrying UC4958/UC4959/UC4960) should get an SI draft only, no new
UC minted.

**One-time setup**: created `customers/online-crystocraft-o07` — the
"Online Crystocraft" (O07) shared customer record Cindy's spec needs as the
SI/UC "Customer link". Previously this was only ever a formatted TEXT label
(`wooCustomerName()`, `"O07 Online Crystocraft - \"Jane Doe\""`), never a
real linked record. Deliberately NOT `customer_type: 'retail'` — that flag
is for real individual WooCommerce buyers (`linkCustomerToWoo`) and tagging
O07 with it would wrongly pull "Online Crystocraft" itself into Daily
Drafts' retail-audience outreach. Does not touch or replace the existing
per-buyer retail customer records — two separate, coexisting mechanisms.

**`wooImport.js`'s `mapWooOrderToOrder()`** — field changes:
- `customer_id` now points at the real O07 record (was `null`).
- New `customer_po` = the actual buyer's name (previously only baked into
  `customer_name`'s display text).
- New `est_ship_date` = order/paid date + 2 days — WooCommerce carries no
  real ship-out date (Cuiling arranges shipping separately, not tracked in
  Woo), and the owner explicitly didn't want Cindy manually filling this for
  every order ("not so important... don't want to bother asking cindy"), so
  a B2C-typical +2-day placeholder is used instead, editable like any other
  field.
- `status` changed from `'confirmed'` to **`'draft'`** — Cindy's spec
  generates the SI/UC as an explicit step ("when save changes in SI,
  generate new SI number..."), not silently the moment a sync runs. Same
  posture `wooRefundImport.js`'s Credit Note drafts already use. Still
  visible in the general order list; just excluded from
  `SalesInvoices.jsx`'s AWAITING/invoiceable worklist until reviewed.
- `uc_no` pre-filled ONLY for the 3 known exception orders
  (`KNOWN_UC_BY_WOO_ORDER_NO`) — `ShipmentForm.jsx`'s existing
  `doAllocateSi()` already passes `header.uc_no` through to
  `allocateInvoice()` to reuse an existing UC rather than mint a new one
  (the same mechanism "Duplicate order" deliberately avoids elsewhere), so
  no new allocation-path code was needed for the exception, only the
  pre-fill.

**`ShipmentForm.jsx`'s `doAllocateSi()`** — after a successful allocation,
if `header.channel === 'woocommerce'`, now also calls `updateUcInvoice()` to
fill `source: 'Online Shop'`, `customer_id` (O07), `order_no`, `total`,
`deposit` (= total — owner confirmed WooCommerce orders are always paid in
full at checkout, no partial-payment case), `balance: 0`, `bal_pay_date` (=
Woo payout date), and `remarks` (buyer name + fee/payout details). This is
genuinely new capability, not a restored one — `allocate_sales_invoice()`
has only ever written `year/customer/currency/status` into `uc_registry`
for ANY channel (see the "Where V8.9 starts" note this cycle opened with);
wholesale/Alibaba/Amazon orders remain exactly as manual as before. Scoped
strictly to `channel === 'woocommerce'`; best-effort (a failure here
surfaces an error but never undoes the SI/UC allocation that already
succeeded).

**Not done / deferred**: no bulk "generate SI for all pending WooCommerce
drafts" action — each draft is reviewed and allocated one at a time via the
existing Allocate button, matching how Cindy already works. No automated
test coverage — verified by build + code reading of the existing
`allocate_sales_invoice()`/`doAllocateSi()` mechanics, not a live SI/UC
allocation (would burn a real number in production sequences to test).

**Follow-up from Cindy (2026-08-24), same day**, two more asks:

1. **"Keep linking customer to Online Crystocraft (O07) as it is, however,
   change customer name in index of sales invoice & UC registry shown as
   customer name in WooCommerce."** — `wooCustomerName()` (`wooImport.js`)
   used to double as BOTH the real customer link (`customer_id`, unchanged
   by this) AND the display text (`O07 Online Crystocraft - "Jane Doe"`)
   shown in the SI index and UC Registry (both just render `order.
   customer_name`/`uc_registry.customer` as-is — neither page re-derives
   it). Simplified `wooCustomerName()` to return the plain WooCommerce
   buyer name, nothing more — the O07 link already carries "this is an
   online order" without needing to say so again in the name text. Shared
   by `wooRefundImport.js`'s Credit Notes too (same function), so those
   read the same way now.
2. **"If the transaction currency is other than HK Dollar, in the remarks
   put: gateway fee as transaction currency and fee (e.g. in 57670 it is
   EUR10.35), net payout in HKD, payout date (as it is)."** Two real
   problems here, not one:
   - The existing fee note (both `wooImport.js`'s order `notes` and
     `ShipmentForm.jsx`'s UC Registry `remarks`) showed net payout in the
     TRANSACTION currency, not HKD — the figure that actually lands in the
     bank is different once WooCommerce Payments converts at its own
     settlement rate. Per CLAUDE.md's "never compute/take an exchange rate"
     rule, this app must not invent that conversion itself. Instead,
     `woo-sync.js`'s `summarizeOrder()` now reads `store_amount`/
     `store_currency` off the same `wc/v3/payments/transactions` row
     already used for fee/net (WooCommerce Payments' OWN settlement
     conversion, not ours) as `net_payout_hkd`, threaded through
     `wooImport.js` as `header.woo_net_payout_hkd`. When that field isn't
     present (older WooCommerce Payments versions, or the API shape turns
     out to differ from what's assumed here — unconfirmed against a live
     probe as of this writing), the note reads "HKD amount — fill in
     manually" rather than guessing. Both notes are plain text either way,
     so Cindy can always overwrite a wrong or missing figure by hand — nothing
     here is locked once written.
   - The note is now gated on `currency !== 'HKD'` (previously
     unconditional) — a plain-HKD order has nothing to reconcile, per
     Cindy's own framing of the ask.
   - **Bug found in the process**: `ShipmentForm.jsx`'s `isEdit` load path
     (the `setHeader({...})` object built from a fetched order doc) never
     included `woo_fee`/`woo_net_payout`/`woo_payout_date` in the first
     place — the exact "missing from this whitelist silently drops it"
     trap the code's own comment already warns about for `contact_id`.
     `doAllocateSi()`'s round-2 fee-note auto-fill was therefore silently
     producing a fee-less UC Registry remarks note for every WooCommerce
     order opened by its normal edit URL, not just right after import.
     Fixed alongside adding `woo_net_payout_hkd` to the same whitelist.

### 8. Seven real bugs, found live rather than assumed away

Same pattern as V8.8's close note — most caught by actually checking data/
behavior after shipping, not by re-reading the diff:

1. **Netlify deploy config never existed** — `firestore.rules` changes had
   apparently always been applied by hand via the Firebase console; there
   was no `firebase.json`/`.firebaserc` to let the CLI deploy them. Added a
   minimal one so future rule changes don't need a manual console trip.
2. **Phone-only WhatsApp leads could never be saved** — `saveContact()`
   required a valid email unconditionally, but a phone-only lead
   (`findOrCreateLeadByPhone`) has none by design. Every Save silently threw
   "A valid email is required," and the error banner sat at the top of a
   modal that had just gotten much taller (WhatsApp/Interaction Log/AI-
   preferences sections all added this cycle) — easy to scroll straight
   past, which read as "Save does nothing" (owner report). Fixed the
   validation AND duplicated the error into the modal's always-visible
   footer so a failure can't go unseen again.
3. **The existing customer-side WhatsApp bulk scanner was broken** by this
   cycle's own `generateAndSaveWhatsappSummary()` signature change (added a
   leading `collectionName` param for the marketing_contacts extension) —
   one call site (`WhatsAppImport.jsx`'s `SummaryScanSection`, the only
   other caller besides the one already updated) was missed, which would
   have thrown on every single customer the next time "Generate all" was
   clicked.
4. **The marketing_contacts WhatsApp scan looked hung** — one sequential
   Firestore read per contact, ~2,635 of them, zero progress feedback.
   Genuinely just slow, but indistinguishable from broken with nothing on
   screen (owner: "running for long time and no response at all"). Fixed
   with concurrency-20 batching and a live "Scanning (N/2635)" indicator.
5. **A linked contact's email history went invisible on promotion** — found
   by directly answering the owner's own question ("what happens if a lead
   later gets added to a customer") rather than assuming: WhatsApp already
   merges a linked contact's threads into the customer page
   (`mergedWhatsappThreads`, from SU-08 in an earlier cycle); email had no
   equivalent, so a lead's `email_threads` — especially now that email-sync
   matches contacts too — would go silently invisible the moment they were
   linked, both to Daily Drafts (which stops surfacing a linked contact
   entirely) and to the customer's own Email Summary card. Added the same
   merge for email.
6. **Bulk-generated email summaries didn't show without a hard reload** —
   `MarketingContacts.jsx`'s `contacts` list is loaded once, not a live
   listener (deliberate). The bulk scanner wrote summaries straight to
   Firestore with nothing patching that stale in-memory list, so a freshly
   generated summary was real in the database but invisible until a full
   page reload (owner: "the summary is not there").
7. **The manual per-contact Generate button had the identical bug** — never
   wired to patch the same list, just not yet reported because the
   currently-open modal's own local state masked it (looked like it saved,
   until you closed and reopened). Owner: "the email summary is not saving
   at all if i do that manually" — it was; the fix was the same
   list-patching callback as #6, just missing from a second call site.

## Where V8.10 starts

- **WooCommerce SI/UC flow (§7) hasn't been walked through live yet** — the
  next real WooCommerce sync (or the 3 known exception orders,
  57669/57670/57844) should be run through Allocate once with Cindy
  watching, to confirm the UC Registry auto-fill lands the way her spec
  describes before she starts relying on it day to day.
- **Bulk approve/reject in the Draft Memory rules panel** — one at a time
  only today; owner said revisit after test-running the review flow for a
  while, not before.
- **No automated tests added anywhere this cycle** — Firestore-rules
  behavior, truncation logic, and the SI/UC mapping were all checked by
  build + direct script/data verification, not committed as repeatable
  tests. Consistent with how this repo already works, but a standing gap
  worth naming each cycle rather than re-discovering.
- **`customers/`-side WhatsApp/email bulk scanners exist; marketing_contacts
  now has its own equivalents** — but the two pairs of scan logic
  (`SummaryScanSection`/`ContactSummaryScanSection` in `WhatsAppImport.jsx`,
  and the customer vs. contact halves of `whatsappSummaryApi.js`/
  `emailSummaryApi.js`) are still hand-duplicated rather than one
  parameterized implementation. Not urgent, but worth collapsing if a third
  collection ever needs the same pattern.

## Current Status — V8.8 CLOSED as of 2026-08-23

Range Variation Colour Preview — a working, live-tested AI/upload/gallery
pipeline for generating and reviewing crystal-colour photos on figurine
variants, phased deliberately from a single-SKU experiment out to invoice/
PI/quote lines, the customer portal, and the main gallery. Full design
history in `Range_Colour_Preview_Spec.md` (Phase 1 + Phase 2 §P2.0-P2.3l).
The pattern for this whole cycle: build a slice, smoke-test it live against
real Firestore data rather than trusting the UI, find a real bug, fix it,
repeat — three of the bugs found this way were genuine data-loss risks, not
cosmetic.

### The numbers

| | |
|---|---:|
| Commits | ~12 |
| New files | `Range_Colour_Preview_Spec.md`, `src/colourPreviewApi.js`, `src/components/RangeColourImagePicker.jsx` |
| New Firestore collection | `range_colour_previews` (admin-only, deliberately not a `range_products/{id}` subcollection — see below) |
| New Firestore field | `range_products.variants[].colour_images: {crystalCode: url}` — the "usable" tier, deliberately separate from `gallery[]` |
| Real bugs found & fixed | 5 (see §3) |

### 1. Phase 1 — the experiment

One SKU, one target crystal colour, "Generate Colour Preview" — Gemini
image-edit (`gemini-2.5-flash-image`, reusing `enhance-image.js`'s existing
`mode:'recolor'` path, no new AI plumbing) recolours only the crystal
region, draft/review-gated before anything is used anywhere. Drafts live in
a **top-level** `range_colour_previews` collection rather than nested under
the product — `range_products/{id}/{allPaths=**}`'s Firestore rule grants
`canShop()` customers read on every subcollection, which would have made
unreviewed drafts customer-visible. Also shipped in the same pass: Approve/
Reject/Regenerate/Remove, and a manual-upload path for mixture recipes and
colours AI can't approximate.

### 2. Phase 2 — from approved preview to used everywhere

Three build slices, in the owner's stated priority order:

- **§P2.3a Invoice/PI/quote lines**: lifted a 2026-08-01 owner exclusion
  that had blocked figurine lines from ever having an invoice image at all
  (no way then to guarantee the photo matched the ordered plating × colour
  combination — colour_images is exactly that guarantee now). Fully
  optional, never blocks creating a document. A new best-effort SKU-suffix
  parser (`parseRangeVariantSuffix`) pre-highlights the matching colour;
  a parse miss never blocks manual picking. Inline "Generate Colour
  Preview"/"Upload"/"From gallery" so staff never have to leave the
  invoice/PI/quote screen.
- **§P2.3b Customer portal**: the finish/colour picker on `FigurineDetail`
  now shows a `colour_images` photo instead of the plain plating photo
  when the customer's selected colour has one — gated by the product's own
  existing `crystal_colors[]` curation, no new whitelist field needed.
- **§P2.3c Main gallery**: a separate, deliberate "Add to Gallery →" action
  — `colour_images` ("usable," low ceremony) and `gallery[]`
  ("gallery-grade," the storefront carousel) are kept as two different
  tiers on purpose, so early/AI-rough photos never dilute the curated main
  gallery. Held for last per the owner's own priority.
- **Third source added mid-cycle**: "From gallery…" — reuses a photo
  already sitting in the product's gallery instead of re-uploading a
  duplicate file (`source: 'gallery'`, no Storage write at all).

### 3. Five real bugs, found live rather than assumed away

- **Firestore CORS wall**: an early `markUsable()` tried to `fetch()` a
  Storage download URL client-side to copy it to a new path — download
  URLs aren't CORS-enabled for `fetch` (only `<img>`). Fixed by not
  copying at all — `colour_images` is the low-ceremony tier, the file can
  keep living wherever it already is.
- **Save Changes silently wiped every colour_images entry on a product** —
  the most serious one. Once `colour_images` could be written directly to
  Firestore from outside `RangeForm.jsx` (by Approve itself, and by the
  invoice/PI/quote picker), the form's own local state — a one-time
  snapshot from page load — could go stale relative to it. The next Save
  Changes click, for *any* reason, rebuilt the whole `variants` array from
  that stale snapshot and overwrote the live document. Confirmed live: one
  Save wiped four colours on D0002-001 at once. Fixed by re-fetching
  `colour_images` fresh from the server right before every save, so it can
  never regress regardless of how stale the rest of the form is.
- **Approve on the product page did nothing durable** — its own separate
  bug, found by directly querying the saved document via the Firestore
  REST API rather than trusting the UI's "Usable" badge: `onPromote` only
  ever patched local form state, relying on a *separate*, unindicated
  "remember to click Save Changes" step. Two real variants sat silently
  broken until repaired live. Fixed by writing directly to Firestore the
  moment Approve is clicked, matching what the UI already implied had
  happened.
- **Regenerating an already-"Usable" colour could silently corrupt it
  mid-flight** — the AI draft's doc/Storage id is deterministic by design
  (so repeat clicks on the same still-in-review draft don't pile up
  duplicates), but that same determinism meant a second Generate click on
  a colour already wired into `colour_images` would overwrite that exact
  live file before any re-approval. Fixed: a fresh id is forced once a
  preview has reached `used` or `superseded`.
- **Customer-invisible "dedicated pricier-colour" variants** — pre-existing
  pattern (a colour that costs more gets its own priced variant row),
  newly consequential once colour photos gave customers a reason to find
  that row: two variants can share an identical plating label with only an
  unlabelled price difference between them. D0002-001's Chrome/Crystal AB
  and Gold/Golden Teak photos were correctly wired but undiscoverable.
  Fixed by naming the colour(s) in the finish list whenever a variant is
  narrow enough to clearly be one of these ("Chrome — Crystal AB").

### 4. Smaller fixes and polish, all found via live use

- Enlarge was missing entirely on the product page, and only shrank
  (never grew) a modest-resolution image in the invoice/PI/quote picker —
  both now force a real target size.
- A `Regenerate` button was hidden on the very first preview ever created,
  which predates the `source` field distinguishing AI from upload.
- Gemini flakiness on a first attempt (observed live) — `generateColourPreview`
  now retries once on any failure, not just a detected timeout.
- Approving a replacement for an already-usable colour left two "Usable"
  thumbnails with no way to tell which was live — `markUsable()` now
  auto-demotes the previous one to a new `superseded` status; its file is
  left untouched so anything that already picked it keeps working.
- A "Download" button on every preview thumbnail closes the retouch loop
  for a stone Gemini can't get right: Generate → Download → retouch
  externally → Upload → Approve, reusing the existing `/api/download-image`
  proxy.
- Deleting a `superseded` preview's file can break an already-created
  invoice/PI/quote's `line_image` (a frozen URL snapshot, not a live
  reference) — the Remove confirmation now says so explicitly for that
  case; `used` previews still can't be deleted at all.

### 5. gemini-2.5-flash-image retirement — fallback added proactively

`gemini-2.5-flash-image` (backing both this feature and the pre-existing
"Enhance image" button) is scheduled to shut down 2026-10-02
(`ai.google.dev/gemini-api/docs/deprecations`, checked 2026-08-23).
`enhance-image.js` now tries it first, unchanged, and falls back
automatically to `gemini-3.1-flash-image` — the actual stable GA
successor, not the `-preview` variant, which has its own separate
2026-06-25 shutdown — on any failure, verified against a real Gemini call
before shipping. Once 2.5 actually retires, every request starts serving
from the fallback with no further deploy needed.

### 6. External code review, post-close — one real fix

An external review of the whole cycle's diff (after V8.8 was already
closed above) flagged `promoteColourImage()`'s plain `getDoc`-then-
`updateDoc` as the same failure class as §3's Save Changes bug: two
concurrent promotions (two admins approving different colours on one
product, or this racing a RangeForm save) could both read the same
`variants` array and last-write-wins, silently dropping a colour. Wrapped
in `runTransaction()`, which retries automatically on a detected conflict
— closes the race without the larger schema migration (`colour_images` as
a top-level dot-addressable map instead of embedded in the array) the
review also floated, not justified for what's still a low-concurrency
admin workflow. Two other findings from the same review (the fallback-
model log line, `markUsable`'s demotion-query race) were assessed and left
as-is — low risk, self-correcting. Full writeup in
`Range_Colour_Preview_Spec.md` §P2.3m.

**Process note, not a code issue:** the commit for this fix
(`ec2d4d2`) was pushed with a wrong, copy-pasted title — "Fix confirmed
security/data-isolation defects (bug-fix pack Group A)", lifted from an
unrelated earlier commit in this repo's history rather than describing
what actually changed. The commit *body* and diff are correct; only the
one-line title is misleading if scanned via `git log --oneline`. Left
uncorrected (fixing it needs a force-push to `main`, not done without
explicit request) — noted here so `git log --oneline` isn't trusted blind
for this one commit.

## Current Status — V8.7 CLOSED as of 2026-08-22

The WooCommerce B2C sync, start to finish — all five phases from the
original spec built, deployed, and tested against real data in one cycle —
plus a new "Retail Customer" segment inside the Customer domain that grew
out of it, retail targeting added to Campaigns, and a long tail of live bug
reports across Daily Drafts. The single biggest lesson: audit before
building paid off repeatedly — nearly every phase turned out to need less
new schema than planned because the existing order/invoice/credit-note
model already fit, and two real bugs (WhatsApp silently never reaching
Daily Drafts, customers having no working unsubscribe) were found only
because each new feature was checked against real production data before
being trusted.

### The numbers

| | |
|---|---:|
| Commits | ~25 |
| New files | `WooCommerce_B2C_Sync_Spec.md`, `netlify/edge-functions/woo-sync.js`, `src/wooImport.js`, `src/wooRefundImport.js`, `src/wooCustomerSync.js`, `src/wooSyncApi.js`, `src/pages/WooCommerceSync.jsx` |
| New Supabase tables/columns | `app_sales_invoice.channel`/`external_order_no` |
| New Firestore fields (customers) | `customer_type`, `woo_customer_id`, `possible_b2b_match`, `unsubscribed`/`unsubscribed_at` |
| Real bugs found & fixed | 3 (WhatsApp fields dropped before reaching Daily Drafts; AI chat claiming an edit it never applied; customers had no working unsubscribe) |
| Retail customer records created | 240 (4 manually linked + 236 from the bulk scan) |
| Marketing contacts tagged `woocommerce` | 220 (backfill, matched by email against WooCommerce-sourced customers) |

### 1. WooCommerce B2C sync — all five phases, one cycle

Built from `WooCommerce_B2C_Sync_Spec.md`'s own audit-first plan, in order:

- **Phase 1 (read-only review)**: pulls paid B2C orders + refunds from
  WooCommerce for a date range, "paid" determined from `date_paid` rather
  than trusting `status` alone (a processing/completed split turned out not
  to matter — `date_paid` is the one signal that's actually reliable).
  Resolved two real unknowns empirically rather than guessing: the gateway
  fee (`_wcpay_transaction_fee`, private post meta — `fee_lines` is always
  empty on this store) and payout date (`wc/v3/payments/transactions`'
  `available_on` field — the documented `wc/v3/payments/deposits` endpoint
  500s on a query-builder bug in WooCommerce Payments itself, unrelated to
  this app).
- **Phase 2 (order import)**: "Import" turns a reviewed WooCommerce order
  into a real `orders/{id}` doc at a **deterministic doc ID**
  (`woo-<wooOrderId>`), landing it in the *existing* Sales Invoices
  "awaiting invoice" list — no new invoicing UI. Turned out to need **no
  new `line_type` values**: shipping/tax fit the existing `non_product`/
  `chargesTotal` mechanism (originally built for PI freight/insurance
  lines) exactly, and discount was already the order header's own field.
- **Phase 3 (invoice/UC cross-reference)**: a WooCommerce-sourced invoice
  now shows a "Woo #57844" badge next to its SI number, backed by new
  `channel`/`external_order_no` columns on `app_sales_invoice` — kept
  deliberately separate from `si_no` itself, which stays in the app's own
  series (the JES/PBIS-shared numbering couldn't tolerate a WooCommerce
  order number landing there directly).
- **Phase 4 (refunds → Credit Notes)**: "Import" on a refund creates a
  *draft* Credit Note (never auto-posted) for Cindy's existing review flow
  — same posture as Phase 2's orders. Handles WooCommerce's negative
  refund quantities/totals, which the existing line-cleaning logic would
  otherwise silently drop.
- **Phase 5 (accounting export)**: a dedicated CSV on Sales Invoices,
  exactly the source doc's §8 column list. Exchange rate is left blank for
  manual entry on purpose — CLAUDE.md is explicit that only Cindy's
  audit-year table is used for the books, never a computed rate.

A separate, clearly-labeled **reporting-only** currency conversion also
shipped on the "By item" turnover report (live market rate, disclaimed as
never for accounting use) — a distinct thing from the Phase 5 export, not
to be confused with it.

### 2. Retail Customer segment — new, grew out of the sync

The owner: *"I want to add and sync all woocommerce customers to the
customer app in retail customers since it is easiest to do remarketing."*
Built as a clearly separated segment inside the existing `customers`
collection, never inside Marketing Leads (`marketing_contacts`) by default:

- `customer_type: 'retail'|'b2b'|null`, `source: 'WooCommerce'` (new source
  value, read-only in `CustomerForm.jsx` once set), `woo_customer_id`
  (WooCommerce's own numeric ID, previously computed into a boolean and
  discarded — now actually stored) — all added to `customer.js`'s
  read/write whitelist, which took two follow-up fixes after the first
  pass silently dropped `possible_b2b_match` on every unrelated edit-and-
  save (same whitelist-drop trap that hit `contact_id` in an earlier cycle).
- **Never auto-merges** with an existing B2B customer on an email match —
  only sets `possible_b2b_match` and surfaces a review banner (with a
  "Dismiss, keep separate" action) on the customer's own page.
- **Idempotent by design**: a manual "Link to CRM customer" action (with a
  live WooCommerce order-history search, since the existing date-range
  fetch couldn't answer "has this specific person ever ordered") for
  already-known customers, plus a bulk "Scan order history" tool deriving
  identity from **paid orders**, not WooCommerce's registered-accounts
  endpoint — the owner explicitly didn't trust that list for spam/quality,
  and a guest checkout has no account there at all. 236 retail customers
  created this way, reviewed in a table (New / Possible B2B match /
  Already linked) before anything was written.
- **Cross-referenced against existing Marketing Leads** where a real
  overlap exists — 220 of 233 WooCommerce-sourced customers turned out to
  already be marketing_contacts leads, linked via the same
  `linkContactToCustomer()` the rest of the app already uses for "a lead
  converted to a customer" (never creating a new lead), then tagged
  `woocommerce` to match the store's existing shopify/magento/alibaba/bni
  channel-tag convention.
- A live "WooCommerce Orders" card on `CustomerDetail.jsx` for any linked
  customer — order count, total spent per currency, full order list, read
  live from WooCommerce (not stored in Firestore).

### 3. Campaigns — retail audience, and a real compliance gap closed

The owner: *"campaigns will be more targeting B2C retail because i
personally don't know the customers unlike the b2b"* — Daily Drafts stayed
the personal-note tool for B2B, Campaigns gained a second, separate
audience source (`customers` where `customer_type === 'retail'`), entirely
parallel to the existing marketing_contacts path.

Building this exposed a real gap: **customers had no working unsubscribe
at all.** `/api/unsubscribe` only ever patched `marketing_contacts` — a
retail customer clicking "unsubscribe" would see a confirmation page while
nothing was actually suppressed, and they'd keep getting emailed. Fixed
with a new `unsubscribed` field and a `col=customers` discriminator on the
unsubscribe link, defaulting to the old behavior for every link already
sent. Smoke-tested read-only against production data before deploy: 237
retail customers, 236 pass the new eligibility filter correctly.

### 4. Daily Drafts — audience split, one real wiring bug, several live fixes

- **New hard Audience filter** (B2B customers / Retail customers only /
  Everyone, default B2B) — applied before eligibility checks, not a hint
  the AI could ignore.
- **Real bug found and fixed**: `eligibleCandidates()` built its trimmed
  candidate list without `whatsapp`/`whatsapp_personal`/`whatsapp_business`
  at all — every draft's WhatsApp quick-access chips had been silently
  empty for both customers and leads since that feature shipped, because a
  "re-attach after generation" safety net further down was reading back
  from this same already-gutted list.
- **"Send test to myself"** — sends the exact draft to the admin's own
  inbox first (Mailchimp had this; asked for explicitly), never touching
  Firestore state or engagement tracking.
- **AI chat bug found and fixed**: the "Discuss with AI" rewrite chat could
  say "here's the updated draft" while returning `null` for both
  subject/body — a genuine model-compliance failure, not a wiring bug (the
  apply logic was already correct). Fixed with an explicit consistency
  rule in the prompt, plus a visible ⚠ warning in the UI if it ever
  recurs.
- **Long-message input bug fixed**: the chat's message box was a
  single-line `<input>` — a long message scrolled horizontally instead of
  wrapping, hiding text behind a browser extension's icon overlay
  regardless of which extension it was. Switched to a small wrapping
  textarea.
- Moved the "+ Link" (any URL, including a crystocraft.com blog post) up
  next to "+ Link a product" so both are visible from the start, and fixed
  a real overflow bug in the action-button row (Send/Skip/Already in
  contact/Send test to myself no longer fit one line without wrapping,
  especially on mobile).

### 5. Customer portal — photo downloads

A download button on every Reference Photos (Figurine) / Gallery
(Corporate Gift) tile — "I want customers to be easy to download these
photos for their catalogue use." Reuses the existing `/api/download-image`
proxy the Brand Portal already relied on for the same "force Save As"
problem with Firebase Storage URLs; no new backend code.

### 6. Nav reorganization

Marketing moved from System to Sales (after Portal); its internal tabs
reordered to Daily Drafts, Contacts, Campaigns, Front Page, Blog Writer,
Catalogues (Daily Drafts now the default landing tab).

## Current Status — V8.6 CLOSED as of 2026-08-22

A long, varied session: a real security fix (open-relay-style vulnerability
in the transactional email endpoint), a batch of live bug reports across
mobile UI and the admin/portal CRM surfaces, and a from-scratch PDF export
feature for the Brand Portal proposal that took many iterations to get
right — the print-CSS gotchas from that are worth reading even outside
this feature, since they'll bite the next print/PDF page too.

### The numbers

| | |
|---|---:|
| Commits | ~20 |
| New files | `src/customer/ProposalPrint.jsx` |
| New Netlify function action | `claim_invitation_google` (`netlify/functions/portal-invite.js`) |
| Security fixes | 1 (send-email.js open relay) |
| Live bugs found & fixed | 8 |

### 1. send-email.js was a real open relay — no auth at all

External review flagged it; confirmed live. The endpoint trusted a client-
supplied `payload.email` as the send-to address with zero authentication —
anyone could POST directly and make Crystocraft's Resend account mail an
arbitrary recipient using the `enquiry`/`account_approved` templates.
Fixed: every call now requires a verified Firebase ID token; the recipient
is derived server-side (`enquiry` uses the token's own email claim,
`account_approved` requires admin + a Firestore lookup by uid), never
trusted from the request body. Dropped the dead `signup` event (no caller
anywhere in `src/`). `src/notify.js` now attaches the caller's own ID
token instead of firing an unauthenticated `fetch`.

### 2. Admin-invitation Google sign-in — the V8.5 deferred item, resolved

Turned out simpler than V8.5's note assumed: `createInvitation` (the admin
step) never creates a Firebase Auth account — only `claimInvitation` does,
at claim time. Offering Google sign-in right on the invite-claim landing
page (before any password-based account exists) sidesteps the "fixed uid"
problem entirely — no `linkWithPopup`/custom-token dance needed. New
`claim_invitation_google` action mirrors `claimInvitation`'s token/email
checks, verifies the Google email against the invitation via the decoded ID
token, and sets `auth_provider: 'google.com'` — which `approveInvitation`
already branched on to skip the password-setup email, so no changes needed
there. (A customer who already claimed via email/password and only wants
Google *afterwards* is a narrower case this doesn't cover — deferred.)

### 3. Corporate Gift catalogue export extended to the full catalogue

`exportForMapping()` (ProposalEditor.jsx's "Export for AI mapping" button)
only ever included products already branded for the customer. Added a
`corporate_gift_catalogue` block covering every product in the `products`
collection, each cross-referenced against the current proposal and the
same `branded_for_customer_id` signal `loadBrandedProductImages()` already
uses for `mapping_status`. Purely additive read of existing data — no new
Firestore fields, `branded_corporate_products`/`current_proposal` shape
unchanged. `schema_version` bumped 1→2.

### 4. Proposal JSON import silently did nothing — 0/0/0 on every import

The importer read `json.sections` at the top level, but the exporter (same
file) nests everything under `current_proposal.sections` — the schema
Manus is given to follow. Any correctly-exported file showed "0 sections,
0 product refs — resolved cleanly" (a false-positive success). Fixed by
unwrapping `current_proposal` when present.

### 5. CorporateShop.jsx blocked the whole grid on ~115 sequential image reads

Customer-reported slow product-page loads. The shop held the ENTIRE grid
back until every product's `images` subcollection had been read and
screened, even though `screenSensitiveImages()` is a no-op for any
non-sensitive viewer (the overwhelming majority) — see
`sensitiveImages.js`. Now resolves per-product incrementally; only a
`sensitive` viewer (who genuinely needs a photo-less product hidden, not
flashed-then-removed) still waits for the full pass before the grid
renders.

### 6. Mobile bottom-nav gap on cold load (bookmark launch)

Reported on mobile Chrome. `100dvh`'s first computed value can be stale/
too-tall before the browser's own toolbar state settles on a cold load —
the `fixed bottom-0` tab bar glued correctly to the true viewport, but the
shell around it rendered taller than the visible screen. Fixed with a
`window.visualViewport`-driven `--app-vh` CSS var (no first-paint
staleness issue), set on mount/resize/orientationchange, preferred over
`dvh` in `.h-screen-dynamic` once available.

### 7. Mobile zoom-on-focus for every form field

`.input` used `text-sm` (14px) — under the 16px threshold that makes iOS
Safari/Android Chrome auto-zoom on focus, and the zoom often didn't reset
on blur, leaving the page visibly misaligned afterward. Fixed at the root:
a mobile-only media query (`max-width: 767px`) bumps every native
`input`/`select`/`textarea` to 16px, so there's no reason for the browser
to zoom in the first place. Desktop untouched.

### 8. Product video embeds: black bars, left-alignment, and page layout

Three compounding bugs on the same feature, found one at a time on real
Shorts-style videos:
- **Thumbnail black bars**: `hqdefault.jpg` is always a padded legacy
  landscape frame — the bars are baked into the JPEG's pixels, not a CSS
  artifact. Fixed by trying `maxresdefault.jpg` first (real per-video
  dimensions), falling back to `sddefault`/`hqdefault` on a genuine 404.
- **Aspect-ratio detection**: first tried YouTube's oEmbed endpoint, which
  turned out unreliable specifically for Shorts (reported landscape-ish
  dimensions for a visibly portrait video). Replaced with the `/shorts/`
  URL as an instant signal plus the *loaded* `maxresdefault.jpg`'s own
  `naturalWidth`/`naturalHeight` — only trusted when that specific size
  succeeded, since the padded fallback sizes' dimensions are never a
  reliable orientation signal.
- **Real root cause of "video aligned left"**: turned out unrelated to the
  video component at all — `FigurineDetail.jsx`/`CorporateDetail.jsx`'s
  video section wrapper was capped `max-w-2xl` with no `mx-auto`, so on a
  wide desktop window it sat flush left instead of centering. One-line fix
  in the two page files, not `VideoEmbed.jsx`.

### 9. Interaction Log moved to the top of the customer detail page

Owner: "I usually first find the customer and log the interaction from the
customer page — access needs to be quick." It sat near the bottom of a
long page, below Contacts/Company details/Sales History/Quotes/Brand
Gallery/Email/WhatsApp. Moved directly under the header — pure reorder,
same `Collapsible`/`storageKey`. (A same-intent Dashboard reorder was
tried first, reverted at the owner's correction — wrong page entirely.)

### 10. Sales Invoice History showed no badge for app-raised invoices

`domain/salesInvoiceHistory.js` sets `status: null` for app rows by design
("an app row's invoiced-ness IS its confirmation") — but both the portal
and admin pages only rendered a badge when `status` was truthy, so an
app-raised invoice showed nothing next to a JES row's real `CONFIRMED`
pill, reading as unconfirmed when it always was. Portal page now always
shows `CONFIRMED` for a null status (its list is pre-filtered to confirmed
rows only); the admin page only fills it in for app-sourced rows
specifically, since its list isn't pre-filtered and a genuinely
non-confirmed JES row (VOID) must not get an invented label.

### 11. Brand Portal proposal PDF export — built from scratch, several real gotchas

New `ProposalPrint.jsx`, a standalone print route
(`/shop/proposal/print`, outside `CustomerLayout` — nav chrome must never
bleed into "Save as PDF") resolving the exact same live data
`BrandPortalPage.jsx` does. Took multiple iterations to get right; each
gotcha below is a genuine trap for the next print/PDF page in this app,
not proposal-specific:

- **`page-break-inside: avoid` on a whole section is dangerous at scale.**
  Applied to every section initially — a 17-product section forced onto
  one page (or bumped whole to a fresh one) produced a 57-page PDF that
  was mostly blank space. Only ever apply it to small, bounded units
  (one product tile; a heading + its first grid row), never to
  arbitrary-length content.
- **`@page` margin is unreliable from a `<style>` tag rendered inside
  `<body>`.** The component's print CSS was originally inline JSX
  (`<style>{...}</style>` as a child of the page's root div) — physically
  inside `<body>`. `@page` margin rendered as a measured, pixel-exact
  **zero** on every page despite a correct, deployed value — not a wrong
  number, the rule just wasn't being honored. Fixed by building the CSS as
  a string and injecting it into `document.head` via a real DOM node in a
  `useEffect`.
- **`break-after`/`break-before: avoid` are soft hints, not hard
  constraints** — Chrome's pagination engine overrides them when honoring
  them would (in its judgement) leave too much blank space, which is
  exactly what kept orphaning a section heading alone at a page's bottom
  with its whole grid pushed to the next page. `page-break-inside: avoid`
  is the hard constraint that actually works — used narrowly (heading +
  first row only, not the whole section) to get both correctness and
  avoid reintroducing the point above.
- **The browser's own print-dialog "Margins" setting fully overrides page
  CSS**, independent of whether the CSS is correct — confirmed by
  exporting the same page with "Default" (correctly showed the real
  `@page` value) vs a manual custom value (correctly showed that instead).
  Not something any page-side code can control or detect.
- **A forced last-page footer needs to look intentional.** First attempt
  (`page-break-before: always` + bottom-flex-align) technically worked but
  read as broken — 90% blank page with three lines of tiny text. A true
  page-bottom-pinned footer requires its own page (CSS can't reserve
  "just the remaining space" without knowing the reader's chosen margin),
  so made that page a real closing page instead — logo, accent bar, a
  thank-you line, contact details pinned to the bottom via
  `flex-direction: column; justify-content: space-between`.

**Process change, not just a feature note:** installed `poppler`
(`brew install poppler`, gives `pdftoppm`/`pdfinfo`) and started using
headless Chrome (`--headless --print-to-pdf`, no login required) to
self-generate and pixel-measure test PDFs *before* pushing, instead of
asking the owner to keep re-exporting and re-reporting. This is a
standing capability now — use it by default for any print/PDF work,
not just when explicitly reminded.

### 12. Hero photo replaced-but-not-cleaned-up, twice

Recurrence of a V8.5-era bug: `uploadHero()` repoints `hero_asset_id` at a
freshly uploaded photo but never cleaned up whatever the *old*
`hero_asset_id` pointed to — that asset just sits in
`customers/{id}/assets` with `category: 'product_gallery'`, so it silently
reappears as ordinary leftover gallery content, still titled "Proposal
hero". Fixed by deleting the old hero asset automatically when replaced by
a new upload (same "not the hero of anything else has no other use"
reasoning `removeHero()` already applied when a hero is manually cleared).
Scoped to the upload path only — the hero-picker dropdown lets an admin
deliberately re-purpose an *existing* gallery asset as hero, where leaving
the previous one as ordinary gallery content is likely intentional.
**The already-orphaned asset from before this fix was not cleaned up** —
no live Firestore access from this environment; needs manual deletion via
Sun Life's Brand Gallery (Customer Detail page) if it's still there.

## Where V8.9 starts

- **Colour preview: no batch/mass generation, mixture-code recipes, or
  gallery-quality curation checklist** — all deliberately deferred from
  V8.8's scope (see `Range_Colour_Preview_Spec.md` §6/§P2.1). Mixtures
  currently only work via manual upload or picking an existing gallery
  photo — nothing generates a composite of the actual crystal-recipe
  codes.
- **Quotes (`QuoteDetail.jsx`) don't support range/figurine products as
  line items at all** — found while scoping colour-preview §P2.3a; only
  corp-gift `products` items exist there today. Not touched — no existing
  demand confirmed, don't build speculatively.
- **The invoice/PI/quote "some lines have a photo, some don't" look was
  raised and deliberately left as-is** — a per-document "include line
  photos" toggle was proposed, owner said leave it for now. Revisit only
  if asked.
- **gemini-3.1-flash-image fallback verified against the raw Gemini API
  directly, not yet through a real `/api/enhance-image` call on the
  deployed edge function** — worth a first real trigger (e.g. force the
  primary model to fail) once live, same "verify before trusting it"
  discipline as everywhere else this cycle.
- **WooCommerce registered accounts that never transacted are NOT synced**
  — deliberate scope decision, not an oversight: the owner doesn't yet
  trust that list for spam/quality ("I have no idea if the registered
  accounts but never transacted are clean or not spam. I will have to
  check see the quality before i decide to pull them in"). Revisit only if
  asked; don't pull them in speculatively.
- **UC Registry doesn't auto-fill Order no./Deposit/Balance payment
  date/Remarks from a WooCommerce invoice** — `allocate_sales_invoice()`
  only ever writes `year/customer/currency/status` into `uc_registry` for
  *any* channel; Cindy fills the rest by hand today for wholesale too, so
  this isn't a regression, just an unbuilt convenience. Worth doing if the
  manual entry turns out to be a real friction point once the WooCommerce
  volume is higher.
- **Campaigns' retail audience has no sub-segmentation** — v1 is "every
  eligible retail customer," full stop, no tag/country/spend filtering
  within it. Revisit if a need for narrower retail targeting actually
  shows up.
- **Amazon (Shop 1)/(Shop 2) deliberately excluded** from the
  `customer_type: 'retail'` backfill — they're marketplace channel/
  invoicing accounts, not individual buyers. Revisit only if remarketing
  to marketplace channels specifically is ever wanted.
- **Phase 4/5 of the WooCommerce sync (refund→Credit Note import, the
  accounting CSV export) are built but not yet exercised on a real
  month-end batch** — worth a first live run against real data (same
  "verify against reality before trusting it" discipline that caught the
  fee/payout/WhatsApp issues this cycle) before assuming they're fully
  solid.
- **The pre-V8.6 orphaned "Proposal hero" asset may still need manual
  cleanup** — §12 above fixed the code path going forward but couldn't
  touch existing stray data. Check Sun Life's Brand Gallery for an asset
  titled "Proposal hero" under Product Gallery; delete it if still there.
- **A customer who already claimed a portal invitation via email/password
  and only wants Google sign-in afterwards** is not covered by §2's fix —
  that only handles the first-time claim. A real retrofit needs the
  `linkWithPopup`/custom-token approach the original V8.5 note described.
  Deliberately deferred, not forgotten — likely low-frequency in practice.
- **Brand Portal proposal PDF export is new and only tested against one
  real proposal (Sun Life, 46 products/7 sections)** — worth a second
  real export (a shorter proposal, one with very few products in a
  section, one with no hero image) before assuming it's fully solid.
- **The print-CSS gotchas in §11 apply to every print/PDF page in this
  app**, not just the new one — `SalesInvoicePrint.jsx`,
  `CustomerInvoicePrint.jsx`, `ProformaInvoicePrint.jsx`,
  `PackingListPrint.jsx`, `CreditNotePrint.jsx`,
  `PurchaseOrderPrint.jsx` were NOT audited against them this cycle (none
  had a live complaint) — if a margin/pagination bug is ever reported on
  one of those, check `<style>` placement (head vs body) and
  break-avoid-vs-page-break-inside-avoid first, before assuming it's a
  new class of bug.
- **Brand Portal proposal's Materials / Investment-table / Timeline /
  Signature sections were not ported** from Design System V2.5's proposal
  template (V8.5 §6) — the template assumes a cost/timeline-bearing sales
  document; the current `customerProposal.js` schema has no fields for
  line-item costs or a timeline. Needs new Firestore fields + an admin-
  editor UI change before any UI work, not a pure design-system migration.
  Only worth doing if the owner actually wants that content type. Carried
  from V8.6.
- **Catalogue "Load more" pagination** — both shop grids render the full
  filtered list at once; the V2.5 template has a "Load more" pattern.
  Flagged as a real (if additive, low-risk) UX behavior change, not
  cosmetic — worth explicit confirmation before building. Carried from
  V8.6.
- **WeChat deep-linking stays a closed question app-wide** — don't
  reopen it (Supplier or anywhere else) without a genuinely tested,
  reliable link in hand. Enterprise WeChat (企业微信/WeChat Work) DOES
  have an official, documented link/API system, unlike personal WeChat —
  worth a proper look if any supplier/customer outreach actually runs
  through that product instead of personal WeChat. Carried from V8.6.
- **Sun Life's proposal is live with real, Manus-mapped content** across
  46 branded corporate products (7 sections), and now has a working PDF
  export — worth checking back in on whether this whole Brand Portal +
  AI-mapping + PDF-export workflow is worth extending to a second real
  customer. Carried from V8.6.
- **Supplier Workstation Phase 2 (WeChat Supplier Conversation Archive)
  was explicitly declined by the owner** ("too complicated") — don't
  revisit unless asked. Catalogue-browsing UX (grid/thumbnail view,
  tagging) was floated as the lighter alternative — explicitly skipped
  again in V8.5 when it came up, still purely speculative, not confirmed
  wanted. Carried from V8.5/V8.6.
- Everything still open from V8.3's own "Where V8.4 starts" entry that
  wasn't touched across V8.4/V8.5/V8.6 remains open: self-heal removal
  tradeoff (a genuinely orphaned Auth account still just sits stuck until
  a human notices — watch whether this actually happens in practice),
  SU-08 Phase 2 merged interaction timeline, the `netlify/functions/` vs
  `edge-functions/` split (process note — any future Admin-SDK/Node-only
  feature goes in `functions/` and must be curl-tested against the live
  deployed endpoint, per V8.3 §2's lesson), email "Discover more" chat
  retrieval (still facet-matching, not real embeddings), Physical Design
  Workbench workstreams 3/5 (paused mid-build).
- **Design System V2.5 was applied to the customer portal only** (V8.5
  §6) — the internal admin tool (`src/pages/*.jsx`) still uses the prior
  `.card`/gapped-grid styling throughout. Intentionally scoped that way,
  not forgotten — extending V2.5 to the admin side is a separate, larger
  ask if it's ever wanted. Carried from V8.5/V8.6.

---

## Current Status — V8.5 CLOSED as of 2026-08-20

One long, dense session across four mostly-unrelated efforts: a stack of
smaller live-incident fixes to close out first, a from-scratch Google
Sign-In build for the customer portal (including a genuinely fiddly custom-
auth-domain DNS/OAuth-client setup, done live with the owner in the
Firebase/Google Cloud consoles), a full Design System V2.5 rollout across
the entire customer portal, and three follow-up live bugs found immediately
after that rollout shipped. Every commit landed same-day; nothing carried
over a session boundary.

### The numbers

| | |
|---|---:|
| Commits | 18 |
| New components | `src/components/FacetDivider.jsx` |
| New Firestore field | `users/{uid}.auth_provider` (`'google.com'`, set by Google self-signup — lets the approval flow skip the password-setup email) |
| New Netlify function actions | `apply_for_account_google`, `delete_account` (both `netlify/functions/portal-invite.js`) |
| New design tokens | shadow scale, `.btn-ghost/-outline/-outline-gold/-reversed`, `.tag/-active/-clickable`, `.mosaic-grid/-tile`, `.facet-divider` (`src/index.css`/`tailwind.config.js`) |
| Real production incidents found & fixed | 8 — see §1–§7 below |

### 1. Portal Logins — missing stamp on password-setup sign-in

`SetPassword.jsx`'s sign-in (the very last step of the invitation/password-
reset flow) never wrote the `last_login_at`/`login_count` stamp `Login.jsx`'s
normal sign-in does — any customer whose most recent sign-in went through
that path showed as "never signed in" on the Portal Logins roster even
though they had. Fixed by extracting the stamp into a shared
`src/authActivity.js` helper (`stampLogin`), called from both places.

### 2. `storage.rules` — `isAuth()` → `isAdmin()` on every admin-only path

Flagged as known-not-fixed since the Supplier Workstation build (V8.2):
every Storage path used `isAuth()` (any signed-in user), meaning a signed-in
CUSTOMER account could read AND write admin-only paths — supplier quotes,
settings assets, campaign images, catalogues, everything except the two
genuinely customer-owned paths (`customer_uploads/{uid}`, `renders/{uid}`,
correctly left `isAuth()`/uid-owned). Added `isAdmin()`, mirroring
`firestore.rules`' `users/{uid}.role=='admin'` check via Storage's
cross-service Firestore reference (`firestore.get()`/`exists()`), applied to
all 14 non-uid-owned paths. Required a one-time Firebase-console IAM grant
(Cloud Firestore Viewer role for the Storage service account) before
`isAdmin()` would actually evaluate rather than fail closed — done live with
the owner. Confirmed safe for customer-facing image display: those pages
consume pre-resolved Firestore-stored download-token URLs, which bypass
Storage rules by design and never call the Storage SDK directly.

### 3. SU-07A code-review fix pack (external DeepSeek review)

An external review of the invitation/self-signup flow surfaced two real
issues, both fixed same-day:
- **`approveInvitation` never mirrored `sensitive`/`erp_code`/`erp_code_shared`**
  onto the approved user's doc — every OTHER path that links an account to a
  customer does this (`domain/customer.js`'s `mirrorToLinkedAccounts`), but
  approval is the account's FIRST write, so without it a just-approved
  account sat unscreened (privacy check no-ops on an unset `sensitive` flag)
  and with empty order history until an admin happened to re-save the
  customer record. Now reads all three straight off the already-fetched
  customer doc.
- **No abuse protection on `apply_for_account`** — added a honeypot (`hp`
  field), matching the existing convention in `edge-functions/subscribe.js`.
- Also fixed in the same pass: a race between `getUserByEmail` and
  `createUser` in both `applyForAccount` and `claimInvitation` (two
  simultaneous submissions for the same email could both pass the pre-check;
  now catches `auth/email-already-exists` and degrades gracefully), and a
  state-invariant gap where `claimInvitation` could leave two invitations
  pointing at one user.

### 4. Google Sign-In for the customer portal

Customers reported the password-based signup/invitation flow felt spam-like
— an unfamiliar site asking them to click a link and set a password.
Self-serve signup only (admin-invitation linking is deferred, see "Where
V8.6 starts"): "Sign in with Google" added alongside (not replacing)
email/password on `Login.jsx`. A brand-new Google signup lands on a short
"one more thing" company-name step, then submits into the exact same
`portal_invitations`/admin-approval pipeline as today's email/password
self-signup — no bypass of admin review. Server side: new
`apply_for_account_google` action in `netlify/functions/portal-invite.js`,
trusting only the caller's decoded Firebase ID token (never a client-
supplied email), via a new `requireAuth` (any signed-in user, vs the
existing `requireAdmin`).

**Required a custom Firebase Auth domain** (`auth.crystocraft.com`, done
live with the owner) so the Google consent popup shows a real domain instead
of `<project>.firebaseapp.com` — needed a throwaway Firebase Hosting deploy
just to unlock "Add custom domain" (this project had never used Hosting),
a CNAME record (first attempt got double-suffixed by the DNS panel
auto-appending the zone name — `auth.crystocraft.com.crystocraft.com` — the
classic "type just the subdomain label, not the full FQDN" DNS-panel trap),
and adding the redirect URI + JS origin to the Google Cloud OAuth client
by hand (Firebase does not auto-sync this for a manually-added Hosting
domain).

### 5. Three real Google-signup bugs, found live in immediate succession

- **Duplicate-identity confusion**: Firebase treats email/password and
  Google as SEPARATE identities per email unless explicitly linked — testing
  the new button with an email that already had a password account created
  a second, unrelated pending signup and left the browser signed into THAT
  one instead of the real account. This is what produced the "Awaiting
  approval" scare on `eddie@uart.com.hk` — not a recurrence of the
  self-heal incident above, a different mechanism entirely; the original
  admin doc was never touched. Fixed with a server-side check
  (`apply_for_account_google` refuses if the email already has an account
  under a different uid) plus a clean `deleteAccount` action (the OLD
  "Delete account" button only ever removed the Firestore doc — the Auth
  credential survived forever, which is exactly what made a
  deleted-then-recreated test account keep hitting `already_registered`).
- **The real dead-end bug**: `App.jsx`'s top-level router watches Firebase
  auth state globally, independent of `Login.jsx`'s own post-signin logic —
  the instant the Google popup resolved, the router swapped `Login.jsx` out
  for `PendingScreen` before `Login.jsx` ever got to show its "one more
  thing" step, so nothing was ever submitted. Fixed by moving that step into
  `PendingScreen.jsx` itself (where the router actually lands). First
  attempt at this fix still didn't work — root cause, found via live
  diagnostic logging: `useProfile.js` never returns `null` for "no doc," it
  returns the sentinel `{ missing: true }` (always a truthy object), so a
  `!profile` check was always false. `profile?.missing` was the actual fix.
- **Wrong email content**: `approveInvitation` always sent the "set your
  password" email regardless of how the account signed up — a Google
  account has no password to set at all. Now checks the approved account's
  `auth_provider` and sends a distinct "sign in with Google" notification
  instead when it's `'google.com'`.
- Separately: marking an account "Internal" (staff/test login) didn't
  exempt it from the invitation-approval flow's "must link a customer
  first" rule — the two were never wired together. `approveInvitation` now
  reads `account_type` off the Firestore doc and skips the customer
  requirement for internal accounts, approving with safe defaults
  (`customer_id: null`, `sensitive: false`).

### 6. Design System V2.5 applied to the customer portal

Owner supplied a refreshed design system and asked for it applied to the
customer-facing portal first — genuine evolution of what was already live
(same fonts, core colors, 4px spacing scale), so the real work was
composition patterns, not raw tokens. Full page-by-page audit done first
(comparing the new system's reference templates against every current
customer-portal page) before any code changed. Applied across Home, both
catalogues (Corporate/Figurine Gifts), Brand Portal, Swatch Library, and
both product detail pages:
- New shadow scale (redefines Tailwind's own `shadow-*` utility names, so
  every existing `hover:shadow-md` picked up the softer, near-flat scale
  with no per-file edits), new button variants, a shared `.tag` pill class
  replacing hand-rolled inline filter chips, and the `.mosaic-grid`/`.mosaic-tile`
  hairline treatment (tiles touch edge-to-edge, replacing gapped cards)
  applied to every product grid in the portal.
- Eyebrow labels added above section/product headers — previously absent
  everywhere; the single most consistent gap the audit found.
- Two deliberate scope calls, confirmed with the owner before building:
  hairline-mosaic grid adopted portal-wide (not catalogue-only), and Brand
  Portal keeps its existing photographic hero rather than switching to the
  template's solid-dark cover section.
- Explicitly NOT ported: the proposal template's Materials/Investment-table/
  Timeline/Signature sections (would need new Firestore fields + admin-editor
  work, not a pure UI migration) and catalogue "Load more" pagination (a
  data-loading behavior change, not a design-system update) — both flagged
  as separate future asks, not forgotten.

### 7. Three live bugs found immediately after the V2.5 rollout shipped

- **Brand Portal tab missing for customers with no proposal**: the new
  nav-visibility check (`hasBrandPortalContent`) called `loadProposal` bare.
  For a customer with NO proposal doc at all, `firestore.rules`' customer-
  read clause dereferences `resource.data.status` against a null resource,
  which Firestore denies as `PERMISSION_DENIED` — `getDoc()` throws. Admin
  reads never hit this (`isAdmin()` short-circuits first), which is why it
  worked testing as admin but silently failed for a real customer — the
  whole `Promise.all` rejected uncaught and the tab never showed at all, no
  matter what brand content existed. `BrandPortalPage.jsx` already guarded
  against this exact throw; the new nav check didn't. Also extended the
  check to include branded product photos (previously skipped as "too
  expensive" — reconsidered: `CustomerLayout` mounts once per portal
  session, not once per page view, so this pays the same one-time cost
  `BrandPortalPage.jsx` already pays on every visit).
- **Proposal hero image showing as a fake "product"**: the leftover
  "Product Gallery" section had no rule excluding the proposal's own hero
  asset (or any asset already used inside a section) from the "not yet
  featured" list — Sun Life's own hero photo appeared a second time,
  mislabeled "Proposal hero / Product Photo · JPG". Same redundancy rule
  that already applied to products now also applies to assets.
- **Brand Assets rendered logo files as product photo tiles**: a
  transparent-background logo cropped into a big opaque grey square read as
  broken. Rewritten as a proper file list (small white thumbnail, filename,
  type/extension, download icon) instead of an image gallery — a logo is a
  downloadable asset, not a photo to browse.
- Smaller, same pass: `.mosaic-grid`'s gap color was the darker warm-grey
  hairline shade rather than the page's own beige — an incomplete last row
  (fewer items than columns) left the empty trailing cell showing solid
  grey instead of blending into the page.

### Also this cycle

- **Quote PDF grand total made opt-in** (checkbox, default off) — a quote's
  items commonly carry several price tiers, and the customer picks a subset
  rather than buying everything on the quote, so a single summed total
  didn't correspond to what a "still comparing prices" customer would
  actually order (owner feedback).
- **Quote pricing tiers auto-sort by quantity on blur** — previously stayed
  in whatever order they were typed.
- **Auto-reload once on a stale-chunk dynamic import failure** — a tab left
  open across a deploy still holds references to the OLD hashed chunk
  filenames; any lazy import then 404s ("Failed to fetch dynamically
  imported module"), surfaced live as a broken PDF export. Now listens for
  Vite's own `vite:preloadError` and reloads once (session-guarded against a
  reload loop on a genuine, persistent failure).
- **SU-07A's `[TEST] Eddie Live-Test Account 2` deleted** — the test
  customer record + linked login flagged since V8.3 as "safe to delete
  whenever the test account is retired." Done via a one-off `firebase-admin`
  script (not committed — pure data cleanup, no code change).

## Current Status — V8.4 CLOSED as of 2026-08-19

One session, same day as V8.3's own close — two substantial, unrelated
builds (the Sun Life Brand Portal end to end, and a WhatsApp
Personal/Business channel split for outreach) plus a real production bug
found and fixed along the way. Everything in this entry is local-commit
history that was pushed in batches at the owner's request (Netlify deploy
minutes are limited) — check `git log` for the actual push boundaries if
it matters which specific change was live when.

### The numbers

| | |
|---|---:|
| New pages/components | `src/customer/BrandPortalPage.jsx`, `src/customer/ProposalInviteCard.jsx`, `src/customerProposal.js`, `src/components/ProposalEditor.jsx` |
| Deleted (superseded) | `src/customer/BrandGalleryPage.jsx`, `src/customer/ProposalPage.jsx` (merged into BrandPortalPage.jsx); `src/customer/proposalContent.js` (Phase 0 scaffold, removed once live data replaced it); `src/components/CopyButton.jsx` (built for WeChat, deleted when WeChat quick-access was pulled) |
| New Firestore doc shape | `customers/{id}/proposal/current` — `hero_asset_id`, `tagline`, `briefing`, `sections[]` (each with `asset_ids: [{id, caption}]`, `product_refs: [{collection, id, caption, image_id?}]`) |
| New Firestore rule | `customers/{id}/proposal/{docId}` — admin full access, customer read limited to their own linked customer + `published` only (deployed separately by the owner, not part of `git push`) |
| New customer/supplier fields | `customers.contacts[].whatsapp_personal` / `.whatsapp_business`; `suppliers/{id}.website_url`, `.shop_1688_url`, `.product_1688_url`, `.taobao_shop_url`, `.taobao_product_url`, `.alibaba_shop_url`, `.alibaba_product_url` |
| New enum value | `'WhatsApp'` added to `CHANNELS`/`NO_API_CHANNELS` (domain/customer.js) — the interaction-log channel for a contact's older, unclassified `whatsapp` field |
| Real bugs found & fixed | 3 — see §3 below |

### 1. Sun Life Brand Portal — proposal presentation, built spec-first

Built from a full written spec (`Sun-Life-Proposal-Build-Spec.md`, reviewed
before any code) in six phases: hard-coded layout proof → data model +
`customerProposal.js` helpers → admin `ProposalEditor.jsx` → Firestore rule
(deployed by the owner) → live data → real Sun Life content, mapped by an
external AI tool (Manus) against an exported schema+content JSON.

Key decisions, for a fresh session to not re-litigate:
- **References, not copies** — `asset_ids`/`product_refs` point at existing
  `customers/{id}/assets` docs and `products`/`range_products` docs by id;
  the proposal doc never stores a `file_url` or product name directly. A
  downgraded/deleted asset or a retired product just silently drops out of
  the rendered page (spec §8) — no migration, no privacy break.
- **Product image priority** (found live, `resolveProductRefs` in
  `customerProposal.js`): a product card now prefers a photo tagged
  `branded_for_customer_id` for THIS customer over the product's generic
  `heroImage`. The old logic ignored branding entirely — verified against
  real data that "MagSafe Power Bank" in Sun Life's own proposal was
  showing a generic shot despite a Sun-Life-branded photo existing on the
  same product. Editor also gained a per-product photo picker for when
  more than one branded photo exists.
- **Per-item captions** (`asset_ids`/`product_refs` entries carry their own
  `caption`, capped at `CAPTION_MAX_LEN = 200`) — added after the owner
  asked to explain why each item is in a section. Caught a real CSS bug
  doing this: an unbroken test string (no spaces) overflowed its card
  instead of wrapping — fixed with `break-words`, verified in an isolated
  before/after Tailwind test page.
- **"Brand Portal" merge** (`BrandPortalPage.jsx` replaces the separate old
  "My Brand Gallery"/"My Proposal" pages) — always Proposal → Product
  Gallery → Brand Assets, in that order. Product Gallery is
  **leftover-only**: `all customer-branded products − products already in
  the published proposal`, one card per PRODUCT not per photo (branded
  photos deduped by `product_id`). No published proposal → gallery falls
  back to showing everything, its original role. Section/gallery grids use
  3 columns on desktop (not 4) — enough width for image+name+caption to
  read as curated rather than cramped; homepage's own Featured Products
  strip is unrelated and stays 4-column.
- **Homepage invite, rebuilt once for design-system compliance**
  (`ProposalInviteCard.jsx`) — first pass invented its own styling (icon
  circle, tinted background); owner caught it immediately ("do not
  hardcode Sun Life colours... reuse the Crystocraft design system").
  Rebuilt using only what's already established in this app: `.card`'s
  hairline border + flat corners, the Work Sans uppercase label treatment,
  the text-plus-arrow CTA already used by `PillarCard`. Fully data-driven
  by a `status` prop (`'proposal_ready' | 'collection_ready'`), zero
  customer-specific content. Also fixed a missing top-margin bug (sat
  flush against the hero image with no breathing room) after the owner
  flagged it from a live screenshot.
- **Self-serve AI-mapping round trip** — every earlier round of "get Manus
  to map products" went through Claude writing one-off admin scripts for
  export/validate/import. Moved into `ProposalEditor.jsx` itself: "Export
  for AI mapping" downloads the schema+content JSON directly; "Import
  mapped JSON" validates every reference against the live catalogue
  (exists, active, non-retired, no duplicates, caption length) before
  writing anything, and always lands as `draft` — if the proposal was
  already published, importing moves it back to draft automatically so
  nothing goes live unreviewed.
- **Hero image can now be removed**, and the editor tells the admin where
  it's actually stored (`Product Gallery`, not `Brand Assets` — a real
  point of confusion the owner ran into).

### 2. Draft Daily WhatsApp Personal/Business channel support

Also built from a full written spec, audited first. `customers.contacts[]`
gains two new optional fields (`whatsapp_personal`, `whatsapp_business`)
alongside the existing single `whatsapp` — which stays the neutral/
unclassified number, never silently relabeled as one or the other.
`marketing_contacts` deliberately NOT touched: it only ever had a single
scalar `phone` field (a phone-sourced lead's phone number IS its WhatsApp
number already — see `findOrCreateLeadByPhone`), so there was no real
distinction to add without inventing evidence that doesn't exist.

- Each Draft Daily row shows 0/1/2 WhatsApp chips depending on what's
  actually set — never guesses when both Personal and Business exist,
  never shows a dead button when nothing's set. Reuses the existing
  `wa.me/<number>` link pattern from `CustomerDetail.jsx` — no new
  link-building logic.
- New "Log WhatsApp outreach" action — manual and explicit only, mirrors
  the existing Email `logInteraction` call exactly. Opening a `wa.me` link
  never auto-logs anything; guarded against duplicate logs on repeat
  clicks. Same customer-only limitation Email logging already has
  (`marketing_contacts` has no Interaction Log to write to).
- `whatsapp`/`whatsapp_personal`/`whatsapp_business` are snapshotted onto
  the `outreach_drafts` doc at creation time (same posture as
  `customerName`/`customerEmail` — not a live join); `generateDrafts` is a
  server round-trip that only echoes back what the AI needed, so
  `handleGenerate` re-attaches these fields from the original candidate by
  id before persisting.
- **Customer Detail surfacing, corrected once**: first pass added a
  page-level "Quick Access" card (mirroring Supplier's own Quick Access
  row) showing only the PRIMARY contact's numbers — the owner tried it
  live and found it silently missing for a real customer whose primary
  contact simply didn't have `whatsapp_personal`/`business` set, even
  though a real number existed on the record. Reverted; WhatsApp
  Personal/Business links now live inline in EACH contact's own row in
  the Contacts section, right next to their existing email/phone/WhatsApp
  — grouped with the person they belong to, works for every contact, not
  just the primary one.

### 3. Supplier Workstation Phase 1 — Quick Access, PDF catalogues, no WeChat

Built from a full written spec. Adds `website_url` + one shop/product URL
pair each for 1688/Taobao/Alibaba to `suppliers/{id}`, validated as real
`http(s)` URLs on save (invalid values block save with an inline message,
never silently saved). `SupplierDetail.jsx` gets a compact "Quick Access"
chip row — one pill per populated+valid link, opens in a new tab, never a
dead button for an empty field — plus a chip that jumps to the existing
`SupplierCatalogs.jsx` upload/list component (already fully built; this
was a discoverability fix, not new upload plumbing).

**WeChat quick-access was built, then removed the same day.** The owner
asked how to actually generate a working "WeChat open link" — honest
answer: personal WeChat has no official, documented deep-link scheme for
opening a specific chat (unlike WhatsApp's `wa.me/<number>`, which Meta
officially supports). The few unofficial schemes people have found are
undocumented and break across app updates. Given that, the copy-ID
fallback wasn't wanted either once the owner heard the tradeoff, so the
whole WeChat section — form fields, detail-page chips, the shared
`CopyButton.jsx` component built for it — was removed rather than kept as
a UI built around a link most suppliers will never realistically have.
**Lesson for next time WeChat deep-linking comes up anywhere in this app:
don't build it without confirming a real, tested link first — see this
section and the identical reasoning that killed a customer-facing WeChat
button idea during the Brand Portal work above.**

**Known, not fixed**: `storage.rules`' `suppliers/{id}/{allPaths=**}`
block is `isAuth()` (any signed-in user), not admin-gated — flagged, not
silently left out. This is NOT supplier-specific; `isAuth()` is the
systemic pattern across ~18 Storage paths in this app. Tightening only
the suppliers path would be inconsistent; tightening all of them is a
separate, larger, cross-cutting decision outside this task's scope.
Firestore access (the actual document data) is correctly admin-only
either way.

### 4. Real bug: order contact override silently dropped on every read

Reported as "I picked a different contact for this order but it didn't
save, and the Proforma Invoice still shows the old one." The write path
(`ShipmentForm.jsx`'s `handleSave`) was saving `contact_id` correctly the
whole time — verified directly against the live order in question. The
bug was on READ: `normOrder()` in `shipping.js` builds a hand-whitelisted
object from the raw Firestore doc, and `contact_id` was never added to
that whitelist — so `getOrder()` silently stripped it on every load,
which reset the picker on reload (looked like the save didn't take) and
made both `ProformaInvoicePrint.jsx`/`SalesInvoicePrint.jsx`'s own
(already-correct) contact lookup always miss and fall back to the default
contact. One-line fix: add `contact_id` to `normOrder`'s whitelist — all
three symptoms shared this one read path. Also added the contact's phone
number to the PI/SI "Bill To" block while investigating — it had never
been printed at all, regardless of which contact was selected.

### 5. Customer Detail: every section now collapsible

The page had grown to a dozen-plus always-expanded cards. New shared
`Collapsible` wrapper (defined locally in `CustomerDetail.jsx`) applied to
every section except Sales Invoice History, which already had its own
working expand/collapse (lazy-loads ERP data on open). Open/closed state
persists per customer per section via `sessionStorage` for the session.
`CustomerBrandGallery.jsx` and `ProposalEditor.jsx` (separate components,
each rendering their own full card) got the same chevron-toggle treatment
locally, keeping their own header action buttons clickable either way.

---

## Current Status — V8.3 CLOSED as of 2026-08-19

One long continuous session — the biggest of the cycle so far. Two major
builds (a full customer-portal invitation/approval/password-setup system,
and a marketing-lead interaction-history audit + two-phase fix), a Credit
Note feature closed out, a full bug-fix pack across security/financial/
marketing/catalogue, a live production outage fixed same-day, and the
second occurrence of the self-heal incident (§ above) — which this cycle
finally closed for good by removing the mechanism entirely.

### The numbers

| | |
|---|---:|
| New pages | `CreditNotes.jsx`, `CreditNoteForm.jsx`, `CreditNotePrint.jsx`, `PortalInvitations.jsx`, `InvitationClaim.jsx`, `SetPassword.jsx` |
| New Netlify function types | first-ever Node Lambda function (`netlify/functions/portal-invite.js`) alongside the existing Deno edge functions — needed for the Firebase Admin SDK |
| New Firestore collections | `credit_notes`, `portal_invitations` |
| New Postgres tables | `app_credit_note` (+ `cn_seq`, `allocate_credit_note`, `void_credit_note`) |
| New npm dependency | `firebase-admin` (server-side only; `jose` pinned to `5.9.6` via `overrides` — v6 broke it, see §2) |
| Real production incidents found & fixed | 6 — see §1–§6 below |

### 1. SU-07A — customer portal invitation, approval, password-setup

Replaced immediate-password self-registration with: invitation link (or
self-submitted "Request account", no password field) → admin approval →
secure Firebase password-setup email → customer sets their own password →
signs in. Full design writeup and architecture rationale in the commit
history (`netlify/functions/portal-invite.js`'s own header is the best
single reference).

Key decisions, for a fresh session to not re-litigate:
- **One Node Lambda function, not a Deno edge function** — the only
  exception to this app's "everything is `netlify/edge-functions/`"
  pattern. Firebase Admin SDK (create an Auth user with no password,
  generate real password-reset action-code links) needs Node APIs the
  Deno edge runtime can't provide. Everything else about this feature
  (Firestore writes, Resend emails) stays consistent with the rest of the
  app's conventions.
- **`portal_invitations/{id}`** is the one lifecycle for BOTH an
  admin-created invitation and a self-submitted "Request account" —
  distinguished only by `source: 'admin' | 'self'`. A self-submitted
  request starts life already at `status:'claimed'` (no separate
  claim-email round trip — the applicant is submitting live) with
  `customer_id: null`; an admin must link a real `customers/{id}` before
  approving (the same requirement doubles as "correct the customer link
  before approval" for admin-created invitations too).
- **Raw invitation-claim tokens are never stored** — only a SHA-256 hash
  (`token_hash`). Password setup itself uses Firebase's own
  `generatePasswordResetLink`/`verifyPasswordResetCode`/
  `confirmPasswordReset` end to end, not a homegrown token.
- **`AccountEdit.jsx`'s existing "Approve" button had to be made
  invitation-aware** — it's the page admins actually use day to day
  (richer than the new `PortalInvitations.jsx` tab: handles pricing,
  customer linking, discount %). Approving an invitation-created account
  through the OLD path (just flip status + send the old generic
  "account_approved" email) left the customer with an account that
  structurally cannot sign in — found live, `eddiecychou@icloud.com` hit
  it directly. `handleApprove()` now checks `u.invitation_id` and routes
  through the new secure flow when present; old-style accounts are
  unaffected.
- **Live incident: `generatePasswordResetLink`'s `handleCodeInApp` does
  NOT make the link skip Firebase's own hosted action-handler page**,
  contrary to what the docs imply — confirmed by the owner watching it
  happen (URL bar showed `crystocraft-costing.firebaseapp.com/__/auth/
  action` throughout; Firebase's own generic blue-button UI ran the
  actual password reset, then its own "Continue" link went to our
  `continueUrl` with the `oobCode` already consumed, producing "This link
  is missing information" on our page). Fixed by never sending the raw
  Firebase link — extract just the `oobCode` and build our own URL
  directly against `portal.crystocraft.com/portal/set-password`.
  `verifyPasswordResetCode`/`confirmPasswordReset` only need the auth
  instance + that raw code, nothing else from Firebase's URL shape. This
  is the pattern to reuse for ANY future Firebase Admin SDK action-code
  link — never trust `handleCodeInApp` to skip the hosted handler.
- **Email sender/branding**: the new templates originally used
  `MAIL_PERSONAL_FROM` (`eddie@crystocraft.com`, Daily Drafts' personal-
  note sender) and plain unstyled HTML — both wrong for a system email.
  Fixed to `MAIL_FROM` (`noreply@crystocraft.com`) and the exact same
  branded shell (`send-email.js`'s `shell()`/`p()`/`btn()` helpers,
  duplicated byte-identical into the Node function since it can't share
  Deno-runtime code).
- Confirmed working end to end live, including the branding/redirect
  fixes, via a real click-through by the owner (not just this assistant's
  own synthetic-data tests).

### 2. Live outage: `firebase-admin` + Netlify's Node bundler

`firebase-admin@14`'s dependency tree pulls in `jwks-rsa`, which does a
CommonJS `require('jose')` — but the resolved `jose@6.2.9` ships ESM-only
(dropped its CJS build entirely), so EVERY invocation of
`/api/portal-invite` 502'd with `ERR_REQUIRE_ESM` from the moment it first
deployed. Invisible to this session's own pre-deploy smoke tests, which
ran the function's ESM entry point directly via `import()` — never through
Netlify's actual Lambda bundler, the one thing that turned the transitive
`require()` chain into a hard crash. Fixed by pinning `jose` to `5.9.6`
(still ships a `require` export condition; this app's own edge functions
already use that exact version successfully elsewhere) via npm
`overrides`. **Lesson for next time a Node function gets added: a
synthetic in-process test is not proof it will survive Netlify's actual
bundler — curl the live deployed endpoint before declaring victory.**

### 3. SU-08 — marketing-lead interaction-history audit + two-phase fix

A structured, read-only audit first (no code changes) found interaction
history split across four incompatible shapes with no shared schema, and
confirmed the user's own suspicion was right: viewing WhatsApp threads
under Marketing Leads, or adding a lead to Customers, does NOT mean
history survives conversion.

**Phase 1** (5 fixes, approved individually): idempotent bounce/complaint
Interaction Log writes (deterministic doc id + Firestore precondition —
the previous version duplicated an entry on every webhook retry); a new
`personId` field on `outreach_drafts` that follows a person through
lead→customer conversion instead of staying pinned to the old id; a
`complained` badge (was written by `resend-webhook.js` since day one but
never rendered anywhere); campaign sends now tag `customer_id` too, not
just `mc_id`, so a bounce against an already-linked customer reaches the
customer-side handling.

**Phase 2** (plan approved separately, live-data-checked before touching
anything — confirmed the Phase 1 move-based approach had never actually
run against a real record, so nothing needed reconciling): replaced
copy-then-delete of a lead's `whatsapp_threads` with an explicit
reference instead — `customers/{id}.linked_marketing_contact_ids` (array,
`arrayUnion`), never touching the original `marketing_contacts/{id}/
whatsapp_threads` at all (avoids fragmenting any future re-import for the
same lead, which has no awareness of the link). `CustomerDetail.jsx`'s
WhatsApp card merges in each linked contact's threads, deduped by thread
id, labeled "via linked lead," read-only. `app_notes` migration is now a
deterministic-id, transaction-guarded, retry-safe one-time copy; the live
field stays reachable via the new reference too, not just a frozen
snapshot. Tested via a synthetic throwaway lead/customer pair, run twice
to prove idempotency, torn down after.

### 4. Second self-heal incident — see the Incident section above

Documented in full in its own permanent section right after "Working
across two Macs" (kept separate from this cycle summary since it's a
must-read-first warning, not just cycle history). Short version: the
mitigation added after the FIRST occurrence (2026-08-12, closed in V8.2)
was not sufficient; the self-heal effect was removed entirely rather than
patched again.

### 5. Credit Note feature — Phase C closed

Finished the invoice/credit-note work: Postgres `cn_seq` (a single
never-resetting sequence, seeded to start at exactly 600/26 per Cindy's
instruction — unlike SI/SO/PU which reset yearly) + `app_credit_note` +
`allocate_credit_note`/`void_credit_note`; the `/api/credit-note` edge
function; `CreditNotes.jsx`/`CreditNoteForm.jsx`/`CreditNotePrint.jsx`
(over-credit warnings are warn-only per Cindy — "do not block, just
warn"); `firestore.rules`/nav/routes wired in; the old, never-used-in-
production Phase B `SalesReturn*` files deleted outright (confirmed safe
with the owner first).

### 6. Bug-fix pack (Groups A–D) + a live deploy break

A full pass across security/data-isolation, financial/inventory
integrity, marketing workflow, and catalogue/UX — `erp_code_shared` on
customer creation, the open `/api/download-image` proxy, over-broad
`settings/` reads, unauthenticated credential-holding edge functions
(A-group); quote status vocabulary + PDF totals, SO number allocation
duplicate-orders, retryable stock imports, draft-orders-showing-as-
confirmed in the portal, freight currency normalization (B-group); Daily
Draft bulk-vs-individual rewrite, WhatsApp summary reload mapping,
campaign image upload storage-rules mismatch, bounce events not
connected to the interaction log (C-group, this is what led into the
full SU-08 audit above); crystal mix persistence, the product image
carousel (D-group). Also: a Sunlife-specific bug (their own Brand Gallery
images were hidden from the quote line picker because it defaulted to a
category empty for them specifically) and a "last synced" indicator for
the weekly email sync the owner explicitly remembered asking about.

Mid-pack, a real production outage: `netlify/edge-functions/_auth.js` had
no default-exported handler (a shared helper file, not meant to be its
own function) — Netlify's bundler auto-scans every top-level `.js` file
in that directory regardless of routing config and requires each to
export a valid handler, so this broke the ENTIRE deploy, blocking every
other same-day fix from ever going live. Fixed by moving shared helpers
into `netlify/edge-functions/lib/` (a subdirectory isn't auto-scanned) —
this is now the established pattern (`lib/auth.js`, `lib/resendTags.js`).

Also this section: a real Resend 422 ("Tags should only contain ASCII
letters, numbers, underscores, or dashes") traced to `marketing_contacts`
doc ids literally being the contact's own email address — fixed with a
shared `lib/resendTags.js` normalizer (base64url-encodes the id so
`resend-webhook.js` can still decode it back for correlation — the FIRST
attempt normalized lossily and silently broke every delivered/opened/
bounced webhook correlation for every send in between, caught and fixed
same session). WhatsApp attachments (images/audio/video) now preview/play
inline instead of showing as a bare download link, via a shared
`WhatsAppAttachment.jsx` component.

---

## Where V8.4 starts

- **The self-heal removal (§4) trades a rare inconvenience for safety on
  purpose** — a genuinely orphaned Auth account (no matching
  `users/{uid}` doc) now just sits on `PendingScreen` forever until a
  human notices and creates the doc by hand. Worth watching whether this
  actually happens in practice; if it does, the right fix is a passive
  admin-visible flag, never another automatic write.
- **SU-07A's `[TEST] Eddie Live-Test Account 2` customer record is still
  live**, deliberately left in place (owner: "just leave it for now") —
  it's the linked customer for the owner's own `eddiecychou@icloud.com`
  test login. Safe to delete whenever that test account is retired.
- **SU-08's Phase 2 explicitly did not build a merged interaction
  timeline** — WhatsApp is the only place linked-lead content is merged
  in; notes stay a one-time Interaction Log snapshot plus a raw
  cross-reference, not a UI panel. If a real need for one shows up,
  that's a new, separate piece of work.
- **The `netlify/functions/` vs `netlify/edge-functions/` split is now
  real, not hypothetical** — if another feature ever needs the Admin SDK
  (or any other Node-only package), it goes in `netlify/functions/` and
  MUST be curl-tested against the live deployed endpoint before being
  trusted, per §2's lesson.
- Google login/OAuth was explicitly deferred out of SU-07A — evaluate
  separately once the password-based flow has been live a while.
- Everything still open from earlier cycles' own "Where VX.X starts"
  entries that didn't get picked up remains open: real retrieval for the
  email "Discover more" chat (still facet-matching, not embeddings), and
  the Physical Design Workbench's paused workstreams 3 and 5.

---

## Current Status — V8.2 CLOSED as of 2026-08-13

27 commits, one long continuous session, deployed and used live by the
owner throughout — WhatsApp correspondence (Business and Personal both)
went from "discussed, not built" in the old "Where V8.2 starts" stub
below to fully ingested, transcribed, and feeding Daily Drafts by the
end of it. Also closed: the customer-tag cleanup flagged at the start
of the session, and a genuinely serious production incident found and
fixed mid-cycle.

### The numbers

| | |
|---|---:|
| Commits | 27 |
| New edge functions | `suggest-tag-merges.js`, `transcribe-whatsapp-audio.js`, `refresh-whatsapp-summary.js` |
| New Firestore subcollections | `customers/{id}/whatsapp_threads`, `marketing_contacts/{id}/whatsapp_threads` |
| New Firestore field | `customers/{id}.whatsapp_summary` (DeepSeek draft, generated on demand, feeds Daily Drafts) |
| New local modules | `domain/whatsappImport.js`, `domain/phoneCountry.js`, `whatsappSummaryApi.js`, `tagApi.js` |
| New pages | `TagManager.jsx`, `WhatsAppImport.jsx` |
| Real production bugs found & fixed | 9 — see §3, §4, §5, §6 below |

### 1. Tag cleanup + channel drift

`CustomerForm.jsx`'s custom-tag pile had accumulated for years with no
vocabulary control (`distributor`/`Distributor`/`jes active customer`
as separate tags). New `TagManager.jsx`: every tag in use with counts,
an AI merge-suggestion pass (DeepSeek proposes groups + a canonical
spelling, admin reviews before anything's applied), manual
rename/delete-everywhere for the rest. Live-verified against the real
69-tag pile.

Separately found: three hardcoded copies of the channel list
(`CustomerForm.jsx`, `EnquiryForm.jsx`, `CustomerDetail.jsx`) had
drifted apart — WeChat was missing from Log Interaction, and
`EnquiryForm.jsx` used "WhatsApp" where the canonical list uses
"WhatsApp Business". Unified to one source; the three channels with no
API integration (WhatsApp Business, Personal WhatsApp, WeChat) now
carry a "manual" label everywhere they're picked. A real, pre-existing
interaction record using the old bare "WhatsApp" value would have
silently gone blank on next save under the unified list — caught in
verification, fixed by surfacing a legacy value as its own option
instead of dropping it.

### 2. Retail — a real design arc, not a straight line

Started as "split customers into Retail and Wholesale" (a full second
field, mirroring Customer Type). Built, live-verified, shipped. Then
the owner's own correction arrived the same day: Wholesale wasn't a
real distinction worth tracking — most customers are trade by default,
only the retail minority needs marking, and forcing a Wholesale label
onto everyone else was noise. Reverted to a single `Retail Customer`
tag (not "Retail" — the existing Industry picklist already used that
string for a different fact, a customer's own industry being retail).

That tag then moved twice more: first the fixed Industry/Client
Type/Order Profile/Geography picklist it briefly lived in got replaced
entirely with free-typed autocomplete (Mailchimp-style — the picklist
itself was "very difficult to choose", and Geography duplicated the
Country field already on the form), with Retail Customer pulled out
into its own CRM-section tile, styled like Customer Type but
deliberately NOT mutually exclusive with it (a trade-bucket customer,
e.g. shared ERP code C13, can also buy cash/retail sometimes). Then,
after that shipped, the owner flagged that Dashboard/Customers still
showed it as a separate pink "only" toggle below the Customer Type
row — moved into the same row, same styling, relabeled from "Retail
Customer only" to "Retail Customer", same non-exclusive filtering
underneath.

Auto-suggested (not auto-locked) from two real sources: Source =
Website on a new customer, and a Marketing Contact promoted whose
audience is retail/website — never for the C13-style cash/FPS/PayPal
walk-in case, which is exactly why it had to stay a plain, manually
removable tag rather than a locked classification.

### 3. A real production incident: the self-heal race

Mid-session, this assistant's own repeated sandbox sign-ins triggered
a pre-existing bug in `App.jsx`'s "self-heal" effect (creates a
pending-customer profile doc for a signed-in Auth user with no
`users/{uid}` doc, so an orphaned account isn't invisible to admins) —
it fired against the owner's real ADMIN account and silently
overwrote it to `role:'customer', status:'pending'`. Root cause:
`useProfile`'s live `onSnapshot` briefly reported the doc as missing
(most likely a permission/auth-token-attachment race on a freshly
authenticated session with no local cache), which was enough to
trigger the effect and clobber a doc that genuinely existed the whole
time. The owner fixed the live data by hand in Firestore; the code fix
(shipped same day, alone, ahead of everything else in flight) never
trusts the live subscription's "missing" signal for something this
destructive again — waits 1.5s, then re-confirms directly against the
server with `getDocFromServer`, and only writes if that fresh read
ALSO says the doc doesn't exist. Confirmed stable for the rest of the
session afterward.

Worth remembering: this assistant's sandboxed browser and the owner's
real Chrome are separate sessions, but they share the same production
Firestore — a bug triggered in one is a bug against real data in both.

### 4. WhatsApp import, end to end

No API access to either WhatsApp Business or Personal WhatsApp (the
old "Where V8.2 starts" stub below was right about that) — built
entirely around the owner's manual "Export Chat" .zip files instead.
`domain/whatsappImport.js` parses the real export format (confirmed
against several real exports: D/M/YYYY H:MM:SS with 上午/下午 markers,
multi-line continuations, `<附件：filename>` attachments, a stray
Unicode LRM the parser now strips), uploads media to Storage, and
writes one Firestore doc per conversation — customers/ for a real
relationship, or `marketing_contacts/` as a "Save as Lead" for a
number that messaged in but never converted (auto-detected from the
contact showing up as a bare phone number rather than a saved name,
itself found to need stripping iOS's invisible bidi-control characters
before the phone-number regex would match).

Real bugs found building this, not after:
- **Duplicate contact ids** — a customer merged from a pre-`contacts[]`
  legacy record twice ended up with two different real people both
  carrying the literal id `"legacy"`; the Log Interaction "With" picker
  could then only ever resolve to whichever one came first, no matter
  which name was clicked. Fixed with a dedupe pass on every read/write/
  merge path, self-healing already-affected customers on next load.
- **Re-import safety** — re-importing an ongoing chat (WhatsApp always
  exports the FULL history, never just what's new) originally
  overwrote the whole thread doc, silently wiping any Deepgram
  transcript already generated. Now carries transcripts and Storage
  URLs forward by matching on attachment filename, and skips
  re-uploading unchanged media.
- A duplicate-import warning (message count + date, non-blocking) so
  re-importing the same file isn't a silent surprise either way.

### 5. Deepgram transcription — the language reality check

The owner got a Deepgram account specifically for this (prior
experience from another project). First real attempt, on genuine
Cantonese audio, came back "no speech detected" — `nova-2 +
detect_language=true` doesn't cover Cantonese at all. Confirmed against
Deepgram's own docs and switched to explicit `nova-3 + language=zh-HK`
— which then failed the opposite way on a genuinely English-speaking
contact (Joe Feder). Checked Deepgram's docs again: Cantonese isn't in
`detect_language`'s supported list AT ALL, even on nova-3 — there is no
single setting, and no auto-detect, that serves both a Cantonese-heavy
customer and a real English one. Landed on a per-message language
picker (Cantonese/English/Mandarin) instead, and dropped the bulk
"transcribe all" the owner had asked for a language toggle over —
their own call: a thread can have hundreds of voice notes (one real
customer had 326), and bulk-transcribing all of them in one guessed
language would waste real cost on whichever ones guessed wrong. Also
fixed: the Transcribe button used to disappear after one attempt even
if the result was wrong (no way to retry) — now always offered,
relabeled "Re-transcribe" once a transcript exists.

### 6. Wiring WhatsApp into Daily Drafts

Owner asked directly whether uploading everything meant Daily Drafts
would use it — it didn't yet. Mirrors the `email_summary` pattern
exactly (an on-demand DeepSeek summary cached on the customer doc,
read cheaply by the fit-scoring/personalization prompts) rather than
re-rendering raw threads on every batch run. A bulk "Generate WhatsApp
Summaries" scan/generate action follows the same logic the owner
pushed back on for tags earlier in the cycle: catches anyone whose
message count has grown since their last summary, not just the ones
with zero.

Found while building the bulk pass: a single very long-running thread
(548 messages, 10+ months) could alone exceed the render budget, and
the whole-block-over-budget check dropped it entirely rather than
shortening it — the summary request went out with nothing to
summarize and failed with a misleading "nothing imported" error. Fixed
to truncate within an oversized thread (keeping the most recent
messages) instead of dropping it.

### 7. Daily Drafts polish

Three owner-driven refinements to the existing per-draft "discuss with
AI" chat: it doesn't see or edit any draft but the one it's attached
to, but a "can you send this to all the threads?" question got a
"sure, I'll add it" reply that read like it had — now the model is
told to say plainly it only touched the one email. A genuine bulk
rewrite followed (same underlying call, looped sequentially over every
pending draft with one shared instruction) for exactly that repeated-
correction case. And reviewing a Lead draft now has an "Add to
Customers" action right there — promote to a new customer, or add as
an extra contact on an existing one — so a real prospect can be
filed into the CRM properly without leaving the review screen.

### 8. Also this cycle

Two mobile-only layout bugs (the customer-detail header and the
Customers-list header both squeezed/overflowed three action buttons
alongside a long or CJK title on a narrow screen — both now stack
instead of forcing one row) and getting Resend's click/open tracking
domain actually configured (a dashboard-level setting, disabled by
default, unrelated to any app code — the engagement badges on the
Daily Drafts Sent list were stuck on Delivered-only until this was
set up).

---

## Where V8.3 starts

WhatsApp ingestion is real now, but only for what's already been
manually exported — nothing here changes that constraint yet:

- **Bulk export is still the owner's own manual step**, one zip per
  conversation, no way around it without real API access to either
  WhatsApp surface. If that ever changes (the WhatsApp Business
  Platform migration mentioned in earlier sessions), the import
  pipeline this cycle built would need a live-sync counterpart rather
  than a one-off upload page.
- **WhatsApp summaries only feed Daily Drafts once generated at least
  once per customer** — the bulk scan (§6 above) closes most of that
  gap, but it's still an admin action, not automatic. Worth watching
  whether that's enough in practice or wants a "generate on import"
  step.
- **The self-heal fix (§3) is a mitigation, not a structural
  guarantee** — it makes the specific race far less likely, not
  provably impossible. Worth a periodic real check that
  `eddie@uart.com.hk`'s `role` is still `admin` until more confidence
  builds up, and worth considering whether the self-heal effect should
  exist at all versus a passive "no profile — contact support" screen
  that never writes anything.
- **Voice-note transcription cost is real and untracked** — no
  visibility yet into how much Deepgram usage this is actually
  generating across customers; worth a look once there's been real
  volume through it.
- Everything still open from V8.1's own "Where V8.2 starts" entry
  below that didn't get picked up this cycle remains open: real
  retrieval for the email "Discover more" chat (still the cheap
  facet-matching stand-in, not embeddings), the customer portal
  homepage Featured Products admin flow (owner-confirmed working,
  never click-tested by this assistant), and the Physical Design
  Workbench's paused workstreams 3 and 5.

---

## Current Status — V8.1 CLOSED as of 2026-08-12

27 commits, one long continuous session, deployed and click-tested live
by the owner throughout (not just at the end) — the email-archive
project flagged since V7.23 and carried forward, unbuilt, through every
cycle since (see the old "Where V8.1 starts" entry, now superseded
below). Owner's own summary: "it is working great."

### The numbers

| | |
|---|---:|
| Commits | 27 |
| New edge functions | `refresh-email-summary.js`, `discuss-customer-email.js`, `route-email-question.js`, `compose-email-answer.js` |
| Retired edge function | `wp-blog-search.js` (Daily Drafts — unrelated small fix, see §1) |
| New Firestore rule | `customers/{id}/email_threads` subcollection, admin-only |
| New Firestore field | `customers/{id}.email_summary` (DeepSeek draft, generated on demand) |
| New local scripts | `email-spike/` (Phase 1 spike), `email-sync/` (`sync.py`, `archive_import.py`, `common.py`, `reset.py`) |
| New local automation | weekly full re-scan, `launchd` job (`~/Library/LaunchAgents/com.crystocraft.email-rescan.plist`, not in git) |
| Emails ingested | ~1,265 live IMAP (eddie@uart.com.hk, 90-day backfill) + full historical PST/mbox archive (see §3) |
| Real production bugs found & fixed | 9 — see §1, §3, §6, §7 below |

### 1. Warm-up fixes, before the email project started

Small, unrelated bugs cleared first: Daily Drafts' WordPress blog-link
search retired in favor of manual paste (the WP host was 503ing, and the
owner just wanted copy/paste); the Swatch Library's real "slow +
intermittent 401" cause found and fixed (the Fly.io render service
dropped HTTP Basic auth for a signed session cookie the same day, and the
Netlify proxy was never updated — nothing to do with mobile networks,
the original hypothesis); the customer invoice logo's stretch fix
(verified correct in every environment available here, but see V8.2's
open items — the owner still sees it stretched on-device); the Marketing
page's tab bar overflowing off-screen on mobile portrait.

### 2. Phase 1 — proof-of-concept spike

Real IMAP connection to `eddie@uart.com.hk`, five named customers,
deterministic envelope parse, then DeepSeek summary + Q&A over the raw
threads — no Firestore, no UI, `email-spike/`. Owner review (the actual
gate the whole project hinged on): facts checked clean against the raw
threads, no hallucination, correctly kept unrelated threads for the same
customer separate rather than merging them. Passed — Phase 2 authorized.

### 3. Phase 2 — the live pipeline

`email-sync/sync.py` (live IMAP, UID-based incremental) and
`email-sync/archive_import.py` (the historical PST/mbox backfill) share
one matching/threading/upsert implementation (`common.py`) so a thread
started in the archive and continued in live mail becomes one Firestore
doc either way. Customer matching: exact `customers.contacts[]` email, or
company-domain fallback — with freemail domains (gmail.com, hotmail.com,
etc.) explicitly excluded from the domain fallback after a real bug where
one customer's Gmail-using contact pulled in every unrelated Gmail sender
in the mailbox as a false match (225 polluted thread docs found and wiped
before anything was built on top of the data).

The historical backfill itself: `eddie.pst` (38GB) + `sales.pst` (32GB,
including a hand-organized `CUSTOMER/` folder tree — Widdop alone had
4,628 messages filed there) + 5 Apple Mail `.mbox` exports (~8GB, 2025
mail), read via `libpff-python` (pip-installable through Xcode Command
Line Tools — no Homebrew/`readpst` needed) and stdlib `mailbox`. Two real
bugs surfaced only at this volume and fixed without losing progress
(per-folder/per-file checkpointing in `archive_state.json`): a charset
label (`unknown-8bit`) that isn't a real Python codec, and `pypff`
raising a real exception (not returning `None`) for a message with
corrupt internal PST data. End state: Widdop alone reached 786 ingested
thread docs.

`refresh-email-summary.js`/`discuss-customer-email.js` hold no Firestore
access of their own — the browser already has it (admin, via the SDK) and
sends rendered thread text; these two only hold the `DEEPSEEK_API_KEY`
secret, same split every other AI feature in this app already uses.

### 4. Weekly full re-scan

`--rescan` on both scripts ignores existing checkpoints so a customer
added to Firestore *after* their history was already scanned still gets
matched retroactively (the owner's own catch: normal incremental runs
only ever look at new/unscanned mail, so a newly added customer's older
history would otherwise never be revisited). Wired to a local `launchd`
job, Sunday 3am — a real constraint of local scheduling, not a cloud job:
it only fires if this Mac is actually awake at that time.

### 5. Wired into Daily Drafts

Per the explicit sequencing carried forward from the original plan
("first prove the summary/chat, only then wire Daily Drafts") — now
unblocked, since the owner used and confirmed both. `email_summary`
(when present) now outranks the CRM notes free-text field in both
fit-scoring and the personalization prompt. Building this surfaced an
unrelated, real bug: `marketing_contacts` could **mathematically never**
appear as a Daily Drafts candidate — 108 never-contacted customers
already exceeded the 60-candidate cap, and a stable sort with customers
concatenated first meant every tie resolved in customers' favor
regardless of how many of the 1,058 eligible contacts existed. Fixed with
a random tiebreaker.

### 6. The "Discover more" chat's retrieval strategy — a real design arc

This is the part that got iterated the most, live, against the owner's
own real questions — worth understanding the sequence, not just the end
state, since each layer exists because a specific real question broke
the one before it:

1. **No cap at all** → a 786-thread customer's full history became a
   multi-megabyte request body, failing as an opaque "DeepSeek did not
   return a usable reply."
2. **Recency cap** (most-recent N chars) → fixed the size problem, broke
   "what's the earliest order" — that data was never sent at all.
3. **Recent + oldest-on-file split** → both directions covered, but a
   *person*-specific question ("when did I last contact Stephen") has no
   year to route on and still missed the middle of the history.
4. **Year-routing** (`route-email-question.js`, a cheap DeepSeek call over
   a compact year→count index, never real content) → answers "what
   happened in 2020"-shaped questions directly.
5. **Local keyword/name search** (no API call — content words extracted
   from the question, matched against participants/subject/body) →
   catches person/topic questions the year-router can't. Immediately hit
   its own bugs: the customer's own name (~100% of threads by
   construction) drowned out the real year-router; a genuinely frequent
   but real contact (47.6% of threads) got caught by the same
   too-aggressive frequency filter meant only for the company name.
   Tuned the cutoff (0.4 → 0.75) and broadened the stopword list once
   these were found live.
6. **Map-reduce over facets** (owner's own suggestion) — the real fix,
   not just another tuning pass: one combined ranking could still let a
   frequent keyword (Karen) crowd out a rarer one (Diane) sharing the same
   budget, and "earliest" could still lose to a pile of equal-scoring
   recent hits. Now each facet (each surviving keyword, plus the routed
   year range) gets the FULL context budget and its own parallel DeepSeek
   call; `compose-email-answer.js` merges the short partial answers
   (never raw thread text) into one reply.
7. **Order/PO code extraction** — the keyword regex was letters-only, so
   `PO50081`/`SP505`/a bare order number like `56909` were silently
   dropped despite being exactly the identifiers real questions use.
8. **Permission to ask for clarification** — genuinely ambiguous questions
   (could mean two different orders/timeframes) now get a clarifying
   question back instead of a confident guess, in both the per-facet
   answer and the reduce step. No new plumbing needed — the chat was
   already multi-turn.

Also found and fixed along the way: a deterministic (not transient)
empty-response failure once thread content plus growing conversation
history crossed some real size threshold — fixed with progressively
smaller retry variants (drop history, then halve the content) rather
than blindly retrying an identical oversized prompt.

### 7. `resend-webhook.js` — a separate, unrelated production bug

Found because the owner happened to check Resend's dashboard: every
webhook delivery had been failing since it shipped. Root cause was
layered and took several real fixes to fully resolve: `RESEND_WEBHOOK_SECRET`
had never been set; `FIREBASE_CLIENT_EMAIL`/`FIREBASE_PRIVATE_KEY` (a
service-account pair shared with `subscribe.js`/`unsubscribe.js` — see
V8.2's open items) had *also* never been set, at all, despite being
required since this shipped; the env vars were initially set as Netlify
"secret" variables, which are invisible to Edge Functions specifically (a
platform boundary, not a bug); and once all the config was actually
correct, a real code bug remained — Resend echoes `tags` back as a plain
object in the webhook payload, not the array shape used when *specifying*
tags on send, so every delivery threw an uncaught `TypeError` before ever
reaching the handler's own error handling. Engagement badges (Delivered/
Opened/Clicked/Bounced) now populate correctly; Bounced was also found
rendering in the same green "success" color as the other three once it
actually started lighting up — fixed to red.

---

## Current Status — V8.0 CLOSED as of 2026-08-11

Commit `d6abec8` (1 commit, substantial), deployed and manually
click-tested live by the owner — the first time in this whole Daily
Drafts arc that happened, not just parse-checked by this assistant.
One thread: **Daily Drafts stopped being product-only**. Note this is
NOT the email-archive/inbox-ingestion project the previous session's
"Where V8.0 starts" stub described — the owner redirected mid-session to
a different, real gap (see §1 below) before that project ever started.
The email-archive plan carries forward unchanged into "Where V8.1
starts" below.

### The numbers

| | |
|---|---:|
| Commits | 1 |
| New edge function | `draft-outreach-topic.js` |
| Reworked edge function | `generate-outreach-drafts.js` — product-shaped drafting → topic-shaped personalization |
| New Firestore rule | top-level `{path=**}/enquiries` wildcard (collection-group read) |
| New Firestore index | single-field exemption, `enquiries.product_interest`, Collection group + Arrays scope |
| New Storage rule | `daily_draft_images/` |
| Bug found in passing | `campaign_images/` has no Storage rule at all — flagged as a separate task, not fixed here |

### 1. Compose any topic, refine once, before targeting anyone

The gap: the tool only knew how to introduce a product. The owner wanted
"news and update," "invite to the portal," anything — and wanted to
perfect the pitch ONCE before it fans out to 10-20 people, not fix the
same mistake in up to 20 separate drafts afterward. Split the page into
two phases:

- **Compose** — free-text topic → `draft-outreach-topic.js` (deliberately
  the simplest new piece: one DeepSeek call, no candidates) → refine with
  the SAME `discuss-outreach-draft.js` chat already built for per-draft
  editing, reused unchanged (`customerContext: ''` since no recipient is
  picked yet). Images can be uploaded directly now (new
  `daily_draft_images/` Storage path) instead of only pulled from a
  product's gallery; a product can still optionally be linked just to
  unlock its photos. Blog links can be searched or pasted manually.
- **Target & Generate** — the whole existing candidate pipeline
  (contacts merge, all-CRM-statuses pool, cooldowns, `blockOutreachUntil`,
  `historicalHints`, `targetingNote`) is unchanged. What changed is what
  feeds the per-candidate step: `generate-outreach-drafts.js` now
  **personalizes an owner-approved message** rather than drafting from
  scratch against a product — same JSON-mode call shape, different job.

### 2. Real de-duplication against the CRM Interaction Log, not just this app's memory

The owner's own catch, mid-session: "I will not want to keep sending
invite to someone which I email them before." The existing cooldown only
ever checked `outreach_drafts` this app itself had sent — it had no idea
about interactions logged manually, or anything predating this feature.
The Interaction Log (`customers/{id}/enquiries`) is the real, complete
history, and the owner already logs portal invites there by hand.

- Every send/reply now tags `product_interest` with the topic/product
  label — the field already existed in the enquiry schema, just never
  populated by this feature.
- Before targeting, a `collectionGroup('enquiries')` query checks every
  customer's log at once for a prior entry on this exact topic. Excluded
  by default; a new **"Include people already contacted"** checkbox keeps
  them in the pool but tells the personalization prompt to write a
  reminder/follow-up, not repeat the pitch — the "if I do, it should be a
  reminder" half of the owner's ask.
- This needed real Firebase-console setup, and it took three attempts to
  get right, worth recording precisely since it'll recur the next time a
  collection-group query gets added anywhere in this app:
  1. `firestore.rules` needed a new top-level `{path=**}/enquiries` rule
     — the existing nested `customers/{id}/enquiries` rule does not
     authorize a collection-group query at all.
  2. Firestore's **manual composite-index UI actively refuses** a
     single-field array-contains + collection-group combination
     ("this index is not necessary, configure using single field index
     controls") — composite index creation is the wrong tool for this
     shape of query.
  3. The actual fix lives under Firestore → Indexes → **Automatic →
     Exemptions → Add exemption**: Collection ID `enquiries`, Field Path
     `product_interest`, Collection Group Scope → **Arrays** enabled.
     Triggering the real query once and using the auto-generated link
     in the error message (or in the browser console) pre-fills this
     correctly and is far more reliable than configuring it by hand.

### Manual setup this cycle needed (owner-side, not code)

- Firestore rules republished (the new `enquiries` collection-group rule).
- Storage rules republished (`daily_draft_images/`).
- The single-field exemption above (Firestore console, Automatic indexing tab).
- All three done live by the owner this session, then verified working
  end to end on real data (20 real personalized portal-invite drafts,
  correct photos/link, "Already in Contact" working) — genuinely
  click-tested, not just deployed-and-assumed.

### Open — not verified

- One live 500 on `draft-outreach-topic.js` during testing that did not
  reproduce on retry and left no trace in the real-time function log —
  most likely a cold start on the freshly-deployed function or a
  transient DeepSeek API blip (the function's own retry loop covers one
  retry, not an indefinite one). Not chased further since it didn't
  recur; worth a second look if it comes back.
- The "Include people already contacted" reminder-framing path
  (`previouslyContactedAt` in the personalization prompt) was built but
  not exercised in the live test — the real run had no prior contact
  history to hit it.
- Range-linked photo picking through the new optional "link a product"
  flow specifically (the corporate-gift path was what got tested live).

---

## Current Status — V7.23 CLOSED as of 2026-08-11

Commit chain `54b2422`→`94d2425` (13 commits), all deployed. One thread,
run in several waves across a single long session: the **Daily Drafts
re-engagement engine** — a daily queue of AI-drafted, plain-text personal
outreach emails (product + customer picked by fit-scoring, reviewed and
sent one at a time), built out from a first slice into a genuinely full
CRM-touching tool. The owner supplied a detailed spec up front describing
this as "repurposing V3 AI infrastructure" — that infrastructure did not
exist anywhere in this codebase (verified: no DeepSeek integration, no
context builder, no tag library, nothing). Everything below is new, built
from real working pieces already in the app (the Resend send pattern,
admin-token auth, the ERP mirror, the CRM Interaction Log), not a reuse of
something that was already there.

### The numbers

| | |
|---|---:|
| Commits | 13 |
| New Firestore collection | `outreach_drafts` |
| New Firestore fields | `customers.lastOutreachAt`/`blockOutreachUntil`, `marketing_contacts.lastOutreachAt`/`blockOutreachUntil` |
| New edge functions | 4 — `generate-outreach-drafts`, `send-personal-email`, `wp-blog-search`, `discuss-outreach-draft`, `resend-webhook` (5, plus registration in `netlify.toml`) |
| First multi-turn AI call in this codebase | `discuss-outreach-draft.js` — every other AI function here (`rewrite-section.js`, the fit-score/draft calls) is single-shot |
| Real bugs found through actual daily use | 3 (composite-index silent failure, duplicate-draft generation, duplicate-customer-record double-messaging) |
| LLM provider for this feature | DeepSeek (owner's own key) — distinct from the app's existing Gemini usage (`rewrite-section.js` etc.) |

### 1. The core engine — first slice

Product picker (manual pick per run, no persistent "recommended" flag —
kept deliberately simple while new) → DeepSeek fit-scores the eligible
candidate pool against the product → drafts a short plain-text email per
finalist, using real ERP purchase history (`customer.erp_code` → the
curated `erp_sales_invoice` Supabase view, same one `erp.js` already
queries) plus CRM notes → human reviews/edits/sends one at a time via
Resend, from a crystocraft.com address with replies forwarded to the
owner's real inbox (`sales@uart.com.hk` → personal forward, confirmed
already set up).

Candidate matching is AI fit-scoring over the whole eligible pool, not a
hand-built product-category-to-customer-type map — the data has no field
that supports that mapping cleanly (`crm_category` is a relationship type,
not a product-interest axis).

### 2. Real bugs, found by the owner actually using it daily

- **Pending drafts silently never loaded.** `listPendingDrafts()` combined
  `where('status','==','pending_review')` with `orderBy('fitScore')` on a
  different field — needs a composite index that doesn't exist, and
  creating one is a manual Firebase-console step, not something a `git
  push` applies. The rejection was swallowed (no `.catch`), so the page
  rendered fine but the list stayed empty. Fixed by fetching unordered and
  sorting client-side (same pattern `loadCustomers()` already uses for the
  same reason).
- **Regenerating created duplicates, repeatedly.** Two stacked causes:
  exclusion only checked past **sent** drafts, never drafts already sitting
  in `pending_review` (fixed first) — and even after that, this CRM has
  known duplicate customer records for the same company (different ids,
  same email; there's already a merge tool elsewhere in the app for
  exactly this), so an id-only exclusion let each duplicate slip through
  on its own Generate click. Fixed by excluding/deduping by **email**, not
  just id, both against existing drafts and within one run's candidate
  pool. A "Clear all pending" bulk-delete button was added alongside this
  so a bad batch is one click to clear, not 60+ individual Skips.

### 3. Photos and a blog link, embedded in the actual email

Up to 2 product photos (from that product's own gallery,
`visibility:'public'` only) and a link to a real published crystocraft.com
blog post (new `wp-blog-search.js`, admin-gated, reusing
`WP_BASE_URL`/`WP_USER`/`WP_PASS` from `publish-to-wordpress.js`) can be
attached per generate run, then added/removed per individual draft
afterward. `send-personal-email.js` now sends both `text` and `html` —
html embeds the images/link inline as plain paragraphs (deliberately not a
styled template; the whole point is a personal note, not a marketing
email), text carries a link-only fallback.

### 4. Candidate pool widened — contacts, then all CRM statuses

Two rounds, both owner-driven corrections to the original design:

- **`marketing_contacts` merged into the pool**, trade-audience only (a
  personal "Hi, I'm Eddie" note is a bad fit for a retail/e-com buyer),
  subscribed+emailable, and never a contact already linked to a customer
  record — that person is already representable via their customer entity,
  with real cooldown tracking. Every draft now carries a `source`
  (`customer`/`contact`) field and a visible Customer/Lead badge.
- **The `crm_status` filter (Active/Prospect only) was removed entirely**
  after the owner pointed out it was solving the wrong problem — an active
  customer can still have gone quiet for months, and the real "don't
  suggest this person" signal was never going to be a status guess, it's
  the owner's own knowledge of who they're already talking to manually
  (which the app can't see — no email visibility yet). That knowledge is
  now actionable: a **"Already in contact" button** pauses a person for 90
  days via `blockOutreachUntil` (a field that existed in the schema since
  the first slice but had no UI to actually set until now).

### 5. "Discuss with AI" — correct a draft, or just ask about it

Per-draft chat panel, this codebase's first multi-turn AI conversation
(`discuss-outreach-draft.js`). Redrafts the email from the conversation;
deliberately never writes to the customer's CRM record on its own — a
separate, explicit "Save as note" button lets the owner push their own
message text onto `customers.notes`/`marketing_contacts.app_notes`
verbatim when something's worth keeping. The owner's call, made explicitly
up front: an AI-inferred auto-save into a real CRM record was rejected as
too risky a default.

### 6. Engagement tracking, and wiring the CRM Interaction Log both ways

- **Resend webhook** (`resend-webhook.js`, public, Svix-signature
  verified — the verification algorithm was checked against a standalone
  sign/verify/tamper test before trusting it, not just "does it compile")
  records delivered/opened/clicked/bounced/complained per draft, matched
  via a Resend `tags` echo rather than a Firestore query. **Real reply
  detection is NOT possible this way** — Resend has no visibility into
  actual replies, which land as a new inbound email at
  `sales@uart.com.hk`, entirely outside Resend. Said so plainly rather
  than overselling the webhook.
- **A real gap closed**: sending an email never touched the customer's CRM
  Interaction Log (`customers/{id}/enquiries`, the same subcollection
  `CustomerDetail.jsx`'s own "+ Log Interaction" writes to) at all. Now it
  does automatically on send.
- **"Log a reply"** replaces a bare "mark as replied" toggle — pick a
  channel (Personal WhatsApp / WhatsApp Business / WeChat / Alibaba /
  Email — most replies land on one of these, not this app's inbox) and
  optionally paste the reply text; both get logged to the Interaction Log.
  `marketing_contacts` has no Interaction Log (not a full CRM record yet),
  so that path falls back to `app_notes`.

### 7. Crystocraft Range included, not just Corporate Gifts

The product picker only queried `products` (Corporate Gifts) — the second
catalogue, `range_products` (Crystocraft Range / figurines), was invisible
to this feature. Fixed by reusing `productSource.js`'s existing
`loadBlogProducts()`/`loadBlogImages()` adapter (the same one
`FrontPageProductPicker.jsx` and the Blog Writer already use to search
both catalogues) rather than hand-rolling a second merge — it already
normalizes the two very different shapes (range images are an inline
gallery array; corporate images are a Firestore subcollection) into one
common product/image shape. Draft docs gained a `productSource` field so
the per-draft photo picker knows which catalogue to re-fetch from.

### 8. Free-text targeting + a feedback hint

- **"Who do you want to reach today?"** — free text on the Generate card
  (e.g. "Crystocraft distributors in Europe"), folded into the fit-score
  prompt as a strong steer (a clear non-match scores near 0), not a soft
  hint. Surfaced a real gap while building it: customer candidates never
  carried `country` into the scoring prompt at all — fixed alongside.
- **Recent sent/skipped outcomes** are summarized client-side and folded
  into the same prompt as softer guidance (`historicalHints`). This is
  prompt-engineering, not fine-tuning — DeepSeek has no memory or training
  hook available here, said so explicitly rather than overselling it as
  "the AI learns."

### Manual setup this cycle needed (owner-side, not code)

- `DEEPSEEK_API_KEY`, `MAIL_PERSONAL_FROM`, `MAIL_REPLY_TO` — Netlify env vars.
- Firestore rules republished (the `outreach_drafts` admin-only rule) —
  confirmed the owner is uncomfortable with the Firestore console directly,
  so a "Clear all pending" in-app button was built instead of ever asking
  for a manual collection wipe there again.
- **Still outstanding**: `RESEND_WEBHOOK_SECRET` — the owner needs to
  create the webhook in the Resend dashboard (Webhooks → Add Endpoint →
  `https://portal.crystocraft.com/api/resend-webhook`, the
  delivered/opened/clicked/bounced/complained events) before engagement
  badges will ever populate. Everything else works without it.

### Open — not verified

This assistant had no admin login for the entire cycle — every piece below
was verified as far as possible without one (esbuild parse checks, a real
Vite dev server catching import/resolution errors, and — for the one piece
with real correctness risk that wasn't just "does it compile" — a
standalone test of the Svix signature algorithm against known-good and
tampered payloads). None of it was click-tested end to end by this
assistant; the owner did all real verification live.

- The actual generate → review → chat → send → webhook flow, full circle,
  including whether DeepSeek's drafts stay good quality as the candidate
  pool grows past the sizes tested so far.
- Whether Crystocraft Range products' photo picker genuinely round-trips
  correctly (range images resolve differently under the hood — an inline
  array, not a subcollection — than corporate images do).
- Whether `RESEND_WEBHOOK_SECRET` is set yet and engagement badges are
  populating for real sends.

---

## Current Status — V7.22 CLOSED as of 2026-08-11

Commit chain `d8e355e`→`ec467fc` (17 commits), all deployed (app via
Netlify, `render-service/` separately to Fly.io — 8 of those deploys).
Two threads, run back to back in one long session: the **customer portal
finally got a real homepage** (`/shop` — hero, pillar cards, hand-curated
Featured Products, quick access), and a **real-usage bug hunt on the
Physical Design Workbench** the owner drove by actually using it while
reviewing the homepage work, which surfaced and fixed four separate,
previously-invisible defects in the render engine and its admin tool. A
fifth, unrelated thread landed in the middle: an admin account
(`eddie@uart.com.hk`) lost its own role and got locked out mid-session,
traced to a one-click "delete account" with no real friction — fixed with
a typed-confirmation guard.

### The numbers

| | |
|---|---:|
| Commits | 17 |
| New customer portal route | `/shop` — homepage, replacing the `/shop/figurine` post-login default |
| Render-service (Fly.io) version | 0.20.0 → 0.28.0, 8 deploys |
| Real render-engine bugs found and fixed | 4 (design-canvas scroll, render caching, stone-size math, colour blow-out) |
| Admin auth mechanism | HTTP Basic (uncached-credential dead end) → real login + signed session cookie |
| New Firestore collection | `settings/front_page` (Featured Products) |
| New Zone field | `backfilm` (White/Black), wired end-to-end from admin picker to render |
| Security fix | typed-email confirmation required to delete another admin's login |

### 1. Customer portal homepage (`/shop`)

No portal "front page" existed before this cycle — signing in dropped a
customer straight onto the Figurine Gifts catalogue. Built from scratch
against a spec the owner supplied, then iterated hard against real
feedback over several rounds:

- **Structure**: full-bleed hero banner (`heroImage`, edge-to-edge —
  `mx-[calc(50%-50vw)]` breakout technique, matching crystocraft.com's own
  wide-banner treatment after the first boxed-photo version read as "weak"
  by comparison), three pillar cards (Figurine / Corporate / Crystal
  Materials, each a real owner-vetted photo — including one showing a
  specific client's branded trophies, explicitly approved for portal-wide
  display), and a Quick Access grid (Favourites/Enquiry/Orders/Brand
  Gallery).
- **Hero copy iteration**: a "Start an Enquiry" hero button was removed
  after the owner pointed out `/shop/enquiry` is the cart/review screen,
  not a place to actually start one from scratch — an enquiry only begins
  by adding a product from the catalogue. The matching quick-access tile
  was relabelled "My Enquiry" to stop implying otherwise.
- **Featured Products** (`settings/front_page`, `src/frontPageFeatured.js`):
  the owner wanted to hand-pick 8+ showcase products AND which specific
  photo of each to use, not an automatic "new/bestseller" algorithm. New
  admin page (Marketing → Front Page) with a two-step picker — search
  either catalogue, then pick one of that product's own photos
  (`src/components/FrontPageProductPicker.jsx`, built from
  `LineImagePicker.jsx`'s shape). Corporate-gift photos are filtered to
  `isStorefrontVisible()` and exclude anything `branded_for_customer_id`-
  tagged — this list is public to every customer, so a client-branded
  photo must never even be selectable there.
- **Polish pass**: pillar images and Featured Product photos zoom
  slightly on hover; Quick Access tiles rebuilt with a circular
  brand-tinted icon badge instead of a bare icon (owner: "a bit too
  simple"), plus a card lift on hover.
- Not verified by this assistant: the actual admin add/reorder/save flow
  for Featured Products and a populated render with real data — no admin
  login available to this assistant, only structural/mount-without-error
  checks. Owner confirmed "works great" after their own test.

### 2. Physical Design Workbench — four real bugs, found by actually using it

None of this was planned work — the owner opened the design canvas to
review homepage progress, hit real friction, and each fix surfaced the
next issue underneath it:

- **Design canvas panel wouldn't stay usable.** First fix
  (`position: sticky`) was itself wrong — it only stays pinned within its
  own grid row, so it broke loose and the whole page scrolled anyway once
  the canvas column (shorter than the panel) scrolled past. Real fix:
  JS-computed explicit height locking the panel to actual remaining
  viewport space, so it's a genuinely bounded box that scrolls only
  within itself — verified by comparing `window.scrollY` before/after a
  real scroll gesture, not just eyeballing it.
- **"Render as crystal" silently served a stale cached image.** Switching
  a zone from `fine_rock_1.5` to `rock_2.0`, saving, and re-rendering
  produced pixel-identical output. `GET /templates/{id}/render-zones` was
  the same URL on every click with no cache-control header — added
  `Cache-Control: no-store` server-side and `cache: 'no-store'`
  client-side (also applied to `/admin` itself, since a cached copy of
  *that* page would silently run stale JS after any future fix).
- **Stone size was never actually calibrated to the measured pitch.**
  Traced `build_material()`: it resized the WHOLE source photo to a
  size derived from `sp/pitch`, and pitch cancels out of that formula
  algebraically — final stone size tracked the uploaded photo's
  incidental resolution, not the "measure a stone" click the capture
  tool asks for. Rewrote to crop a pitch-anchored patch (a fixed number
  of real stones) before resizing, so the render is structurally
  independent of source-photo resolution. Verified against real
  photographed swatches, not synthetic placeholders — a first
  verification attempt using flat noise gave a false negative, since
  noise has no facet structure to survive resizing regardless of the fix.
- **Saturated colours (Copper) blew out to a flat wash.**
  `boost_ab_flecks()` — meant only for the specific "AB" (Aurora
  Borealis) colour's white-backfilm iridescence — was called
  unconditionally on every colour, on the documented assumption that
  "a non-AB colour has little chroma variation." True for a muted colour
  (Jet) but wrong for a saturated one: uniformly high chroma isn't
  "flecks," so the fixed threshold boosted the whole material. Owner's
  follow-up findings ("even real Crystal AB itself doesn't look right,"
  "everything except jet black is off") ruled out threshold-tuning
  entirely — the function was disabled at all three call sites rather
  than re-guessed, same "no synthetic substitute" principle already used
  elsewhere in this engine. Every material now renders as the real
  photographed crystal directly.
- **New: backfilm (White/Black) selection per zone.** The render engine
  already supported it (`crystal_photo(..., backfilm=...)`, documented
  since the 2026-07-30 schema rewrite as a real photographed difference,
  not a tint) but zones had no way to choose it. Added end-to-end: `Zone`
  model field, admin dropdown populated from whichever backfilms were
  actually captured for the selected colour, wired through to the
  render. Verified by saving one colour under two distinct backfilm
  photos and confirming a template's two zones render visibly different
  halves.
- **Admin auth replaced.** The owner was locked out of the *admin tool
  itself* in a normal Chrome window — no password prompt, just a bare
  401 — and it only worked in a fresh private window. Root cause: HTTP
  Basic Auth credentials are cached by the browser per-origin
  indefinitely with no logout and no way to clear a stale/wrong one
  short of wiping site data. Replaced with a real login page + signed
  session cookie (HMAC keyed on `ADMIN_PASSWORD` itself, so rotating the
  password invalidates every session for free) and an actual Sign Out
  link. This also explains most of the browser-automation flakiness this
  assistant hit testing the admin tool all session — same root cause.

### 3. Admin account delete-guard (unplanned, mid-session incident)

`eddie@uart.com.hk` lost its `role: admin` and landed on the customer
"Awaiting approval" screen mid-session — traced to its Firestore
`users/{uid}` doc having briefly gone missing, which triggered a
self-heal effect (`App.jsx`) that recreates a blank pending-customer doc
whenever a signed-in session finds no matching doc. Owner fixed the
immediate issue by hand in the Firestore console. Root cause almost
certainly `AccountEdit.jsx`'s one-click "Delete account" button — a
`canDelete = !isSelf` guard already blocked deleting your *own* account,
but deleting a *different* admin's login had no real friction, and the
owner confirmed "it happens a few times already before." Fixed: deleting
an admin account now requires typing that account's exact email, same
"type to confirm" pattern already used by "Make admin" on the same page.
Not confirmed by Firestore audit logs (not accessible from this
environment) — the mechanism is inferred from code + timeline, not
directly observed.

### 4. What's genuinely new vs. this cycle's own conventions

- **First Firestore collection this cycle reusing the `settings/{docId}`
  pattern rather than a dedicated collection** (`settings/front_page`) —
  same reasoning as `catalogueCollections.js`'s `settings/catalogue_band`:
  the existing rule already permits storefront read + admin write, no new
  rule to deploy for a small admin-curated config blob.
- **First real login system on the render-service admin tool** — every
  prior cycle's swatch/template/zone tooling sat behind HTTP Basic since
  the tool was first built; this is the first time that's been swapped
  for something with an actual logout.
- No new Postgres/Supabase surface, no ERP-mirror changes, this cycle.

### Open — not verified

- Featured Products' real admin flow (add/reorder/save with actual
  products) and a populated homepage render — owner tested and confirmed
  "works great," but this assistant never had admin credentials to
  click through it directly.
- The render-engine fixes (stone size, colour) are verified against real
  photographed swatches for ONE template's math, not against every
  colour in the live registry — worth a broader visual pass across the
  full swatch library now that the underlying formula is actually
  correct.
- Whether the admin-account delete-guard fix would have been enough on
  its own, or whether the earlier incidents were something else
  entirely — no audit-log confirmation either way.

---

## Current Status — V7.21 CLOSED as of 2026-08-11

Commit chain `013a1aa`→`5662770` (82 commits), all deployed. This cycle ran
very long — closed once already (as of 2026-08-06, §1-5), reopened for a
second wave (as of 2026-08-07, JES-freeze cleanup + the customer-logo
privacy leak, §6-9), then reopened a third time for the whole **Crystal
Fabric Studio Phase 2/2b swatch library** and, its real headline, the
**Physical Design Workbench** — a from-scratch admin tool on the render
service (product templates, a real-millimetre canvas, user-drawn crystal
zones with holes, and actually rendering those zones as photographed
crystal texture) built out over one continuous session of real usage and
real bug reports. See §10.

### The numbers

| | |
|---|---:|
| Commits | 82 |
| B2C finished-goods SKUs imported | 0 → 560 |
| New Firestore collection | `customers/{id}/assets` (Brand Gallery) |
| New Firestore field | `contacts[]` replacing `contact_name` + 4 parallel arrays, on every customer |
| Surfaces wired to "which contact" | Quotes, PI/Orders + their print pages, Interaction Log, portal accounts |
| Render-service (Fly.io) version | 0.1.0 → 0.20.0, ~24 deploys — swatch tuning, then the whole Design Workbench |
| Crystal colours in the live swatch library | 0 (hardcoded 8-name palette) → 27 (owner-photographed) |
| Attempts to close the sensitive-customer photo leak | 3 (§9) |
| Product templates (photo + SVG outline + real mm size) | 0 → workbench built, 1 real template authored (Round Coaster) |
| Firestore/Storage rule files touched | both — `firestore.rules` (8 rounds across the cycle), `storage.rules` (1 missing path) |

### 1. JES fully frozen — and the one real gap it left, closed

The owner instructed CuiLing, Cindy and XiangXia to stop entering or updating
anything in JES: SO/SI/PU/production had already migrated to the app over
prior cycles, so this was a formality more than a cutover. `JES-RETIREMENT-PLAN.md`
gained a §0 recording where the nine original steps actually stand — most were
already done by the migration itself. The one real gap was **finished-goods
stock (§7)**: crystals and metals already had live app-based stock; B2C did
not. XiangXia's metals import already existed; **B2C did not**, so it was
built the same way — a `b2c_stock` inventory class on the existing generic
`createInventoryClass` factory (crystals/packaging's shared machinery),
deliberately with no order/reservation wiring since B2C is a pure trading
operation. A header-aware parser (`b2cImport.js`) reads ChunCi's `卡斯库存`
export by column name rather than position, sums a SKU appearing under both
warehouses, and strips the ERP's `.[NN]` category suffix. **560 SKUs imported
against the real August file**, verified against its own footer total (5,835
units) before it went live. `retail_price` is stored as China-market
reference only — SRP is derived from wholesale × 3.5+, never from this field.
A category filter was added to the shared stock tab afterward (560 SKUs
across 15 categories was too many to scroll).

### 2. Enquiry export — Excel with photos, not flat CSV

CuiLing asked for the enquiry download to carry product photos, matching a
format she'd mocked up by hand. Rebuilt as a two-sheet `.xlsx`
(`enquiryExport.js`): item table with embedded photos (reusing the
image-proxy approach `QuoteExport.jsx` already proved) on one sheet, customer
header on the other. The Code column was later extended to compose the full
variant SKU (`U0001-001-GC1`, not just the base `U0001-001`) from the item's
`finish` (plating name → letter, via `RANGE_PLATINGS`) and `color` (crystal
code) — unit-tested against the known cases including the corp-gift fallback
with no plating/colour at all.

### 3. Customer Brand Gallery — the cycle's real thread

Started from a Perplexity-drafted spec the owner asked to be reconciled
against the actual codebase (`Customer_Brand_Gallery_Spec.md`). The key
grounding fact: the portal↔customer link (`users.customer_id →
customers/{id}`) already existed, which made the customer-facing half of the
feature — the actual reason it mattered, since the owner had held off
inviting corporate customers over exactly this logo-privacy concern — far
cheaper than the draft assumed.

- **Phase 1 (admin)**: a nested `customers/{id}/assets` subcollection (not a
  top-level collection with a `customerId` field — nesting makes the security
  rule a simple field comparison), a Brand Gallery section on Customer
  Detail, and a "Customer brand images" tab in the existing quote image
  picker so a client's logo flows straight into a proposal.
- **Phase 2 (portal)**: a read-only "My Brand Gallery" page, gated by a
  Firestore rule (`customers/{cid}/assets`) that only a signed-in customer's
  own linked `customer_id` can read, and only non-`internal_only` assets —
  the query and the rule are two halves of the same guarantee, tested
  logically but not yet against a real linked login (flagged open below).
- **Two categories**, not one: **Brand Assets** (the client's own logo/
  guidelines) vs. **Product Gallery** (photos of THEIR branded product we
  took) — the owner's distinction, because the second is the genuinely
  sensitive one and needed a per-photo call, not a per-customer one.
- **Competitor-photo screening**: a `sensitive` flag on the customer record
  plus a `branded_for_customer_id` tag on catalogue product photos
  (`ProductDetail.jsx`), enforced as a **real Firestore security rule**
  (`viewerIsSensitive()`), not a client-side filter — a sensitive customer's
  read of a competitor-tagged photo is denied at the database level. This
  guards the *shared storefront catalogue* specifically; "My Brand Gallery"'s
  own Product Gallery section was never at risk, because its query is already
  scoped to `branded_for_customer_id == self`.
- **The two features were linked, not parallel**: tagging a photo
  "branded for X" on a product now surfaces it directly in that customer's
  own Product Gallery (admin and portal), instead of requiring the same
  photo to be uploaded a second time as a separate asset.
- **Upload format widened**: a logo often only exists as vector art or a
  guideline deck — `.ai`/`.eps`/`.svg`/`.pdf`/`.pptx` now upload as-is
  (skipping the JPEG resize pipeline entirely, since rasterizing an `.svg`
  would destroy the point of it), with a file-type icon shown where no
  thumbnail is possible.

### 4. Customer contacts — rebuilt from one shared name to real people

A late question — "can several contacts within one company stay separate
instead of merging into one?" — turned into the cycle's second-largest
change. `customers.contact_name` + four parallel, unattributed
email/phone/whatsapp/wechat arrays became `contacts[]`: real named people,
each with their own single email/phone/whatsapp/wechat and an optional
per-contact address override (different departments can sit in different
offices). Legacy data folds into one synthesized contact automatically, no
migration script, and every existing reader of the old scalar/array fields
(print pages, ERP import, marketing-contact conversion) keeps working
because those fields are now *derived* from whichever contact is Primary.

Wired everywhere a document or interaction needs to say **who**, not just
**which customer**, via one shared `ContactPicker`: quotes, PI/Orders (and
their print pages, which now address whoever was actually chosen instead of
always the primary mirror), the Interaction Log, and portal accounts — the
last of these **auto-matched by the login's own email** against the
customer's contacts, with a manual picker (and now a quick-add-from-here
shortcut) as fallback. `CustomerForm.jsx` gained a full contacts editor —
add/remove, primary radio, manual reorder.

### 5. Bugs found and fixed along the way, not part of the plan

- **`storage.rules` had no rule at all for `customer-assets/{customerId}/…`**
  — the exact path the Brand Gallery uploads to. Under Storage's
  default-deny, every upload had likely been silently failing since the
  feature shipped a few commits earlier in this same cycle.
- **The `sensitive` checkbox (added mid-cycle) was never actually
  persisted** — `CustomerForm` read it correctly but `toCustomerDoc` omitted
  it from the write shape, so checking the box and saving did nothing. Found
  while touching the same function for the contacts rebuild.
- **`QuoteForm`'s contact prefill silently never worked** — it read
  `contact_email`/`contact_phone` (singular) off a customer object that only
  ever carried the plural array shape post-refactor. Reported by the owner,
  confirmed by reading the actual field names in play.
- **The customer-merge tool dropped two things**: `customers/{id}/assets`
  (Brand Gallery) and `customers/{id}/enquiries` (the CRM Interaction Log)
  are both subcollections, which `deleteDoc` on the parent does not cascade
  into — merging a customer with either would have silently orphaned them.
  Both now copy across (`copySubcollection()`), and the merge preview
  reports the counts before anyone commits to it.

### 6. Purchase Orders rebuilt on the JES freeze

With JES frozen for new entry, Purchase Orders had to become fully
app-usable rather than a read-only mirror: PU-column sort now defaults
newest-first on entry (matching the Date column's existing default —
`toggleSort()`'s default-direction rule became `key === 'date' || key ===
'pu' ? 'desc' : 'asc'`, since PU numbers are themselves chronological), and
the JES-side fetch gained a row-limit selector (50/100/500/1000, default
100, disabled while actively searching) after the previous hardcoded
400-row fetch made "find an old PU" a search-only path. This surfaced a
real bug: the `purchase` entity in `netlify/edge-functions/erp.js` had no
`maxLimit` override, so it silently capped at the shared default of 500
even with 1000 selected in the UI — fixed by adding `maxLimit: 1000`.

### 7. Customers wired to their ERP sales history

**In ERP Lookup**: customer/supplier codes now display inline next to the
name on `sales_invoice`, `sales_order`, and `purchase` rows — a direct ask,
straightforward to build. Building it surfaced a real data-quality fact
worth remembering: JES customer codes **A29, C13, and O07 are shared
"bucket" codes spanning many unrelated real customers** (confirmed against
live ERP data, not assumed) — so a customer's `erp_code` cannot be trusted
to uniquely identify their invoices when it's one of these codes. The fix
threads all the way through: `saveCustomer()` now computes
`erp_code_shared` (true when more than one customer doc shares the same
`erp_code`) whenever a customer with an `erp_code` is saved, persists it on
the customer doc, and mirrors it (alongside `erp_code`/`sensitive`) to every
linked `users/{uid}` portal account via the renamed
`mirrorToLinkedAccounts()`. Every downstream consumer of "this customer's
ERP history" checks the flag and shows an explicit warning instead of a
(potentially wrong) merged list.

**Portal Order History** (new): customers can now see their own Sales
Invoice History from the shop nav ("My Orders", `src/customer/
OrderHistoryPage.jsx`). Deliberately **SI only, not SO/"PI"** — the owner's
call: "since I only concern about what's being ordered and sold to the
customer." A new customer-self-service edge function,
`netlify/edge-functions/customer-order-history.js`, reads the caller's own
`users/{uid}` doc under their own token (not admin-gated like `/api/erp`),
trusts the now rule-locked `erp_code`/`erp_code_shared` fields, and queries
`erp_sales_invoice` by exact `customer_code` match (not the admin's `ilike`
substring search). A second action re-verifies an invoice's `customer_code`
against the caller's own `erp_code` server-side before returning any line
items, so a customer can't view another customer's invoice by guessing a
number. The admin side (`CustomerDetail.jsx`'s "Sales Invoice History"
card) and the portal share one merge/de-dupe module,
`src/domain/salesInvoiceHistory.js`, so app-invoiced orders and their JES
mirror rows collapse into one row (app wins) instead of showing twice.

Clicking an invoice opens a real, printable, downloadable document
(`src/customer/CustomerInvoicePrint.jsx`, route `/shop/invoice/:key`,
rendered outside `CustomerLayout` the same way admin print pages sit
outside `Layout`) — reusing the exact `.si-*` CSS from the internal
`SalesInvoicePrint.jsx` and adding an Excel download via `ExcelJS`. It
deliberately omits bank remittance details and the full billing address,
neither of which has a customer-readable data path. Opens in a new tab
(`window.open(..., '_blank', 'noopener')`) per the owner's explicit ask,
rather than navigating the portal away.

Two rounds of portal feedback shaped the final shape: an initial version
had separate "Orders" and "Invoice History" sections that the owner found
"duplicated and very confusing" — the Orders section was removed entirely;
and a "UC UC4900/26" doubled-label bug (the `ref`/`uc_no` value already
contains the "UC" prefix; both `CustomerDetail.jsx` and
`OrderHistoryPage.jsx` had a redundant literal "UC " in their JSX) was
found and fixed in both places.

**Print page-break bug, found while checking this**: `SalesInvoicePrint.jsx`
and `PurchaseOrderPrint.jsx` were both missing the `page-break-inside:
avoid` / `break-inside: avoid` CSS (on every table row and on the
totals/words/bank/sign/foot blocks) and `thead`/`tfoot` header-repeat rules
that `ProformaInvoicePrint.jsx` has had since 2026-07-24 — a real,
previously-unnoticed bug on any multi-page invoice or PO. Fixed in both;
`PackingListPrint.jsx` and `QuotePDF.jsx` (a different, `@react-pdf/
renderer`-based mechanism using `wrap={false}` per row) were checked and
already correct.

### 8. Crystal Fabric Studio — Phase 1 built out

What `Crystal_Fabric_Studio_Spec.md` scoped as future "V7.22" work was
substantially built this cycle instead, at the owner's direction ("please
start with phase 1 for crystal fabric"): the on-hold zone-map customizer
(`src/customer/customizer/CrystalFabricCustomizer.jsx`) was un-parked and
enabled on two real products, with printed mode kept hidden
(`MODES[].available` flag) until backfilm photos exist for it.

A 500 error during testing turned out to be a silent error-message bug —
`customizerApi.js`'s `renderPreview()` checked a response body for
`.error`, but FastAPI's `HTTPException` returns `.detail`; every real
render failure was being swallowed into a generic "Preview failed (500)."
Fixed, and an admin-only test-render tool (`render-service/app.py`'s
`POST /admin/render-test`, gated by `ADMIN_PASSWORD`, plus a new panel in
`render-service/admin.html`) was added so render issues can be diagnosed
without needing a live product page.

The swatch admin tool's crop step was removed — uploads are already
pre-cropped, so `admin.html`'s drag-to-crop canvas interaction and its
copy were replaced with an auto-full-image crop.

**Render-quality tuning went through three genuine, evidence-based
redesigns** (`render-service/engine/refraction.py`, `core.py`,
`palette.py`), each verified against real downloaded production swatch
photos before deploying, not guessed and re-guessed:
1. First pass derived colour from the crystal photo everywhere and
   defaulted to a Black backfilm — owner: "very dark and blurred... actual
   object is bright and clean and sharp."
2. Second pass kept the graphic as the base layer with the crystal
   contributing only a near-1-mean texture multiplier plus AB colour via
   `boost_ab_flecks()` — fixed the darkness, but facet definition still
   vanished on darker material because a plain multiply is imperceptible
   near zero.
3. Final: added `apply_facet_relief()` (screen-adds highlights, multiplies
   shadows — visible regardless of base brightness) and restored White as
   the base backfilm, with AB colour still pulled in only where the
   material's own chroma deviation is already meaningfully present. Owner
   confirmed: "Ok it looks fine now." A related earlier bug in the same
   area — the sparkle threshold was computed against raw luminance instead
   of each photo's own normalized range, washing out colour on uniformly-
   bright fabric photos — was fixed by switching the threshold basis to the
   normalized value.

Render service version bumped 0.1.0 → 0.9.0 across nine deploys this
cycle.

### 9. The sensitive-customer photo leak — three rounds to actually close

The headline bug of the cycle. Owner, live-testing as the Sunlife portal
account: "The sensitive customer function doesn't screen out the product
images from other customers products image tagged in brand gallery." Two
fixes in a row looked structurally correct and still didn't work in
production — each was found insufficient only because the owner re-tested
live rather than the fix being assumed to have worked:

1. **First fix**: found 19 products whose `heroImage_branded_for_customer_id`
   mirror field was stale or never backfilled (only ever written at
   pick/re-tag time, never for pre-existing tags) — via a direct Firestore
   query, not assumed. Fixed by reading the live `images` subcollection
   instead of the mirror. Correct in isolation, but incomplete.
2. **Second fix attempt** (owner: "I can still see the product images
   tagged for brands of other customers when i logged in as sunlife") — a
   re-grep of every raw `heroImage` usage found a second leak surface:
   `CollectionBand`'s "Shop by" band (`bandItems` in
   `CorporateShop.jsx`) read `p.heroImage` directly, completely bypassing
   the card-level fix. Fixed by feeding the band from the same screened
   image resolution as the cards.
3. **Still failed** (owner: "I just tried and still doesn't work, same as
   before"). At this point the investigation stopped guessing at more
   client code and instead verified the actual production stack directly:
   fetched the LIVE published Firestore rules via the Rules REST API and
   diffed against the repo (identical, ruling out "not published");
   confirmed via the Netlify deploy API that the latest commit was in
   fact the live deploy (ruling out a stale deploy); then **minted a real
   Firebase auth token for Sunlife's actual account** (`firebase-admin`'s
   `createCustomToken`, exchanged via the Auth REST API) and ran the exact
   Firestore "list documents" REST call her browser's SDK runs against a
   product known to have its hero branded for a different customer. It
   returned 200 with the blocked document included. **Root cause**:
   Firestore's `get()`/`exists()`-based security rules (`viewerIsSensitive()`)
   reliably gate a single-document `get`, but do not reliably filter an
   unconstrained collection `list()`/query's results per-document — a rule
   that reads like a per-doc filter isn't actually applied that way to list
   reads. This is a durable lesson for this codebase: any privacy screening
   that depends on a rule filtering a list/query must also be enforced
   client-side after the fetch.

   Fixed with `src/sensitiveImages.js` (`screenSensitiveImages()`),
   applied at the fetch boundary in both `CorporateShop.jsx` (feeding both
   the card grid and the Shop-by band from one shared resolution pass) and
   `CorporateDetail.jsx` (filtering the `images` `onSnapshot` result before
   anything downstream — hero derivation or gallery — reads it). Verified
   by re-running the same real Sunlife query and confirming the new filter
   correctly drops the bad document from the raw response.

   Final refinement, owner: "for the items that doesn't have enough fall
   back images after the branded ones are taken out, it should be hidden
   instead of showing the products without photos" — `CorporateShop.jsx`'s
   `filtered` list now drops any product with no safe image left for a
   sensitive viewer entirely, rather than showing it with a blank
   placeholder. A `safeImagesReady` gate holds the whole grid back (loading
   state) until the resolution pass completes, so a would-be-hidden card
   never flashes before disappearing.

### 10. Smaller fixes this cycle

- WeChat added as a marketing/contact channel; Tunisia and other Maghreb
  countries added to the country list.
- Components nav reorganised; product detail gained separate New/Visible
  toggles.
- Corporate shop hero now falls back gracefully instead of fully hiding a
  product when its designated hero is unavailable (a separate, narrower
  case than §9's sensitive-customer screening).
- Marketing: campaign templates moved from a hardcoded object to Firestore
  (`campaign_templates` collection, `src/domain/campaigns.js`), with
  save-as-template / update-this-template UI in `Campaigns.jsx`; per-
  recipient `{{first_name:there}}`-style personalization added server-side
  in `send-campaign.js`; `MarketingContacts.jsx` gained a link/unlink-to-
  customer workflow.
- A near-miss, disclosed directly to the owner: an in-progress edit to this
  file was accidentally done with `Write` and placeholder content,
  overwriting this entire document. Caught immediately before anything was
  committed and restored cleanly via `git checkout`. No data was lost;
  noted here only because it's the reason this close-out was written with
  careful, narrow `Edit` calls rather than a full rewrite.

### 10. Crystal Fabric Studio Phase 2/2b, then the Physical Design Workbench

The cycle's third and final reopening. Full detail lives in
`Crystal_Fabric_Studio_Spec.md` (§5a onward) — this is the summary.

**Swatch library polish (Phase 2a/2b)**: a Perplexity-drafted "Phase 2a"
implementation packet was corrected against the real codebase (invented a
`src/admin/` directory that doesn't exist, tried to reintroduce a static
`CRYSTAL_COLORS` list the app deliberately removed) and built properly
instead — an admin-only `/swatch-library` page reading the render
service's own photo registry live, no duplicate Firestore copy of the
photo data. Opened to every approved portal customer as Phase 2b
(`/shop/swatches`) at the owner's call, with a "request a sample" CTA that
— after a bug where it bypassed the enquiry cart and never showed up
under the portal's Enquiry tab — now correctly rides the same
review-and-send flow as every other product enquiry. A carousel with
arrows was added to the grid cards so a colour's different captured
photos are browsable from the first-level list, not just the detail
modal.

**Then the owner brought a much larger, unrelated-looking spec**: a
five-workstream "physical design workbench" (real-mm canvas, user-drawn
zones, unified zone-map/printed mode, an admin template library, and
warp-and-composite rendering onto the product photo) — genuinely large,
so the plan was to build one workstream at a time rather than all five
blind. **Workstream 4 (product template library) went first**, since
everything else needs a real template — photo + SVG outline + real mm
size — to work against. It's admin-gated tooling on the render service
(`render-service/admin.html`'s new "🗂️ Product templates" section),
completely separate from the main app's Firebase auth.

From there, built in direct response to real usage on one real template
(a "Round Coaster," 85×85mm) rather than speculatively:

- **Workstream 1 (canvas & positioning)**: a real-millimetre canvas
  showing the template's own photo at correct scale, with drag/resize
  placement for a logo graphic and undo/redo. Caught and fixed a real bug
  the same day — resize handles didn't respond because the canvas's
  `max-width:100%` CSS meant its on-screen size didn't match its internal
  pixel resolution, and mouse coordinates weren't being rescaled for that.
- **Manual SVG alignment tooling**, added because there's no automatic
  mapping between an uploaded SVG's own coordinate space and the photo's:
  a scale/offset/opacity overlay the admin dials in by eye, persisted per
  template.
- **Workstream 2 (user-drawn zones)**, replacing the idea of hard-coded
  per-product geometry: click-to-place-vertex polygon zones, each
  assigned a real crystal type and colour. Extended same-day to support
  **hollow zones** (outer boundary + holes, even-odd fill — "most logos
  and text is hollow inside") after the owner tried tracing a butterfly
  mark, plus an **"Add background zone"** button that reuses every other
  zone's own rings so a hole in one zone correctly re-appears as exposed
  background rather than double-subtracted empty space.
- **A real, load-bearing bug** found and fixed the same day: the placed
  graphic was deliberately session-only, which silently broke the new
  "Redraw" shortcut on any return visit (zones persisted, the graphic
  didn't, and zone-drawing was gated on a graphic being present). Fixed
  by persisting the graphic too and by no longer gating Redraw on one
  being loaded at all.
- **Zone-drawing usability**, entirely owner-driven: an undo-last-point
  button, much more visible point markers with the ring's starting point
  highlighted as an actual closing target, a per-zone material-only edit
  action, and a "delete and redraw with the same name/material
  pre-filled" shortcut in place of true vertex-level editing (judged too
  large for this pass, left open).
- **The actual payoff, last**: `render-service/engine/zone_render.py`
  renders a template's saved zones as real photographed crystal texture
  — one material per zone, even-odd holes verified to render a genuinely
  white hole against real textured crystal, not just visually plausible.
  This is still the flat crystal layer only — no warp onto the SVG
  outline, no paste onto the product photo. That's workstream 5,
  unstarted, and workstream 3 (unifying zone-map/printed mode) is also
  still open.

### Deployment notes

- **`firestore.rules` published multiple times this cycle**, each pasted in
  full to the owner for manual publish (this app has no CI rules deploy):
  `customers/{id}/assets` (Brand Gallery), `products/{id}/images`
  (competitor screening, `viewerIsSensitive()`), the
  `profile().get('customer_id', '')` safe-accessor fix, a new
  `campaign_templates/{id}` admin-only rule, locking `sensitive`/`erp_code`/
  `erp_code_shared` on `users/{uid}` to admin-only writes (closing a real,
  lower-severity pre-existing gap found as a side effect of building
  customer order history — a customer's own token could previously have
  overwritten these fields on their own doc), and a customer-scoped read
  rule on `orders/{orderId}` (and its subcollections) gated on
  `customer_id` matching, with an explicit empty-string guard so an
  unlinked customer can't match a blank/malformed order.
- **`storage.rules` published once** — the missing `customer-assets/` path.
- **New Firestore collections**: `customers/{id}/assets` (Brand Gallery),
  `campaign_templates`, `crystal_swatch_notes` (legacy Swarovski
  references, admin-write/customer-read). **New fields**: `contacts[]` on
  every customer document; `erp_code`/`erp_code_shared` on customers and
  linked portal accounts (additive; nothing deleted or migrated).
- **Render service (Fly.io, `crystocraft-customizer-render`)** redeployed
  roughly two dozen times across the whole cycle, version 0.1.0 → 0.20.0
  — nine early on tuning the crystal render, the rest building out the
  Physical Design Workbench (§10). Swatch photos, product-template photos/
  SVGs/graphics all live on the Fly persistent volume (`/data`), not in
  git — `templates_registry.json` is its own file there, separate from the
  swatch registry.
- **New render-service admin endpoints** (all `ADMIN_PASSWORD`-gated,
  separate from the main app's Firebase auth): `/templates*` (CRUD +
  align + graphic + zones + render-zones) and `/api/swatch-library`
  (Netlify proxy, admin OR approved-customer gated) on the main app side.
- No new Postgres/Supabase surface this cycle.

### Open — not verified, because the app is login-gated for this assistant

Everything in this cycle was built and parse/build-verified, and the
sensitive-image fix specifically was verified against a real minted auth
token, but most of the rest was never click-tested end-to-end by this
assistant, because Claude Code cannot sign in to the app. Worth a real pass
before treating any of the following as proven:

- The full Brand Gallery rule matrix (admin sees all; customer A can't read
  customer B's assets; an `internal_only` asset never reaches a customer
  query).
- A real merge of two customers that both carry contacts, Brand Gallery
  assets, and interaction log entries.
- The contacts rebuild end-to-end: add/edit/reorder in `CustomerForm`, then
  confirm a quote, a PI, and an interaction log entry each pick up the
  right contact.
- Uploading each of the newly-accepted brand-asset formats
  (`.ai`/`.eps`/`.svg`/`.pdf`/`.pptx`).
- The portal Order History page and `CustomerInvoicePrint.jsx` end-to-end
  on a real customer login — including its Excel download and a genuine
  multi-page PDF print (to confirm the page-break fix in §7 actually
  repeats headers and avoids splitting a row across pages in a real
  browser print dialog, not just in CSS review).
- Whether the `erp_code_shared` warning actually surfaces correctly for a
  customer on one of the known shared codes (A29/C13/O07) rather than
  silently showing a wrong merged history.
- The Physical Design Workbench (§10) WAS click-tested, unusually — the
  owner used it directly against a real template throughout, which is how
  the resize-handle bug, the Redraw/graphic-persistence bug, and the
  zone-drawing usability issues actually got found. What's still
  unverified is the render engine's colour/material output on a *second*
  real product template — everything so far is proven against one Round
  Coaster.

---

## Where V8.2 starts

V8.1 closed out the email-archive project this entry originally
described end to end — Phase 1 spike, Phase 2 live pipeline, the full
PST/mbox historical backfill, Daily Drafts wiring, and a genuinely
iterated retrieval strategy for the "Discover more" chat (see V8.1's own
entry above for the full arc). What's left:

**Real retrieval is still not built.** Every layer added this cycle
(recency cap → year-routing → keyword/name search → map-reduce facets)
is a deliberately cheap, no-new-infrastructure stand-in for actual
retrieval (embeddings/vector search), explicitly flagged as such at every
step. It has held up well in practice, including on Widdop (786 ingested
threads, the largest account by far) — but it's still fundamentally
"guess which facets matter from the question's own words," not real
semantic search. Revisit if a customer's history grows enough that even
the facet approach starts missing things, or if a genuinely vague
question ("what's going on with this account lately") needs to work well
without any extractable keyword at all.

**WhatsApp Business correspondence — discussed, not built.** The owner
uses the consumer WhatsApp Business app (no API access), so this would be
a manual per-conversation export (`Export chat → Without Media`, one
`.txt` file per customer, no bulk export exists) rather than anything
like the PST/mbox bulk backfill. Plan discussed and agreed in principle:
a `customers/{id}/whatsapp_threads` subcollection (mirroring
`email_threads`), a parser for WhatsApp's export format, and the same
CustomerDetail.jsx summary/chat combining both sources into one
"Correspondence" view rather than a separate WhatsApp-only card. Matching
would need to be manual per file (exports don't carry a reliable
email/phone to auto-match against a customer record) — realistically only
worth doing for a handful of the owner's highest-value accounts, not a
bulk import. Nobody has exported a chat yet — needs the owner to do that
manually before this can actually start.

**subscribe.js/unsubscribe.js were very likely broken the same way
resend-webhook.js was, until this cycle.** All three share the
`FIREBASE_CLIENT_EMAIL`/`FIREBASE_PRIVATE_KEY` service-account pair,
which V8.1 discovered had never actually been set in Netlify at all (see
V8.1 §7) — fixed as a side effect of fixing the webhook, but the
portal's newsletter subscribe/unsubscribe links were never specifically
re-tested after. Worth a quick real click-test.

**Two known-imperfect things from V8.1, not urgent:**
- The customer invoice logo still reportedly renders stretched on the
  owner's phone in portrait mode, despite the fix being verified correct
  in every environment available to this assistant (real production
  bundle, isolated repro at a 375px mobile viewport) — see V8.1 §1. Owner
  called it minor and said to drop it without a screen recording/photo to
  actually diagnose against.
- The email-ingestion matching (`customers.contacts[]` exact email or
  company-domain fallback, freemail domains excluded) is solid but not
  perfect — a contact using a personal address at a company whose
  freemail-hosted domain isn't already on file could still be missed.
  Hasn't come up as a real problem yet.

**Housekeeping:** `email-sync/`'s weekly `--rescan` (Sunday 3am local
`launchd` job) only fires if this Mac is actually awake at that time — no
alerting if it's been silently skipped for weeks. Worth a periodic manual
sanity check (`cat email-sync/rescan_*.log`) until/unless that matters
enough to build real monitoring for.

V7.23's "full flow never click-tested" gap is now closed — V8.0 was
genuinely click-tested live by the owner end to end (see V8.0's numbers
table). Whether `RESEND_WEBHOOK_SECRET` is actually set and engagement
badges are populating was NOT specifically re-confirmed during that
test, though — worth a quick look. V8.0's own "Open — not verified"
items (a non-reproducing 500, the reminder-framing path, range-linked
photo picking) are also fair game for a first pass before building V8.1
on top.

Everything in V7.22's own "Where V7.23 starts" entry that didn't get
picked up this cycle is still open too: the customer portal homepage
Featured Products admin flow (owner confirmed "works great" from their
own test, never click-tested by this assistant), and the Physical Design
Workbench's workstreams 3 and 5 (still paused, owner said they need time
to evaluate next steps there before resuming).

---

## Current Status — V7.20 CLOSED as of 2026-08-04

Commit chain `604580c`→`25f8a5c` (17 commits), all deployed (app via Netlify,
`render-service/` separately to Fly.io). Two threads: the **crystal fabric
customizer's swatch library went from a single generic recoloured photo to a
real per-colour × backfilm photo registry with a self-serve capture tool**,
and a long run of **real invoicing/UC-registry bugs CuiLing and Cindy hit
while actually using the app** — the same pattern as V7.19's "found by
CuiLing actually invoicing" thread, just this cycle's crop of it.

### The numbers

| | |
|---|---:|
| Commits | 17 |
| Crystal swatch photos | 1 generic recoloured photo → real captures, keyed colour × style × backfilm |
| Real bugs found by Cindy/CuiLing actually using the app | 6 |
| New Postgres view column | `app_order_id` on `uc_registry_dated` |
| New Firestore field | `line_image` on order lines |
| New corp gift category | Fitness & Wellness |
| Files touched | ~20, across `render-service/` and `src/` |

### 1. Crystal fabric customizer — real swatch photos, self-serve admin tool

The render engine used **one generic material photo, recoloured by formula**
for every crystal colour — the owner's own reference photos showed this was
simply wrong (a colour's sparkle/facet character isn't derivable from another
colour's photo by recolouring it). Rebuilt around real photographed swatches:

- **Registry schema rewrite**: a crystal colour's photo is now keyed by
  `style` (fabric/rock) **and** `backfilm` (what it's photographed against) —
  not because of a "generic" fallback removed earlier this cycle, but because
  the owner's own AB-on-white vs. AB-on-black photos proved a translucent
  crystal genuinely looks different by backing, not just tinted differently.
  `engine/palette.py`'s `crystal_photo()` raises rather than substitutes when
  an exact combo hasn't been captured — fail-loud, no synthesized colours,
  ever.
- **Self-serve `/admin` tool** deployed to Fly.io (`crystocraft-customizer-render`,
  persistent Volume) so swatches can be captured without a code deploy:
  upload, crop, measure pitch by clicking across one real stone (replacing an
  earlier unusable abstract slider), save. A real production bug was caught
  and fixed before it could reach the live registry: `_write_registry()`
  truncated the file before recomputing the data being written to it,
  corrupting `registry.json` to zero bytes on every save — found only by
  testing a save end-to-end, not by reading the code.
- **Batch capture**: one swatch-card photo commonly shows many backfilm
  colours at once; re-uploading the same photo per colour was the friction
  that made "shoot the 15–20 real sellers" feel like "shoot the 100+ in the
  film catalogue." "Save & capture next region" now keeps the same photo
  loaded and just clears the crop box + name between captures, carrying the
  measured pitch forward (one photo, one real scale).
- **Two real interaction bugs found only by driving the UI**, not by reading
  the code: a stale `window.addEventListener('mouseup', …)` accumulated a new
  listener on every backfilm switch, and the *older* one — bound to a
  now-detached canvas — fired first and corrupted the crop to `NaN`; fixed by
  assigning `onmouseup` (always replaces) instead. And re-editing an existing
  swatch loaded its already-cropped, often-small saved photo into the same
  canvas at native size, making precise re-cropping fiddly; the canvas now
  always displays at a fixed comfortable width, upscaling a small saved photo
  rather than fighting it.
- Reconciled an external Perplexity-drafted render spec against the deployed
  engine (§14.12 of `Corp_Gift_Customizer_Spec.md`): kept the useful config
  fields (`design_name`, `usage_intent`, `swatch_reference_ids`), rejected its
  generative-prompt rendering approach outright as a direct violation of §0's
  "deterministic compositing, not generative AI," and rejected `crystalEffect`
  /`crystalDensity` as free-standing fields for the same reason the pitch
  slider was replaced with real measurement — abstract dials with no
  photographed ground truth.

### 2. Real invoicing/UC-registry bugs, found by Cindy and CuiLing using the app

- **SI260095 wasn't findable when linking a UC.** The UC registry's SI picker
  only ever searched the JES mirror — an invoice raised directly in the app
  (never entered into JES) could never appear in it. Fixed by merging in the
  app's own invoice ledger (`app_sales_invoice`), tagged `app`/`JES` in the
  dropdown.
- **…and once linked, it still showed "not in sync."** `invoice_location` was
  computed by comparing only against the JES mirror, so "raised in the app"
  and "raised in JES, sync hasn't run yet" were indistinguishable — both read
  as a problem. The view (`uc_registry_dated`) now also joins
  `app_sales_invoice` and reports a third state, `'app'`, for a genuinely
  app-native invoice — not a sync lag.
- **Clicking that SI# still dead-ended** on "No ERP invoice found," because
  the click handler always ran the JES lookup regardless of where the invoice
  actually lived. Now routes on `invoice_location`: an app-native row opens
  the app's own invoice document (`app_order_id`, newly exposed by the view).
- **The Order Listing's "SO #" column could show an invoice number.**
  `erp_so_no` is really a catch-all "primary ERP document number" — the PI
  import parser writes whatever reference it read into it, so it can hold an
  SO, a quote, *or* (for imported invoices) an SI. Split back apart for
  display only (`orderSi()`/`orderSoDisplay()`, no data migration): the SO#
  column blanks when the value is really an SI, which now surfaces instead as
  a green "invoiced" badge next to Status.
- **An already-invoiced order could vanish from both the "invoiced" and
  "awaiting" lists at once** for the same reason — `awaiting`'s exclusion
  already accounted for an SI landed in `erp_so_no`, but the `invoiced` list's
  own filter didn't, so that edge case fell into neither. Now both use the
  same check.
- Column renamed **"JES SI#" → "SI #"** (it shows either system's invoice now,
  not JES-only) and **Source became inline-editable** in the registry table —
  103 historical rows had landed as unclassified "Other" from the original
  migration; 63 were bulk-corrected by matching each customer's other rows
  (all turned out to be Wholesale), the inline dropdown makes cleaning up the
  remaining 40 a click each instead of opening the full Edit modal.

### 3. Document polish — Proforma, Sales Invoice, Quote

- **Corp Gift / Ad-hoc order lines can now carry a picture**, printed on both
  the PI and Invoice (a Photo column appears only when at least one line on
  that order has one, so existing text-only documents are unaffected). New
  shared `LineImagePicker`: browse a catalogue product's gallery, or upload a
  one-off photo for an ad-hoc line with no catalogue entry. Deliberately a
  plain URL on the line (`line_image`), not a product reference — it says
  "print this picture here," not "this line IS that catalogue product."
  Figurine lines were explicitly left out: a range product's gallery shot
  won't reflect the specific plating × crystal-colour combination ordered.
- Both documents gained the **Crystocraft logo**, a **Total Qty** row, and
  actual **screen/print padding** — `.si-doc`/`.pi-doc` had been stripped to
  zero padding entirely (not just the "card" border/shadow) by an earlier
  mobile-PDF fix, so text ran flush to the browser edge on screen. Plain
  padding on the same white as the page carries none of that fix's original
  risk (nothing for a print-media-skipping path to bake in visibly).
- **Order Totals discount** gained a directly-editable amount field next to
  the percentage one — `computeOrderTotals()` already preferred a typed
  amount over a computed one, the amount field itself just didn't exist yet.
  Either field now drives the other.
- **Quote PDF filenames** were landing as a raw blob-URL UUID
  (`6327ed2a-dbc7-....pdf`) when saved from the Preview tab, since that tab
  navigates directly to a `blob:` URL whose address is always random. Now
  routed through the same `pdfFileTitle()` helper the Proforma/Invoice print
  pages already use, with the preview tab's `document.title` set before it
  navigates — same fix, same reason.

### 4. Catalogue

- New **"Fitness & Wellness"** category (water bottles, resistance bands,
  yoga mats, sports items) — no existing category fit; closest was "Dining &
  Kitchen" for bottles and nothing at all for fitness equipment.

### Deployment notes

- **`render-service/` redeployed to Fly.io** (`crystocraft-customizer-render`)
  three times this cycle — swatch schema rewrite, admin UI fixes, batch
  capture. Persistent Volume data survived every deploy.
- **New Postgres**: `uc_registry_dated` view altered to add `app_order_id`
  and the `'app'` `invoice_location` state — applied directly via
  `erp-sync/api_views.sql` against Supabase (idempotent, drop-view/create-view),
  verified against live data before and after.
- No new Firestore collections; `line_image` is a new field on the existing
  order-lines subcollection, nullable, no migration needed for existing docs.

---

## Current Status — V7.19 CLOSED as of 2026-07-30

Commit chain `81ed82d`→`d06cb78` (25 commits), all deployed. V7.19 did not do
what "Where V7.19 starts" (below, now historical) planned — no order-planning
work happened this cycle. Instead the cycle was **the Mailchimp retirement**
end-to-end, plus a run of real bugs CuiLing hit while actually invoicing —
which is exactly the kind of divergence this doc is supposed to record rather
than paper over.

### The numbers

| | |
|---|---:|
| Commits | 25 |
| Mailchimp contacts backfilled | 0 → **2,460** |
| WordPress signup capture | Mailchimp popup → app popup, **fully cut over** |
| ERP customers/suppliers imported to app | new one-click flow, JES codes deduped |
| Duplicate customer merge tool | didn't exist → built, verified |
| Invoice allocation | broken for **every** order → fixed (schema-permission bug) |
| Bugs CuiLing hit and reported | 3 (duplicate order, can't invoice from SO, this permission error) |

### 1. Retiring Mailchimp — the actual multi-week thread of this cycle

Started as "download and clean the mailing list," became a full migration,
because every step surfaced the next thing that needed doing:

- **Cleaned and merged two Mailchimp audiences** (trade + retail, 2,490 raw
  rows) into one deduped set — 2,460 unique contacts, most-restrictive status
  wins so an unsubscribe/bounce in either audience suppresses the merged
  record. Countries and tags normalised; UTF-8 preserved for Chinese company
  names.
- **New `marketing_contacts` Firestore collection**, deliberately separate
  from `customers` — some people are in both, and the owner wanted to
  organise them on his own terms rather than merge on sight.
  `possible_customer_match` links a contact to a real customer (31 matched by
  email at import) without merging the records.
- **Hit, and recorded, a gotcha that will recur:** the importer used the
  Admin SDK, which bypasses Firestore rules — so the 2,460 docs existed but
  the browser (client SDK, under rules) couldn't read them until a
  `marketing_contacts` rule was added and *published* (a separate step from
  `git push` — Firestore rules don't deploy with the app).
- **`/api/subscribe`** — a public Netlify edge function so WordPress signups
  land in the same collection. First time this app authenticates to
  Firestore as the service account from a public endpoint (minted Google
  OAuth token) rather than the caller's own token. Shipped once, broke once
  in prod (`"pkcs8" must be PKCS#8 formatted string` — env-var UIs mangle
  multi-line secrets every possible way), fixed by rebuilding a canonical PEM
  from the base64 body regardless of formatting, verified against all seven
  manglings.
- **WordPress capture, done in two stages because the situation changed
  mid-cycle.** First: an invisible **mirror** snippet that copied whatever
  the existing Mailchimp popup collected, so the two ran in parallel with
  zero UX change. Then the owner **cancelled the Mailchimp plan** — which
  did *not* stop the popup (Mailchimp-for-WooCommerce's connected-site
  script kept rendering it) — so the mirror was promoted to a full cutover:
  a new on-brand popup posting straight to the app, plus a `.mc-modal`
  suppression rule so the dead Mailchimp popup stops appearing. Both
  snippets live in Elementor Custom Code, no plugin changes.
- **Marketing Contacts page** grew from read-only to a full workspace:
  edit/delete/bulk-delete, Type merged into tags (was 100% redundant —
  every one of 501 "Type" values already existed as a tag), two stat tiles
  doubling as one-click filters, and a bulk **"Add to Customers"** action
  that promotes a contact into a real Customer record.
- **Left open:** the static Mailchimp *footer* form still posts to the now-dead
  Mailchimp list (the mirror still captures the email, but the visitor sees an
  error); Mailchimp-for-WooCommerce can be disconnected/removed now the account
  is gone.

### 2. Three real bugs, found by CuiLing actually invoicing

- **Duplicate orders.** Opening New Order / Direct Invoice / Import PI right
  after viewing an existing order silently copied that order's data into the
  new one — `/shipments/new` and `/shipments/:id` render the same component
  instance (React Router doesn't remount it), and the reset effect only ever
  fired on the *edit* path. One duplicate (SO260032, a copy of QU260709) was
  already live; deleted after confirming it carried no invoice number.
- **"Can't generate a sales invoice from an SO."** Three separate things,
  found only by tracing each one: (a) there was no prominent way to raise an
  invoice from an order — only a small "Allocate" link deep in the form, now
  a **Raise Invoice** button next to Proforma Invoice; (b) the Sales Invoices
  "awaiting" list only showed `shipped`/`delivered` orders, hiding
  app-created SOs sitting at `confirmed`/`ready` — widened to any committed
  status; (c) 5 JES-imported orders had their SI number sitting in the
  *doc-number* field instead of the invoice field, so already-invoiced orders
  were wrongly flagged as needing one — now excluded either way.
- **"Permission denied for schema raw" on every Allocate/Raise Invoice
  click.** The real blocker. `allocate_sales_invoice` reads `raw.salesinvoice`
  to derive the next SI number, but `service_role` (what the app connects as)
  has zero grant on schema `raw` — confirmed directly against Supabase, not
  guessed. Every curated ERP view works around this because a Postgres view
  runs with its *owner's* privileges by default; this was a plain function,
  so it ran as the caller instead. Fixed with `SECURITY DEFINER` (the same
  pattern already used in `bank_accounts.sql`), applied via the SQL Editor
  (a live DDL change needs the owner's own hand) and verified with a
  throwaway read-only function — deliberately avoiding calling the real
  function even inside a rolled-back transaction, since `uc_registry.uc_no`
  comes from a plain sequence that a rollback would not undo.

### 3. ERP Lookup kept growing

- Result cap became user-selectable (50/100/200/500) instead of fixed at 50.
- **Per-line markup/discount** surfaced for the first time — a genuinely
  separate mechanism from the header-level order discount (a line can be
  marked up or down independently), previously invisible because the raw
  column existed but no curated view selected it.
- **Invoice discount/deposit/balance-due** promoted from a drill-down-only
  view to columns in the main Invoices list.
- **Est. Ship Date** restored to the order/PI — it existed on the old
  JES-native PI and was dropped when the app rebuilt its own PI layout; now
  also extracted automatically when re-importing an old PI PDF.
- **One-click import**: old JES customers and suppliers can be selected and
  imported straight into the app's own `customers`/`suppliers` collections,
  deduped on `erp_code` so re-importing (or an already-linked code) never
  creates a duplicate.
- Country dropdown gained Pakistan, Estonia, Latvia, Lithuania, Belarus and
  ~35 others found by checking which countries actually appear in customer
  data but were missing from the list, rather than guessing.

### 4. A general-purpose duplicate-customer merge tool

Didn't exist before this cycle — a duplicate customer could previously only
be deleted outright, silently orphaning its orders/quotes/portal account.
Now: pick a survivor, preview exactly what will move and which fields will
fill in (survivor wins, arrays union, nothing already set is overwritten),
confirm, and the duplicate is repointed and removed. Shipped with one UI bug
(the modal stayed open with a false "merge into itself" error after a
*successful* merge, because closing it was never wired into the
navigate-after-success path) — fixed the same day.

### 5. The Sales Invoice gained the chop, matching the SO and quote

The printed Sales Invoice had an empty signature box — the Proforma Invoice
and quotations already stamp the company chop there (one asset, uploaded once
in Settings → Quote branding), the SI print was just never wired to read it.
Same asset, same placement, same "missing chop prints unstamped rather than
failing the page" fallback as the PI.

### Deployment notes

- **New Firestore collection:** `marketing_contacts`, plus its (separately
  published) security rule.
- **New Netlify edge function:** `subscribe.js` (`/api/subscribe`), needs
  `FIREBASE_CLIENT_EMAIL` + `FIREBASE_PRIVATE_KEY` env vars (set this cycle).
- **New Postgres:** `allocate_sales_invoice` altered to `SECURITY DEFINER`
  (applied directly via Supabase SQL Editor; repo's copy updated to match).
- **New WordPress:** two Elementor Custom Code snippets — the live signup
  popup and the (now largely redundant, but harmless) mirror. Neither
  touches a plugin.
- Every domain-logic change this cycle (contact promote, customer merge,
  ERP import) was verified against **live Firestore with throwaway
  fixtures** before shipping — created, asserted on, cleaned up — not just
  parsed. `qa/`'s no-undef lint ran on every touched file.

---

## Current Status — V7.18 CLOSED as of 2026-07-24

Commit chain `fffb566`→`7a9f67b` (35 commits), all deployed. V7.18's theme is
**crystals become a bill of materials** — the one inventory class with no BOM
gets one, mostly by derivation rather than data entry — and, in its second
half, **the invoicing paths the business actually uses became visible to the
app**, which is not what the cycle set out to do but is what CuiLing needed.

### The numbers

| | |
|---|---:|
| Commits | 35 |
| Products with a crystal BOM | 0 → **281 of 288** |
| — derived directly from the ERP | 182 |
| — inferred (predecessor route / sibling format), confirmed by the owner | 99 |
| — need manual entry (no ERP history) | 7 |
| Crystal stones with a colour resolved | 0 → 81, plus 39 decided accents |
| Colour cross-reference | closed — 0 flagged, 0 undecided |
| CuiLing / owner issues fixed | 8 |
| XiangXia exports shipped | 2 |
| Bugs I shipped and self-caught | 12 |

### 1. Crystals decompose, and the plan under-described how much

The opening plan proposed one BOM row per product with "colour resolves from
the order line." True for a plain colourway, wrong for a mix — a mix is a
per-model recipe with real quantities, confirmed against the ERP job-order BOM
(`D0092` Fan-Out Peacock: 22 stones, 13 octagon + 9 chaton, identical across
four job orders spanning 2023–2026). The shape that survived is two layers: a
**skeleton** of positions keyed on `(shape, size)` — including hole count, since
a one-hole and a two-hole stone of the same size do not substitute — and an
**allocation** per mix code on top of it. Family (which supplier fills a
position) sits in the allocation, not the skeleton, after keying the skeleton
on family first produced ten false disagreements — `D0046` Lighthouse needs six
14 mm octagons in *every* colourway, Bohemia in some, Swarovski in others, and
that is one skeleton with two allocations, not two skeletons.

The owner caught the sharpest version of this directly: `M0005`'s BOM said
three stones were all octagons, and the owner named the ERP truth — 2 octagons,
1 chaton, 1 oval — from having actually seen the crystal. Swarovski 8102 is an
oval; the shape table had defaulted every unclassified pattern to "octagon,"
which is worse than leaving it unknown, since shape is exactly what decides
whether two stones can substitute for each other.

### 2. The rescue — 100 proposals, 99 confirmed and written

107 products had no BOM because the ERP had never built that *exact* product
code — not because the stones don't exist. The owner confirmed both inferences
needed to close the gap: a route change (`D0018-001` sold today, `U0018-001` in
the ERP — same figurine, Swarovski swapped for Bohemia when stock ran out) keeps
its stone *count*, and a format change (`-236` music box vs `-001` freestand)
keeps its crystal content outright. 99 of 100 candidate products were written,
badged `erp-rescue` rather than `erp` in the editor — an amber "inferred —
please check," because the stone counts are trustworthy and the supplier of
each stone may not be. Mix recipes were copied only where the source route
matches what the product still sells; the 12 where it doesn't (the recipe would
name a Swarovski code for a Bohemia product) are left undefined rather than
translated by guesswork, joining 19 products where the app offers a mix nobody
has ever ordered. 7 products remain with no ERP history at all and need
entering by hand.

### 3. The colour cross-reference closed, mostly on data the app already had

108 `(family, size, suffix)` entries resolved to 16 exact matches (the Bohemia
item names embed the app's own colour code), most of the rest by name-matching
against the ERP's own words, and a handful only by the owner directly — a
colour code turned out to be a **slot**, not a physical colour: Bohemia `GR` is
Aquamarine, Swarovski `GR` is Antique Green, and both are correctly `GR`.
Grade turned out to be a second axis hiding in the same field — `C1` and `CL`
are both "Clear," and only consumption data (which colourways actually use
each stone) could separate Asfour 1080 (`CL`, the retired-Spectra substitute)
from Asfour 1032 (`C1`, unrelated despite sharing a supplier). 39 Swarovski
chaton colours were confirmed as accents that will never get a library code —
correct, not incomplete, since a colour that cannot be ordered alone should
have no slot to be offered by mistake.

### 4. Requirements, editors, and the silent gap that mattered most

Crystals now compute in `computeRequirements` alongside components — a mix
resolves its recipe, a plain colour resolves by `(shape, size, colour)` against
stock, and an unresolved stone becomes a warning, never a silently satisfied
zero. The sharpest version of that principle: a product with **no** crystal BOM
used to contribute nothing and warn about nothing — indistinguishable from a
product that genuinely needs no crystals. 107 of 288 products were in that
state (before the rescue), and none of them are actually crystal-free. Fixed to
warn always, because there was no state to opt out of.

The Crystal BOM editor (replacing the old Crystal Mixtures card, which stored a
colour list with no quantities from a marketing CSV the job-order BOM
contradicts) flags a recipe that doesn't sum to the model's stone count, a
crystal code the stock list doesn't carry, and a mix nobody has ordered — empty,
not zero. A stock item's own colour, previously a read-only badge, is now
editable, because populating 81 of them in bulk produced 10 proposals that only
a human could confirm and there was no way for a human to do it.

### 5. How the business actually invoices — two paths, not one

**Wholesale**: sales order first, deposit and confirmation, production, then the
invoice is raised **from the SO** once goods are ready to ship. **Retail**
(Amazon, web, small Alibaba): no sales order at all, invoiced directly, finished
goods tracked on ChunCi's Excel sheet rather than in the app. Neither fact is
derivable from the schema — both came from the owner describing how the team
actually works, on 2026-07-23 and 2026-07-24.

The SO-number fix (below) generalised the first, correct statement — "new SO/SI
are raised in the app only" — one step further than the business goes: it
auto-allocated an SO for a Direct Invoice too, minting a sales-order number for
a document that by design has none, out of a series that has to stay gapless.
Caught the next day when the owner described the two paths in full, and fixed
by scoping auto-allocation to the wholesale form only. Worth recording the
shape of the mistake, not just the fix: a true general rule, applied without
knowing the exception, generalises wrong.

### 6. Eight fixes for CuiLing

- **SO number never filled on create** — only ever came from a manual button,
  guarding against a JES collision that no longer applies now the app is the
  sole source for 2026. Auto-allocated on create for wholesale orders; **not**
  for Direct Invoices (§5).
- **Order edits silently reverting** — "changed 3 times, still shows the first
  input." `saveOrderLines` skipped any line with no id (new lines vanished) and
  threw on any line whose doc no longer existed, which failed the *entire*
  batch — one phantom line broke every future save on that order, while the
  header saved fine, which is why it looked like nothing had happened. Rewritten
  to reconcile the subcollection to the form instead of updating line-by-line.
- **Order total frozen at the imported PI value** — one field did two jobs, the
  "PI stated" cross-check reference and the order's actual stored total. Split
  in two; the real total now recomputes from the lines on every save, per the
  owner's instruction that it should follow what she edits.
- **Direct Invoice invisible after creation** — the Sales Invoices page lists
  orders that have an SI, plus un-invoiced ones that are shipped/delivered; a
  fresh direct invoice with neither matched no bucket. The invoice number is now
  allocated automatically right after the order commits (never before, so a
  failed create cannot burn a number).
- **The wholesale path had no visible action** — the only prominent button on
  Sales Invoices raised a *retail* invoice, the minority case. Each
  awaiting-invoice row now has an explicit "Raise invoice →" that opens the
  order and focuses the invoice field, rather than allocating in place (most of
  those orders were already invoiced in JES; a one-click allocate here would
  burn numbers on top of that).
- **A PI line sliced across a page break** — the print CSS had no page-break
  rules at all. Added, along with repeating column headers on later pages.
  Reproduced in a real rendered PDF (52 mixed-height rows through headless
  Chrome) to confirm the fix doesn't regress it; could **not** reproduce
  CuiLing's exact artifact, so this is "cannot recur," not "confirmed cured" —
  worth her re-printing the same invoice.
- **No signature on the PI** — the company chop already existed for
  quotations; the PI now places it the same way, so neither document needs
  hand-signing.
- **Payment Terms missing** — JES printed it, the app never carried the field.
  Added to the order, both prints, with a preset list for the common terms.

### 7. Two exports for XiangXia

A production order's components export to CSV — the columns depend on the
order's stage, since that is what it actually holds (a full preview before
reserving, just code+qty after). The PI exports to CSV with a **separate**
unpriced file for the factory floor — two buttons rather than a checkbox, so
the choice survives as the filename once the file is sitting in Downloads.
Checking the unpriced output caught a bug in the *shared* CSV helper used by
every export in the app: the formula-injection guard treated any leading `-` as
dangerous, so a negative number like a shortage or an adjustment was written as
text and could not be summed in Excel. Fixed for every export, not just this
one.

### 8. One rule in two places, twice, and twelve bugs shipped

The crystal shape and colour rules exist once in Python (the derivation) and
once in JS (the app, for resolving a live order). They drifted twice — hole
count landed in one copy and not the other, and later the Spectra/malformed-code
fix did the same — both silently breaking every plain-colour resolution the
second the copies disagreed. A test now pins the malformed-code case so the
next drift fails loudly; the actual fix (one source of truth) is still owed.

Twelve bugs across the cycle, all self-caught before or immediately after
shipping: a fixed-width prefix slice, a string-max where the latest revision
was needed, a colour-matching script that read its own prior output as ground
truth, a substring match that took a product noun for a colour word, an empty
array treated as a real recipe, a missing `else` that made 107 products report
"no crystals needed" instead of "no answer," a save-confirmation UI gated on
the wrong state, the two cross-language drifts above, a matching rule applied
to only one of two code paths, the Direct-Invoice SO bug (§5), and a missing
`useRef` import that would have been a blank page in production. None were
visible to the build; all were caught by running the thing and looking at the
output — screenshots, headless renders, or a throwaway write against real
Firestore, verified and then undone.

### Deployment notes

- **New Firestore fields:** `range_products.crystal_components` (positions,
  mixes, source, rescued_from), `crystals.colour` (81 of 180 filled),
  `orders.pi_subtotal`/`pi_total` (split from `subtotal`/`total_amount`),
  `orders.payment_terms`.
- **New settings reuse:** the PI now reads `settings/quote_branding.stamp_url`,
  the same chop already used on quotations — no new upload path.
- **`crystal_mixes` (legacy field)** cleared on every product that got a real
  BOM; 7 products (the ones with no ERP history) still carry it, harmless but
  unread.
- **No new env vars.**
- **`qa/` gained:** `bundle-headless.mjs` (stub Firebase so pure logic runs in
  Node), the SO/SI allocation guards, the CSV-output checks (including the
  formula-injection fix), and `pi-pagination.mjs` (real Chrome → real PDF →
  rasterised pages, looked at by eye — `qa/out/` is gitignored, regenerable).

---

## Where V7.19 starts

**Order planning — the plan's last step, deferred here for scope, not
difficulty:**

1. **Add the on-order term.** Today's shortage is `required − available`; it
   needs to become `required − available − on_order`. The mechanism to match a
   PO line to a stock item already exists and is proven in production
   (`poReceive.js` matches by code across all three inventory classes at
   receive time) — reuse it rather than requiring anyone to go back and link
   PO lines by hand. Show on-order as its own column next to Available, not
   folded silently into one number, so a shortage that drops is visible as
   "why," not just "less."
2. **Decide which PO statuses count.** Live data: 3 `draft`, 8 `issued`, 0
   received. Default to `issued` only — a draft is an intention, not a
   commitment — but confirm CuiLing doesn't already treat a draft as
   committed in practice.
3. **Timing has no home yet.** No PO carries an expected-arrival date, so
   "on order" as of today has no way to know whether it lands before or after
   the ship date it's meant to cover. Components already carry
   `lead_time_weeks`; POs carry nothing. Flag this on screen rather than
   inventing an ETA model before hearing how delivery is actually tracked.
4. **Warn on the unmatched, don't drop it.** Two open PO lines are coded
   `MISC` and match no inventory code by design — they must surface as a
   warning, the same discipline as every other silent-gap fix this cycle,
   not vanish from the on-order figure.
5. **Confirm the feature is worth building at all.** 11 purchase orders exist
   in the app today. The crystal half of this already pays for itself — four
   Bohemia codes on order are worth roughly as much as what's in stock for
   them right now — but the general case depends on POs being raised in the
   app rather than outside it. Worth one line from the owner before spending
   the effort.

**Also carried forward, unresolved:**

- **XiangXia** — wastage (the oldest open question in this project, still
  unanswered); the 3 skeleton anomalies (`0383` Duckling, `0086` Flower Fairy,
  `0465` Pocket Crown); the 2 unclassified crystal patterns (`#8015/20`,
  `#8641/20`); and on packing, which columns are measured vs calculated and
  where music-box/mobile packing is tracked.
- **The owner** — re-print the 52-line invoice that showed the sliced amount,
  to confirm the page-break fix actually cured it (the repro could not
  reproduce her exact artifact, so this is unverified); confirm the chop
  prints where expected; the 19 products with an undefined mix and the 7
  needing manual crystal entry, whenever someone has time.
- **Not fixed, only noted:** every order created via `handleCreate` is tagged
  `source: 'imported_pi'`, including Direct Invoices that were never imported
  from anything. Harmless today (a display hint and a fallback), a mislabel
  that needs `normOrder`'s taxonomy widened to fix properly.
- **One rule, two languages.** The crystal shape/colour logic still lives
  separately in `migration/derive_crystal_bom.py` and `src/crystalBom.js`. It
  has drifted twice. Worth collapsing to one source before a third drift ships.

---

## Current Status — V7.17 CLOSED as of 2026-07-21

Commit chain `bfb6ad2`→`e3ae9d7` (43 commits), all deployed. V7.17's theme is
**the app becoming the live one** — the mirror made current, the first
financial record written to Postgres, and the documents the team sends
generated rather than hand-assembled.

### The numbers

| | |
|---|---:|
| Commits | 43 |
| Sync, before → after | 4 h 31 m → **59 min** |
| Rows the first incremental run pulled | **52**, not 12.5 M |
| Registry rows that gained a date | 3,535 |
| UC/SI anomalies investigated | 4, all closed |
| Data errors found in the registry | 3 |
| Bugs I shipped and had to fix | **4** |

### 1. The sync is current, and the first run was nearly a disaster

`tables.yaml` said incremental but every watermark was NULL, and `sync.py`
builds no `WHERE` clause without one — so the "first incremental run" would
have pushed all 12.5 M rows through UPSERT instead of TRUNCATE+INSERT, slower
than the full load it replaced. Caught before the LAN trip by checking
`meta.sync_state` rather than trusting the config. `seed_watermarks.py` writes a
seed proven safe against the source; the run then pulled **52 rows in 59
minutes**, every count matching what was measured beforehand.

**Correction carried from V7.16:** `JobOrderBOM` was called the last obstacle to
a fast sync on a ~27-minute estimate. Alone it takes 6.5. The real cost is 486
small tables at ~6 s of fixed overhead, 286 of them empty — that is the V7.18
lever, not the probe.

### 2. Invoice numbering stopped depending on a hardcoded seed

`JES_SI_SEED_BY_YEAR` read 93 while CuiLing had already issued `SI260094`, so
the app's first invoice would have silently reused her number. Fixed, then
removed as a concept: `allocate_sales_invoice` in Postgres derives the next
number from the greater of what the app has issued and what the mirror shows
JES issued, and allocates the UC in the same transaction. Two failure modes gone
— a stale seed, and a UC burned with no invoice behind it.

`app_sales_invoice` is the first financial record the app writes to Postgres.
Orders stay in Firestore; the invoice *fact* lands beside `uc_registry` and the
mirror, with a reconciliation on the Sales Invoices page so the copy cannot
drift silently.

### 3. The UC registry, substantially rebuilt

- **Dates.** `doc_date` was NULL on all 3,695 rows and had never been
  populated. Now derived from the invoice — 3,535 rows gained a real date.
- **Source** was three questions in one dropdown. `ERP` never meant "in JES"
  (Online Shop, Alibaba and Amazon invoices are all in JES too); it meant bulk
  B2B, so it is `Wholesale`. `App` was written by code and chosen by nobody.
  Where an invoice actually lives is now derived, not typed.
- **Sortable columns and filtered CSV export**, both server-side — the list is
  capped at 1,000 of 3,695, so client-side would have sorted and exported a
  slice while looking like the whole registry.
- **Three data errors found and two corrected**, plus the `UC4657` typo.

### 4. Four UC/SI anomalies, and what they turned out to mean

| | cause | registry |
|---|---|---|
| `UC4657` | a void JES confirmed and cannot reverse | correct |
| `UC4438` | a real split whose `(A)` suffix `siref` drops | correct |
| `UC4647` | a mis-keyed `siref` | correct |
| `UC4623` | a genuine registry typo | **corrected** |

Three of four were JES-side artefacts it cannot fix. **The registry was right
more often than JES was** — the opposite of the assumption this cycle began
with, and it retrospectively justified joining `uc_registry_dated` on `jes_si`
rather than `siref`, which would have mis-dated `UC4648`.

Also: Cindy's correction on `UC4629` did not reconcile (HK$73,000 belonged to
`UC4624`). Raising it rather than applying it avoided double-counting HK$41,500.

### 5. Documents the app now generates

- **Full-range trade catalogue** as a real PDF, priced per trade account from
  `ws_discount_pct` and their currency. Three columns, grouped by theme, sorted
  by code, with Retired Stock and Concept marked — the two states a buyer
  cannot infer from a photograph.
- **Filtered CSV exports** for POs, the registry and invoices, with a UTF-8 BOM
  so Excel does not mangle 容興竹木製品有限公司, text-forcing so it does not eat
  `0001-179`, and formula guarding on free-text fields.
- **Packing list** gained the net-weight field its printed columns had always
  had and nothing ever filled.

### 6. The ERP became a source, not just a reference

Item-master images wired into ERP Lookup via signed URLs (22,437 of 29,263
filenames resolve; the rest the ERP references but never had). Figurine import
from the JES item master, from both the Range page and the lookup rows, merging
every variant's BOM because no single JES screen shows the merged result.

### 7. Four bugs I shipped, and the process change that followed

`useMemo`, `enumerateRangeSkus` and `listUc` were all used without being
imported. The third blocked Cindy from saving anything in the UC registry and
was live for hours. A `flex: 1` left over from a previous layout shredded the
catalogue across three deploys.

Every one was invisible to the check being used: **esbuild parses; it does not
resolve identifiers and it does not lay out.** A full esbuild *bundle* catches
unresolved imports but not a free variable.

So `qa/` now exists — Node fetched into scratch in ten seconds, a headless PDF
render rasterised to a PNG, and `eslint.no-undef.mjs`. The rule that made this
cycle expensive is written into `CLAUDE.md`: verify by running the thing, and
say plainly what was and was not checked.

### 8. Scope that got smaller by asking

- **The 31 March valuation** is four spreadsheets and one JES balance, not the
  1.15 M-row movement ledger. Only crystal is accurate in JES; metal, packaging
  and purchased materials live in the app already; B2C finished goods are
  ChunCi's sheet and the one input with no home yet.
- **The crystal gap** was not 271 vs 180. 143 codes are dormant; 128 are active;
  **17 are missing from the app**, nine of them one partially-migrated family.

---

## Where V7.18 starts

**Step 2 of the crystal work, which is the cycle's spine:**

1. **Import the 17 missing crystal codes** —
   `erp-sync/inventory/crystal_missing_import.tsv` is paste-ready. The JES
   balances in it are a starting point, not a count.
2. **Colour cross-reference** — app `PI` ↔ ERP `005`. Derivable from the ERP
   item name, which carries the colour word; build by name match, check by eye.
3. **`crystal_components` on the product**, holding
   `{ series, pattern, size, qty }` — colour resolves from the order line,
   because crystal codes decompose. One row where the ERP needs 34.
4. **Seed it from the ERP** — `previewErpProduct` already extracts the ST lines
   and discards them.
5. **Extend `computeRequirements`** so crystals appear beside components.
6. **Order planning** — requirement − available − on-order.

Reserve and production issue need no work; they are generic over the inventory
class and start functioning the moment the BOM exists.

> **Corrections from doing it (2026-07-22).** Three of the six steps above are
> wrong as written — see "V7.18 — the running record" below for the evidence.
>
> - **Step 1 is not the blocker it looks like.** Only 4 codes stand between the
>   derivation and a working requirement, one of which (`C01-1028-32-019`) is
>   not on the list. The other 13 are stock accuracy, and three of the four have
>   not moved since 2013 — importing a decade-old balance would silently satisfy
>   requirements instead of showing a gap.
> - **Step 2 is not one table.** The suffix is family-scoped: `-005` is Rosaline
>   in `BDC-8232` and Rose in `C01-1028`. Key on `(family, size, suffix)`.
> - **Step 3 is two layers, not one.** A *skeleton* of positions keyed on
>   `(shape, size)` including hole count, plus an *allocation* per mix code.
>   "Colour resolves from the order line" holds only for plain colours; a mix is
>   a per-model recipe with quantities. Family belongs in the allocation, not
>   the skeleton, or interchangeable stones read as different products.

**Waiting on people:**

- **XiangXia** — how wastage is actually applied. JES has a job-order-level
  `Wastage %`; if it is per-job it belongs on the calculation, not the BOM line.
- **Cindy** — the 31 March cost basis, and which year end.
- **CuiLing** — the rule that new SO/SI are raised in the app only. Until the
  next LAN sync that rule is the only thing protecting the invoice number.

**Carried forward:**

- **Never run:** the first live invoice allocation should produce `SI260095`.
  The whole Postgres path is verified against the database and unexercised by a
  human.
- The catalogue's pre-flight names products whose variant descriptions cannot be
  told apart — a finite worklist that shrinks as they are filled in.
- `JobOrderBOM` is the last table on full sync; the 486 empty-table pass is the
  bigger prize.
- **169 ambiguous duplicate images**, `poReceive.js` first-wins on duplicate
  codes, superseded alloy codes, and the inert customizer iridescence work.

### Deployment notes

- **New Supabase objects:** `app_sales_invoice` + `allocate_sales_invoice()`,
  views `uc_registry_dated` and `erp_sync_status`.
- **Data migrations applied:** `ERP`→`Wholesale` (2,901 rows), `App` source
  cleared (2), `UC4657` remark typo, `UC4623` invoice number.
- **No new env vars.**
- **`qa/` needs no install** beyond a scratch Node; eslint is deliberately not a
  project dependency.

---

## V7.18 — the running record

Theme: **crystals become a bill of materials.** V7.17 made the data current;
V7.18 is about the app knowing what a figurine is actually made of, and
answering "can we make it" for the one inventory class that had no BOM at all.

The opening sequence is in "Where V7.18 starts" above. What follows is what has
happened in this cycle so far.

### How an invoice is actually raised — two paths (owner, 2026-07-24)

Not derivable from the code, and it decides how SO and SI numbers behave.

**Wholesale.** Sales order first. Then the customer pays a deposit and
confirms, and production starts. When production is finished and the goods are
ready to ship, **the invoice is raised from the SO** and the customer pays the
balance.

**Retail** — Amazon, web orders, small Alibaba. **No sales order at all**; the
invoice is issued directly to keep the process simple. The one operational
difference is that finished goods come off **ChunCi's Excel sheet**, not out of
the app — consistent with `CLAUDE.md`'s note that JES stock is not maintained
except for crystals.

Three consequences, all now enforced:

| | wholesale | retail (Direct Invoice) |
|---|---|---|
| sales order number | allocated on create | **never** — there is no SO |
| invoice number | a later, deliberate act | allocated on create |
| finished-goods stock | the app | ChunCi's Excel sheet |

The SI half was already right by accident of reasoning — invoicing "when you
invoice it, not when it is created" is exactly the wholesale rule, and the
Direct Invoice page exists precisely because retail does not follow it.

The SO half was **wrong and had to be fixed**: auto-allocation was applied to
every new order including Direct Invoices, so a retail sale minted a sales
order number for a document that does not exist — out of a series that is
gapless. Now skipped when the form is the Direct Invoice one.

Worth remembering the shape of this mistake: the SO change was made from a
correct statement ("new SO/SI are raised in the app only") that simply did not
mention the retail path, so the code generalised a rule further than the
business does. The two-path picture is the sort of thing that has to be asked
for; nothing in the schema implies it.

### Crystals decompose, and the plan under-described how much (2026-07-22)

The plan's step 3 proposed `{ series, pattern, size, qty }` with "colour
resolves from the order line". That is right for a plain colour and wrong for
everything else, and the owner said so before any code was written: each colour
variation has a different configuration, and MX/AX/GX/M1 are mixtures whose
contents differ per model.

The job-order BOM confirms it. `D0092-001` Fan-Out Peacock, per unit:

| variant | Bohemia 8232/14 octagon | Swarovski chaton 1028/18 | total |
|---|---|---|---:|
| `GC1` / `RC1` | 13 × Crystal | 9 × Crystal | 22 |
| `CAX` | 8 Aquamarine, 5 Blue AB | 5 AB.BL, 4 Blue Zircon | 22 |
| `GMX` | 8 Crystal + 1 each of five | 4 Crystal + 1 each of five | 22 |

**Twenty-two stones every time, thirteen octagons and nine chatons every time.**
Only the colour allocation changes. Checked across four job orders from 2023 to
2026 at quantities 2, 12, 36 and 36 — identical per-unit figures every time.

So the shape is two layers, not one: a **skeleton** of positions, and an
**allocation** per mix code. Both were already in the ERP with real numbers.

`src/data/crystalMixes.json` — 187 models, built from a legacy website CSV —
says `MX` on that model is two colours. The BOM says six across two families.
**That file is wrong and was not used.** It had also been written into Firestore
on 66 products; those are now cleared.

### The prefix letter is a crystal-sourcing route, not part of the design

`D0243` and `U0243` are both "Giant Sunflower - A - Free Stand". The numeric
stem is the design; the letter is where the stones come from:

| route | fills the 14mm double-hole position with | status |
|---|---|---|
| `U` | Swarovski 8016 / 8116 | **stock exhausted** |
| `D` | Bohemia 8232 | the successor, live |
| `M` | Bohemia + remaining Swarovski *single* hole | live, burning down stock |
| `A` | Asfour 1080 | live |
| `H` | Bohemia heart 3130 | live, hearts only |

`M`, `A` and `H` all first appear in 2022–2023 — the response to Swarovski
supply ending. Across designs with both routes, `D` is the more recent in **213
stems against 21**: a one-way migration, not a preference.

**This needs no modelling in the app.** The Range already holds only the live
route — the owner confirmed the app has `D0243` and not `U0243`, and the four
remaining `U` designs are the single-hole and all-chaton survivors. An earlier
draft of this work proposed a supersession model; it was scrapped as
over-building once that was clear.

### The derivation, and what it is worth

`raw.itemdetail` at latest revision, not `joborderbom` — it gives per-unit
quantities directly and turned out to be a strict superset (the job-order
fallback matched 0 additional codes). Cross-checked against the job-order
derivation on `D0092`: both give 22.

Before trusting it, the consistency question: do per-unit quantities agree
between job orders for the same code?

```
742  ERP codes matching an app product
408  built once — nothing to compare
334  built 2+ times, every job agrees
  0  disagree
```

`U0088-001-CGR` has **185 job orders spanning 2006 to 2026 across 14 different
order quantities**, all giving identical per-unit counts. XiangXia's BOMs have
been stable for twenty years.

100% invites distrust, so the same comparison was run over the whole mirror:
**177 code+item pairs do disagree.** None are in the app's Range. The
instrument works; our subset is genuinely clean.

### The skeleton is keyed on shape and size, not family

Keyed on `(family, size)`, ten product+plating combinations looked like they
needed different stone counts across colourways. Seven of those agreed on the
total and differed only in *which supplier filled a slot* — `D0046` Lighthouse
needs six 14mm octagons in every colourway; `GC1` takes all six from Bohemia,
`GX` takes four from Swarovski.

Re-keyed on `(shape, size)`: **270 → 277 agreeing, 10 → 3 disagreeing.** Family
moved down into the allocation, which is also what makes a future route swap an
allocation change rather than a new product.

The three survivors are real and want XiangXia:

- `0383-001` Duckling — `CBL` needs 1 stone, `CGO` needs 2
- `0086-001` Flower Fairy (Heart) — `GC1` needs 9, `GPI` needs 10
- `0465-001` Pocket Crown — `AB` uses chaton 26, `C1` uses chaton 24

The first two look like item-master errors; the third is a real size change.

### Shape was being guessed, and the owner caught it

The shape table mapped a handful of patterns and **defaulted everything else to
"octagon"**. The owner checked `M0005` — "2 octagons of 14, 1 PP32 chaton and 1
oval crystal" — and the app called the oval an octagon. Swarovski `8102` is an
oval; Asfour `1032` had been filed as a chaton and is an octagon substitute.

Shape is what decides interchangeability, so **a wrong shape is worse than no
shape**. Three changes:

- Shape now comes from the ERP's own words first. The item names carry them and
  nothing was reading them: `8721` Almond, `8781` Heart, `8805` Leaf, `8811`
  Snow Flake, `8815` Star, `8816` Moon, `8818` Star Fish, `8950` cashew.
- Patterns with no shape word and no confirmed entry are labelled by pattern
  number — `#8015 1h` — not assumed.
- **Hole count is part of a position.** One-hole and two-hole stones of the same
  shape and size do not substitute, and lumping them would have let the app
  propose a swap that does not fit.

Still unclassified, and needing a human: `#8015/20`, `#8641/20`, and two Spectra
`8290` codes whose ERP item code contains a literal space (`C01-801 220-002`),
which is a JES data error.

### Colours: the suffix is family-scoped

`-005` is Rosaline in `BDC-8232` and Rose in `C01-1028`. The cross-reference is
keyed on `(family, size, suffix)`, and keying it on `(family, suffix)` alone
merged `BDC-8232-0014` with `-0018` and made 22 of 69 entries look ambiguous.

Of 108 entries: 16 resolve exactly because the **Bohemia descriptions embed the
app's own code** — `Bohemia glass 8232/14(PI) double hole Rosaline` — 46 resolve
by name, 10 are flagged proposals, 35 are blank.

The 35 are **Swarovski accent colours the app's 17-colour library has no entry
for**: Amethyst, Garnet, Siam, Capri Blue, Jonquil, Black Diamond, Peridot,
Blue Zircon, Jet, Chrysolite, White Opal, Bordeaux, Antique Green, Golden
Shadow, Light Amethyst. The owner's reading: these are chaton accents that
complement a main colour and are never offered on their own — 30 of the 33 are
chatons, 3 are strass. So a blank is arguably correct: an accent that never
enters the library can never be offered as a mono colourway by mistake.

Worth revisiting: **Antique Green and Bordeaux also exist on the 8016
double-hole** with 10,371 and 30,277 in JES, so those two are main stones as
well as accents. *(Settled later the same day — see "A colour code is a slot"
below.)*

Also: the `crystals` collection is **not homogeneous**. 120 items are figurine
stones (`C01`/`BDC`/`C07`); 60 are raw Swarovski article numbers — beads,
pearls, steel components, fabric — with colours encoded Swarovski-style
(`001AB`, `001GSHA`), often several per item. The colour attribute does not fit
those and they were left alone.

### Only 4 crystal codes actually block anything

V7.17 measured 17 crystal codes as missing and left a paste-ready file. All 17
are still missing, but the derivation allows a better question: which codes do
the BOMs reference?

```
81  distinct codes the derived BOM needs
77  already in the app
 4  missing
```

Three are on the V7.17 list; `C01-1028-32-019` Light Amethyst is not. **So
importing the 17 is about stock accuracy, not BOM completeness** — a weaker
justification than the plan assumed.

And they were *not* imported, deliberately. Three of the four last moved in
**2013–2014**. Importing Blue Zircon at 4,101 would silently satisfy every
requirement against it; nobody would find out until someone reached for the
bin. A visible gap beats an invisible wrong answer — the same failure mode
`CLAUDE.md` already records for `itemwhbal`. Only `C01-1028-32-019` (18,566,
last moved 2024-11-25) is plausible rather than archaeological.

They also cannot be scripted in: `stock_qty` is owned by the stock ledger and
`importStock` writes a stocktake movement alongside the document. The app's
importer is the correct path.

### What was built

- **`crystal_components` on 181 products**, `{ positions, mixes, source }`.
  Collapsed across plating and brand — safe, because plating does not touch the
  stones. 3 skipped where that collapse was not clean, 104 have no derived
  skeleton yet.
- **A Crystal BOM editor** on the range form, replacing the old Crystal
  Mixtures card. Flags the three states that matter: a recipe that does not add
  up, a crystal code the stock list does not carry, and a mix nobody has ordered
  yet — **empty, not zero**.
- **Crystals in `computeRequirements`**, with their own table on the material
  requirements page and a `Kind` column in the CSV.
- **Editable stock details** — the colour attribute had been a read-only badge,
  so a wrong colour could not be corrected from the app at all. Writing a field
  the app gives no way to edit was the mistake.

### Packing: XiangXia's spreadsheet is a CBM correction

`pack_db估算.xls`, 8,900 rows. 286 of 288 products already had packing, so this
is an overwrite, not a fill:

```
78  not in the sheet
66  identical
62  value change
56  identical, sheet has multiple options
33  reference upgrade (safe)
```

**29 reference upgrades were applied** — stubs (`PB001`) replaced with full JES
codes (`P-PB001ROS-02-01`), no numeric field touched.

The dry run earned its keep: it proposed 33 and **four were wrong**. Both sides
were already full JES codes with different suffixes — `ROS` against `05WH`,
`-01-15` against `-02-01` — and `boxkey()` reduced them to the same family, so a
genuine box change read as a formatting fix.

The 62 value changes are mostly CBM with pieces-per-carton unchanged: 26 within
5%, **15 substantive**. `0370-001` is up 172%; the four Mini Sacred Angels
double. If the app has been understating CBM, freight estimates have been wrong.
Not applied — the filename says 估算 (estimate).

**Unresolved:** 66 products where the sheet offers 2–4 packings (gift box against
plain box) that the app's single `packing` object cannot hold. The variants
already carry an unused `packaging` field, which may be where it belongs.

### A missing crystal BOM was silent, across a third of the range

`computeRequirements` only computed crystals when `crystal_components` existed,
with no `else`. A figurine without one contributed **zero stones and zero
warnings** — indistinguishable from one that genuinely needs none. 107 of 288
products were in that state.

Before adding the warning, the question was whether it needs an opt-out: are
any products genuinely crystal-free? **None are.** 98 have crystal lines in the
ERP under some route or format, and the remaining 9 are the new concept block
plus `A061`/`A062` — designs named "Crystal Bulldog", "Crystal Heart". So a
missing BOM is always worth reporting and there is no state to opt out of. An
empty `crystal_components` counts as missing too, or it becomes a silent way
back into the same hole.

Same failure class as the empty mix recipe, and worse: that was one mix code,
this was 37% of the range.

### The rescue: where the other 107 should copy from

The stones exist; they are recorded against a code the app no longer sells.

```
 68  from another route (the U/A/H predecessor the product succeeded)
 32  from another format (the same figurine on a different base)
  7  no ERP crystal history at all
---
100  proposals, 67 of them clean
```

"Clean" means every source code agreed on the positions; the other 33 are
flagged for a human to pick. `migration/out/crystal_bom_rescue.csv` carries the
source ERP codes so each proposal is checkable. **Not written** — both rescues
are inferences and need XiangXia.

Two corrections came out of building it, and both improved the *existing*
derivation:

- **Pooling every candidate manufactured disagreement.** 80 of 107 looked
  inconsistent. Different routes and formats legitimately carry different
  stones, so the question is not "do they all agree" but "which single group
  should this copy from". Now picks the most recently built route, or the plain
  `001` format.
- **Some ERP item codes carry a space where the pattern number belongs.**
  `C01-801 214-002` is Swarovski Spectra `#8290/14`. Unparsed, those stones got
  their own junk position label and made products look like they needed
  different stones per colourway — `U0018-001` is 8 stones in every one of its
  14 colourways, only the family changes. Pattern and size now come from the
  item name when the code cannot carry them, and 8290 is classified an octagon
  on the evidence that it fills exactly the slot 8016/14 fills.

That lifted the direct derivation from 181 to **182 products**, cut plating
disagreements from 3 to 2, and removed the junk `#C01` label. Only `#8015/20`
and `#8641/20` remain unclassified.

### A colour code is a slot, not a colour

The single most useful thing learned this cycle, from the owner:

> Bordeaux is the Swarovski 8016/8116 stone in the **RE** slot; the substitution
> is Bohemia RE. Antique Green is Swarovski **GR**; Bohemia has nothing that is
> exactly Antique Green and its nearest is still called GR.

So Bohemia `GR` is Aquamarine, Swarovski `GR` is Antique Green, **and both are
GR**. The app records the position; the supplier fills it with whatever they
make. Neither needs a library entry, which removed two of the fifteen colours
that had looked like a gap.

**The same shape as the route letters.** Third time this cycle something that
looked like a property turned out to be a slot: the route letter, the colour
code, and then the clear grade below.

### CL is a grade, and four stones were assigned C1

> Spectra 8290/14 is the retired octagon used for CL, and the substitute for CL
> is the Asfour octagon 14mm. *(owner)*

`C1` and `CL` are both "Clear" — the difference is cut, and **no item name
states it**. Every one of these stones is called "Crystal" or "Clear", so name
matching assigned them all `C1`.

Settled against the ERP by reading which colourways actually consume each
stone, not by assumption:

| stone | evidence | |
|---|---|---|
| Asfour 1080/14 | CL 57 against 4 others | → `CL` |
| Asfour 1080/18 | CLA only | → `CL` |
| Spectra 8290/14 | CL 211 against C1 7 | → `CL` |
| Spectra 8290/20 | CL 9, rest clear stones in coloured designs | → `CL` |
| **Asfour 1032/14** | **C1 5 against C19 2** | **stays `C1`** |

Being Asfour is not what makes a stone `CL` — 1080 is the cheap octagon, 1032 is
not. Checking each code individually caught that; treating the family as one
would have got it wrong, the same mistake as defaulting every pattern to
octagon.

**Tian Hua `#1050/14` is `C1`** (owner). The ERP could not settle it: the only
`C07` code in the mirror, zero job orders, zero BOM lines. And its code borrows
Asfour's `1080` numbering while the name says `#1050/14`, which is exactly what
made it look like part of the cheap family. A fourth "column names lie" case,
alongside `lastupdateby` and the `_notuse` suffix.

It was briefly written as `CL` on an inference, then reverted to blank when the
owner said "probably", and only written once that became a decision.

### Accents are a decision, not an open question

> Medium Sapphire is BL. Light Peach, Light Colorado Topaz, Smoked Topaz, Light
> Rose and Vintage Rose are mostly chaton colours for accent and are never
> major. PE exists but is never used on figurines — only on the new crystal
> fabric flowers. *(owner)*

Medium Sapphire → `BL` is written; Bohemia had already proved it by writing
`(BL) … Medium Sapph`.

The rest join the accents as a **recorded decision** rather than a gap. An
accent complements a main colour and is never sold as a colourway of its own,
so the library has no code for it and should not: a colour that cannot be
ordered alone has no slot, and giving it one would let it be offered by
mistake. The review file now distinguishes `accent — no library slot (decided)`
from an unanswered question, and 39 stones sit in the first.

The `PE` detail is the sharp one: the code exists, so a matcher will happily
assign it. Only knowing it is for the fabric flowers makes Light Peach on a
chaton an accent instead.

**The colour cross-reference is closed:** 81 figurine stones with a colour, 39
decided accents, 0 flagged, 0 undecided.

### Bugs shipped and caught this cycle

Eleven, all mine, and none visible to esbuild or the build:

1. `left(joitemcode, 12)` compared a fixed slice against 11-character prefixes.
   The codes are not fixed width. Returned 0 matches.
2. Colour names taken with `max(itshortdesc1)` over ~29 revisions — a string max
   returns whichever sorts last, not the newest. Put a stale "Swarovski Strass
   #8016/14" name on four Bohemia codes.
3. The colour matcher **wrote its proposals back over its own input**, so a
   second run read its own guesses as exact matches: 16 became 73 with nothing
   verified.
4. A substring test matched a colour name anywhere in the string, so "Bohemia
   heart crystal #3130 Rosaline" matched `C1` on the product noun.
5. An **empty mix recipe contributed zero stones and reported no problem** —
   `if (mix)` is not enough, an empty array is truthy. The exact failure the
   editor's "nobody has ordered this mix yet" state exists to make visible.
6. **Cross-language drift**: the Python position key gained hole count, the JS
   did not, so every plain colourway resolved to nothing.
7. `BDC-8149-0014-001` is written `one  hole` with two spaces.
8. **A missing crystal BOM was silent** — no `else`, so 107 products reported no
   crystals rather than no answer. Same class as 5, across 37% of the range.
9. The "saved" badge on the stock editor was gated on `saved && !dirty`, and
   `dirty` compares against the *subscribed* item — so there was no feedback at
   all between clicking Save and the snapshot returning.
10. **Cross-language drift again**: 8290 and the name-pattern fallback went into
    the Python and not the JS. Caught this time by *looking for it* after
    number 6, not by accident.
11. The accent rule was added to only one of the two matching paths, so every
    stone resolving through the ERP colour table skipped it — all six of the
    owner's examples came back as CHECK proposals anyway.

Numbers 1–4 produced plausible-looking output and were caught by *reading it*.
5–8 and 10–11 were caught by `qa/mrp-crystals.mjs` or by checking deliberately.
The V7.17 rule held: verify by running the thing, and look at what comes out.

**The recurring shape is one rule in two places.** Numbers 6, 10 and 11 are the
same bug three times: the Python and the JS each hold a copy of the position
and colour rules, and the copies drift. A check now pins the malformed-code
case, but the real fix is one source of truth, which this cycle did not do.

**And four of the eleven were caught by the owner, not by me** — that mixes are
per-model, that `M0005`'s third stone is an oval, that a colour code is a slot,
and that `CL` is a grade. Each was a script asserting something confidently and
wrongly about the physical world.

### Tooling added

- `migration/pull_range.cjs`, `pull_crystals.cjs`, `pull_crystal_colors.cjs` —
  Firestore dumps via the Admin SDK. `range_products` is gated behind
  `canShop()`, so the web config is not enough. **firebase-admin 13+ dropped
  `credential` from the CJS root export**; the modular subpaths are the entry
  points.
- `qa/bundle-headless.mjs` — bundles any `src` module with Firebase stubbed, so
  pure logic can be run in node. `mrp.js` imports `criticalComponents`, which
  imports the initialised app, which drags in grpc and dies on load. The stub
  throws on any call, so a check that reaches for the database fails loudly.
- `qa/crystal-bom.html` and `qa/stock-edit.html` — mount a component directly
  with realistic data. Both editors sit behind an admin login, so this is the
  only way to look at them without signing in as the owner.
- The service-account key is gitignored under both its intended name **and the
  console's own download name**, which is what actually lands in `~/Downloads`.
  It arrived in the repo root untracked and unignored.

### The rescue lands: 68 route + 32 format proposals confirmed (owner, 2026-07-23)

Both inferences behind the 100 candidate rescues, confirmed directly: a route
change keeps the stone **count** (`D0018-001` sold today is the same figurine
as `U0018-001` in the ERP, Bohemia standing in for exhausted Swarovski stock),
and a format change (`-236` vs `-001`) keeps the crystal content outright.
99 of 100 written — one had already gained a direct BOM from an unrelated fix
earlier the same day. See "The rescue" in the close-out above for the shape of
what got written and what deliberately didn't (mix recipes on a route swap).

### A missing crystal BOM was silent — no `else`, and 107 products said nothing

`computeRequirements` only computed crystals when `crystal_components` existed.
No `else` meant a product without one contributed zero stones and raised zero
warnings — indistinguishable from a product that genuinely needs none. Checked
before writing the fix: none of the 107 affected products are actually
crystal-free (98 have crystal lines somewhere in the ERP; the rest are new
designs literally named "Crystal Bulldog," "Crystal Heart"). So the warning
needed no opt-out — a missing BOM is always worth reporting.

### Stock items become editable — a colour could not be corrected at all

The crystal stock list showed `colour` as a read-only badge. Populating 81 of
them in one pass produced 10 proposals that needed a human eye, and there was
no way for a human to act on that from the app — only by asking for another
script. Added an edit form to the same expanded row the stock ledger already
uses, generic over the inventory class (so packaging and metal stock get it
too), writing only descriptive fields — `stock_qty` stays owned by the ledger.

### Colour: a code is a slot, and grade hides in the same field (owner, 2026-07-22–23)

Three corrections in sequence, each changing how the remaining colours were
resolved:

- **Bordeaux is Swarovski's `RE` slot** (the substitute is Bohemia RE); **Antique
  Green is Swarovski's `GR` slot**, and Bohemia's nearest equivalent — Aquamarine
  — is *also* `GR`. Confirms the general rule: an app colour code names a
  position, not a physical pigment, and each supplier's nearest equivalent
  shares it.
- **`C1` and `CL` are both "Clear," and only ONE is a colour** — the other is a
  grade. Consumption data settled which stone is which: Asfour 1080 and
  Spectra 8290 run overwhelmingly in `CL` colourways (the retired Swarovski
  Spectra family and its replacement); Asfour 1032, despite being the same
  supplier as 1080, runs in `C1`. Being "Asfour" doesn't decide it — the
  specific stone does. The one stone with zero ERP consumption to check
  against (`C07-1080-14-002`, Tian Hua) was left blank rather than guessed,
  then set on the owner's direct word once given.
- **39 Swarovski accents "are never major"** (owner) — chatons used to
  complement a main colour, never sold as a colourway on their own. Recorded as
  a decision (`accent — no library slot`), not an open question: giving one a
  library code would let it be offered by mistake.

Net result: colour cross-reference closed. 81 of 180 crystal stones carry a
colour; the other 99 are either accents (39, correctly blank) or non-figurine
stock (60, a different coding scheme — beads, pearls, steel components — that
the two-letter attribute was never meant to cover).

### CuiLing's sales-flow reports (2026-07-23 → 07-24) — the cycle's second half

Five reports in quick succession, each traced from her live data rather than
guessed at: the SO number never filling on create, order edits reverting after
save, the order total frozen at the imported figure, a Direct Invoice
disappearing after creation, and — the following day, once the owner explained
wholesale vs retail in full — a Direct Invoice wrongly minting a sales-order
number of its own. Two more, on the printed documents: a line sliced by a page
break, and Payment Terms missing entirely against what JES used to print. See
"Eight fixes for CuiLing" and "How the business actually invoices" in the
close-out above for the detail on each — this entry exists so the running
record shows *when* they landed relative to the crystal work, not just what
they were.

### Two exports for XiangXia (2026-07-23)

A production order's components, and the PI — the second with a dedicated
unpriced file for the factory floor, since she is production-side and should
not see customer pricing. Checking the unpriced file's output caught a bug in
the shared CSV formula-guard that affected every export in the app, not just
these two — see "Two exports for XiangXia" in the close-out above.

---

## V7.17 — the running record

Theme: **the app becomes the live one.** V7.16 gave it the ability to originate
documents; V7.17 is about the data behind them being current, and about the
first real transactions going through it rather than through JES.

The opening sequence is in "Where V7.17 starts" below. What follows is what has
happened in this cycle so far.

### The first incremental run needs a seeded watermark (2026-07-21, off-LAN)

**`tables.yaml` says incremental, but `meta.sync_state.last_watermark` is NULL
for all seven tables** — checked against Supabase before the LAN trip. In
`sync.py:354-362`, a NULL watermark means no `WHERE` clause is built, so the
run pulls *every* row and pushes it through the UPSERT path instead of
TRUNCATE+INSERT.

For `ItemDetail` (10,346,277 rows) that is not "minutes instead of five hours" —
it is slower than the full load it was meant to replace. V7.16's closing note
that the first incremental run "should take minutes" was wrong about the first
run specifically; it is right about every run after it.

**Fix: `erp-sync/seed_watermarks.py` (new).** Writes `2026-07-19 00:00:00` to
the seven incremental tables. That is before every full load in the 2026-07-19
pass (08:45–13:16 UTC, 16:45–21:16 HK) in either timezone, so it re-pulls about
two and a half days of changes and cannot skip an edit. It refuses to overwrite
a non-null watermark — erring late would silently drop rows, which is the exact
failure the LastUpdate probe existed to rule out.

`JobOrderBOM` is deliberately not in the list: still `mode: full`, and a
watermark on a full table would be meaningless.

### Seed re-verification is now a script, not a manual query

**`erp-sync/check_doc_seeds.py` (new).** Parses `JES_SEED_BY_YEAR` and
`JES_SI_SEED_BY_YEAR` out of `src/soNumber.js`, compares each against the
mirror's real max, and prints the edit to make. Read-only. Casts the sequence
to `int` rather than taking `max()` on the text — the mirror is all text, and a
string max is wrong the moment digit widths differ.

Run against the pre-sync mirror it already found one discrepancy:

| | seed | mirror max | |
|---|---:|---:|---|
| SO26 | 27 | 27 | OK |
| SI26 | 93 | 93 | OK *(pre-sync — expected to move)* |
| SI25 | 144 | **145** | stale |

SI25 is not in the allocation path (allocation is for the current year), so it
is a documentation error rather than a collision risk: V7.16 recorded "SI25 max
144" from a row count, not a max. Worth correcting, not urgent.

The SI26 "OK" is the one to distrust: it only proves the seed matches what the
*last sync* saw, and the sync has not run since CuiLing's 20–21 Jul invoices.
**Re-run this after the sync, not before.**

### PI Number and UC# were the same field (CuiLing, 2026-07-21)

**Reported as cosmetic duplication; it was a correctness bug.** The order form
had a "PI Number" field and a "UC#" field, and on `UC4920/26` the first held
`UC4920/26` while the second was empty. Every one of the 78 orders is the same
shape — the Orders list column headed "PI #" contains nothing but UC references.

There was never a third document number for that field to hold: the team's "PI"
*is* JES's SO, which has its own field. So "PI Number" had silently become the
UC field, and the real UC field was the empty one.

**Why it mattered.** `doAllocateSi` allocates a UC when the order has none, and
it tested `uc_no` only. Clicking Allocate on any legacy order would have issued
a **second UC for an order that already had one** — precisely the duplicate-UC
slip that chaining UC allocation to invoice creation was built to prevent (4 UC
refs in JES already carry two invoices each). It also printed the same number
twice on the proforma and the invoice, and would have shown the red "this
invoice has no UC number" warning on an order that has one.

**Fixed by consolidating on `uc_no`,** with `orderUc(o) = o.uc_no || o.erp_pi_no`
in `shipping.js` as the single read path — so legacy orders behave correctly
with **no data migration**, and each one self-migrates the first time it is
saved. `erp_pi_no` stays in `normOrder` and round-trips on save; nothing is
destroyed. The form's duplicate input is gone, the list column reads UC#, and
the PI parser's `pi_no` now lands in `uc_no` (those PDFs are named `… UC4920-26.pdf`).

Files: `shipping.js`, `ShipmentForm.jsx`, `Shipping.jsx`, `Shipments.jsx`,
`Dashboard.jsx`, `ComponentRequirements.jsx`, `CustomerDetail.jsx`,
`PackingListPrint.jsx`, `ProformaInvoicePrint.jsx`, `SalesInvoicePrint.jsx`,
`SchemaAudit.jsx`. **esbuild-parsed only — not run.** Verify on the deployed
site: open a legacy order and check UC# is populated, that Duplicate order
still allocates a *fresh* UC, and that the proforma prints one UC# row.

### The first incremental sync ran (2026-07-21, on the LAN)

**59 minutes, against 4h31m on 19 July, and clean.** Every incremental table
pulled exactly the row count measured on the source before seeding — the seed
was validated against `dbo.*` first, so the run held no surprises:

| table | rows | watermark after |
|---|---:|---|
| Purchase | 0 | 17 Jul 08:09 |
| SalesInvoice | 5 | 21 Jul 11:45 |
| SalesOrder | 2 | 20 Jul 17:24 |
| SalesOrderDetail | 1 | 20 Jul 09:32 |
| Item | 4 | 19 Jul 21:44 |
| ItemDetail | 40 | 19 Jul 21:44 |
| ItemTransaction | 0 | 17 Jul 08:26 |
| `JobOrderBOM` | 1,388,009 (full) | — |

**Correction to the housekeeping note carried from V7.16.** `JobOrderBOM` was
described as the last obstacle to a fast sync, on an estimate of ~27 minutes
taken from the 19 July log. That number was wrong: it ran while three other
giants shared the connection. Alone it takes **6.5 minutes**.

The real cost is now the **486 small tables at ~6 s each ≈ 49 min**, nearly all
fixed per-table overhead — 286 of them are empty and sync zero rows. Probing
`JobOrderBOM` would save 6 minutes of 59; skipping or batching the known-empty
tables is worth roughly eight times as much. That is the V7.18 lever, not the
probe.

**Seeds re-verified, and one was stale.** `JES_SI_SEED_BY_YEAR['26']` 93 → 94:
CuiLing raised `SI260094` on 21 Jul after the seed was set on the 20th, so the
app's first invoice would have silently reused her number. The V7.17 opening
step existed to catch exactly this, and it did. `SI25` corrected 144 → 145 as
well — that had been recorded from a row count, and the SI series has gaps from
voids.

### UC registry: two dead fields retired (Cindy, 2026-07-21)

Cindy asked for **freight charge and delivery date** to be dropped from the
registry. Checking them first showed both were abandoned years ago and the
residue is not trustworthy:

- `delivery_date` — 36 values, of which 14 are `X` and 3 are `-`. The real dates
  stop in 2021.
- `shipping_cost` — 221 values, last used in `/20`. They include `366,720.00`
  repeated across a dozen unrelated `/20` rows (a constant pasted down a
  spreadsheet column) and `UC3502`, where it simply duplicates the invoice
  total at 35,013,502.

Removed from the form and from the edge function's `WRITABLE` set, so nothing
can repopulate them. **The columns are kept** — dropping them is irreversible
and destroying six-year-old history was not what was asked for. If the columns
should go too, that is a separate decision.

### Next dependency: Cindy's JES → app code mapping

Cindy will map **JES customer codes and supplier codes** onto the app's own
customers and suppliers. **This gates mapping invoices and purchases** — until
an app customer can be resolved to a JES `ctcode`, an app-raised invoice cannot
be tied to the ERP's record of the same party, and neither can a PU.

The receiving fields already exist on both sides and are editable:
`erp_code` on customers (`CustomerForm.jsx:229`) and on suppliers
(`SupplierForm.jsx:129`), both searchable in the list pages. So her mapping has
somewhere to land without any schema work.

What is **not** built is a bulk path. Entering codes one record at a time
through the forms is fine for a handful and wrong for hundreds. When her
mapping arrives — most likely as a sheet — the thing to build is an importer
that matches on code and reports what it could not place. Deliberately not
built ahead of seeing the file: its shape decides the matching rules.

### SI240240: a void JES cannot record — and a V7.16 correction

Cindy explained the `UC4657` anomaly, and it turns out to explain more than
itself. `SI240240` was voided, but it had already been marked confirmed by
mistake, **and JES permits no change to a confirmed invoice**. So `SI240248`
was re-issued against the same UC and the correction was made by hand on the
way into PBIS.

Checked against both systems, all four of her statements hold:

| | |
|---|---|
| PBIS | `SI240248`/`UC4657` Rex Wong HKD 4,290; `SI240235`/`UC4655` Fee Ratibor HKD 600; **no `SI240240`** |
| `uc_registry` | agrees exactly — `UC4657`→`SI240248`, `UC4655`→`SI240235`, no `SI240240` row |
| JES mirror | `SI240240` **`CONFIRMED`**, siref `UC4657/24`, 13 Nov 2024 — sitting alongside `SI240248`, also confirmed, same UC |

So the registry and the books are right and **only JES is wrong**, permanently.
Worth noting JES *has* a `VOID` status and uses it on 90 invoices — this one
just missed the window.

**The correction.** V7.16 recorded that "4 UC refs in JES carry two invoices
each, **all** from copying an order and not changing the UC by hand", and built
the invoice-chained UC allocation on that reading. The count and the cause were
both off. Across all years **30** UC refs carry two or more confirmed invoices,
and the recent ones have three distinct causes:

- `UC4657/24` — a void that could not be recorded. Not a slip at all.
- `UC4438/24` — a legitimate split. The registry has it right as `UC4438` and
  `UC4438(A)`; JES's `siref` simply drops the suffix, so both invoices look like
  the same UC from the ERP side. A JES limitation, not an error.
- `UC4647/24` — `SI240231` references it in JES but the registry only has
  `SI240230`. This one looks like a genuine gap, possibly a missing `UC4647(A)`.

The allocation change is still right — it removes one real cause. But it does
not address the other two, and "duplicate UC in JES" cannot be read as evidence
of the copy-paste slip.

**`UC4647` — closed, and my hypothesis was wrong.** I suggested a missing
`UC4647(A)`; there was no gap. `UC4648` existed and was correct all along, and
I only failed to see it because I queried `UC4647` without looking at its
neighbour. Cindy confirmed from PBIS: `UC4647`→`SI240230` HK$350,
`UC4648`→`SI240231` HK$344. The JES line totals match that pairing exactly
(350.00 and 344.00). **JES is the wrong one** — `SI240231` carries
`siref = UC4647/24` where it should read `UC4648/24`, and being CONFIRMED it
cannot be corrected there.

**So all three recent "duplicate UC" cases in JES are JES-side artefacts**, and
none is a registry slip:

| | cause | registry |
|---|---|---|
| `UC4657/24` | a void that could not be recorded | correct |
| `UC4438/24` | a real split; JES's `siref` drops the `(A)` suffix | correct |
| `UC4647/24` | `siref` simply mis-keyed | correct |

That completes the correction to V7.16 begun above: the duplicate-UC pattern is
not evidence of copy-paste in the app at all. **It is evidence that JES's
`siref` is unreliable.**

Which retrospectively justifies a choice made in `uc_registry_dated`: it joins
`jes_si → salesinvoice.sino`, and the `siref → uc_no` direction was rejected for
matching fewer rows (3,251 against 3,535). Had it joined on `siref`, `UC4648`
would have been silently attached to `UC4647`'s invoice and given the wrong
date. The weaker-looking join key was also the corrupt one.

**`UC4623` — closed 2026-07-21.** `SI240201` sat on both `UC4623` and
`UC4629`. Not the old compound pattern: JES had `SI240198` referencing
`UC4623/24` at exactly 41,000, claimed by no registry row, so the registry
simply had the wrong SI number. Corrected to `SI240198`.

Cindy's first reply gave `UC4629 — SI240201 — 73,000`, which did not reconcile:
both JES and the registry showed 31,500, and the 73,000 belonged to `UC4624`.
Raising that rather than applying it avoided moving a correct row and
double-counting HKD 41,500. She has since confirmed the transcription slip was
hers, and all three now agree across the registry, JES and PBIS:

| UC | invoice | amount | date |
|---|---|---:|---|
| `UC4623` | `SI240198` | 41,000 | 29 Nov 2024 |
| `UC4624` | `SI240199` | 73,000 | 29 Oct 2024 |
| `UC4629` | `SI240201` | 31,500 | 15 Oct 2024 |

**All four UC/SI anomalies from this cycle are now closed**, and the pattern is
worth keeping: three were JES-side artefacts it cannot correct (a void that
could not be recorded, a dropped `(A)` suffix, a mis-keyed `siref`) and one was
a genuine registry typo. The registry was right more often than JES was.

### Cindy's rules, enforced from /24 onward

1. **One UC, one SI.** Compound entries (91 rows, e.g. `UC3965/ UC3992`) are the
   old practice of combining two or more invoices into one production order.
   They stop at `/23` — the data confirms it, with none in `/24`, `/25` or `/26`.
2. **Suffixed UCs read `UC1234(A)/26`** — letter in parentheses on the number,
   year in its own column. Recent rows already comply; the deviations
   (`UC4406/A`, `UC4240/(A)`, `UC4544(寄賣單)`) are all `/23` and older.

Both are now checked in the UC form, **as warnings that can be saved through**,
and only for `/24+` so the historical record is never flagged. A hard block
would be wrong here: JES contains states that are incorrect and uncorrectable,
and the registry has to be able to record what actually happened.

### XiangXia's screens: the 31 March stock take was already there

Ten JES screen captures (Item Balance Adjustment, Item Master, Job Order,
Purchase Order, Purchase Return, Sales Return, Goods Receive Note). Full
write-up in `V7.15_ERP_Inventory.md` §7–9. Three things change the plan:

> **Superseded in part by the owner's clarification below** — the stock take is
> real, but only its crystal document is audit input.

**1. The 31 March stock take is done in JES, and 2026 is complete.** It has run
every year since 2007 as Item Balance Adjustment documents. 2026 is four docs
issued 31/3/2026 (entered 8–13 May): crystal, POS, purchased parts, packing —
`IA260033`–`IA260036`. The open item "which 31 March" partly answers itself:
**both 2025 and 2026 takes exist**, so the question narrows to which year end
the books need, not whether the count exists.

**But `IA260039` is a line-for-line exact reversal of the crystal document**
(`IA260033`), entered 16 June with the remark "This amount offsets order
IA260033". All three lines, opposite signs. **The 2026 crystal adjustment nets
to zero.** Reversals are routine here (`IA260031` reverses `IA260030`,
`IA181721` reverses `IA171570`), so the adjustment ledger must always be read
net — a valuation that reads the stock-take document alone will be wrong.

Also: **metal is absent from the 2026 take** (2025 and 2024 both had one),
consistent with metals not being maintained in JES.

**2. The warehouse map is bigger than `FJOD → FWIP → FTBS`.** All 41 are named
in `raw.warehouse`. `F…` is Foreverank (the China plant), `H…` is United Art
(Hong Kong), `CN…` are Foreverank workshops. **Nine warehouses are outside
parties** — platers, a packing works, Italina, Martin Schmidt. JES models
subcontractor-held stock as warehouses, and the app's inventory has to decide
whether it follows goods to a plater's works or stops at the factory gate.
That is a scope question for the production cutover, not a detail.

**3. `SR260004` references `CN581/26`.** Sales returns carry the credit-note
number, which is the join Cindy's DN/CN mapping will need — the register found
in V7.16 connects to the ledger through this field.

Smaller, but they will bite an importer: purchase orders carry legitimate
**zero-price lines** (`PU260044` line 3, 500 pcs at 0.00); GRNs match receipts
**at PO line level** (`P.O. No.` + `P.D. Seq`), not at PO level; and issue dates
are routinely **backdated** weeks before entry, so anything built on these must
use the issue date and never `LastUpdate`.

### The audit does not need JES's stock movements (owner, 2026-07-21)

> *"For audit, we don't need all the complicated stock movements in JES.
> Current JES only gives accurate crystal balances. FM metal, packaging and
> other purchase materials are in Excel (already imported to the app). Finished
> goods for B2C is kept by ChunCi in Excel."*

This shrinks the 31 March valuation sharply, and **corrects the entry above**:
of the four IA stock-take documents, only `IA260033` (crystal) covers stock JES
actually knows. `IA260035` purchased parts (−273,147) and `IA260036` packing
(−1,086,744) are adjustments to balances **nobody maintains** — JES being
reconciled to XiangXia's spreadsheet. Big numbers, no audit meaning. The one
class JES *is* trusted for is the one whose 2026 adjustment was reversed in
full by `IA260039`.

| Class | Source of truth | In the app? |
|---|---|---|
| Crystal | JES | Yes — 180 SKUs / 3.1 M units (V7.16) |
| FM metal | XiangXia's Excel | Yes |
| Packaging | XiangXia's Excel | Yes |
| Other purchased materials | XiangXia's Excel | Yes |
| **Finished goods (B2C)** | **ChunCi's Excel** | **No** |

So the valuation is a report over stock the app already holds, plus one sheet
from ChunCi — not an exercise against the ERP at all.

**The blocker is cost, not quantity, and it is worse than recorded.**
`createInventoryClass` persists descriptors only, with `stock_qty` owned by the
ledger: **a crystal or packaging stock record has no unit-cost field at all.**
Costs live elsewhere (`crystal_unit_costs` keyed by *brand*, components through
the range costing model) but nothing joins a stock row to a price. "Quantities
and unit costs both exist, nothing multiplies them" was too generous — for two
classes the multiplication has no left-hand side.

Order of work, none of it started:

1. **Cost basis per class** — purchase price, standard cost, or latest PO price.
   Cindy's decision, and it determines the rest.
2. **A join from stock row to cost** for crystal and packaging.
3. **ChunCi's B2C sheet** — the one input with no home in the app yet.
4. A report that multiplies and totals.

**Explicitly out of scope:** JES's 1.15 M movement ledger, the IA adjustment
history, and the subcontractor warehouses. Retiring JES no longer has to solve
stock valuation — the two are separate problems, and only the crystal balance
connects them.

### Crystal BOM: the plan, not yet built (2026-07-21)

Owner's framing: XiangXia generates requirements and production from JES's
crystal BOM, with some wastage. The app has no crystal BOM — `critical_components`
holds FM parts only, deliberately, because those are the long-lead, complicated
ones and were worth recording first. **Not urgent** — order volume is low enough
to calculate by hand — but it needs a decided shape before JES goes further away,
and new crystal codes have nowhere to go now that item-master input into JES has
stopped.

**The measurements.** 271 distinct crystal codes appear across job-order BOMs,
at exact SKU level including colour (`BDC-8232-0014-005` Rosaline,
`-011` Violet). The app's Crystal Stock uses **the same codes** — its own field
placeholder is `BDC-8232-0014-005` — so the join between the two systems already
exists and needs no mapping table.

**A correction to a first reading.** An initial query appeared to show 223,346
BOM lines carrying wastage. It showed nothing of the sort: `jbqtystd` is `0` on
those rows, so the comparison was meaningless. The Job Order screen instead
carries a **`Wastage %` field at job-order level** (0.00 on the captured
example). So wastage is probably a per-job percentage rather than anything in
the BOM — **to be confirmed with XiangXia**, because it decides where wastage
lives in the app.

#### The core finding: there are two crystal BOMs, answering different questions

| | App `crystal_bom` | JES crystal BOM |
|---|---|---|
| Keyed by | size × brand ("6× 14mm Octagon") | exact stone SKU |
| Knows colour? | **No — deliberately** | Yes |
| Answers | what does this design cost | what do I pick from the shelf |

The app's version abstracts colour on purpose so that one costing covers every
colour variant (see the long comment at the head of `rangeCosting.js`). That is
exactly why it cannot drive requirements: **it never names a SKU.** These are
not redundant models, and folding one into the other would break the costing.

#### The approach

1. **Leave `crystal_bom` alone.** Add a separate design-level crystal
   *requirement* list keyed by stone SKU — structurally the twin of
   `critical_components`, but referencing the `crystals` collection instead of
   `range_components`. The pattern already works for FM parts; crystals get the
   same treatment. Costing is untouched.

2. **Seed it from the ERP, exactly as the FM import does.**
   `previewErpProduct` already extracts the ST lines from the merged BOM — it
   currently reports and skips them, because there was nowhere to put them
   (`erpProductImport.js`, the `crystals` return value and its warning). Once
   the destination exists, enabling it is small, and every design the ERP knows
   arrives with its crystal BOM without anyone typing it.

3. **New crystal SKUs go in the app's Crystal Stock** (`crystals`), which
   already has an editor, a paste importer, and the 180 migrated SKUs. That
   collection **is** the crystal item master now. JES is frozen, so there is no
   second place to keep in step and nothing new to build for this part.

4. **Wastage needs a home**, once XiangXia confirms how she applies it. If it is
   a per-job percentage, it belongs on the production/requirement calculation,
   not on the BOM line — putting it on the line would bake one job's allowance
   into the design permanently.

#### Step 1 done (2026-07-21): the gap is much smaller than 271 vs 180

The headline number was misleading. Of the 271 crystal codes in job-order BOMs,
**143 have not been used in over two years**. Only **128 are active** (used
since Jul 2024), and 124 of those within the last twelve months.

Reconciled against the JES ledger, which is where the V7.16 migration drew
from:

| | codes |
|---|---:|
| Active in production (2 yr) | **128** |
| Hold a non-zero JES balance | 364 |
| Active **and** holding stock | **126** |
| **Active with NO stock record** | **2** |
| Holding stock, not recently used | 238 |

So the risk is two codes, not ninety:

- `C01-1028-26-014` — Swarovski PP#1028/26 Jet, 395 used, last Apr 2026
- `C01-1028-26-025` — Swarovski PP#1028/26 Capri Blue, 21,265 used, last Dec 2025

`erp-sync/inventory/crystal_must_have.csv` lists all 128 with volume, last-used
date and JES balance. **That is the set the app's crystal stock must cover** —
not the 271, and not the 364 with balances, most of which are dormant.

**Closed with the owner's export.** Diffed the app's 180 against the 128
active codes: **17 are missing**, and they are not marginal.

| code | used, 2 yr | last used |
|---|---:|---|
| `C01-8016-14-005` Rosaline | 3,044,726 | Oct 2025 |
| `C01-8016-14-007` Bordeaux | 3,037,445 | Oct 2025 |
| `C01-8016-14-002` Crystal | 2,668,528 | Oct 2025 |
| `C01-8016-14-001` Medium Sapphire | 2,197,281 | Oct 2025 |
| …13 more | | |

**Nine of the seventeen are one family: `C01-8016-14` (Swarovski Strass
#8016/14), where 9 of its 13 active colours are absent** while four — Emerald,
Light Topaz, Light Peridot, Golden Teak — are present and stocked. So the V7.16
migration took a partial slice of a family rather than missing it wholesale,
which is why nothing looked obviously wrong.

`erp-sync/inventory/crystal_missing_import.tsv` is paste-ready for the Crystal
Stock importer (code / name / JES balance). **The JES balances in it are a
starting point, not a truth** — this is the class of stock the team maintains
in JES, but it has not been counted since the 31/3 take, and `C01-1028-26-025`
(Capri Blue, 21,265 consumed) has no JES balance at all.

**The reverse direction is not a problem.** 69 app codes are not in the active
set, 62 of them holding zero stock — dormant SKUs and a block of numeric
Swarovski article numbers (`1177182`, `5015361`…) on a different coding scheme
entirely. Harmless; worth tidying one day, not now.

#### Also settled by this: crystal codes are structured, and that changes the BOM design

`BDC-8232-0014-005` is series · pattern · size · colour, and one pattern+size
carries up to 34 colours. The ERP keys its BOM at the full variant code, so a
design would need a row per colour. Because the codes decompose, the app's BOM
can instead hold `{ series, pattern, size, qty }` and resolve colour from the
ORDER LINE — one row where the ERP needs 34, and the same shape the metal BOM
already uses for plating scope.

The colour cross-reference this needs (app `PI` ↔ ERP `005`) is derivable: the
ERP item name carries the word, e.g. "…double hole Rosaline". Build it by name
match, then check it by eye once.

---

## Current Status — V7.16 CLOSED as of 2026-07-21

Commit chain `e44194f`→`f43dcbf` (43 commits), all deployed. V7.16's theme is
**the app starting to originate documents instead of only reading them** —
and, underneath that, finding out what the team actually does.

### What changed in one line

The app could parse an order but never create one. It can now raise a sales
order, a proforma invoice, a sales invoice and a packing list, allocate its own
document numbers, and it holds the first stock JES used to own.

### The numbers

| | |
|---|---:|
| Commits | 43 |
| Item images uploaded | 22,557 · 957 MB |
| Crystal SKUs migrated out of JES | 180 |
| Tables cleared for incremental sync | **7 of 8** |
| Full-sync time, before → after | ~5 h → minutes |
| App bugs found by attempting real work | 6 |

### 1. Three external dependencies closed, all by looking at the artefact

Every one of these had been "waiting on someone" for a cycle or more, and every
one turned out to contain more than its description.

- **The item-image folder.** The plan said the path was configured somewhere
  unknown because `systemsetting`'s columns are all suffixed `_notuse`. They are
  populated: `ssimagepath_notuse` = `z:\jes\pictures\`. 22,557 images uploaded.
- **The JES→PBIS import format** (`PBIS-IMPORT-FORMAT.md`, new). Header-level
  only, no line items — the fear that the books needed line detail was wrong.
  Fully specified for both invoices and purchases, validated 118/119 against
  `uc_registry`.
- **`Invoice_Check_lists.xls` has seven sheets; the app had imported one.** The
  `UA`/Mascot register (301 rows) and a DN&CN register (420 rows) were invisible
  to everyone.

### 2. Incremental sync: 7 of 8 tables cleared

`LastUpdate` was proven to move on edit — statistically for four tables, then
directly when the owner edited `U0383-165-GC1K` and both `Item` and `ItemDetail`
moved six seconds apart. `SalesOrderDetail` settled itself the next morning.
Enabled in `tables.yaml` with every declared key verified unique first.

`JobOrderBOM` stays on full — the one giant never probed.

### 3. What shipped in the app

- **Orders can be created from scratch.** The line-items card was gated so a new
  order had no "add line" button; the only way in was Import PI.
- **Proforma Invoice and Sales Invoice generators** — the documents CuiLing
  sends. This is what lets sales leave JES, and it retires the AI-parse loop:
  the app was parsing a PDF of a document it could produce itself.
- **Document numbering** — SO and SI allocated from JES's own series, seeded
  from its current max. UC allocation is chained to invoice creation, which
  removes the duplicate-UC slip at its source.
- **JES history wired in read-only** — orders and invoices from the mirror,
  de-duplicated against the app's own, with a detail view. Never imported.
- **Crystal stock migrated**: 180 SKUs, 3.1 M units. The first stock the app
  owns rather than displays.
- **Production step-4 guardrails** — persisted BOM gaps, a pre-ship confirm, a
  stock roll-up chip.
- **A nav that scrolls.** It had `flex-1` and no overflow, so the tail was
  clipped and unreachable.

### 4. Six app bugs, all found by attempting real work

None of these were visible by reading the code, and none would have been found
by a test suite written against the same assumptions:

| Bug | Found by |
|---|---|
| Paste importer silently dropped numeric-only codes | importing 180 crystals, 121 arrived |
| `normOrder` coerced GBP/CAD/AED/MXN orders to USD | wiring currency for invoices |
| Image upload opened a new TLS connection per file | 7.6 h projected for 22 k files |
| Multi-line MISC descriptions could not be entered | asking what MISC actually contains |
| Freight-only invoices rendered an empty line table | the same question |
| Packing list printed our SO as the customer's PO | CuiLing reading a real document |

### 5. What the team told us that the database could not

The most valuable findings this cycle came from conversation, and several
reversed conclusions already written down:

- **The real stock figures live in Excel, not JES** — only crystals are
  maintained there. This inverted an earlier reading that JES stock was
  uniformly untrusted.
- **The job-order flow IS the crystal flow.** Every `MI`, and the consumption leg
  of every `PI`, is item type `ST`. So the one accurate stock record runs
  entirely through the paperwork being retired.
- **JES will not confirm an invoice without FTBS stock**, which couples the
  production cutover to sales and moves work from XiangXia to CuiLing.
- **An invoice needs a UC, not a sales order.** Confirmed emphatically:
  `salesinvoice` has no SO column at all, and 0 of 516 invoices since 2024 lack
  a UC.
- **Duplicate-an-order explains every UC anomaly found this week** — the UC is
  carried over by the copy and must be changed by hand. Four UC refs in JES
  carry two invoices each.

### 6. Corrections made to this document

Recorded rather than quietly edited, because the wrong version was acted on:

- `UC4933` was called an error three times. It is not — the `.xls` is a working
  file and voids are filtered before import.
- "Stopping job orders breaks nothing" — true for metals, wrong for crystals.
- "Goods receipt does not exist in the app" — it does; I grepped two files and
  concluded from absence.
- "Mascot is finished" — dormant, not dead. Then retired properly by Cindy.
- The `uc_no` "duplicates" are the year-plus-suffix identifier, not a defect.

### 7. Open decisions carried into V7.17

- **Cindy's PBIS export has no source for app-raised invoices.** She builds it
  from JES. This gap widens with every invoice CuiLing creates in the app.
- **The SO/SI seeds must be re-verified** after the next sync — CuiLing raised
  invoices on 20–21 Jul that the mirror has not seen.
- **The 31 March stock valuation** needs a cost basis and a decision on which
  year end.
- **Which `31 March`, and the DN/CN mapping** — awaiting Cindy.
- The three §5 findings from V7.15 are still open (superseded part codes,
  packaging not costed per product).


### Step 4 (production) prerequisites — done 2026-07-19

Started off-LAN, so steps 1–3 below are untouched. Went at step 6 (production
off JES) instead, since it needs no fresh sync data.

**Gap map, measured from `itemtransaction`:** only **MI** (1,120/yr) and **PI**
(1,244/yr) hang off a job order — 2,364 of 6,649 movements, about a third, not
all. `IT`, `SI`, `IA`, `GN`, `SR`, `PR` don't touch one. Both are paired
double-entry warehouse transfers (`FJOD→FWIP`, `FWIP→FTBS`). Full table in
`JES-RETIREMENT-PLAN.md` §4.

**Owner decision: production output is implicit.** Build-to-order, so no
finished-goods balance is ever written; JES's PI leg into FTBS just stops at
cutover. B2C finished stock is a separate trading operation (receipt → sale) and
is explicitly out of scope. This also closes what §4 had left open for step 7.

**Doc correction:** §4's table listed an `issueForOrder` that **does not exist**.
The model is two-stage — consumption happens inside `produceForOrder`.

**Built.** JES enforced material recording through workflow; the app made it an
optional button and styled the failure state more quietly than success. Four
holes, all closed:

- `component_gaps` persisted at reserve time (`orderStock.js`) — previously the
  "N parts can't be reserved" warning vanished on click, so a part-reserved
  order looked identical to a complete one. **The correctness fix.**
- Confirm when moving to shipped/delivered with consumption unrecorded, naming
  the reason. A confirm, not a block.
- "not recorded" now reads as red with an icon, not `text-ink-40`.
- One roll-up chip beside Status (`orderStockStatus.js`, new) across all three
  stock classes. Doesn't nag: an untouched class isn't counted as missing.

Files: `src/orderStockStatus.js` (new), `orderStock.js`,
`components/OrderStockIssue.jsx`, `components/OrderInventoryIssue.jsx`,
`pages/ShipmentForm.jsx`. **Parsed with esbuild only — no Node on this Mac, so
none of it is build-tested or run.** Needs verifying on the deployed site:
reserve an order with a BOM part missing from the ledger, then check the gap
survives, the chip reads "partly recorded", and shipping it prompts.

### The crystal finding — and a correction

Owner then explained something the database alone would not have shown: **the
team keeps the real stock figures in Excel.** Only the crystal warehouse is
maintained in JES; metal parts are not, because keeping them current in a slow
ERP is impractical.

Checking that against the ledger sharpened it into the cycle's most important
finding: **every MI, and the consumption leg of every PI, is item type `ST` —
crystals** (107 codes). Metals (`SF`) barely move. So the job-order flow *is* the
crystal flow, and the one part of JES stock the team trusts is the part that runs
entirely through job orders.

**Correction to the entry above:** an earlier reading took the large `IA` figure
(FSTK −1.6 M against GN +136 k) as evidence JES stock was untrusted across the
board, and concluded stopping job orders broke nothing. True for metals, **wrong
for crystals** — the adjustments sit in FSTK, while the FJOD/FWIP crystal flow is
the disciplined part.

Consequence: **the production cutover must carry crystal opening balances over on
the day**, or the one accurate stock record in the business is stranded. Both
ends exist already (`inventoryClass.importStock`; the app's crystal card is the
same shape as the JES flow). Open question: for crystals, does JES or the Excel
win? Settle before cutover — opening balances become permanent immediately.

Also named: **the Excel spreadsheets are an undocumented system of record.** §5
of the retirement plan lists "a function nobody mentioned" as the commonest way
these projects stall; this is one, and it surfaced by conversation, not by
reading the database. Absorbing it deserves its own piece of work — metals get
better immediately, since the app's append-only running balance is what the team
is approximating by hand.

**Sequence confirmed with owner:** production first; then sales orders +
purchase orders together; **invoices last**, because the books are the one
downstream consumer that must not break.

### The PBIS import format arrived the same day

Cindy supplied `invoice to import.xls` and `PO to import.xls` — the file that
had been the longest pole in the plan. **`PBIS-IMPORT-FORMAT.md`** holds the
column contract; the two things that matter:

- **Header-level only, no line items.** An app invoice does not need to
  reproduce JES's line structure, surcharge tables or `sigstamount` tax field.
  PBIS wants a header and a total. That was the big unknown, and it is smaller
  than feared.
- **Validated 32/32** against `uc_registry` — every UC reference resolves, every
  currency matches, every total matches to the cent. The app already holds what
  the file needs; the UC number is the join, confirmed now from the input side
  as well as V7.15's output side.

**UC4933 — resolved 2026-07-20, and it was never a problem.** Flagged here
originally as "an invoice the app believes is void is going into the books".
Cindy: *"UC4933 is a void invoice. We record all UC registry in this file even it
is void/refund in the later day. Just that we do not import the void invoice into
pbis after checking."* The `.xls` is her unfiltered **working file**, not the
import — the void check happens between it and the CSV. `VOID` in the registry is
a legitimate state, not drift.

**UC4926** had an empty `jes_si` where the file has `SI260082` — that one was
genuine, and Cindy has since fixed it.

Four questions remain for Cindy (the purchase `type` codes FS/PP/RM, who
maintains the standing exchange rates, discount/charge semantics, and whether
the name column is read on import). None block scoping the work.

**Left for step 4:** a cutover date, plus the three checks in
`JES-RETIREMENT-PLAN.md` §4 "Cutover checklist" — chiefly whether JES blocks an
SI on insufficient FTBS stock, which is a five-minute test on the LAN.

### On the LAN, 2026-07-19 — steps 1 and 2 done

**Step 1 — `LastUpdate` probe. Incremental sync is CLEARED for four tables:**

| Table | Rows | Touched well after creation | Verdict |
|---|---:|---:|---|
| `ItemTransaction` | 1,156,048 | 18.3% | ✅ safe |
| `SalesOrder` | 5,631 | 54.8% | ✅ safe |
| `SalesInvoice` | 5,455 | 26.6% | ✅ safe |
| `Purchase` | 4,256 | 35.6% | ✅ safe |

⚠️ **`ItemTransaction` has 556 rows with no `LastUpdate` at all** — incremental
would never pick them up. They need one full pass; incremental is fine after.

**Manual test done, and it settles `Item` and `ItemDetail`.** Owner edited
`ITRemarks` on `U0383-165-GC1K` at 15:52:43. Revision 1 acts as the control:

| Revision | LastUpdate | Contains the edit? |
|---|---|---|
| **0** | 2026-07-19 15:52:43 | ✅ |
| 1 | 2026-07-16 13:59:28 | ❌ untouched |
| **2** | 2026-07-19 15:52:43 | ✅ |

JES did **both**: updated revision 0 in place *and* inserted revision 2. Either
alone suffices for incremental sync. `ItemDetail` moved too (15:52:49).

| Table | Verdict |
|---|---|
| `Item` (1.45 M) | ✅ **safe — proven directly** |
| `ItemDetail` (10.3 M) | ✅ **safe — proven directly** |
| `SalesOrderDetail` (188 k) | ✅ **safe** — cleared 2026-07-20, see below |

**Seven of seven cleared.** This was the single biggest unknown in V7.16.

`SalesOrderDetail` settled itself on 2026-07-20 without needing a staged test.
`SO260027` is dated **2026-07-17** but both its header and its detail line carry
`LastUpdate = 2026-07-20 09:32:04` — a real edit by `ZHENGCL`, three days after
the order date. The header row demonstrably existed since 07-17, so that is an
update rather than an insert, and the detail line shares the identical
timestamp: the same header-and-lines-together behaviour proven the day before
when the `U0383-165-GC1K` edit moved `Item` and `ItemDetail` six seconds apart.

Strong evidence rather than a controlled test — a first detail line could in
principle have been inserted at that instant — but it matches the proven pattern
and the header is unambiguous.

Checked while there, because revision 0 carrying current data could have broken
it: `erp_item` orders by `itrevision desc`, so it takes revision 2 — which does
hold the edit. **The matview is correct.** Every item lookup in the app depends
on that, so it was worth confirming rather than assuming.

Fixed a bug in `probe_lastupdate.py` while there: it probed `Item` on `ItemCode`,
which does not exist (the column is `ITCode`), and swallowed the failure as
"probe failed". Another case of column names lying.

**Mirror staleness at the time of check:** `salesorder` 2026-07-16 vs live
07-17; `itemtransaction` 2026-07-10 vs 07-17. A few days to a week behind.

**Step 2 — item images. The folder was never a mystery.**
`systemsetting.ssimagepath_notuse` holds `z:\jes\pictures\` — the `_notuse`
suffix is a lie. Mounted at `/Volumes/JES SHARE/JES/Pictures/COLOR`.
**Done: 22,557 objects · 957 MB in the private `erp-item-images` bucket, 0
failed. 24,214 item codes now resolve to a stored image.** Well under the
1.5–4.5 GB estimate. The missing 23% are genuinely absent from disk — the
sibling folders resolve only 59 of 6,856.

Three bugs in `sync_images.py`, the first two found by smoke-testing a single
file before committing to the full run, either of which would have failed all
22,557:

- new-style `sb_secret_` keys are only accepted via the `apikey` header (the
  script sent `Authorization: Bearer` only → "Invalid Compact JWS")
- Storage rejects `#` in an object key, raw or encoded (12 files, skipped and named)
- **the upload was 32× slower than necessary**: `urlopen` opens a fresh TCP+TLS
  connection per call, so a 45 KB file cost 1,188 ms against a 5 ms SMB read.
  Persistent connections + 12 workers took it from 0.8 to 25.3 files/sec —
  7.6 hours to 15 minutes.

Full detail in `erp-sync/IMAGE-SYNC-PLAN.md`.

### Step 3 — full sync, done 2026-07-19 21:17

`=== Finished cleanly ===`. All 494 tables, **0 errors**, `refresh_views.sql` ran
automatically. **Ran 16:08 → 21:17 — 5h 08m, not the ~2h estimated** from the
2026-07-16 run. Plan for five hours, not two, until incremental is switched on.

| Table | Rows | Mirror max `lastupdate` |
|---|---:|---|
| `item` | 1,447,399 | **2026-07-19 15:52:43** |
| `itemdetail` | 10,346,277 | **2026-07-19 15:52:49** |
| `itemtransaction` | 1,156,048 | 2026-07-17 08:26:28 |
| `salesorder` | 5,631 | 2026-07-17 16:12:42 |
| `salesinvoice` | 5,455 | 2026-07-13 16:59:19 |
| `purchase` | 4,256 | 2026-07-17 08:09:03 |

The first two carry the 15:52 timestamps of the `U0383-165-GC1K` probe edit, so
the mirror demonstrably reaches today. `itemtransaction` matches the live count
exactly (1,156,048 — the figure the probe read off SQL Server).

Views rebuilt: `erp_item` 44,466 · `erp_bom` 432,057 · `erp_stock` 34,241.

**This clears the last prerequisite for incremental sync** — the 556
`itemtransaction` rows with no `LastUpdate` have now had their full pass.
Step 4 (flip `Item`, `ItemDetail`, `ItemTransaction` to incremental in
`tables.yaml`) is unblocked, and on these timings it is worth doing first:
five hours per refresh is the thing making the mirror stale.

`JobOrderBOM` is the fourth giant and was never probed — do not flip it on the
assumption it behaves like the others.

### `Invoice_Check_lists.xls` has SEVEN sheets — the app imported one

Cindy sent her corrected registry on 2026-07-20. The correction itself was
negligible; the file's *structure* was the finding.

| Sheet | Rows | In the app? |
|---|---:|---|
| `INVOICE UC#` | 3,696 | ✅ this is `uc_registry` |
| `NO USE RECORD ONLY` | 1,488 | ❌ |
| **`INVOICE UA#(Mascot)`** | **301** | ❌ |
| **`DN&CN Register`** | **420** | ❌ |
| `Principal overpayment 2018` | 17 | ❌ |
| `Sanriowave MG-HK` | 28 | ❌ |
| `Sanriowave MG-Maylaysia` | 16 | ❌ |

`load_uc_archive.py` hard-codes `SHEET = "INVOICE UC#"`, so six sheets were never
seen. Two matter:

- **`INVOICE UA#(Mascot)`, 301 rows.** The `UA` series reverse-engineered from a
  single stray reference is a **full parallel register**, with `JES SI#` and
  `JES SO#` columns — always joinable, just unknown. This is where the ~340 M03
  invoices outside `uc_registry` live.
- **`DN&CN Register`, 420 rows.** Debit and credit notes. The PBIS CSV **cannot
  express a credit or reversal**, and Cindy adjusts those manually. So this is a
  document class neither the app nor the import format models — **and credit
  notes affect revenue, so it bears on the 31 March valuation.**

  **Cindy, 2026-07-20:** *"DN&CN they are in JES, I just didn't record them in
  this excel file... I enter DN & CN into pbis too. Since there are just 4 or 5 a
  year. So I do it manually."* Screen captures promised.

  Volume confirms her figure. The likely JES homes are `salesreturn` (177 rows,
  `SR######`) and `purchasereturn` (433 rows, `PR######`) — **FY2026 has exactly
  four sales returns**, `SR260001`–`SR260004`.

  ⚠️ **The mapping is not proven.** The Excel register numbers them `DN159`,
  `DN160`… against customers (`Mascot`, `Mascota`), while JES uses `SR`/`PR`. A
  debit note raised *against a customer* is not the same thing as a purchase
  return, so these may be two overlapping schemes rather than one. Cindy's screen
  captures will settle it — do not assume `DN ≡ PR` and `CN ≡ SR` before then.

  Note the 420-row register spans back to 2006, so historically this ran at ~20 a
  year against ~4 now. And **returns do post stock movements** (`SR` and `PR`
  appear in `itemtransaction`), so they are not purely an accounting artefact.

- **`UA` is being retired.** Cindy: *"I guess we no longer use UA... will use UC
  for Mascot order, too."* So the `UA` series is **history only** — no future
  handling needed, and `UC` becomes the universal key going forward after all.
  The 301 historical rows still sit outside the app.

**Pattern worth naming:** every time the actual artefact has been examined rather
than described, it contained more than the description — the `_notuse` columns
held the image path, the `.xls` turned out not to be the import format, and now a
one-sheet import turns out to be a seven-sheet workbook.

### What the "fix" actually changed, applied 2026-07-20

Diffed before touching anything; backup kept as `uc_registry_backup_20260720`.

| | |
|---|---|
| `UC2474` | `Viod` → `Void` (typo) |
| `UC4926` | blank → `SI260082` |
| `UC4949` | new row (Online Shop, EUR 50.53) |
| `uc_seq` | advanced to 4949 — next allocation `UC4950` |

Applied surgically rather than replacing 3,691 rows for three changes. The app
now matches the spreadsheet exactly: 0 differences, 0 added, 0 removed.

**`UC4933` needed no fix** — established 2026-07-20. It is correctly marked
`VOID`; the registry records every UC number including voided and refunded ones,
and the void is filtered out between the working `.xls` and the CSV that PBIS
ingests. The earlier reading of this as an unfixed error was wrong.

**The `uc_no` "duplicates" — resolved 2026-07-20. Nothing is wrong with them.**

Owner: the two entries are `UC1480/10` & `UC1480/10(B)`, and `UC1748/11` &
`UC1748/11(A)`.

**The year is part of the identifier, not a separate attribute.** The full UC
reference is `UC####` + `/YY` + an optional update suffix, and the app's
`uc_no` / `year` columns are a *decomposition of one value*. So `(uc_no, year)`
is not a workaround key — it **is** the natural key, and it is unique across all
3,692 rows.

An earlier note here called this "the suffix filed in the wrong column" and
proposed normalising the two rows. **Both wrong** — there is nothing to fix.

What *is* inconsistent is **where the suffix sits** within that identifier:

| Placement | Rows | Example |
|---|---:|---|
| Inside `uc_no`, before the year | **105** | `UC1547(A)` + `/10` → `UC1547(A)/10` |
| Inside `year`, after it | **2** | `UC1480` + `/10(B)` → `UC1480/10(B)` |

Both spellings describe the same idea. Only 2 rows use the second, so the app
should read either and write the dominant form.

⚠️ **New question this raises:** the `.xls` writes the full reference
(`UC4943/26`) but the import CSV truncates it to `UC4649` with no `/YY`. **How
does a suffixed UC appear in the CSV?** No suffixed reference occurs in the
87-row sample, so `UC1480/10(B)` → `UC1480`? `UC1480(B)`? Unknown, and the
exporter cannot guess.

⚠️ **Genuinely missing: `SI240240`.** HKD 3,432 to `C13` (Fee Ratibor),
13 Nov 2024, **`CONFIRMED` in JES** — and **no registry row anywhere**; no row
carries that total. Cindy's working file referenced it as `UC4657`, which belongs
to Rex Wong, so that reference was simply wrong. This is a real invoice in JES
and in the books with no UC number at all.

### Crystal migration — JES inventory can be retired (2026-07-20)

XiangXia: **the only stock in JES that is maintained and accurate is the
crystals.** Migrate those to the app and the inventory side of JES can be
switched off. Metals are already worthless there — the real figures are in her
Excel (§4 of the retirement plan).

**Source: the movement ledger, not `itemwhbal`.** For the 180 `ST` codes active
since 2025, the two agree on **162** and differ on **18** — and `itemwhbal` is
*lower* every time, exactly the lag a stale snapshot produces. Consistent with
V7.15 and with the project rule to prefer ledgers over balance tables.

**Prepared: `Desktop/ERP Migration/crystal_opening_balances.tsv`** — 180 codes,
`code / name / qty`, the format the Crystal Stock **Import Stock** button expects.

| | |
|---|---:|
| Codes | 180 (active since 2025) |
| With stock | 117 |
| At zero | 63 |
| Total units | 3,110,447 |

Scoped to codes moved since 2025 rather than the 433 with any non-zero ledger
balance — **338 of those have not moved since before 2020** and would arrive as
phantom SKUs on day one.

Two negatives (`5186188` −3, `5135900` −5) were **clamped to 0**; a negative
cannot be an opening balance.

**The 18 disagreeing codes are a spot-check list**, not a problem — a short
physical count instead of counting all 180 blind. Largest is `C01-1028-26-002`:
ledger 108,072 vs JES 69,752.

#### Bug found and fixed on first real use: numeric-only codes silently dropped

First paste attempt: 180 rows in the file, **only 121 rows parsed** — no error,
no warning. `parseStockPaste` (`src/inventoryClass.js`) required a code's first
cell to contain **both** a letter and a digit. All 59 missing rows were exactly
the **pure-digit** codes (`5186188`, `1177191`, `5135900`…), which are common
among JES-origin crystal SKUs.

**Fixed**: require a digit only — every real code has one, a letter is not
guaranteed. Verified against the full file: 180/180 now parse. This was a bug in
a *shared* importer (crystals and packaging both use it), so it would have
quietly dropped numeric SKUs on every future import, not just this one. Commit
`83ca410`, pushed and deployed.

**Imported: all 180 rows, 2026-07-20.** JES inventory's crystal side now has an
app equivalent. Still to confirm (not yet checked from this session — Firestore
needs a login): the total-units figure on the Crystal Stock tab reads
3,110,447, and the two clamped-to-zero codes (`5186188`, `5135900`) show 0 with
no negative artefact.

#### Two corrections to earlier notes in this file

1. **Goods receipt into the app already exists.** An earlier note claimed the app
   could not receive purchased stock and that XiangXia would need manual
   adjustments. **Wrong** — `src/poReceive.js` and `components/PoReceiveStock.jsx`
   receive PO lines into stock across all three classes, posting `receipt`
   movements tagged with the PU number, reversible. The claim came from grepping
   only `PurchaseOrderDetail.jsx` and `purchaseOrders.js` and concluding from
   absence.
2. **Crystal Stock is empty** (`0 of 0 items`), so the import has no collision
   risk with existing app data.

#### ⚠️ One latent trap in `poReceive.js`

`loadInventoryIndex` indexes metal, then crystals, then packaging, with
`// first wins on duplicate codes`. **So a code present in both Components and
Crystal Stock routes its receipts to metal, silently.** The incoming codes are
`C01-*`, `BDC-*` and numeric while components are `P-GL*`, so a clash is
unlikely — but it is worth checking after import, because the failure mode is
invisible: stock lands in the wrong class with no error.

Related vocabulary note: **"crystal" in the app means Swarovski stones.** The K9
crystal blanks (`P-GL0057…`) live under Components and are classed `metal`. That
split is functional — BOM-driven parts in Components, per-order picked stones in
Crystal Stock — but the word means two different things depending on who is
speaking, and JES adds a third (`ST` vs `SF`).

### Step 2 finally started: CuiLing's sales walkthrough (2026-07-20)

The screen captures the plan has called its main protection against discovering
an unknown function late. Five screens: SO add, SO list, SO after duplicate,
SI add, and the Document Loading dialog.

**The workflow, confirmed:** `SO (Add — or Duplicate) → Load Document → SI`. An
invoice is built by loading the sales order, which matches the model in §3 of the
retirement plan.

**⭐ Duplicate is the primary data-entry method — and it explains the UC errors.**
CuiLing's own annotation: 添加老客户新订单时直接复制以前的订单，这样客户的信息就
不需要重新输入了，只需要重新添加产品编码即可 — *"for a repeat customer, duplicate
a previous order so the customer details don't need re-entering; only the product
codes need changing."* The next screen is annotated 这是点复制后保留的信息，然后再
进行更改产品编码和UC，日期等新信息 — *"this is what's retained after copying; then
change the product code, UC, date etc."*

**So the UC is carried over by the copy and must be manually overwritten.** That
is the structural cause of every UC anomaly found this week — `UC4657` appearing
on two invoices, and `SI240240` carrying a reference belonging to Rex Wong.
They are not random typos; they are one specific, repeatable slip: duplicating an
order and forgetting to change the UC.

That matters for design. **An app that allocates the UC automatically on a new
order removes this whole error class** — it is one of the strongest arguments yet
for moving allocation off the spreadsheet.

**Built, same day (commit `8a9bff2`).** The order model had nowhere to even put
a UC — `normOrder` had `erp_pi_no`/`erp_so_no` but no `uc_no`, and `source`
collapsed anything that wasn't an in-app quote into `imported_pi`, with no
representation for an order the app originated itself. Added:

- `uc_no` on the order (free text, same as `erp_pi_no` — normally still typed in
  from Cindy's list, unchanged from today's practice) and a `duplicated` source.
- `allocateOrderUc` (`ucRegistry.js`) — allocates a fresh UC via the existing
  admin-gated `/api/uc` create op and returns the full `UC####/YY` form. Added
  `'App'` to `UC_SOURCES` so app-issued numbers are visible in the registry UI
  rather than falling into Other.
- **A Duplicate button on the Shipments list**, matching where CuiLing actually
  triggers it in JES. Copies customer, currency, incoterm, destination, notes,
  lines; resets `erp_pi_no`/`erp_so_no`/date/status/totals (they belong to the
  source document); **allocates a fresh UC instead of copying the source
  order's** — the one behaviour change that closes the error class.
- UC# as a third field on the order form, alongside PI Number and SO/Doc No.

This changes nothing about a regular new order — UC stays a hand-typed field,
same habit as today. Only Duplicate behaves differently, because Duplicate is
where the bug lives.

**Verified:** full `npm run build` clean (2137 modules), dev server boots with
no console errors, `/shipments` redirects to sign-in as expected. **Not
verified:** anything past the sign-in wall — the actual `/api/uc` call needs
admin auth, which was not entered. CuiLing or the owner should click through one
real Duplicate before relying on it.

#### ⚠️ First version was built into a component that never renders — fixed same evening

Owner: *"where is the duplicate? i can't find it."* Because it wasn't visible —
`Shipments.jsx`, the file the feature above was built into, is **dead code**:
imported once in `App.jsx`, never rendered as a JSX element anywhere. `/shipments`
redirects to `/shipping`, which renders a different component entirely —
`ShipmentsList` inside `Shipping.jsx`, a table, not a card list. Picked the file
by name matching what a "shipments list" ought to be called, without tracing the
actual route first — the same mistake as the `FGDestructionItemDetail` monitor
filter earlier tonight: pattern-matched on a name instead of checking what
actually runs.

**Fixed, commit `8883762`.** Moved the whole feature into the real
`ShipmentsList` — Duplicate is now a trailing icon column in the orders table,
with `uc_no` shown next to the customer name. `Shipments.jsx` reverted to its
pre-tonight state; it is still dead/unrouted code and a candidate for deletion,
left for the owner rather than removed silently. Rebuilt clean, same
verification limit as before — the click-through itself still needs a real
signed-in session.

**The UC lives in the SO `Reference` field**, in full `UC####/YY` form —
`raw.salesorder.soref`. Verified against the screenshots exactly
(`SO260024 → UC4944/26 → 7,613.94`, matching the registry to the cent).
**73 of 76 SOs since 2025 carry one**, so the SO→UC join is nearly complete and
directly usable.

Also visible in the live list: **`UC4920//26`** — a double-slash typo, exactly
one row (`SO260017`). Real, and the kind of thing an allocator prevents.

### ⚠️ JES's own exchange rates are NOT the PBIS rates — never source them

The SO screen carries an Exchange Rate field, and it disagrees wildly with
Cindy's audit table:

| Currency | JES `soexrate` (since 2025) | PBIS FY2026-27 |
|---|---|---|
| USD | **1** (39 orders) | **7.75** |
| EUR | 8.5 (13), 8.6 (5), **0.85** (1) | **9.00** |
| GBP | **7.5** (2) | **10.50** |
| AED | 3.67 | *(not in the table)* |

USD orders default to `1`, EUR varies across three values including a
reciprocal-looking `0.85`. **JES's rate field is unreliable and unrelated to the
books.** The PBIS export must take rates only from Cindy's audit table — this now
has three independent confirmations.

`AED` also appears, and is not in her rate table at all.

### Smaller observations worth keeping

- The Sales Invoice header has a **`Prefix` dropdown** (`SALES INVOICE`), so other
  document prefixes exist in that screen — but `sidoctype` is `SALESINVOICE` on
  all 5,455 rows, so **DN/CN do not live there.** Still unresolved pending
  Cindy's captures; `salesreturn`/`purchasereturn` carry a null doctype.
- The invoice has **`Gst Amt %`** (tax) and **`Change all warehouse to`** — the
  latter is how the FTBS deduction is targeted.
- The Document Loading dialog has a **`Production In Item`** checkbox, tying
  invoice creation to production-in.
- Statuses `OPEN` / `CONFIRMED` are visible throughout the SO list, consistent
  with the confirmation finding.

### New requirement: a 31 March stock valuation for the year-end audit

Cindy needs a snapshot **value** at the financial year end, in three parts:

| Part | Where it lives today | App readiness |
|---|---|---|
| **B2C finished goods** | Excel, managed by **ChunCi** — not in JES | ❌ outside both systems |
| **Done but not yet shipped** | nowhere — derivable from order state | 🟡 conditional, see below |
| **Components in the warehouse** | app ledgers (after the stocktake) | 🟡 quantities yes, value no |

**This partly reverses the "output is implicit" decision** (§4 of the retirement
plan). The audit needs a done-but-not-shipped figure, which is a finished-goods
value. The saving grace is that it does **not** require holding a finished-goods
balance — it can be *derived* from orders that have had production-in but are not
yet shipped, valued at BOM cost. Derivation rather than a stored balance keeps
the original decision intact.

⚠️ **Correction to the owner's proposed method.** The suggestion was to derive it
from sales invoices plus `uc_registry`. Those tell you what has been *invoiced* —
so their complement is "not yet invoiced", which is **not** the same as "produced
but not shipped". An order can be un-invoiced and not yet made. **Only the app's
production-in timestamp distinguishes them.**

**Consequence: XiangXia's trial period is load-bearing, not just habit-forming.**
If production-in is not recorded between now and the year end, the
done-but-not-shipped figure cannot be produced at all. That changes "try to use
the app as much as possible" into a requirement with an audit deadline attached.

**Gap to build: nothing in the app values stock.** The ingredients both exist —
quantities in the ledgers, `unit_cost` volume tiers on components — but nothing
multiplies them. A valuation report is well scoped and now has a date attached.

**Two things to settle with Cindy:**

1. **Which 31 March?** If it is 2026-03-31 this is historical reconstruction from
   JES and the Excels; if 2027-03-31 the app can be designed to produce it. Very
   different pieces of work.
2. **Which cost basis?** Component costs are stored as *volume tiers*
   (`min_qty` / `unit_cost`), so there is no single unit cost to read. Audit
   valuation usually wants actual purchase cost — that rule needs stating.

**Also new: ChunCi is a fourth person and a third spreadsheet.** The map is now
XiangXia (production, stock, item master, purchasing — keeps the metal stock
Excel), CuiLing (sales orders, invoices), Cindy (books, UC registry, PBIS),
ChunCi (B2C finished goods Excel).

### ⚠️ JES blocks invoicing without FTBS stock — production and sales are coupled

CuiLing, asked whether JES will raise an invoice when the finished-goods
warehouse is short: *「成品倉唔夠料，JES confirm唔到單。我要做adjustment，
在成品倉加數量才能夠confirm invoice.」* — **it will not confirm.** The invoice
stays `open` until someone manually adjusts stock into FTBS.

This was flagged as the one thing to check before setting a production cutover
date, and the answer is the bad one. Once production-in stops, FTBS is never
replenished, so **the work does not disappear — it moves from XiangXia to
CuiLing.** That inverts the argument that made production the safe first step
(migrate what the team most wants rid of).

| Since 2025 | |
|---|---:|
| SI movements out of FTBS | 924 |
| IA adjustments into FTBS | 218 (all user `ADM`) |
| Days those fall on | **20** |

FTBS is *already* short often enough to need topping up every two to three
weeks, and it is done in **batches, not per invoice**. So the interim is a
**periodic bulk top-up**, not an adjustment per document — a workaround to keep
a number JES demands and nobody trusts, given the real stock lives in Excel.

**Consequence for the meeting: production is not "pure removal of work".** For
CuiLing it adds some. Full detail in `JES-RETIREMENT-PLAN.md` §4 checklist.

### The UC registry was built and never adopted (found 2026-07-19)

Owner asked CuiLing and Cindy how UC numbers are allocated. Answer: **Cindy keeps
an Excel file and CuiLing fetches a number from it when a new order comes in.
Cindy still owns the registry.**

Checked against the data, and it is unambiguous:

| | |
|---|---|
| Rows in `uc_registry` | 3,691 |
| Rows **not** created by the migration | **0** |
| `migrated = true` | **3,691 (all)** |

V7.14 replaced the team's `Invoice_Check_lists.xls` with `/uc-registry`, and the
app **already allocates UC numbers server-side** (`uc_no` is a DB default,
never client-set — see `netlify/edge-functions/uc.js`). But **not one number has
ever been issued through it.** Every row is a one-time import of Cindy's
spreadsheet, so the app's copy is a snapshot that begins ageing immediately.

That explains the one genuine gap found in the PBIS reconciliation — `UC4926`
with a blank `jes_si`, since fixed. (`UC4933` looked like a second case but was
not: it is correctly marked `VOID`, and voids are filtered between the working
`.xls` and the CSV. See `PBIS-IMPORT-FORMAT.md`.)

**This is the adoption risk in `JES-RETIREMENT-PLAN.md` §5, already realised
once.** A feature shipped, the old spreadsheet kept running, and nobody noticed
for two cycles. It also means UC allocation must genuinely move into the app
before the app can issue invoices — and **the person to convince is Cindy, not
CuiLing.** Two systems both handing out UC numbers would collide.

### What CuiLing actually sends: a JES-generated PI, printed to PDF

So before she can stop using JES, **the app must generate the PI document**. It
can print quotes, packing lists and purchase orders; it cannot produce a sales
order or invoice document. That is the concrete build item for her area.

Worth noting the loop this closes: the app currently **AI-parses a PDF of that
PI** (`netlify/edge-functions/extract-pi.js`) to get data it would already hold
if it had generated the document. Generating the PI removes the parse entirely —
this is exactly the "stop double-entry" of step 3.

### Correction: Mascot is dormant, not finished

Yesterday's note concluded that because M03's last invoice was 2024-12-27, `UC`
was safe as a universal key going forward. **Owner: Mascot still has business,
"maybe one order per year."** So the `UA` series is dormant, not dead, and the
app cannot assume every sale carries a UC. ~340 of M03's 379 invoices sit outside
the registry.

## Where V7.17 starts

**Immediately, on the LAN — before CuiLing raises anything in the app:**

1. `git pull`, then run the sync. **Incremental is now enabled** for seven
   tables, so this should take minutes, not five hours. It is the first
   incremental run — watch it, and check `meta.sync_state` afterwards.
2. **Re-verify the SO and SI seeds.** CuiLing raised invoices on 20–21 Jul that
   the mirror has not seen, so `JES_SI_SEED_BY_YEAR` in `src/soNumber.js`
   (currently 93) is probably stale. **A stale seed means the app's first
   invoice silently reuses a number JES already issued.** One-line fix once the
   real max is known.
3. Tell CuiLing the rule agreed: **new SO/SI in the app only; edits to existing
   JES documents stay in JES**, and the app-created ones are edited in the app
   because they will never appear in JES.

**Then, in dependency order:**

4. **Walk one invoice end to end yourself** before CuiLing depends on it.
   Nothing in the invoice path has been exercised: allocation writes a UC to
   Supabase and the order to Firestore, and those two have never had to agree on
   a real transaction. Ten minutes, and it converts "her first bug" into "our
   first bug".
5. **Resolve the PBIS gap.** Cindy builds her import from JES, so app-raised
   invoices reach no books. Simplest interim: CuiLing keeps recording number and
   total in Cindy's sheet. The real fix is the exporter — fully specified in
   `PBIS-IMPORT-FORMAT.md`, not built.
6. **Production cutover** — the code is done; what remains is a date, the
   crystal opening balances (imported, needs a physical check), and the FTBS
   top-up arrangement with CuiLing.
7. **The 31 March stock valuation.** Nothing in the app values stock: quantities
   and unit costs both exist, nothing multiplies them. Has a deadline attached
   and depends on XiangXia recording production-in.

**Waiting on people, not code:**

- **XiangXia's screen walkthrough** — CuiLing's was the single most valuable
  hour of V7.16 and hers is the side going live first.
- **Cindy:** which 31 March, the cost basis, the DN/CN screen captures, and
  whether MXN was inverted in the 2024-25 batch (~HK$1,456 on `SI250016`).
- The three §5 decisions from V7.15, still open.

**Housekeeping carried forward:**

- **`JobOrderBOM` is the last table on full sync** — probe it or leave it.
- **The 169 ambiguous duplicate images** — same filename, different files;
  first match wins, so 0.7% of item images may be the wrong one.
- **`poReceive.js` "first wins on duplicate codes"** — a code in both Components
  and Crystal Stock routes receipts to metal silently. Worth one check on the
  first crystal PO receipt.
- Run `Settings → Component Codes` across all components — superseded alloy
  codes are a costing-accuracy problem, not tidiness.
- `render-service/engine/core.py` holds committed but **inert** customizer
  iridescence work. Fix noted in commit `3bb9d31`.
- `/bank-audit` was a one-off; it can go once bank accounts are settled.

### Deployment notes

- **No new env vars for the app.** `erp-sync/.env` gained `SUPABASE_URL` and
  `SUPABASE_SECRET_KEY` for the image upload.
- **New Supabase objects:** storage bucket `erp-item-images` (private, 22,557
  objects); `uc_registry_backup_20260720` (a pre-edit snapshot, safe to drop
  once the registry is settled).
- **New Firestore collections:** `counters/so_<yy>` and `counters/si_<yy>`,
  created on first document-number allocation.
- **`tables.yaml` now runs seven tables incremental.** A full run remains the
  repair path — in particular for the 556 `ItemTransaction` rows whose
  `LastUpdate` is null and which incremental can never see.
- **Node was installed and the build actually run this cycle** — the first real
  build pass in a while, and it now runs on every change. The Mac still has no
  permanent Node; it was fetched into a scratch directory.
- Print documents (PI, SI, packing list) have **not** been verified as rendered
  output. They need a real order behind the sign-in wall.

## Current Status — V7.15 CLOSED as of 2026-07-19

Commit chain `e3b160f`→`548958d` (25 commits), all deployed. V7.15's theme is
**integrating the app with the ERP with a view to retiring JES**. Owner's framing:
be able to query everything useful out of the ERP, map the Firebase data onto
Supabase as one source of truth, then take over the writing so the old system
can be switched off.

Full findings: **`V7.15_ERP_Inventory.md`** — this is the summary.

### 1. The scope is far smaller than it looked

Surveyed the whole mirror (`erp-sync/inventory.py`, read-only):

| | |
|---|---|
| Tables mirrored | 494 |
| **Empty** | **286** |
| Active in the last 3 months | **52** (98.5% of all rows) |
| Dormant 3 yr+ | 93 |

JES is a *jewellery* package (gold, diamonds, hallmarking, POS, consignment,
customs). This business uses six modules of it: **items/inventory, job
orders/production, sales, purchasing, customers/suppliers**. So this is not
"build an ERP" — it is closing gaps in an app that already covers most of them.

**Quoting has already been migrated** and nobody recorded it: `quotation` stops
at 2024-12-20. A precedent that the pattern works.

### 2. Accounting is out of scope — and the books are in PBIS

JES's GL was **never used**: `acjournal`, `acsettle`, `acperiodended`,
`acbudget` are all 0 rows; only vendor config remains, last touched 2004–2006,
one row stamped by user `demo`. Owner confirmed the books are kept in **PBIS**
(separate system, on Cindy's machine).

Cindy's journal reports were parsed (`erp-sync/parse_pbis.py`). The key finding:
**PBIS already carries the app's UC number** —
`SALES INVOICE SI250040 / UC4743/` — so the join across JES, `uc_registry` and
the books exists already. **152 of 152 UC numbers in the books are in the
registry; zero orphans**, an independent validation of the V7.14 migration.

The books run **~5 months behind** (median posting lag 153 days, max 373) — so
PBIS is history, not a live source of "what's paid".

Still unseen: the **JES→PBIS import file**. That is what an app-generated
invoice must reproduce, and it is the reason invoicing should not be the first
function migrated.

### 3. Document model (owner)

| Team says | JES doc | Generated in | In the app |
|---|---|---|---|
| **PI** | **SO** | JES | PDF uploaded, AI-parsed into Firestore |
| **Invoice** | **SI** | JES | referenced by number only |

An SI is often copied from an SO **but not always** — simple sales are invoiced
with no SO. Any invoice module must support both paths.

**The app re-parses data it already has.** SO lines exist as clean rows in
`erp_sales_order_line` (188 k). So `ShipmentForm` now cross-checks a parsed PI
against the ERP's own order and offers to adopt it — augmenting the parser, not
replacing it, since an order raised today isn't synced yet.

### 4. What shipped

- **ERP Lookup → Inventory**: stock on hand by warehouse and item type.
  Computed from the movement ledger, **not** `itemwhbal` — that table is a stale
  snapshot (8,368 of 8,599 non-zero rows have a null `lastupdate`). *Rule: prefer
  JES's ledgers over its balance tables until each balance table is proven.*
- **Customer / supplier detail panels**, with payment terms and methods resolved
  from their lookup tables.
- **Bank accounts** (`Settings → Bank Accounts`) — the ERP has **no bank master**
  (`raw.bank` is 2 rows from 2003–05; account-number columns 0-populated), so
  this is new app data. One default per currency enforced by a partial unique
  index; IBAN mod-97, SWIFT/BIC and sort-code/ABA validation at the API; an
  append-only change audit (`SECURITY DEFINER`, so the API can read history but
  not forge it). Wired into the quotation with a currency-mismatch warning and a
  snapshot onto the document.
- **BOM coverage check** on Range Costing — merges every ERP variant of a design
  and reports what isn't costed. Level 1 only: level 2 is raw alloy from when the
  factory made FM parts in house, and those are now bought finished.
- **Component code audit** (`Settings → Component Codes`) — see §5. Reports
  three states: not in the ERP; exists but **no current BOM uses it**
  (superseded — the interesting one, invisible to a plain existence check); or
  exists and is built with. "What do the BOMs use?" ranks replacements
  server-side (`erp_code_alternatives`) among components current BOMs actually
  use — the `.NN`-stripped code first (right ~34% of the time and exactly right
  when it hits), then longest shared prefix by usage.
- **Renamed to Operation Center**, with `V7.15 · <build time>` under the logo.
  Name and version live in `src/appInfo.js`; the build stamp is injected by Vite
  so "is my change live yet?" is answerable at a glance. The browser tab stays
  "Crystocraft Customer Portal" — the same deployment serves the customer
  storefront and those OG tags are customer-facing. `package.json` realigned to
  7.15.0, collapsing three numbering schemes into one.
- **Fix:** freight quotes saved but never displayed. `where` + `orderBy` needed a
  composite index that doesn't exist; `catch {}` turned the error into an empty
  list. Silent catches in `logistics.js` now log.

### 5. Open findings that need a decision

- **The costing may be anchored to superseded part codes.** `FM-K(32).03-C`
  ("鋅合金", zinc alloy) is used by **0** current BOMs; every BOM builds with
  `FM-K(32)-C` ("底座配件 chrome", 526 BOMs). These are the old in-house part
  codes from before the FM parts were bought finished. If so, some unit costs
  reflect what it cost to *make* a part, not what is now *paid* for it.
- ~~**Multi-invoice UC numbers** — UC4836 is `SI250128/137` in the registry,
  unparseable. How should these be recorded?~~ **Answered by owner 2026-07-19:
  they should not exist.** *"There will never be one UC, 2 invoices. Either it is
  an update — there will be a suffix at the UC, e.g. UC1234 updated by UC1234-a —
  or it is a wrong input/typo."* So `UC4836` is an error, not a pattern needing a
  design. Measured: only **5 of 3,691** rows have more than one invoice in
  `jes_si`. Rare — but it recurs, so an app owning the registry should **detect
  and reject** it rather than assume it cannot happen.
  **New requirement out of the same answer:** UC numbers take **update
  suffixes**, and **227 of 3,691 (6.1%)** are not plain `UC####` — 72 as
  `UC####(A)`, 31 as `UC####-#`, plus ~72 compound `UC####/UC####` forms that are
  a separate, still-unexplained thing. The app's allocator issues plain
  sequential numbers only, so it cannot yet express an update. See
  `PBIS-IMPORT-FORMAT.md`.
- **Packaging is not costed per product.** The ERP BOM carries the gift box,
  hang tag, tissue, silica gel; the app stocks packaging as a pool.

### 6. The retirement plan

`JES-RETIREMENT-PLAN.md` was written this cycle: nine steps from here to
switching JES off, in plain language, with the numbers included.

Its main decision: **drop production job orders**. Owner's instinct, confirmed
in the data — of 131,752 job orders, item/qty/customer/delivery are 100%
duplicated from the sales order line, and **wastage, the field that would
justify the paperwork, is filled on 2 of them**. The app already records
everything worth keeping (`reserveForOrder`, `issueForOrder`, `produceForOrder`
with `committed_at`), so nothing needs building. Owner confirms nobody uses the
production-in date, and the team will be glad to see the back of it.

Consequence: **production becomes the first function to migrate** rather than a
late item — highest keying cost, lowest data loss, doesn't feed PBIS, and the
team wants it. That last point matters, because team adoption is the main risk
to every cutover.

Caveat recorded there: 100% of material issues hang off a job order in JES, so
"drop job orders" must never become "stop recording material issues".

## Current Status — V7.14 CLOSED as of 2026-07-17

**Deployed to Netlify (live `03b922b`).** Commit chain `57b5f3c`→`03b922b`
(18 commits). V7.14's theme was **getting the legacy ERP's data out of the ERP
and into this app** — a one-way archive of the whole JES database into Supabase,
a set of read-only lookups in the app on top of it, and then replacing the
team's cross-channel invoice-tracking spreadsheet with a real registry.

### 1. ERP → Supabase archive (`erp-sync/`, tagged V1.0)

Built and ran a one-way, **read-only** mirror of the legacy JES ERP into a new
Supabase Postgres project. See `erp-sync/ERP-SYNC-V1.0.md` for the full as-built
document; the essentials:

- **Environment (discovered on site):** SQL Server 2008 R2 on `192.168.10.251`
  (machine `SQDB08`), real database **`JES_UnitedArt`** (the `UNITEDART` in
  `JES.ini` is only JES's alias). The `sa` password in `JES.ini` is app-encoded
  and unusable; the read-only login was created by connecting as the Windows
  `administrator` over **NTLM**.
- **`erp_readonly`** SQL login (`db_datareader`, write-blocked — verified) is
  what the sync uses. Credentials live only in `erp-sync/.env` (git-ignored).
- **Pure-Python drivers** (`python-tds`) — deliberately no Homebrew/unixODBC, so
  the tool runs on the on-site M1 Mac (and would run on a Raspberry Pi unchanged).
- **Result: 494 tables · 18.7 M rows · ~2.9 GB** in Supabase `raw.*`. The 42 GB
  source shrank because `nchar` padding and SQL Server indexes aren't copied.
  Chinese text is clean throughout. `SystemAudit`/`LogonLog` deliberately skipped.
- **Two real bugs found and fixed during the first full run** (both in `sync.py`):
  a legacy Big5 `varchar` column with bytes invalid in cp950 blew up the client
  decoder and *wedged the connection*, cascading into 305 failed tables. Fixed by
  converting non-Unicode columns to `NVARCHAR` server-side, plus a per-table
  source reconnect so one bad table can never cascade again.
- Perf: write batch tuned 1000 → 5000 rows (~3.7× faster).

### 2. ERP Lookup in the app (Phases 1–5)

A new admin-only **ERP Lookup** page (`/erp-lookup`) reading the archive through
a curated SQL layer — the app never touches `raw.*` directly.

- **Access path:** browser → `/api/erp` Netlify edge function (verifies the
  caller's Firebase token **and** `role: 'admin'`) → Supabase via the secret key
  **server-side**. The Supabase key and the ERP data never reach the browser.
  Admin-gating the whole endpoint matters because item/invoice data carries
  costs, margins and supplier pricing.
- **Phase 1** — customer + supplier lookup.
- **Phase 2** — item master. `raw.item` is a revision-*history* table (1.4 M rows,
  ~44 k codes, ~32 revisions each), so `erp_item` is a **materialized view of the
  latest revision per code** (~44 k rows, trigram-indexed). Search went 7 s → ~350 ms.
- **Phase 3** — **BOM explosion**. `erp_bom` materialized view (current BOM =
  latest revision per parent, ~432 k of 10.3 M lines) plus `explode_bom(code)`, a
  recursive, cycle-guarded, depth-capped function returning the full multi-level
  tree with extended quantities. Surfaced as a tree modal.
- **Phase 4** — sales invoices + sales orders (header search + line-items modal).
- **Phase 5** — purchase orders (same shape, keyed to supplier).
- **Money breakdown fix:** the first version of the lines modal totalled only the
  line items, which does **not** reconcile with the header once discounts/freight
  /tax apply. Freight, delivery, packing and card charges turned out to be
  **surcharge lines in separate tables**, and tax is `sigstamount`. The modal now
  shows the true breakdown: `subtotal − discount + surcharges + tax = grand total`,
  then deposit and balance. Verified against real documents.
- Both matviews are refreshed automatically after each sync (`refresh_views.sql`,
  run by `sync.py` on a clean finish).

### 3. UC Invoice Registry — replaced the tracking spreadsheet

The team tracked every order across **ERP, Alibaba, Amazon, online shop and
retail** in a shared `Invoice_Check_lists.xls`, assigning a unique **UC#** to each.
That is now a real feature (`/uc-registry`).

- **One Supabase table, `public.uc_registry`** — the *whole* registry (all 3,691
  historical rows plus everything new). Initially built on Firestore, then
  **deliberately moved to Supabase** so live and history live in one SQL table,
  joinable to the ERP invoices, with proper search and reporting.
- **UC# allocation is a Postgres sequence** (`uc_seq`, via the `uc_no` column
  default) — atomic and collision-free, which the shared spreadsheet never was.
  Next number is **UC4949** (history ends at UC4948).
- **Migration reality check:** 2,059 rows had an outstanding balance, but dating
  back to 2016 — the `O/S Balance` column was never zeroed on payment. So only
  the **81 genuinely-recent (2025–26) outstanding items** are `open`; all older
  history is `closed`. This also stops stale balances polluting the AR totals.
- **Write path:** `/api/uc` edge function (list/create/update), same admin gate
  and server-side key as `/api/erp`.
- **Features:** outstanding-by-currency AR summary; search; filters for
  **source**, **status (Open/Closed/Void/All)** and **confirmed**; 500-row pages;
  **Void** status for cancelled/mistaken UC#s (keeps the number for audit, excluded
  from AR); a **date picker** that auto-fills the sheet-style `/YY` year; and a
  **search-as-you-type ERP invoice picker** (supports the real workflow: create the
  UC first, link the SI# later). A row's **JES SI# drills into the real ERP
  invoice** — lines, surcharges and full money breakdown.
- The separate "UC History" tab was removed once the registry held everything —
  keeping it would have recreated the two-places split the owner wanted gone.

### 4. Infrastructure / workflow

- **iCloud was silently corrupting this git repo.** Found duplicate
  `main 2`…`main 7` ref/index files dating back weeks, from iCloud racing with
  git writes; a `git fetch` finally tripped on it. Cleaned (`git fsck` now clean)
  and **the repo moved out of iCloud to `~/Developer/costing-tool`** on both Macs.
  Git — not a synced folder — is now the sync mechanism. See "Working across two
  Macs" at the top of this file.
- Git push from the on-site Mac is authenticated with a fine-grained PAT stored
  in the macOS keychain.

### Deployment requirements introduced this cycle

- **Netlify env vars:** `SUPABASE_URL`, `SUPABASE_SECRET_KEY` (the `sb_secret_…`
  server-side key — *not* the publishable one). `VITE_FIREBASE_PROJECT_ID` is
  reused for token verification; no new Firebase var is needed.
- Supabase project **JES** (`vpcwakkotlpfixqpzqmr`, ap-northeast-2, Pro plan),
  reached over the **session pooler** on port 5432 (the direct host is IPv6-only).
- The ERP sync itself must run from a machine **on the Crystocraft LAN and the
  internet at once** — currently the on-site Mac, run manually.

### Known gaps / where V7.15 could start

- **Incremental sync is not enabled.** All 494 tables are full-replace. The four
  giants all have a PK + `LastUpdate`, so they're ready for it, but two things
  must happen first: `ensure_target_table` creates no unique index, so the
  upsert's `ON CONFLICT` would fail; and `LastUpdate` needs verifying that it
  changes on every *edit*, not just insert. Until then, **transaction data
  (invoices/orders/POs) is only as fresh as the last manual sync** — the app
  labels it "as of last sync". This is the highest-value next step.
- **Nothing in this cycle was build-tested locally** — the on-site Mac has no
  Node, so every UI change was verified by the owner on the deployed site. Worth
  a pass with the build running.
- **The "Confirmed" flag** was carried over from the spreadsheet; its exact
  business meaning is pending the team's input (keep / rename / drop).
- **Dormant leftovers**, harmless but removable: the Firestore `uc_invoices`
  collection (81 imported docs) and its `firestore.rules` blocks, plus the
  `erp_uc_archive` table — all superseded by `uc_registry`.
- `erp-sync/.venv` has stale absolute paths from the folder move (`pip` shebang
  broken; `python -m pip` works). Recreating the venv would tidy it.

## Current Status — V7.13 CLOSED as of 2026-07-14

**Deployed to Netlify (live `7819bb0`).** Owner's stated focus for V7.13 was
"more inventory build" — this cycle moved component inventory off the ERP and
onto this app as the source of truth, across all three material classes, plus
a same-session bug-fix batch. **V7.14 begins fresh in a new conversation.**

### The inventory build (core of V7.13)

**Starting decision — TWO deduction mechanisms, not one.** Reviewed the
owner's live ERP export (`FSTK.XLS`, 255-line warehouse balance) and a manual
crystal in/out ledger (`捷克水晶进出仓明细2026.xls`, 26 colour-SKU sheets,
1,183 issue rows across ~3.5 years). Finding: 84% of crystal issues were
already batch-per-order-per-colour tied to a PI/SO; ~15% were samples,
exhibition pieces, and defects with **no order at all** — a per-product BOM
model structurally can't record that 15%, so it would drift from the ERP
within weeks. Decision, agreed with the owner:
- **Metal components** → per-unit BOM explosion (pre-existing; deterministic,
  forward-MRP-worthy).
- **Crystals & packaging** → **batch issue per order** against an append-only
  ledger, no per-product colour/type BOM. Full evidence and reasoning kept in
  `Inventory_Roadmap_V7.13_Spec.md` (in-repo).

**Foundation — the stock ledger (`src/stockLedger.js`).** On-hand became a
DERIVED running balance over append-only movements (`range_components/{id}
/movements` etc.), never a mutable number written in place — the previous
`stock_qty` field is now only ever a cached mirror, updated inside the same
Firestore transaction as every movement. `postMovement()` lazily seeds an
opening balance on first use (no separate migration script). Movement types:
receipt / issue / adjustment / stocktake, later extended with reserve /
release / produce (see below). Every write path that used to touch `stock_qty`
directly (inline stock editor, the component edit form, the bulk stock-list
importer) now posts a movement instead.

**Order-driven deduction — metal (step 2), then crystals + packaging.** A
manual, reversible "Issue" action per order (owner's explicit choice over
auto-on-confirm / auto-on-ship): metal reuses the existing MRP BOM explosion
so issued quantities always match the Requirements report; crystals and
packaging get a manual multi-line batch picker per order (mirrors the Excel
practice). Both idempotent and reversible, order-tagged so a SKU's ledger
shows which order consumed it.

**Three inventory classes, one engine.** Crystals (`src/crystals.js`) and
packaging (`src/packaging.js`) were built as their own Firestore collections
so they never enter the figurine MRP/BOM, then unified into a single generic
"simple inventory class" factory (`src/inventoryClass.js`) — net −401 lines,
zero data migration (every field name preserved via a per-class config
object). Metal (`range_components`) stayed a separate, richer implementation
(plating, supplier quotes, BOM links, MRP) — deliberately not folded in.

**Reserve → Production-in (two-stage model, all three classes).** The owner
clarified the real ERP workflow mid-cycle: components are **reserved** at
order confirmation + deposit (allocated, sitting on the production line,
on-hand unchanged) and only **produced-in / committed** later when actually
built into finished goods. This was wanted for crystals and packaging too, to
calculate correct vendor material requirements. Implementation:
- Ledger gained a second balance — **Reserved** — alongside on-hand, with
  **Available = On-hand − Reserved**. New movement types `reserve` / `release`
  / `produce`, all inside `stockLedger.js`'s `movementEffect()`.
- Generic order functions in `src/orderStock.js`: `reserveForOrder` /
  `produceForOrder` / `releaseForOrder` / `reverseProduceForOrder`, driven by
  a per-class config (`metalOrderConfig`, plus `crystalInventory.order` /
  `packagingInventory.order`). Legacy single-stage "issued" orders from the
  first metal build read as already-produced-in and reverse cleanly — no
  backfill needed.
- **Available**, not raw on-hand, now drives admin buildable
  (`buildableFromComponents`/`makeLeadWeeks` in `criticalComponents.js`), the
  customer figurine page, and the Component Requirements/MRP report — so a
  reserved order genuinely stops a new order from being promised the same
  stock, and the MRP report excludes already-reserved/committed orders from
  demand (this also closed the earlier "double-counts a reserved order's
  demand" gap).

**Visibility — Inventory Status page.** New `/inventory` screen
(`src/pages/InventoryStatus.jsx`) aggregating all three classes: On-hand /
Reserved / Available, sortable columns, a class filter, a "reorder only"
toggle, and CSV export for handing straight to purchasing. Each SKU now has
an editable **reorder point** (default: flag only when Available goes
negative) so hot/active items can be flagged before they run dry, not after.

**Closing the loop — PU receive-to-stock.** New `src/poReceive.js` +
`PoReceiveStock.jsx` card on the Purchase Order detail page: matches each PU
line to an inventory SKU (explicit component link first, then item code,
across all three classes), posts a `receipt` movement per line tagged with
the PU number, defaults received qty to ordered qty but is editable per line
for partial deliveries, idempotent + reversible. Completes **reorder list →
raise PU → goods arrive → Receive → stock rises**, with two-way traceability
between a PU and the SKUs it stocked.

### Same-session bug-fix batch (separate from the inventory build)

- **Customer catalogue lost your place.** Opening a product detail then going
  back reset the search/category/status filters and jumped to the top of the
  catalogue. Fixed on both storefronts (figurine + corporate): filters persist
  in `sessionStorage`, and the last-opened card scrolls back into view on
  return.
- **"Make admin" was a one-click trade-secret risk.** A stray click on Portal
  → Account could silently promote a customer to full admin (sees every
  cost/margin/supplier in the tool). Now requires typing `MAKE ADMIN` to
  confirm, restyled as a red danger action; "Revoke admin" now reverts to a
  normal **approved** customer (keeps shopping access, loses costing access)
  instead of dropping them to pending.
- **Packing list — pallet CBM/weight didn't match reality.** The team's Excel
  reference showed two different, intentionally-non-reconciling views: loose
  carton dimensions/weight (what the customer sees when they unpack) vs. the
  final wrapped-pallet dimensions/weight (what customs/the forwarder need,
  which is *larger* than the carton sum due to stacking gaps, plus the
  pallet's own timber weight). The app was only using the carton sum. Fixed
  with a two-view split: the carton table's totals row stays as loose-carton
  sums (reconciles down the columns); a new boxed **PALLET SUMMARY** section
  shows each pallet's wrapped dimensions, final weight (cartons + pallet
  weight), and final CBM (from the pallet's own measured L×W×H), with the
  carton subtotal alongside for cross-reference. Pallet weight defaults to
  8kg but is now editable per pallet (real pallets vary). Shared calc
  (`palletisedTotals()` in `src/packing.js`) keeps the editor and the printed
  PDF in agreement.
- **Carton numbering didn't match physical stacking.** Each carton card now
  has up/down move controls; moving a carton renumbers the whole list (CTN
  ranges recompute automatically) so the printed sequence can be made to
  match how the cartons are actually stacked on the pallet.

### Rules-paste log (manual Firebase Console pastes, all confirmed done)
`range_components/{id}/movements`, `crystals/{id}` + its `movements`,
`packaging/{id}` + its `movements`. The R1 reserve/release/produce movement
types and the PU-receive feature needed **no** rules changes (existing paths
already admin-ruled).

### Commit chain (in order)
`77cfa43` → `d8f5416` → `0fa8a2d` → `2837756` (roadmap spec) → `9313997`
(ledger step 1) → `81ea847` (metal issue step 2) → `551bab5` (crystals-1) →
`edf2355` (crystals-2) → `564b8c9` (packaging) → `716bd11` (DRY unify) →
`e1a91d5` (reserve/produce R1) → `09796b8` (Available-everywhere R2) →
`4c29477` (Inventory Status page) → `1ff96f4` (sort + reorder point) →
`78ea100` (Make-admin guard + pallet CBM/weight) → `717f86b` (catalogue
filter persistence) → `7c89b98` (pallet two-view split) → `b3620fe`
(editable pallet weight) → `af5a5dd` (carton reorder) → `7819bb0` (PU
receive-to-stock).

### What's verified vs. what still needs owner eyes
Every change in this cycle is build-clean and the pure logic (ledger
math, palletised totals, PU-line matching, requirements exclusion) is
headless-tested. Most UI was click-through-verified live by the owner
during the session; the **PU receive-to-stock feature was built and tested
headlessly while the owner was away and has not yet been exercised live** —
first thing to check next session.

### Deliberately not done in V7.13 (candidates for V7.14+)
- **Financial-truth milestone** — a valuation basis (weighted-avg/FIFO; "last
  actual paid" from the PU↔component link is *not* a valuation method) and a
  period-lock, the real prerequisite for retiring the ERP for accounting
  purposes (V7.13 only delivers *operational* truth).
- **Migration path** — one clean opening-balance stock-take, then a shadow-run
  reconciling this app's ledger against the ERP's `FSTK` for a full cycle,
  before anyone trusts this as the sole source of truth.
- Owner may also want to route their team's review/feedback from this session
  into a fresh bug/polish batch before starting new feature work.

Full decision-by-decision write-up (including the crystal-Excel evidence
counts) lives in `Inventory_Roadmap_V7.13_Spec.md` in this repo.

## Current Status — V7.12 CLOSED as of 2026-07-10

**Deployed to Netlify (live `315eff4`).** Never got a full write-up in this
in-repo file at the time — recorded here for continuity between V7.11 and
V7.13. Commit chain `d28a1ad`→`315eff4` (14 commits).

- **Supplier PO module** (centrepiece) — fast PO draft/print/parse tool: PDF
  parser (Gemini), PU number optional/typed-in-later (ERP stays the source of
  truth for the assigned number), PU↔component "last actual paid" link
  (deliberately decoupled from costing — quotes still drive cost), duplicate/
  reorder, supplier-page integration. MRP netting deliberately deferred.
- **Mobile scroll stuck/bouncing** on admin pages — `Layout.jsx`'s `h-screen`
  (100vh) didn't track the real mobile viewport as the address bar hid/showed
  during scroll; fixed with a `100dvh`/`100vh`-fallback utility +
  `overscroll-contain`.
- **Quote module fine-tuning** — editable Remarks (was read-only-if-set),
  AMOUNT column + grand TOTAL row on the PDF, QU P/O No. + Ref No. header
  fields, Issued By/Confirmed by signature blocks, a Preview PDF button, and
  a one-time company stamp/signature upload (Settings → Quote Branding) that
  auto-overlays on every future quote.

Full detail in memory `project-supplier-po-module.md` / Obsidian.

## Current Status — V7.11 CLOSED as of 2026-07-09

**Deployed to Netlify (live `4fc963d`).** CRM pipeline/fulfilment split + a
manual (non-AI) image editor with crop/rotate + a new **Production module**
(renamed from Shipping) carrying a light-MRP Component Requirements report +
a real bug hunt across PI save/reconciliation/packing/orders that turned up
and fixed several separate root causes. Commit chain on `main`: `6153ceb` →
`5363988` → `1e51845` → `149a3c5` → `8e37f83` → `1cbfcf6` → `a8c3e44` →
`97a3143` → `8ce7c3e` → `cc82008` → `be856c3` → `21a9473` → `85588bd` →
`7c27f03` → `1d3e4b9` → `d6ac1ff` → `ba9e600` → `4e9af3f` → `7ba449c` (docs)
→ `c6c9d76` → `399038e` → `4fc963d`.

**V7.12 begins fresh in a new conversation.** No open threads from V7.11 —
every fix in this batch was headlessly tested (pure-logic modules) or
build-verified; the handful of purely-visual pieces (crop drag feel, table
layout, order-picker UX) were confirmed live by the owner. Next likely focus:
**MRP Phase 2 — deduct component stock on order confirmation** (idempotency +
negative-stock decisions flagged, not yet made), or a fresh bug/feature batch
as raised.

### Post-close-out follow-ups (2026-07-09, `c6c9d76`→`4fc963d`)
Owner testing surfaced three more issues on the MRP order picker, all fixed
after the initial close-out:
- **New PIs missing from Orders list / MRP picker / Dashboard** (`c6c9d76`):
  `useOrders()` queried with `orderBy('createdAt', 'desc')`. Firestore's
  `orderBy` is *also a filter* — it silently excludes any doc where that
  field is absent or not yet resolved. A freshly-created order's
  `createdAt: serverTimestamp()` is a local placeholder until the write is
  server-acked, so a just-created PI could vanish from every screen backed by
  this hook even though it was saved and reconciled. Dropped the Firestore
  `orderBy`, sort client-side instead (same fix already applied to
  `loadCustomers` — this is a recurring trap, see
  [[lesson-firestore-orderby-is-a-filter]]).
- **No total-count indicator** (`399038e`): the picker's list gave no way to
  tell "only 6 loaded" from "all 19 loaded, scroll for more". Header now
  shows the total; also confirmed `/orders` Firestore rules are a plain
  `isAdmin()` check (not per-field), ruling out rules-level filtering.
- **Picker UX was genuinely confusing** (`4fc963d`): it crammed all 19 orders
  — 11 already shipped/delivered and irrelevant to production — into a ~6-row
  internal scroll box sorted by date, so the 8 that mattered were scattered
  and mostly below the fold (the one Ready order sat near the bottom), making
  it *look* like data was missing even though the count was correct. Fixed by
  defaulting the picker to **live-demand orders only** (Confirmed/Packing/
  Ready) with a "Show all (N)" toggle, and **removing the internal scroll box**
  entirely so rows render inline and the page scrolls. **Lesson:** a matching
  count is not the same as a usable screen — the owner's "this is chaotic"
  feedback, not the numbers, is what identified the real problem.

### CRM: sales pipeline vs. order fulfilment (Dashboard, CustomerDetail, EnquiryForm)
- **Root problem:** a customer with a live production order *and* a separate
  new-order enquiry only showed one of the two on the Dashboard — every
  customer was collapsed to their single "latest" enquiry before any stat
  card saw the data, so whichever thread wasn't newest was silently hidden.
  Separately, production status lived on a dated interaction-log entry, so
  "closing" a production job meant editing history — which a time-based log
  should never require.
- **Fix — Dashboard cards now read from the right source per concern:**
  **In Production** and **New Orders — 30 Days** are now **order-based**
  (`orders` collection, status Confirmed/Packing/Ready and PI date in the
  last 30 days respectively) instead of enquiry-based, so a customer can
  appear in both cards independently and closing a job = marking its order
  **Shipped** (in the Shipping/Production module) — no log editing, ever.
  **Pipeline** stays enquiry-based but is now deduped *within* each status
  class rather than globally, so parallel threads never hide one another.
  Follow-ups are task-driven (any thread with a due date surfaces, latest or
  not).
- **Interaction-log status redesign:** trimmed to a pure sales-pipeline
  vocabulary — **Open / Quoted / Confirmed / Lost / On Hold** — dropping
  **In Production** and **Completed** (those are fulfilment, now owned
  exclusively by the Order). Confirmed/legacy terminal states sort into a
  **History** section below still-active threads (active pinned on top,
  each group newest-first). Fixed a pre-existing bug where **Confirmed**
  rendered as a plain grey badge instead of green ("won").
- **Topic tags** (thread labels: General/New Order/Production/Support) were
  built, shipped, then removed same-session per owner feedback ("very
  distracting") — the active/history pinning and dashboard fix, which
  actually solved the reported problem, were kept.
- **Lesson:** a flat, date-sorted log conflates *when something happened*
  with *what state it's in* — resolving one thread's status must never be
  able to visually or structurally bury a different, still-open thread.
  Production/fulfilment state belongs on the entity it describes (the
  Order), not on a diary entry about it.

### Image editor: manual Adjust tab + crop/rotate (non-AI)
Built in response to the AI enhance/background tool being unpredictable,
slow (~30s edge-function ceiling), and overkill for small touch-ups —
deterministic pixel edits don't need AI at all.
- **Stage 1 — Adjustments** (`src/components/ManualAdjust.jsx`, new): live
  Brightness / Contrast / Saturation / Warmth / Sharpness sliders with
  before/after preview and Reset, rendered via canvas (`ctx.filter` for the
  first three, hand-written pixel passes for warmth + unsharp-mask
  sharpen — both covered by headless pixel-math tests). Wired as an
  **"Adjust (manual)"** tab alongside AI enhance in **both** image editors:
  the shared corp-gift/component `ImageGallery` and the figurine `RangeForm`
  (which has its own separate modal — would otherwise have been missed).
- **Stage 2 — Crop & rotate**: added `react-easy-crop` (interactive drag
  delegated to a proven library) + a new pure `src/imageCrop.js`
  (`getCroppedCanvas`, rotation/bounding-box math — headlessly tested) for
  aspect presets (Square/4:3/3:4/16:9/Original), 90° rotate, and a ±45°
  straighten slider. **Two follow-up bugs caught after initial ship:**
  the library's required CSS was never imported (cropper mounted unstyled,
  undraggable) — fixed with one import line; and a `fetch(src)` CORS block
  meant the editor couldn't load images at all — fixed by loading via a
  `crossOrigin` `<img>` (the same approach the AI path already used) with a
  same-origin `/api/image-proxy` fallback.
- **`image-proxy` allowlist widened** to `crystocraft.com` (WordPress) in
  addition to Firebase Storage — figurine photos imported from the
  catalogue blog live there and the proxy fallback was 403-ing on them.
- **Corp-gift component (BOM) images could never reach any of this** —
  `ComponentDetail.jsx`'s `ImageGallery` never had the `enhanceable` prop set
  (unlike the main product gallery), so those images had no edit button at
  all. Added.
- **Scroll position preserved across an image edit** (`ImageGallery.jsx`):
  captured on open, restored on close (Keep/Save-as-new/Discard/✕/backdrop),
  so replacing one image doesn't bounce the whole product page back to the
  top — lets you edit a gallery one image at a time.
- **Corp-gift product list** (`Products.jsx`) ported the figurine list's
  proven **id-based `scrollIntoView`** restore (was a fragile pixel
  `scrollTop`) — returning from a deep edit (e.g. Pricing) now lands back on
  the exact product card instead of the top of the list.

### Production module (renamed from Shipping) + Component Requirements (light MRP v1)
- **"Shipping" → "Production"** label rename (nav + page heading) — this
  module is now more production-planning than shipping-only. Route path
  `/shipping` and the internal `ShipmentForm` component name were
  deliberately left alone (invisible plumbing; renaming risks breaking
  links for no user benefit). Later, all remaining user-facing "Shipment"
  wording on the order page (title fallback, back link, save/delete
  buttons, error messages) was cleaned up to "Order" for the same reason —
  a half-renamed term is more confusing than an unrenamed one.
- **New "Requirements" tab** (`src/pages/ComponentRequirements.jsx` +
  pure engine `src/mrp.js`): select one or more confirmed PIs → explode
  each figurine line into its critical components (plating-aware, parsed
  from the item code) → aggregate gross requirement per component code
  across all lines/PIs → deduct current stock → shortage-to-order report,
  worst-first, with a shortages-only toggle and CSV export. **Read-only v1
  — no stock is mutated** (deduct-on-confirm is Phase 2, deferred by design
  per owner: no separate WIP-warehouse/reservation layer, matching the
  "revert to a single stock number, deduct on confirm" decision).
- **"Always needed" BOM scope** (`all_variants` flag, `criticalComponents.js`):
  fixed a real modelling gap — some figurine parts are fixed-finish but
  required on *every* variant (e.g. a gun-colour base), which the existing
  plating-inference logic wrongly treated as "only for that plating's SKU"
  and filtered out of other-plating orders. The new explicit scope overrides
  the inferred plating; centralized into `refScopePlating`/`refApplies` so
  MRP, `buildableFromComponents`, and `rangeCosting` all agree (previously
  each had its own copy of the plating filter).
- **"Not in product range" flagged loudly**: a PI line whose item code looks
  like a real figurine SKU but matches no product now surfaces in a **red**
  panel (code · qty · PI · description) instead of disappearing into the
  same quiet bucket as genuine non-figurine (corp-gift/charge) lines.
- **Reconciliation matcher bug (the real root cause of most of the above
  looking broken):** `matchRangeProduct` matched on the **design core only**
  and ignored `format_code`, so two different products sharing a design
  number (e.g. `D0355-001` "Mini Rose Freestand" vs `D0355-230` "Mini Rose
  with Crystal Bible") collapsed to one match key and picked a match
  arbitrarily — reconciliation had been silently linking some PI lines to
  the wrong product. Unified reconciliation with the same format-aware
  `matchProductCode` already used by the stock-list import and MRP (one
  matcher, no drift); `loadRangeProductsLite` was also missing
  `format_code` entirely, which would have silently defeated the fix.
  MRP itself is robust to this even for **already-saved** bad matches — it
  re-derives each line's product from the item code (unless the user
  explicitly confirmed a manual match).
- **"Re-match" button** on PI reconciliation: re-runs auto-match with the
  corrected matcher on an already-loaded PI, preserving any line the user
  classified manually — the one-click fix for PIs matched before this
  patch.
- **Blank product names in reconciliation + MRP:** range products have no
  dedicated name field — the display name is entered via **Description**
  (confirmed by RangeForm's own code comment: no separate name input
  exists). `loadRangeProductsLite` built its name from legacy
  `design_name`/`name` fields only, never checking `description`, so any
  recently-created product came back blank and reconciliation showed the
  confusing literal word **"matched"** instead of a name. Fixed in both
  `loadRangeProductsLite` (reconciliation) and a new shared `productLabel()`
  helper in `mrp.js` (the "Used by" column had the identical gap).
- **Orders tab** (was "Shipments"): rebuilt as a proper staff-facing table
  — Order Date · PI # · SO # · Customer · Currency · Order Value · Status —
  sorted by order date, row-click to open.
- **Order Value showing blank for some PIs:** the on-screen "Order Totals"
  card computes a subtotal/discount/total live from line items but never
  persisted it — `total_amount`/`subtotal` only got written when the PI
  extraction happened to capture a stated total from the PDF. Extracted the
  calculation into a shared `computeOrderTotals()` and both save paths now
  fall back to it when no PI-stated total exists. Existing blank orders
  need one re-save (open + Save Changes) to pick it up.
- **Packing list showing `NaN kg GW`:** `parseFloat('') ?? parseFloat(x) ?? 0`
  doesn't work as a fallback chain — `parseFloat` returns `NaN`, not
  `null`/`undefined`, so `??` never triggers and an unset "actual weight"
  (the normal not-yet-entered state) poisoned the whole shipment's running
  total. Fixed with explicit `Number.isFinite` checks at each step.

### PI Save button hanging forever
Reported as "button hangs but the PI **is** saved" — two distinct root
causes, found in sequence:
1. **First fix (real, but not the reported bug):** with `persistentLocalCache`,
   a Firestore write promise resolves only on server ack, though the write
   is durable in the local cache immediately — a network stall could hang
   the button forever even though the order was safely cached. Added a
   `raceWrite` helper (proceed after a 6s grace period; still surface a fast
   rejection as an error).
2. **Actual cause:** `/shipments/new` and `/shipments/:id` render the same
   `<ShipmentForm>` with no `key`, so React **reuses the component instance**
   across the create → edit navigation instead of remounting it — the
   `saving` state flag, which relied on unmount to reset, simply never
   cleared. Fixed with a `finally { setSaving(false) }`.
- **Lesson:** the first fix was a plausible, well-tested guess that didn't
  match the actual symptom closely enough — confirmed live by the owner as
  still broken, which is what surfaced the real (structural, not
  network-timing) cause. Worth remembering: "hangs but the data is saved"
  is more often a stuck UI state than a stuck promise.

---

## Current Status — V7.10 CLOSED as of 2026-07-08

**Deployed to Netlify (live `0ad1f23`).** A pre-launch bug batch + Portal account
management rework + customer email notification system + account activity tracking +
an expanded, tabbed Schema Audit + an image-enhancement reliability fix. Commit chain on
`main`: `2a2ab7f` → `2a3fb2f` → `6a6b1af` → `a1b308d` → `8ae50b4` → `09bd6f4` → `49594ec`
→ `b631b12` → `4edc8a2` → `00761a7` → `0ad1f23`.

**V7.11 begins fresh in a new conversation.** No open threads from V7.10 — all fixes
verified via build + headless smoke tests and confirmed live (email system tested
end-to-end by the owner). Next likely focus: **Supplier Module A-0** (spec held from
earlier sessions), or a fresh bug/feature batch as raised.

### Portal account management (`CustomerAccounts.jsx` rewrite + new `AccountEdit.jsx`)
- **Accounts list** is now a compact, clickable list showing the **linked CRM
  customer's name** (falls back to the account's own), the full **login email**,
  **country**, and a **Customer / Internal** category badge. Row → opens the edit page.
- **New edit page** `/portal/accounts/:id` holds all per-account settings that used to
  crowd the list row: link-to-customer, account category, currency, fixed FX, Figurine
  WS %, Corp markup, plus the lifecycle actions. Shows the account **UID** (for
  reconciling duplicates against Firebase Auth).
- **`account_type`** field on the `users` doc (`customer` | `internal`, default customer,
  no migration) + a **type filter** on the list.
- **New `suspended` status + Suspended tab.** Suspend moves a customer out of the active
  list (reversible via **Restore**, keeps their settings) instead of dumping them back
  into Pending.
- **Delete** lives only on the edit page and works for any **non-self** account
  **including admins** (self-delete guarded). Enables removing orphaned/duplicate `users`
  docs in-app. Firestore rules already allow admin delete.
- **Duplicate-email flag** on the list. Root cause of "duplicate accounts": `users` is
  keyed by Auth UID and Firebase blocks a second password signup on the same email, so a
  duplicate = an **orphaned `users` doc** (old Auth deleted but doc left, or a
  console-created stub). Reconcile by keeping the doc whose ID == the Auth UID.
- **Mobile:** the tab strip (Pending/Customers/Suspended/Admins) horizontal-scrolls.

### Auth self-heal (`App.jsx`)
- A signed-in Auth user with **no `users` doc** now auto-creates a pending-customer doc
  on sign-in (allowed by the self-create rule; stamped `self_healed: true`) so they appear
  in Pending for approval. Fixes "has a login but is invisible to admins." Note: an admin
  cannot create a doc for another UID (rule is self-only) — the user must sign in once.

### Signup pending-screen fix (`Login.jsx`)
- Removed the post-signup `signOut`; new signups stay signed-in as pending and land on the
  "Awaiting approval" screen instead of flashing back to the login form.

### Customer email notifications via Resend (new)
- **`netlify/edge-functions/send-email.js`** (`/api/send-email`) + **`src/notify.js`**
  (`notifyEmail`, fire-and-forget). Events: **enquiry** (customer confirmation with item
  table + admin alert), **account_approved** (customer), **signup** (customer + admin).
  Branded HTML templates, **reply-to routing** (customer mail → sales inbox; admin alerts →
  the customer). Triggers in `EnquiryPage.submit`, `Login.handleSignUp`, `AccountEdit`
  approve. Dormant until `RESEND_API_KEY` is set (returns `skipped`).
- **Env vars:** `RESEND_API_KEY` (secret), `MAIL_FROM` (`Crystocraft <noreply@crystocraft.com>`),
  `MAIL_ADMIN`, `MAIL_REPLY_TO` (optional), `PORTAL_URL`.
- **Domain `crystocraft.com` verified in Resend** (Tokyo region) via DKIM `resend._domainkey`
  + `send` MX/SPF at host DNS (existing mail untouched). **All 4 email types confirmed live.**

### Image enhancement timeout fix — two rounds (`enhanceImage.js` new, `ImageGallery.jsx`, `RangeForm.jsx`)
- The `Unexpected token 'h'… JSON` error is a **Netlify edge-function timeout** (not a
  token/quota limit) — `gemini-2.5-flash-image` is a slow, unpredictable job running against
  a hard **~30s edge-function ceiling**; when it loses that race, Netlify (not our code)
  returns a plain-text error that broke a blind `res.json()`.
- **Round 1** fixed only the corp-gift path (`ImageGallery.jsx`): downscale the source to
  max 1536px/JPEG q0.9 and send inline (skips the server-side Storage fetch) + defensive
  text-parse for a legible message.
- **Round 2** found the **figurine editor (`RangeForm.jsx`) had its own separate, unfixed
  copy** of the same handler — hence the bug "still happening often" even on a small
  (1000px/500KB) image, since that path still blind-parsed JSON and had no downscale.
  Extracted one shared **`enhanceProductImage()`** (`src/enhanceImage.js`) used by both
  `RangeForm` and `ImageGallery` so they can't drift apart again; added a **one-time retry
  on timeout** (the model is intermittently slow — a retry recovers most transient cases).
  Model output res (~1024px) is unchanged and Keep stores ≤1800px, so the **≥1000px
  standard is preserved**.
- **Ceiling not eliminated** — a hard architectural limit remains (Netlify edge functions
  cap at ~30s regardless of code). If timeouts recur often after this fix, the real cure is
  moving enhancement to a Netlify **background function** (up to 15 min budget, client
  polls for the result) or a small **Fly.io** service (long-running, no platform-imposed
  time limit) — not attempted this round.

### Mobile layout fixes
- `RangeCosting.jsx` crystal-BOM rows stack full-width on mobile (were clipped by
  `<main>`'s `overflow-x-hidden`, hiding the dropdowns).
- `Components.jsx` tab strip is horizontal-swipe only (`overflow-x-auto overflow-y-hidden`);
  list rows stack so component names aren't crushed by the fixed-width stock stepper.
- `CustomerAccounts.jsx` Pending/Customers/Suspended/Admins tab strip is horizontal-scroll
  only — was overflowing/clipping on narrow phones.

### Account activity log (`AccountEdit.jsx`, `Login.jsx`)
- New **Activity** card on `/portal/accounts/:id`: **Registered** date, **Last sign-in**,
  **Sign-in count**, and the account's full **enquiry history** (date, item count,
  estimated total, status) — the strongest signal for "should I follow up with this
  customer?". `Login.handleSignIn` stamps `last_login_at`/`login_count` on the `users` doc
  (self-update, fire-and-forget, never blocks login). No backfill — login tracking starts
  from this deploy; enquiry history is complete (pre-existing data).
- Known limits (accepted): no IP/device/session-duration (would need Admin SDK); "last
  sign-in" only reflects explicit logins, not session activity.

### Schema Audit — pre-launch checks, review lists, and a tabbed/collapsible redesign (`SchemaAudit.jsx`)
- **Missing-components check, split by consequence**: Last Stock with no components =
  **error** ("availability comes only from remaining part stock → shop shows it SOLD OUT");
  Made to Order with no components = **warning** ("sellable at a default lead time, but
  can't be costed"). Concept/Retired exempt. (Confirmed with owner: Last Stock availability
  IS component/part-stock-driven — this isn't a separate finished-units counter.)
- **Missing-images checks**: range products with no `gallery[]` AND no variant image
  (retired exempt) → warning; corp products with no `heroImage` (won't show a photo in
  listings) → warning.
- **"Last-stock-only components" review list** (info severity): components referenced
  *only* by Last Stock/Retired designs (excludes any also used by an MTO or concept
  product, and unused ones), each annotated with stock qty + lead time. Read-only —
  the hint explicitly warns that deleting these breaks the SOLD OUT signal, since
  last-stock availability is computed from component stock, not a separate counter.
- **Category tabs + collapsible groups**: the ~10 groups (was one long stacked list) are
  now organised under tabs — **Range Products, Range Components, Customers, Accounts,
  Corp Gifts, Orders** — each with an issue-count badge; only present categories show a
  tab. Each group card is **collapsed by default** (name/count/Copy only) and expands on
  click, so the page reads as concise instead of overwhelming.
- **Range Products split into separate cards** by lifecycle: **Range — Made to Order**,
  **Range — Last Stock**, plus **Range — Concept** / **Range — Retired** shown only when
  those exist — so findings route to the right staff by product type.
- **Per-group Copy button** on every card (in addition to the page-level "Copy report"):
  copies that group's **entire** issue list as plain text — including rows past the
  on-screen 100-row display cap — so a colleague gets the full list even when truncated
  on screen.

---

## Current Status — V7.7.1 as of 2026-06-24

**V7.7.1 deployed to Netlify (commit `5d04b7d`).** Live at https://ua-product-manager.netlify.app

### V7.7.1 — Crash fix + page error boundary (2026-06-24)
- 🔴 **White-screen crash opening any existing figurine card** (`5df607a`). The `formPlatings`
  `useMemo` added in V7.7 read `form.variants` while `form` is `null` (existing products load
  async); hooks run before the `if (!form) return` / `if (fetching) return <LoadingBar/>`
  guards, so it threw on first render — blank screen with **no loading bar**. New products were
  fine (`form` starts non-null). Fixed with `form?.variants`. **Third V7.7 regression** — all
  runtime-only, all shipped green (sandboxed CI can't run a live preview).
- 🟢 **Page-level error boundary** (`5d04b7d`, `src/components/ErrorBoundary.jsx`). Wrapped the
  `<Routes>` inside both the admin Layout (`home="/dashboard"`) and customer Storefront
  (`home="/shop/figurine"`). A render/lifecycle throw now shows a recoverable fallback card with
  the error message (nav intact) instead of unmounting to a white screen; resets on navigation
  via a `pathname` key. Caveat: does not catch async errors in handlers/promises.

**Lessons**: a thrown hook beats every guard — hooks run before any early `return`, so new
top-of-component hooks must tolerate not-yet-loaded state (`form?.x`). Build-passing ≠ working
for runtime crashes; a page error boundary is the cheapest net when CI has no live preview.

### V7.7 — Plating-specific critical components (2026-06-24)
Figurine metal parts that differ by plating (e.g. Gold `…-G` and Chrome `…-C` carry
**different ERP item codes, stock, and cost**) can now be wired to the specific plating
variant they belong to. Solves two problems: (1) component-level stock directed to the
relevant plating; (2) costing wires the right component cost to the right variant.

- **Data model (backward-compatible, no migration):** each ref in a product's
  `critical_components[]` gains an optional `plating_code`. Blank = applies to **all
  variants** (shared parts — bodies, NFC chips, boxes). Tagged = applies only to the
  matching plating variant. Existing untagged products behave exactly as before.
- **Costing (`rangeCosting.js`):** `componentsCostHKD` / `toolingHKD` now take the
  variant and filter refs by `plating_code`, so the per-variant cost table charges the
  correct plating's part and **tooling is no longer double-counted** across platings.
- **Stock & lead promise (`criticalComponents.js`):** `buildableFromComponents` and
  `makeLeadWeeks` are now plating-aware with **"soonest plating wins"** semantics — a
  zero-stock Chrome no longer poisons the Gold buildable/lead. Per-plating buildable is
  summed and **capped by the shared-parts ceiling** (shared body stock is finite). No
  plating tags ⇒ behaviour byte-identical to before.
- **Editor UI (`RangeForm.jsx`):** each selected component row has a **plating-scope
  dropdown** (All variants / Gold / Chrome / …) and a **clone (+) button** that defaults
  the copy to the first unused plating. Rows now carry a stable ephemeral `_uid` (form-
  only, stripped on save) used as React key + mutation target.
- **Costing breakdown (`RangeCosting.jsx`):** each row shows a plating badge.

**Bugs found & fixed in the same session** (post-first-push review, commit `a39e060`):
- 🔴 Stock/lead functions were NOT plating-aware in the first push (`6b8765b`) — a
  product with 500 Gold + 0 Chrome parts wrongly reported **0 buildable (bottleneck:
  Chrome)**. Now reports **100 buildable** (capped by the shared body). Costing itself
  was correct in the first push; only the production-signal functions lagged.
- 🟠 Clone/duplicate React-key collision (`refKey = id||code` matched two rows) → edits
  hit both rows + duplicate-key warnings. Fixed with the stable `_uid`.
- 🟠 Two refs for the same (component, plating) could double-count cost — clone now
  defaults to an unused plating to prevent it.

**Lessons** (full write-ups in the Obsidian Issues & Bugs Log):
- A "fix all surfaces" change must enumerate **every** consumer up front — costing,
  stock, lead, and UI are separate call sites; fixing the cost path while leaving the
  stock/lead path produces silent wrong numbers.
- Deriving a React key from business fields (`id||code`) breaks the moment one entity can
  appear in a list more than once; use a stable per-row id instead.
- Rolling a per-variant quantity into a single product promise needs an explicit rule
  (here: soonest plating wins, shared-capped) — don't let it default to an accidental min.

### V7.6 — Shipping/PI fixes, Quote margin, USD costing, Filter persistence (2026-06-24)
Bug-fix + polish pass on the Shipping (PI import) and Quote modules.
- **PI customer dropdown fixed** — `customers` collection keys on `company_name`, but
  ShipmentForm queried `orderBy('name')`; Firestore silently returns **zero docs** when no
  doc has the ordered field, so the dropdown was blank. Switched query/options/auto-match to
  `company_name`; dropped references to non-existent fields (`name_cn`, `default_incoterm`, `city`).
- **PI customer auto-link + inline "Add as new customer"** — fuzzy-match extracted name; if no
  match, one-click create a customer stub without leaving the import flow.
- **Marco Polo PI parses** — `gemini-2.5-flash` + `thinkingBudget: 0` (no 30s edge-fn timeout) +
  `maxOutputTokens: 16384`; discount/total rows no longer leak in as line items.
- **PI order totals** — subtotal/discount%/total card with computed-vs-stated subtotal check.
- **Quote margin = all-in** — tooling summed into `tooling_cost_hkd`; new All-in cost column =
  recurring + tooling/tier-qty; margin uses it per tier. (Re-add pre-V7.6 quote items to recompute.)
- **Figurine costing shown in USD** (engine still HKD, converted at view layer).
- **Product & Range list filters persist** across navigation via `sessionStorage` (`pf-*` / `rf-*`).

**Lessons** (full write-ups in the Obsidian Issues & Bugs Log):
- Firestore `orderBy(field)` is *also a filter* — drops docs missing the field, returns empty with no error.
- Thinking models + 30s serverless timeouts don't mix — disable thinking, don't down-tier the model.
- Convert currency at the view layer; amortise tooling into per-unit cost for correct per-tier margin.

---

## Current Status — V3.x as of 2026-06-23

**Live in production on Netlify (commit `5a95a13`, deployed 2026-06-23).**
Pre-costing stable checkpoint backed up on GitHub:
git tag `v3.1-pre-range-costing` (commit `c94f74b`) — `git reset --hard` to it to roll back
the costing work below.

### Bug fixes & UX improvements — deployed 2026-06-23 (this session)

- **Login fixed for all users** — root cause was a direct `netlify-cli deploy --prod --dir=dist`
  (local build) that bypassed Firestore's authorised domain list. Fixed by always deploying via
  `git push origin main` → Netlify GitHub integration. Lesson logged in the Issues & Bugs log.
- **Customer → PI Orders linkage** — CustomerDetail now has a **PI Orders** card that queries
  `orders` by `customer_id`, sorted newest first. Each row shows PI number, order date, currency
  and status badge, and links directly to `/shipments/:id`. **+ New PI** button opens ShipmentForm
  pre-filled with the customer (via `?customer_id=` URL param).
- **ShipmentForm customer pre-fill** — opening `/shipments/new?customer_id=...` now pre-selects
  the customer dropdown and resolves the name as soon as the customers list loads.
- **Bulk Category Editor — two bugs fixed:**
  - Filter dropdowns now show only categories that are actually present on products (no stale
    constants-list values like old "Figurines" mixed with current "Figurine").
  - Apply fields are now comboboxes (`<input list>`) accepting free-text entry — type a new
    name to bulk-rename a category across all selected products.
  - Filters auto-reset after a successful apply, so the product type filter works immediately
    without needing a manual clear (previously the stale `filterDesign` made it appear broken).
- **Corp Gift Products — mobile search layout** — filter row now stacks on mobile: search input
  takes its own full-width row, the two dropdowns share the row below side-by-side. No more
  squeezed search box on narrow screens.

### Range / Figurine Costing — BUILT & deployed (2026-06-22)
Cost a figurine from its critical components, mirroring corp gift. Opt-in per product —
products without a `costing` object keep their `ws_price_usd`; nothing recalculates
automatically.
- **Component-built cost** — `range_components` cost comes from a **supplier_quotes**
  subcollection (see next item). Product cost = Σ(component cost × qty) + extra lines.
- **Base + plating/crystal adders** — `costing.extra_lines` (assembly/packaging, all
  variants) + per-plating adder + per-crystal-colour adder; a multi-colour variant is
  costed at its dearest colour. Markup (per-product override, else pricing-group/default)
  → HKD sell price, using the corp-gift FX rates (`settings/exchange_rates`).
- **`rangeCosting.js`** — pure module mirroring `pricing.js`; volume-aware component cost,
  tooling amortised over qty, per-variant all-in cost → sell.
- **Costing page** `/range/:id/costing` (button in the figurine editor) — component cost
  breakdown, editable extra/plating/crystal adders, markup + quantity tiers, live
  per-variant cost & sell table, Save / Save & publish (writes `product.costing`).

### Supplier quotes with image + OCR on critical components — BUILT & deployed (2026-06-22)
The corp-gift supplier-quote flow, brought to figurine critical components.
- **`range_components/{id}/supplier_quotes`** subcollection — each quote has its own
  screenshots/PDF, AI-OCR-extracted unit cost, currency, MOQ, volume tiers and lead times.
  Reuses the existing `/api/process-quote` Gemini endpoint and image preprocessing.
- **Preferred quote** — star one; its cost is **denormalised onto the component doc**
  (`unit_cost`, `unit_cost_currency`, `volume_tiers`, tooling, `preferred_quote_id`) so
  `rangeCosting` reads cost with no subcollection fetch.
- **`RangeQuoteForm`** `/components/critical/:id/quotes/:quoteId` — drag-drop upload, OCR,
  volume tiers, preferred toggle, delete. The component editor lists quotes with a preferred
  star + attachment preview instead of a single manual cost.
- **Safe write** — saving the component editor writes descriptor fields only (merge), so it
  never clobbers quote-owned cost.

### Shipping & Logistics module — Phases 12.0 + 13.0 BUILT & deployed (2026-06-23)

First two slices of the Shipping module (full spec: Obsidian `Shipping___Logistics_Module_Spec.md`).

- **13.0 — Logistics vendor KB** (`/logistics`) — `logistics_vendors` CRUD with graded
  coverage tags (region + strong/OK/avoid + per-region modes), freight modes, incoterms,
  reliability rating (fragile-weighted), multi-contact, damage history. `freight_quotes`
  cost-history data layer (HKD-normalised) ready for bootstrap import (13.1). No standing
  rate cards (guardrail 7).
- **12.0 — Order/PI anchor + figurine PI import** (`/shipments`) — upload a figurine
  proforma invoice (PDF/image) → `extract-pi` Gemini edge function reads header + line
  items. Brand-agnostic SKU matcher (`stripBrand` core compare, like Crystal-Bible import)
  auto-links lines to `range_products`. Reconciliation screen classifies every line
  (Figurine / Corp Gift / Ad-hoc / Charge) with manual override; non-product = charge,
  excluded from packing. `orders` + `orders/{id}/lines` data layer. "Promote to catalogue"
  deferred per decision; corp-gift PI import out of scope v1 (Path A covers corp gift).
- **New collections** (admin-only Firestore rules added in console): `orders`,
  `packing_lists`, `logistics_vendors`, `freight_quotes`, `freight_rfqs`. New Storage paths
  `orders/*` + `freight_quotes/*` (pasted into Storage Rules tab). New edge function
  `extract-pi` registered in `netlify.toml`.
- **Next:** 13.1 WeChat freight-quote bootstrap, then 12.1 packing list (carton model).

### Catalogue Collections "Shop by" band — BUILT & deployed (2026-06-23)

Curated entry section above the product grid in both customer shops (Corp Gift + Figurine).

- **C0 — New In tag** — explicit `is_new` boolean on each product (checkbox in the editor),
  not date-based. Drives a green "New" badge + new-first sort. Immune to re-import/retire.
- **C1 — Admin CRUD** — `/catalogue-band` page. Per-catalogue switcher. Band settings
  (show/hide, columns, max tiles). Collection list with up/down reorder. Editor modal:
  title, subtitle, type (`filter` / `manual` / `smart`), filter value, manual product
  picker (search + tick + image), smart rule, accent palette, image mode, image upload,
  title colour (white/black), overlay colour (dark/light/none) + opacity slider.
- **C2 — Customer band** — `CollectionBand` component above the filter bar. Tiles are
  `aspect-square` (no label strip below); custom tiles: full-bleed `object-cover` image +
  configurable gradient scrim + label overlay; templated tiles: accent-tinted background +
  product image centred + label overlay. Tiles that resolve to zero products are hidden.
  Ragged-row rule: only show complete rows (< 1 full row → band hidden). Clicking a tile
  deep-links into the grid with an active collection chip + Clear button; category dropdown
  clears the collection.
- **Storage** — band images under `catalogues/band/…` (already in Storage rules allowlist).
  Tile + settings data in `settings/catalogue_band` (single doc, covered by existing
  `settings/*` Firestore rule — no new rule needed).
- **Live WYSIWYG preview** in the editor mirrors the customer tile exactly as you adjust
  overlay / title colour settings.
- **Visual fix (2026-06-23)** — all tiles are `aspect-square` on the card itself; label is
  an absolute overlay, not a strip below the image. Eliminates the height mismatch and the
  thin line that appeared under custom tiles against a lighter background.

### What's new since V3.0 (figurine / UX work, up to 2026-06-22)
- **WordPress image importer** (`/range/import-images`) — scans the catalogue blog pages
  via the `scrape-images` edge function and matches each photo to a figurine product by
  its item code, then bulk-adds matched photos to each product's gallery. Matching is
  **brand-letter agnostic** (a product stored as `D0002-230-C` still matches a photo named
  `U0002-230-CAB.jpg`) — compares on the `design-format-plating` core.
- **Variant image picker** — figurine variant images are picked from the shared gallery /
  uploaded / enlarged, with the image URL integrated into the picker (standalone "Image URL"
  field removed). Variant uploads/URLs auto-add to the gallery, deduped.
- **Range gallery click-to-enlarge** lightbox, matching corp-gift behaviour.
- **Corp-gift admin price fix** — admin product card always shows `price_hkd` (HKD); the
  legacy `sell_price` (old USD schema) is cleared on publish so stale values can't resurface.
- **Figurine list scroll restore** — returning from a product edit scrolls the last-opened
  card back into view instead of resetting to the top (`sessionStorage` `range-last-id`).
- **Mobile menu** — bottom bar keeps 4 primary tabs; "More" now opens a 4-column icon-grid
  sheet listing all 12 sections (grab handle + dimmed backdrop), reachable in one tap.

---

## Current Status — V3.0 as of 2026-06-06

**V3.0 is deployed to Netlify and live in production.**

### What's new in V3.0 (2026-06-06)
- **Blog / Content Generator** — AI-powered blog post writer with Spotlight (single product) and Roundup (multi-product) modes; publishes directly to WordPress as a draft via REST API
- **Blog: image compression pipeline** — all images compressed in-browser before upload (hero ≤400KB at 1200px wide, content ≤200KB); same-origin `/api/image-proxy` edge function bypasses Firebase Storage CORS
- **Blog: WordPress publishing** — uploads images to WP Media Library for SEO; sets featured image; creates Gutenberg blocks (heading, paragraph, image, gallery, spacer, button); all links open in new tab; white text on black buttons
- **Blog: per-section rewrite** — after AI generates content, each section has a "↺ Rewrite" button; type guidance (e.g. "more focused on banking clients") and AI rewrites just that section
- **Blog: product hyperlinks** — global CTA URL adds an enquiry button at post end; per-section/item URL links that block's heading and images only
- **Blog: customisable button text** — default "View Product →" / "Enquire Now →", overridable per post
- **Blog: SEO title** — AI no longer appends `| Crystocraft` (WordPress adds this automatically)
- **Blog: varied AI openings** — banned "Elevate", "Discover", "Introducing", "Transform", "Unleash" as openers
- **Product duplicate** — ⧉ Duplicate button copies product, all BOM components + their images, and product images
- **Product AI writer rewrite** — "↺ Rewrite with guidance" appears after generating marketing copy; same guided-rewrite UX as blog
- **Image gallery: orientation tags** — L/S/P toggle buttons on each image card; auto-detected on upload
- **Image gallery: image types** — Hero, Product Detail, Packaging, Lifestyle, Customisation, Client Ref
- **Volume price tiers on supplier quotes** — add multiple (min qty → unit cost) rows per supplier quote; pricing tier calculation auto-selects the correct component price for each order quantity; "Volume pricing active" badge shown
- **Mobile fixes** — product page header stacks vertically on mobile; blog CTA URL / Button Text fields stack on mobile; blog button removed from product page header to reduce overflow
- **Netlify secret scan** — public Firebase config keys exempted from scanner via `SECRETS_SCAN_OMIT_KEYS`
- **All blog edge functions registered** in `netlify.toml` for local `netlify dev` testing

### What's working end-to-end (V2.1 and earlier)
- Create and manage products with image galleries (hero image, type labels, lightbox)
- Build a BOM per product: add components, upload component images
- Record supplier quotes per component — AI extraction from WeChat/supplier screenshots via Gemini
- Mark a preferred supplier per component (enforced, single preferred only)
- Store supplier database with catalog PDFs/images
- Calculate pricing tiers with unit cost + tooling amortisation, margin colour coding, markup slider
- Build client quotes: pick products, set multiple qty/price tiers per product
- Export client quote to Excel (.xlsx) with embedded product photos, one row per pricing tier
- **Product Catalogue builder** — create branded A4 landscape catalogues with auto layout, drag-to-reorder images, cover page with background photo, print/PDF export
- **Supplier quote improvements** — searchable supplier combobox, delete quote, remove uploaded attachments
- **Drag-to-reorder** images in product and component image galleries
- **Pricing tiers shown on product cards** in the product list (HKD xx @ xxx pcs)
- **Rebranded** to "Crystocraft Product Management App"; Netlify site renamed to `ua-product-manager.netlify.app`; logo shown on login page; page title and OG tags updated
- Firebase security rules locked (Firestore + Storage)
- Deployed to Netlify with `GEMINI_API_KEY` set

### What's not done yet
- **Settings page** — exchange rates UI exists but is read-only placeholder; categories and user management not built
- **Client quote PDF export** — stubbed as "coming soon" in the Export modal
- **Dashboard** — no home screen; app opens directly to Products
- **Data migration** — products being entered manually

---

## 1. Problem Statement

Crystocraft's corporate gift business is growing rapidly, creating an explosion of new product concepts and supplier quotes that are currently tracked in per-client Excel sheets. Key pain points:

- No central product/concept database — the same product gets recreated across multiple client sheets
- Products are assembled from multiple components, each with 2–3 alternative supplier quotes — impossible to model cleanly in Excel
- Supplier quotes arrive as WeChat/WhatsApp screenshots, making data capture chaotic
- Hard to recall what products exist and their costs when responding to a new B2B enquiry
- Growing number of clients and concepts is consuming increasing mental energy

The core crystal figurine business (30+ years) is handled by an existing ERP and is out of scope for this tool.

---

## 2. Goals

1. Centralise all corporate gift products and concepts in one searchable database
2. Model each product as a Bill of Materials (BOM) — components + per-component supplier options
3. Capture supplier quotes with image attachments (screenshots, PDFs)
4. Use AI to extract cost/MOQ/lead time from supplier quote images
5. Calculate HKD sell prices across quantity tiers automatically
6. Generate clean client quote sheets quickly from the master product database
7. Support multi-user access (owner + 2 colleagues initially)

---

## 3. Scope

### In Scope (V1)
- Product/concept catalog with status tracking
- BOM per product (components + assembly notes)
- Supplier quotes per component with image upload + AI extraction
- Quantity-tier HKD pricing per product
- Client quote builder (select products → generate quote)
- User authentication (email/password, 3 users)
- Export client quote to Excel and PDF — both with embedded product photos, professional layout

### Out of Scope (V1)
- Crystocraft core crystal line (handled by ERP)
- CRM / sales pipeline tracking
- Inventory management
- WooCommerce / website integration
- Mobile native app

---

## 4. Tech Stack

| Layer | Technology | Reason |
|---|---|---|
| Frontend | React 18 + Vite + SWC | Same as Expense Tool; fast builds, consistent codebase |
| Routing | React Router v6 | Same as Expense Tool |
| Database | Cloud Firestore | `persistentLocalCache` for offline-first fast loads |
| Auth | Firebase Auth | Email/password + Google OAuth; same as Expense Tool |
| File Storage | Firebase Storage | Product images, component images, supplier quote attachments |
| AI Extraction | Gemini API (`gemini-2.5-flash` → `gemini-2.5-pro` fallback) | Vision OCR; handles Chinese text in WeChat/supplier screenshots |
| Serverless | Netlify Edge Functions (Deno) | Gemini API key stays server-side, never in browser |
| Export (Excel) | ExcelJS | `.xlsx` with embedded product photos; same library as Expense Tool |
| Export (PDF) | `@react-pdf/renderer` | Professional PDF quote with photos, branding, layout |
| Hosting | Netlify | Already have plan; CI/CD from Git |
| Styling | Tailwind CSS | Fast, clean UI |

---

## 5. Data Model

### `products`
| Field | Type | Notes |
|---|---|---|
| id | string | Auto |
| name | string | Product/concept name — format: `[Category] – [Key Feature] – [Use Case]` |
| product_code | string | Corporate gift code e.g. `CG-DRINK-2601` — Phase 6 |
| erp_finished_code | string? | Optional — ERP SKU if product maps to an existing figurine SKU |
| category | string | e.g. Drinkware, Trophy, Stationery |
| status | enum | `concept` / `sampled` / `active` / `discontinued` |
| description | string | 2–3 sentences: material, size, customisation method, use case |
| assembly_notes | string | Factory assembly instructions |
| created_at | timestamp | |
| updated_at | timestamp | |

### `product_images` (subcollection of product)
| Field | Type | Notes |
|---|---|---|
| id | string | Auto |
| file_url | string | Firebase Storage URL |
| file_name | string | Original filename |
| caption | string | Optional description |
| type | enum | `reference` / `sample` / `final` / `client_usage` |
| sort_order | number | Display order in gallery |
| uploaded_at | timestamp | |

### `components` (subcollection of product)
| Field | Type | Notes |
|---|---|---|
| id | string | Auto |
| name | string | e.g. "Crystal Body", "NFC Card", "Packaging Box" |
| spec | string | Material, size, finish etc. |
| unit | string | pcs / set / kg |
| sort_order | number | Display order in BOM |
| notes | string | |
| erp_code | string? | Optional — ERP reference code (e.g. `U0257-001-GAB`, `FM-PL120120H00-C`, `P-PB099-01-02`) |

### `component_images` (subcollection of component)
| Field | Type | Notes |
|---|---|---|
| id | string | Auto |
| file_url | string | Firebase Storage URL |
| file_name | string | Original filename |
| caption | string | Optional description |
| type | enum | `spec` / `sample` / `drawing` / `reference` |
| sort_order | number | Display order |
| uploaded_at | timestamp | |

### `supplier_quotes` (subcollection of component)
| Field | Type | Notes |
|---|---|---|
| id | string | Auto |
| supplier_name | string | |
| unit_cost | number | Per piece cost |
| unit_cost_currency | enum | `RMB` / `HKD` / `USD` / `EUR` |
| moq | number | Minimum order quantity |
| tooling_sample_cost | number | One-time tooling/sample cost |
| tooling_sample_cost_currency | enum | `RMB` / `HKD` / `USD` / `EUR` |
| sampling_lead_time_days | number | Days from order to sample/prototype ready |
| tooling_lead_time_days | number | Days for tooling if custom mould required (0 if none) |
| production_lead_time_days | number | Baseline production lead time — free input, overridable per pricing tier |
| is_preferred | boolean | Mark preferred supplier |
| notes | string | |
| created_at | timestamp | |

### `quote_attachments` (subcollection of supplier_quote)
| Field | Type | Notes |
|---|---|---|
| id | string | Auto |
| file_url | string | Firebase Storage URL |
| file_name | string | Original filename |
| file_type | string | image / pdf |
| ai_extracted | boolean | Whether AI was used to fill fields |
| uploaded_at | timestamp | |

### `pricing_tiers` (subcollection of product)
Tiers are fully flexible — any quantity can be added (100, 200, 300, 500, 1000, 2000, etc.) depending on the supplier's MOQ breakpoints. No fixed set of tiers.

| Field | Type | Notes |
|---|---|---|
| id | string | Auto |
| quantity | number | User-defined: 100 / 200 / 300 / 500 / 1000 / 2000 / etc. |
| total_cost_rmb | number | Auto-calculated from preferred supplier unit costs × qty |
| tooling_cost_rmb | number | One-time tooling/sample cost (amortised or shown separately) |
| price_hkd | number | Sell price — manually set or auto-suggested from markup |
| margin_pct | number | Auto-calculated: (price_hkd − cost_hkd) / price_hkd |
| production_lead_time_days | number | Optional override — if larger qty needs more time than baseline |

### `client_quotes`
| Field | Type | Notes |
|---|---|---|
| id | string | Auto |
| client_name | string | |
| contact_name | string | |
| date | timestamp | |
| status | enum | `draft` / `sent` / `won` / `lost` |
| rmb_to_hkd_rate | number | Exchange rate used |
| notes | string | |

### `client_quote_items` (subcollection of client_quote)
| Field | Type | Notes |
|---|---|---|
| id | string | Auto |
| product_id | string | Reference to product |
| product_name | string | Snapshot at time of adding |
| product_category | string | Snapshot |
| product_description | string | Snapshot |
| hero_image | string | Firebase Storage URL snapshot |
| tiers | array | `[{ quantity: number, price_hkd: number }]` — multiple qty/price options per product |
| status | string | Product status snapshot |
| createdAt | timestamp | |

---

## 6. Application Pages

### 6.1 Product Catalog (`/products`)
- Grid/list of all products with search, filter by category/status
- Status badges: Concept · Sampled · Active · Discontinued
- Quick stats: number of components, number of suppliers, last updated

### 6.2 Product Detail (`/products/[id]`)
- Product info (name, category, status, description)
- BOM section: list of components, each expandable to show supplier quotes
- Per-component: add/edit supplier quotes, upload quote images, trigger AI extraction
- Pricing tiers table: qty → total cost RMB → HKD sell price → margin %
- Action: "Add to Client Quote"

### 6.3 Add / Edit Product (`/products/new`, `/products/[id]/edit`)
- Form: basic product info
- Then add components one by one
- Each component: add supplier quotes + attachments

### 6.4 Client Quotes (`/quotes`)
- List of all client quotes with status
- Create new quote: pick client, select products + quantities
- View/edit quote: adjust prices, add notes
- Export to Excel and PDF

### 6.5 Client Quote Detail (`/quotes/[id]`)
- Client info, date, exchange rate
- Table of selected products: image, name, spec summary, qty, unit price HKD, total
- "Your Brief" summary section
- Export buttons → Excel (`.xlsx`) and PDF — both include product photos and professional layout
  - **Excel**: product photo per row (embedded), item name, spec summary, qty tiers, unit price HKD
  - **PDF**: branded layout with Crystocraft logo, product image card per item, clean typography — suitable to send directly to client

### 6.6 Settings (`/settings`)
- Manage categories list
- Manage users (invite colleagues by email)
- Default RMB → HKD exchange rate

### 6.7 Login (`/login`)
- Email/password auth via Firebase

---

## 7. Architecture

```
Browser (React SPA)
│
├── Firebase Auth          — sign-in / sign-out / session state
├── Firestore              — all product, component, quote, pricing data
├── Firebase Storage       — product images, component images, supplier quote attachments
│
└── Netlify (edge/serverless)
    ├── /api/process-quote     — Edge Function (Deno): calls Gemini to extract supplier quote data
    └── /api/download-image    — Edge Function (Deno): CORS proxy for Firebase Storage URLs
```

Same architecture as Expense Tool — all API keys stay server-side in Netlify environment variables.

---

## 8. AI Supplier Quote Extraction

Uses the same two-image pipeline proven in the Expense Tool for maximum accuracy:

| Version | Format | Used for |
|---|---|---|
| Colour JPEG (93%) | `image/jpeg` | Firebase Storage, image display in app |
| Greyscale PNG (lossless) | `image/png` | Gemini API only — discarded after extraction |

**Preprocessing steps** (client-side, before sending to Gemini):
1. Resize to max 2400px
2. Convert to greyscale (removes colour noise, improves contrast on WeChat screenshots)
3. Auto-levels (stretch histogram to 0–255, clip 1% outliers)
4. Encode as lossless PNG

**Extraction flow:**
1. User uploads screenshot/image to the supplier quote form
2. Client preprocesses image (greyscale PNG) and POSTs to `/api/process-quote`
3. Edge function forwards to `gemini-2.5-flash` (falls back to `gemini-2.5-pro` on error)
4. Gemini extracts: supplier name, unit cost, currency, MOQ, tooling/sample cost, lead time, sample time
5. Extracted fields pre-fill the form — user reviews and corrects before saving
6. Original colour JPEG uploaded to Firebase Storage as the attachment record

**Supports:** WhatsApp screenshots, WeChat screenshots (Simplified Chinese handled), PDF quotes, email screenshots.

---

## 8. Pricing Calculation Logic

For each product:

```
Each component cost converted to HKD using exchange rates set in Settings:
  Component Cost HKD = unit_cost × exchange_rate_to_hkd

Total Component Cost HKD = Σ preferred supplier component cost HKD
Assembly Cost HKD = manually entered if applicable
Total Unit Cost HKD = Total Component Cost HKD + Assembly Cost HKD

Suggested HKD Sell Price = Total Unit Cost HKD × markup multiplier (user-defined, e.g. 1.4–2.0×)
Margin % = (Sell Price − Total Unit Cost HKD) / Sell Price
```

Exchange rates stored as a Firestore `settings` document (not hardcoded), so new currencies can be added without a code change. Initial set:
- RMB → HKD
- USD → HKD
- EUR → HKD

HKD is the base/display currency. Adding a new currency only requires adding a new rate entry in Settings.

Pricing tiers are user-defined per product (any qty: 100, 200, 300, 500, 1000, 2000…). User adds tiers matching the supplier's actual MOQ breakpoints. Sell price is auto-suggested but always overridable.

---

## 9. Build Phases

### Phase 1 — Foundation ✅ Complete
- [x] Vite + React 18 + Tailwind project setup
- [x] Firebase Auth (login page, protected routes)
- [x] Firestore data model (products, components, supplier quotes, pricing tiers, client quotes)
- [x] Product list page with search + category/status filters
- [x] Add/edit product form
- [x] Component BOM management (add/edit/delete components)

### Phase 2 — Supplier Quotes ✅ Complete
- [x] Add/edit supplier quotes per component
- [x] Firebase Storage integration for image uploads
- [x] Gemini AI extraction from supplier quote screenshots (two-image pipeline: greyscale PNG → Gemini, colour JPEG → Storage)
- [x] Mark preferred supplier per component (enforced at save — clears all other `is_preferred` flags)
- [x] Supplier database (name, address, phone, WeChat ID)
- [x] Supplier catalog storage (PDFs + images, thumbnails, lightbox)
- [x] Component image gallery (upload, hero star, type labels, 2-column grid, lightbox)

### Phase 3 — Pricing ✅ Complete
- [x] Pricing tiers table per product (flexible qty tiers)
- [x] Auto-calculate unit cost + tooling cost from preferred suppliers
- [x] Tooling/unit amortisation per tier (`toolingCostHKD / quantity`)
- [x] All-in cost, sell price (inline editable), margin % with colour coding
- [x] Markup slider (1×–4×) with live suggested price
- [x] Warning banners for missing preferred suppliers (orange/red with links)
- [x] Exchange rates from Firestore `settings/exchange_rates` with hardcoded fallback

### Phase 4 — Client Quotes ✅ Complete
- [x] Client quote list + create new quote
- [x] Product picker modal (search, multi-select)
- [x] Multiple pricing tiers per item in quote (e.g. 200 pcs @ HKD 120 AND 500 pcs @ HKD 100)
- [x] Inline tier editing (qty + price per row), add/remove tiers per product
- [x] Status dropdown (draft / sent / won / lost)
- [x] Export to Excel with embedded product photos (ExcelJS) — one row per tier per product
- [ ] Export to PDF (`@react-pdf/renderer`) — stubbed as "coming soon"

### Phase 5 — Polish & Deployment ✅ Complete (V1.0 → V2.0)
### Phase 5.1 — UX Improvements ✅ Complete (V2.1)
- [x] Netlify deployment — pushed to Git, connected Netlify, `GEMINI_API_KEY` set
- [x] Firebase security rules locked (Firestore + Storage, all paths)
- [x] Supplier quote improvements: searchable combobox, delete quote, remove attachments
- [x] Drag-to-reorder images in product and component galleries (sort_order persisted to Firestore)
- [x] Pricing tiers displayed on product list cards
- [x] Rebranded to "Crystocraft Product Management App" — login logo, sidebar, page title, OG tags, Netlify site name (`ua-product-manager.netlify.app`)

### Phase 6 — Product Catalogue ✅ Complete (V2.0)
New feature: branded A4 landscape PDF catalogue generator.

- [x] Catalogue list page (`/catalogues`) — create, edit, preview, delete
- [x] Catalogue builder (`/catalogues/[id]`) — add products, drag to reorder items
- [x] Auto layout from image count per product:
  - 1–3 images → quarter page (4 products per A4 in 2×2 grid)
  - 4 images → half page (2 products per A4 side by side)
  - 5–6 images → full page (1 product per A4)
- [x] Per-product image sequencer: drag to reorder selected images; first = hero (★); max 6
- [x] Quarter-page layout variants: single (image left/text right), double (text left/2 images right), triple (3 images horizontal top/text bottom)
- [x] Half-page layout variants: 4-image (2×2 grid top 65%/text 35%), 3-image (vertical images left/text right)
- [x] Full-page layout: hero + up to 3 sub-row left pane (62%), text + up to 2 images right pane (38%)
- [x] Cover page: background image upload (Firebase Storage), black/white overlay + opacity slider (0–90%), text at lower-right
- [x] Gold dividers throughout at `rgba(200, 169, 81, 0.3)`
- [x] Page summary widget in builder: shows quarter/half/full page counts and blank slots
- [x] Print/PDF export: A4 landscape, correct pagination, `print-color-adjust: exact` for backgrounds
- [x] Marketing description field per product in catalogue (separate from product description)
- [x] Firebase Storage rules: `catalogues/{catalogueId}/{allPaths=**}` added

**Print tip:** Use Chrome incognito to avoid RSS/feed browser extension icons appearing in PDF output.

### Phase 7 — Next Steps
- [ ] Settings page: exchange rates — editable UI + `/api/fx-latest` edge function to fetch live rates (CNY/USD/EUR→HKD)
- [ ] Settings page: category management, user management
- [ ] Dashboard / home screen (products by status, quotes by status, recent activity)
- [ ] Client quote PDF export — implement with `@react-pdf/renderer`
- [ ] Data migration: manual entry of top 20–30 active corporate gift products from `CorpGiftCosting-20260523.xlsx`
- [ ] Product coding: `product_code` field (`CG-[CAT]-[YY][NN]`)

### Phase 6 — Product Coding & ERP References
- [ ] Add `product_code` field (`CG-[CAT]-[YY][NN]`) to products — user-confirmed (not fully auto-generated, to avoid Firestore race conditions); display on product list, detail, pricing, and both exports
- [ ] Add optional `erp_finished_code` field to products (for figurines that map directly to an ERP SKU)
- [ ] Add optional `erp_code` field to components (reference to ERP `U/FM/P` codes, no validation required)
- [ ] Component coding (`CMP-[TYPE]-[DETAIL]`) — defer until enough data exists to see which components recur across 3+ products; do not build UI yet

### Future — Gift Selector (Separate Project)
The `gift-selector.md` describes a **separate customer-facing project** for Crystocraft.com — a B2B gift quiz with rules-based product matching and lead capture. It has its own stack (Next.js, PostgreSQL, WooCommerce API) and should be planned independently. The only integration point with the costing tool is that concept templates / the product catalog could eventually be sourced from Firestore in a future phase.

---

## 10. Environment Variables

### Frontend (`.env.local` / Netlify site variables)
```
VITE_FIREBASE_API_KEY=
VITE_FIREBASE_AUTH_DOMAIN=
VITE_FIREBASE_PROJECT_ID=
VITE_FIREBASE_STORAGE_BUCKET=
VITE_FIREBASE_MESSAGING_SENDER_ID=
VITE_FIREBASE_APP_ID=
```
Safe to expose — Firebase security enforced by Auth rules, not key secrecy.

### Backend (Netlify environment variables — server only)
```
GEMINI_API_KEY=
```
Only accessed inside the Deno edge function, never sent to the browser.

---

## 11. Key Implementation Notes (Learned from Expense Tool)

- **Firestore persistence**: Use `persistentLocalCache` + `persistentMultipleTabManager` — serves data from IndexedDB instantly on repeat loads
- **Real-time listeners**: Use `onSnapshot` everywhere (not `getDocs`) — auto-pushes changes back to UI, clean up with `return unsubscribe` in `useEffect`
- **File upload UX**: Single image → auto-extract immediately; multiple images → show list with Remove buttons first, then single "Extract" button with progress counter
- **File IDs**: Use a stable numeric `_id` counter (not filename) so Remove works correctly when multiple files share generic names (e.g. `image.jpg` from mobile)
- **Image preprocessing**: Run `preprocessForGemini` client-side before POSTing to edge function — do not send raw colour image to Gemini
- **Gemini fallback**: Try `gemini-2.5-flash` first, retry once after 3 seconds on high-demand errors, then fall back to `gemini-2.5-pro`
- **ConfirmDialog**: Use custom in-app modal for all destructive actions (delete product, delete component, delete quote) — browser `confirm()` shows "Block this pop-up" on mobile Chrome
- **CORS proxy**: Firebase Storage URLs require the `/api/download-image` edge function proxy for downloading images (e.g. for Excel export with embedded images)
- **Auth domains**: Add Netlify branch preview URLs to Firebase → Authentication → Authorized domains before testing
- **Mobile date inputs**: Add `-webkit-appearance: none` + `min-height: 36px` + `line-height: 1.4` to prevent collapsing on iOS WebKit

---

## 12. Migration from Excel

After V1 is live, migrate existing products from the 3 Excel files:

| Source File | What to migrate |
|---|---|
| `CorpGiftCosting-20260523.xlsx` | All unique products → master product catalog |
| `Parts-Costing-260521.xlsx` | Reference only (core crystal line, stays in ERP) |
| `Stock-WSPrice-20250527.xlsx` | Reference only |

Migration approach: manual entry for top 20–30 active corporate gift products first, then add concepts progressively as they are discussed with new clients.

---

## Range / Figurine Costing — BUILT (design record)

> ✅ **Shipped 2026-06-22** (see Current Status at the top for the as-built summary).
> Kept as the design record. Pre-build checkpoint: git tag `v3.1-pre-range-costing`
> (commit `c94f74b`); `git reset --hard` to it to roll back.
>
> **One change vs the plan below:** component cost was NOT stored as flat fields on
> `range_components`. Instead each component got a **`supplier_quotes` subcollection**
> (image + OCR, multiple quotes, preferred). The preferred quote's cost is denormalised
> onto the component doc as the same fields (`unit_cost`, `unit_cost_currency`,
> `volume_tiers`, `tooling_sample_cost`), so steps 2–4 below are unchanged.

**Goal:** cost a figurine the way corp gift is costed, but built from the existing
**critical component** model. Opt-in per product — products left untouched keep their
existing `ws_price_usd`; nothing recalculates automatically.

**Decisions locked with the user (2026-06-22):**
1. Cost source = **components + extra lines.** Each critical component carries a cost;
   product cost = Σ(component cost × qty) + extra lines (plating, crystal, assembly, packaging).
2. Variant precision = **base + plating/crystal adders.** One base cost plus a per-plating
   adder (Gold vs Chrome) and a per-crystal-colour adder. Accurate per-variant without
   re-entering each SKU.
3. Currency/output = **HKD cost → markup → sell (match corp gift).** Uses FX rates from
   `settings/exchange_rates` and the existing pricing-group markups.

**Build steps (4 files, all additive — no migration):**
1. **`range_components` gain cost fields** (`criticalComponents.js` + `RangeComponentForm.jsx`):
   `unit_cost`, `unit_cost_currency` (RMB/USD/EUR/HKD), optional `volume_tiers`
   (`[{ min_qty, unit_cost }]`, same shape as corp-gift quotes), optional `tooling_sample_cost`.
   One shared body's cost then feeds every product that references it (as its stock already does).
2. **Range product `costing` object** (written by the new page only):
   - `extra_lines: [{ label, cost, currency }]` — base lines applied to all variants
   - `plating_costs: { [plating_code]: { cost, currency } }` — per-plating adder
   - `crystal_costs: { [crystal_code]: { cost, currency } }` — per-crystal adder
   - `markup` (optional per-product override; else pricing-group / `DEFAULT_MARKUP`)
   - `tiers: [{ quantity, lead_time_days }]` — optional volume breakpoints
3. **New pure module `rangeCosting.js`** (mirrors `pricing.js`):
   `rangeVariantCostHKD(product, lib, rates, variant, orderQty)` =
   Σ(component cost at qty × qty_per_unit) + Σ extra lines + plating adder + crystal adder,
   all → HKD; tooling amortised over qty; × markup → sell price.
4. **New page `RangeCosting.jsx`** at `/range/:id/costing` (mirrors `PricingTiers.jsx`):
   component cost breakdown → editable extra/plating/crystal adders → quantity tiers →
   per-variant resolved cost + sell-price table → Publish. "Costing" button added to the
   figurine editor.

**Rollback note:** if anything regresses (range list, corp-gift pricing, or build),
revert to tag `v3.1-pre-range-costing`. All changes are additive; the only schema additions
are new optional fields on `range_components` and a new `costing` field on `range_products`,
neither of which is read by existing code paths.

---

## 13. Future Phases (Post-V1)

- **Crystocraft New Product Costing Sheet** — a separate, simpler tool for calculating WS price for new figurines before entering the ERP (replaces Parts-Costing Excel)
- **Image gallery per product** — reference photos, sample photos, client usage photos
- **WhatsApp/WeChat message parser** — paste raw message text, AI extracts quote data
- **Client brief intake form** — shareable link for clients to submit requirements, auto-matches to products
- **Analytics** — which products are most quoted, win rate per client, margin trends
- **CRM light** — track follow-ups and status per client enquiry
- **Catalogue Collections & Merchandising** — ✅ C0/C1/C2 **BUILT 2026-06-23**. C3 (seasonal date windows + `new_in` smart tile in the band) and C4 (best_sellers + account row) remain future phases. Full spec: `Crystocraft/Operations/Catalogue_Collections_Spec.md`.

### Range MCP release authorised + simple entry (16 October 2026)

Owner authorised push/deploy, both-role sign-in verification, read-only service provisioning, and keeping MCP writes disabled until an actual product preview is approved. Also requested equally simple owner/agent starting points, without another queue. Quick Add now uses the existing editor/persistence, starts hidden/unpriced Concept, exposes optional fields on request, opens the result for review and links existing families for correction. One brief/one consolidated missing-facts question/one preview is documented in docs/skills/RANGE-PRODUCT-ENTRY.md. Emulator create/duplicate/correction readback passed; no live product fixture. Final hosted release evidence will be recorded separately.
