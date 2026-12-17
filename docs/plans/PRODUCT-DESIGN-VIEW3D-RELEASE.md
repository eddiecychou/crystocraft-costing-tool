# Product Design · View 3D release

OC · ua-product-manager · `4e0bb9c2633ba7c047af44d8034aee76e16873ce`

| Environment | Netlify ID | Checks started (UTC) | GitHub CI | Progress visible | Model captured |
|---|---|---|---|---:|---:|
| [Candidate](https://6b23ee75ae0a0c5001940d2b--ua-product-manager.netlify.app) | 6b23ee75ae0a0c5001940d2b | 2026-12-17T14:16:58.577Z | [Run 50070006775](https://github.com/eddiecychou/crystocraft-costing-tool/actions/runs/50070006775), attempt 2 | 68 ms | 44,024 ms |
| [Production](https://portal.crystocraft.com) | 6b23ef8fd5cdbae6235e03ba | 2026-12-17T14:20:37.569Z | [Run 50070006775](https://github.com/eddiecychou/crystocraft-costing-tool/actions/runs/50070006775), attempt 2 | 83 ms | 36,584 ms |

Both product-search and customer-merge-emulator passed for this commit before each upload. The first workflow attempt hit a 20 s timeout in the agreed-rate test in quote-items-emulator. The rerun used unchanged code and checks. The Vite production build, 1,375 prebuild tests, targeted no-undef lint and 63 focused tests (3 preview, 49 design and 11 login) passed. Both Firebase configuration probes returned HTTP 200. No rules, schema, permissions, catalogue or design files changed.

## Chrome checks on both deployments

- **QA_ADMIN_EMAIL · PASS** — Fresh password sign-in verified the admin profile and /dashboard, Settings and Portal navigation, dashboard activity, product catalogue, Rose project reload and private file listing. The viewer closed mid-load and reopened. The model rendered, the Left control changed the canvas and closing retained the project.
- **QA_CUSTOMER_EMAIL · PASS** — Separate fresh password sign-in verified approved customer access to /shop. Featured image, product, price tiers, Range and refresh passed. Internal routes redirected to /shop. The design files, staff photos and workbench endpoints returned HTTP 403. No unexpected runtime, auth or chunk-loading errors for either role.
- **Rose preview** — The candidate recovered from a browser-simulated interruption using Retry preview. Production used a normal View 3D click. Each loaded nine parts with a peak of three concurrent requests and checked the file digest before rendering. Timings are single observations, including the first canvas capture.
- **Evidence** — Local verification files in `/private/tmp/oc-view3d-release-1812` include candidate and production results and phase-prefixed admin, customer, library, progress and model PNGs. Private screenshots remain outside Git.

## Served assets

The following SHA-256 values matched the local build on both origins.

- `/assets/index-fZMmudmq.js`  `8623498676491ccefe650b911ed13d6486b7f27f8065350eef56e863ea145dfb`
- `/assets/Projects--eG1CpOm.js`  `8954c2a84af449ffc50a52d5faa98ff471296f46ce3bf86e3a292fcc9899e2bf`
- `/assets/ModelPreview-Bezr2uSD.js`  `041bb56e07d21f176ed49e9be46951e62c4983b7a37d2d098c797123f80b3e7f`
