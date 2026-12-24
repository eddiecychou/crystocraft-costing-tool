# Crystocraft hosting protection review · 20 December 2026

**Recommendation — keep WebGuard in observation mode.** The controls available in the account cannot isolate the distributed requests safely. No rules, hosting settings, caches, DNS, payments or WordPress settings changed. No ticket was submitted.

## What the account permits

The [Station198 WebGuard panel](https://panel.station198.com/webguard) showed zero CAPTCHA rules. The two automatic exceptions for search engine crawlers and webhooks were both enabled. Retain them. The rule form lists user agent, network (ASN), country and category. It has no conditions for a burst window, hostname, method, URI, cache status or session. The [WebGuard manual](https://www.icdsoft.com/en/kb/view/2820_webguard_4) confirms that combining conditions requires all of them to match. Script grouping is for reporting only. Bot category patterns use user-agent strings, so also require independent crawler verification.

In the WebGuard Explorer default reporting window the Mac Chrome 142 row showed 1,036 hits and 56 minutes of PHP CPU (5.6%). The two largest rows identifying as meta-webindexer together used 32.5% of PHP CPU. These are account-level figures for a separate window. Client identity is unverified. High cumulative CPU and short error bursts warrant separate investigations. Keep Meta crawling and social previews working.

## Historical test

The www access logs covered 15 December 00:00 through 20 December 16:59:57 Hong Kong time. The read-only analysis ran at low priority on the host. Only aggregates were returned. No traffic was generated against the storefront.

* 887,604 requests produced 7,193 HTTP 503 responses. One exact browser string accounted for 10,956 requests and 4,389 of the 503s (61.0%). This is a correlation. It does not identify the sender or show how many errors a rule could prevent.
* The 42 calendar minutes with at least 70 no-referrer GETs from this signature included 4,529 failures across all traffic. Only 76 of those failures identified as meta-webindexer. See the [earlier source investigation](TRAFFIC-SOURCE-20261220.md) for the timing and scheduler checks.
* A full-string match also covered 394 requests with referrers, 930 add-to-cart URLs, 20 checkout or account URL matches and seven POSTs, including three WooCommerce AJAX POSTs. Two separate rules pairing that string with AS6079 or AS22773 still covered 5,095 requests including 535 add-to-cart URLs. These are request counts, not customer or order counts.
* No exact-signature address matched the saved Google crawler and fetcher or Bingbot ranges. That check cannot identify all legitimate agents. Refresh the ranges and use [Google's verification procedure](https://developers.google.com/search/docs/crawling-indexing/verifying-googlebot) and [Bing's published ranges](https://www.bing.com/toolbox/bingbot.json) before any test. Preserve other verified services too.

Signature used for the replay

`Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/142.0.0.0 Safari/537.36`

### Narrower tests on recorded requests

Count only GETs with this exact string, no referrer and a single product slug under product, producto or produit, with optional storefront language prefix. Exclude known crawler ranges, transactional and administrative routes and suspect encoded delimiters. Require at least 50 prior eligible requests in the preceding 59 whole seconds, from at least 45 addresses for at least 45 distinct request targets. Exclude the current second. Evaluate first observed requests for an address with this signature that day, skipping addresses already showing asset, referrer, POST or sensitive URL activity. The day resets at midnight HKT.

| Detection input | Requests flagged for analysis | Included 503s | Included 503s from 17–20 Dec | Same-day address overlap with browsing or sensitive activity |
| --- | ---: | ---: | ---: | ---: |
| Plain product paths only | 2,917 | 2,178 | 24 | 4 |
| Also count attribute-only queries as a signal, flag plain paths only | 3,163 | 2,258 | 104 | 4 |
| Also flag attribute-only queries for comparison | 3,606 | 2,462 | 307 | 4 |

The middle test is the proposed baseline for observation. The last test illustrates why product-option links need protection. Three of the four overlapping addresses also showed sensitive URLs or POSTs. An address may be shared, and an automated client can visit cart URLs. Unclassified first-time visitors are still possible. Access logs lack the cookie, session, verified identity and cache evidence required to authorize enforcement.

## Safe next step

Ask the host about an aggregate-only dry run for 48 hours on www before PHP. The [NGINX dry-run option](https://nginx.org/en/docs/http/ngx_http_limit_req_module.html#limit_req_dry_run) can measure excess requests without throttling them. The distinct-address and target counts require additional analysis. Provider support and cost are unconfirmed. The [host caching guide](https://www.icdsoft.com/en/kb/453_cp3-server_side_caching) explains why Apache rules alone cannot cover cache hits.

1. Record would-match counts for public product GETs going to PHP on a confirmed cache miss. Exempt all cookies and authorization, prior browsing, referrers, query strings, product options, cart actions, account and checkout in every language, all POSTs, AJAX, REST, webhooks, login, admin, cron, robots, sitemaps, feeds, payment callbacks, verified crawlers, Merchant fetchers, previews and monitoring. Pass through unknown states. Keep WPML language selection, currency and caching unchanged.
2. Compare minute totals with PHP-FPM busy workers, queue depth, account throttling, CPU, MySQL, cache misses and 503s. Ask for counts only. Do not export raw URLs, IPs, cookies or visitor identifiers. Include normal periods and at least two comparable bursts. If no bursts occur, extend observation before drawing a conclusion.
3. Keep enforcement off if any protected flow overlaps or identity is uncertain. If an owned service is identified, slow it at source. Otherwise require a separate decision before testing bounded pacing of confirmed automation with an immediate rollback. Do not apply a shared queue to shoppers.

## Draft for Delan or hosting support · unsent

Could you check whether Station198 can run a no-cost, 48-hour observation on www.crystocraft.com before PHP? Please compare the Mac Chrome 142 bursts on 20 December at 12:07, 14:07 and 16:07–16:08 Hong Kong time with cache misses, PHP-FPM worker saturation, queue depth and any account throttling. We would like aggregate counts for the middle test above, with the listed exclusions, and a check for any hosting-side jobs. Can your platform distinguish this traffic from real first visits and verified services? Please confirm feasibility and pricing first. We have not authorised configuration changes, challenges, throttling, blocking or paid upgrades.
