# Live Merchant listings update

Deployed cc-merchant-live.php as a standalone must-use plugin on www.crystocraft.com on 2026-12-19. SHA256 ee947b533fe4e5cc51d23fa83d012c5ed26f8436ceb730874b1202e1c07fd628. See ../merchant-staging for the original test and scope. WooCommerce 11.4.1 supplied the variation selector. No WPML rows or stored prices were edited.

Live isolated checkout reviews passed all 48 Bordeaux combinations across en, zh-hant, es, fr, ja, ko, ru and de. Single-item totals before shipping were USD 68.99 plain and USD 75.99 engraved. No order was placed. HKD, GBP and EUR controls were unchanged. After targeted cache refresh all eight public pages returned 200 with matching variant prices, offers, hreflang and switchers. Simplified Chinese remained hidden. Evidence in outputs/dec19/merchant.

Google Search Console confirmed Started for validFrom, identifier, shippingRate, deliveryTime and category. Recheck after Google recrawls. Separate warnings remain for missing return policy, missing shipping details and invalid SKU. Incomplete shipping markup is omitted until verified handling and transit estimates are available.

Rollback by moving only this added plugin outside the web root after verifying its checksum. Refresh affected product caches and rerun currency, schema and language checks. Rollback restores the previous USD rounding.

## Korean gift set and schema SKU follow-up

cc-merchant-links.php is a separate MU plugin on both sites. Draft 70482 remains unpublished. For the exact bare Korean gift set URL returning 404, issue a temporary 302 to the published Korean Smooth-Spin glass while the translation is held. Drop the dead ko alternate only. Retire this redirect and refresh affected caches when the gift set goes live. Invalid whitespace or control-character SKUs are omitted from WooCommerce Product and Offer schema only.

Verified the public redirect and target, 19 translated pages after targeted cache refresh, the selected engraved Ballerina code, unchanged WPML and product snapshots, and 48 unchanged checkout reviews. No Google validation initiated. Evidence under outputs/dec19/merchant includes initialgroup, aftergroup, viewcheck.log with recheck.log superseding early cached results, and livecart. Roll back by removing just the checksum-matched cc-merchant-links.php and refreshing affected page caches.

## Shipping and returns markup

Google's [Bordeaux code test](https://search.google.com/test/rich-results/result?id=MFfh03eBlyIvxfh0mL3Wqw) accepted the six offers. The [two-offer control](https://search.google.com/test/rich-results/result?id=fyOIx8pN-iDDplSz6LXvgw) resolved repeated references to the same four destinations and amounts. Optional expiry dates were omitted for open-ended prices.

The separate cc-merchant-policy-live.php plugin uses the verified cc-quotes-5e1cb04314c6.json snapshot. Single-item USD only for eligible in-stock products with known weights. Bahrain excluded. HK only for the verified no-general-returns policy. No change to checkout or customer terms. Refresh the snapshot after shipping, currency or carrier changes. This is not an automatic sync. See outputs/dec19/merchant/rollout for before, after, rateqa and checkout evidence. Roll back by removing only the new policy plugin after verifying SHA256 e25bec087fa1b968af0762d5ed4b371ef55f394b33bfb6a4add97a7d90f81f2d and refreshing product caches. Keep the existing price and language plugins.

On December 19, 2026, Google [crawled the live Bordeaux listing](https://search.google.com/test/rich-results/result/r%2Fmerchant-listings?id=ABdodq0jAn1zO-7ICjojoA). One valid Merchant item, six optional price expiry warnings and no missing shipping, return or SKU issues on the sample. Search Console confirmed Validation Started for hasMerchantReturnPolicy, shippingDetails and sku. The report showed 747, 666 and 10 items respectively before submission. Recheck after recrawl. Three out-of-stock example necklaces (9300, 9262, 65774) had HK return policy markup but no shipping offer. Do not claim shipping for unavailable products. Live checks passed on all eight public Bordeaux pages, 48 checkout controls and 1,689 rate comparisons. WPML snapshot unchanged.
