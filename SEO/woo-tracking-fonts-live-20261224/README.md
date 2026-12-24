# Crystocraft storefront analytics and fonts

Published on 24 December 2026 at 18:48 Hong Kong time on www.crystocraft.com. No OC, portal, theme content, GA4 property, campaign, consent, order or pricing configuration changes were made. [Staging](../woo-tracking-fonts-staging-20261224/staging-results.html) · [Live measurements](results.html) · [Individual samples](speed.csv)

## Scope and readback

- Verified Header Footer Code Manager snippet 1, named GA, was active in the header on both device types and contained only legacy Universal Analytics. Backed up the exact row in the private hosting directory cc-guest-assets-live-2412 before setting just its status to inactive. Verified the complete row with that one difference. A new WordPress process confirmed inactive status and an identical checksum for the WooCommerce GA4 settings. The WooCommerce tracking script was unchanged from staging.
- Installed wp-content/mu-plugins/cc-guest-assets.php via an atomic rename after checking the production install, existing assets, staging source hash, PHP syntax and absence of a conflicting file. The loaded production file matched SHA-256 3d0a4a2e1bece7128fe25110a501f3d4a6a70ecff5b290f0ebeb7f2595373fec. The guarded public version uses the live domain, path and brand asset folder. All four font subsets matched staging. The filter retains other fonts and leaves Elementor imports alone if the shared bundle is unavailable, the path changes, or the visitor is logged in.
- Refreshed the homepage, Corporate Gift Ideas, flat Snow Globe and the eight Bordeaux glass URLs. All returned 200 for targeted invalidation. Other cached pages can retain previous markup until expiry. The existing cache diagnostic was left installed.
- Local run evidence is under outputs/browse-2412/phase3/live. Analytics requests for the checkout test were intercepted in Chrome. The speed runs used identical collection blocking before and after, fresh Chrome contexts, and two visits per page and screen width. Compare first-byte timings alongside LCP. The first desktop category retest waited 9.69 seconds for the first byte and reached LCP at 11.43 seconds. The next reached 1.08 and 2.48 seconds. Both remain in the summary.

## Independent recovery

Verify there have been no intervening edits. For the tracking change, compare the saved HFCM record with the current record before re-enabling only snippet 1 if necessary. For the font change, verify the published hash and move only cc-guest-assets.php outside the webroot. Refresh affected URLs selectively and check source, consent, guest product and checkout events, language-specific headings and the engraving option again. Never submit a test order on the live site.

## Post-release verification

All eight languages passed at desktop and mobile widths. Desktop and mobile guest sessions generated the expected GA4 product, add, cart and checkout events. A synthetic purchase and removal replay passed at both widths using the public tracker offline. No orders submitted. The desktop removal generated an event before a counter lookup timed out. Mobile cleanup encountered a 503. The guest sessions were closed without confirming empty state. Three language checks passed after hosting cooldowns.

The hosting log recorded HTTP 503 for 35 of 2,102 requests (1.7%) from 18:35–18:47 HKT and 64 of 2,086 requests (3.1%) from 18:49–18:59 HKT. The minute of publication is excluded. These are requests across the whole site, including automated traffic. Errors predated this release. The short windows cannot establish why the error rate varied.
