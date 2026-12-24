# Production Elementor menu release and MySQL findings

20 December 2026, Hong Kong time. [Release file](cc-menu-render.php) · [Verification by route](verification.csv) · [Staging performance](../MENU-MYSQL-STAGING-20261220.md)

## What caused the large bursts

The strongest explanation is repeated partial SKU searches from Search by SKU for WooCommerce. Its product_search_sku callback runs on posts_clauses. It checks whether the main request is a search, then looks up both variation parents and individual products with a substring match. This pair repeats when secondary WordPress queries run, including the global style lookup. The PHP file on staging and live had the same SHA-256, b269d67ed5980045c424b9bec850368af4a4dcd3aec614792db0c3b5c2878ef8.

| Live window | Observed meta_key reads | Site visitor log searches | Estimate from full SKU passes | Difference |
|---|---:|---:|---:|---:|
| 20:31:51–20:35:34 | 1,108,147 | 7 | 7 × 16 × 9,889 = 1,107,568 | 579 |
| 20:37:18–20:37:29 | 138,468 | 1 | 1 × 14 × 9,889 = 138,446 | 22 |

The delayed [anonymous hosting log comparison](spikes.csv) independently confirmed seven searches among 338 requests in the larger window, one among five requests in the short one, and zero among 736 surrounding requests. There were five cron requests in the first spike and none in the second. No 503s were recorded in these windows. The extra hosting evidence was checked after activation and confirmed the earlier site log and controlled experiments.

Seven search visits were recorded at 20:33:54–20:34:32 and one at 20:37:27. There were no search entries in the adjacent visitor log controls from 20:26:06 through 20:43:15. An indexed count at 21:05:20–21:05:21 confirmed 9,889 SKU records and accounted for 9,889 reads. A single live search for violin at 21:05:43–21:05:52 returned 200 and coincided with 158,232 reads, eight above 16 passes. The full response took 8.02 seconds including network time. Counts are aggregate and cannot establish an exact per-request SQL trace for the earlier windows.

Staging read-only tests used session-local hooks and blocked writes and external requests. For a synthetic no-match search the callback caused 12 × 6,291 = 75,492 meta_key reads. For violin it caused 14 × 6,291 = 88,074. Removing the callback only within two isolated CLI processes reduced these reads to zero, keeping the respective 0 and 12 text matches. The homepage control made none. Staging and production have different amounts of data and numbers of secondary queries. No real search terms or addresses were exported.

A separate 34-sample live series at 21:00:35–21:17:13 had a median of 88 metadata key reads per approximately 30 seconds. Two large intervals include our SKU count and our search. A third interval at 21:13:41–21:14:11 added 39,594 before public activation, with no matching search in the visitor log. Its cause remains unconfirmed. Each other interval had at most 148 reads. No account-wide CPU or MySQL billing reduction is inferred.

Keep SKU search enabled. A separate staging experiment could reuse the two lookup results within one search request for identical terms. Retain WordPress query filtering, WPML visibility, variation parents, and order of results. Check partial and exact SKUs, translated items, multiple terms, ordinary text, no results, hidden products and pagination before considering a production change.

## Production change

At 21:14:17 installed mu-plugins/cc-menu-render.php on www only. SHA-256 a04f00cb924efa441d52bda2c122582da364035307961d051a0a9eed363df0fd. This skips four redundant calls inside two Elementor header widgets whose contents the active header already replaces. Existing translation and commerce controls remain responsible for the displayed header. No search, bot, template, translation, WooCommerce, currency, database schema or cache policy changes. The earlier staging result of 65% fewer menu queries describes 16 newly optimized staging requests only.

Only cookie-free anonymous GETs without query parameters on the homepage and product pages are eligible. Require the supported language, target widget ID, expected active header document and known priority-99 replacement callback in the exact release file. A changed header falls back to default rendering. Retest the fingerprint and callback after future header changes. No cross-request cache was added.

## Checks and recovery

- Verified the original live header archive outside the public tree and syntax-checked the candidate with PHP 8.1 and 8.3. Production reported PHP 8.1.34. The private trial was request-gated and no-store. The deployment removed the trial gate and observer. Only sampled URLs were refreshed in SureCache. One refresh timed out but a subsequent fresh render passed. No sitewide purge.
- English, Traditional Chinese, Spanish, French, Japanese, Korean, German and Russian. Each of 24 trial pages confirmed four skipped inner calls. The query-string, cart and session probes each confirmed zero. All 24 ordinary public requests after release returned HTTP 200 on cache misses. Their header markup, head alternates, navigation, 16 product forms and product structured data covering 304 offers matched the originals.
- Isolated Chrome replay of actual live HTML and production frontend assets with external calls blocked. Tested homepage, Smooth-Spin and Bordeaux at 1440 × 960 and mobile touch 390 × 844 in each language. Baseline, trial and deployed versions each passed 48/48. Each header had seven correctly targeted language links. Checked three menu groups, visible links, mobile opening and closing, currency and cart visibility. These are emulated browser tests.
- Live WordPress snapshots matched across all 256 Smooth-Spin variation checks including stock, SKU, prices, matching IDs, attributes, and localized product, cart and checkout destinations. WPML kept eight active languages with Simplified Chinese hidden. The active plugin list and versions matched.
- Eight live guest sessions opened the localized Smooth-Spin page, added one in-stock variation, verified the cart and checkout, and found the WooPayments option with the same US$77.08 total as the earlier baseline. Each test removed the item and verified an empty cart. No order or payment was submitted.

- All 24 pages also passed on SureCache hits. The first repeat had 22 hits and two fresh renders. The two English pages passed on hits when rechecked. No trial markers remained. The server error log last changed at 16:48 HKT and contained no references to this plugin in its last 200 lines.

## Recovery

The private host folder ~/private/menu-20261220 holds existing.tar with the original header files and backup.sha. The release added one new file without overwriting any original file. To roll back, check the production root, match the installed file hash above, then move only mu-plugins/cc-menu-render.php outside the web root. The guarded helper is outputs/menu-live-20261220/release.sh with argument undo from that local directory. Verify the original header fingerprint and recheck the eight languages and cart. This release needs no database rollback.
