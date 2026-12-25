# Crystocraft Cool Charcoal screen styles

Published as a one-off on 25 December 2026 at 03:28 UTC. The bulk publishing hold remains in place.

The two runtime files are cc-screen-style.php and cc-screen-style/screen.css. Keep these relative paths together when installing. The plugin uses WordPress's front-end enqueue hook, adds the cc-brand-screen body class and asks for screen media only. It uses the Work Sans faces already supplied by the public theme. It does not edit the theme, WPML content, product data or the corporate quotation policy. The separate card and enquiry prototype is excluded. Retain status and stock colours, swatches, logos and photography.

## Design reference

Use docs/skills/DESIGN-SYSTEM.md on origin/main, Shared appearance. The local checkout predates that section. Use Georgia headings and Work Sans text with platform fallbacks. Cool Charcoal is #37383C for headings, #48494F for controls and #5E5F67 for secondary text. Use #F3F0E9 cream and #674951 garnet for small accents. Do not globally replace arbitrary source colours in images, embedded artwork or third-party controls.

## Preview evidence

Local outputs/WP-Charcoal contains the saved public HTML, run.cjs, summary.py, preview.py, inspect.cjs, comparison screenshots and measurement files. Compare the candidate with the same captured markup at 360, 768 and 1440 CSS pixels. The home, corporate category, passport holder and contact templates have eight languages. Additional English checks cover the ballet trophy, wine decanter and customer service templates. The harness replays locally with page scripts disabled, includes a static first-slide fallback, and toggles the stylesheet and body class. It checks visible text fonts, selected old colours, horizontal overflow, text clipping, key controls and unchanged links, form fields, prices, variations and stock markup. It does not execute WooCommerce, consent, analytics or payment flows. Missing images outside the preview areas can affect intrinsic widths in replay.

## One-off release verification

Follow SEO/WEBSITE-PACING.md for website operations. The plugin paths were absent on both hosts. Only the loader and CSS above were installed, CSS before loader. Roll back by removing this loader first and its CSS after confirming the installed hashes match passed.json. Preserve unrelated files and the bulk publishing hold.

See outputs/WP-Charcoal/stage.log, passed.json and publish.log. Staging guest checks using the staging QA routes exercised the 16-image gallery, variations, cart, order review and removal at 1440 and 390 px. The cart and checkout agreed at USD 78.48. Tablet checkout fit at 768 px. Staging offered no payment gateways. Two temporary payment choices from WooCommerce templates were tested in the browser only. No payment or order was submitted. The staging newsletter launcher was unavailable. Production gateway enablement matched before and after installation.

Production verification returned 35/35 current pages with the same CSS hash, without any purge. The shared bulk pause marker remained byte-identical. See verify.log, live-check.cjs, readback.json and live-shots in outputs/WP-Charcoal. All 105 static Chrome layout checks passed at 360, 768 and 1440 px. Language coverage was de, en, es, fr, ja, ko, ru and zh-hant for home, corporate gifts, passport and contact. The three additional templates were English only. Production checks used downloaded markup and CSS with local assets. Interactive cart and checkout tests were confined to staging.
