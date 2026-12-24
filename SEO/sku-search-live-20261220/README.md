# Live SKU search and language dropdown

20 December 2026, Hong Kong time. [Live checks](verification.csv) · [Staging comparison](../sku-search-staging-20261220/README.md) · [Earlier menu work](../menu-live-20261220/README.md)

## Changes

WordPress loads these two separate files from wp-content/mu-plugins. No activation or database migration is needed. Both passed PHP 8.1 and 8.3 syntax checks. The live PHP version at verification was 8.1.34.

- [SKU lookup reuse](cc-sku-request.php) went live at 21:58 HKT. For an anonymous storefront search, reuse the same product and variation parent IDs within that request and language. Each WordPress query retains its own ordering, filters and pagination. No sharing between visitors. The original callback remains in place if the reviewed callback file or hook position changes. Admin, logged-in, AJAX and checkout requests use the usual path.
- [Search language links](cc-search-languages.php) went live at 22:01 HKT. The existing header treats a language root as a fallback homepage, even with a search query. On search result pages only, the extra filter adds missing Korean, Russian and German links supplied by WPML with the same search term. It excludes the current language and leaves product translation safeguards intact. Simplified Chinese stays hidden.

## Evidence

In 13 private live comparisons, the original code made 222 SKU lookup queries and the candidate made 28, a reduction of 87.4%. This measures the two SKU lookups repeated by the search plugin. It does not measure overall MySQL use or a sitewide speed improvement. Only the private comparisons ran with counting enabled.

The public searches covered UC022-C14-RENG in all eight languages and five extra cases in English. Compared 48 result cards across those 13 pages for order, text and URLs. Checked variation parameters against WooCommerce, the seven other languages in each dropdown and all eight WPML alternates. All eight public Bordeaux links opened the matching localized product and preselected the correct colour and engraving. The selected SKU was in stock at US$75.99. Chrome checks replayed captured HTML and local header assets at 390 and 1440 pixels, including the English no-results page. These checks do not measure real-device speed.

After the SKU change, each of eight isolated guest sessions added an in-stock Smooth-Spin variation, checked the cart, billing fields, order review, WooPayments and the order button, then removed the item and confirmed an empty cart. The total matched the previous US$77.08 test in every language. No payment or order was submitted. Snapshots before, after SKU activation and after both releases matched for the checked plugin versions, language configuration, product URLs, stock, prices and variation data for 256 Smooth-Spin and 48 Bordeaux variation records across translations.

## Recovery

The host directories ~/private/cc-sku-live-20261220 and ~/private/cc-search-langs-live-20261220 each contain existing.tar, backup.sha and a record that the destination did not exist. Both archives passed checksum and file comparisons. These are scoped file backups. No core, vendor or original header files were changed.

To reverse both releases, check the production host and path, verify the hashes below and move the matching dropdown file, then the matching SKU file, outside the web root. Either can be disabled independently. Repeat the public tests. No database restoration is required.

- cc-search-languages.php `e7e2e3e91eac66df48f376910c6570824ab3f5ac333a2f02528fec77681daced`
- cc-sku-request.php `a6651d5369b4d3947682e0974e85ede454d39af5aefa44dca52feffe593a530a`
