# WooMultistore retirement on www and visitor log rehearsal

20 December 2026 · [Initial review](PHP83-MULTISTORE-BOTS-20261220.md) · [Live guest checks](MULTISTORE-CHECKOUT-20261220.csv)

## Live store

A private server backup in `~/private/cc-www-multistore-20261220/` contains the compressed www database, selected options and both plugin directories. Verified 206 table definitions and the dump completion marker, gzip integrity, plugin archive comparison and checksums. No restore rehearsal.

Deactivated the WooMultistore WPML bridge first, then WooMultistore, via WordPress. Active plugins went from 39 to 37. No uninstall. No changes to cn, PHP, WPML settings or live bot protection. For rollback, reactivate WooMultistore before its bridge and rerun the guest checks. Avoid restoring the full snapshot over newer orders.

The English guest baseline and eight post-change guest sessions reached the same USD 77.08 total with a Smooth-Spin variation. All eight product language links matched WPML in each session. Simplified Chinese stayed hidden. Compared 32 variations per language before and after, including price, stock, SKU, attributes and variation matching. The test reached billing, order review, WooPayments markup and the order button, then requested cart item removal. No order, live transaction, PayPal window or order numbering test.

## Homepage staging only

Backed up the empty log in `~/private/cc-homepage-stage/log-limit-20261220/before.sql`. Changed only the log's auto-increment ID to BIGINT UNSIGNED and installed `mu-plugins/cc-sbb-visitor-id-stage.php` to preserve that type during the known Stop Bad Bots 11.90 migration and schema creation. The guard checks staging and the home URL. No vendor code edits. The full bot plugin is absent from the staging runtime.

Before and after installation, a disposable table accepted IDs 8388606 through 8388609, preserved its rows and indexes through the installed version's migration function and was removed. Unrelated test queries were unchanged. Staging PHP 8.3.37 matched its prior USD and HKD results for 512 variation checks and 128 checkout reviews across eight languages, with external calls and orders still restricted. To revert on staging, remove only the staging guard and restore the previous column definition after checking ID range and counter.

Live log still uses signed MEDIUMINT. Max ID observed 7702282 of 8388607. Before any live rollout, verify a vendor fix or test the full plugin in isolation, back up the current table and plan for table locking. Recheck migration behavior on plugin updates.
