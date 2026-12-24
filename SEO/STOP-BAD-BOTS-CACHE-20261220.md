# Stop Bad Bots rule cache test · 20 December 2026

**Decision — keep caching disabled.** A newly blocked referrer could pass for up to five minutes when the database changed without notifying the cache. Both PHP versions reproduced this failure. No production changes were made.

## What was measured

Private command-line tests on homepage staging used Stop Bad Bots 11.90, WPML 5.4.2 and WooCommerce 11.4.1. The serving staging site had empty rule tables. Temporary MySQL tables copied their schema with synthetic entries matching the observed production counts, 5,245 enabled user agents out of 5,248 and 8,433 enabled referrers. The IP tests used a simulated response. The prototype cached only the two enabled lists in private files. The plugin still made each decision.

| Per request checking both lists | Uncached | Warm cache |
|---|---:|---:|
| Rule queries | 2 | 0 |
| Rule rows returned by MySQL | 13,678 | 0 |
| MySQL session Handler_read_rnd_next increase | 13,683 | 0 |
| Total queries at sampled checkout startup | 186 | 184 |
| PHP 8.3.37 median time for both checks | 15.627 ms | 6.151 ms |
| PHP 8.1.34 median time for both checks | 11.663 ms | 6.543 ms |

Each runtime had eight paired scan measurements and sixteen separate timed pairs in alternating order. Both checks together were faster on all 16 warm trials per runtime. The read counter includes scan termination. Median elapsed database fetch time was 14.418 ms on 8.3 and 10.425 ms on 8.1. A cold fill still ran both queries and took 28.223 ms and 20.830 ms respectively to load and store the lists. Requests without a referrer can skip the second check. Actual hosting MySQL minutes, concurrency, full-page speed and 503 rates were outside this test.

[Paired measurements in microseconds](STOP-BAD-BOTS-CACHE-20261220.csv) · Scan trials include verification overhead. Use the timing rows for elapsed time.

## Compatibility

English, Traditional Chinese, Spanish, French, Japanese, Korean, German and Russian passed. Simplified Chinese remained hidden.

- On each PHP version, cache-off and cache-on comparisons matched for Smooth-Spin and Bordeaux product IDs back to English, local product URLs, published cart and checkout destinations, 608 variation checks across USD and HKD, and 128 checkout reviews. Checks included options, price, stock, purchasability, cart totals and payment section rendering. External calls, order creation, persistent writes and payments were blocked. No transaction or browser session was tested.
- Separate PHP 8.3 simulations of the eight localized checkout paths returned 200 for all eight normal visits with the expected WPML language and 403 for all 24 blocked user-agent, IP and referrer tests. Across both runtimes, allowlisted agents and IPs, a synthetic benign crawler, disabled rules and absent referrers behaved as expected. Block logging was attempted with writes suppressed.
- Inserts, renames, deletions and enable/disable changes made through the test invalidation procedure passed. Damaged and expired files triggered fresh reads.

## Failure and next test

After warming the list, a direct insert into the temporary referrer table bypassed the test invalidation procedure. The cached detector allowed the referrer. The uncached detector blocked it immediately. Forcing cache expiry restored the block. This demonstrates a failure mode even though the normal edit tests passed.

Before any rollout, establish a reliable revision check covering every write path, including imports, scheduled updates and direct edits. Bypass caching when freshness cannot be verified. Repeat the direct edit test, concurrent read and update tests, then the eight-language checks. Keep the existing database lookups if no reliable revision source exists.

The private lab was removed. The staging rule tables remained empty, no fixture tables persisted, and the serving staging directory had no test database drop-in or test plugin. WPML and WooCommerce files remained present.
