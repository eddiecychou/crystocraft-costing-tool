# WordPress session handoff · 30 December 2026 to 1 January 2027

[Operational status](../../SEO/WORDPRESS-STATUS-20270101.md) · [Website coordination](../../SEO/WEBSITE-PACING.md)

All times are Hong Kong time. This is a dated record of Crystocraft website work. It distinguishes production, isolated tests and work still in progress. Detailed verification records remain in the private operations workspace. Keep private receipts, full logs, database exports, mail contents and access material out of Git and support tickets.

## Why the scheduler changed

On 31 December at 03:59:56, 4,476 Elementor filesystem timestamps coincided with an Elementor version change. The first 504 followed at 04:00:07. During 04:00–04:14 the VPS averaged 7.75 busy cores, www reached 50 processes, and 403 requests included 148 HTTP 503s and 63 HTTP 504s. Two add-to-cart requests failed. The pool restarted around 04:10:09. This sequence warrants investigation of the update and CPU demand. It cannot identify lost orders or prove the cause.

The last 503 in that interval was at 04:14:51. From 04:14:52 through 04:15:03 there were **35 WordPress cron POSTs**, 15 in one second. Several PHP workers could have checked the same due event before the lock was visible. Each request returned 200. That cannot show how many callbacks ran. The burst followed the errors and may have added work during recovery. A second example at 02:47:51 had 34 keys in 9.23 seconds.

On 1 January at 04:52 the pattern differed. There were 28 HTTP 503s in 320 requests, including 26 product requests and two article requests. Sampled www workers rose from 11 to 50. Detailed queue observations were incomplete. Two traffic detection rules were tested offline. Neither rule covered the large 31 December incident. They remain observation-only. No additional rate limit or crawler block was applied.

## Change history and boundaries

| Date | Work completed | Evidence and limits |
| --- | --- | --- |
| 30 Dec | Confirmed the new European host and began the original 48-hour study at 21:14. Reloaded www at 21:45:03 for 512 MiB OPcache and 32 MiB strings. | Memory remained available even when keys filled. No causal link to 503s was established. |
| 30–31 Dec | Crystal Fabric Rose product group 278343 and article group 68881 released in eight languages. Recovered translated attributes after the multi-step publication. | Keep enquiry-only. Verify actual translated attributes after publishing the source language. |
| 31 Dec | Snow Globe group 275398 retained the Nativity film. The scoped display was released separately from the repair of six missing WPML strings in each of four translations. | Original product records remained unchanged. Later extra database reads were held at the worker threshold. Do not retry writes because an optional read was held. |
| 31 Dec | Staging Wholesale submissions recovered from a first-run shipping setup redirect. Live used a paired consent and enquiry change. German and Russian privacy paths were corrected. All eight policies use 11A Seabright Plaza, 9–23 Shell Road, Causeway Bay, Hong Kong. | The staging callback workaround was unnecessary on live. |
| 31 Dec | Old mail host refused WooCommerce notices. Backed up FluentSMTP, updated only the mail host and retained encrypted transport. One test and the six approved failed notifications were accepted once each. | Five staff notices and one customer order confirmation. Four other messages stayed failed. Do not replay them. Inbox placement was not independently verified. The restricted incident record remains with the local mail evidence. |
| 31 Dec | Updated local SSH host checks, HTTPS helpers and load checks for the new VPS. Archived CN and retired its public PHP application, cron and updates by 21:49. | Extraction verified 84,231 files. The temporary SQL restore matched 191 tables and 735,938 rows. One FULLTEXT index was verified against the source but omitted during the test. No restored WordPress boot was attempted. |
| 31 Dec | Isolated Yoast Duplicate Post 4.6 → 4.7 upgrade and rollback passed 384 checkout cases. A private maintenance probe reproduced a 503. The www plugin gate went live at 23:38:25. | No production plugin upgrade was performed by this release. A separate approved ticket and current safety readings are required. |
| 1 Jan | The first rehearsal exposed missing Korean server translations. Installed the two catalogues on staging, then repeated checkout on an isolated copy. | All eight private guest orders moved to processing at US$110.99. Two scheduled ticks drained the QA jobs without repeating the 16 mail captures. The isolated copy used a different database version, a limited plugin set and offline payment simulation. |
| 1 Jan | Panel inventory went from zero jobs to one. Standby tests preceded the www switch at 11:33:28. Publishing pause restored by 11:33:31. The existing lock expired naturally. At 11:37:56 the WooCommerce queue ran. | No forced unlock, plugin change, order action cancellation, cache flush or customer email was required. |

