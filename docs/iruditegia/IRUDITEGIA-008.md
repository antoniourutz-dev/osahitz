# IRUDITEGIA-008 — Storage migration protocol

## A/B — preserve original source bytes first
- Reuse the already extracted Servier artifact (run 47769897570, 234 files), and the 775 committed Health Icons outline SVGs. No redownload of original kits.
- Dry-run on main verifies all bytes against the committed SHA-256 / Git blob hashes and builds a single origin-preserving inventory. The ZIP is not redistributed publicly.
- Private archive bucket: `osahitz-iruditegia-originals`, created only by an explicitly requested authenticated upload, never by writing storage.objects. Immutable content-addressed paths, no overwrite, read-back SHA-256 verification. Inventory archived alongside verified originals.
- Existing `osahitz-iruditegia` remains private and unchanged for PNG/WebP derivatives. The 20 pending_upload rows in `osahitz_image_assets` and existing vocabulary remain untouched.
- Run the workflow manually in **upload** mode only after an authorized project administrator configures the repository Actions secret `OPOSIK_STORAGE_SERVICE_ROLE_KEY` with the legacy server-side service_role key for Oposik. Never put it in chat, git, a VITE variable, the browser or a client application. Restrict workflow editing permissions and rotate/revoke temporary credentials after the transfer. No secret is needed for verify mode. Alternatively use the same script from a trusted local server environment with the existing extracted artifact directory and the protected environment variable.
- The archive bucket is not the runtime catalogue; the images are not published or linked to vocabulary automatically.
- Report source counts, unique objects, bytes, upload failures and independently verified read-back objects. If no credential is available, report dry-run only. Do not treat metadata records as binary uploads.

## C — extract independent vector groups
Process existing PowerPoints in Drive. Preserve original shape XML/source provenance; render a representative set of complete figures with transforms, clipping and colors intact; verify against the corresponding slide; deduplicate exact bytes and review near-duplicates. Do not assume that 4,237 groups are distinct complete illustrations. Keep raw EMF and untrusted SVG private; sanitize SVG or rasterize reviewed derivatives.

## D — lexical and editorial mapping
Reuse osahitz_image_assets and osahitz_image_entries. Require actual web and print files and verified hashes before marking an asset operational. Match existing published vocabulary codes; no new lexical entries or automatic ambiguous questions. Keep original source, license, change notices and variants. Preserve the existing pending records.

## E — runtime catalogue
Implement a backwards-compatible dynamic catalogue, filtering by publication and valid lexical status. Deliver only approved derivatives through a restricted endpoint or signed URLs under RLS, not broad private bucket access; preserve the local fallback during migration. The server must never return service_role or unrestricted signed URLs. Support atlas coordinates and exact frozen magazine image identities. Test print and online games, withdrawal, errors and cache invalidation.

## F — remove redundant repository assets only after parity
Verify production binary reads, all original backups and current/old magazine snapshots, offline fallback, browser/print tests and rollback. Remove redundant assets in a separate reviewed commit only after parity. No removal in this phase.
