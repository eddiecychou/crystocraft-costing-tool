# MySQL activity after the Stop Bad Bots cache release

20 December 2026, Hong Kong time. [Release](sbb-release-20261220/README.md) · [Staging measurements](MYSQL-AFTER-CACHE-20261220.csv) · [Earlier rendering test](PERFORMANCE-20261220.md)

## Live WordPress

Over 12 minutes 22 seconds from 20:26:06 to 20:38:28, the database counters recorded 3,927,204 row reads. No sampled table counters went backwards or disappeared. Counts include diagnostic activity. The hosting account does not expose query timing summaries to this database user. Table reads do not measure billed MySQL minutes, exact server CPU, distinct records or plugin ownership. The separate 48-hour comparison remains in progress.

| Table group | Reads | Share | Changed rows |
|---|---:|---:|---:|
| Post metadata | 2,257,899 | 57.49% | 233 |
| WPML icl tables | 522,371 | 13.30% | 0 |
| Options | 420,760 | 10.71% | 1,102 |
| Taxonomy | 320,749 | 8.17% | 0 |
| Posts | 297,106 | 7.57% | 0 |
| Other | 75,625 | 1.93% | 18 |
| Bot rule lists | 27,636 | 0.70% | 0 |
| Bot visitor log | 3,741 | 0.10% | 145 |
| Scheduled actions | 1,317 | 0.03% | 8 |

The bot lists accounted for 35.39% of reads in a separate 268-second sample before deployment. The new sample includes two list reloads by index counts. Different traffic and short samples preclude projecting cost savings.

## Two distinct problems

1. Reads through the metadata key index surged. Of 1,247,533 reads, 1,108,147 occurred between 20:31:51 and 20:35:34. Another 138,468 occurred from 20:37:18 to 20:37:29. The other 11 intervals in the two-minute spot check had 0–36 each. The separate post ID index recorded 1,010,366 reads over the full window. The diagnostic variation count used post ID according to EXPLAIN. The Action Scheduler history query at 20:35:54 found no recent matching hooks, and the later check found zero overdue pending actions. Neither check rules out WP-Cron, external requests or other background work. The spike's cause remains unknown.
2. Predictable rendering work recurs across routes. Live code builds two Elementor navigation widgets and replaces their inner HTML at priority 99 in selected header documents. The IDs match the earlier staging test. The installed production preview PHP has a different hash from staging. Do not copy an existing staging file unchanged. The live merchant filters also build variations twice for small groups. The staging fix for a missing schema hook belongs only on staging.

## Read-only staging diagnosis

Eight control renders and four more pairs ran via PHP CLI against the staging WordPress application with database writes, outbound calls, mail and order saves blocked. Each pair compared normal menu generation with omitting only the four inner calls from widgets 68a97c8d and 188e313 in known header documents. No file was installed on either server. The web-only custom replacement is inactive under CLI. This measures avoidable work, **not** visual parity or a production speedup. Each render reached the footer with status 200. Related products vary across requests. Timings include test overhead and host noise. The CSV records rows returned to PHP, distinct from production storage-engine reads.

| Page | Queries, control → trial | Menu metadata rows, control → trial | SQL ms, control → trial |
|---|---:|---:|---:|
| English Smooth-Spin | 489 → 464 | 956 → 0 | 244 → 203 |
| German Smooth-Spin | 496 → 456 | 956 → 0 | 212 → 219 |
| English Bordeaux | 509 → 497 | 956 → 0 | 210 → 201 |
| English homepage | 377 → 358 | 974 → 0 | 185 → 121 |

Related products triggered 14–16 language lookups per product render. A separate autoload check found 1,460 options containing 849,514 bytes. WooCommerce prefixes accounted for 305,824 bytes, language prefixes 167,380 and Jetpack 133,173. Size alone does not justify disabling autoload. No persistent WordPress object-cache drop-in was present.

## Next tests

- Correlate the two spike windows with delayed aggregate access logs. If a pattern repeats, capture only call-site categories, timings and counts for broad metadata lookups in a bounded diagnostic. Avoid storing SQL, request URLs, addresses or values. Identify the query and verify its plan before considering any new index.
- Test the two header widgets on a staging copy matching the live header. Skip inner generation only when the replacement is guaranteed. Fall back on any unexpected widget, template, missing translation or code change. Compare the result with the existing mobile and desktop header, all eight language links, hidden Simplified Chinese, currency switcher, search, cart and checkout. Use repeated paired measurements.
- Test request-local batching for related-product language lookups and reusing resolved variations for merchant shipping. Preserve the selected variation path. Compare the same related IDs, localized URLs, schema, stock, USD/HKD prices and two isolated guest carts through payment selection. Avoid shared session caching, changes to WPML tables or feature removal.

Local reproduction files are under outputs/mysql-cache-review. Use python3 results.py there with the existing outputs/cache-watch-20261220/start baseline. No configuration, content, database schema or monitoring schedule was changed.
