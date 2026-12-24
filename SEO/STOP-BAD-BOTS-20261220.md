# Stop Bad Bots visitor log · 20 December 2026

Applied to www only after the [staging rehearsal](MULTISTORE-DEACTIVATION-20261220.md). Stop Bad Bots 11.90 stays active. The live visitor log ID is now BIGINT UNSIGNED with its existing primary key and auto-increment behavior. [The WordPress guard](cc-sbb-visitor-id.php) is installed as wp-content/mu-plugins/cc-sbb-visitor-id.php. It applies only to the www production path and prevents the known migration and dbDelta definitions from narrowing the ID again. No change to the vendor plugin, blocking rules, log retention, PHP handler or other sites.

## Recovery copy and validation

- Private host directory `~/private/cc-www-sbb-log-20261220/` holds the compressed table dump, original schema, plugin archive, checksums, verification script and comparison results. Keep the visitor records private. Checksums passed before and after deployment.
- Restored 109,882 backed-up rows into a session-only temporary table based on the original schema. Rehearsed widening in 1.75 seconds. Counts, ID totals and aggregate row checksum matched. A separate staging run with the full plugin and blocked writes and network access matched the earlier 128 checkout reviews. The isolated runtime was removed.
- Live DDL took 3.98 seconds with a shared lock. All 109,907 rows through ID 7,703,831 matched immediately afterward by count, ID range, sum and aggregate row checksum. Schema comparison matched apart from the ID type and advancing counter. All five indexes remained in place.
- Both migration statements, the schema creation filter and three unrelated SQL controls passed in the live WordPress runtime without executing a migration. Observed 13 new unique log IDs through 7,703,844. Boundary inserts above 8,388,607 were tested on staging only.
- All eight WPML product, cart and checkout mappings and 256 Smooth-Spin variations matched the prior live snapshot. English guest checkout reached WooPayments and the same USD 77.08 total. No order or payment submitted. The existing WP-CLI memory limit notice persisted.

## Maintenance

Recheck the migration statements and log ID type after Stop Bad Bots changes its installer. If the guard causes a regression, move only that guard outside mu-plugins and verify the site and continued logging. Leave the wider ID in place unless a separately planned reversal is necessary. Never narrow the column when any ID or the counter exceeds the old range. Preserve new records before any recovery. The table snapshot predates subsequent visits.
