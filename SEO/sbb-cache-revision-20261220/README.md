# Stop Bad Bots immediate refresh test · 20 December 2026

**The [earlier stale-rule failure](../STOP-BAD-BOTS-CACHE-20261220.md) was corrected in the isolated staging prototype.** The first lookup after a direct database insert blocked the newly listed referrer on PHP 8.3.37 and 8.1.34, without manual cache clearing or waiting for expiry. No serving site has the cache installed.

## How changes are detected

The [fixture SQL](fixture-triggers.sql.example) creates separate synthetic tables. Each list has an InnoDB revision row. Insert, delete and relevant update triggers change the revision and its unique token inside the writer's transaction. A rollback cannot reuse the same token for a later change. Updates to the blocked counter alone leave the revision unchanged.

The [PHP reader](RevisionCache.php) checks the current revision, trigger metadata and source presence before using a private cached file. A miss reloads from MySQL and rechecks the revision before writing the file. A changed revision during refill prevents publication of the old rows. Missing metadata, disabled autocommit, a missing trigger, corruption or expiry cause a database read. The five-minute age limit is secondary. The plugin still evaluates requests individually.

The tests used a private command-line WordPress bootstrap on homepage staging, the archived Stop Bad Bots 11.90, WPML 5.4.2 and WooCommerce 11.4.1. Only the two enabled-rule lookups were redirected to isolated tables with 5,245 enabled agents and 8,433 enabled referrers. Test IP and allowlist data were synthetic. No customer traffic, live rules or production orders were used.

## Measurements

| Two-list evaluation | Uncached | Warm revision cache |
|---|---:|---:|
| PHP 8.3 median | 11.159 ms | 7.661 ms |
| PHP 8.1 median | 10.806 ms | 8.113 ms |
| Full rule rows returned | 13,678 | 0 |
| Revision lookups | 0 | 2 |
| Total sampled checkout startup queries including direct probes | 186 | 186 |
| MySQL session read-next scan counter increase | 13,683 | 0 |
| MySQL session bytes sent, approximately | 352,026 | 1,963 |

Each runtime used eight instrumented pairs and 16 timed pairs with alternating order. All 16 warm-cache timings improved in each runtime. A cold fill required six queries across both lists, including four revision checks. Loading and saving the two cold lists took 28.88 ms on 8.3 and 25.60 ms on 8.1. The revision checks added indexed reads. Session bytes include measurement overhead. Per-statement server timing was unavailable to the staging account. No account-wide CPU, daily MySQL minutes or 503 improvement is inferred.

## Verification

- Both runtimes passed 21 change checks each, including a separate database writer, direct insert and delete, rename, counter changes, commit, rollback, a write during refill and a missing revision row. The ordinary edit and recovery suite also passed, including disabled and restored entries, damaged files and expiry.
- On 8.3, removing an update trigger caused immediate fallback. Disabling and re-enabling the rule were both observed. Recreating the trigger refreshed the file. Truncating the synthetic referrer table cleared the decision on the next lookup. This separate check matters because [MySQL TRUNCATE skips delete triggers](https://dev.mysql.com/doc/refman/8.4/en/create-trigger.html).
- All eight localized checkout paths on 8.3 returned 200 with the expected WPML language for ordinary visitors. Blocked user agents, IPs and referrers returned 403 in all 24 cases. Allowlisted visitors, disabled rules, a benign test crawler and absent referrers matched the uncached behavior on both runtimes. Log writes were intercepted.
- English, Traditional Chinese, Spanish, French, Japanese, Korean, German and Russian matched with caching off and on. Simplified Chinese stayed hidden. Each runtime checked Smooth-Spin and Bordeaux product translation round trips, localized cart and checkout pages, 608 USD/HKD variation comparisons and 128 checkout reviews. Prices, options, stock, purchasability, totals and payment section rendering matched. No browser transactions or external payment calls were made.

## Rollout boundary

The staging fixtures, triggers and private lab were removed. The original staging rule tables remained empty and no database drop-in was installed. The PHP and SQL files here are staging examples, not an installation package. Before production use, test an integration with the installed plugin's real admin and import paths on a private copy, including plugin upgrades and representative concurrent traffic. Monitor trigger health and ensure a failed or removed revision table cannot interrupt rule writes. Recheck the hosting database cost under load.

[Paired timings](before-after.csv) · [PHP 8.3 shop checks](flows-php83.cli.csv) · [PHP 8.1 shop checks](flows-php81.cli.csv) · [Change and routing evidence](checks.json)

The change-test arrays record the block decision and cache-hit flag, followed by rule count where available. Path arrays record the request path, HTTP status and detected language. Early blocks occur before WPML chooses the language.
