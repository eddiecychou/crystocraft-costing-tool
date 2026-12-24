# PHP 8.3 staging rehearsal · 20 December 2026

**Passed through payment section rendering. Hold the production upgrade.** [Checkout evidence](PHP83-CHECKOUT-20261220.csv) · [Original plugin audit](PHP83-READINESS-20261220.md)

## Staging changes

The private homepage-stage database is separate from production. Before changes, verified the compressed SQL dump, plugin backup and original php.ini checksums. Verified the previous plugin directories against their archive before compacting the temporary copies. The rollback folder is ~/private/cc-homepage-stage/php83-rehearsal-20261220 on the host. Database restoration has not been tested.

- Matched all 18 shared active plugin versions by updating WooCommerce, WooCommerce Multilingual, Essential Addons, Yoast and ACF. WooCommerce ran three database updates to 11.4.1. Disabled the staging-only cc20-boot shortcut so guest Smooth-Spin requests load both Elementor extensions during the rehearsal. The previous shortcut is in prior/cc20-boot.php in the rollback folder.
- Restored missing Korean staging checkout and cart using public live Elementor layouts and native WPML groups. Staging IDs 71448 and 71450 respectively. All eight localized cart and checkout paths match live after host substitution. Simplified Chinese remains hidden.
- Set staging php.ini memory_limit to 512M, then reloaded only homepage-stage FPM. Initial worker reads showed 3000M and were excluded. All 16 final reads showed PHP 8.3.37, 512M request memory and 128 MiB OPcache. Peak PHP memory in this sample was 106 MiB.
- Disabled the 26 saved EA switches listed in the audit on staging only. The Elementor registry dropped 22 widgets. Four saved switches had no additional registered widget to remove. General EA JS and CSS still loaded on Smooth-Spin. There is no demonstrated speed gain from these switches alone.

## Verification

All 28 available staging pages in the comparison returned HTTP 200 with matching widget counts by type, form markers and table row counts. The set included eight homepages, five About Us pages, five ice ball products, three Trade Shows pages and seven Contact pages. No full visual or interactive comparison of every production page was performed.

All eight Smooth-Spin pages retained matching hreflang sets, variation forms and 32 offers each by SKU, currency, price, availability and option query. Thirty staged product translations retained product data, WPML IDs and offer counts. Serialized schema differed. The English Smooth-Spin sample gained image entries and dimension fields with WooCommerce 11.4.1. Its return policy markup still differs from production. Preserve the live policy and site-specific shipping settings.

The USD and HKD staging regression checks matched the earlier baseline for 512 variation checks and 128 simulated order reviews (32 Smooth-Spin and 96 Bordeaux). A temporary read-only staging fixture supplied a one-item guest cart independently to each PHP-FPM request. The cart and checkout in each language rendered matching USD 64.99 items and USD 77.08 totals. Billing, review, total, payment area and order button markup were present. The cart required payment and zero gateways were exposed. The fixture was removed. Order counts stayed at zero.

No checkout submission, payment authorization, gateway callback, persistent cart test, email or live order. No payment sandbox is available. The 21 live-only plugins remain outside staging, including PayPal, WooPayments, Jetpack and multistore. Custom plugins and content differ. Yoast CLI warnings about absent OAuth entries predate the test. Staging is unsuitable for wholesale promotion.

## OPcache

The control panel shows four of four maximum slots occupied by www, homepage-stage, b2b and cn. Newsletter-stage uses default. Both tested pools reported 128 MiB capacity and negligible free space. The displayed PHP memory limit is separate. No OPcache settings changed. The staging reload reset its counters, so a direct comparison of cumulative hit rates is inappropriate.
