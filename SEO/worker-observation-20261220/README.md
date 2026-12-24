# Crystocraft traffic observation trial · 21 December 2026 HKT

**Keep the detector separate from storefront traffic.** The Worker ran locally in Miniflare. No Cloudflare service was activated, no visitor requests were routed to the prototype, no WordPress code or settings changed and no new schedule was installed.

## Five archived days

The analysis used the www access logs for 15–19 December 2026, Hong Kong time. A single low-priority read grouped the requests on the host. Only aggregate counts came back. The simulator received three numbers for each qualifying group. No IP, URL, user agent, session, user information, minute or status code reached the Worker. Error totals were joined locally **after** scoring.

For each completed clock minute, group direct GET requests for individual public product paths by identical user-agent string. Include all eight storefront language prefixes and count distinct addresses and decoded paths without a trailing slash. Exclude queries, referrers, known sensitive routes, encoded delimiters, missing agents, recognizable bot or service names and addresses in the five [Google crawler and fetcher lists](https://developers.google.com/crawling/docs/crawlers-fetchers/verify-google-requests) and [Bingbot list](https://www.bing.com/toolbox/bingbot.json) retrieved on 21 December. These are current lists applied retrospectively. Refresh them before each run and skip scoring if they cannot be checked. Ignore groups under 20 requests for this replay. Of 198 remaining minute groups, 29 met all three thresholds.

| Date HKT | Requests | All 503s | Flagged minutes | Group requests | Group 503s | Site 503s in those minutes |
|---|---:|---:|---:|---:|---:|---:|
| Dec 15 | 191,772 | 2,482 | 11 | 1,755 | 1,181 | 1,586 |
| Dec 16 | 159,666 | 3,295 | 11 | 1,992 | 1,452 | 2,282 |
| Dec 17 | 134,754 | 110 | 0 | 0 | 0 | 0 |
| Dec 18 | 141,997 | 226 | 1 | 65 | 7 | 12 |
| Dec 19 | 155,972 | 310 | 6 | 322 | 28 | 153 |
| Total | 784,161 | 6,423 | 29 | 4,134 | 2,668 | 4,033 |

29 minutes out of 7,200 contained 62.8% of all 503s. Within them, 1,365 errors fell outside the matching groups. 25 of the 29 minutes included the previously identified browser signature. The two heaviest days dominate the result. For 17–19 December alone, the flagged minutes contain 165 of 646 failures (25.5%). This trial measures coincidence with service issues. It cannot identify the operator, assign causality or predict prevented errors.

## Threshold sensitivity

| Minimum requests / addresses / paths | Flagged minutes | Group 503s | All 503s in those minutes | Address overlaps with sensitive activity |
|---|---:|---:|---:|---:|
| 30 / 27 / 27 | 69 | 3,017 | 4,722 | 181 |
| **50 / 45 / 45** | **29** | **2,668** | **4,033** | **54** |
| 70 / 63 / 63 | 18 | 2,567 | 3,738 | 25 |

The middle row ran in the local Worker and matched an independent calculation. The other rows are offline comparisons. An overlap counts a distinct address within a flagged group that also made a POST or requested a sensitive route that day. One address can count in multiple groups. Shared addresses, automation and missing session data make this unsuitable for identifying customers. Fixed minutes can miss bursts split over a boundary or among agents. Results differ from the [earlier rolling request test](../HOSTING-PROTECTION-20261220.md) because a completed-minute alert describes the entire minute, including its earliest requests.

## Can it run free?

| Full UTC day | All logged requests | Product prefix requests |
|---|---:|---:|
| Dec 15 | 196,598 | 24,855 |
| Dec 16 | 138,779 | 22,151 |
| Dec 17 | 148,730 | 27,877 |
| Dec 18 | 138,994 | 19,485 |

These are historical volume estimates for possible routes, including query strings. Actual Cloudflare billing depends on routing and the rest of the account. [Workers Free](https://developers.cloudflare.com/workers/platform/pricing/) allows 100,000 requests per day with 10 ms CPU per invocation. A site-wide Worker would exceed the request budget at these volumes. Product routes alone fit the sample, but require a [proxied storefront hostname](https://developers.cloudflare.com/workers/configuration/routing/routes/). DNS currently uses Station198 nameservers. [Rate limiting counters](https://developers.cloudflare.com/workers/runtime-apis/bindings/rate-limit/) are approximate and local to each Cloudflare location, which can fragment a distributed burst.

For a pilot, reuse the existing reporting computer and process newly available log intervals once. Keep scoring local for zero additional service cost. If testing a remote Worker later, use an isolated authenticated endpoint with no website route, no blocking, no storage and no automatic mitigation. At one submission every five minutes that would be 288 calls per day before retries or extra batches. A separate endpoint receives nothing automatically. The collector must supply the counts. Preserve the existing monitoring cadence during the comparison period. Log availability sets the delay. Do not rescan the archive every five minutes. If the collector or Worker is unavailable, skip the report. Storefront requests never depend on its response.

Live account quota, deployment CPU, endpoint access controls and actual log delay remain unverified. A public endpoint could receive unsolicited traffic that consumes quota. The included files are for offline testing only. No raw traffic should be sent to Cloudflare for this pilot.

## Local test

Run test.mjs with Node from a separate test directory containing package.json and miniflare 4.20260730.0. With no arguments it checks loopback-only dispatch, rejection of unrelated requests, bad tokens and malformed or oversized batches, threshold boundaries and concentrated single-IP or single-path traffic. A local optional replay file contains a days object keyed by HKT day and a groups array. Each row contains request count, distinct addresses, distinct paths, group 503 count, browsing overlap, sensitive overlap, minute number, site 503 count in that minute and a prior-signature indicator. Only the first three integers enter the Worker. No real records or credentials are included here.
