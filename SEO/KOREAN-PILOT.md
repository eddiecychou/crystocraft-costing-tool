# Korean storefront on private staging

13 December 2026 · [Homepage](https://homepage-stage.crystocraft.com/ko/) · [Desktop and mobile screenshots](../outputs/korean-pilot-20261213/parity/review.html) · [Keyword research](../outputs/language-review-20261213/korean-product-priorities.md)

## Translation groups

Korean is active in WPML on password-protected staging. All seven originals have a published Korean translation. Each uses the existing theme, store controls and page structure. The production site is unchanged. The two earlier standalone previews are retired.

| Staging page | English | Korean | WPML group | Source gallery | Variation records |
|---|---:|---:|---:|---:|---:|
| [Homepage](https://homepage-stage.crystocraft.com/ko/) | 129 | 69588 | 129 | 9 sections | — |
| [Ballerina music box](https://homepage-stage.crystocraft.com/ko/product/ballerina-music-box-crystal-ballet-figurine/) | 28 | 69589 | 28 | 5 | 12 |
| [Carousel music box](https://homepage-stage.crystocraft.com/ko/product/carousel-music-box-merry-go-round-gold-plated/) | 4362 | 69608 | 4362 | 4 | 2 |
| [Smooth-Spin whiskey glass](https://homepage-stage.crystocraft.com/ko/product/spinning-whiskey-glass-smooth-spin-base/) | 3194 | 69615 | 3194 | 17 | 32 |
| [Bordeaux Edition](https://homepage-stage.crystocraft.com/ko/product/crystal-spinning-glass-bordeaux-edition/) | 49106 | 69665 | 67586 | 18 | 6 |
| [Legacy Refraction award](https://homepage-stage.crystocraft.com/ko/product/crystal-award-legacy-refraction-tribute/) | 51650 | 69690 | 68120 | 4 | 0 |
| [MagSafe wallet stand](https://homepage-stage.crystocraft.com/ko/product/crystal-magsafe-wallet-stand/) | 56780 | 69695 | 68875 | 6 | 2 |

The two wallet variations are catalogue records. The wallet and award retain the corporate enquiry flow. The URLs keep the English product slugs under /ko/. Where English links to a product outside the pilot, the original destination remains. The spinning ballerina figurine in the menu is a different product from the ballerina music box.

## How to maintain the translations

- WPML created independent Korean translations of the seven English posts through its copy-to-language API. Korean text was supplied locally and saved on those new translations. Keep the original Elementor widget IDs, gallery order and WCML product settings. Use the assigned editor for subsequent product changes.
- The homepage visible to visitors comes from the shared QA 39 template. WPML String Translation holds 302 entries in the Crystocraft storefront domain, including homepage, navigation, accessibility and shared store labels. Use WPML for wording changes. Its language catalogue was regenerated specifically for ko_KR.
- The [staging integration](../outputs/korean-pilot-20261213/parity/shared-5.php) adds Korean to the existing homepage language map. It resolves WPML links and translated strings for the existing widgets, keeps Korean words together and uses the source category for the award breadcrumb. The staging corporate panel exposes a filter for translated text. The original home template, assets, global styling and stored header and footer designs stay shared. The independent Korean route loader was taken out of service. Avoid the obsolete preview installation and removal scripts.
- The seven WCML-created Korean product categories and tags now use translated labels and the English hierarchy. Simplified Chinese remains hidden. The four existing French and Japanese music box routes use English product content through the site's WPML fallback. This pilot does not add new French or Japanese products.

## Verification and limits

- [Page comparison](../outputs/korean-pilot-20261213/parity/verified.json) and [last homepage and award check](../outputs/korean-pilot-20261213/parity/last-check.json) cover section order, media, widgets, option values, cart forms, enquiry destinations and language links. A gallery slider may create duplicate DOM images. The original galleries contain 54 ordered files in total.
- [Existing language checks](../outputs/korean-pilot-20261213/parity/links.json) cover 31 published counterparts and the four fallback destinations. Authentication is required and the staging pages remain noindex.
- [Chrome checks](../outputs/korean-pilot-20261213/parity/layout-results.json) and [final homepage round trips](../outputs/korean-pilot-20261213/parity/home-chrome.json) cover 1440 px desktop and 390 px touch layouts. All galleries became visible. Menus and enquiry dialogs opened on both. No customer messages, orders or payments were sent.
- All 54 Korean variation records matched their attributes, English prices and stock in WooCommerce. Four Korean products expose 52 selectable combinations. The remaining two records belong to the enquiry-only wallet.
- WCML sync changed four original gallery orders, rewrote price rows for five original products and changed the Spanish Bordeaux price lookup maximum. Only the affected records were restored from the private pre-change backup. [Original fingerprints](../outputs/korean-pilot-20261213/parity/wpml-before.json) and [final checks](../outputs/korean-pilot-20261213/parity/final-verified.json) distinguish the expected language and staging code changes from the protected data. Compare again after any further synchronization.

## Korean variation checks on 13 December 2026

The [staging-only plugin](../outputs/korean-pilot-20261213/parity/cc-staging-product-variations.php) checks the staging environment, site path, host, database, language and WPML product mapping. On Korean Smooth-Spin only, it raises WooCommerce’s inline variation limit from 30 to 32. This lets the native form resolve all options without a lookup that private staging blocks. If the product grows beyond 32 variants, revisit the limit and retest. The store displays US$30–95 at its existing zero-decimal setting. Stored prices remain US$29.99–94.99.

The custom variation fields feature is off. Its script still looked for missing settings whenever WooCommerce found a variation. The fix skips that specific script on the four Korean forms while the feature is off. It leaves the native variation script, plugin settings, pricing and WPML data intact. If custom fields are enabled in future, verify their initialization and pricing again.

- [Chrome results](../outputs/korean-pilot-20261213/parity/pricing/full.json) cover all 32 Smooth-Spin, 12 Ballerina, 2 Carousel and 6 Bordeaux selections at 390 and 1440 px. All 104 selections and 16 resets passed with no page errors or variation requests. No cart submissions, checkout or payments were tested.
- [Comparison results](../outputs/korean-pilot-20261213/parity/pricing/summary.json) cover 31 existing pages, 13 browser comparisons in the other five languages and 192 Smooth-Spin records across the six languages. Existing language relationships, menus, templates, products and prices matched the pre-change checks. English, Traditional Chinese, Spanish, French and Japanese retain their original staging behavior, including blocked Smooth-Spin lookups and the existing custom fields error where observed.
- The private DSH folder `~/private/cc-homepage-stage/variation-check-20261213/` holds the original file checksums, plugin backup and a copy of the installed file. To roll back this change alone, verify the staging host and file hash against the comparison results, then move only `wp-content/mu-plugins/cc-staging-product-variations.php` into that private folder under a new name. Retest before making any further changes. Keep this staging-specific file out of production.

## Staging operations

The restricted DSH folder for this change is ~/private/cc-homepage-stage/native-ko-20261213/. It holds baseline.sql.gz, the original shared loader and CTA source, and the retired standalone loader. Keep these private. Use a fresh backup and verify the staging hostname, database, WPML translation groups and file hashes before further changes. Preserve unrelated edits. Any production launch requires separate approval and production-specific WPML IDs.
