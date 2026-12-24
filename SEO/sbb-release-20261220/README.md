# Stop Bad Bots cache release · 20 December 2026

Deployed to www at 12:18 UTC after a combined staging rehearsal. This supersedes the hold in the [admin and import trial](../sbb-admin-integration-20261220/README.md). Live PHP remained 8.1.34. Stop Bad Bots 11.90 stayed active. No edits to WPML, WooCommerce, payment settings, prices or other plugin settings.

## What changed

- [The MU plugin](cc-sbb-cache.php) caches the enabled user-agent and referrer lists in two private files. IP matching still queries MySQL. Each visitor is evaluated separately. A read checks the revision and trigger metadata first. Content edits change the revision immediately. Counters do not. Files expire after five minutes. If the file or revision cannot be verified, the lookup reads the list from the database.
- [The vendor patch](plugin.diff) redirects just two list lookups and corrects agent removal in the network updater. The corrected query can remove only an entry marked 9, the flag set by the network insertion code. The lookup falls back to the original SQL if the MU plugin is absent.
- The MU file also makes the WordPress checksum helper available before the daily scanner runs.
- [The deployed DDL](live.sql.example) adds two revision records and six triggers on the two rule tables. The triggers tolerate MySQL error 1146 if the revision table goes missing. Restore missing metadata with fresh epochs and verify all triggers before relying on caching again.

## Combined staging rehearsal

The [staging results](checks.json) cover the private homepage-stage WordPress bootstrap, with writes restricted to disposable bot data. The plugin was loaded from the backed-up production version. The same PHP files went to production. The trigger bodies matched after substituting the staging prefix. No test database drop-in was installed on a serving site.

- The native settings callbacks created three manual entries. The nonce-checked import callback added 17,118 bundled rules on PHP 8.1. A second PHP process checked ordinary and blocked visitors during the import. Admin activation and deactivation took effect on the next check. Changing only block counters left the cache current.
- Simulated feed responses drove the real network handlers on PHP 8.1 and 8.3, with and without caching. Adding and withdrawing agent and IP rules preserved a separate network rule and a manual rule. With revision storage removed, new admin entries still saved and blocked immediately.
- A simulated Googlebot visit reached the due scanner on both versions and returned 200. The checksum request was intercepted. No external scan or real crawler request was claimed. The tests exercised PHP handlers directly with outbound calls, mail, payments and order creation blocked.
- Rolled back the files and trigger changes on staging, checked the ordinary request and three blocking cases, then reinstalled and repeated edits. On PHP 8.1 and 8.3 the eight localized checkout paths per runtime returned 200 in the expected language and 403 in 24 blocked cases. Allowlist, disabled rule and no-referrer controls passed.
- Smooth-Spin and Bordeaux matched with caching on and off. Each runtime covered 608 USD and HKD variation comparisons and 128 checkout reviews. The full admin and import lab was removed. Zero disposable tables or triggers remained. The three original staging rule tables stayed empty.

## Live verification

[Production checks and storefront responses](live.json) include English, Traditional Chinese, Spanish, French, Japanese, Korean, German and Russian. Simplified Chinese remained hidden.

- Checked rule and option fingerprints before and after deployment. In each language, the production plugin detectors accepted an ordinary input and recognized existing agent, IP and referrer examples in a read-only CLI test. No blocked requests were sent to public endpoints. Both warm lists matched direct queries in order and content, with 5,245 agents and 8,433 referrers. The visitor log guard and wider ID remain in place.
- Before and after snapshots matched for active plugin versions, currency, WPML languages, product, cart and checkout URLs and 256 Smooth-Spin variations including price, stock, SKU, options and variation selection.
- Eight independent guest HTTP sessions each verified all eight product language links, added an in-stock variation, opened the cart and checkout, found WooPayments and a USD 77.08 total, removed the item and checked the cart was empty. No order or payment submitted. These checks do not establish a change in hosting CPU, MySQL minutes or 503 rates.

At 12:23:41 UTC both private cache files refreshed after their first five-minute expiry during a guest cart check. The cart returned 200. The repeat production detector run matched the initial results and reused both files with unchanged inode and modification time. Six triggers remained installed and the protection fingerprint matched. The maximum visitor log ID advanced from 7,706,896 to 7,706,957. The last 200 lines of the site error log contained no matches for the cache, revision table or patched functions file.

## Maintenance and recovery

The private server folder `~/private/cc-sbb-release-20261220/` holds the original functions file, plugin and MU archive, three-table rules dump, checksums, deployment checks and guarded undo script. From the verified production wp-content directory, review the installed hashes before running the private undo script. It restores only the matching vendor file, moves the matching MU file outside the site, drops the six new triggers and then the revision table. Preserve current rules, counters and log rows. Do not import the historical dump over newer activity. Recheck protection and guest checkout after any reversal.

Automatic plugin updates remain enabled. Check both list hooks and the withdrawal correction after an update. If the vendor has replaced the file, inspect the new code and rerun staging tests before adapting the patch. Never overwrite a newer version with this copy. Recheck the scanner helper and all triggers after a plugin update or database restore.

| File | SHA-256 |
| --- | --- |
| 11.90 functions.php before | 2c2397130d28b2c32b2e71a04bbe431645311f10cb4588c6a47542859e9214c0 |
| 11.90 functions.php installed | de88e3c66c2a975c64b73f3776e14ba14ab5a5bddff0be75a37f5d51018c9904 |
| cc-sbb-cache.php | faba1450ce728e157aef513aa8cec6dfd36132a0bcf0be8d21ec2405967c5532 |
| live.sql.example | 690337dbe06ebb8af07e3d1ab2decd540844df7d7bd9a5ec69c96aabe088fe8c |
