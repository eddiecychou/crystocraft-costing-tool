# OC code size and maintenance review

26 November 2026 · Git revision `1a200bd2b54964a621acf62fd937f15dee429c03` on `main` and `origin/main`.

**Start with supplier costing.** The two costing paths already share currency conversion, but the Range caller turns an unavailable result into zero. The two supplier quote editors also disagree on whether a unit cost can have three decimal places. Both differences were reproduced offline. This review used the committed source and fictional inputs. It did not inspect customer records or change the application.

## Repository size

Git tracks **1,777 files**. The inventory covers **1,167 source paths**, of which 48 are copies counted elsewhere by the line counter. The resulting **1,119 counted files contain 140,019 code lines**. The remaining 610 paths include documentation, assets, data, manifests and configuration outside the source-count convention. The CSV covers every tracked path, names the counted copy for duplicates, and leaves line counts blank for paths outside the count. [File inventory](OC-CODE-INVENTORY-2026-11-26.csv)

| Area | Counted source files | Code lines |
|---|---:|---:|
| Browser application under `src/` | 474 | 71,106 |
| Netlify functions, edge functions and shared code | 152 | 14,140 |
| Firestore and Storage rules | 2 | 1,437 |
| **OC application subtotal** | **628** | **86,683** |
| QA and tests | 297 | 33,812 |
| Integrations and companion tools, including ERP sync and MCP | 59 | 6,093 |
| Design references, prototypes and analysis | 63 | 5,876 |
| Render service | 14 | 3,722 |
| Migration and utility scripts | 54 | 3,708 |
| Other project entry and configuration source | 4 | 125 |
| **Repository total** | **1,119** | **140,019** |

### Change since 1 November

| Same scope at both revisions | 1 November | 26 November | Change |
|---|---:|---:|---:|
| All tracked paths | 1,377 | 1,777 | +400 |
| OC application files | 474 | 628 | +154 |
| OC application code lines | 75,421 | 86,683 | +11,262 |
| QA and tests, code lines | 12,315 | 33,812 | +21,497 |
| Wider repository, original source extensions | 106,573 | 139,968 | +33,395 |

QA and tests account for **64% of the increase** on the comparable repository measure. The cleanup also made several individual files smaller. Daily Drafts went from 1,524 to 998 code lines, Customer Detail from 2,012 to 1,693, and Shipment Form from 1,133 to 883. The largest browser files today are Customer Detail (1,693), Range Form (1,437) and Import Data (1,280). These are good places to check ownership when changing a feature. The pricing discrepancies below deserve attention first. [November baseline](OC-SIZE-SNAPSHOT-2026-11-01.md) · [Maintenance map](MAINTENANCE-MAP.md)

### Application by business area

Each file has one primary owner for counting. For example, the supplier quote editor used by several catalogues counts once under Suppliers. The inventory retains the earlier assignments for surviving paths and assigns new files by their main responsibility. These figures describe maintenance ownership. They do not measure the full dependency footprint of each feature.

| Business area | Files | Code lines |
|---|---:|---:|
| Invoices, credit notes, banks and ERP | 60 | 10,176 |
| Production, orders, shipping and logistics | 68 | 10,005 |
| Suppliers, BOM components and purchase orders | 37 | 8,024 |
| Marketing, campaigns, blog and Daily Drafts | 54 | 8,010 |
| Customer CRM, dashboard and correspondence | 72 | 7,865 |
| Shared platform, media, permissions and settings | 66 | 7,683 |
| Customer portal, accounts and approvals | 66 | 6,533 |
| Crystocraft Range | 25 | 5,626 |
| Product Design | 50 | 4,838 |
| Sales quotes and enquiries | 20 | 4,505 |
| Catalogue layouts and brand proposals | 16 | 3,039 |
| WooCommerce | 10 | 2,826 |
| Corporate Gifts and pricing | 21 | 2,300 |
| Crystal Components, Fabric and customizer | 33 | 2,120 |
| Inventory and stock availability | 20 | 1,728 |
| SEO control plane | 10 | 1,405 |
| **Application total** | **628** | **86,683** |

