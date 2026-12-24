# Stop Bad Bots admin and import integration · 20 December 2026

**Hold live deployment.** The [revision cache](../sbb-cache-revision-20261220/README.md) refreshed immediately after successful edits. Two additional defects reproduced in the vendor code with caching both on and off. A third fault affected writes when the cache revision table was missing. The isolated trial corrections passed the specific regression tests below. They have not been installed on the serving sites.

## Test environment

The archived Stop Bad Bots 11.90 files matched www before testing. A private command-line bootstrap on homepage staging ran the plugin with WPML 5.4.2, WooCommerce 11.4.1 and staging safeguards. Only the test copies of the three bot rule tables and their revision table accepted plugin writes. External requests, persistent WordPress changes, order creation and payment submission were blocked. This exercises PHP callbacks directly. It does not verify a signed-in browser, remote feed delivery or a payment transaction.

The initial PHP 8.3 import exposed a WPML lookup error when the test harness changed the global table prefix. That run was discarded. Routing was narrowed to the three plugin tables, and the import was repeated from empty tables on PHP 8.1.34 with the original WordPress prefix. The remaining checks ran on PHP 8.1.34 and 8.3.37.

## Results

- The three native settings handlers added one test rule each. The registered import callback verified its nonce and imported 5,170 agent, 3,515 IP and 8,433 referrer rules from the bundled files. Total rows with the three manual entries were 17,121. The first checks recognized imported rules. A second PHP process admitted ordinary traffic and blocked all three manual examples during the import.
- The actual admin list classes disabled and re-enabled agent, IP and referrer rules. The first lookup after each edit matched the database. Agent and referrer counter updates did not invalidate the lists. IP checks still used the database.
- Median elapsed time for both list checks fell from 12.249 to 8.840 ms on PHP 8.1 and from 11.331 to 8.630 ms on PHP 8.3 over 16 paired trials each. A synthetic benchmark name matched the bundled Labs rule. Timing used the same ordinary visitor string as the admitted control. In eight instrumented pairs per runtime, full-list rows fell from 13,605 to zero on hits and session read-next scan increments from 13,607 to zero. Two revision queries replaced two list queries. Sampled checkout startup remained at 187 queries. This does not measure hosting CPU minutes, page load time or 503 rates.
- English, Traditional Chinese, Spanish, French, Japanese, Korean, Russian and German passed. Simplified Chinese remained hidden. Both before and after the vendor trials, per runtime, all eight ordinary checkout paths returned 200 in the expected language and 24 blocked examples returned 403. Two list reloads during the second run gave the same results as warm repeats in Japanese and Korean. Smooth-Spin and Bordeaux mappings, localized cart and checkout destinations, 608 USD/HKD variation comparisons and 128 checkout reviews per runtime matched. See [PHP 8.1](flows-php81.cli.csv) and [PHP 8.3](flows-php83.cli.csv).

## Release exceptions and trial corrections

1. **Network rule removal.** Production has network updates enabled. Local response fixtures drove the real network handlers in rolled-back transactions. Agent and IP additions and IP withdrawal worked. An agent withdrawal left the entry active because the vendor handler used an undefined variable, invalid SQL and the wrong column. The [isolated test diff](vendor-test.diff) removed only matching network-sourced agents, preserving a manual entry and another network rule. The sample is not a production patch. Confirm vendor support and ownership semantics before allowing real rule removal.
2. **Daily scanner.** A simulated Googlebot user agent with the scanner due reached an undefined WordPress checksum helper on both runtimes. The [helper-loading trial](scanner.php.example) allowed requests to complete with the scanner still registered. This test used a simulated identity and blocked outbound requests. It proves neither a genuine Googlebot failure on www nor a completed integrity scan. An unrelated synthetic crawler matched the vendor's crawl rule and was blocked equally with and without caching.
3. **Missing revision table.** While reads fell back correctly, the original triggers prevented saving a new rule during partial restoration. The [test triggers](recovery-test.sql.example) handled missing-table error 1146. The native admin handler then saved and immediately enforced new rules on both runtimes. Recreating metadata with fresh tokens restored caching. Bulk and network tests passed again. This recovery test followed the storefront matrix. Do not reuse stale revision tokens from a restore.

Use a maintained vendor correction or a separately reviewed compatibility change before a production rollout. Test the packaged integration and rollback on staging, including a due scanner, full import and all eight checkout paths with the final recovery triggers. Never install the private database harness as a WordPress drop-in.

## Evidence and cleanup

[Sanitized checks](verified.json) include the original network trial (`net2`), corrected trial (`net3`), recovery run (`netguard`), path results and timings in microseconds. Rule checks record the decision followed by a cache-hit flag. IP checks have no cache flag. [Reader](RevisionCache.php.example) and [fixture SQL](empty-test-tables.sql.example) are for isolated testing.

All four disposable tables, six triggers and the private host folder were removed. Original staging rule counts remained zero. The live vendor functions file retained SHA-256 `2c2397130d28b2c32b2e71a04bbe431645311f10cb4588c6a47542859e9214c0`.
