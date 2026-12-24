# SKU search on staging

20 December 2026, Hong Kong time. Production unchanged. [Results by language](summary.csv) · [80 paired requests](measurements.csv) · [Search and checkout verification](verification.csv) · [Earlier investigation](../menu-live-20261220/README.md)

## Results

| Across 72 paired search renders | Before | After | Reduction |
|---|---:|---:|---:|
| SKU queries | 1,232 | 160 | 87.0% |
| SKU metadata index reads | 7,750,512 | 1,006,560 | 87.0% |
| Mean SKU SQL time | 279.62 ms | 38.30 ms | 86.3% |
| Mean all SQL time | 614.86 ms | 363.76 ms | 40.8% |
| Mean application render time | 3.54 s | 2.93 s | 17.3% |

In each of eight languages, tested a parent SKU, partial SKU, variation, two distinct terms, duplicate terms, text, zero results, product-only search and pagination. Ordered result IDs, counts, page counts, language and publication states matched in every pair. Eight additional homepages made zero SKU queries before and after. A typical single SKU went from 14 scans to two. Two different terms went from 28 to four. Repeated terms went from 28 to two.

These were instrumented PHP 8.3 WordPress CLI renders with SQL writes, external calls, mail and orders blocked. Reversed the order on the second pass. Each SKU query still scanned 6,291 entries on staging. The meta_key index counter difference immediately around each lookup matched that number. Six additional checks confirmed identical main SQL after removing WordPress randomized placeholder escapes. Timing includes measurement overhead, cache and host variability. These samples cannot establish the effect on account-wide MySQL charges.

## Changes

The separate [SKU adapter](cc-sku-request.php) keeps direct product IDs and variation parent IDs for each cleaned term within one anonymous search request and language. It preserves the existing matching logic, applies each query's own conditions and leaves the vendor file untouched. The adapter runs only for the verified vendor callback and hook position. On plugin changes it falls back to the vendor logic. It skips admin, AJAX and logged-in searches. Empty results can be reused. Failed queries are not cached.

The separate [Korean search link](cc-search-ko.php) adds WPML's Korean URL to the staging search dropdown where missing. The pilot restriction elsewhere remains. English and Korean homepage and Bordeaux headers matched the original captures. A non-pilot product retained its Korean restriction. Simplified Chinese stayed hidden. Both new files enforce staging host, database and environment guards and passed PHP 8.1 and 8.3 syntax checks.

## Verification

- English, Traditional Chinese, Spanish, French, Japanese, Korean, Russian and German. All 32 web searches returned 200. All 136 cards matched on text, order, product destination and variation options. Opened the Bordeaux result in all eight languages and verified its localized product ID and both selected options.
- Each page had eight language alternates plus x-default. Korean appeared in 28 previously incomplete dropdowns. All 32 now have seven correctly targeted alternatives preserving the query. Isolated Chrome replay of staging HTML with local staging assets passed 32 desktop and mobile checks.
- Text searches and page-two checks contained 87 English product fallback occurrences, unchanged. Each lacked a target translation in the WPML group. No translation changes were made.
- Matched 30 product records, 512 variation checks and 128 USD/HKD cart and checkout reviews across Smooth-Spin and Bordeaux. The original and final CLI audits both showed pre-existing Yoast warnings for missing access and refresh tokens.
- Staging allows GET and HEAD only. The normal cart POST returned 403. Kept that safeguard and checked 16 cart and checkout screens using temporary in-memory carts. Each checkout showed US$77.08 and zero available gateways. Removed the test fixture. No real order or payment was submitted.

## Recovery

Verified the staging vendor and header archives under ~/private/cc-homepage-stage/sku-reuse-20261220 and ~/private/cc-homepage-stage/sku-language-20261220 against the original files. To revert, verify installed hashes against the two PHP files here, then move only the matching additions out of staging mu-plugins. The guarded helpers in outputs/sku-stage-20261220 are apply.sh undo and lang.sh undo. No database restoration is required. Production requires separate review of the installed callback and guards. The Korean staging pilot exception is staging-only.
