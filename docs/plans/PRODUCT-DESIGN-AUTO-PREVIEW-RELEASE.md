# OC Product Design automatic 3D preview release

Released `138e2ed55e3c5ec237d68935540be51059da8c4b` on ua-product-manager. [GitHub run 50082978643, attempt 1](https://github.com/eddiecychou/crystocraft-costing-tool/actions/runs/50082978643) passed product-search and customer-merge-emulator. The exact commit check ran again before each deployment. Both used the same local build, with a matching file manifest.

| Environment | Netlify ID | Check start UTC | Admin | Approved buyer | Firebase probe |
|---|---|---|---|---|---|
| [candidate](https://6b23fbe5123d4fbee839b502--ua-product-manager.netlify.app) | 6b23fbe5123d4fbee839b502 | 2026-12-17T15:15:30.637Z | PASS | PASS | 200 |
| [production](https://portal.crystocraft.com) | 6b23fd49771c70f95f8c0634 | 2026-12-17T15:20:00.300Z | PASS | PASS | 200 |

## Automatic previews

Generated binary STL sizes in bytes. All four cases on both sites produced a single part below 3,000,000 bytes. The original file checksums matched. The Shapr3D case used the matching STEP export in Optional preview.

| Environment | Rose STEP | Rose STL | Shapr3D with STEP | IGES |
|---|---:|---:|---:|---:|
| candidate | 2,899,084 | 2,899,484 | 2,899,084 | 8,484 |
| production | 2,899,084 | 2,899,484 | 2,899,084 | 8,484 |

Fresh password sign-ins in Chrome passed on both sites, including reload and runtime checks.

- QA_ADMIN_EMAIL reached /dashboard with the admin role and no optional status field. Checked activity, Settings navigation, catalogue and the live Rose library including rotation of the saved V5 preview.
- QA_CUSTOMER_EMAIL reached /shop as an approved customer. Checked featured products, images, public pricing fields (the selected item had no published tiers), Range, staff route redirects and HTTP 403 on restricted activity and design asset requests.
- The browser ran the real converter and viewer. In-memory responses isolated test saves from storage. Verified rotation, reopening and both STEP downloads. At 375 px checked file replacement, error handling, original-only fallback, recovery and cancellation. The real project listing matched after reload. No design records, Firestore rules, Storage rules or database migrations changed.
- Passed 58 design tests, 11 login tests, targeted lint, 1,385 prebuild tests and the release build. Temporary local logs, SHA manifests and screenshots (phase-prefixed admin, customer, live, step, stl, shapr, iges, mobile and reopened) are in `/private/tmp/oc-auto-preview-release-1812`.

## Served files

Both sites matched these local SHA-256 digests.

| File | SHA-256 |
|---|---|
| `/assets/index-Bl5wNMqo.js` | `466035a5a3823f9ad801c40c33039464641e1ee0db266ee4a24ad9b470118fb1` |
| `/assets/Projects-CSURWht-.js` | `8c6e2681b0681d77951b09e548f3ef073e9d38c0cdab95c805e51218eff789ba` |
| `/assets/ModelPreview-BJjgge6t.js` | `f128232f8229b69ae99406b9fbbfb298d199563537f152a018a8fd1a067496f4` |
| `/assets/pdPreview.worker-Bp-wO8ds.js` | `7a97caef56444aaae72e8cfee75e14c40340f0a747f7d1959609e6c0167957a3` |
| `/assets/occt-import-js-BhHfLpto.wasm` | `33391fc9d94ea5c869a6718488bf0a9a464222bac9bdc764dfe1690cef281952` |
