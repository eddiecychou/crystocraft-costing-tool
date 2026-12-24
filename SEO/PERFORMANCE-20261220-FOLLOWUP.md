# Live performance follow-up · 20 December 2026

[Earlier sample](PERFORMANCE-20261220.md) · [Control panel charts](https://panel.station198.com/resources/charts) · [WooMultistore](MULTISTORE-DEACTIVATION-20261220.md) · [Visitor log fix](STOP-BAD-BOTS-20261220.md)

Account minutes cover all sites and processes. Web requests cover www only. Hong Kong time. Last available access log entry at collection was 14:59:58. The control panel had a partial 15:00 hour. CPU combines short and long process minutes. Allowances are 150 CPU and 30 MySQL minutes per day.

| December | CPU minutes | MySQL minutes | Terminated processes | Requests | HTTP 503 | Rate |
|---|---:|---:|---:|---:|---:|---:|
| 15 | 1,053.16 | 141.51 | 1,888 | 191,772 | 2,482 | 1.294% |
| 16 | 831.15 | 143.70 | 1,487 | 159,666 | 3,295 | 2.064% |
| 17 | 657.01 | 105.67 | 152 | 134,754 | 110 | 0.082% |
| 18 | 795.88 | 145.26 | 366 | 141,997 | 226 | 0.159% |
| 19 | 772.29 | 128.40 | 233 | 155,972 | 310 | 0.199% |
| 20, partial | 505.30 | 97.37 | 260 | 93,609 | 702 | 0.750% |

Dec 15 to 19 saw CPU down 26.7%, MySQL down 9.3%, www requests down 18.7% and 503 counts down 87.5%. Both days precede the Dec 20 maintenance. Dec 19 CPU included 273.17 minutes of long-running processes. No attribution to a specific script is available from that chart.

## Equivalent windows and bursts

Midnight to 15:00 exclusive on Dec 19 had 39 failures in 92,245 requests (0.042%). Dec 20 had 702 in 93,609 (0.750%). Product GET failures rose from 26 of 13,346 to 223 of 13,765. The one wc-ajax failure today was a cart fragment refresh. No direct evidence of a failed payment.

- At 09:01, 400 of 401 failures were on the Stop Bad Bots JavaScript error reporting action. One address, user agent and referrer combination accounted for 477 reports including 77 HTTP 200s. The peak was 100 requests in one second. The plugin queues browser errors and sends when five accumulate. Its server-side file growth check occurs inside WordPress. The requests alone cannot identify the cause of the browser errors or who sent them.
- Excluding that action throughout each window leaves 301 failures in 92,968 requests today and 39 in 91,961 yesterday.
- At 12:07 and 14:07, there were 91 and 98 failures respectively. A recurring Mac Chrome 142 signature without a referrer accounts for 75 and 82 of those. At 14:07 that group sent 172 GETs for 172 targets from 171 addresses. The signature alone does not identify the requester. The panel recorded 98, 44 and 49 terminated processes in the 09:00, 12:00 and 14:00 hours. These are correlations.
- Around WooMultistore retirement, 11:40–13:20 had 95 failures in 10,995 requests and 13:20–15:00 had 100 in 8,370. The boundary is approximate. A single burst dominates each window. The visitor log ID change at 15:35 falls outside the log coverage. Its purpose was to prevent counter exhaustion.

## Repeat performance checks

Serial anonymous requests used the same client and URLs without purges. These are times to first byte in seconds, including connection setup. Sample sizes are small and include no browser paint measurement.

| Sample | Earlier | After |
|---|---:|---:|
| Homepage cache miss | 3.51 | 2.45 |
| Homepage cache hit | 1.07 | 1.07 |
| Smooth-Spin English hit | 1.07 | 1.07 |
| Smooth-Spin Spanish hit | 1.07 | 1.07 |
| Metal pins German hit | 1.14 | 1.06 |
| Empty cart, bypass | 4.76 | 5.57 |
| Empty checkout redirect, bypass | 3.31 | 1.82 |

The three products were already cached on the repeat test. The two Smooth-Spin options were separate cache hits with correct selections. There were no 503s in the repeat probes. No live settings were changed.

Prioritize testing a limit on repeated browser error reports in staging while preserving bot protection. Investigate the distributed bursts separately and compare completed days after maintenance with similar traffic.
