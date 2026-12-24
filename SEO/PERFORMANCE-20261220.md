# Crystocraft performance investigation, 20 December 2026

Read-only production investigation. Dates are Hong Kong time from the host access logs. No live settings, purges, DNS, content or scheduled tasks changed. See [previous audit](HOSTING-20261216.md).

## Burst evidence

| December | All requests | All 503s | PURGE requests | Product GETs with attribute options, failures / requests | Plain product GETs, failures / requests |
|---|---:|---:|---:|---:|---:|
| 16 | 159,666 | 3,295 | 36 | — | — |
| 17 | 134,754 | 110 | 8,014 | 0 / 253 | 54 / 18,708 |
| 18 | 141,997 | 226 | 2,975 | 0 / 267 | 124 / 24,635 |
| 19 | 155,972 | 310 | 3,226 | 173 / 745 | 89 / 23,361 |
| 20 through 08:59 | 51,335 | 64 | 0 | 36 / 456 | 14 / 6,535 |

Product GET sample uses the product, producto and produit path segments with an optional language prefix, excluding wc-ajax. Plain means no query string. Other query strings excluded from both columns. Rates are request weighted. The failure pattern changed across days.

On 19 December at 18:36, 20:51 and 23:06 there were 82, 61 and 82 failures respectively, accounting for 225/310. 170/173 failed variation GETs were in those minutes. At 18:36 a no-referrer Mac Chrome group comprised 184 GETs to 184 targets from 175 addresses. 167/173 variation failures that day shared a Mac Chrome 142 no-referrer signature. It cannot identify a service. Of 535 distinct variation URLs, 399 were requested only once. No 503 shared a minute with PURGE on the 19th. Earlier purges could still affect hit rates. On the 20th 59/64 failures occurred at 01:06.

Pool limit 20. Point samples saw 18–19 www children, including idle ones. These are not concurrency measurements. The accessible PHP-FPM config sends the error log to /dev/null. The logs do not establish saturation, throttling, queue depth or database latency. Cron lock is 300 seconds. At one check 26 Action Scheduler entries were pending, zero due, with three WP-Cron hooks due by 61–202 seconds. CLI startup included 289 queries with 39 active plugins. CLI runtime cannot stand in for frontend profiling.

## Public HTML measurements

Serial anonymous GETs with the same client, fresh connections, no cookies, no cache busters. Time to first byte in seconds includes network setup. SureCache status headers confirmed the result. These deliberately repeated samples cannot estimate the sitewide hit ratio.

| Page | MISS | HIT |
|---|---:|---:|
| Home | 3.51 | 1.07 |
| Smooth-Spin EN | 4.62 | 1.07 |
| Smooth-Spin ES | 5.14 | 1.07 |
| Metal pins DE | 5.47 | 1.14 |
| Smooth-Spin EN RCR option | 3.50 | 1.14 |

Home was still a hit at age 55 seconds. All four base URLs had the expected document language and nine distinct hreflang entries. English and Spanish Smooth-Spin had USD markup. Changing RCR to GLASS produced a distinct miss at 3.23 seconds with the correct selected option. Anonymous cart returned private BYPASS 200 and empty checkout private BYPASS 302 to cart. No signed-in, filled-cart, payment or switched-currency tests were run. No 503 was induced during sampling.

## Next experiments

1. Ask the host for historical active workers, queue, max_children events, throttling, slow requests and SureCache HIT/MISS/BYPASS totals at the burst times. Check verified crawler identity and feed schedules. Keep rules observational. The installed crystocraft-block-variation-urls.php records why variation URLs must remain accessible for Merchant Center. Do not block by user agent or collapse variant keys.
2. On staging, instrument bootstrap, database and external calls, template output, variation lookup and schema generation with aggregate timers. Compare anonymous misses against repeated hits on simple, quote-only and variable products. Test reusing duplicate variation lookups within a request only if measured. Compare rendered prices, offers and selected values. Ask the host about coalescing simultaneous identical public cache misses. This will not address bursts of unique URLs.
3. Test earlier discovery of the actual responsive main image on Smooth-Spin. Its HTML had no image preload, while home already preloads the hero. Confirm the LCP element and request waterfall first. Measure before and after at phone and desktop widths. Avoid duplicate image downloads.
4. Require parity for all eight language routes and hreflang targets, hidden Simplified Chinese, anonymous and manually switched currency, pricing and stock after updates, variation selection, engraving, checkout, shipping and cart isolation across two sessions. Keep login, account, cart, checkout, payment, session and AJAX responses out of shared cache. Preserve stock and price invalidation. Never warm the whole catalog. Roll back any experiment with incorrect markup, stale data or session leakage.

