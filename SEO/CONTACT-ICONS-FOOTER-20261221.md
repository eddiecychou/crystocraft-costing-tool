# Contact icons and distributor footer · 21 December 2026, Hong Kong

## Contact Us

The owner approved the charcoal preview for all eight language versions. The deployed Contact template uses three inline, decorative Font Awesome brand glyphs from Elementor with the visible names and existing personal-data-free public destinations. No new icon font loads. The icons use the site charcoal #37383c. The production template and stylesheet changed. The loader, localized text, form and sharing-image definitions stayed in place.

The production and staging browser runs each checked eight languages at 320, 390, 561, 768, 1081 and 1440 CSS pixels. The live German refresh returned no status. The canonical German page subsequently returned 200 and rendered all three icons. Production WPML and editor snapshots matched before and after. No contact form was sent.

The working files are under `outputs/contact-20261221`. Use `source` and `build.py` for the current Contact package. The live package digest list matches `icons/live/all.sha`. The previous public package is in the private host directory `contact-icons-live-ac821dd3937a/before`. Compare its manifest to the rollback target and the current server files to the deployment manifest before restoring just the two changed files. Refresh the eight contact URLs if restoring.

## Former Swarovski distributor notice

The owner approved removing the conditional footer acknowledgement site-wide. The new must-use plugin `cc-hide-swarovski-note.php` uses the existing `crystocraft_trademark_notice_enabled` filter. It leaves the Crystocraft trademark, comparison article, product copy and discontinued range information intact. No WPML or WooCommerce records were edited. The plugin digest is `125646f049d38297fc39ea81fde417fddd557bf8088762683ccb4ba6419072b8`.

Staging and production each had 10 affected URLs and one unaffected Contact page in the initial comparison. All returned 200 without the notice after the change. Language alternates and the eight comparison article hashes matched. Two additional product samples retained their discontinued information and language links. The 23 additional production pages also returned 200 without the notice. There were 35 targeted cache refresh attempts. The first three did not return status codes, so the public readbacks are the check of record. No site-wide cache flush was run. Previously cached URLs beyond the checked set can retain the old notice until expiry.

The host backups are in the private directories `retire-trademark-live-125646f049d3` and `retire-trademark-stage-125646f049d3`. To roll back, verify the current hashes first, move just the new filter file out of the active plugin directory, then refresh affected pages. The original notice plugin remains unchanged. Evidence and scripts are under `outputs/contact-20261221/footer-notes`.
