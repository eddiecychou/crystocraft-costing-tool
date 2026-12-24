# Corporate Gift Solution • 21 December 2026

The [article](https://www.crystocraft.com/blog/corporate-gift-solution/) uses the eight existing published posts in WPML group 68350. The public layout, copy, images and film controls come from the scoped WordPress loader `cc-gift-projects.php` and its `cc-gift-projects-r1` directory. The previous Elementor content remains stored as a fallback. Future public copy changes must be reflected in the template. Keep the dependencies on the existing homepage butterfly film and workshop film, both posters and Questrial when replacing their asset directories.

| Language | Live post | Staging post | Verified internal destinations | Examples linked to enquiry |
| --- | ---: | ---: | ---: | ---: |
| English | 53123 | 53123 | 34 | 0 |
| Traditional Chinese | 59792 | 59792 | 33 | 0 |
| Spanish | 59791 | 59791 | 33 | 0 |
| French | 64346 | 64346 | 33 | 0 |
| Japanese | 61167 | 61167 | 33 | 0 |
| Korean | 69599 | 71813 | 24 | 7 |
| Russian | 74081 | 70201 | 23 | 8 |
| German | 78007 | 70380 | 25 | 7 |

Staging post 71813 was created and linked as the Korean translation of English post 53123. Staging ID 69599 belongs to a Ballerina product variation. Never copy IDs across environments. Staging has a smaller catalogue, so the preview has additional enquiry links. Missing translated projects open the local enquiry section and insert the selected item into the email subject and WhatsApp text. Related stories or optional product recommendations without a published translation are omitted. Recheck WPML destinations before a future build.

The release workspace is `outputs/corporate-story-20261221/multi`. The public audit, screenshots and browser results are in `published.csv`, `public-checks.json`, `live-verified` and `live-touch-final.log`. All eight pages passed at 320, 390, 768 and 1440 CSS pixels with seven visible language choices, 16 images and two film sources each. Playback and pause were exercised on English and Korean. Touch emulation followed the entire language loop. No enquiries were submitted. The English canonical URL needed a targeted cache purge before its final successful check.

The private backup is `gift-68350-live-3/originals.gz`. Live post and editor hashes, WPML mappings and hidden Simplified Chinese were unchanged. To roll back, disable the scoped loader, refresh the eight article URLs only and verify the legacy layout. Avoid restoring the full database. The staging loader uses the earlier filename `cc-gifts-qa.php`.

## Graphite design preview on staging

The [staging article](https://homepage-stage.crystocraft.com/blog/corporate-gift-solution/) uses the [website design system](../design-system/website/README.md). Only the staging article stylesheet changed. The eight language templates share the graphite hero and enquiry panels, cream sections and white text on primary buttons. Photography and films retain their original colours. The approved design was subsequently published.

The staging build reads `brand/gifts.css` under the release workspace. The previous staging stylesheet is backed up privately at `gift-68350-stage-brand-0d13c50cb726/before.css`. The browser reports in `brand/qa` cover the 8 translations at 320, 390, 768, 1024 and 1440 CSS pixels. All 40 layouts passed the palette, type scale, link and overflow checks. The English hover and focus checks are in `brand/states.log`. The live release retains its own Questrial path.

## Graphite release

Only the live article stylesheet was replaced. Its previous version is backed up under `gift-68350-live-brand-8e096e5c6a72/before.css` on the private host. The server checksums matched `brand/live-new.sha`. The original and final mappings and editor hashes match. Chrome checked 40 layouts across the eight translations, the touch language loop, the enquiry links and both videos. See `brand/live-qa`, `brand/live-touch.log` and `brand/live-states.log`. English returned the expected design despite the missing initial cache refresh status.