## Staging follow-up, 20 December

Only homepage-stage was changed. [Per-request measurements](PERFORMANCE-20261220-STAGING.csv) cover 12 serial authenticated HTML GETs per run, one per public language plus two extra EN/ES pairs. Same client and order, fresh curl connections. This measures response and HTML transfer, not browser LCP, JavaScript execution or SureCache on production.

| Median | Before | After | Final without temporary profiler |
|---|---:|---:|---:|
| First byte | 6.529 s | 3.287 s | 3.094 s |
| Complete HTML | 7.543 s | 4.351 s | 4.199 s |
| Last four EN/ES requests, first byte | 3.324 s | 3.106 s | 3.079 s |

Large drift within the first run. Median server time through init fell from 2.97 s to 1.22 s before the changed hooks ran. The full difference cannot be attributed to the changes. Median database execution through footer was 297 ms before and 263 ms after, across 634 and 527 queries. The largest query bucket was call stacks mentioning Elementor (about 296 and 237). Buckets can include downstream hooks. They do not identify a single slow plugin. Profiler removed and absence checked. No shared caches, cron, WPML records, currency settings or Elementor templates changed.

Staging cc-merchant-stage.php and cc-merchant-policy-stage.php now pass a complete map of already resolved variations to the adjacent shipping filter once per render. Exact parent and offers must match. The selected-offer path retains the original lookup. A first test caught an uninitialized array on fallback, fixed before rerunning the suite. Saved originals in ~/private/cc-perf-20261220 on the staging host. Alternating repeated-lookup and reuse paths in the same WooCommerce process across eight languages produced identical 32-offer arrays in 48 measurements. Median time for the two filters fell from 104.57 to 59.17 ms. Staging HTML had no Product offers before or after, unlike live. This saving applies when the schema generator runs. Check the staging template's woocommerce_single_product_summary hook and confirm browser output before any production release.

cc20-cc-image-fast.php preloads the existing responsive WooCommerce main image only on the eight Smooth-Spin base IDs. Explicit attribute or variation requests are skipped. Final responses had one matching href, imagesrcset and imagesizes per page. The hint starts within the first 400 characters and the image tag appears around 69–75k characters. The existing image was already eager and high priority. Confirm actual LCP and network reuse on phone and desktop before release.

All eight hreflang targets matched final URLs on all eight pages, x-default present, Simplified Chinese hidden. WPML mappings, product fields and generated schema fingerprints matched for 30 product/language cases. Catalogue snapshot unchanged. USD and HKD Bordeaux checkout review totals unchanged across 96 cases. Smooth-Spin matched 32 options across eight languages and two currencies (512 cases), including price and stock. First and last options yielded consistent cart totals across languages in 32 isolated checkout reviews. No payment, order, logged-in account or browser session test. Staging has a different active plugin set from production.

Local test scripts and evidence in outputs/dec19/merchant/speed. Before rollback check installed hashes against merchant.php, policy.php and cc-image-fast.php from that directory. Restore policy.orig as cc-merchant-policy-stage.php and merchant.orig as cc-merchant-stage.php and move the scoped preload file outside mu-plugins. Recheck hashes, languages and checkout before release.

## Smooth-Spin staging follow-up, 20 December

The eight staging pages had no Product in JSON-LD. The native WooCommerce generator was registered at priority 60 but the Elementor layout never fired woocommerce_single_product_summary. The existing WooCommerce product filter was never called. Production already emitted product data in the earlier check. Do not copy this fallback to production.

[Staging fallback](cc20-fallback.php) runs before WooCommerce emits footer JSON-LD. It checks the environment, staging URL, eight published variable product IDs, normal hook execution and existing product graph first. It batches child post, term and metadata reads for up to 40 variations and invokes the existing generator once. It does not replay the template or change prices. To roll back, verify SHA-256 565918f5fdad6f58cd080541512fdb9f999c40d19bc7c4aa026d18532734e326 and move mu-plugins/cc20-fallback.php outside that directory. This restores the missing-markup baseline. The temporary profiler was removed.

