# Wholesale preview and Blog release | 21 December 2026

The [website design guide](../design-system/website/README.md) covers the graphite, cream and white palette and typography. The English Wholesale redesign went live on 22 December 2026. The Blog design is live in all eight languages. Shared Elementor settings and WPML records are unchanged.

## Wholesale

[Wholesale preview](https://homepage-stage.crystocraft.com/wholesale/) uses English page 66619 in group 71309. The page leads with the zodiac display, then collection guides, account access and enquiries. The production enquiry shortcode is absent on staging. The preview form is disabled. Live uses the original WordPress form.

The owner approved the English redesign only. Production already has English, German, Korean and Russian. Recheck the group before creating any missing Traditional Chinese, Spanish, French and Japanese pages via OC and DSH.

## English Wholesale release | 22 December 2026

[Wholesale](https://www.crystocraft.com/wholesale/) uses a scoped template in `cc-trade-r1` with loader `cc-trade.php`. It checks the live hostname, directory, page ID 66619, WPML group 71309, English language and native shortcode. Editor previews retain the original page. The shared header in `cc-home-20261213-r1/preview.php` now uses the published Wholesale pages for English, German, Korean and Russian. Traditional Chinese, French, Spanish and Japanese keep their local homepage enquiry sections. The four original pages had identical content and Elementor hashes before and after release. Simplified Chinese remains hidden.

The native `crystocraft_enquiry_form` creates a single-use token valid for ten minutes. Before release two anonymous visits received the same token. The English template sends private, no-store headers. Two independent visits then produced different tokens. The production shortcode passed token, nonce, source, sales recipient and guest and signed-in handler checks. Chrome checked field validation with submissions blocked. No enquiry was sent and inbox delivery was not tested. On staging the browser used a scrubbed local form fixture in place of the disabled preview.

Chrome verified section links and layout at 320, 390, 768, 1024 and 1440 pixels on staging and live. All five page images decoded. All 12 guide links matched published posts. HTTP checks returned 200 for those guides, Corporate Gift Solution, Contact, About and the portal. Cache refreshes targeted the four homepage and four Wholesale routes. The English refresh requests returned no status. Fresh public reads confirmed the correct menu, new template and cache headers.

Desktop and mobile menus passed in all eight languages. English clicks opened the redesigned page and form on both devices. Mobile clicks reached the three other published Wholesale destinations. Two anonymous requests to each of those three pages returned identical tokens within each language. The existing German, Korean and Russian templates remain unchanged pending separate approval for the cache fix. See `multi-token.log` and `nav4.log`.

Release files and checks are in `outputs/catalogue-20261222/wholesale-link/`. The production backup is in `~/private/cc-trade-20261222-en/original.php`. The staging header backup is in `~/private/cc-trade-link-stage-20261222/original.php`. To roll back, disable only the trade loader and reverse the trade routing line after comparing the current header with the installed hash. Preserve newer header edits. Refresh only affected paths. Disabling the loader also removes the English cache protection.

## Blog

[Journal preview](https://homepage-stage.crystocraft.com/blog/) uses English page 9919 in group 9919. It keeps the staging article feed and pagination, with a Dazzle Cut feature on the first page, topic navigation and revised story cards. The staging article inventory differs from production.

## Verification

See `outputs/wholesale-20261221/` for the staging-only loaders, templates, screenshots and checks. `wholesale-graphite.log` covers section navigation. `journal.log` covers the first two pages. Both layouts were tested at 320, 390, 768, 1024 and 1440 CSS pixels. `follow.log` covers playback, reduced motion, the feature destination and next and previous navigation. Neither loader runs on production.

## Journal release

[The Journal](https://www.crystocraft.com/blog/) uses the existing WPML group 9919. The scoped loader `cc-journal.php` reads the native Elementor cards and pagination. Its files are in `cc-journal-r1`. It depends on the existing live Dazzle Cut film and poster in `cc-story-r1`. The topics and featured page use verified local paths in `routes.json`. Refresh the routes when category translations, empty categories or permalinks change. The live chat widget remains in place.

The release workspace is `outputs/wholesale-20261221/journal`. Staging had five native Blog pages. The Korean, Russian and German previews used the staging renderer with public feed snapshots. All eight live languages passed first and second page checks including localized language links, image loading, film controls and page navigation. The English cache refresh needed a retry. The Russian tablet fix wraps only the Blog footer heading and related legal links. See `live-qa`, `en-repeat.log`, `ru-repeat.log` and `deep.log`. The remaining 14 listing pages also rendered the design. The 398 article entries across 30 listings match the published counts.

The original Elementor data is unchanged. To revert the layout, disable only the Journal loader and refresh the Blog listings. The original public pages were captured as `original-*.html`. The server release package is in the private directory `blog-9919-live-r1`, with the separate Russian stylesheet adjustment under `ru-wrap`. The final server checksums match the local `live1/all.sha`.

## Multilingual Wholesale release | 22 December 2026

The localized release replaces the previous homepage anchor fallback for Traditional Chinese, Spanish, French and Japanese. WordPress group 71309 contains English 66619, German 77895, Korean 69598, Russian 73969, Traditional Chinese 83380, Japanese 83381, French 83382 and Spanish 83383. Simplified Chinese stays hidden.

OC and DSH created four drafts in wOBzk14U8JdFmRBjA4Hs. WPML copied the English date on first publication. DSH stopped kwuebWAVid4wGqn22bS2 after Traditional Chinese and recorded a partial receipt. Native readback confirmed the page was published. The remaining three used refreshed snapshots in 2KQdZNQpoGac2F1BJdfP. The original publishing pause was restored. The original four content and Elementor hashes were unchanged. The four new native pages matched approved title, content and excerpt. WPML localized media IDs in the inherited legacy Elementor data.

The seven translated layouts and form labels are served by cc-trade-local.php and cc-trade-local-r1 under mu-plugins. Editing legacy Elementor content alone will not change these layouts. The template uses the existing enquiry shortcode and requests private, no-store responses. English-only stock guides are marked EN. Keep the English loader separate. Release files and checks are in outputs/catalogue-20261222/wholesale-link/intl. Server backups include ~/private/wholesale-links-20261222.json and ~/private/cc-trade-20261222-intl/original.php. For a rollback compare the current header against the manifest before reversing the trade route change. Disabling the localized loader exposes the previous Elementor content and removes its enquiry cache protection. Check form tokens and page languages after any change.

Public readback returned 200 and private no-store for all eight URLs. All five shared images returned 200. The two Traditional Chinese cache refreshes had no response code, but direct visits and both menu clicks passed. Chrome passed 16 checks at 1440 and 390 pixels, including the seven alternate language targets per page, form routing, nonce and changing token, required fields, invalid email and horizontal fit. POST was blocked and inbox delivery was not tested. The final pause file matched its original bytes and the PHP request queue was empty.
