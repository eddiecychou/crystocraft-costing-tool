# Contact Us | 21 December 2026

[Contact Us](https://www.crystocraft.com/contact/) uses WPML page group 118. The public layout puts email, WhatsApp and the existing Elementor enquiry form ahead of the office details and social profiles. Keep phone numbers in the office details only. Use sales@uart.com.hk for all visible email links and the Longhua address for Shenzhen. Keep distributor listings, the former group photo and the factory photograph out of the page, previews and sharing descriptions. The site-wide distributor login is separate.

| Language | Live page | Staging page |
| --- | ---: | ---: |
| English | 118 | 118 |
| Traditional Chinese | 20860 | 20860 |
| Spanish | 30186 | 30186 |
| French | 61450 | 61450 |
| Japanese | 33901 | 33901 |
| Korean | 69603 | 71842 |
| Russian | 73966 | 70232 |
| German | 77892 | 70354 |

Staging needed a new Korean test page. Staging ID 69603 belongs to a product variation. Resolve each language by group and page type before changes.

The public template is in the scoped WordPress loader `cc-contact.php` and its `cc-contact-r1` directory. Elementor may render a cached document even after a data filter runs. The loader retains the rendered form widget `7c27acaa`, including its fields, locale and honeypots. It changes the visible labels and submit text. Submission routing remains in Elementor. Keep this widget in the editor and verify the rendered page after template or plugin changes. The original page body remains in the editor. The old directory and photos could return if the loader is disabled or cannot identify the form. Retain the live violin banner and Questrial files in `cc-story-r1`.

The working directory is `outputs/contact-20261221`. The private snapshot `contact-118-live-1/originals.gz` covers the eight source pages, Elementor data and mappings. To roll back, disable only this loader and refresh the eight Contact Us URLs. Check whether the resulting old contact details are acceptable before rollback. No full-site restore is needed.

The second release removed both fax numbers and reserved space for the existing floating WhatsApp button. Leave it visible at all scroll positions. The previous template and stylesheet are backed up under `contact-118-live-2/before`. The shared WhatsApp plugin remains unchanged. Staging has no floating widget, so its test reserves the same space. On live, Chrome verified the fixed button and clearance on all eight pages at 320, 390, 768 and 1440 CSS pixels. Touch emulation checked the widget at the introduction, form, offices and footer, and followed each language to the next. Both the form and direct links were checked without sending any messages. All eight pages returned HTTP 200 with the new sharing image and matching language destinations. The published WPML group, hidden Simplified Chinese and original editor hashes were unchanged. See `live3.log`, `live-qa` and `scroll.log`.

## Social links and contact choices

The third release keeps the Hong Kong landline in the office details and removes it from the introduction. The WeChat invitation and QR code have been replaced with [Instagram](https://www.instagram.com/crystocraft), [YouTube](https://www.youtube.com/crystocrafthkg) and [Facebook](https://www.facebook.com/crystocraft). The private backup of the prior files is `contact-118-live-3/before`.

Both staging and production passed all 32 layout checks per environment. The German cache refresh did not report a status. A normal browser visit to the canonical German URL returned 200 with the new hero and all three correct links. All eight live pages passed link, sharing image, form markup and local validation checks. Mobile taps completed a full language loop and WhatsApp stayed accessible during scrolling. No enquiry or social message was sent. The WPML and editor snapshots matched after deployment. See `social8-*.log`, `final.cjs`, `final.py` and `scroll.cjs`.