[Query comparison](SMOOTH-SPIN-SCHEMA-20261220.csv) across eight requests per version shows median queries through the footer of 522 with missing markup, 642 after restoring it and 522.5 after batching. The two repaired versions produced identical product graphs in each language. SQL timing is sensitive to server load. [Elementor timings](SMOOTH-SPIN-ELEMENTOR-20261220.csv) before repair were highest for product tabs (164 ms median), desktop and mobile navigation combined (140 ms), related products (86 ms) and add to cart (63 ms). Times include nested work. No template or menu was disabled.

Verified one Product per language with 32 distinct offers matching WooCommerce prices in USD, options, stock, SKU and URLs. Shipping references resolved with rates, currencies and delivery times, excluding Bahrain. Checked one selected variation per language for a single matching offer, SKU and group ID. The eight language targets and x-default stayed intact and Simplified Chinese stayed hidden. Product and inventory snapshots matched. USD and HKD results matched for 512 Smooth-Spin option cases, 32 simulated Smooth-Spin checkout reviews and 96 Bordeaux review cases. No orders or payments. These are local markup checks on protected staging, without Google validation.

### Browser measurements

[All 32 Lighthouse loads](SMOOTH-SPIN-LCP-20261220.csv) used a loopback replay of protected staging HTML with the restored graph and staging assets. One preload-off and one preload-on trial per language and device, alternating order by language. DevTools throttling at 40 ms, 40 Mbps down and 10 Mbps up, 2x mobile CPU slowdown and 1x desktop. No remote TTFB, external services or checkout requests. Two favicon sizes unavailable. These results isolate the preload, not the database change or live Core Web Vitals.

Median observed mobile LCP was 545 ms without and 570.5 ms with preload (4 of 8 faster). Desktop was 503.5 and 507.5 ms (3 of 8 faster). No consistent gain. Desktop LCP was a paragraph. Mobile measured breadcrumbs except Traditional Chinese and Korean, where a gallery thumbnail was largest. Staging fallback to original images can transfer 4,092,029 bytes for each of two different sizes of the same SpinWhiskey GIF. Check production thumbnail behavior before planning changes. Test small static gallery previews with full animations fetched on selection, preserving variation switching and zoom. Leave preload staging-only.

## Smooth-Spin static gallery trial

Staging only. [Gallery plugin](cc20-gallery.php) and [one-time thumbnail builder](cc20-gallery-build-stills.php). Run the builder via PHP CLI from the staging wp-content directory only if the output directory does not exist. It writes eight JPEG previews in mu-plugins/cc20-spin-stills from the four original GIFs, without modifying WordPress attachments. Keep the builder outside the web root. The 180 px thumbnails total 25,631 bytes and the 640 px posters total 227,301 bytes. The gallery retains the original full-size links and disables adjacent PhotoSwipe preloads. Activating an animated slide replaces its static poster. Six descriptions also have inline GIF widgets, now triggered by localized play links. German and Russian have no matching inline widgets.

No Elementor content, WPML settings or WooCommerce records were edited. To roll back, confirm the installed cc20-gallery.php SHA-256 is d1770c0de06bb4a632479396b7500a6730181ae174028dbb3c17affcf30c2152, move only that file out of staging mu-plugins and verify the original markup. Preserve the JPEGs for any cached HTML. Production was untouched.

Compatibility checks compared product graphs and language links for each base page and a selected variation against their previous versions. All eight JPEGs fetched on staging matched the assets used for browser replay. Staging blocks non-GET/HEAD requests by design. Verified the WooCommerce matching functions, stock and pricing in WordPress using WP-CLI in USD and HKD (512 cases), plus 32 simulated Smooth-Spin and 96 Bordeaux checkout reviews. No live cart, order or payment. Browser dropdown tests replayed the first and last option responses exported from staging WooCommerce locally, checking variation ID and main image on both viewports. No test disabled the server's POST restrictions.

[Gallery comparison](SMOOTH-SPIN-GALLERY-20261220.csv) uses fresh before and after staging captures, keeping the existing hero preload in both. Same loopback Lighthouse settings as above, one retained pair per language per device. Repeated runs with missing related-product media after fetching those assets. Related products can rotate. The observed medians are 14.49 to 3.88 MB mobile and 17.04 to 5.49 MB desktop, with zero initial GIF requests after the change. LCP was 527 to 542.5 ms mobile and 499 to 513.5 ms desktop. Three languages improved on each viewport. The transfer saving was consistent but there is no evidence of a general LCP gain.

