# Elementor header and metadata investigation

20 December 2026, Hong Kong time. Staging only. [Paired data](MENU-MYSQL-STAGING-20261220.csv) · [Staging PHP](cc20-menu-stage.php) · [Earlier database investigation](MYSQL-AFTER-CACHE-20261220.md)

## What changed

Two Elementor widgets, 68a97c8d and 188e313, build four inner menus. The existing staging header replaces their output. Skip only that discarded work on cookie-free, parameter-free anonymous GETs to the homepage and product pages. Preserve the wrapper, replacement menus and the existing Smooth-Spin related-product behavior. No shared HTML cache, database edits to menus, product changes or WPML settings changes. An initial cookie check included synthetic PHP cookies and missed eligible pages. Measurements below use the corrected version checking incoming request headers.

The staging host, environment, header document, widget IDs, replacement callback, priority and preview file hash must match. Otherwise render normally. Exclude signed-in users, admin, AJAX, previews, feeds, embeds, password-protected content, cart, checkout and account. The existing Smooth-Spin optimization was already active for the sampled anonymous GETs. Production uses a different header implementation. Inspect its replacement callback and repeat the parity checks before any separately authorized production release.

## Results

One instrumented web request per language, route and version, in reverse order for the second pass. Medians across eight languages. SQL time is the sum measured in WordPress up to the footer, with instrumentation overhead. Menu figures cover both widgets together. Rows are returned to PHP from post metadata queries. The host measures account MySQL minutes and storage engine reads separately.

| Route | Menu queries | Menu metadata rows | Menu SQL ms | Widget elapsed ms | Page queries | Page SQL ms | First byte s |
|---|---:|---:|---:|---:|---:|---:|---:|
| Home | 26 → 11.5 | 767.5 → 0 | 28.56 → 15.77 | 94.87 → 27.13 | 312.5 → 299.5 | 121.99 → 102.76 | 1.755 → 1.691 |
| Bordeaux | 26 → 10.5 | 752 → 0 | 29.38 → 15.65 | 122.33 → 30.21 | 546 → 468 | 250.39 → 180.97 | 2.704 → 2.090 |
| Smooth-Spin control | 10.5 → 10.5 | 0 → 0 | 15.91 → 16.56 | 32.66 → 31.08 | 462 → 463 | 205.76 → 195.42 | 2.334 → 2.232 |

Across the 16 newly optimized requests, menu queries fell from 518 to 179, menu SQL time from 459.65 to 235.23 ms and returned menu metadata rows from 11,327 to zero. Each pair improved on menu query count and menu SQL time. Related products, warm caches and other server traffic can affect page totals. The control also varied. Avoid extrapolating account savings. The German homepage still used 554 page queries, only 10 in the menus. Check work outside the header separately.

## Verification

- English, Traditional Chinese, Spanish, French, Japanese, Korean, German and Russian. All 24 before/after headers were byte-identical. Each page's head contained the eight expected destinations and x-default. Simplified Chinese stayed hidden. Product JSON-LD and WooCommerce variation form payloads matched before and after on both products in every locale.
- Chrome replay of captured staging HTML with local staging assets at 1440 × 960 and touch emulation at 390 × 844 passed 48/48. Checked one header, menu toggle visibility, mobile opening and closing, three navigation groups, visible first links within the viewport, language dropdown with seven matching destinations, cart and currency controls. This isolates the UI from external scripts and payment services.
- The separate WordPress checks matched across 30 existing page/product records, plugin lists, 512 Smooth-Spin variation checks, 96 Bordeaux cart totals and 32 Smooth-Spin cart totals across USD and HKD. CLI bypasses the web optimization. No transaction or external payment. Existing Yoast access and refresh token notices appeared on both sides of the CLI check.
- English cookie, query-string and cart probes each retained all four native calls. After removing the temporary profiler, all 24 staging URLs returned the tested headers with no profiling output or menu placeholders.
- Local evidence under outputs/menu-db-20261220 includes report.py, clean.json, browser.json and the pre/final audits. Do not publish raw captures or credentials.

## Metadata spikes

Live read-only index samples on 20 December show 670 meta_key reads in the 345 seconds before 20:31:51, then 1,108,147 in 223 seconds to 20:35:34. A second 138,468 occurred from 20:37:18 to 20:37:29, compared with 36 immediately before and 12 immediately after. Only 950 further reads occurred from 20:37:29 to 20:50:52. No Action Scheduler last-attempt timestamps matched the sampled burst period. This cannot exclude other scheduled work or external traffic. Statement digest attribution was unavailable.

A staging read-only trace of four renders found an Elementor Pro popup check for _elementor_template_type using 1,555 session handler reads each time. Other sampled broad metadata queries used at most four each. The spikes did not recur in these tests. Session handler reads, rows returned and production meta_key index reads are different metrics. No popup, SKU, media, bot or indexing behavior was changed.

The latest host log ended at 19:59:57 when checked. The existing 48-hour monitor will compare aggregate route counts with adjacent windows using outputs/menu-db-20261220/metadata_windows.py. Lead and tail windows overlap adjacent controls. Compare per second, allow for request-start timestamps and SQL execution delay, and avoid inferring query ownership from traffic alone. If inconclusive, obtain a short, redacted statement sample during recurrence before considering database changes.

## Rollback

The local snapshot cc20-menu-stage.php is a copy of staging mu-plugins/cc20-render.php. Do not install both files. SHA-256 85416b4a1a83c198d61cbea599bf3b4f01b736fc89a6f2926263c9aad62f91e9. The pre-change snapshot is cc20-render.php in this folder and the private staging backup is ~/private/cc-homepage-stage/menu-db-20261220/original.php, SHA-256 3050659da3677e3e58a209330252d888a9919a420cc5235c2f5e4b43d49403e9. If rollback is needed, verify the environment and both digests, restore the original atomically on staging only, then repeat the header and commerce checks. The local guarded helper is outputs/menu-db-20261220/apply.sh with the undo argument.
