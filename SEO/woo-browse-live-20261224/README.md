# WooCommerce guest browsing · 24 December 2026

Published on www.crystocraft.com at 17:51 Hong Kong time. The new file is wp-content/mu-plugins/cc-browse.php. Its SHA-256 is `8ceb2ac83112f59bdcbb16437057e22374ec26cc80b5e5134d91234c1b27bc4a`. The production readback matched. The staging build was `689d4926b76f9c2c3dbbd0fe3fdbb34af8eca6353626943aba6ce7011d5f94c3`. The production file checks the live site, environment and installation path and omits the private preview's jQuery loading workaround.

- **2A** defers the two initial mini-cart checks on eligible empty guest visits. Existing sessions, cart pages and checkout continue through WooCommerce. A first drawer opening requests fresh cart data. A failed refresh can be retried by opening the drawer again.
- **2B** removes single-product gallery and variation assets from the reviewed English Corporate Gift Ideas category. Other category layouts are outside this release.
- **2C** skips unused custom-field assets on the homepage, reviewed category, quote-only listings and when the extension is disabled. The existing retail exceptions and product gallery code remain in place.

The two relevant production helper files matched staging. Installation checked the active custom-fields option and product classifications, verified PHP syntax and used a new file with an atomic rename. The cache observer checksum was unchanged. Only the English homepage, Corporate Gift Ideas category, custom flat Snow Globe, Bordeaux glass and wine decanter set of six were targeted for cache invalidation. All five returned HTTP 200. Other cached pages can retain earlier HTML until expiration. To roll back, verify the live hash and move only the newly installed file out of the plugin directory. Refresh affected URLs and verify again. The prior state had no cc-browse.php.

## Live measurements

Fresh Chrome contexts on the same computer. Each run used a 1440 × 950 desktop viewport and 390 × 844 mobile touch emulation on the same network. Two visits per page and viewport in each period, with the order of viewports reversed in the second round. The timing test used the normal public network, without mocked assets. Times are arithmetic means in seconds. The load event and largest contentful paint (LCP) measure different stages. The latter estimates when the largest visible element appeared. It can measure a different element on mobile.

| Pages and sample | Before load | After load | Before LCP | After LCP |
| --- | ---: | ---: | ---: | ---: |
| Desktop, all 6 pairs | 7.44 | 12.45 | 4.94 | 5.92 |
| Mobile, all 6 pairs | 6.24 | 7.57 | 2.95 | 4.09 |
| Both, all 12 pairs | 6.84 | 10.01 | 3.94 | 5.00 |
| Desktop, matching Age header presence, 6 pairs | 7.44 | 12.45 | 4.94 | 5.92 |
| Mobile, matching Age header presence, 4 pairs | 6.84 | 6.82 | 3.24 | 3.18 |

12 first views issued 24 background cart requests before and zero after. Script requests fell from 596 to 540. Each category visit kept the 16 product cards and dropped ten scripts. Each homepage and Snow Globe visit dropped two. No page JavaScript exceptions or HTTP 503 responses were observed in the timed sample.

Two second-round mobile requests had an Age header before but none after. Age is evidence of caching and its absence alone cannot establish a miss. The comparison retaining the same header presence matched the page, viewport and round. In these ten pairs first byte averaged 2.52 s before and 2.53 s after. Two desktop loads of 20.49 s on the category and 25.47 s on the homepage strongly affected the mean. Both remain in the results. This small live sample shows fewer background requests but no overall improvement in load time. It cannot isolate the cause of the delays. The [timing data](speed.csv) includes each pair.

## Shopping checks on production

Separate Chrome guest sessions used the website's real WooCommerce and currency endpoints at both widths. Browser automation blocked order submission, unrelated external services and unrelated writes, so these are checks through checkout review. No payment or transaction was attempted. The sessions were separate from the timing runs.

| Action | Desktop and mobile emulation |
| --- | --- |
| Open cart from empty guest state | Both deferred requests fired and the empty message appeared |
| Choose unavailable Rose Gold decanter | Variation 45049 remained disabled |
| Bordeaux Silver with laser engraving | Variation 49109, USD 75.99, one engraving field |
| Bordeaux Rose Gold without engraving | Variation 49112, USD 68.99, no engraving field |
| Add one glass | Cart showed one Rose Gold glass |
| Review USD checkout | USD 78.48 in cart and checkout |
| Switch to HKD | Same variation and quantity, HKD 612 in cart and checkout |
| Remove the test item | Both guest cart counters returned to zero |

Both currency changes succeeded. The four WooCommerce order reviews returned success with no validation errors. Each guest cart received a single addition and was emptied through its own mini-cart removal handler. No product, stock or pricing configuration was changed.

## Separate desktop follow-up

The two very slow load events did not repeat. Corporate Gift Ideas loaded in 6.84 s with 4.27 s LCP. The homepage loaded in 6.14 s with 3.69 s LCP. Neither response included an Age header. These additional visits are excluded from both the before and after averages.

In the rechecks, Google audience requests completed near the load event on both pages. Two font files also finished late on the category page. These are candidates for a closer look. They do not establish what delayed the earlier visits. Review the cache observer’s results and compare a larger set of visitor timings before making further changes.

Local evidence is in outputs/browse-2412/public. The publication and refresh logs, speed samples, checkout results and two follow-up measurements are recorded separately.
