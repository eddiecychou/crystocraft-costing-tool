# Russian storefront pilot

15 December 2026, Sydney · [Private staging](https://homepage-stage.crystocraft.com/ru/) · [Bilingual page register](../outputs/russian-pilot-20261215/review.html)

## Scope

On 15 December 2026, DSH published 30 WPML translations in production. After explicit approval, Russian was enabled publicly in WPML. [Russian homepage](https://www.crystocraft.com/ru/). English remains the source language and Simplified Chinese stays hidden. The Korean expansion remains paused.

The production set includes 23 products, six pages and one article. Bordeaux (English 49106, WPML group 67586) is excluded. Leave it out until the cross-language price issue below is resolved.

- Checked both directions of the WPML links, 154 gallery positions and 143 variations. The optional engraving fields on five variations were copied with Russian labels. WooCommerce reordered four existing Smooth-Spin galleries during publication. Their original order was restored from backup and checked against the pre-release hashes.
- WPML synchronized the article date to the English original. The six pages that were still drafts at interruption were published in a separate DSH execution, with the dates verified against English. The original batch was reconciled without replaying the writes.
- All 30 Russian URLs returned HTTP 200 after redirects. Empty checkout led to the Russian cart. Chrome opened the navigation on all seven homepages at 390 and 1440 CSS pixels without horizontal overflow. Five stale homepage cache entries were refreshed. The wholesale page has English and Korean siblings only.
- Mobile selection changed the Smooth-Spin price between US$65 and US$58. Russian engraving fields displayed limits of 15 characters for Aries and 13 for the spinning decanter. No order or payment was submitted.

## Earlier staging pilot

The staging pilot covers 24 products, the homepage, wholesale, contact, account, cart, checkout and the corporate gifts article. The 12 zodiac figurines are included. The staging stock check excluded English 2113 and 3179. Category and tag labels use storefront translations. The archive catalogues, related articles and products outside the pilot have not been fully translated.

## Checks and handover

- [Source and destination IDs](../outputs/russian-pilot-20261215/after.json) and [render audit](../outputs/russian-pilot-20261215/render.json). WPML families were checked in both directions. Compared 172 gallery positions by underlying file, plus 143 variation parents, prices and stock. WPML media IDs differ by language.
- Checked 390 and 1440 CSS pixels on the homepage, Libra and Smooth-Spin. Staging disables outbound requests and transactions. Empty checkout redirects to the Russian cart. Payments and order completion are untested.
- WPML String Translation supplies the shared homepage and navigation. The private staging template extends QA 39. The Russian preview suppresses inherited US Amazon fulfilment controls. Review original excerpts and Elementor sections before any production proposal. Workbench SEO/lang.mjs now has an explicit Russian instruction. Do not assume all OC or DSH operations accept ru.
- Server rollback material is in the private staging directory under ru-pilot-20261215. It contains a checksum-verified compressed staging database and original preview template. The six original storefronts were checked against the original translation groups, menus, titles, content and price/stock values. WordPress metadata row IDs and ordering are not stable.
- **Production blocker** — WCML recalculated Spanish Bordeaux 49113 (group 67586) during Russian copying and again on staging publication. The original three parent price entries and lookup maximum were restored from the staging backup and verified. Investigate the currency basis on live separately before any production sync. Never transfer these staging values to production.
- Live read-only checkout review found the five leading visitor countries enabled for sales and shipping with a flexible shipping method. A zone match does not establish an address-specific rate or card eligibility. GA4 counted 14 checkout starts across four active users in three countries between 12 December 2025 and 11 December 2026. No purchase was attributed to the Russian browser-language segment. This is insufficient evidence for a cause.

## Second Russian review wave · 15 December 2026

[Review list with OC batch IDs](../outputs/russian-pilot-20261215/wave2/review.html). Nine Russian Wave 2 batches containing 37 products, six pages and four articles were read back as pending review. All 547 checks passed with no skips. No second-wave WordPress writes have been made. The initial 30 remain public.

Before release, check for new WPML siblings by English ID, post type and translation group. Preserve the existing store and blog assignments. Verify the English fallback links after their Russian destinations publish, especially Crystal Fabric, MagSafe, Dazzle Cut and the metalworking guide. Keep the English Bordeaux care link until the pricing issue is resolved. The held Bordeaux batch is separate.

## Russian review waves 2 and 3 · 15 December 2026

OC readback confirmed all 47 Wave 2 item decisions as approved. The nine batches still await the separate Send to DSH step.

[Wave 3 review list and OC IDs](../outputs/russian-pilot-20261215/wave3/review.html) covers 33 variable products in six pending batches. The live WPML inventory showed 112 in-stock English products with published Japanese counterparts and no Russian sibling after excluding Wave 2 and held IDs 2115 and 49106. Wave 3 used 33 distinct translation groups. All 415 checks passed without skips. Gallery IDs and order, variation options and defaults matched the English sources. OC returned the submitted payloads unchanged.

Before release, recheck WPML siblings, stock and linked articles. Review historical 2023 zodiac text and the direct checkout wording on 2348. Verify translated option labels, variation prices, galleries and links in rendered drafts. No Wave 3 WordPress writes. Bordeaux stays on hold.

## Waves 2 and 3 released to DSH · 15 December 2026

Following owner approval, rechecked 80 distinct live WPML groups for matching English source, stock and absence of Russian siblings. Approved Wave 3 and released both waves. [DSH queue readback](../outputs/russian-pilot-20261215/wave3/handoff.json) verified all 15 batches and 80 unchanged draft proposals. No execution or publication in this step. Bordeaux remained pending outside the queue.

DeepSeek Workbench reports/TRANSLATED-PRICE-DEFECT-2026-10-09.md records a prior correction to 856 translated variations, including Spanish Bordeaux. The December read-only check found the active variations at USD 68.99 and 75.99 across the family. Spanish parent 49113 still contains 68.99, 538 and 593 with a lookup maximum of 593. The owner identified 538 and 593 as HKD. English and Spanish storefront variation data agreed in USD, and both Store API and structured data showed rounded USD 69–76. No price edits. Investigate the parent range separately on staging before releasing Bordeaux.

An isolated Chrome session switched from USD to HKD using the WCML selector. English and Spanish both returned HKD 538 and 593 for the options. No checkout was attempted.

See [Lessons Learned on currency checks before WPML sync](../docs/skills/LESSONS-LEARNED.md#15-december-2026--wpml-currency-checks-before-translation-sync). The Bordeaux translation decision is approved in OC. DSH release is still on hold.

## Bordeaux price range resolved · 15 December 2026

The earlier staging sync was correctly rebuilding a stale Spanish parent range. The previous restore had reintroduced the obsolete range. WooCommerce's native variable product data store sync_price rebuilt Spanish 49113 from the six visible variations on staging and then production. The stored parent values now match English at USD 68.99 and 75.99. The lookup maximum changed from 593 to 75.99. Independent readbacks matched the expected change alone across the captured fields, with all 48 staging and 42 live variation records unchanged. Staging Russian 70120 remained linked. No live Russian draft or release was created.

[Browser results](../outputs/russian-pilot-20261215/wave3/money.log) confirmed all six SKUs matched across English and Spanish in USD, HKD, GBP and EUR. The public API and schema showed USD 69–76 rounded. No order or checkout was tested. The pricing blocker is resolved. Recheck against this corrected baseline at Russian draft creation and publication. The separate OC release is outstanding.

## Bordeaux DSH handoff · 15 December 2026

The Spanish price hold was resolved and the owner authorized release. [Queue receipt](../outputs/russian-pilot-20261215/wave3/bordeaux-handoff.json) confirms batch `4vzHj4oghGUV510gp6KW` in DSH for one Russian draft. All 13 checks passed. English content, gallery order and six variations matched the approved source. The corrected live family matched across 42 variations and had no Russian sibling at handoff. The historical hold text in the original proposal is conditional on the Spanish repair documented above. This receipt confirms queue acceptance only. Verify execution, WPML linking and publication separately.

## Russian drafts and Wave 4 review · 15 December 2026

[Draft register](../outputs/russian-pilot-20261215/wave4/drafts.html) · [Wave 4 review](../outputs/russian-pilot-20261215/wave4/review.html) · [English links to revisit](../outputs/russian-pilot-20261215/wave4/run/fallback.csv)

DSH executed 16 approved creation batches including Bordeaux. OC readback matched all 81 distinct draft IDs. WPML linked 71 products, six pages and four articles in both directions. These drafts remain unpublished. The final snapshot matched the existing language groups, monitored posts and metadata, WooCommerce lookup records, menus, default language and language visibility. The Spanish Bordeaux correction held. Verified 351 gallery positions and 225 variation records. Restored 23 optional engraving inputs on 11 Russian variations with translated labels and unchanged limits. No order was placed.

- Hold the tulip (English 1884) for clarification before publication. Options 31551 and 35000 share the same laser engraving selection and M2-Rosaline & Violet colour at USD 27.99 and USD 22.99 respectively. Russian matches this source ambiguity. Four private turtle options are intentionally unavailable as in English.
- The quote-only wallet (56780) has two matching USD 14.36 options. The English parent lookup still shows an older range, as recorded for Korean. Russian uses the child price and blocks purchases. No English repair was attempted.
- Keep English fallback links until the Russian targets are live. The CSV lists 80 body links to eight draft destinations. Check layouts, language switching, dynamic pricing and checkout or enquiry behaviour before publication.
- Wave 4 contains 30 products, the Travel Accessories overview and two policy pages. Six pending OC review batches passed 306 checks. The overview is marked out of stock in English. Verify its navigation and preserve source availability. Review Terms and Privacy wording before publication. No Wave 4 release or WordPress writes.

## 2026-12-15 · Russian category and storefront release

Owner approved the reviewed Russian changes. Native WPML term groups now include 27 Russian product categories with 26 introductions. Reused term 414 for English 16. Verified the 172 Russian assignments against the English sources by translation group, including 168 published records and four unchanged drafts. English term counts can fall when Russian products move to their own translated terms. Protected checks covered other language assignments, menus, product pricing and stock.

Registered 26 Russian storefront strings. The Russian shop archive has a scoped fallback for the English H1 in the rendered Elementor output. After targeted cache refreshes, Chrome showed Каталог товаров at /ru/products/ and Products at /products/. Checked all 27 category landing pages for the expected heading, English alternate and Russian product paths, plus 12 product option samples. Russian paths can still serve untranslated products through WPML fallback. No change to fallback policy or checkout.

Local evidence in outputs/russian-pilot-20261215/locale/release includes products.csv, web.json and confirm.log. Server pre-change backup in private/cc-ru-categories-20261215. Use selective rollback to preserve intervening store orders.

## 2026-12-15 · Wave 7 pending review

Verified 27 in-stock English titles displayed on Russian category pages with no Russian WPML sibling. All 302 checks passed. OC returned the same payloads in pending_review for all four groups. No release or WordPress write.

- Figurines and flowers, 7, fCPDkSskM9ySLQcsnLbG
- Music boxes and keepsakes, 8, f7JmU4yDVNj7Vn13ipq1
- Zodiac pendants Aries to Virgo, 6, qvTA9OMQCgUrN3odIWk1
- Zodiac pendants Libra to Pisces, 6, JWWEsIKb96CBzUAQgRdl

Local evidence in outputs/russian-pilot-20261215/wave7 includes cards.json, review.html and links.log. Check WPML groups again before draft creation and verify Russian options, categories and pricing before publication.

## 2026-12-15 · Wave 7 published

The owner authorized approval, DSH release and publication of the four groups above. All four draft batches and four status-only publication batches returned executed. Publication IDs in group order were SZptLZqbBXZ9T6bH1fS4, 9omH5KBoWfqyjObPGanj, DnI9cfcxWw9hpk71fXOE and qTp3c08hwwJWrg0plq5H.

All 27 Russian product titles and corresponding category cards matched. The 88 existing language destinations linked both ways. Protected non-Russian product, variation, menu and WPML group comparisons passed. USD pricing, stock and option matches passed for 53 variations. Selected 45 available combinations in Chrome. Eight sold-out combinations stayed unavailable. No test orders.

Resolve Russian product categories through WPML for each English term. Four missing optional engraving inputs required copying the source configuration to Russian variations only, preserving the zero fee and the 13-character limit on the cross. Registered 18 option strings and scoped display to these 27 Russian pages. Reset choices between independent variation tests. Local verification and receipts are in outputs/russian-pilot-20261215/wave7-drafts including published.csv and run/cards.json.

## 2026-12-15 · Wave 8 pending review

All 106 previously identified products were still in stock with no Russian WPML entry. Checked 30 English cards on Russian category pages. OC returned pending_review and identical payloads for all four groups. All 390 validation checks passed. No approval, release or WordPress write.

- Chinese zodiac figurines, 9, UbeEwBA7DBHBSa5pIsqo
- Crystal suncatchers and wind spinners, 7, 9N95QFyp1TsSo9CCdfiX
- Nazar amulets and animal figurines, 7, 30oJK39aNO6BUVrerz3I
- Music boxes, 7, EDWia5pJBrMoVUgNZwHN

The nine Chinese zodiac forecasts are labelled as historical material from 2023. The Dazzle Cut and metalwork articles link to verified Russian pages. Comparison article 15928 has no Russian sibling, so the English link remains. Recheck 123 source variations and the language groups before publication. Evidence and the remaining 76 candidates are in outputs/russian-pilot-20261215/wave8.


### Wave 8 publication · 2026-12-15

The owner delegated approval of the four groups above. DSH executed the drafts and the four publication batches (f1BtzAZ2V99L2HX2qGON, 7qovmsf0R6758XElBoKK, KtJiRpi8UOGOVMwYviJd, RCiH3CE62gcmyoOBOndz). OC confirmed executed after verification. All 30 Russian category cards and products passed. Checked USD pricing, 123 variations including 10 out of stock, all 113 available selections in Chrome and 90 reciprocal WPML links. The comparison link to 15928 remains in English.

WPML remapped attachment IDs in nine unpublished Korean zodiac drafts. Files and order matched the backup. WooCommerce refreshed eight French zodiac lookup ranges from inverted 27.99–20.99 to 20.99–251.99 USD including the full set. Checked all eight storefronts. Underlying prices and stock stayed unchanged. Evidence in outputs/russian-pilot-20261215/wave8-drafts/published.csv and run/.

### Wave 9 review · 2026-12-15

All 76 remaining products were in stock without a Russian WPML entry. Verified English cards for 30 on the Russian storefront and both Russian article destinations. All 285 checks passed, including validation of proposals for 15 Elementor layouts. OC readback matched all 30 payloads in pending_review. No approval, release or WordPress write.

- Music boxes and miniatures, 7, 1h84IH3czFxZNTeu8Eus
- Nature and mythical creatures, 7, WBxYtABvXyjnlFcOZkLC
- Hearts and musical instruments, 8, RZ9YnrKwNwh8obkPjipJ
- Faith and celebrations, 8, NeYs8th7Hv1bDT2zolkX

Evidence in outputs/russian-pilot-20261215/wave9. The other 46 candidates are in remaining.json. Recheck stock, language groups, variations, engraving options and galleries before publication.

### Wave 9 publication · 2026-12-15

The owner delegated approval and publication. DSH executed the four draft batches and OC confirmed the four successful publication receipts (U4tkFNxzld3HfKJAuDw3, q75MMBtnoukZZQ7K5fEY, tb7hgKgwcRExbQH1Y89K, YM1YYW6rrelZcTEdFNT7). The first attempt FJjfWB9FLUcZAlW8ie27 returned HTTP 503 after saving only the sailboat Elementor correction. Recorded partial, checked the live fields and released a replacement with only outstanding edits. Russian descriptions for 1772 and 1899 now reflect WooCommerce tune options. Display translations are scoped to the 30 new Russian product IDs.

Verified all 30 public pages and category cards, USD prices, 112 variation records, 78 in-stock selections in Chrome and 86 reciprocal language links. The other 34 variations were unavailable, including two private duplicates on 1754. No order placed. For unicorn 16238, Korean 73651 retained the same image file under a new attachment ID with an empty gallery field. French 62019 had an inverted price lookup corrected to USD 25.99–32.99. Checked against backup and storefront. Other monitored records and menus matched. See outputs/russian-pilot-20261215/wave9-drafts/published.csv.

### Wave 10 review · 2026-12-15

Confirmed all 46 from the previous shortlist still in stock without Russian WPML entries. Verified 30 English fallback cards, 30 Elementor layouts and 104 source variation references. All six batches matched on OC readback in pending_review. No approval, release or WordPress write.

- LED and car diffusers, 5, zsqheVse2jTewdjp3CNl
- Crystal diffusers, 6, oF4KI0l6R5DolyyX5ld9
- Necklaces and jewellery boxes, 7, XPo226XUx9ukVZCXbIRZ
- Keepsakes and flower boxes, 7, HfxrlTt76LtOYECCPdnF
- Chandelier parts, 3, F26cP6eAlVexPAbcQVlz
- Whiskey chiller and custom music boxes, 2, cIzObai0JXeLhzIq9Q7c

390 checks passed. The standard no_new_tables check skipped the existing table on 35082. Separate parity.cjs checks confirmed unchanged structure and all 18 translated cells matched Elementor. Six internal destinations returned HTTP 200. Articles 16992 and 15928 still use English URLs. Preserve the 67150 quote button and 250 sets per model minimum. Recheck WPML, prices and options before publishing. Evidence and the 16 other shortlist products in outputs/russian-pilot-20261215/wave10.

### Wave 10 publication and recovery · 15 December 2026

30 Russian products published via OC and DSH. [Live product register](../outputs/russian-pilot-20261215/wave10-drafts/published.csv). All 30 Russian category cards matched. Checked 72 reciprocal WPML pairs, 104 variations against their sources and all 93 in-stock selections in Chrome with USD. No order or enquiry submitted. Verified the six-character engraving field on 35082, 18 table cells, the custom music box quote dialog and the three chandelier parts’ Russian contact links. Two related articles (16992 and 15928) remain in English.

OC draft HfxrlTt76LtOYECCPdnF stopped on HTTP 503. WordPress had already saved incomplete draft 76905. Recovery jFuuEMjDlFlQD7MqmEdO created the seven complete drafts. Check for incomplete saves and reserved slugs before retrying a create, even when DSH has no returned ID.

Publication batches in order were fdnTOOlRcIGrgwtcQtGL, Y5QIcmGLhikOH7atG2ow, Z7edeZiCpfJinKHvXMfM, DO0R2EAAjf3NbbnMPJOj, soF9aSaTs6JGbXnQTuQ3, sLvQJOOtkagP7QP9UNBc. Group 4 remains partial in the audit trail because WordPress added -2 to 77008 on publish. DSH batch c6WYFZcGbFYJKSgaBeSS released the slug from the isolated private draft and restored the intended URL. Batch yDqsnDQtGrihQfURTVVP published the other six. Both recovery receipts show executed. Do not replay the interrupted batches.

WPML changed media references on Korean drafts 71394, 71399 and 71400. The same 26 files remained in order and all three stayed in draft. Other-language content, prices, menus and translation relationships passed comparison. The 37 Russian option strings are applied to this set of Russian product IDs only.

### Wave 11 review · 15 December 2026

All 16 shortlist products were in stock, appeared in Russian categories and lacked Russian WPML siblings. [13 Russian proposals](../outputs/russian-pilot-20261215/wave11/review.html) matched OC readback in pending_review. No approval, release or WordPress writes. 134 checks passed across 8 Elementor and 5 standard products. Preserved 58 gallery image references and the source options for 69 variations. Verify rendered drafts before publishing. Keep 47443 virtual with its agreed-total quantity flow.

- Newborn keepsakes and baby frames (5) pKjEnBC8r01DGQbeeo5S
- Wedding and floral photo frames (5) k17H8zyBhmcj02h2Ifc9
- Swing figurine and dolphin dish (2) lSKgOTyDjUj7CWYeUy68
- Custom order payment only (1) Z077XJs9VHQvZOn80M6p

Held locally for review in wave11/held.json. 2115 has a previous hold and includes rose gold. 44238 describes a golden teak finish despite the earlier clear bear stock note. 2364 quotes US$4 excluding customisation while the quote-only product stores 3.10. Confirm whether those figures apply to the same specification before using the estimate.

### Wave 11 publication · 15 December 2026

All four reviewed draft batches and four publication batches executed through DSH. OC publication receipts in group order were Jfn4LKoP3hnDnQCR4lXG, f7NAOgjtFHqhKdUjWKaX, cigfcocr7mRsh3SoCqHq, 23bqA3U6PVFUikkrK6Vp. [Live register](../outputs/russian-pilot-20261215/wave11-drafts/published.csv).

13 Russian product pages and their category cards verified. All 58 gallery file references matched in order. Checked 36 reciprocal WPML pairs and 69 variations against English in USD. All 38 in-stock combinations selected in Chrome. The virtual payment product 77334 matched English 47443 and accepted quantity 2 in the form. No checkout or transaction submitted. The 19 option labels are scoped to the Russian products. WPML remapped media IDs on Korean draft 71233, preserving the six files and order. Protected content, price and menu checks passed. Products 2115, 2364 and 44238 remain held.

## 2026-12-15 Russian wave 12

DSH and OC confirmed execution for Bordeaux 49106 → 74620 (UlGHNGKgo2viNknd4IMW), Turtle 3285 → 74552 (jfi5xZJF2EV4JpHL5sne) and quote-only MagSafe 56780 → 74479 (3ofL5i3tBx66FoULiZ5w). Russian display changes cover option wording and internal links. See outputs/russian-pilot-20261215/wave12-release/published.csv, verified-web.json and money.log. Verified three category cards, 18 reciprocal language pairs, 16 variations, nine purchasable selections and wallet quote dialog. Bordeaux matched English in USD, GBP, EUR and HKD (538 and 593).

During publication four wallet parents (ES, FR, JA, zh-hant) lost duplicate price entries, parent regular price and where present blank sale fields. Both child options still match English and Russian at 14.36 in stock. Lookup ranges unchanged. See wallet-check.cjs and run/wallet.json. Legacy English parent lookup is stale and was left alone. Keep quote-only.

17 Sacred Symbols proposals pending review in a865NQUOYzSTLjlaKPJY, Q3M3qxFNnylknf3Ku8Ig, OyINc7Et6MihCkUpDN5a and w4PG1mn6YvXjK2URFAB7. Saved payloads verified. See wave12/review.html. No publication for these proposals. Keep 2115, 2364, 44238 and 1884 on hold. Next evergreen candidates 16992 and 15928 have links from earlier Russian product copy.

### Wave 12 Sacred Symbols release and article review · 15 December 2026

All four Sacred Symbols draft batches above executed. DSH published the 17 verified translations and OC confirmed execution for L2vECv42wum0hbOSD3V1, rHbDqZ0oIPyLJgWxH0MN, nhZHsgyEBykYgeUIH5rX, w5476bpGxQwMZLCUAxbc. Evidence in outputs/russian-pilot-20261215/wave12-drafts/published.csv and run/. Reused registered Russian labels scoped to the 17 new IDs. All 91 gallery file references matched in sequence. Verified 17 category cards, 54 reciprocal language pairs, and 132 variation records including 122 selectable combinations and four out of stock. EN 22036 and 22063 have no prices for October to December despite in-stock flags. Confirmed both EN and RU dropdowns offer January through September only. No prices changed. Protected comparisons passed.

OC f7udWL0yyvRSblrhblTm pending review only for posts 15928 and 16992. See articles12/review.html. Preserved 33 embedded images and 145 Elementor widgets. Seven internal Russian destinations returned 200. The old figurines category link uses the Russian Crystal Figurines category, which still has an English browser title.

### Russian guide articles published · 15 December 2026

Owner delegated approval and publication. OC f7udWL0yyvRSblrhblTm executed both drafts. Added RU category 441 to WPML category family 71306 (EN 345). EN 15928 → RU 77792 and EN 16992 → RU 77793 published with original dates. Batch sWvkbUnZs835vlkwwaVK remains partial because WPML remapped Elementor attachment IDs on 77792, stopping DSH after publication. Verified attachment file equivalence and no change beyond equivalent IDs and empty captions. Do not replay. Separate DSH receipt xQld7k1jrB7wC3AMnJPd executed for 77793. Both pages and archive returned 200 in Russian. All seven reciprocal language pairs and image loading checked. Non-Russian family and menu checks unchanged. Evidence under outputs/russian-pilot-20261215/articles12 in verified-web.json, front.log, run/back and resume.log.

### Wave 13 Russian review and duplicate investigation · 15 December 2026

Pending OC review only. 2mL7jDSLNtk0VsxG72b2 covers 31, 1725, 1875 and 35334. 4r6xLzEa49mclpEWWJNi covers 28906 and 28984. Verified saved payloads, 71 checks, five Elementor structures, 23 gallery references, 12 variation references and three Russian link targets. Check Anniversary option labels when drafting. No WP writes.

Read-only investigation in outputs/russian-pilot-20261215/wave13/family.json and public.json. Standalone English-coded posts 32581 (Traditional Chinese, WPML group 237534) and 36124 (Spanish, group 241077) match 2080 and 1851 respectively on SKU, main file, base price and publication timestamp. Old paths resolve to canonical zh-hant 65516 and es 60020. RU 74543 and 74073 live in established groups. Exclude the two legacy IDs from translation shortlists while those mappings hold. No evidence of why they were originally separated. Preserve redirects and existing groups. Four prior holds unchanged.

### Wave 13 published · 15 December 2026

Owner delegated approval and publication. Both review batches above executed through DSH. Publication receipts D1yR8OBNiaNEKLSHFfbT (77833–77836) and 6v5B5iIgza9d1W2Qf7K5 (77837–77838) confirmed executed. Scoped Russian anniversary labels to the two jewellery products. All six category cards, 23 gallery images, 12 variations, eight available selections and 15 reciprocal language links passed. Rose 31 and 77833 both displayed USD 54 with stored price 53.99. No protected family or menu differences detected.

Evidence in outputs/russian-pilot-20261215/wave13-drafts/published.csv, continue.log, run/remaining.json and pub-*-reported.json. 319 of 325 in-stock English-coded records have Russian publications. Holds 1884, 2115, 2364 and 44238 and duplicate records 32581 and 36124 remain untouched.
