# Merchant product markup · 20 December 2026 HKT

The two Crystocraft must-use plugins now load variation records in batches and reuse the products when attaching shipping and return policies. The handoff lasts for one render, requires the same parent object and identical offers, and only applies to a complete group with distinct URLs and at most 40 children. Selected variations, partial groups and ambiguous URLs retain their existing lookup paths. No persistent price cache was added.

## Staging comparison

The baseline used the production plugin pair with staging environment checks. The prior staging copy had different policy logic and an earlier optimization. The comparison used one sequential Smooth-Spin render per language before and after on each path. Counts are sums across eight languages and times are medians per render.

| Path and measurement | Before | After |
| --- | ---: | ---: |
| Native WooCommerce generator · Merchant queries | 896 | 28 |
| Native · page queries through footer | 4,867 | 4,010 |
| Native · Merchant SQL | 32.04 ms | 4.52 ms |
| Native · Merchant filter elapsed time | 164.29 ms | 88.55 ms |
| Native · sampled page SQL | 225.23 ms | 234.30 ms |
| Existing staging template · Merchant queries | 0 | 0 |
| Existing staging template · page queries through footer | 4,034 | 3,998 |
| Existing staging template · Merchant filter elapsed time | 123.23 ms | 80.69 ms |
| Existing staging template · sampled page SQL | 239.81 ms | 202.82 ms |

The staging template can preload the variation records. In the separate native run, when the template skipped the standard product hook, a staging-only probe invoked WooCommerce’s own generator once before the fallback. Seven languages dropped from 128 Merchant queries each to four. Korean already had the records in memory. Both paths produced identical Product JSON-LD and language links. SQL time sums measured queries from the diagnostic plugin's load through the footer, excluding early startup. Timing varies with server load. These tests do not establish a change in host-billed MySQL minutes, CPU, 503s or site-wide page speed.

See [native results](native-candidate-results.csv) and [existing template results](candidate-results.csv). The temporary staging probes were removed and all eight product renders checked again. Staging CLI showed existing Yoast OAuth token warnings on both runs. Authentication was left alone.

## Checks and release

- Staging verified 30 product and language combinations, 512 variation checks across USD and HKD, and 128 matching cart calculations for Smooth-Spin and Bordeaux. Isolated test carts exercised the cart and checkout screens in all eight languages with staging order and payment blocks enabled.
- Both files were linted with PHP 8.1 and 8.3. The staged and production code matched after allowing for site guards and plugin names. Both sites have verified private backups. Files were switched individually by rename, with compatibility for the intermediate state.
- Only the two custom PHP files per site changed. The existing shipping rate table and links plugin passed their checksum checks. No WPML settings, product records, gateway configuration or Merchant Center feeds were edited.
- Production checks compared uncached Smooth-Spin pages against the pre-release Product graph and WPML alternates. Each language had 32 distinct offers with matching SKUs, options, USD prices, availability, validFrom, 93 shipping destinations excluding Bahrain, and 16 standard 14-day versus 16 personalised return exclusions. Eight uncached selected Bordeaux pages matched the previous SKU verification captures, including group IDs, US$75.99 offers and language links. Simplified Chinese stayed hidden.
- Live guest checkout used one in-stock Smooth-Spin variation per language and stopped before order submission. The checks cover the displayed WooPayments option and totals, excluding payment authorization, capture and order creation. See [live checks](verification.csv).

## Recovery

The [live](live/) and [staging](staging/) directories contain the deployed files. Keep the site-specific guards and existing shipping table in place. Verify checksums before any rollback. On the host, the private backup directories are ~/private/cc-merchant-reuse-live-20261220 and ~/private/cc-merchant-reuse-stage-20261220. Each contains previous.tar, backup.sha and the original file pair. If the deployed hashes still match, restore the two originals for that environment only, lint, then recheck schema, WPML links and guest cart cleanup. No database restore is required for this change.
