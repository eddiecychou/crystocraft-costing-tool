# Catalogue review · 22–24 December 2026

## Release overview

The following storefronts were released in eight public languages. Earlier staging entries below describe the state at the time of each review. Category publication and individual product availability are tracked separately.

| Area | Improvements and follow-up |
| --- | --- |
| Crystal Figurines, Crystal Rose Gifts and Crystal Flowers | Landscape heroes, rotating roses, collection navigation and localized product links. Keep the separate rose stock and engraving investigation distinct from the category release. |
| Weddings and Anniversaries, Crystal Music Boxes | Localized shopping guides, rotating ballerina footage and product translation follow-up, including the Carousel links. |
| Zodiac Signs and Birthstones | Full disk and individual sign footage, original birthstone images, product and horoscope links. Reused the existing Pisces article after checking WPML. |
| Crystal Animal Figurines and Chinese Zodiac Figurines | Rotating horse, animal selectors, coordinated video backgrounds and a lunar birth-year finder. |
| Unique Drinkware and All Products | Product demonstrations, collection navigation and separation of custom gifts from the retail catalogue. Swirl & Aerate was withdrawn separately. |
| Sacred Symbols | Revised angel and cross presentation, product scale checks and multilingual product links. |
| Gold Desk Accessories | Updated horse presentation and four wooden pen stands. Ordering and backorders remain off for the stands until finished stock is confirmed. |
| Crystal Suncatchers | Motion footage, seven interactive designs, application photos, two new native categories and 28 product translations. |

### Suncatchers verification

The [56-row product register](SUNCATCHERS-LINKS-20261224.csv) records the English source ID, translated ID, canonical URL, visible language-link count and gallery count per page. All seven products have eight language versions. The 392 visible links exclude the current language. Chrome exercised each selector on all eight archives at 1440 and 390 CSS pixels. The long teardrop option retained its WooCommerce value and displayed USD 25 in the four translated forms. No test purchase was made.

For future releases use the [catalogue skill](../docs/skills/WPML-CATALOGUE.md), [lessons learned](../docs/skills/LESSONS-LEARNED.md) and [server load instructions](PUBLISHING-LOAD-20261222.md). See the separate [Contact and footer record](CONTACT-ICONS-FOOTER-20261221.md). The detailed release history follows.

## Weddings and anniversaries · Live release, 22 December 2026

