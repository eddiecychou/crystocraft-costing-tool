# Merchant Center language rollout · 16 December 2026

The Google for WooCommerce 3.13.0 primary market omitted de, ru and ko. Action Scheduler also logged item lookup failures and temporary job stops. Variable parents are excluded by the plugin's own sync-ready query. A language mismatch can separately prevent creation of product inputs. A pending parent count is therefore a poor measure of actual offers. Use the processed Merchant API inventory by language, label and offer ID.

## Changes

- Confirmed three Crystal Rose pilots in the Merchant API with matching storefront USD 54, in stock and correct language links. Google reported both free listing and Shopping ad approvals.
- Added de, ru and ko to the existing primary market language list through the WooCommerce Google integration's options service. Preserved existing language codes including zh-hant and zh. Avoided triggering a full catalogue resync. No changes to currencies, targeting, shipping, ad campaigns, WPML relationships or product prices.
- Added Google-only exclusions on 313 translated products with no price, source exclusions, payment-only purpose or a stock hold, then 18 more whose variations were all non-purchasable. Revisit those exclusions if availability changes. Existing visibility outside the three languages passed a before/after checksum.
- Submitted scoped offers through the integration's native ProductSyncer. Required published WPML pairs, eligible English equivalents, positive matching prices, stock, purchasability, localized product URL, feed image and corresponding WooCommerce option. Used the site's current zero-decimal USD display. The underlying price can differ from the shopper-facing rounded price. No checkout or order was submitted.
- Smooth-Spin loads variations dynamically. Checked 96 variation records in WooCommerce and six low/high selections in Chrome across the three languages. Prices were USD 30 and 95, with purchase controls enabled.
- Kept out unverified offers, including variations without a published matching parent. The English eligibility check limits this run to established offers. Approval counts require at least one approved country for each reported destination. They do not establish impressions, ad spend or sales.

## Search Console

The 11 December page report predates all three launches. Submitted pages had about 2.37K indexed and 88 excluded, including one old Spanish article URL whose redirect reached the intended article. The 14 December report grouped 1,709 URLs per device with slow Largest Contentful Paint. Mobile groups were 954 URLs at 5.9 seconds, 492 at 6.6 seconds and 263 at 5.0 seconds. Desktop had one group at 5.0 seconds. The 715 video exclusions concerned pages whose primary purpose was not video viewing.

Live URL Inspection found all three homepages, three Smooth-Spin URLs and the KO/RU Crystal Rose indexed with matching canonicals. The DE Crystal Rose was unknown to Google Search at inspection. Merchant Center had approved it separately. Some requests returned HTTP 503 with PHP-FPM backend or process capacity errors. Reduced the verification traffic to a single outstanding product request and retried. Check hosting capacity before a new large crawl.

## Verification

All four live Yoast product sitemaps were downloaded successfully after retries. The German Crystal Rose is in product-sitemap3.xml. All tested variation routes appeared in the product sitemaps. Search Console's historical Spanish 404 now redirects from /blog/como-hacer-una-caja-de-rosas-eterna/ to /es/blog/como-hacer-una-caja-de-rosas-eternas/ and returned HTTP 200.

WooCommerce readback showed 2,348 synced offer IDs across 625 distinct landing URLs. The three language inventories retained the same price metadata, stock status and English WPML IDs. Existing feed settings excluding the language additions passed their checksum. Google channel exclusions totalled 331. The final 30-minute scheduler check showed zero failed update_products/process_item jobs. This scoped sync does not prove that every later scheduled edit will succeed.

For the next language, check the live Google for WooCommerce primary market language list, preserve exclusions and test the actual Merchant API payload on one retail SKU. Check WPML URLs, currency, stock, prices and processed destination approvals. Check simple product IDs and individual variation IDs. Keep the failure threshold unchanged. Record the previous language list before editing it. The language list before this run was en, es, fr, ja, zh-hant, zh. Avoid deleting active data sources or broadly re-enqueueing all markets.

## Final Merchant API readback

[Offer register](MERCHANT-LANGUAGES-20261216.csv) covers German 810, Russian 806 and Korean 732. All 2,348 new offers had at least one approved country for both Shopping ads and free listings. The paginated read returned 6,553 records, including all 4,206 original keys. A direct product read then confirmed the remaining German offer gla_79904, bringing verified coverage to 6,554. Matched language, decoded URL, stock and USD price on all new entries. No price, stock or English WPML ID changes in the product inventory comparison.

Issue codes in this readback included 77 pending attribute reviews, 42 identity and belief restrictions, 20 high-resolution image warnings and 15 unit pricing measure warnings. Some restrictions concern separate Demand Gen placements. Do not treat approval as a guarantee for every country or placement.
