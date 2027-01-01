# Crystocraft WordPress status · 1 January 2027

**The one-minute server scheduler is live. The bulk publishing pause is active. The 48-hour comparison is in progress.** Times below use Hong Kong time. Deployment and storefront evidence is from the 30 December–1 January session. Later operators should check actual state before making changes.

[Session timeline and recovery](../docs/reviews/WORDPRESS-SESSION-20270101.md) · [Monitoring instructions](WORDPRESS-CRON-MONITORING-20270101.md) · [Earlier website handoff](SESSION-20261224-25-HK.md)

## What is running

| Area | Last verified state | Operational consequence |
| --- | --- | --- |
| Hosting | European VPS with WordPress, WooCommerce and WPML on PHP 8.3. | The observed www pool reached 50 processes. Worker capacity depends on simultaneous CPU and memory demand. Do not assume 50 workers have reserved memory. |
| Cron | One hosting-panel job running the private PHP 8.3 CLI script every calendar minute from 1 Jan 11:33:28. A lock prevents overlapping CLI runs. Native WordPress scheduling becomes available if the scheduler stops reporting a healthy state. | Keep the 300-second WP lock, original events and Action Scheduler settings. An overdue check, a cron request and a completed callback measure different things. No extra WP-Cron ping service is needed. |
| Cache | www OPcache raised from 128 to 512 MiB and interned strings from 8 to 32 MiB on 30 Dec 21:45. All 16,229 keys were in use by 31 Dec 12:34. | The separate, previously authorised 64 MiB and 20,000-file follow-up is pending at this snapshot. Keep 512 MiB total. Record any reload separately in the cron comparison. |
| Plugin updates | The controlled plugin window went live on 31 Dec at 23:38. Only Yoast Duplicate Post is eligible, with specific version approval, staging, recovery copy and fresh safety checks. | At most one attempt per rolling 24 hours within the approved window. No production package was authorised by installation. WPML, WooCommerce, payments, shipping, Elementor and other plugins stay under manual review. Review security releases promptly. Independent vendor and host updaters need separate oversight. |
| Traffic | Both distributed-traffic rules remain observation-only. No blocking was added. | Review bursts alongside load, worker limits and shopping errors. A similar user agent or different IPs cannot establish intent. |
| CN and B2B | CN is in private cold storage. CN WordPress, PHP execution, web cron and automatic updates were retired. www and B2B both returned 200 at cutover. | Preserve CN archives, offline files and the final supplement. CN shutdown did not reclaim storage. B2B was checked as a public visitor only. |
| Mail | FluentSMTP now uses the new hosting provider’s mail server with the existing encrypted transport. The approved failed notices were accepted after recovery. | No repeat resends. SMTP acceptance does not prove inbox placement. The cron rehearsal used private mail capture. |
| Languages | Public EN, Traditional Chinese, Spanish, French, Japanese, Korean, German and Russian. Simplified Chinese remains hidden. | Check WPML mappings in both directions and translated attributes after any source save. Do not infer product IDs from staging. |

## Storefront and tracking

- **Checkout** — All eight language paths passed on the live Wedding Champagne Flutes family. All 128 combinations of eight variants, eight languages and USD/HKD matched before and after activation in the controlled checks. Separate public guest visits reached order review and payment options at US$110.99 in each language. All test carts were cleared. No payment or live order was submitted.
- **Order notifications** — The Korean language catalogues were added on staging. Eight isolated test orders progressed to processing, with one localised customer notification and one English staff capture per order. Live synthetic orders matched those languages. Duplicate staff triggers did not produce duplicate captures. No production mail transport test was part of cron deployment.
- **Consent and Wholesale** — The paired production files defer analytics until opt-in. Decline and withdrawal were checked. The lead event requires successful WordPress mail handoff and a short-lived, single-use receipt. Staging used the QA property with private capture. The live tracking replay intercepted outbound events. It cannot establish European audience coverage or inbox delivery.
- **Privacy** — The eight pages use the new Seabright Plaza address. German and Russian consent links were localised after the original analytics check. The final layout results reported zero overflow and offscreen elements at 360 and 1440 pixels.
- **Catalogue** — [Crystal Fabric Rose](https://www.crystocraft.com/product/crystal-fabric-rose-figurine/) and its [article](https://www.crystocraft.com/blog/crystal-fabric-rose-figurine/) have eight-language release records. Ordering is off. The [Snow Globe](https://www.crystocraft.com/product/custom-flat-snow-globe-ornament/) display and translation repair are separate releases. Interactive Medals remains a proposal in this handoff. Earlier releases are indexed in [SEO](README.md).

## Open work in priority order

1. Compare the next 48 hours from **1 Jan 11:50 to 3 Jan 11:50** with pre-deployment. Report 503s per 10,000 requests, 504s, web cron bursts, CLI scheduling, CPU, load, workers and queues. Flag missing coverage, holiday traffic and any cache or PHP changes. The original VPS study still ends 1 Jan at 21:14.
2. Investigate any overdue business work or repeated cron gaps before tuning. The pre-existing duplicate Hongkong Post rate actions were left intact. Confirm hook arguments, owner and recurrence before considering removal. No shipping or order actions were cancelled.
3. Keep the OPcache follow-up separate. Require verified backups, load checks and a scoped www reload. Read back the running values. Avoid repeating a completed adjustment.
4. Recheck uncached homepage response and layout movement once stable. The earlier Germany test recorded 5.340 seconds for the first HTML response and 0.183 seconds with an Age header. This one pair cannot isolate cause or establish typical page speed.
5. Review the plugin update queue and urgent advisories manually. Retain observation-only traffic rules. Investigate the earlier CPU incident separately from distributed traffic and the burst of cron requests during recovery.

## Before any new write

Use [website pacing](WEBSITE-PACING.md), [SEO Control Plane](../docs/skills/SEO-CONTROL-PLANE.md) and [WPML catalogue](../docs/skills/WPML-CATALOGUE.md) for applicable work. Keep the Workbench pause in place. A previous one-off release is not authority for a new one. Back up and hash the current target, stage the change, verify server load, follow the scoped write workflow and verify the hold again. Avoid global purges, forced cron execution, queue resets and restoring historical store data. Supporting evidence remains in the private operations workspace. Do not publish archives, customer data, screenshots of private panels or connection files.