## Prioritized findings

### 1. Unify the treatment of missing supplier costs

**Reproduced.** A fictional product used one HKD 10 part and one EUR 5 part. With an exchange rate of HKD 8 per EUR, both costing functions returned HKD 50. With the EUR rate absent, Corporate Gifts returned an unavailable cost. Range returned HKD 10 and calculated a selling estimate of HKD 20 at 2× markup. Range's local wrapper explicitly replaces the shared conversion helper's missing-rate result with zero. Its costing save checks a product-specific hold, but has no corresponding missing-rate check. The buyer-facing Range projection reads the variant's stored wholesale price separately. The experiment establishes a problem with the staff estimate and costing publication check. It does not establish that a buyer received that estimate. [Range calculation](../../src/rangeCosting.js#L47) · [Range publication](../../src/pages/RangeCosting.jsx#L332) · [Corporate Gifts check](../../src/pages/PricingTiers.jsx#L137) · [Buyer price projection](../../netlify/functions/lib/customerRange.js#L11)

**A second fictional test found a difference at a quantity break.** With a base cost of 8 and a qualifying tier whose cost is null, Corporate Gifts returned 8 and Range returned 0. An explicitly entered zero returned zero in both. Use one tier-selection function and preserve the difference between a blank and an explicit zero. Make the missing currency visible on the affected variant, allow the draft to be saved, and block publishing the incomplete estimate. Keep variant plating/colour matching and tooling amortisation in their current owners. [Range tier selection](../../src/rangeCosting.js#L60) · [Shared pricing core](../../src/pricingCore.js#L7) · [Shared supplier currency conversion](../../src/costCurrency.js#L18)

The live rate table already belongs to Settings. The quote form, Range Costing and Corporate Gifts Pricing Tiers also declare their own exchange-rate defaults. Reuse the canonical defaults and numeric-rate handling where the behavior matches. The quote editor needs its own editable fields and must persist the rates agreed on that quote. No historic repricing is needed. [Canonical defaults](../../src/domain/customerCurrency.js#L6) · [Shared rate reader](../../src/currency.js#L8) · [Quote form](../../src/pages/QuoteForm.jsx#L10) · [Range](../../src/pages/RangeCosting.jsx#L157) · [Corporate Gifts](../../src/pages/PricingTiers.jsx#L19)

### 2. Share the supplier quote unit-cost fields and review preference changes

**Reproduced on the input constraints.** Corporate Gifts and Crystal Components use the same supplier quote editor. The ordinary Range critical-component route uses a second editor. A DOM validity check using the actual main and tier input attributes accepted 1.222 in the shared editor and rejected it in Range. A value of 1.220 passed in both. Share unit-cost precision and placeholder for the main field and tiers. Keep tooling and sample totals at their own precision. Reopen a fictional existing three-decimal quote and add an attachment as a regression check. [Active routes](../../src/App.jsx#L262) · [Range fields](../../src/pages/RangeQuoteForm.jsx#L227) · [Shared editor fields](../../src/pages/SupplierQuoteForm.jsx#L550)

**Separate reliability issue found by reading the write path.** Corporate Gifts clears other preferred flags and then writes the intended quote in a separate operation. If the second write fails, the existing preference can already have been cleared. Crystal Components has a transaction for the analogous change. Reuse the transaction pattern with a stable component reference, while retaining the distinct collection paths and the crystal variant validation. Test a failed save, two simultaneous selections, and an attachment-only save. The interruption case was identified in source and was not exercised against Firestore in this review. [Corporate Gifts write sequence](../../src/pages/SupplierQuoteForm.jsx#L372) · [Crystal transaction](../../src/criticalComponents.js#L183)

### 3. Extract the shared quotation attachment preparation

The two active supplier quote editors each implement the same 2,400-pixel JPEG preparation, greyscale contrast adjustment for AI extraction, and base64 reader. Extract these into one quotation attachment helper and test one fictional PDF and one photo through both routes. A gallery already has a separate size-budgeted image helper, and customer-file uploads validate original bytes and a hash. Keep those distinct output requirements when sharing image utilities. [Range quote helpers](../../src/pages/RangeQuoteForm.jsx#L303) · [Supplier quote helpers](../../src/pages/SupplierQuoteForm.jsx#L915) · [Gallery image policy](../../src/imageResize.js#L35) · [Original customer files](../../src/customerFilesModel.js#L26)

### 4. Give document issuer details one owner

Sales invoices, proformas and credit notes contain identical Hong Kong issuer blocks. Customer invoice print repeats the details in its own layout. Start with a shared, versioned issuer definition containing the existing text. A future address or contact change should apply by issuer and effective date, with older issued documents retaining their original details. The Shenzhen purchase-order issuer is a separate entity. The PDF and Excel layouts can continue to control their own spacing. [Sales invoice](../../src/pages/SalesInvoicePrint.jsx#L27) · [Proforma](../../src/pages/ProformaInvoicePrint.jsx#L29) · [Credit note](../../src/pages/CreditNotePrint.jsx#L20) · [Customer print](../../src/customer/CustomerInvoicePrint.jsx#L191) · [Purchase-order issuer](../../src/pages/PurchaseOrderPrint.jsx#L41)

### 5. Make a product-specific pricing hold reusable

Range Costing identifies B0016 by a literal design number and format, and embeds the reason for preventing publication. For future products that are missing assembly or packaging costs, use an internal pricing-hold status with a reason. Purchase and costing staff could then see what needs resolving without a release for every new design. The existing B0016 block and its narrowly scoped service permissions need to stay effective throughout any transition. First establish which writers and buyer projections consume the field and test old records, a held product and an ordinary publishable product. [Current condition](../../src/pages/RangeCosting.jsx#L293) · [Publish action](../../src/pages/RangeCosting.jsx#L332) · [B0016 service permissions](../../firestore.rules#L44)

## What is already shared

- Staff invoice print, customer invoice print and Excel already use `invoicePaymentTotals`. Extend that calculation in one place when payment rules change and check each output. [Calculation](../../src/invoicePayments.js#L5) · [Excel caller](../../src/invoiceExcel.js#L44)
- The portal invitation handler already imports the shared Firebase Admin initializer. The repository also contains release evidence for all eleven findings in the earlier portal review. Preserve the existing role checks at each caller when reusing setup code. [Invitation handler](../../netlify/functions/portal-invite.js#L50) · [Review closeout](../plans/V8.20-PORTAL-CODE-REVIEW-2026-11-19.md)
- CRM and marketing both have tag bookkeeping. CRM preserves the requested spelling, while marketing normalizes a rename to lowercase and has a separate audited cleanup path. A future extraction can share pure tag or batch operations. Permissions, tag ownership and audit writes still belong to the respective workflows. [CRM tags](../../src/domain/customer.js#L709) · [Marketing tags](../../src/domain/marketingContact.js#L315)

## Recommended delivery sequence

1. Fix Range's missing-rate and empty-tier behavior with fictional records. Cover mixed currencies, zero versus missing, valid tiers, and colour/plating scope. Confirm complete estimates still match the existing numbers.
2. Unify the two unit-cost inputs and verify save, reload and attachment preservation in all three catalogue entry points. Give the atomic preferred-quote change its own failure and two-editor tests.
3. Extract quotation file preparation, then centralize the issuer text. Verify original downloads and issued-document output independently. Consider the configurable pricing hold after the first two changes are stable.

## Measurement method

The count used Git blob contents at the recorded revision. cloc 2.12 excluded blank and comment lines and counted duplicate source files once. For the comparison, the original extension set was JS, JSX, MJS, CJS, TS, TSX, HTML, CSS, Python, SQL, shell and Firebase rules. The counter reproduced all 840 historical per-file results from revision `ee3e32c8`. The full current total adds one Swift file and one macOS shell launcher, together 51 lines. The CSV is a snapshot taken before this report was written. Uncommitted work, installed dependencies and untracked build output are outside the measurement.