## Live verification matrix

The controlled comparison used production PHP, WooCommerce and WPML with persistent writes, external calls and mail delivery intercepted. The before and after results matched apart from the cron flag. The guest storefront run independently checked HTTP product, cart and checkout pages, review amount, payment controls, checkout nonce and empty cart after removal. The first cleanup assertion was corrected to read the canonical cart after the redirect. All eight reruns passed.

| Language | Live flutes ID | Privacy ID | Customer email locale | Guest checkout and cleanup |
| --- | ---: | ---: | --- | --- |
| English | 5844 | 1483 | en_US | Passed |
| Traditional Chinese | 20921 | 20880 | zh_TW | Passed |
| Spanish | 30926 | 30184 | es_ES | Passed |
| French | 61476 | 61457 | fr_FR | Passed |
| Japanese | 61184 | 60850 | ja | Passed |
| Korean | 70471 | 69602 | ko_KR | Passed |
| German | 79326 | 80289 | de_DE | Passed |
| Russian | 74601 | 74930 | ru_RU | Passed |

Each language had eight variants in two currencies. Each repeated staff trigger produced one English notification capture. Customer processing templates included localised titles, totals and order details. No live order, gateway transaction or external notification was submitted in this test. The three empty QA probe files were moved to private storage. Checkout results apply to this representative product family.

## How to judge the 48-hour result

The cumulative live panel sample from 11:39:13 to 11:45:36 showed 439 www requests including 83 QA requests, zero web cron requests and zero 5xx responses. The first 13 consecutive starts lasted 2–3 seconds each. At the queue check, 52 WordPress events and 26 pending WooCommerce actions were all future-dated. This period is excluded from the formal post-change window.

| Baseline at 1 Jan 11:52 HKT | Recorded value | Qualification |
| --- | --- | --- |
| 48-hour lookback, available HTTP records only | 250,639 requests, 2,615 web cron, 440 × 503, 82 × 504, 17.56 × 503 per 10,000 | Logs through 10:59:59. The final 33 minutes and 28 seconds were pending. No records between 14:00 and 14:47 on 30 Dec. |
| HTTP within available resource minutes | 201,545 requests, 2,136 web cron, 222 × 503, 63 × 504, 11.01 × 503 per 10,000 | From 30 Dec 21:14 through 1 Jan 10:59:59. A subset of the row above. |
| Resource samples before activation | 2,299 minutes, mean 0.744 busy cores, peak load 55.25, worker p95 13 and peak 50, minimum available RAM 0.302 GiB | 47 detailed FPM readings missing. Two observed limit-counter increments. No evidence of a continuously empty queue during peaks. |

Use [the comparison runbook](../../SEO/WORDPRESS-CRON-MONITORING-20270101.md). The first study stops on 1 Jan at 21:14. The separate cron study runs 1 Jan 11:50 to 3 Jan 11:50. New Year traffic, existing plugin controls, FPM restarts and any subsequent OPcache adjustment can change the result. Compare matched hours and report missing intervals. No traffic control or further deployment follows automatically from this study.

## Recovery checklist

1. Identify the host, effective PHP version, active pool, current hashes and latest backup. Preserve newer work and confirm scoped authority before any rollback. The production CLI runner explicitly uses PHP 8.3.
2. For cron, inspect the control panel inventory, healthy timestamp, tick outcomes and actual due work separately. Use the private pre-deployment backup manifest and the approved recovery sequence. Restore only the labelled www configuration change after checking drift. Wait for active work to exit before removing the one matching panel entry. Never restore an old cron queue or store database.
3. For plugin control, check the ticket, installer state, ledger and exact installed hash first. Removing the filter could release a backlog. For tracking, restore the two files together using the paired backup instructions. Keep staging QA separate.
4. Recheck the relevant language paths, cart totals, checkout, privately intercepted mail, scheduler progress, server load and errors. Verify the original pause checksum. Preserve private backups, avoid global cache resets and keep both detection rules observational.
