# Product video session handoff · 23–24 December 2026

[Workflow](../docs/skills/PRODUCT-VIDEO.md) · [Lessons](../docs/skills/LESSONS-LEARNED.md#product-video--24-december-2026)

## Scope and chronology

The initial GIF pilot used Crystal Fabric Rose, Pocket Sweetie Angel and Spinning Whiskey Tumbler. Source recovery followed because basic GIF conversion kept the original choppy movement. The owner approved 20 upgraded masters and held ten remaining source candidates. The subsequent storage migration covered 20 selected sets, leaving 13 other sets unchanged in that inventory. These counts have different scopes. Do not treat the entire catalogue as migrated or every camera source as recovered.

The earlier local release note (untracked file `docs/plans/oc-mp4-first-release.md` in the MP4 worktree at revision `828a2a6e`) records 1,476 local tests, both required [GitHub checks](https://github.com/eddiecychou/crystocraft-costing-tool/actions/runs/51363047251), candidate `6b2be3cc4d62fa74f219c386` and production `6b2be461d01012d370e9a449`. It records dual-role checks, mocked upload, JPEG downloads, conversion skips and desktop/mobile emulation. Original media and previous derivatives were backed up under `~/Movies/Crystocraft-OC-Archive/2026-12-batch20`. Legacy GIF links retained JPEG stills for compatibility. Active bytes for that batch fell from 93,109,379 to 33,567,415 at migration. That is a historical storage measure, not a billing or page-speed result.

The following media and WordPress changes were separate from that app release. Evidence paths below are local relative to `outputs/OC-MP4-pilot/Source-motion/Glass-review/`. Do not add this output tree to Git. Check the server and current source generation again before any future change.

## Smooth-Spin whiskey tumbler

[OC](https://portal.crystocraft.com/products/t4K7qV659Ujgz4Tg0B4Q) · [Buyer detail](https://portal.crystocraft.com/shop/corporate/t4K7qV659Ujgz4Tg0B4Q) · [Public product 3194](https://www.crystocraft.com/product/spinning-whiskey-glass-smooth-spin-base/)

- Five OC options were investigated. The final combined hero shows three finishes. No claim of separate videos for all five. The public Crystal Fine Rock tumbler 66627 is a different product and was left alone.
- The owner flagged tilt and artificial-looking alternatives. The approved unlabelled cut uses actual stainless steel, rose gold and aluminium with China glass, four seconds each. See `Camera-edit/master.sh`, `shots.sh`, `tweaks.sh` and `env.sh`. Sources include Whiskey Glasses C0012.MP4 and C0021.MP4 and the 20240510 SmoothSpin China Glass event C0003.mov. Resolve local paths before reuse. Earlier still-based comparisons and labelled exports are review material.
- Approved `Tumbler-Original-Footage.mp4`, 12 seconds, 1000 × 1000, 25 fps, 4,710,032 bytes. SHA-256 `62716b810826404e47a7e6de06c89170d4744ca71a7029810d9cb7b59315ec4a`. Live OC media matched before public publication. See `Combined-playback.log` and `Combined-continuous.log`.
- Public package `b4d45a294663691f5298`, module `cc-tumbler-motion.php`, file `cc-tumbler-62716b81/tumbler-62716b81.mp4` under WordPress mu-plugins. Four GIFs consolidated into one gallery video, also used in the description. Three inline stills retain the rose gold and both ice-ball views. Gallery went from 17 to 14 slides. Four selectors and 32 variations retained.
- Evidence in `Tumbler-Web/` includes the module, sum, rev, stage-combined.log, publish.log, live-playback.log, languages.log, before/after snapshots and screenshots at about 1.6, 5.6 and 9.6 seconds.

## Spinning wine decanter UC021-C14

[OC](https://portal.crystocraft.com/products/nOxjaJOcxB9V4lORUwtt) · [Buyer detail](https://portal.crystocraft.com/shop/corporate/nOxjaJOcxB9V4lORUwtt) · [Public product 42669](https://www.crystocraft.com/product/spinning-wine-decanter-glass-with-crystals/)

- The earlier 21.46-second slow-motion OC cut was superseded. Six public GIFs became one video with four supporting inline stills. The edit uses seven files from Final Cut Pro events 20240511 RedWineSpinner, 20240518 RedWineSpinner and 20240625 Spinning-Method. Some are alternate takes. See `UC021-C14/Website/Decanter-sources.md` for timecodes, including two different C0005.mov files.
- Initial public package `f0cb9392b0623346a28d` used Decanter-Complete.mp4. Its first targeted refresh timed out after installation. Readback and paced browser checks confirmed publication. This version was subsequently replaced.
- Approved final `UC021-C14/Website/Centered/Decanter-Centred.mp4`, 30.25 seconds, 726 frames, 1000 × 1000, 24 fps, 6,052,417 bytes. SHA-256 `14008a32894d091f61f9dd2e73cc622246f743b67291b99457fcff692863b1a0`. The first 62 frames were reframed without zoom, extending the right edge around the wrist. All remaining 664 decoded frames matched the previous combined cut. The upside-down shot is visible at 18 seconds. See Centered/reframe.py and assemble.py.
- Public package `3ff326c25142d9967049`, module `cc-decanter-motion.php`, file `cc-decanter-d08e7826/uc021-c14-14008a32.mp4`. The directory still carries the older identifier. Check the filename. Gallery went from 14 to nine slides. Two selectors and six variations retained. See `UC021-C14/Website/Centered/Release/` for both layout screenshots, hashes, logs and snapshots.
- OC source generation `1796953350063606` stayed unchanged. Previous MP4 generation `1798082403526678` backed up under `UC021-C14/Original-media/`. New generation `1798085159706263` read back with the approved hash. See `UC021-C14/Website/Centered/OC/` for storage, admin and buyer logs. Admin playback, buyer detail and full card loops passed at both widths. Both buyer card loops reported zero dropped frames. Mobile admin reported one dropped frame.

## Verification boundaries and follow-up

Both public releases passed staged and live English Chrome checks at 1440 px and 390 px with touch emulation. Each second thumbnail played the intended MP4. Live loops, pause on photo change, inline playback and zero horizontal overflow passed. The staging environment logged jQuery Migrate and Yoast warnings. These did not prevent playback. No physical phone or Safari test was performed.

English, Traditional Chinese, Spanish, French, Japanese, Korean, Russian and German public HTML checks confirmed one unique video URL per product, zero old targeted GIF images, expected thumbnails, selectors and canonical links. Saved product snapshots matched before and after across eight languages. These were HTML and record comparisons, not 16 separate interactive playback tests. Original WordPress media remained available. No catalogue-wide deletion, pricing change or checkout test was part of these releases.

Use the recorded packages only for diagnosis. Local scripts reference temporary paths and old generations. Re-resolve assets, compare current hashes and follow the workflow before any approved future publication or rollback. Earlier separate requests about other product footage, including the diamond glass background, should be verified independently before claiming closure.