Interaction tests used unique URLs and asserted the rendered language before thumbnail taps or clicks. All 64 selections loaded the expected GIF without requesting unselected GIFs. All 48 inline links played in the six languages with those widgets. First and last variations matched on all 16 device/language combinations. Raw test scripts and local evidence are in outputs/dec19/merchant/speed/lab.

## Smooth-Spin server and Elementor trial

[Per-language results](SMOOTH-SPIN-RENDER-20261220.csv) from 32 sequential GET requests to the protected staging host. One baseline then one optimized pass, followed by an optimized and a baseline pass in reverse language order. The second baseline retained the GIF safety change to isolate server work. All captures include the same temporary server timers. The first English baseline was unusually slow (7.65 s to first byte). The median of all 16 samples per configuration is reported below.

| Metric | Before | After |
|---|---:|---:|
| First byte from test client | 3.248 s | 3.184 s |
| Complete HTML from test client | 4.519 s | 4.366 s |
| Server time through footer | 2.300 s | 2.205 s |
| Queries through footer | 526.5 | 496.5 |
| Both menu widgets | 118.8 ms | 34.0 ms |
| Menu queries | 26 | 10.5 |

Both menu widgets together were faster in all 16 pairs. Query count fell in all pairs. First byte improved in 10 and complete HTML in 11. The reverse run's median first byte rose from 3.166 to 3.218 seconds. Host load varied. No general browser LCP or production improvement can be inferred. Primary widgets in the CSV sum inclusive time for menus, data tabs, product images, add to cart and related products. Some languages omit widgets. The first 1.1 s of PHP through wp_loaded was essentially unchanged.

[Rendering plugin](cc20-render.php) limits work to anonymous, query-free GET requests for eight staging products. It batches small related-product lookups and skips discarded inner WordPress menu markup only for two specific widgets in known header documents with the exact installed Crystocraft header implementation. A first trial with an empty return suppressed the replacement too. Discarded that trial and used a nonempty marker so Elementor runs its render filter. Verified identical full header markup without markers in every comparison. No shared HTML or session cache.

[Gallery update](cc20-gallery.php) keeps static previews in the DOM during GIF download and decoding, with a still on failure. Local browser replay checked the document language before each interaction. Tested dropdown opening on desktop and mobile, all four thumbnail selections, delayed GIFs (1.4 s) and simulated HTTP 503 failures. The GIF error was simulated locally only. The network replay used the same staging markup and assets as the gallery trial.

Rollback on staging only after comparing installed hashes. Move cc20-render.php (3050659da3677e3e58a209330252d888a9919a420cc5235c2f5e4b43d49403e9) outside mu-plugins. If reverting the image change as well, restore [previous gallery](cc20-gallery-before-render.php) under the original name cc20-gallery.php in place of c7d32daa6be8afccd40d87a4d19a0bace00f76a08c03a92f657b14107a755f3b. Do not install both gallery files. Recheck the header, product options, selected images and all eight languages.

## WordPress startup trial

[Results per language](SMOOTH-SPIN-STARTUP-20261220.csv) for 16 before/after comparisons on the eight Smooth-Spin pages. Two serial passes in each configuration with order reversed for round two. Startup is PHP request start through the beginning of wp_loaded. TTFB and full HTML transfer include the connection from the test client. The temporary timer recorded staging FPM at 25 MiB OPcache, full with 267 scripts cached, a cumulative hit rate of 4.73% and roughly 5,900 included files per page. Production uses a different PHP handler allocation. Do not infer production hit rate from this trial.

[Startup plugin](cc20-boot.php) skips only Timeline Widget and Essential Addons for Elementor during WordPress's initial plugin load for anonymous cookie-free GETs on the eight exact staging paths. No database activation changes. Both add-ons remain enabled for admin, sessions, queries and other routes. None of the checked page widgets required either add-on. Recheck after any template or product change. To roll back, verify SHA-256 ee3aed95768449dbc9af3a41e9fc370b954fe099b096498bfbae42418bd10847 and move only cc20-boot.php out of staging mu-plugins.

Medians across both rounds were 1135 to 1047 ms startup, 3148 to 2875 ms first byte, 4411 to 4149 ms complete HTML, and 221.85 to 201.60 MiB peak PHP memory. Each page included 120 fewer files. First-byte times improved in 12 of 16 comparisons. Round two's median full download was 100 ms slower despite lower startup times. The first baseline English startup took 4915 ms. Full response timing is variable.

