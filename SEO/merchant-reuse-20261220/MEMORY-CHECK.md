# Merchant memory comparison · 20 December 2026 HKT

## Recommendation

Keep the optimization. Sampled memory use shows no reason to buy additional RAM for this change. Capacity at peak concurrency remains uncertain.

## Staging

The [16 paired measurements](ram-results.csv) cover Smooth-Spin across eight languages and two render paths. A temporary staging-only probe selected either the previous two filter bodies or the deployed versions, sharing unchanged helpers and alternating request order by language. Each of the 32 serial GETs matched the earlier clean page's product graph and WPML alternates. The probe was removed, the staging plugin pair and backup were verified and the English product was checked again without instrumentation. No production code was changed.

On PHP 8.3, the probe saved peaks before the two filters, reset the per-request peak counters, sampled after the filters and combined both peaks at the end of the footer. This excludes later shutdown work. The PHP limit was 512 MiB. PHP usage and reserved allocation are different measurements.

| Metric | Median paired change | Largest increase |
|---|---:|---:|
| Additional used heap during Merchant filters above entry | −0.006 MiB | 0.131 MiB |
| Peak used heap through footer | +0.0007 MiB | 0.282 MiB |
| Peak PHP allocation through footer | 0 MiB | 4 MiB |

Peak allocation was unchanged in 13 pairs. The French template and Korean template increased by 2 MiB, and the Korean native path increased by 4 MiB. Both versions reached a maximum allocation of 100 MiB. One pair per language and path cannot separate small changes from run-to-run variation.

## Live account

The production PHP configuration specifies 512 MiB per request. PHP-FPM reported one completed last-request sample of 170 MiB, with no product identification collected. The hosting account's CGI memory controller has a 3 GiB limit. The provider restricts access to the actual current and historical peak usage counters. The hosting panel shows individual processes and CPU and MySQL charts.

[35 snapshots](ramhost.csv) taken three seconds apart from 23:26:31 to 23:28:13 HKT covered visible account web processes, including the staging tests. Combined resident sizes ranged from 1,205 to 1,520 MiB. Shared pages can appear in more than one process, and the sum excludes some account charges. This cannot establish exact free RAM. The available live PHP error log contained 12,408 lines and no matches for memory exhaustion. PHP-FPM had a zero queue in both readings, a historical maximum of 20 active workers and a cumulative max-children counter of 109 that did not change during the check. Saturation events do not establish RAM exhaustion or explain individual HTTP 503s.