The owner approved the [Weddings and Anniversaries category](https://www.crystocraft.com/product-category/crystocraft-crystal-wedding-anniversary-gifts/) in eight languages. The first page of WPML family 17405 uses one isolated archive template. Only the public host, language and category combinations in the production map can load it. The approved staging text, 1440 × 960 photograph and engraving photo were preserved. German, Korean and Russian category IDs were remapped for production. Guide suggestions match the approved preview. Existing English product titles on some translated grids were retained. The bulk publishing pause remains in place.

The production WPML and product snapshots matched before activation and after the targeted cache refresh. The three shared archive files were backed up and their checksums remained unchanged. Six targeted refresh requests returned 200. English and Traditional Chinese returned no refresh status. Chrome received the new template on both normal public URLs. No global purge was performed.

All eight public pages returned 200. Chrome passed 40 checks at 320, 390, 768, 1024 and 1440 px, including 16 guide jumps and keyboard FAQ checks on desktop and mobile. All 128 product cards matched their previous order, links and visible copy. Their thumbnails loaded, along with both editorial photographs. The 56 language options, canonical URLs, alternate tags and 31 localized guide destinations were verified. The final server sample showed two active PHP workers out of eight and no waiting requests.

Evidence lives in outputs/catalogue-20261222/release-wedding/. See Weddings-and-Anniversaries.html, links.log, preview.log, live.log, audit.log, wp-scan.log, wp-immediate.log, wp-after.log and pkg/manifest.sha. For rollback, verify the installed package against the manifest in /home/crystocraft/private/cc-wedding-34377c1429169b, then move only cc-wedding.php out of the active MU plugin directory. Refresh the eight category URLs and verify the previous archive. Keep the versioned image available until cached pages expire. The shared files in the private before directory should not need restoring.

## Crystal Flowers live release · 22 December 2026

The approved [Crystal Flowers archive](https://www.crystocraft.com/product-category/crystal-figurines/crystocraft-crystal-flowers/) uses a 12-second film of the gold-stem topaz and ruby sunflowers, a matching still and a tulip gift guide. The template checks both language and term ID for the first page of WPML family 17451. Live Korean has a distinct term (389). The before and after category and WPML snapshots matched. No product, inventory, shared menu or checkout changes were made.

All 56 guide destinations returned HTTP 200 at launch. Eleven product links initially used English content in the visitor’s storefront language. The follow-up release below replaced these links.

The host backup is in `cc-flowers-e6796a2d2b5d32/before` under the private directory. For rollback, check the release manifest, move only `cc-flowers.php` and then `cc-flowers-r1` out of the active MU plugin directory, and refresh just the eight category URLs. The three shared files matched their original hashes after installation. English and Traditional Chinese returned no cache refresh status. Subsequent public page loads confirmed the new version on both.

All eight public URLs returned HTTP 200. Chrome passed 40 layout checks at 320, 390, 768, 1024 and 1440 CSS pixels. Playback, pause and resume, 16 desktop and phone guide jumps, keyboard FAQs, 56 language choices, canonical URLs, alternate tags and all 128 first-page product cards were checked. The existing fixed WhatsApp button can briefly overlap text as it scrolls past on phones. It remains enabled. See `outputs/catalogue-20261222/release-flowers/` for Crystal-Flowers.html, live.log, audit.log, wp-after.log, activation.log and refresh.log.


### Crystal Flowers product translations · 22 December 2026

The owner approved publication of verified items. OC and DSH processed 11 WPML translations in two steps per language. The Spanish bluebell already existed (36267) and stayed in place. The four English sources are sunflower 1938, gold tulip vase 1911, bluebell 2155 and double poinsettia 5438.

| Archive | Sunflower | Tulips | Bluebell | Double poinsettia |
| --- | --- | --- | --- | --- |
| [Traditional Chinese](https://www.crystocraft.com/zh-hant/product-category/水晶擺件/水晶花擺件/) | [82911](https://www.crystocraft.com/zh-hant/product/水晶向日葵擺件/) | [82912](https://www.crystocraft.com/zh-hant/product/鍍金水晶鬱金香花瓶/) | [82913](https://www.crystocraft.com/zh-hant/product/水晶風鈴花擺件/) | [82914](https://www.crystocraft.com/zh-hant/product/雙朵水晶聖誕花盆栽/) |
| [Japanese](https://www.crystocraft.com/ja/product-category/クリスタルフィギュア/クリスタル花/) | [82931](https://www.crystocraft.com/ja/product/クリスタルのひまわり/) | [82932](https://www.crystocraft.com/ja/product/クリスタルのチューリップと花瓶/) | [82933](https://www.crystocraft.com/ja/product/クリスタルのブルーベル/) | [82934](https://www.crystocraft.com/ja/product/クリスタルのポインセチア二輪/) |
| [Spanish](https://www.crystocraft.com/es/categoria-producto/figuras-de-cristal/flores-de-cristal/) | [82935](https://www.crystocraft.com/es/producto/girasol-de-cristal/) | [82936](https://www.crystocraft.com/es/producto/jarron-dorado-con-tulipanes-de-cristal/) | [36267](https://www.crystocraft.com/es/producto/figurita-flor-de-cristal-regalos-campanilla/) | [82937](https://www.crystocraft.com/es/producto/maceta-con-dos-flores-de-pascua-de-cristal/) |

| Language | DSH draft batch | DSH publication batch |
| --- | --- | --- |
| zh-hant | S1q2wbyFR6lbX8iFn2L6 | 1UOmW6uK7PKQMLuvYvSt |
| ja | mbNolQR8paVcChhXmNqS | pdqjxCqHPIYEDHidJc9m |
| es | 00W9298ZwHlopwzkYE0r | zZ7xnrkCioCYdO1PpEIz |

The first Japanese and Spanish draft attempts timed out or returned 503. The database showed no new products from those attempts before retry. WPML assigned local image IDs during synchronization. Comparing attachment paths and hashes confirmed the original files. The 21 source and existing translation records matched the pre-release audit for content, language mapping and commercial fields. Simplified Chinese remained hidden.

The public check covered all 32 product pages in the four families, their language menus, canonical URLs and alternate tags. The 47 new variations matched the English storefront for options, displayed prices and availability. The three archive guides linked to all 12 local products including the existing Spanish bluebell. Both pages of each catalogue returned 17 distinct products. Each featured flower appeared once and its card linked to the intended language. The Russian bluebell returned HTTP 503 once and HTTP 200 on retry. No order was placed.

Evidence is under `outputs/catalogue-20261222/flower-products/`. See `category.log`, `page2.log`, `storefront.log`, `final-links.log`, `live-family.jsonl` and the publication receipts. The private host backup folder `cc-flowers-draft-20261222` holds the pre-draft database backup and `routes-before.json`. Only the archive route map changed in the template package. Its new SHA-256 is `9b31ff2d750d21e8bdc85bdda9bfd5f980663eedd64cc1e564ff70c8b606958f`. For a link-only rollback, check the current hash and the saved map against the previous manifest, restore only that map and refresh the three archive URLs. Review product publication separately through OC and DSH.

## Crystal Rose Gifts live release · 22 December 2026

The approved [Crystal Rose Gifts archive](https://www.crystocraft.com/product-category/crystal-figurines/crystocraft-crystal-rose-gift/) is live for WPML family 17447 in English, Traditional Chinese, Japanese, Spanish, French, Korean, German and Russian. The isolated template uses the approved trio video, its poster and the full rose photograph. Only the first category page in each language is eligible. The before and after WPML and category snapshots matched. No changes to products, stock, translations in the database, shared headers or checkout.

The 48 selected destinations returned HTTP 200. The German and Russian single rose and heart rose products use WooCommerce’s English content fallback within those locales. The Korean heart rose translation 70583 is a draft, and its URL returned 404. The Korean guide features the published rose and crystal heart wedding favour 70537. For the sold-out fallback card 2345, the template removes the broken links and displays a sold-out label with a clearly marked related design link while 70583 is a draft. Revisit the guide when that product is published. The source Korean 404 remains outside this archive. Other card links were unchanged.

The release uses the private backup directory cc-rose-c98006ec62d0bd/before on the host. Verify the release manifest before rollback and move only cc-rose.php and cc-rose-r1 out of the active plugin directory, loader first. Refresh the eight affected paths only. The English refresh reported no status but all eight public pages returned 200 and showed the new release. Chrome confirmed 40 public layout checks, 16 guide jumps, keyboard FAQs, video playback and controls, 15 cards per page, all 56 language choices and the alternate tags. The mobile scroll needed more than 580 ms to settle. See outputs/catalogue-20261222/release-rose/Crystal-Rose-Gifts.html, live2.log, audit.log, wp-after.log, activation.log and refresh.log.

## Crystal Figurines and shared footer follow-up · 22 December 2026 HKT

The owner requested removal of Size and price, a linked Bohemia Crystal explanation and separation from the corporate trophies range. The live guide now shows Personalisation and Music boxes in two columns on desktop and stacked on mobile. The glass answer describes the choice of Bohemian glass for clarity and colour and the octagonal Dazzle Cut’s 16 facets per side. Each localized destination returned 200 and had the expected WPML alternate. The trophies page itself is unchanged. All eight category pages passed at 390 and 1440 CSS pixels, with matching product links, language links, FAQ counts and footer links.

The shared Elementor footer adds Instagram, YouTube and Facebook before the legal row, using the Contact page’s original charcoal SVGs, approved links and localized navigation labels. The first staging hook did not render. The tested filter runs on the assembled footer, keyed to its legal section and trademark widget. Keep those IDs in mind if replacing the footer template. The new module is independent of the category template. The public page checks cover the shared footer in all eight languages, not a crawl of the entire site. Old cached pages can retain the previous footer until refreshed. The targeted refresh log had nine missing response codes on the first 16 URLs. Public browser checks are the source of truth.

Under `outputs/catalogue-20261222/release-fig`, see `trim-links.log`, `trim-activate.log`, `trim-live.log`, `confirm-trim.log`, `styled.log`, `sample-followup.log` and `Guide-and-footer.html`. Earlier screenshots and manifests refer to the initial release. Use the fully loaded homepage checks instead of the early screenshots captured before Elementor finished loading its styles.

The previous guide package is in `cc-guide-footer-2c383f17f7954b/before` in private hosting storage. For rollback verify `trim/changed.sha` and `trim/footer.sha` on the active site first. Restore only the backed-up guide.php, look.css and text.json for a guide rollback. Move the new cc-footer-profiles.php out of the active directory only for a footer rollback. Recheck affected URLs and language links after targeted refreshes. No global cache flush was requested.

## Crystal Figurines live release · 22 December 2026

The owner approved the higher-contrast close-up and publication in eight languages. The release covers only the first page of the [Crystal Figurines archive](https://www.crystocraft.com/product-category/crystal-figurines/) in WPML family 17403. It uses an isolated website template with localized interface and guide text keyed to the existing WPML language and term. It makes no edits to WordPress terms, translation assignments, Elementor records, WooCommerce products or the header. The approved hero and original detail match the staging asset hashes. No superseded detail variants were installed.

Staging lacked the German and Korean category records. The preflight rendered the localized templates on captured live page markup for all eight languages. A Korean range originally overflowed at 320 px. The scoped CSS now permits line breaks between prices. All 40 private checks passed before activation. The existing archive plugins were backed up and their hashes were verified.

On live, English, Traditional Chinese, Japanese, Spanish, French, Korean, German and Russian passed Chrome checks at 320, 390, 768, 1024 and 1440 CSS pixels. The guide jump and five keyboard FAQ controls passed at 390 and 1440. Both archive images loaded. The 56 language choices and all alternate URLs matched, and the 80 related destinations returned 200. First-page product IDs and links were unchanged. Some existing product names are still in English on translated grids. Six targeted cache refreshes reported 200. English and Japanese gave no status, but both returned the new content on public requests. No full cache flush.

Evidence and release files are in `outputs/catalogue-20261222/release-fig/`, including `pkg/manifest.sha`, `wp-before.log`, `post-check.log`, `activation.log`, `live.log`, `audit.log` and `Crystal-Figurines.html`. The host backup is `/home/crystocraft/private/cc-figurines-87a7477b8a28fe/before`. For rollback check the installed files against the release manifest and the original plugins against `before/previous.sha`. Move only the matching new `cc-figurines.php` loader outside the active directory, keep the static assets until cached pages expire and refresh the eight archives. Recheck the headings, language links and product grids.

## Search priorities

Search Console and GA4 data cover 20 November through 17 December 2026. Of 214 first-page URLs, 59 had a search click or organic session. English Crystal Figurines led with 60 clicks and 2,620 impressions, followed by the English shop with 20 clicks. The audit covers 206 product category pages and eight shop pages across eight languages. All returned HTTP 200 with one H1. The first grids contained 2,753 cards.

Review the empty Korean Forever Rose archive and the Spanish and Traditional Chinese gaps for Trinket Trays, Crystal Suncatchers, Zodiac Necklaces and Evil Eye. The two other gaps are discontinued Swarovski categories in French and Spanish. Identical English titles on 112 archives warrant editorial checks before translation. No translation records changed.

## Preview and checks

- Staging has matches for 176 of the 214 live URLs. The review targets the first archive page and excludes discontinued Swarovski archives. The existing WooCommerce grid and sorting remain. Longer copy sits in an expandable section.
- The revised catalogue uses the [WordPress website system](../design-system/website/README.md) and its scoped stylesheet. Browser checks covered 14 pages at 320, 390, 768, 1024 and 1440 pixels. The site’s Chinese and Japanese H1 line spacing remains at 1.45. The English figurines grid begins around 722 pixels down on a 390 pixel phone. The earlier live capture started around 972 pixels down.
- The new landscape hero uses TNA_6845.JPG from the 202009 Crystocraft-Thomas selection. The head, hands and skirt stay visible. The owner confirmed the feature visible below the skirt in TNA_6871.JPG is the music box base. The first retouch erased the base and a second retouch incorrectly inferred a leg. Both are superseded. The English guide now uses wide-skirt.webp, verified byte for byte against a fresh proportional 1440 × 960 WebP export of TNA_6871.JPG. The browser lifts shadow tones with a component transfer filter. There is no added drop shadow or geometry change. See originalqa.log for all five widths. The separate AI-assisted hero remains unchanged. Review against the originals before release. No private customer photos were used.
- The English figurine guide replaces the existing guide callback only on that first archive page. Eight subject links, music boxes and trophies returned HTTP 200 on staging. No canonical tags were found there. Five native FAQ controls opened and closed from the keyboard at each width. The guide anchor lands 136 CSS pixels below the viewport top. The guide directs visitors to current product prices and omits the unverified claim about lead content. Other translations retain their own copy.
- The staging menu moves Ancient Cultures and Spinning Ballerina to Crystal Favourites. Eight languages passed menu placement checks at four widths. Staging lacks the Korean and German Ancient Cultures translations and uses English there. Both destinations have working localized URLs in all eight languages on live.

## Evidence and rollback

Local evidence lives under `outputs/catalogue-20261222/`. Open `Shop-review.html` for phone and desktop comparisons. The report passed the preview and filter tests. Check `catalogue-audit.csv`, `title-review.csv` and `missing-categories.csv` for details. Use `fullcheck.py` for saved check results and `review-check.cjs` for the interactive report.

Run `node webcheck.cjs` for the saved design checks. See `anchor10-recheck.log` and `guide-links.log` for the guide. Check the installed files against `v13.sha` before rollback. The backup recorded in `update13.log` precedes the contrast adjustment to the guide’s colour curve. The underlying WebP remains unchanged. See `contrastqa.log` for the five width checks. The backup in `update12.log` precedes the return to the original photo. Do not publish the previous generated detail variants. The backup in `update11.log` precedes the detail image correction. The backup in `update10.log` precedes the anchor spacing adjustment. The backup in `update8.log` precedes the new guide and hero. The original staging menu is preserved in the private directory recorded in `stage.log` as `menu-before.php`. Restore only matching review files after checking for concurrent edits. Any live release needs owner review and a fresh live WPML map. The staging plugin has site-specific guards and IDs.

## Crystal rose gifts · English staging preview · 22 December 2026 HKT

[Review the English rose archive](https://homepage-stage.crystocraft.com/product-category/crystal-figurines/crystocraft-crystal-rose-gift/). Only the first English product category page for staging term 60 uses this preview. The other languages and production remain unchanged. The standalone preview uses the existing catalogue stylesheet and the original full-rose photograph in the personalisation guide.

The hero uses frames 256–368 of Rose - Small.mp4 from Work/Video/2019 Product Video Raw. It turns gently forward and back, starting face-on. The silent 640 × 480 H.264 file runs 224 frames at 24 fps (987,234 bytes). A 37,434-byte first frame remains visible until playback starts. Reduced motion and data saving default to the still. The film pauses when offscreen.

Chrome checks at 320, 390, 768, 1024 and 1440 px showed no horizontal overflow. The 15 original product IDs stayed in order, all nine alternate tags matched, six linked destinations returned 200, and the guide jump, FAQ disclosure, pause, replay, loop and price sorting worked. The Spanish archive did not include the English preview. The original and revised pages both reported a jQuery Migrate error. Price sorting retained all 15 listings. No shared scripts were changed.

Evidence in outputs/catalogue-20261222 includes rose/pkg/manifest.sha, rose/measure.json, rose/qa.log, rose/control.log and the rose/top and rose/guide screenshots. The staging-only install added cc-rose-review.php and cc-rose-review/ under mu-plugins. To roll back, verify the hashes and move only those additions out of the staging plugin directory, PHP first. The install left the existing catalogue plugin in place.

### Three rotating roses · English staging revision

The new hero replaces the isolated bloom with full views from the original Mid, Large and Small rose turntable videos. The tallest piece is centred. The presentation shows different silhouettes and is not a scale diagram. The three shots turn together and reverse before the source cuts to close-ups. One silent H.264 file runs for 12 seconds at 24 fps (752 × 500, 1,288,884 bytes). A 38,075-byte still shows the same composition. The pause button sits above the smallest flower.

The staging check covered the whole frame at 320, 390, 768, 1024 and 1440 px. Playback crossed the loop point, with all 15 product IDs and nine alternate tags preserved. The same pre-existing jQuery Migrate error remains. No live changes were made. The current package and evidence are under outputs/catalogue-20261222/rose/trio. Check pkg/manifest.sha, edge-qa.log and the desktop and phone captures. To return to the single rose, verify the current hashes and restore the PHP backup recorded in trio/install.log. The original two media files remain available. The backup recorded in trio/edge.log is the first trio layout.

## Crystal Flowers · English staging review

[English Crystal Flowers preview](https://homepage-stage.crystocraft.com/product-category/crystal-figurines/crystocraft-crystal-flowers/) applies to the first English category page only (term 64, WPML family 17451). The landscape slideshow presents three original product photographs at a time and rotates through five designs. The central name links to the corresponding product. No new product angles were generated. The guide uses the overhead photograph of the five tulips and links to individual flowers, the rose category, Crystal Figurines and Crystocraft Bohemia crystal.

Chrome checks covered 320, 390, 768, 1024 and 1440 px. All five widths kept the title clear of the flowers, the pictures proportional and the guide reachable below the header. The slideshow passed keyboard navigation, pause, autoplay and reduced motion tests. The 16 first-page product IDs and their order, the page two product and nine alternate tags including x-default matched the pre-change captures. Price sorting worked. The eight linked destinations returned 200. No stock, engraving, order, WPML or production settings were changed.

The saved original HTML reproduced the jQuery error and the blocked WooCommerce background cart refresh. The second page also requested a missing animation file, lf30_d2wxjgy7.json, referenced by both original captures. The staging Korean route uses the English category ID and is absent from the original language menu anchors despite an alternate tag. Recheck that mapping before any multilingual release. Evidence and rollback instructions are under outputs/catalogue-20261222/flowers in README.md, qa.log, baseline.log, install.log and the top and guide screenshots.

### Crystal Flowers video revision · English staging only

The [staged hero](https://homepage-stage.crystocraft.com/product-category/crystal-figurines/crystocraft-crystal-flowers/) replaces the slideshow with a 12-second silent video edited from the two original WooCommerce gold-stem sunflower photographs in topaz and ruby. The full view dissolves to a closer view of the settings. The owner identified the silver daisy as discontinued and excluded the chrome sunflower. Neither appears in the film or the featured links. Tulips replace the daisy in the guide. No catalogue records were changed.

The 960 × 600 H.264 video weighs 1,309,277 bytes and its matching JPEG weighs 65,112 bytes. The browser test delayed the video request to confirm the still appears first. Playback completed a full loop, paused offscreen and resumed on return. The controls were repositioned away from the petals on small screens. Checked at 320, 390, 768, 1024 and 1440 px. The first-page product IDs, order and nine WPML alternate tags were preserved. The previous staging warnings are still present. See outputs/catalogue-20261222/flowers/README.md for rollback and film/qa.log, film/pkg/manifest.sha and film/top-*.jpg for the current evidence.

## Weddings and anniversaries · Protected staging review

[English preview](https://homepage-stage.crystocraft.com/product-category/crystocraft-crystal-wedding-anniversary-gifts/) and [Korean preview](https://homepage-stage.crystocraft.com/ko/product-category/crystocraft-crystal-wedding-anniversary-gifts/) belong to WPML family 17405. Search Console recorded 1,735 impressions and 18 clicks across the eight category URLs from 20 November through 17 December. Traditional Chinese led with 14 clicks and 15 of 19 GA4 organic sessions. The guide covers crystal, silver and gold anniversaries and shows the date engraved on the foot of a champagne flute.

The isolated staging template passed 40 layout checks and 36 guide jumps. All 31 linked destinations matched the expected language and ID. The original 128 first-page product positions and 72 alternate entries matched. The earlier desktop offset check for German, Traditional Chinese and French was superseded by a passing retest. The original staging Korean menu restriction, some English store strings, jQuery warning and blocked background cart refresh remain. No production change. Before release remap each product and category on live and review current availability. The publishing pause remains in place.

See outputs/catalogue-20261222/wedding/ for Wedding-review.html, README.md, verified.log, spacing-check.log, links.log, replay.log, after.sha and the staging rollback procedure.

## Crystal Music Boxes · English staging preview, 22 December 2026

[Review the Music Boxes category](https://homepage-stage.crystocraft.com/product-category/crystocraft-music-box/). The English first page of term 24 in WPML family 17411 pairs the full ballerina and music box base with a close view of the crystals as the skirt turns. Both views come from the original 2019 Ballerina film. The eight-second silent loop has a matching still, a pause control and a reduced-motion mode that waits for Play. The guide below the products explains the mechanism and links to the Ballerina, Mini Violin and Carousel.

Chrome checks at 320, 390, 768, 1024 and 1440 px found no overflow. All 16 first-page product IDs and nine WPML alternate tags matched the original. The three featured links returned 200 with the expected product IDs and cart controls. The still remained visible during a delayed video response. Pause, resume, offscreen pause and reduced motion passed. A replay of the original HTML reproduced the same jQuery warning and blocked cart-fragment request as the preview. No shared scripts or checkout settings changed.

Evidence is under outputs/catalogue-20261222/music/ in qa.log, baseline.log, replay.log, top-*.jpg, detail-*.jpg, guide.jpg and pkg/manifest.sha. Staging only. For rollback, compare the installed checksums to the private cc-music-film-a8eed008a3c395 manifest and move the newly added cc-music-review.php out of the staging mu-plugins directory first. The separate cc-music-film directory can then be archived privately. Keep the shared catalogue template and stylesheet intact.

## Weddings and anniversaries · Traditional Chinese products, 22 December 2026

The owner authorised guarded DSH publishing for the 14 English fallbacks on the original first page. The pre-release live database backup passed checksum verification. Four OC draft batches and four publication batches completed. Publication requests changed only the status of verified Traditional Chinese drafts. The bulk pause was restored. A final load sample had six workers, one active, no queued requests and no pending Elementor jobs. A PHP CLI warning about increasing the memory limit to 256M recurred during the checks.

[Traditional Chinese Weddings and Anniversaries](https://www.crystocraft.com/zh-hant/product-category/結婚及週年禮物/) now contains the 14 new products across four pages. The public check found 49 distinct cards. Each of the 14 titles, canonical URLs, category links and reciprocal English language links matched. The two linked craft articles opened in Traditional Chinese. The translation of 29053 corrected an article link pointing to Spanish. The translation of 12616 omits the US Amazon call to action.

| English IDs | Traditional Chinese IDs | OC draft batch | OC publication batch |
| --- | --- | --- | --- |
| 1750, 1754, 1861, 1922 | 82981–82984 | um6r249IklXfRHYgTgHL | nPs314Vt39xomWdYj3KP |
| 2126, 3299, 5398, 12616 | 82999–83002 | mevsLoYrwQaa98goQw45 | qMEs4FGExOxNbr46ixsh |
| 29053, 34962, 35325 | 83021–83023 | vWU2RvwwODAqtC1z5tKI | 82QmWxVINCnQwKBlJhJb |
| 2124, 3288, 35345 | 83029–83031 | KNZZo3DfPMdrihQvX6Zw | iSNt5c2zgD7uUZo85Int |

All 45 stored variations matched. The storefront returned 43 variations in each language with matching prices, availability, SKU and option values. English option labels remain on the WooCommerce controls. Eleven parents were in stock and three marked sold out. On 2124 and 83029, both silver options display six in stock despite the parent status. Do not add the quantities together or change availability without confirming physical inventory.

Of 67 pre-existing records, 65 matched in every sampled field. Korean draft 71179 switched its thumbnail from 5774 to the mapped Korean attachment 83051 with the same file path and SHA-256. Hidden Simplified Chinese variable product 39623 changed its parent regular-price placeholder from zero to blank. Both options still cost USD 18.99 and 25.99 and both remain sold out. An additional comparison after the public checks matched the earlier post-release snapshot. WPML mapped Elementor media to matching files and pulled colour names from the corresponding attachment captions. No source description or order values were edited.

After alphabetical reordering, another 13 English titles appeared on page one. The WPML readback found no Traditional Chinese entries for them. In stock are 2170, 1875, 28906, 35334, 28984, 2139, 1725 and 2132. Sold out are 1881, 35289, 2227, 6480 and 1934. These are outside this release.

Evidence is under outputs/catalogue-20261222/wedding-zh/ in Weddings-Traditional-Chinese.html, backup.log, handoff.json, pub-handoff.json, pub-*-reported.json, published-*.json, effective.log, late-family.jsonl, evidence.jsonl, web-all.log, parity.log, cards.json and other.jsonl. Do not replay claimed batches.

## Crystal Music Boxes · Live release, 22 December 2026

[Crystal Music Boxes](https://www.crystocraft.com/product-category/crystocraft-music-box/) uses the approved ballerina film, poster, product shortcuts, mechanism story and gift guide on the first page of each of the eight public categories in WPML group 17411. The separate archive template checks the production path, host, term and WPML language. It leaves paginated archives, stored WordPress content and WooCommerce data alone. The staging files and the Workbench bulk publishing pause remain in place.

The Ballerina and Mini Violin have published, in-stock translations for every public language. Carousel has six. The French and Japanese shortcuts point to the translated Carousel paragraph in the guide. Those two articles have no product button. Once WPML has published the two translations, verify their product IDs, stock and canonical URLs before updating the route map and restoring the buttons.

The targeted cache refresh returned 200 for seven URLs and no status for English. Normal public requests returned the new English page on desktop and in touch emulation. The shared archive files and the category, stock, price and product mapping snapshots matched before and after activation. The first mobile playback check in French timed out after a cross-width guide jump. The retest returned to the top before switching widths and a separate fresh phone visit confirmed playback, pausing offscreen and resuming after the Carousel jump.

The first page in each language still uses the original product grid. WPML has no same-language product for 49 of the 112 non-English positions. These represent 22 different products. Traditional Chinese and Japanese each have 16 English entries, Spanish seven, Korean four, Russian three, German two and French one. Of the 49 product and language pairs, 37 have an in-stock English parent and 12 are sold out. The counts cover only page one. See Music-Box-Translations.csv in the release folder. No product translations were created in this template release.

Evidence is in outputs/catalogue-20261222/release-music/ including pkg/manifest.sha, activation.log, refresh.log, wp-scan.log, wp-after.log, links.log, preview.log, live.log, remaining.log, phone.log, phone-fr.log, grid.jsonl and siblings.jsonl. For rollback, verify the installed package against /home/crystocraft/private/cc-music-5ea49d85d0ca42/manifest.sha and move only cc-music.php into the private rollback directory. Keep the video and poster accessible until caches expire. Refresh only the eight Music Boxes category URLs and verify the original archive. Copies of the unchanged shared templates are in the private before directory.

Live Chrome checks passed at 320, 390, 768, 1024 and 1440 px in all eight languages. All 128 first-page thumbnails loaded and all 128 product cards matched the original order, text, stock class and links. The checks covered 56 language options, 30 unique linked destinations, translated video controls, guide jumps and FAQs. Crystal-Music-Boxes.html contains 32 live desktop and mobile screenshots. Separate English mobile checks confirmed the delayed-video still and reduced-motion behaviour.

### Music box product translations · laptop checkpoint

The 37 in-stock gaps plus French Carousel made 38 translations. OC and DSH created all 38 verified WPML drafts. The 31 French, Japanese, Korean and Traditional Chinese products passed publication checks. Publishing stopped before the seven Spanish products. The Workbench bulk pause was restored. Three German records had equivalent localized media IDs with matching file checksums. French and Japanese Carousel links passed mobile navigation with HTTP 200. Storefront checks and OC publication receipts are incomplete. Some shared WooCommerce option labels remain English. See outputs/catalogue-20261222/music-products/CHECKPOINT.md for exact resume checks.

### Music boxes completed after the laptop pause

On 22 December 2026 the 31 live translations were left in place. Both unclaimed Spanish batches passed the current load, OC, DSH and WPML checks and the seven drafts were published. All ten successful publication batches now have executed receipts in OC. The unexecuted long-slug Japanese draft batch was withdrawn. A separate initial Japanese publication attempt stopped before writing when a thumbnail ID changed. Its replacement passed with the current WPML media IDs. The Workbench bulk pause is restored.

The 37 original gaps and additional French Carousel are live. The 38 titles and URLs appear across both category pages per language. English and translated pages link back to each other. All 232 storefront variations matched pricing, availability, SKU and order choices. Three existing German products received equivalent WPML media IDs verified by file path and checksum. All other fields checked on the 117 existing products matched. Some shared option labels remain English, including the French and Japanese Carousel engraving choices. No checkout or plugin settings were edited.

Both Carousel routes now point to the translated products. The pre-change JSON and manifests are under /home/crystocraft/private/cc-music-products-draft-20261222/carousel. Phone taps returned 200. Five-width Chrome checks passed in the five affected languages. Korean listing cache required a targeted refresh of both pages. Another 27 in-stock English product placements across these five languages fall outside this batch, including 8 Traditional Chinese, 9 French and 10 Spanish.

Evidence is in outputs/catalogue-20261222/music-products, including Music-Box-Published.csv, final-grid.jsonl, layout1.log, layout2.log, layout-ko.log, touch.log, live-check.log, map-evidence-live.json, parity.log, web-final.log and pub-*-reported.json.

## Zodiac signs and birthstones · English staging preview, 22 December 2026

[English preview](https://homepage-stage.crystocraft.com/product-category/crystal-figurines/zodiac-sign-birthstones/) uses staging term 22, WPML 17409. Only the first English archive page uses cc-zodiac-review.php. The original twelve-figure photo has a 4.8-second CSS entrance with reduced-motion support. The date ranges come from the existing archive. Crystal colours come from figurine titles. Sign dates are approximate and at least one product (Sagittarius) uses a different boundary. The 2026 journal has no published Pisces match on staging, so that choice offers the three products only.

All 36 product and 11 article URLs returned 200 at their expected IDs on staging. Chrome checked 12 choices at 320, 390, 768, 1024 and 1440 pixels, keyboard selection, motion preference, product sequence and hreflang. First-page title readback using English staging catalogue titles found 16 exact matches in Traditional Chinese, 12 in Japanese and 7 in Spanish. These require WPML review before any translation work. No production or publishing setting changes.

Evidence and code are in outputs/catalogue-20261222/zodiac. The staged package is in ~/private/cc-zodiac-film-9f80b305a0c1e7. Disable only the new staging loader to restore the previous archive. WP-CLI also returned Yoast OAuth missing key warnings on readback. No plugin settings were changed.

### Zodiac hero film · English staging revision

The current staging hero uses the original Dropbox Archive / Work / Video / 2019 Product Video Raw / Zodiac Signs.mp4 clip from 9.24 seconds. The 7.12-second silent loop turns forward and back. The first frame loads as a still. The older photograph remains available for rollback. The previous staging loader was backed up at ~/private/cc-zodiac-motion-27ff49124b97fa/original.php. The release package, encoding script and Chrome checks are under outputs/catalogue-20261222/zodiac/video. The delayed video poster, pause and resume, reduced motion, five widths, 12 sign choices, grid and language links passed. No live change.

### Full zodiac film · English staging only

The English preview now plays the complete 45-second Zodiac EN.mp4 from Dropbox Archive / Work / Video / 2020ProductVideos / Youtube Video Upload. The optimized 480 × 640 silent copy preserves the display reveal, all twelve signs, date captions and original closing logo. The staging selector follows the film dates. Other catalogue records were untouched. Confirmed poster while video loading was delayed, muted loop, pause/resume, reduced motion, desktop/mobile sizing, selector, grid and WPML alternates. Files in outputs/catalogue-20261222/zodiac/full. Server backup of the previous short loop loader in ~/private/cc-zodiac-full-2adb56e412c5d0/original.php.

### Wide opening and softer edges · English staging

The 36.6-second silent preview opens on the entire display with margin around the stand, then fades through a light background into Aquarius. The 12 individual shots keep their scale. A two-axis CSS mask softens the perimeter of the video and the poster. The original logo and sign captions are preserved. Chrome passed at 320, 390, 768, 1024 and 1440 pixels, including poster first, pause and resume, reduced motion, selector, grid and language links. Evidence in outputs/catalogue-20261222/zodiac/reframe. The previous staging loader is backed up at ~/private/cc-zodiac-wide-a75afe040fdbc0/original.php. No production changes.

### 23 December 2026 — English Zodiac staging hero

Used clean 2019 Zodiac Signs footage for all twelve figurines. Removed the intro and overlay lettering, kept physical engravings and moved the H1 below the film. Desktop shows trios at 1440 × 544 for 13.32 seconds. Mobile shows pairs at 720 × 408 for 19.6 seconds. Chrome verified full width at 1440, 1024, 768, 390 and 320 px, poster before playback, pause/resume, reduced motion, sign selection, keyboard navigation and unchanged first-page product IDs and hreflang links. Evidence in outputs/catalogue-20261222/zodiac/landscape. Staging rollback backup in /home/crystocraft/private/cc-zodiac-landscape-36189f94613519. Live untouched and bulk publishing pause preserved.

### 23 December 2026 — Zodiac disk opening, English staging only

Added 77 frames of the full twelve-sign display from the original 2019 film before the individual signs. Desktop 16.4 s, mobile 22.68 s. Checked the opening frame edges and five browser widths. Reduced-motion check passed after waiting for the browser change event. Product grid and WPML alternates unchanged. See zodiac/disk/retest.log in the catalogue output. Prior preview backed up in /home/crystocraft/private/cc-zodiac-disk-566dd4217788c4. Publishing remains paused.

### 23 December 2026 — Zodiac Signs & Birthstones live

Published the approved disk opening and sign films on the eight first-page archives of WPML group 17409 via cc-zodiac.php and cc-zodiac-r1. The previous shared archive files were backed up in ~/private/cc-zodiac-8e541c726c3512/before and rechecked unchanged. To revert, move only cc-zodiac.php out of mu-plugins, retain the media for cached pages and refresh the eight archive URLs. No product edits or change to the bulk publishing pause.

All eight public pages returned HTTP 200 with the new hero, including English and Traditional Chinese whose targeted purge responses lacked status codes. Chrome passed at 320, 390, 768, 1024 and 1440 px, with twelve sign choices tested at 390 and 1440. Touch emulation confirmed the mobile film, controls and reduced motion. Language menu, canonical links, alternates, first-page thumbnails and FAQ passed. The Spanish and Traditional Chinese first-page order differed after refresh. All three pages in each contained 36 distinct expected products overall. WPML snapshots matched before and after.

The selector uses only published same-language destinations verified by WPML ID. There are 56 product and 22 horoscope translation gaps relative to English. Spanish Pisces links to the Spanish gift guide until a local product is published. Rebuild routes when translations are available. Evidence and missing destinations are in outputs/catalogue-20261222/release-zodiac, including gaps.csv, live.log, verify.log and phone.log.

### Zodiac translation follow-up · 23 December 2026 AEDT

Closed all 78 gaps from release-zodiac/gaps.csv via OC and guarded DSH. Published 12 Japanese, 17 Traditional Chinese and 27 Spanish products plus 11 existing Korean drafts and 11 new Russian 2026 horoscopes. Only public English wording was sent for translation. The English edition has no Pisces article. Each selector offers all three Pisces products. The secondary necklace category 248 lacks equivalents in Spanish and Traditional Chinese, so these necklaces use the localized Zodiac category.

Load holds were reconciled with separate claims for unattempted items. The Russian Aries receipt remains partial because WPML copied the English publication date. All 11 Russian dates matched their sources on readback. Spanish Taurus and Gemini needed separate fallback corrections for an unclosed legacy style tag. Taurus preserved text and image content despite WordPress attribute normalization. The Spanish Leo box matched both copies of the English gallery image by SHA-256. CLI memory warnings occurred. The final load read had five PHP workers and no queued requests. The bulk pause was restored byte for byte.

The only archive file changed was cc-zodiac-r1/routes.json. The pre-change map is in ~/private/cc-zodiac-links-20261223/original.json and the database backup in ~/private/cc-zodiac-translations-draft-20261223/live.sql.gz. For link rollback compare the current map to new.json in that private directory before restoring original.json and refreshing the eight archives. This would leave published translations in place.

Evidence under outputs/catalogue-20261222 includes zodiac-translations/verified-zodiac.csv, pub-handoff.json, last-protected.log and release-zodiac/new-check.log, new-touch.log, grid-new.log, grid-recheck.log and wp-final.log. All 78 public pages matched all eight language destinations. All eight archives passed 320, 390, 768, 1024 and 1440 px checks, touch and reduced motion. Targeted cache refreshes corrected stale alternates and pagination. The 288 grid links matched 36 distinct localized products per language. The final delayed comparison matched 174 protected records and the WPML route snapshot.

### Pisces correction and original birthstone images · 23 December 2026 AEDT

The earlier inventory omitted Pisces. English post 58880 and its seven translations already exist and are published. All eight public 2026 pages returned HTTP 200 with matching reciprocal language links. The 2027 draft is separate. No new post or translation job is needed.

Use outputs/catalogue-20261222/pisces/scan.php for a complete WPML route inventory including key 147. The local preview reuses the original 12 September 2019 rhinestone images and adds the missing Pisces article link. All 40 language and viewport combinations passed photo decoding and selector link checks. This entry records preview checks only.

### Pisces selector published · 23 December 2026 HKT

Published the approved cc-zodiac.php and cc-zodiac-r1/routes.json after comparing the live WPML scan and both previous file hashes. Backups are in ~/private/cc-pisces-00c130d7af1bbc/original on the host. The English purge returned no status, but the public page returned 200 with the new photos and links. All eight public selectors passed the 12 image and 48 link checks at 320, 390, 768, 1024 and 1440 px. See outputs/catalogue-20261222/pisces/live.log and release.log. No post edits or new translations were required.

### Animal figurines · English staging review · 23 December 2026

Protected homepage staging only, English product_cat 76, first page. The isolated cc-animal-review.php adds a landscape film from the original Horse2.blend and a six-animal selector. The gold studio horse is distinct from the silver-tone retail product. No CAD files uploaded. The film has a still fallback, pause control and reduced-motion handling. Existing category navigation, description, grid and product records remain in place.

Local evidence in outputs/catalogue-20261222/animals includes the installation checksums, before.json, qa.log, link.log and stage-shots. All ten links returned 200 with matching product IDs. Chrome checks at 320, 390, 768, 1024 and 1440 pixels passed with the original first 16 products and total of 25. To revert on staging, disable only cc-animal-review.php after verifying its manifest. No live or translation changes.

The subsequent staging preview uses cc-animal-360 with a continuous 240-frame, ten-second Blender turn and enhanced facet reflections. Previous staging PHP saved to ~/private/cc-animal-946aade1ca4812/previous.php. The original media remain available for rollback. See animals/turn/qa.log for the loop, five viewport and reduced-motion checks. No live change.

### Crystal Animal Figurines · live in eight languages

Released cc-animals.php and cc-animals-r1 for the first archive page of WPML group 17463. The approved 360° film and poster match staging. The selector uses six animals, ten products and four related categories per language. The original term descriptions, grid order and language links were preserved. No database edits or global purge. To roll back, disable only cc-animals.php and refresh the eight category URLs. Checksums and prior shared files are in ~/private/cc-animals-c492ba9b0b7db2/before.

See outputs/catalogue-20261222/release-animals for evidence. Before release, one Japanese mini dolphin request returned 503 at 20 workers. Verification resumed after two healthy readings with seven workers and no queue. All 80 product destinations and 40 category destinations returned 200 with matching IDs. The English refresh returned no status, but a public browser read confirmed the new video and selector. All eight live versions passed Chrome checks at 320, 390, 768, 1024 and 1440 pixels. Pre- and post-release WPML scans match.

### Chinese Zodiac Figurines · English staging only · 23 December 2026

English staging term 83 (WPML group 17470), first archive page only. The cc-lunar-review.php preview uses cc-lunar-v2. Original footage comes from Dropbox Archive/Work/Video/2019 Product Video Raw/Chinese Horoscopes.m4v. The desktop film opens with Horse, the disc and Goat, then four trios. Mobile opens with the disc and follows with six pairs. The Goat is the initial selection for 2027.

The finder runs locally using the first lunar month dates in the [Hong Kong Observatory tables](https://www.hko.gov.hk/en/gts/time/conversion1_text.htm) from 1901 through 2027. Extend the table and validation range before supporting further years. All 12 product links point to staging. Reading links use the published English 2027 article because it is absent on staging. Remap both kinds of links before multilingual release.

Evidence in outputs/catalogue-20261222/chinese includes pkg/manifest.sha, updated.log, final.log, links.log and stage-shots. Verified 12 products and matching article sections, both sides of all 127 boundaries, reduced motion and five Chrome widths from 320 to 1440. Product grid and sorting are native. No production change. To revert the preview, disable only cc-lunar-review.php on staging.

The English Chinese Zodiac staging preview now references cc-lunar-v3. Both films and posters use a matched neutral background. The previous PHP is backed up in ~/private/cc-lunar-1d3f4e3a4c3294/original.php on the host. See chinese/seams.log, qa3.log and stage-v3-shots for the join measurements and repeat checks. Production unchanged.

## Chinese Zodiac Figurines on production

Published the approved v3 films and posters with cc-lunar-r1 for the eight WPML terms in group 17470. The first archive page retains its original description under details. Saved the previous shared files under ~/private/cc-lunar-7afc004d790a30/before. To roll back, move only cc-lunar.php outside mu-plugins and refresh the eight category URLs.

Chrome passed 320, 390, 768, 1024 and 1440 px in each language. Tested both sides of Lunar New Year for 1901–2027, all twelve animals, both video sources and the language switcher. Matched 96 product links to the public grids and WPML records and 96 reading links to localized article anchors. English PURGE gave no status but the public desktop and mobile loads showed the new version. The pre-release and final WordPress scans matched. Evidence in outputs/catalogue-20261222/release-lunar includes live.log, live390.jpg, live1440.jpg, full.log and after.log.

## Unique Drinkware · English staging review

[Protected preview](https://homepage-stage.crystocraft.com/product-category/crystocraft-unique-drinkware/) targets the first page of English term 116 on homepage-stage only. The desktop film combines Smooth-Spin, Bordeaux and Chilled Mountain. The mobile edit shows one at a time. Four selector choices present eight products, including the single spinning decanter. The four longer demonstrations load on demand. Reduced motion keeps a still poster until play is requested.

Checked all four selections at 320, 390, 768, 1024 and 1440 CSS pixels. Verified desktop and phone playback, pause, close, reduced motion, eight HTTP 200 product pages and unchanged first-page product IDs, result count and title. Evidence in outputs/catalogue-20261222/drinkware includes pkg/manifest.sha, qa.log, final.log and stage-v3-shots. The previous staging template is in ~/private/cc-pour-b3a6e967022915/original.php. No production or WPML record changes.

## Unique Drinkware · Production

Published cc-pour-r1 on the first page of all eight WPML terms in group 17503. The Swirl & Aerate product (35483) has no Traditional Chinese or Spanish WPML record. Those selectors feature the spinning decanter alone. No product records were changed. Page two retains its original layout.

Chrome verified the public hero, four selectors, demo playback and dismissal on desktop and phone, the language links and the unchanged product grids. Five widths per language on page one and two widths on page two passed. The 62 featured product URLs matched the localized grids and WPML scans. English cache refresh returned no status but the updated English URL loaded successfully. The final WordPress scan matched the original.

Evidence in outputs/catalogue-20261222/release-pour includes pkg/manifest.sha, activation.log, refresh.log, verify.log, live.log, live390.jpg and live1440.jpg. For rollback move cc-pour.php outside mu-plugins and refresh only the eight first pages. The shared files are backed up in ~/private/cc-pour-caf0700286e87a/before.

### Swirl & Aerate withdrawal

Owner approved a status-only withdrawal of SKU UC020-C14-CC1, WPML group 65890. The English source save remains on hold for nine unmatched hidden Simplified Chinese fields. After checking the private backup, one guarded MyISAM update set EN 35483, DE 78969, FR 61474, JA 61182, KO 70540, RU 75267 and hidden zh-hans 36923 to draft with WordPress status transitions and cache refreshes. No Spanish or Traditional Chinese records existed. Immediate and delayed comparisons preserved content, Elementor documents, stock, category assignments and WPML mapping. Only Elementor controls usage metadata changed on six drafts.

Public checks found the item absent from Drinkware pages 1 and 2 across all eight languages. Spinning Wine Decanter remained linked. Six former public product URLs returned 404. Evidence under outputs/catalogue-20261222/release-pour/withdraw includes change.txt, after.txt and public.txt. Resolve the WPML hold before future English content saves.

### Organic review · 23 December 2026

Compared Search Console final web clicks and impressions on mapped first-page catalogue URLs for 24 November–21 December against 27 October–23 November. GA4 organic landing sessions cover the later window. This predates the latest category releases. Evidence in outputs/catalogue-20261222/seo23 includes rank.txt, live.txt, refs.txt and URL inspection results.

- All Products rose from 13 clicks / 540 impressions to 28 / 797. All 12 GA4 organic sessions were engaged. The exact brand query generated 10 clicks. All eight URLs returned 200. JA, ES, FR, zh-hant and KO still display the English Products H1. English lacks a meta description and has all eight alternates plus x-default. Prioritize a localized shop directory and preserve grid and canonical URLs.
- Sacred Symbols rose from 7 / 223 to 10 / 310. Traditional Chinese crystal cross queries accounted for three clicks on 12 impressions. Picture Frames had 24 clicks but production is discontinued. Corporate Gifts had 1 / 684 and average position 34.3.
- Google accepted the declared canonical for English shop, drinkware, Sacred Symbols and corporate gifts. Four former Swirl listings were still indexed at inspection, Japanese unknown and Russian discovered. No remaining withdrawn links found on the eight first-page shop URLs or the four accessible product referrals checked. The historical Spanish and Japanese referral URLs returned 404. No redirects or index changes submitted.

### All Products · English staging preview, 23 December 2026

[Staging shop](https://homepage-stage.crystocraft.com/products/) uses a host, environment, language and shop ID 12367 scoped presentation plugin. The 12-second landscape film combines approved ballerina, rose and horse footage with a static poster, pause control, reduced-motion and offscreen handling. Six collection links and four custom examples plus project and category links sit above the mixed WooCommerce catalogue. The switch changes the navigation links only. No production, WPML, SEO metadata or catalogue records changed.

Chrome checked both states at 320, 390, 768, 1024 and 1440 px. After restoring the catalogue CSS scope, the preview used the full width without overflow. The first 16 product URLs and order matched the previous 405-result grid. Sort and pagination controls were present. The catalogue jump, playback controls and reduced motion passed. All twelve navigation destinations returned 200 on staging. Evidence in outputs/catalogue-20261222/shop includes qa2.log, links.log, wedding.log, range*.jpg, custom*.jpg and pkg/manifest.sha. To revert, move the matching cc-shop-review.php out of the staging mu-plugins directory. Live release needs separate approval and translated routes.

### All Products · live in eight languages · 23 December 2026

Owner approved the English review for all eight languages. The new shop presentation runs only on the first shop archive in each mapped language. It preserves the WooCommerce query and displays the full catalogue beneath the collection and custom gift navigation. No translation records, stock or pricing were edited.

[en 12367](https://www.crystocraft.com/products/) · [zh-hant 17613](https://www.crystocraft.com/zh-hant/shop/) · [ja 33907](https://www.crystocraft.com/ja/products/) · [es 30192](https://www.crystocraft.com/es/productos/) · [fr 61448](https://www.crystocraft.com/fr/products/) · [ko 69611](https://www.crystocraft.com/ko/products/) · [de 78452](https://www.crystocraft.com/de/products/) · [ru 74441](https://www.crystocraft.com/ru/products/)

Chrome tested collections and custom gifts at 320, 390, 768, 1024 and 1440 pixels. Rehearsed reduced motion. Verified public playback and pause, one localized heading, 23 localized strings per language including the corrected past projects link, canonical URL, WPML language links, sorting control and original 16 product IDs in order per shop. All 96 navigator destinations returned 200. The targeted PURGE requests timed out. Public URL checks returned the updated pages directly. Post-release WPML and category snapshot matched the baseline.

Evidence in outputs/catalogue-20261222/release-shop includes pkg/manifest.sha, activation.log, correction.log, refresh-final.log, dest.log, live.log and live/. For rollback, verify the deployed file against the final manifest and move cc-shop.php to private storage. Existing archive files remain in place and the pre-release copies are under the path in original-dir.txt.

### Sacred Symbols · English staging only
Staging category 72 uses cc-sacred-review.php, with a 2 MB triptych from the original Cross Figurines film. Four groups link to eight staged products. Evidence in outputs/catalogue-20261222/sacred includes update.log, final.log, links.log, more.log and last.log. Final five-width Chrome test excluded external scripts after a navigation timeout. First 16 products remained in order. No live changes.

Sacred Symbols staging revision · Retained the left cross and used original silver-tone and gold-tone angel footage in the centre and right. Exclude the old middle cross (remaining stock only) and right cross (discontinued) from the hero. Use sacred/angels/pkg for any approved release. Five widths and playback passed in angels/test.log. No stock or catalogue changes.

Sacred Symbols staging sizing revision supersedes angels/pkg. Use sacred/scale/pkg for visual height and base alignment, not verified physical dimensions. Five widths passed in scale/test.log.

OC photo and size verification supersedes equal heights. Mini Cross 0030-001 is 6.4 cm tall and Junior Angel (Heart) 0107-001 is 9.05 cm. Use sacred/ratio/pkg for staging and any approved release. Five widths passed in ratio/test.log.

### Sacred Symbols — English staging only
The hero in sacred/clean/pkg supersedes ratio/pkg. Reworked the mask from the original Angel Freestand footage to preserve the silver reflections and clear the tabletop line beneath the gold heart. Trimmed the end jump. Retained the 6.4 cm cross to 9.05 cm angel proportions. Close-ups in sacred/clean/both.jpg. Staging checks passed at five widths including playback, selector, product order and reduced motion. Previous package retained.

### Sacred Symbols live
Approved clean hero deployed via cc-sacred.php and cc-sacred-r1. Evidence in outputs/catalogue-20261222/release-sacred. Activation backed up shared archive files and verified hashes. Remove the isolated loader to roll back and refresh only the eight archives. English and zh-hant cache refreshes returned no status, but both public pages served the new version. Chrome live.cjs checked all eight public URLs at 1440 and 390 with external requests restricted, video playback and pause, card images, product targets and alternate URLs. full.log and after.log identical. Featured links limited to published WPML matches, two each for zh-hant and ja shown directly, six for es, eight elsewhere. No product edits.

### Sacred Symbols product parity · 23 December
OC and DSH executed seven draft and seven publication batches under the scoped pause exception. Six Traditional Chinese, six Japanese and two Spanish WPML translations published, 52 variations checked, 34 previous records unchanged in the audit. Replaced only the selector data files after backup. All three categories now have eight links. Verified desktop and mobile, public product readback and reciprocal English links. Refreshed four stale Traditional Chinese product caches, then all 112 alternate targets matched. The Traditional Chinese category purge returned no status but live browser checks passed. PHP CLI memory-limit warnings during publishing did not prevent verified writes. Pause restored. Evidence under outputs/catalogue-20261222/sacred-products in finish.log, recheck.log, issues.log, live/, handoff.json and pub-handoff.json.

### Gold Desk Accessories · English staging preview, 24 December 2026
[Review on staging](https://homepage-stage.crystocraft.com/product-category/crystocraft-luxury-corporate-gifts/crystocraft-gold-desk-accessories/). The isolated cc-desk-review.php loader serves the first English category page only (term 73, WPML group 17460). Disable that loader to roll back. No production release or database edits.

The 14.25-second landscape film combines the original L_EagleGlobe_Penset2.JPG photo with the existing rendered horse animation. The selector shows engraving wording and placement for the eagle, sailboat, horse and rose. Both Gold–Topaz pen options showed no stock so the example uses the rose-gold and red option. The globe clock shows its alternate finish because engraving availability was unconfirmed.

Evidence in outputs/catalogue-20261222/desk. All five targets returned 200 with matching IDs. Browser checks passed at 1440, 1024, 768, 390 and 320 pixels, including selector switching. The seven product cards, stock classes, displayed prices, canonical and eight language URLs matched baseline. Verified reduced-motion poster, manual play, offscreen pause and unchanged Traditional Chinese presentation. See final.log, safeguards.log, links.log, variations.log and shots/. The before and after staging record snapshots matched byte for byte.

### Gold Desk Accessories · live in eight languages, 24 December 2026
The approved category design is live under cc-desk.php and cc-desk-r3. Release folder outputs/catalogue-20261222/release-desk. Earlier versions in v1 and v2. Existing term 73, WPML group 17460. Product and term snapshots full.log and after3.log match. The scoped query excludes the sold-out Lucky Horseshoe pen set and retired Sailboat from this category only, including fallback IDs. No changes to their publication or stock records.

The final selector offers Eagle, Horse, Rose and Globe. Horse uses a round stand with an example for the heart-shaped plate. The four additional wooden designs use OC Range photos for D0026-237-GC1, D0055-237-GC1, D0327-237-GMX and D0031-237-GC1. The category shows USD prices for the pictured finishes, rounded up to .99 after multiplying the applicable wholesale price by 3.3, with US$7 added for engraving. These are fixed enquiry prices. No retail stock was assumed and no checkout products were created.

Checked 32 preview combinations and all 16 live language and viewport combinations in Chrome. See pre3.log, final.log and final/. Each live page showed five catalogue items. Verified selector links, product photos, video controls, price pairs and quote dialog opening without submission. The published loader also removes the marble option from the eight linked horse pages at display time. Japanese uses blocks. The other seven use Elementor. The product sources, original files and WPML associations remain intact. See horse-desk/validate.log and release-desk/product-proof.log. The English product refresh returned no status. Public readback confirmed removal on all eight. For rollback, the prior loader and shared hashes are in the private release directory recorded by private-dir.txt under rollback/. Restore only the relevant loader and refresh the affected category and product URLs. Recheck the removals after template changes.

### Crystal Horse Figurine · English staging preview, 24 December 2026
The English staging product uses cc-horse-review.php with cc-horse-r5. The perspective view uses the Blender horse from Horse2.blend and the acrylic case, base and plate from Horse.blend. The rectangular outline around the lettering was removed. The rounded plate and Crystocraft mark remain. The second gallery image and the presentation section use the revised render. The redesign and new images remain on staging.

See outputs/catalogue-20261222/horse-desk/last-qa.log for Chrome checks at 1440, 390, 320 and 768 pixels. Verified images, language links, quote dialogs without submission, finish switching, description tabs, horizontal fit and navigation back to Gold Desk Accessories.

### Crystal Horse Figurine · 24 December 2026
The [English product](https://www.crystocraft.com/product/horse-gift-for-corporate-gift/) and its seven WPML translations use cc-horse.php and cc-horse-r6. The owner approved the perspective case and requested removal of the older frontal photo. The round-stand render leads the five-image gallery, Gold Desk product card and sharing image. The new acrylic case is second. The old Horse-Gift3 image and marble option are absent from the product display. Media files remain available in the library. This is a scoped presentation change. Future copy changes must account for the display layer above the original WooCommerce and Elementor fields.

Evidence under outputs/catalogue-20261222/horse-desk includes the eight-language copy and route map in publish/, checksums in publish/live.sha, private backup location in private6.txt, staging results in test-sync.log and preview results in pre6.log. The English and Traditional Chinese product refreshes returned no status in flush6.log. Subsequent requests to both canonical URLs returned 200 with the revised images and content. All seven public assets matched the release hashes in images6.log. Chrome tested each live product at 1440, 768, 390 and 320 CSS pixels. The gallery, finish selection, both quote dialogs and information tabs were exercised on desktop and mobile. No enquiries were sent. The Russian privacy heading wraps at tablet widths. WPML alternates and canonical links matched the previous pages. See live6.log and the four screenshot sheets under live6/. To roll back, move just cc-horse.php to its private rollback directory and refresh the eight product and eight Gold Desk URLs. Keep cc-desk.php in place for the marble exclusion.

All eight Gold Desk pages returned 200, each with the correct local horse link, one updated card image and five products. See cards6.log and audit6.log. The protected record snapshots in release-desk/horse-pre.log, horse-guard.log and horse-after.log matched byte for byte, including product content hashes, price, stock status, SKU and language-specific URLs.

### Wooden pen stands · staging only, 24 December 2026
Four WooCommerce variable products in eight languages, with local WPML links for both Plain and Engraved variations. D0026-237-GC1 Swan US$38.99, D0055-237-GC1 Violin US$45.99, D0327-237-GMX Ballerina US$45.99 and D0031-237-GC1 Dolphin US$43.99. Each engraved unit adds US$7. The photographed finishes use the same pricing as the Gold Desk guide. OC gives 15 × 5 × 16.5 cm for each stand. No unverified shipping weight entered.

OC Range had no confirmed finished quantities. None of the 565 Finished Goods rows matched the four wooden stand SKUs. Similar figurines, clocks and different pen stands were excluded. No inventory write was made. The WooCommerce out-of-stock status is an ordering hold, not a physical count. No backorders. The separate cc-wood-stands-stage.php plugin blocks purchases for the new 96 IDs and offers a preview with an availability email to sales@uart.com.hk. The selected engraving text goes into the draft only if selected. No message was sent. Treat real checkout and order engraving as separate future work pending confirmed availability and shipping data.

Added Korean term 437 to staging WPML group 17460 under the local corporate category. Kept Simplified Chinese hidden. The other seven term mappings, existing product snapshots and staging safeguards matched the baseline. Each linked image was checked against the original file hash, with localized attachment IDs and 28 missing translated alt fields filled on the new images. All eight category grids link to the relevant local pages. The English guide also links its four illustrated tiles.

Evidence in outputs/catalogue-20261222/pens includes wooden-pen-stands.html, routes.json, stock.json, snapshot.out, verify.out, category.log, summary.log, qa.log, recheck.log, and checks/. Chrome tested 1440 and 390 CSS pixels, price and message changes in both directions, mailto contents without sending, language links, images, and order suppression. The staging-only ID map and private release journal under cc-wood-pens-241226 must never be copied to live.

### Wooden pen stands · live in eight languages, 24 December 2026

The owner approved the 32 staged pages and a temporary exception to the post-503 pause for these four products only. The local OC snapshot is recorded as `wooden-pen-stands-20261224` in SEO State history. The private server backup is under `cc-wood-live-20261224`. Checks covered gzip integrity and SHA-256. No restore was performed.

Design | SKU | Plain USD | Engraved USD | English ID
--- | --- | --- | --- | ---
[Swan](https://www.crystocraft.com/product/swan-crystal-pen-stand/) | D0026-237-GC1 | 38.99 | 45.99 | 83756
[Violin](https://www.crystocraft.com/product/violin-crystal-pen-stand/) | D0055-237-GC1 | 45.99 | 52.99 | 83759
[Ballerina](https://www.crystocraft.com/product/ballerina-crystal-pen-stand/) | D0327-237-GMX | 45.99 | 52.99 | 83762
[Dolphin](https://www.crystocraft.com/product/dolphin-crystal-pen-stand/) | D0031-237-GC1 | 43.99 | 50.99 | 83765

Each language has its own WooCommerce product and two WPML-linked variations. Ordering and backorders remain disabled pending confirmed finished stock. This is an availability hold and does not establish the physical quantity. The live `cc-wood-stands.php` mu-plugin blocks purchases for these 96 IDs, displays the selection with a US$7 per-unit engraving charge, and links the illustrated tiles on the eight Gold Desk Accessories pages. The availability link opens an email draft addressed to sales@uart.com.hk. No order or message was sent. A future retail launch needs confirmed inventory, shipping data and engraving capture at checkout before the block is lifted.

Language | Published IDs in the order shown above | OC draft batch | OC publication batch
--- | --- | --- | ---
en | 83756, 83759, 83762, 83765 | rSafuRM1ipALTL4HZCeK | i8MDxXDVBQHKSV19s2kv
zh-hant | 83768, 83769, 83770, 83771 | FK1SQkcJNrXmKUYlbeDp | tAj7K9H5eHh2Fkpq6CNR
ja | 83780, 83781, 83782, 83783 | SlzlrfagXC6YnhGHSmor | 5NAozkesDb9mEqt7FYRf
es | 83792, 83793, 83794, 83795 | syLN3m9ZCnMgRTtpc1DG | DHnTH1HYPHtADCMojKgZ
fr | 83804, 83805, 83806, 83807 | QVGXa6Cu6wBUWObf5zs5 | FSzHTU6S91EeCrFgaSpu
ko | 83816, 83817, 83818, 83819 | bh6kP3RXudsd0wXlSUXi | 0Cl0lGhUc3mqRPytw8xR
de | 83828, 83829, 83830, 83831 | QV1pRy2ZcR9MbUe5d2cG | ErjiYHvSuPybhOn3KN1c
ru | 83840, 83841, 83842, 83843 | 4p30g3a6suDLZRY4IT65 | uiuxjJpjTktCt0iypBfG

The first Workbench request lost its connection after creating Swan draft 83756. Readback found no children. The same claimed batch retained the draft and added only the missing options before continuing via the Workbench server-side WooCommerce REST transport. High server load paused publication after the first two French products. Their receipts were verified before resuming with the other two. The original pause file was confirmed after the final release.

The category refresh calls returned no HTTP status. Ordinary public requests to all eight categories returned HTTP 200 and showed the four correct local links in both the product grid and the illustrated guide. Chrome tested 1440 and 390 CSS pixels on all 32 public products. Checks covered canonical URLs, language alternates, visible switcher destinations, images and alt text, plain and engraved amounts, enquiry links, inscription reset and absence of a purchase action.

See `outputs/catalogue-20261222/pens-live/` for verified-pages.csv, wooden-pen-stands.html, backup.log, pauses.log, publish.log, final-en.log, category.log, qa.log, summary.log, checks/ and closeout.log. To withdraw the pages, use the exact registered IDs and a reviewed status-only rollback, verify the category and language links, then remove the scoped display helper only after all 32 pages are unavailable. Keep the media and unrelated products intact.

### Crystal Suncatchers · English staging preview, 24 December 2026

[Review the English category](https://homepage-stage.crystocraft.com/product-category/crystal-suncatchers/). The staging-only display layer checks the host, WordPress environment, English term 247 and WPML group 66390. It replaces the category introduction on the first archive page. It leaves the native WooCommerce list, Elementor data and translations intact. No production release.

Files and evidence are under `outputs/catalogue-20261222/sun/`. The 13.7-second landscape film uses the existing pear drop rotation GIF and original catalogue photos of refraction and the snowflake. The selector pairs a hanging view with a detail or light study for each of seven designs. The source order and matches are in `order.txt` and `items.json`. Build with `film.sh`, `web.sh` and `build.py`. See `pkg/manifest.sha` for installed file hashes.

All seven product URLs returned HTTP 200 with the expected product ID. Chrome exercised each choice at 320, 360, 390, 414, 768, 820, 1024 and 1440 CSS pixels. The seven grid links, displayed prices, stock classes, sorting control and alternate URLs matched the baseline. See `links.log`, `final.log`, `shots/` and `baseline.json`. The category and product snapshots in `stage-before.json` and `final.json` match. Existing Yoast OAuth warnings appeared during both WP-CLI reads. For rollback, verify the preview file hash and move only `cc-sun-review.php` out of the staging mu-plugins folder. The previous shared template then renders without the additional assets.

#### Suncatchers hero revision · 24 December 2026

The English staging preview now uses `sun-motion.mp4` (12.67 seconds, 2,490,679 bytes) and a matching poster. Five moving shots from the product gallery GIFs surround one brief cutaway to the original snowflake rainbow photo. No zooms. The landscape edit keeps the centre at the original proportions and softens the foliage at the sides. See `sun/recut/make.cjs`, `sun/pkg/motion.sha` and `sun/recut/install.log` under the catalogue output folder. The prior staging loader was backed up as `original.php` in the private directory recorded in that log. The earlier MP4 and poster remain available for rollback. The desktop check observed a full loop and tested playback controls and the original grid and alternate links.

### Crystal Suncatchers · public category release, 24 December 2026

The eight storefronts use the approved 12.67-second film and seven-design selector. The category display is scoped by host, environment, first archive page, current language and category ID in cc-sun.php and cc-sun-r1. The public MP4 and poster matched the staged files byte for byte. No product, stock, taxonomy or WPML records were edited. The publishing pause stayed in place.

The category has six native WPML terms in group 66390. Spanish and Traditional Chinese use English term 247 with localized display copy. The Spanish alternate and canonical still point to /es/product-category/crystal-suncatchers/ which redirects to /es/categoria-producto/crystal-suncatchers/. All 56 product URLs returned HTTP 200 with the expected product IDs and locale. Spanish, French, Japanese and Traditional Chinese use the seven English products in their local storefronts. This leaves 28 native product translations outstanding.

Evidence under outputs/catalogue-20261222/release-sun includes verification.csv, links.log, pre2.log, live.log, live/, activation.log and the matching full.log, wp-immediate.log and after.log. The targeted refresh returned no status on all eight routes. Direct public checks subsequently passed in Chrome on all eight at 1440 and 390 CSS pixels. The header language links, product IDs, stock indicators, grid links and prices matched the originals. For rollback verify pkg/manifest.sha and move only the new cc-sun.php loader outside mu-plugins. Refresh the eight category paths and recheck the public pages. Refer to private-dir.txt for the shared backup hashes.


### Crystal Suncatchers · 28 product translations, 24 December 2026

Published the seven products in French, Japanese, Spanish and Traditional Chinese. WPML now links all 56 products across eight languages. The Spanish and Traditional Chinese category translations use terms 479 and 480 in group 66390 and retain their public paths. The selector and WooCommerce grid link directly to the seven local products. The Spanish language switcher now uses /es/categoria-producto/crystal-suncatchers/.

OC approved the draft batches and eight separate status-only publication batches. DSH stopped Spanish batch eCxQmwrScWFFUvwW3kuz after two draft writes during a busy PHP pool. Checked for collisions, retained its partial receipt and completed only the two unattempted products in M294hev2axl0Z0frwuRs. The original Workbench pause was restored after each guarded batch. The publishing CLI logged PHP memory-limit warnings. No memory settings were changed. The final sample showed seven workers, two active and zero queued.

Verified prices, stock, variation values, weights, galleries, Elementor layouts and taxonomy assignments. Rechecked the original 28 records after publication and after the display fix. The four translated versions of 42519 use cc-sun-options.php to translate the visible Personalize label and No Need choice only. The four public forms still expose the original variation value and an in-stock, purchasable variation at USD 25. No order was submitted.

Public checks covered all 56 pages and 392 language-menu links, alternate links, canonical URLs and gallery order. Chrome checked seven selector states, video playback and pause, sorting and grid destinations at 1440 and 390 CSS pixels across all eight categories. Direct reads passed even where the initial targeted refresh returned no HTTP status.

Evidence is under outputs/catalogue-20261222/sun-products in snapshot.json, backup.log, handoff.json, es1-reported.json, pub-handoff.json, reports.log, verified-links.csv, labels-public.log, browser.log and live/. The private server backup directory cc-sun-products-draft-20261224 contains live.sql.gz with its checksum, the original loader under bridge-cc-sun.php.old and pre-update route and text files under install-routes.json.old and install-text.json.old. For a display rollback preserve the two new term mappings by using the WPML-aware bridge with the corresponding route files. Removing the options filter only affects labels. Do not roll back the store database over subsequent orders.

### Corporate category pagination review · 25 December 2026

The English page-two audit covered all 12 other paginated product categories in the saved catalogue inventory. Nine retained a custom category treatment. Corporate Gift Ideas, Trophies and Awards, and Timeless Memories used the basic template on both pages, with the term description confined to page one. They are separate redesign candidates. Subsequent approval covers design previews for those three. Publication is separate. The main Products shop was outside this category comparison. The earlier Gifts for Mom staging entry is historical. Public English page two had its custom header at the time of this scan.

For Luxury Corporate Gifts see [storefront evidence](STORE-FRONT-UX-20261225.md). The audit samples in outputs/Gift-cards/charcoal/compact/others are English only. Detect a custom banner by inspecting its surrounding markup. The WordPress archive H1 class occurs in both layouts.
