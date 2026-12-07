# Animated GIFs in OC catalogue galleries

Deployed 8 December 2026 (Sydney) from `6604a2bf316109841e64030d677c5a26eb1c089c` on `codex/preserve-corporate-gifs`. The parent is the preceding live release, `42a3bcf0`. Corporate Gifts and Range preserve GIF uploads and their original animation on catalogue cards, detail heroes and downloads. Existing JPEG photos follow their existing handling.

Both required jobs, `product-search` and `customer-merge-emulator`, passed on attempt 1. The release preflight checked the commit before both uploads. The local production build passed, including 39 product-image tests. The Firebase configuration and card image tests passed 15/15. No rules, schema or authentication configuration changed. [GitHub Actions run 47838196352](https://github.com/eddiecychou/crystocraft-costing-tool/actions/runs/47838196352)

| Environment | Deploy | Served entry bundle | Firebase probe | Verified in Sydney |
| --- | --- | --- | --- | --- |
| Candidate | `6b16c104553aa340261bac98` | `/assets/index-9flbB7We.js` | HTTP 200 | 08 Dec 2026 01:24 AEDT |
| Production | `6b16c1e2272fb89242c0ed46` | `/assets/index-9flbB7We.js` | HTTP 200 | 08 Dec 2026 01:27 AEDT |

The first candidate returned HTTP 502 for the customer catalogue. Netlify had omitted an external function dependency when the checkout used a symlink to node_modules. The verified candidate used a local dependency tree from the previous release with an identical lockfile. The production artifact matched the verified candidate.

Fresh email/password sign-ins in separate Chrome sessions passed on both the candidate origin and portal.crystocraft.com.

- The designated QA administrator reached the dashboard, opened the internal catalogue, retained admin navigation after reload and encountered no runtime or lazy-chunk errors.
- The designated approved customer reached the shop, opened a product detail, refreshed and remained in the customer shell. Staff navigation was absent, the portal administration route redirected to the shop, and no runtime or lazy-chunk errors occurred.
- On https://6b16c104553aa340261bac98--ua-product-manager.netlify.app, the customer clicked the ornament gallery download and stayed on the product page. Chrome saved `Custom Flat Snow Globe Christmas Ornament.jpg` (466,225 bytes, JPEG 1254 1254). SHA-256 `5a50e420b512d3258abe913e48fb10766392a918915f6c843224dac6bf747f8e` matched the download response.
- On https://portal.crystocraft.com, the customer clicked the ornament gallery download and stayed on the product page. Chrome saved `Custom Flat Snow Globe Christmas Ornament.jpg` (466,225 bytes, JPEG 1254 1254). SHA-256 `5a50e420b512d3258abe913e48fb10766392a918915f6c843224dac6bf747f8e` matched the download response.

## Nativity storefront hero

The compressed storefront GIF is 4,971,677 bytes, 880 × 880 pixels and 15 seconds long. It contains 222 encoded frames and loops continuously. The original animation was 17,924,571 bytes. The authorized upload used the product editor, with Storefront visibility and generic branding. The gallery star and settings persisted after reload.

A fresh approved-customer session loaded the live ornament page and received image/gif with SHA-256 `e5b5499f870ba37f88c78e14d9ec29a794ce531557c9eed8ed49b020921d6563`, identical to the compressed project file. Two captures of the hero 2.9 seconds apart differed across 23,951 pixels. The same hero loaded after a refresh. [Live ornament](https://portal.crystocraft.com/shop/corporate/mcp_6ff293a0714a99a2067261d201c4e2b86df7a090)

The local release evidence is in `/private/tmp/oc-gif-changes.hMfIqt`, including cropped staff/customer screenshots for each environment, download checks and the live animation captures.
