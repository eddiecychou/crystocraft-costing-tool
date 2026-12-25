# Crystocraft public storefront · 25 December 2026

This record concerns www.crystocraft.com only. See [OC portal](../docs/reviews/OC-PORTAL-UX-20261225.md) for the separate Netlify release. Times below are UTC. Sydney was UTC+11 and Hong Kong UTC+8.

## Catalogue, stock and media

- Luxury Corporate Gifts uses the gold globe photograph and four translated shortcuts. The everyday tile uses the MagSafe wallet. The first page has a longer introduction, quotation guidance and FAQ. Keep product navigation separate from buying eligibility.
- The original English horse products 2053, 2322 and 2327 were retained, marked out of stock and excluded from catalogue/search. The final snapshot in outputs/horse-passport shows 24 translated parents. Staging may still contain the old products. Do not restore live stock from a staging snapshot. The unrelated proposed ten Ballerinas are on hold pending physical confirmation, particularly the spinning version.
- The Passport Holder tracker video is a product-page feature, independent of the shortcut thumbnail. Keep the translated narration, poster and watch link together. See outputs/corp-hub/urls.json and videos.log for 390 and 1440 px checks. A cached HTML response can precede a new video even when the asset works. Verify the rendered player, selected language, decoded dimensions and playback progress. Preserve the original media. See [video workflow](../docs/skills/PRODUCT-VIDEO.md).
- The first hub update fixed long translated headings, category tiles and mobile pagination. See outputs/Hub-UX/verified and live-report.html. That harness required four shortcuts only on page 1. A passing pagination check on page 2 did not prove banner parity.

## Published layers

| Layer | Confirmed evidence | Boundaries |
| --- | --- | --- |
| [Cool Charcoal](cc-screen-style/README.md) at 03:28 | Two files, 35 pages and 105 Chrome layouts. Staging tested gallery changes, variations, cart and checkout. | No enabled staging gateway. Browser test choices only. Live gateway settings matched. No charge or order. Newsletter launcher unavailable on staging. |
| [Product cards and enquiries](cc-gift-cards/README.md) at 03:58 | 12 staging and 48 production layout checks. Of 256 card appearances across both pages and eight locales, 174 showed quotation, 71 sold out and 11 retail. | Counts are appearances, not unique products. Retain WooCommerce prices and purchase eligibility. Only eight cached page-one URLs refreshed. No enquiries sent. |

## Operations and remaining work

C7 menu and WPML changes are recorded separately from C6 shipping. The saved C7 home and Bordeaux reports each show 16 of 16 checks passed across eight languages on mobile and desktop. See outputs/c7-2412 and outputs/c7-live. Keep C6 on staging. Do not infer production shipping changes from menu results. Keep database inspection, background task analysis, bot and autoload findings diagnostic until separately approved. The 48-hour observation and Delan follow-up remain independent of these visual changes. See [hosting handoff in Traditional Chinese](SESSION-20261224-25-HK.md) and [coordination rules](WEBSITE-PACING.md). Exclude deployment and QA windows when interpreting normal traffic.

The shared pause applies to bulk work. A one-off approval covers only its named files and necessary targeted refreshes. Preserve the pause marker, local lock, service-load checks, backups and cooldowns. Stop on a failed check, reconcile the installed hash and distinguish a stale response from an absent plugin. Never reset the global cache or restart a queue as part of a UI fix.

## Compact category pages · one-off update

The hosted cc-corporate-hub.php template controls the Luxury Corporate Gifts archive and the separate Passport Holder demonstration. The pagination change is restricted to the corporate archive. Page one keeps the full introduction, four shortcuts and FAQ on production. Subsequent pages keep the translated title, photograph and matching four shortcuts above the grid. They omit repeated introductory text and FAQ. Other product categories retain their own navigation. The sample of twelve other English archives is in outputs/Gift-cards/charcoal/compact/others.log.

The first staging pass caught a generic catalogue header wrapping the compact section. That wrapper reduced the width of the banner and left targets below 44 px. Replace the exact plain wrapper as a unit on paged views only. Staging also moved the first-page description under a disclosure. Verify its existing fallback there and check the full first page independently on production. A cloned German category used ID 435 instead of 449. The German fallback requires the exact corporate slug and a paged category. Do not assume a term ID is portable between sites.

Three public images were missing from staging. Copied only the missing award, glass and wallet thumbnails there without overwriting existing files. The staged release passed 16 Chrome layout checks across English pages 2 and 3 and German and Traditional Chinese page 2 at widths 320, 360, 768 and 1440. The live staging browser checked English page 3 at three sizes, confirmed five image decodes and four actionable tiles, and opened and dismissed the two-channel enquiry without sending.

Installed on www at 05:50:44 UTC. Only wp-content/mu-plugins/cc-corporate-hub.php changed. SHA-256 changed from f71bed7a86d265b7c53126e15b1bb90092a165379c0c168c6282b4d770408fed to 732f5176b36c9a02bbb576218ba235872b25cdb1194b6d693564c6b839115125. The previous live file is in the hosting account's private/cc-compact.YrpMaz/original.php. For rollback first check the installed hash still matches this release and verify the backup against the old hash. Under the same lock and load checks, lint and atomically restore that file only. Recheck the specific pages and leave the bulk pause intact. Staging had no previous corporate plugin before the first installation. Its intermediate backups do not represent the old live release.

Local evidence under outputs/Gift-cards/charcoal/compact/release includes the installation logs, staging exceptions, smoke logs, HTML readbacks and per-width checks. These are local working files. Keep host access details and private browser captures out of version control.

### Production readback

All ten URLs returned the expected HTML without a purge. Checked English pages 1–3, plus page 2 in Traditional Chinese, Japanese, Korean, German, French, Spanish and Russian. Compared each later page's four shortcut labels, image paths and destinations with the corresponding page-one navigation. The English first page retained the complete banner and FAQ. No bulk job was started and the pause marker matched before and after.

Chrome replayed the nine paginated HTML responses with captured assets and the product card script. All 36 combinations passed at 320, 360, 768 and 1440 px. Checked heading, alignment, horizontal overflow, target size, product images, card prices, purchasing controls and active page. A separate browser session against public English page 3 verified the five live images, trial clicks on the shortcuts and open/dismiss of the enquiry dialog at 360, 768 and 1440 px. The test did not submit an enquiry or follow every destination. These are browser viewport tests, not physical devices. Check later cached URLs individually if a visitor still reports old markup.

The self-contained screenshot gallery at outputs/Gift-cards/charcoal/compact/release/www/verified.html passed 27 image selections. The extra 320 px width is reported in qa.json only.
