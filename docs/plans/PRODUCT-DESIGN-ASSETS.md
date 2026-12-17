# Product Design · Design files and versions

[Released with the Crystal Fabric Rose pilot](PRODUCT-DESIGN-ASSETS-RELEASE.md). Uploads are private.

## Using the library

Open a project and expand **Design files & versions**. The collapsed panel performs no asset reads. Add an original file, a design revision label, a brief reason and an optional preview. Use **New revision** on the existing file to maintain continuity. Search current filenames, titles, labels and notes. Filter by category or approved state. Small raster thumbnails are opt-in.

A native CAD file needs a separate binary STL preview for interactive rotation, moving and zooming. Use a matching revision, with at most 900,000 triangles. Images and PDF open directly. Other source formats download in full. Each original and each preview may be up to 100 MiB. Large files need browser memory for assembly and validation.

**History** retains earlier entries with the author, timestamp, project revision and reason. Restoring a previous entry creates a new draft. Only admins can record file approval, with a note. Approval keeps a separate history entry. It has no effect on production status, client access, project revision or catalogue visibility.

## Private storage

- React uses `src/pages/pd/ProjectAssets.jsx`, `ModelPreview.jsx` and `src/domain/pdAssets.js`. The shared validation contract is `src/pdAssetModel.js`.
- `/api/pd-assets` rechecks the ID token and database profile for every operation. Access requires admin or staff with product_design. Archived projects are read-only. All data goes through a same-origin function with private, no-store responses. No token URLs or client SDK file writes.
- Firestore stores heads in `pd_projects/{id}/assets/{asset}` and immutable entries in `versions/{n}` below each head. The transaction checks the current project and asset revisions, stores the current project event ID and appends the new entry. Design labels are independent of the project revision and the file history counter.
- Storage uses `pd_private_assets/{project}/parts/{sha256}`, with immutable 3 MiB parts to fit function payload limits. Each manifest records ordered hashes and the whole-file digest. The server re-reads and validates uploaded parts before publishing metadata. Downloads verify the original in the browser. A retry can reuse identical parts within the project. Existing client rules deny direct access to these paths.
- The pilot has no deletion or automatic garbage collection. Cancelled uploads can leave unreferenced parts. Before wider rollout, measure real transfer times, reads and storage, plan retention and reconciliation, and validate independent backup and recovery of both manifests and bytes. Never remove a Mac original based on a successful upload alone. Metadata lists currently load all heads for an expanded project and all versions for one selected file.

## Reproducing the local review

Use Firebase CLI with Java 21 and a temporary emulator configuration pointing at copies of this checkout's firestore.rules and storage.rules. Bind only to 127.0.0.1. Example configuration and commands follow.

```json
{"emulators":{"firestore":{"host":"127.0.0.1","port":8547},"storage":{"host":"127.0.0.1","port":9347},"ui":{"enabled":false}},"firestore":{"rules":"firestore.rules"},"storage":{"rules":"storage.rules"}}
```

```sh
firebase emulators:start --only firestore,storage --project demo-oc-rose --config /path/to/temporary/firebase.json
# In another terminal, from the costing-tool checkout
export FIRESTORE_EMULATOR_HOST=127.0.0.1:8547
export FIREBASE_STORAGE_EMULATOR_HOST=127.0.0.1:9347
npm run test:design-projects
node --test qa/pd-assets-emulator.mjs
node qa/pd-assets-pilot.mjs '../Product Design/projects/2026-11-large-crystal-fabric-rose/09-oc-pilot/pilot.json'
```

The pilot prints a temporary loopback URL after comparing every original and preview byte for byte. The uploader and access profiles are local fixtures. No private project binaries are bundled with the application. Keep the manifest in Product Design. The manifest contains project display fields and ordered file rows of [series ID, title, category, revision label, note, original path, optional preview path]. Paths resolve relative to the manifest.

Local QA on 17 December covered the real V5 assembly and petal pair, the editable archive, and V4/V5 drawing history. Desktop and 375 px Chrome tests showed zero horizontal overflow. The second pass shortened the preview heading, added a move mode for close inspection and made small thumbnail loading opt-in. Production access and Rose file readback were verified separately. Billing and large-scale performance remain unmeasured.
