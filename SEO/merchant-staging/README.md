# Merchant listings staging check

Installed on homepage-stage.crystocraft.com only. The plugin checks the environment and exact home URL. The staging server ran WooCommerce 11.3.2 and production ran 11.4.1. No production change, feed submission or Search Console validation request was made.

## Behaviour

- The frontend uses WooCommerce’s native Product markup, retaining the theme's brand fallback. Fully specified variations use native Offer selection. For small variable products with explicit combinations the parent lists direct offers. Large or ambiguous products keep native behaviour. Store category labels are omitted from Product markup. No GTIN is generated.
- Regular offers use the product or variation publication timestamp for validFrom. Scheduled sales use their recorded start. Undated sales do not get a made-up date.
- USD uses two decimal places including totals. The USD variation price cache has a separate key. No product price or database currency setting was edited.
- The single product footer emits JSON-safe query separators. Check both colour and engraving on the selected offer URL.
- Only complete shipping entries are retained. Staging has no configured methods. The live Google integration tables contained 94 manual rates and no delivery times. Obtain approved handling and transit ranges and check rates by destination, method, order value and currency before adding shipping promises.

## Verification

The local evidence folder is outputs/dec19/merchant. Server-side WordPress checks covered 74 cases including eight Bordeaux parents, 48 selected variants, eight Smooth-Spin parents, five simple products and five unpriced listings. The 48 USD checkout review renders used isolated carts with one item each. HKD, GBP and EUR cart results matched the previous outputs. No orders or payment transactions were submitted. The full Bordeaux WPML and product scan remained identical, including hidden Simplified Chinese. Shipping fixtures tested complete, incomplete and currency-mismatched entries.

The private preview was tested via WP-CLI. Before any production rollout, check authenticated browser behaviour and the target WooCommerce version, compare pricing with Merchant Center and confirm destination-specific shipping. Use Google's Rich Results Test on rendered source and check the actual Search Console examples. The exact reported category URL was unavailable. The staging plugin is intentionally host-bound.

## Rollback

Remove only the staging mu-plugin cc-merchant-stage.php after confirming the installed checksum matches this file. The original theme and variant plugin remain in place. No persistent WooCommerce or WPML settings require restoration.

## Follow-up on returns, shipping and SKUs, 19 December 2026

The original staging check above predates the separate initial production release in ../merchant-live. The additional cc-merchant-policy-stage.php is installed only on homepage-stage, alongside the original plugin. To undo just this follow-up move the added file outside the staging web root after checking its checksum.

- Search Console showed 638 missing policies, 622 missing shipping details and 8 invalid SKUs. The SKU examples map to product families 2063, 10794 and 29174. Omit whitespace-bearing SKUs in schema only. Keep actual variation codes and WooCommerce identifiers intact.
- The verified Google HK policy has no general returns. The website separately allows confirmed defect replacements reported within 30 days. Do not extend the HK policy to other markets without confirmation.
- Staging lacks delivery zones. This test mirrors verified HK single-item USD Local CourierPost quotes with exclusive weight ceilings and the USD 100 free shipping threshold. Handling 3–7 and transit 10–20 business days come from the HK Merchant Center policy. Exclude backorders, unavailable items, unknown weights and unverified currency rates.
- Before release replace the snapshot with a maintained rate source, verify currency conversion and threshold against checkout and reconcile the different Merchant Center HK table. The ship-from entry showing Hong Kong with a US country code also needs review. No Merchant Center changes or Google validation requests for these issues.
- Evidence in outputs/dec19/merchant includes verify2.py, ptest, pflag, pout, pcheckout and prior2/pend. 389 in-stock offer cases had both fields, 357 verified again in serialized footer output. 17 invalid SKU occurrences omitted. All 48 isolated checkout reviews and the Bordeaux WPML snapshot matched baseline. Examples include repeated selected variations, not distinct URLs. Staging differs from production. HTTP preview returned 401 so server-side WordPress rendering was used.

## Updated policy test after Merchant Center reconciliation

This supersedes the Hong Kong shipping prototype. Install cc-merchant-links.php from ../merchant-live separately for SKU cleanup. Staging uses cc-merchant-policy-stage.php and its SHA-256 verified cc-quotes JSON file. This is a single-item USD snapshot from sync/saved.json. Rebuild from verified shipping settings after changes to checkout rates, conversion, coverage or delivery estimates. No automatic rate refresh. Do not publish unverified international returns. Only HK has the confirmed no-general-returns policy. Bahrain has no shipping entry.

Staging matched 1,689 checkout comparisons. Identical charges share destinations and repeated sets use JSON-LD references. Expanding the serialized results reproduced all 33,201 destination entries across 357 offer cases in eight languages. The largest sampled minified graph fell from 1,221,015 to 141,610 bytes. This is server-side verification. Test Google parsing of shared references and page size before a production rollout. WPML snapshots and 48 isolated checkout controls matched. Private evidence and generator under outputs/dec19/merchant/policy2 (build.py then compact.py), rateqa.json and compact*.json. Previous policy plugin backed up in outputs/dec19/merchant/cc-merchant-policy-stage.php.
