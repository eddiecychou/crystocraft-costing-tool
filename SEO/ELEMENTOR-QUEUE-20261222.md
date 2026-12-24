# Elementor queue investigation and staging rehearsal

22 December 2026, Hong Kong time. Related [publishing pause](PUBLISHING-LOAD-20261222.md). No live edits or publishing. The Workbench pause remains active.

## Finding

Live had eight identical Elementor core entries and one Elementor Pro entry. Each was a serialized array containing only the plugin's own Upgrades class and the _on_each_version method. No iteration counters, version-specific migrations, WPML jobs or WooCommerce jobs were present in those nine rows. The installed and saved versions were 4.4.4 for both plugins. The last probe still counted nine queued rows with two active PHP workers, zero waiting requests and no concurrent attachment queries. Pending records alone do not show active work.

Core logged a finished callback and completion of 4.4.3 to 4.4.4 at 12:09:30. The install history recorded 4.4.4 at 12:09:48. The same upgrade logged another queue event at 12:09:50. The installed code checks queue state before a potentially slow cache clear and inserts the batch afterwards. Multiple requests getting through that check before the first insert could explain the identical records. This is a likely explanation, not proof of which requests raced or of the cause of the 503s.

Once versions match, the manager skips normal upgrade recovery. We found neither a process lock nor the updater health-check events in the live cron snapshot. The Pro install history records 4.4.4, although no matching Pro completion message remained in the log. Its callback only deletes cached remote information. The exact Pro delete predicate matched zero records. The core cache predicate also matched zero. Core tracking was on and replay could recalculate document usage, touch metadata and flush caches. Full updater completion also clears generated files. Avoid replaying the nine tasks or running a blanket cache purge.

## Staging verification

Homepage staging was already clear. It ran 4.4.3 with usage tracking off. The six compared PHP files for the core and Pro upgrade managers, callback implementations and shared background processing matched live byte for byte. Both sites use MyISAM for options. A transaction alone cannot undo these changes.

In a staging-only database connection, a temporary copy of the options schema was populated with nine reconstructed records matching the checked callback bytes, original numeric IDs and autoload settings, with synthetic key suffixes. Seven unrelated control records were included. Native is_running detected both queues before cleanup, neither after and both after restoration. Three invalid manifests were refused. Only the nine exact rows were removed. Restoration matched byte for byte. The temporary table was dropped. We did not run the callbacks, change plugin settings or remove any persistent queue records.

Checksums of translation mappings, product lookup data, selected settings, page and product content, and the generated CSS file inventory were unchanged. Bordeaux product 49106 and translations passed 64 WPML mapping checks, 48 variation checks and 96 checkout review comparisons in USD and HKD across English, Traditional Chinese, Spanish, French, Japanese, Korean, German and Russian. Simplified Chinese remained hidden. The checkout test used cloned carts and rendered order reviews only. No payments or orders. Existing staging Yoast OAuth warnings appeared on WP-CLI startup.

## Proposed live procedure, subject to separate approval

1. Keep the publishing pause. Choose a quiet interval with automatic updates and editing inactive. Check load independently of the known queue hold. Stop if the pool is busy, the code or versions changed, a process lock or retry appeared, or the queue differs.
2. Recheck both cache predicates, temporary storage and retained completion evidence. Verify the exact nine current IDs, complete keys, serialized values and autoload fields. Capture a private restorable backup of the exact rows before removal. Do not use synthetic keys for recovery.
3. Remove only the verified records with exact comparisons and check the affected count. Avoid broad prefix deletion, running upgrades, changing versions or flushing all caches. If anything drifts, stop and reconcile before restoring any missing backed-up records. Never overwrite fresh work.
4. Read back native queue status and the independent DSH probe. Repeat language and checkout checks and watch for reappearance and 5xx. Keep publishing paused pending review.

Local evidence is under outputs/jetpack-check-20261222/elementor. Run python3 -B verify.py there to verify the saved results. The rehearsal script requires staging and a temporary table. It is not a live cleanup tool.
