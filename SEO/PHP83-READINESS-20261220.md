# Crystocraft PHP 8.3 and plugin audit · 20 December 2026

**Proceed with an isolated rehearsal. Hold the live PHP switch.** No plugin or hosting settings changed. [Plugin inventory](PHP83-PLUGINS-20261220.csv) and [prior OPcache measurements](PERFORMANCE-20261220.md).

## What passed

- Production WP-CLI on PHP 8.1.34 and 8.3.37 loaded the same 39 active plugins. All eight Smooth-Spin permalinks and 256 variation records matched across PHP versions, including attributes, matched variation IDs, USD prices, stock and SKUs. No missing CLI extensions compared with 8.1. PHP 8.3 syntax checks passed on 54 top-level must-use plugin and child-theme PHP files.
- Anonymous storefront reads on live and protected staging passed for English, Traditional Chinese, Japanese, Spanish, French, Korean, Russian and German. Each page contained the variation form and the correct eight hreflang targets. Simplified Chinese stayed hidden. All 32 structured offers per language matched across sites on SKU, currency, price, availability and option query. This covers one variable product family.
- Staging PHP 8.3 CLI matched the prior staging baseline for 512 variation checks and 32 simulated order-review totals in USD and HKD. No payment, order, webhook, customer email or live cart test.
- [WPML](https://wpml.org/changelog/2024/07/wpml-4-6-12-full-compatibility-with-wordpress-6-6-and-php-8-3/), [WooCommerce](https://developer.woocommerce.com/2026/10/21/php-security-release/) and [Elementor](https://elementor.com/help/requirements/) support PHP 8.3. Check [WPML stack requirements](https://wpml.org/home/minimum-requirements) on the target web pool.

## Live dependencies

Scanned 3,639 published records including 2,288 nonempty Elementor layouts, plus 313 nonpublic records across products, articles, pages, templates, blocks and snippets. Excludes revisions, orders, attachments and arbitrary third-party metadata. A saved reference may belong to an inactive layout.

- Keep Timeline. About Us uses timeline-widget-addon in all eight languages.
- Keep Essential Addons. Data Table appears on the stainless steel ice ball product in eight public languages and hidden Simplified Chinese. Advanced Data Table appears on three Trade Shows pages and two published templates, plus seven nonpublic records. Eight Home layouts have wrapper links enabled. Preserve masking and text settings until visually checked. Smooth-Spin loads general EA CSS and JS on all eight live pages. The scoped staging trial omits them only on clean guest requests.
- Of 51 saved EA switches, 28 were enabled. The following 26 had no direct widget matches. Test in small groups on staging, including editor previews, reusable templates and responsive views. Do not disable the whole plugin.

fancy-text, creative-btn, count-down, team-members, testimonials, info-box, flip-box, call-to-action, dual-header, filter-gallery, image-accordion, content-ticker, tooltip, adv-accordion, adv-tabs, progress-bar, feature-list, sticky-video, event-calendar, embedpress, crowdfundly-organization, crowdfundly-all-campaign, crowdfundly-single-campaign, woocommerce-review, career-page, simple-menu

## Jetpack

Connected. 16 runtime modules from 18 stored names. Lazy Images and Enhanced Distribution appear only in storage. Keep Boost critical CSS and lazy images active. Boost image CDN is off. Jetpack photon-cdn is a separate runtime flag. Stats and WooCommerce Analytics scripts appeared on all eight sampled live pages.

No matching Jetpack subscription widget, signup shortcode or block found. Eight Contact pages use Elementor forms. The sole generic Jetpack content match was lazy-image markup on a hidden Chinese product. Check subscribers and publishing emails before disabling Subscriptions. Check owner use of Blaze, AI, Monetize, Notes and SEO Dashboard. Preserve JSON API, account protection, Protect, monitoring, activity log, backup and Protect Dashboard. Module flags do not verify backup or restore capability.

## Remaining release checks

Only 13 of 39 ordinary live plugins have identical active versions on staging. Five differ, including WooCommerce 11.4.1 versus 11.3.2 and WooCommerce Multilingual 5.9.3 versus 5.9.2. Twenty-one are live-only, including Jetpack, Boost, PayPal, WooPayments and multistore integrations. Only 20 of 53 live must-use plugin entries had matching filenames and hashes on staging.

Site php.ini memory limits are 512M live and 3000M staging. CLI reported unlimited memory despite a 512M startup argument. CLI peaks were 397 MiB on 8.1 and 387 MiB on 8.3. These do not establish web worker headroom. Verify effective FPM limits and logs under the live configuration.

Rehearse the exact versions under PHP 8.3 FPM on an isolated copy with outbound production services blocked, safe staging guards retained, payment sandbox credentials and live-equivalent limits. Check all eight language switches, variation and engraving controls, currency changes, shipping, checkout and sandbox payment callbacks. Verify multistore sync using isolated endpoints only. Confirm a restorable backup and PHP rollback before changing production. Keep plugin pruning separate from the PHP change.
