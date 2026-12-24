# JavaScript reporting trial and traffic bursts · 20 December 2026

## Live follow-up · 16:49:32 Hong Kong time

Installed [cc-sbb-reporter.php](cc-sbb-reporter.php) as an additional www must-use plugin. The only differences from the tested file are the name, namespace and production environment and path checks. SHA-256 `4dbeac937a5d93c28ac26a2b327c5581f4c81ff1868d605d870ca49c5ade8507`. Lint passed for PHP 8.1 and 8.3. Production remains on PHP 8.1.34.

Before installing, archived the existing mu-plugins and Stop Bad Bots directory outside the web root in `~/private/cc-www-reporter-20261220/wordpress-reporter-before.tgz`. Verified against the source tree and rechecked the archive checksum. Use PRECHECK and pre.settings for the corrected option names stop_bad_bots_active and stop_bad_bots_ip_active. Both were yes before and after. The plugin list, version, firewall and whitelist fingerprints matched. Both report callbacks went from one to zero. The AJAX receiver and PHP logging remain available. There were 64 new visitor log rows from installation through 16:55:40. No live synthetic blocks were attempted.

All 16 initial cached responses still included the old script. The CLI plugin refresh timed out. Used the [provider's targeted purge method](https://www.icdsoft.com/en/kb/view/2729_cp3-purging_the_server_side_cache) with the HTTPS hostname for each sampled URL. [Verification CSV](SBB-REPORTER-VERIFICATION-20261220.csv) covers all eight homepages and Smooth-Spin translations on both SureCache MISS and HIT. All returned 200 without the sender and retained their language targets and applicable variation forms. An English guest session reached WooPayments with the previous USD 77.08 order total, without the reporter on cart or checkout. Removed the test item and submitted no order. No sitewide cache purge. Other previously cached pages and open tabs may send reports until refreshed.

Rollback by moving only the matching live cc-sbb-reporter.php outside mu-plugins to the private backup directory. Confirm the two header callbacks return, verify fresh pages and refresh affected cached URLs. Do not restore the whole archive over newer plugins.

### Traffic control replay · no enforcement

Used the historical window below. Compared logged addresses locally with the current [Google ranges](https://developers.google.com/search/docs/crawling-indexing/verifying-googlebot) for five crawler and fetcher groups and [Bingbot ranges](https://www.bing.com/toolbox/bingbot.json). Of 54,561 requests with selected Google or Bing crawler names, 54,502 were in those ranges. A missing match cannot establish abuse. Range lists change and other legitimate services exist.

- For POST to /wp-admin/admin-ajax.php with action=bill_minozzi_js_error_catched as the first query parameter, 1,871 requests included 433 failures. More than ten such reports per address per clock minute would have flagged 580 requests, including 404 failures. These are historical matches, not prevented errors. If the spike returns, first test a host-side limit on just this action on staging, excluding verified crawlers and signed-in or shopping sessions. Never limit general AJAX with this rule.
- No address exceeded ten matching catalogue-pattern requests per clock minute. A separate alert for at least 50 matching product requests from at least 45 addresses in a minute marked 37 minutes with 5,419 matches and 3,285 failures. None matched the published ranges. Among those requests, 690 included variant parameters and 439 shared an address with cart, checkout, order-review or add-to-cart activity somewhere in the window. Shared addresses do not identify the same session. Keep this observation-only. Preserve WPML, variation URLs, sessions, payment callbacks, APIs and verified crawlers.
- At the 48-hour check, separate pre-deployment time from post-deployment, check residual reports and compare burst minutes. The latest available www log at verification stopped at 15:59:56. A live impact estimate requires later logs.

## Read-only burst monitor · 17:03 Hong Kong time

See the [source investigation](TRAFFIC-SOURCE-20261220.md) and [per-episode comparisons](TRAFFIC-SOURCE-WINDOWS-20261220.csv) for the subsequent schedule review. For new waves check actual execution times, with a control window one hour earlier, before attributing activity to any service.

For the scheduled December 22 check run `python3 SEO/monitor-storefront.py 2026-12-18` from the repository root alongside the existing equal-interval review. The [monitor](monitor-storefront.py) uses the existing local read wrapper under outputs/dec19/merchant/speed/plugins. It refreshes the Google and Bing ranges, processes up to seven days on the server at low priority and returns aggregates. No permanent server process. Inspect first and last timestamps, missing days and unclassified counts. The first and last calendar days may be partial. Handle the exact 48-hour cutoffs separately. The new report counters cover only direct POSTs with the reporting action first in the query. Monitor for residual reports after December 20 at 16:49:32.

The [baseline](BURST-MONITOR-20261220.csv) ends at 15:59:56 on December 20. The extra hour beyond the original review added 3,863 requests and no failures. The independent WordPress visitor table shows 121 matching entries from 120 addresses during 16:07 and 16:08, with 104 product entries and 56 containing attribute parameters. Check these minutes against the host access log when it catches up. Requests rejected before PHP may be absent from WordPress.

For each user agent, count product GETs with no referrer over the last 60 seconds, resetting at local midnight. Exclude known commerce paths and actions and published Google and Bing ranges. Flag requests starting with the one that reaches 50 requests and 45 distinct addresses. Across 881,633 requests, 4,112 matched in 80 calendar minutes, with 2,707 HTTP 503s. Adjacent minutes can belong to a single burst. The figures differ from the fixed-minute screen above because they count only activity from the alert threshold onwards. The time of each log entry is an approximation of arrival order.

The focused screen additionally selects only the Mac Chrome 142 pattern and omits URLs with queries and addresses also seen with commerce activity, asset requests or referrers that day. It retained 3,410 requests and 2,440 of 7,125 errors. It excluded 549 add-to-cart requests from the wider Mac Chrome product population at the initial commerce screen. The address overlap filter uses whole-day hindsight. Sessions, cookies and shopper identity are unavailable. Do not deploy this as a block rule. The sample is concentrated on December 15–16. Evaluate on new data before extrapolating.

First compare time buckets with the operator's feed and third-party crawl logs. If a controlled job matches, spread requests over time at the source and avoid fetching cart actions. Otherwise request cache status and PHP worker queue data from the host for the exact minutes before testing load management on staging. Preserve the host's exclusions for private responses, query options and currency, language, session and payment state. No enforcement or automated requests to third parties have been configured.

## Original staging test

The [trial file](cc-sbb-reporter-stage.php) remains in homepage-stage under `wp-content/mu-plugins/`. Both the WordPress environment and resolved installation path must match. The file removes only the vendor's known JavaScript reporter callbacks from the front-end and admin headers. PHP logging, bot controls, the [visitor ID fix](STOP-BAD-BOTS-20261220.md) and the report endpoint remain intact. Cached pages and clients that post directly can still send reports. Browser error diagnostics from new pages are lost during the trial.

Verified the vendor files against private copies in `~/private/cc-homepage-stage/sbb-report-dec20/` and confirmed the trial file was absent on www. Removed the temporary isolated runtime, simulated logs and test copies. The trial SHA-256 is `5d63f4da91b6e85e21e8540a41a630a76e92876e22ed118927c61d3c5baf5449`.

To roll back, move only `cc-sbb-reporter-stage.php` out of staging mu-plugins and confirm the header sender returns on fresh pages. Recheck callback names and duplicate senders after vendor updates.

## Tests

All eight staging homepages returned HTTP 200 before and after over HTTPS. English, Traditional Chinese, Spanish, French, Japanese, Korean, German and Russian retained their document languages and nine alternate entries each. Each lost one script, with no remaining reporter sender in the returned HTML.

Staging normally loads the standalone reporter without the full production bot plugin. A separate private staging harness ran a copy of Stop Bad Bots 11.90 with 18 shared plugins. The harness used synthetic deny entries because staging had empty lists. Database writes, mail, external calls and order submission were suppressed. Both reporter versions were tested with and without the trial.

| Reporter / PHP | Front-end and admin callbacks per header | Denied name | Denied IP | Ordinary session |
|---|---|---|---|---|
| Production copy 4.1 / 8.1.34 | 1 → 0 | 403 → 403 | 403 → 403 | 200 → 200 |
| Staging 7.0 / 8.3.37 | 1 → 0 | 403 → 403 | 403 → 403 | 200 → 200 |

All eight denials attempted visitor logging. All four ordinary runs matched the same 128 USD and HKD order-review cases across eight languages, with Simplified Chinese hidden. This tests the plugin's decision paths and checkout calculations. It does not establish live blocking effectiveness or payment completion.

## Production traffic

[Previous review](PERFORMANCE-20261220-FOLLOWUP.md) · [Per-minute aggregates](TRAFFIC-BURSTS-20261220.csv)

www logs, 15 December 00:00 through 20 December 14:59 Hong Kong time. Of 877,770 requests, 7,125 returned HTTP 503. Grouped GETs with no referrer and a Macintosh Chrome 142 user agent. Exactly one user agent string matched. This pattern accounted for 10,394 requests (1.18%) and 4,333 failures (60.8%). Of 9,924 addresses, 9,497 appeared once in this group. Local network lookups spanned hundreds of providers. Network registration and browser headers cannot identify the operator.

The group fetched 3,437 distinct targets, including 7,906 product requests across 1,750 product paths. Only 133 requests used wp-content or wp-includes paths. On 20 December, 875 of 985 matching requests were for Japanese or Traditional Chinese URLs. At 14:07, 171 addresses fetched 172 distinct targets in one minute. Repeated waves roughly two hours apart suggest automated catalogue collection. Only two of 41 burst minutes overlapped a PURGE and ten included a wp-cron request. Log timing alone cannot establish the trigger.

For analysis, a burst is a clock minute with at least 70 matching GETs. This threshold is not a proposed blocking rule. The 41 minutes contained 7,258 matching requests and 4,051 matching failures. **Other** requests returned 415 failures in 8,577 requests during these minutes versus 2,377 in 858,799 outside them. Removing the JavaScript report action as well gives the following comparison.

| Remaining requests | During 41 minutes, 503s / requests | Outside, 503s / requests |
|---|---:|---:|
| All | 414 / 8,568 (4.83%) | 1,945 / 856,898 (0.23%) |
| Recognised product GETs | 240 / 765 (31.37%) | 1,243 / 119,543 (1.04%) |
| Cart, checkout or wc-ajax paths | 15 / 156 (9.62%) | 58 / 13,509 (0.43%) |

Path counts are proxies. They can include automated traffic and background refreshes. They cannot establish failed orders or unique affected shoppers.

Separately, at 09:01 on 20 December one address sent 477 JavaScript error reports, 400 of which failed. Through 14:59 that day, 401 of 702 failures involved the report action, 215 matched the distributed pattern and 86 were other failures. The staging change has no effect on these production figures.

## Next check

Compare the latest 48 hours against the preceding 48 hours on 22 December, using matching complete log intervals. Record hosting account CPU, MySQL and terminations separately from www request and failure rates. Track both traffic patterns independently. Before any enforcement, compare burst times with scheduled feeds and external crawls and assess a logging-only classification that excludes verified crawlers, sessions, carts and checkout. Avoid broad blocks based on browser, geography or language. No live changes in this trial.
