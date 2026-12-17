# Product Design · Design files and versions

[Released with the Crystal Fabric Rose pilot](PRODUCT-DESIGN-ASSETS-RELEASE.md). Uploads are private.

## Using the library

Open a project and expand **Design files & versions**. The collapsed panel performs no asset reads. Add an original file, a design revision label, a brief reason and an optional preview. Use **New revision** on the existing file to maintain continuity. Search current filenames, titles, labels and notes. Filter by category or approved state. Small raster thumbnails are opt-in.

### View 3D preview size

In the updated upload form, selecting a STEP/STP, IGES/IGS or STL original starts a local conversion. **Review 3D** lets you rotate and zoom before saving. The browser creates a separate binary STL under 3,000,000 bytes, so View 3D needs only one download part. Small compatible binary STLs retain their original bytes. Each original can still be up to 100 MiB.

For Shapr3D or Blender, choose the matching STEP, IGES or STL export under **Optional preview**. Only the generated display copy and the untouched original are submitted. An explicit image or PDF takes precedence. Replacing the original resets the optional input. If a conversion fails, choose a simpler export or select **Upload original only**. Only submit once the preview matches the intended assembly. Check small holes, joints, colours and curved surfaces. Use original CAD for dimensions and manufacturing.

The browser worker loads the bundled CAD engine on demand. No third-party service receives files. No historical revisions are converted automatically. To refresh a preview, choose **New revision** with the original, retain the design label and record the preview change. Verify the original SHA-256 before and after upload, the preview size and checksum, rotation and history. The existing viewer still supports legacy binary STLs up to 900,000 triangles.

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
