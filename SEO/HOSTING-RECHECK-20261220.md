# Hosting check, 20 December 2026 at 22:11 HKT

Read only. [Station198 charts](https://panel.station198.com/resources/charts) cover the whole account. Requests below cover www.crystocraft.com only. The access log ended at 20:59:58 and had no unparsed lines. The panel's 21:00 hour was partial. The [Elementor change](menu-live-20261220/README.md) at 21:14 and [SKU release](sku-search-live-20261220/README.md) at 21:58 were outside the available access log.

## Matched evening hours

Each row starts at the hour shown and ends just before the next hour. CPU columns are seconds from the separate hourly charts.

| Dec | Hour | Ordinary CPU | Long CPU | Terminations | Requests | 503 |
|---|---:|---:|---:|---:|---:|---:|
| 19 | 17 | 1445.17 | 0.83 | 0 | 3554 | 0 |
| 19 | 18 | 2259.16 | 0.90 | 51 | 6206 | 85 |
| 19 | 19 | 608.82 | 2.48 | 0 | 5954 | 0 |
| 19 | 20 | 924.65 | 2761.98 | 32 | 4548 | 66 |
| 20 | 17 | 1505.29 | 0.84 | 0 | 5015 | 0 |
| 20 | 18 | 1549.18 | 0.81 | 23 | 3422 | 16 |
| 20 | 19 | 1775.74 | 1.13 | 0 | 7114 | 0 |
| 20 | 20 | 2453.56 | 0.77 | 11 | 4787 | 6 |

Total CPU fell from 133.40 to 121.46 minutes. Ordinary CPU rose from 87.30 to 121.40 minutes. Yesterday's long processes account for the net decline. The 503 rate went from 151/20,262 (0.745%) to 22/20,338 (0.108%). Product GETs including parameterized requests fell from 4,973 to 3,101. Requests identifying as meta-webindexer fell from 2,519 to 700. Traffic mix and maintenance activity limit attribution.

All 22 evening failures today were on product GETs. Of those, 19 shared the previously observed Mac Chrome 142 and no-referrer pattern and 12 had product attribute parameters. These groups overlap. The browser label does not identify the origin. There were no 503s on 490 requests matching the monitor's commerce paths. The old JS error action received two requests and neither failed. After the [bot cache](sbb-release-20261220/README.md) went live at 20:18:37, all six errors out of 2,955 requests occurred in the 20:52 minute.

From midnight to 21:00 exclusive, errors increased from 190/122,759 yesterday to 792/123,782 today, including 401 errors on the old reporter. At panel refresh the partial day had 685.69 CPU minutes (561.31 + 124.38), 129.25 MySQL minutes, 352 process terminations and zero terminated MySQL queries. The previous full day had 772.29 CPU and 128.40 MySQL minutes. Daily allowances are 150 and 30 minutes respectively. No comparable hourly MySQL minutes were available.

## Database measurements

Production table counters were monotonic. The earlier interval includes the start of the cache rollout. Both intervals include diagnostics and different traffic.

| HKT | Total row reads | Reads per minute | Bot rule reads | Bot share |
|---|---:|---:|---:|---:|
| 18:36:00–20:26:06 | 48,336,189 | 439,021 | 16,827,162 | 34.81% |
| 20:26:06–22:10:49 | 28,563,021 | 272,765 | 308,400 | 1.08% |

Bot rule reads per minute fell about 98%. Do not extrapolate to billed MySQL time. In the short 22:05:31–22:10:49 sample, 435,771 of 1,247,390 reads were post metadata, 240,729 were options, 230,602 were WPML icl tables and 19,010 were the two rule lists. Only 767 reads were on the metadata key index. All 26 pending WooCommerce actions were on time at the queue check.

## Next test

The live cc-merchant-live.php and cc-merchant-policy-live.php both call wc_get_product for child variations. Repeat the [eight-language staging comparison](SMOOTH-SPIN-SCHEMA-20261220.csv) on the current production rendering path. Reuse resolved products only within one request for the matching full offer list. Retain the selected-variation path. Check price, stock, schema, shipping, language links, currency and checkout parity and investigate the flat Korean query count. Do not deploy the staging template fallback. Continue aggregate burst monitoring without blocking visitors.

Local evidence in outputs/hosting-recheck-20261220 includes start, second, end, evening.jsonl and the aggregate-only script evening.sh. Compare the earlier outputs/mysql-dec20/a to outputs/cache-watch-20261220/start and then to end with outputs/mysql-dec20/counters.py. The scheduled monitoring was left intact.