Verification after startup trial: the temporary profiler was removed. All eight fresh HTML responses retained identical headers, WPML targets, Merchant Product data and widget lists. A test cookie restored the standard plugin assets in all eight languages. The offline mobile and desktop replay passed 64 animation selections, delayed and failed GIF checks, navigation and 32 dropdown selections using staging variation responses. WooCommerce server-side comparisons matched on stock, 512 option/currency cases and 128 simulated checkout reviews. Staging disallows browser POST and payments. No order was placed. Hosting panel showed all four maximum cache slots assigned, including the inactive newsletter-stage site. No hosting changes in this trial.

## Maximum OPcache slot transfer, 20 December 2026

After authorization, switched newsletter-stage from maximum to default OPcache and homepage-stage from default to maximum in the Station198 PHP Settings panel. Both stayed on PHP 8.3 FPM. All four slots remain allocated. No changes to www, b2b or cn. Both php.ini files were backed up under the account's private cc-perf-20261220/handler-before directory and compared byte for byte after the change. The inactive newsletter host still returned 403. If rollback is needed, set homepage-stage to default first and then restore maximum for newsletter-stage. Keep both PHP versions unchanged.

[Per-language measurements](SMOOTH-SPIN-OPCACHE-20261220.csv) on eight protected Smooth-Spin pages with two serial passes in each configuration, second pass in reverse order. Kept the anonymous startup optimization and gallery settings throughout. Collected time from PHP request start to wp_loaded, server time through footer, and client timings including connection for first byte and completed HTML. These are staging measurements, not live visitor LCP.

| Median | 25 MiB | 128 MiB warmed |
|---|---:|---:|
| Startup | 1064 ms | 300 ms |
| Server through footer | 2008 ms | 1072 ms |
| First byte | 2993 ms | 2098 ms |
| Complete HTML | 4216 ms | 3372 ms |
| PHP peak per request | 201.6 MiB | 80.3 MiB |

First request after the slot change was separately recorded at 2635 ms startup, 4357 ms first byte and 5727 ms complete HTML. Startup and first byte improved in 16/16 warmed pairs, complete HTML in 15/16. Excluding the unusually slow first baseline and its counterpart, median first byte fell from 2956 to 2102 ms. OPcache held 267 scripts before and 4809 after. Both pools reported full. Hit ratios from changes in FPM counters during the test windows were 4.6% and 82.6%, excluding the initial reading in each configuration. These are PHP code cache hits, not cached pages. The production host already had a maximum slot.

After removing the timer, all eight pages passed header, hreflang, 32-offer graph, selected variation URL and returning-cookie checks. Simplified Chinese stayed hidden. Inventory snapshots, 512 variation and currency checks and 128 simulated checkout reviews matched. Local mobile and desktop replay passed navigation, 64 gallery selections, 32 dropdown selections using replayed staging responses and delayed/failed GIFs. The initial fixed-delay test sometimes finished the GIF before the assertion, so the final test held each response until the poster check and then released it. No order, payment or live checkout was attempted.

## Live and staging PHP-FPM comparison, 20 December 2026

[Host counter samples](OPCACHE-LIVE-STAGING-20261220.csv) from the hosting provider's local OPcache status reader and php-fpm-status. Read-only, without deploying code, changing settings or resetting caches. From 12:12:45 to 12:13:56 HKT, alternating ordinary anonymous GETs of the eight localized Smooth-Spin URLs on both sites returned 200 in all 16 cases. Live included concurrent public traffic. Status measurements cover each whole PHP pool, not just these pages.

| Metric | www | homepage-stage |
|---|---:|---:|
| Interval hits / misses | 111354 / 103277 | 38504 / 8108 |
| Interval hit share | 51.88% | 82.61% |
| OPcache used / wasted MiB | 125.803 / 2.197 | 127.944 / 0 |
| Free bytes | 80 | 58944 |
| Cached scripts | 4177 | 4809 |
| Median first byte, eight requests | 3.279 s | 2.128 s |

Both 128 MiB caches reported full. Both 8 MiB interned string buffers were full. Live reported four memory-related OPcache restarts and a last restart on 18 December at 04:00:04 HKT. Neither pool restarted during the measurements. The live max-children counter remained at 107 with no queue in the snapshots. PHP versions, plugins and traffic differ. The performance gap cannot be attributed entirely to the PHP cache. Ask the host about higher per-site OPcache capacity before considering any paid upgrade. Do not clear the cache based on this alone.
