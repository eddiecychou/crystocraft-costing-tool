# Operation Center corporate-gift writer (local MCP)

This local stdio server exposes restricted corporate-gift draft tools plus the
read-only catalogue tools `search_products`, `get_product`,
`get_product_costing_readiness`, and `prepare_catalogue_collection`.
The latter is **dry-run only** in this first release: it validates planned
catalogue metadata and pricing against real OC data but cannot save, activate,
or publish a price. The endpoint writes one `products/{id}` record with
`status: concept` and `active: false`. Staff finish images, sourcing, costing,
and any activation in the Operation Center UI.

The second tool requires an existing supplier ID and both the `products` and
`supply` capabilities. It creates the inactive concept product, a single
component, and its preferred supplier quote in one atomic write. It does not
create suppliers, upload images, set sales prices, calculate freight or margin,
or activate the product. Quote terms and supplier cost belong in quote fields,
never in catalogue descriptions. The bundled creation tool only creates a new
product. The separate `add_corp_gift_component_with_supplier_quote` tool adds
one component and quote to an **existing inactive MCP Concept** product,
without editing the product or its existing components. `search_suppliers`
finds an existing supplier by English/Chinese company name or contact; neither
tool creates a supplier.

The add tool defaults to `dry_run: true`. A live call requires explicit user
approval, `dry_run: false`, a UUID `request_id`, an existing product and
supplier ID, and sourced component quantity/unit, specification, cost, MOQ and
source notes. `CNY` is normalized to OC's `RMB`. The same request ID and
identical content return the original component/quote after a timeout; changed
content with that ID is rejected. The component, quote and append-only audit
record are one Firestore commit with create-only preconditions. The audit names
`mcp-product-writer-service` as service principal and `requested_by: unknown`;
it does **not** claim to identify the human operator. No product, tier,
published price or existing component is updated.

## Service identities (macOS)

Run from `mcp/product-writer`:

```sh
npm ci
export OC_FIREBASE_API_KEY="<the project's public VITE_FIREBASE_API_KEY>"
npm run provision-service
```

`provision-service` is an owner-approved production action: it creates or
updates two Firebase Auth service principals. The existing writer principal has
only `products` + `supply`; the separate pricing dry-run principal has
`products` + `supply` + `pricing`. Neither is an admin account. The process
uses the configured local service-account file only to mint short-lived Firebase
tokens; no browser sign-in is required. The legacy Keychain login remains an
explicit diagnostic fallback (`OC_PRODUCT_WRITER_AUTH=interactive`).

Every later live MCP write will record both `service_principal` and optional
`requested_by` session metadata in the append-only audit log. This first
release performs no new **catalogue-pricing** writes. The new component/quote
tool creates its audit record atomically with the two new records when an
approved live call is made; reads and dry runs create no audit record.

The Keychain helper invokes Swift and may show a macOS Keychain permission
prompt. No token or password is passed as a command-line argument, stored in
the repository, or used as an MCP tool argument. Never paste credentials into
an MCP conversation.

## Register in Codex

The Codex app and CLI share `~/.codex/config.toml`. Add this stanza to your
personal config; do not commit it or replace other MCP entries:

```toml
[mcp_servers.oc_product_writer]
command = "node"
args = ["/Users/eddie/Developer/costing-tool/mcp/product-writer/server.mjs"]
env_vars = ["OC_FIREBASE_API_KEY", "OC_BASE_URL", "OC_FIREBASE_PROJECT_ID"]
```

Export `OC_FIREBASE_API_KEY` in the environment that launches Codex. The
optional `OC_BASE_URL` defaults to `https://portal.crystocraft.com`; override
only for a trusted test deployment. Ask Codex to create a corporate-gift draft
and review the proposed fields before approving the write. Generate one UUID
for `request_id` per intended product, then reuse that UUID and **identical
content** if a call times out. A reused UUID with changed content is rejected.
The bundled response also contains component and quote IDs. The response says
whether records were newly created or returned from an earlier call. Do not
reuse a draft-only request ID for the bundled tool: it creates a different
record set and will conflict with the already-created draft.

## Supplier-cost currencies

Supplier quotes use the Operation Center's accounting codes: `RMB`, `HKD`,
`USD`, or `EUR`. The MCP exposes only these canonical units; use `RMB` for
Chinese yuan. The write endpoint defensively normalises legacy direct `CNY`
requests to `RMB`, so it never stores `CNY` on a quote. Other currencies are
rejected rather than being treated as a 1:1 HKD cost.

## Existing Corporate Gift quotes and original evidence

Deploy the matching `/api/mcp-product-supply` edge function with
`VITE_FIREBASE_STORAGE_BUCKET` or `FIREBASE_STORAGE_BUCKET` set to the bucket
name. Restart the local writer from the updated checkout. Both tools use the
existing products and supply service identity. No browser sign-in is involved.

1. Resolve IDs with `get_product` using `include: ["components", "quotes"]`
   and `search_suppliers`. Check the component, supplier and source terms.
2. For a new alternative, preview `add_alternative_supplier_quote` with
   `product_id`, `component_id`, `supplier_id`, a fresh UUID `request_id`,
   `unit_cost`, `unit_cost_currency` and `source_notes`. Use `quoted_quantity`
   for the quantity offered. Omit unknown `moq`. Optional `volume_tiers` use
   increasing `min_qty` and `unit_cost`. Active and inactive gifts require
   one preferred quote. Existing suppliers on that component are protected.
   After approval repeat with `dry_run: false`. Keep the returned `quote_id`.
3. For a new or existing quote, preview `attach_original_supplier_quote_file`
   with all four IDs, a fresh UUID `request_id` and absolute `file_path`.
   The preview sends the filename, size and SHA-256 without sending file
   contents or the local path. After approval supply the returned `sha256`
   as `expected_sha256` and set `dry_run: false`. Use a separate request per
   quote and file. Require `verified: true` on the live response before
   reporting the evidence as attached. The quote can exist without the
   evidence if the second step fails.
4. Retry timeouts or conflicts with identical inputs and the same UUID
   after checking the target. The writer reuses a staged object under the
   quote and verifies its bytes. Storage and Firestore are separate services.
   An interrupted save may leave a staged object until retry. Never delete
   an object while the commit result is uncertain. Existing files with the
   same name and unknown or different bytes need manual review.

Original PNG, JPEG, WebP and PDF files up to 4 MiB are supported. Keep
unsupported originals unchanged and report the gap. Defaults allow Desktop,
Downloads and Developer/Product Design under the local home directory.
`OC_QUOTE_ROOTS` overrides these with a platform-delimited list of absolute
directories. Only use approved supplier files. No remote file URLs, renamed
substitutes or image compression. Neither action changes the component,
preferred pricing, customer text or visibility.

## Scope and privacy limit

The draft-only tool cannot set `active`, `status`, images, prices, MOQ,
suppliers, or arbitrary Firestore paths. The bundled tool accepts only an
existing supplier ID and bounded quote fields; it cannot set catalogue price
or arbitrary Firestore paths. `active:false` excludes the draft from the customer
corporate-shop listing. **It is not a Firestore confidentiality boundary:**
current `products/{id}` read rules permit approved customers to read product
documents directly if they know the ID. Do not put confidential supplier or
customer information in product text fields. A separate rules/UI design
change would be needed before calling these records customer-inaccessible.
The endpoint also stores `mcp_creator_uid` and `mcp_request_hash` on its own
drafts solely to verify idempotent retries. The app does not display them.

## Verify

```sh
npm test
```

Tests use a mocked Firestore REST response and do not write production data.
There is no live product creation in setup or test.
