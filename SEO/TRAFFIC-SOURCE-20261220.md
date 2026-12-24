# Crystocraft burst attribution · 20 December 2026

**Finding.** The evidence favours a recurring external catalogue crawl. The operator is unidentified. No matching owned scheduler or service was found, so there is no confirmed job to slow. This investigation made no production changes and sent no messages to vendors.

## What was measured

The [40 start windows](TRAFFIC-SOURCE-WINDOWS-20261220.csv) cover www access logs from 15 December 00:00 through 20 December 15:59:56 Hong Kong time. Out of 881,633 requests, 7,125 returned HTTP 503. The same Macintosh Chrome 142 agent without a referrer accounted for 10,395 GETs from 9,925 addresses and 4,333 of the errors. Exactly 41 calendar minutes had at least 70 such GETs. Grouping minutes up to three minutes apart yields 40 episodes with 7,258 matching requests and 4,051 matching errors. The [rolling alert](STOP-BAD-BOTS-REPORTER-20261220.md) uses a different definition.

The start window includes the first qualifying minute and the preceding five minutes. An event during that first minute may follow the first request. The comparison uses the same six minutes an hour earlier. These are associations. Asynchronous jobs may start earlier, and browser descriptions are self-reported. The last-attempt timestamp on a WooCommerce action does not include every previous retry.

| Activity observed | Windows near a start, out of 40 | Comparison windows, out of 40 |
|---|---:|---:|
| DeepSeek Workbench write receipts | 0 | 0 |
| Google product update action attempts | 4 | 1 |
| WooCommerce product lookup updates | 5 | 2 |
| Product REST API requests | 5 | 3 |
| Cache purges | 4 | 3 |
| Named checks or headless Chrome | 5 | 5 |
| Named SEO crawlers | 5 | 5 |
| Jetpack-labelled homepage or HEAD traffic | 40 | 40 |
| WordPress cron requests | 30 | 25 |

Thirty-two starts had none of the first six indicators or Python Requests traffic nearby. Nine episodes with 660 matching failures occurred during the documented pause in intensive Codex work. The pause allowed other work and a navigation exception. Eleven episodes with 414 matching failures followed the last observed Google product update at 13:59 HKT on 19 December.

## Source checks

- Station198's [Cron Jobs](https://panel.station198.com/crons) showed zero installed out of six slots on 20 December. The Mac user's crontab was empty. The inspected LaunchAgents, Codex schedules, OC scheduled functions and Workbench files showed no matching scheduled catalogue fetch. No current WooCommerce webhook entries were returned. Those checks cannot cover an agency account or another machine.
- WordPress currently schedules the Action Scheduler queue every minute and Jetpack sync every five minutes. No matching catalogue preloader was visible. Jetpack monitor activity also appeared in every comparison window, with zero Jetpack-labelled product GETs identified. One shared address touched XML-RPC, with the last such response HTTP 412. A shared address alone cannot establish a Jetpack connection.
- Merchant Center returned 15 API sources and two daily supplemental file sources. Both latest uploads succeeded at 16:00 HKT on 20 December. They read Google Drive files with one row each and reported zero creates, updates or deletions. No two-hour file fetch appeared in this inventory. No request with an observed Merchant crawler label hit the same exact target in the five minutes preceding any of the 10,395 matches. Product processing and external landing-page verification can run separately from feeds.
- Three Ahrefs Site Audit notifications on 27 November, 4 December and 11 December UTC each reported two internal URLs analysed. These emails do not establish every current setting. No source address overlapped with the identified SEO agents, product API requests, test clients, headless Chrome, Jetpack-labelled requests or observed Google and Bing crawler agents. No matching request came from the www server address checked. The [earlier range comparison](STOP-BAD-BOTS-REPORTER-20261220.md) is separate from the user-agent comparisons.
- 33 of 39 gaps between major starts were 105–153 minutes. Russian routes led nine episodes on 15 December. German led all eleven on 16 December. Japanese and Traditional Chinese led all subsequent episodes through the cutoff. The pattern included 929 add-to-cart query requests across all routes. A catalogue reader following links could produce this pattern. It does not show successful cart additions or prove who operated the reader.

## Independent check · 16:00–16:59:57 HKT

This hour arrived after the baseline analysis and is excluded from the 40-window CSV. At 16:07–16:08, the server counted 163 matching GETs from 161 addresses for 162 targets, all in Japanese or Traditional Chinese. Of those requests, 139 were product requests and 61 had variation parameters. The earlier WordPress visitor table recorded only 121 matching entries. Use host logs for totals.

All 68 errors in 5,971 requests that hour occurred in these two minutes. The pattern accounted for 56 errors and other requests for 12. The 16:02–16:07 window had no observed purge, named test, SEO crawler, product REST API, Merchant crawler or Workbench write. There were five cron requests and one Jetpack health check. The only retained WooCommerce action attempt from 15:45 to 16:15 was unpaid-order cleanup at 15:45. The 16:00 supplemental files were unrelated to page fetching in their recorded source configuration.

From 16:49:33 through 16:59:57 there were no 503s or JavaScript reporter requests in 1,212 requests. This short window had no comparable wave and cannot demonstrate an improvement from the reporter change.

## Practical next steps

1. Compare the vendor's or operator's outbound job logs with 19 December 18:36, 20:51 and 23:06 and 20 December 12:07 and 14:07 HKT. Ask for the job ID, route languages, start time, request counts, concurrency and any distributed fetch service. Require several matching windows and paths before attributing the traffic. No customer IPs or order data are needed.
2. If an owned audit matches, test one worker across all locales, one request every five seconds and one minute of rest after each ten pages. Deduplicate within each language, request only changed public pages and exclude transactional actions. On a 429 or 503, stop for at least five minutes and honour a longer Retry-After. Keep product feeds, legitimate variation URLs and checkout paths working. Check the next two expected waves against an unchanged baseline.
3. Separately, reduce discretionary QA load by reusing fetched HTML for checks, using [the existing local pacing tool](pace.py) for serial canonical links and reserving full browser renders for representative visual tests. Headless Chrome made 52,744 asset requests and 2,598 product requests. Those 28 addresses did not overlap the pattern. Attribution of all headless activity to internal tools would be unjustified.
4. At the scheduled 48-hour review, compare new bursts with the same windows. Keep any unverified distributed pattern in observation mode. No blanket block on geography, browser version, language, option parameters, cart URLs or search engines.

### Draft enquiry for the site operator or vendor · unsent

Could you check whether any monitoring, link checking, product indexing, price tracking or cache warming service you manage fetched www.crystocraft.com in batches on December 19 at 18:36, 20:51 and 23:06, or December 20 at 12:07 and 14:07, Hong Kong time? The last wave requested 172 distinct targets from 171 addresses in a minute, mainly Japanese and Traditional Chinese pages. Please compare your outbound run times, target paths and request counts. If a job matches, please share its identifier, concurrency, retry settings and rate controls. Please leave settings unchanged while we verify the match.
