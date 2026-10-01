# Swaybound editor engine

## Implementation boundary

`apps/web/src/editor/core/` implements the document engine, grid raster tools, local recovery codec and save-response tracking. These modules have no React, Canvas or HTTP implementation. The separate `view/` adapters and `Workshop.tsx` now connect a real Canvas, catalogue-driven properties, local recovery and file transfer. See the [workshop guide](SWAYBOUND_WORKSHOP_GUIDE.md) and [browser evidence](evidence/2026-09-08-editor/README.md). The backend save and mobile snapshot journey remain incomplete.

`EditorModel` owns the current validated V2 authoring document. `getSnapshot` returns a stable immutable snapshot until state changes; `subscribe` supplies an external-store boundary for the UI. Selection changes do not increment the document revision. Content edits, undo and redo increment a monotonically increasing local revision. This is separate from the API's eventual persisted draft revision.

## Transaction and history behaviour

Every content command edits a detached candidate, runs V2 draft validation and publishes the candidate only after successful validation. A rejected stroke, move, link or paste leaves the current snapshot and history unchanged. No-op commands do not create undo entries or consume the redo branch. A successful new edit after undo discards the obsolete redo branch.

History stores immutable document checkpoints with at most 41 entries, additionally capped by an 8 MiB sum of their canonical serialized byte lengths. This is a serialized-history budget, not a measured JavaScript heap limit. Oversized old entries are evicted first. Selection is filtered to existing IDs when travelling through history; undoing deletion restores the document but does not promise to reselect the restored component.

## Commands

| Command family | Behaviour |
| --- | --- |
| Paint / line | Interpolates consecutive grid points with bounded Bresenham rasterization; one submitted drag is one undo operation |
| Rectangle / fill | Paints an inclusive rectangular region or a four-neighbour connected region on the selected layer |
| Erase | Clears touched cells; on the terrain layer, touching any component footprint cell removes that whole component plus affected links; decorative erasing leaves components intact |
| Place | Applies catalogue defaults and dimensions, reuses compatible processed channels, generates a bounded activation area and clear track; placing start/goal moves the unique existing instance |
| Move | Translates every selected footprint, activation area and track together; rejects the entire move when any geometry becomes invalid |
| Component editing | Validates dimension/track/activation changes, typed parameter patches and compatible channel rebinding |
| Connect | Replaces the old source for a named input port atomically; invalid types or cycles retain the old connection |
| Delete | Removes selected components, affected signal links and channels orphaned by that deletion; unrelated unused imported channels are retained |
| Group copy/paste | Allocates fresh entity/link IDs, remaps internal links and excludes external links; compatible processed channels are shared |
| Region copy/paste | Copies all three tile layers and complete components contained in the rectangle; partially intersecting components are excluded intact |
| Resize | Applies an editor-only origin/extent window atomically; remaps all three layers and translates every anchor, track point and activation area; rejects stranded structural geometry and over-budget proposals |

The clipboard is currently application-local data, not an operating-system clipboard protocol. Pasting a copied unique start/goal into a document that already has one is rejected by validation; use movement or whole-document import for those cases. Relative activation areas and tracks are retained on copy, so pasting near a boundary may correctly fail even if the component sprite alone would fit.

Authoring drafts may be structurally valid but missing start/goal or an actual traversable route. `playableIssues` reports the V2 playable prerequisites; it is not a solvability test or a declaration of mobile runtime support. The future test/publish action must still use the runtime-support gate and the real API transaction.

## Local recovery

`RecoveryStore` accepts an injected key/value storage interface and namespaces data by owner and project. It alternates two versioned records. Loading selects the highest valid generation; if the newest record is corrupt or fails V2 validation, it returns the prior valid record and a damaged-slot count. Quota/storage exceptions propagate, so the UI must retain the in-memory document and report failure instead of displaying success.

Each record carries the document, timestamp, generation and last-known server base revision. Saving a recovery record is never server acknowledgement. The UI distinguishes local recovery from server save. The browser adapter now serializes writes through an exclusive Web Lock and compares record generations; a changed generation or external storage event stops local writes and surfaces a conflict. The storage codec itself does not merge simultaneous editors. Multiple projects and server identity integration remain application work.

## Save-response tracking

`SaveTracker.begin` captures an immutable detached request document, a sequence and the expected server revision. Acknowledgement associates the reported persisted revision with that exact captured content. Later edits stay dirty; undoing back to acknowledged content becomes clean. Older/duplicate responses do not move the known server revision backwards, and failures do not mark content saved.

This tracker has no network transport and does not enforce database optimistic locking. The actual API must check ownership and expected revision transactionally; an HTTP conflict must preserve current local work and expose the remote revision for explicit resolution. The UI must also render pending/error states and retry through the transport. Those paths remain incomplete.

## Evidence and extension

Tests exercise atomic rollback, one-command strokes, connected fill boundaries, decoration/collision separation, compound geometry movement, ID/link remapping, incoming-link replacement, unique starts, strict parameters, multi-cell erasure, resize failure, bounded history, recovery corruption/quota failure and acknowledgement races. Additional DOM tests exercise completed/cancelled pointer strokes, properties, keyboard isolation, region copy/paste, signal connections, malformed imports and local recovery. Actual browser drawings, refresh, conflict and file-transfer evidence are recorded separately; backend saves and device results still need their own acceptance evidence.

Use catalogue metadata to build ordinary property controls. Keep pointer coordinates and temporary drag previews in the presentation layer, then send one completed grid command to the model. Future API loading should parse V2 (or explicitly upgrade a V1 authoring copy) before replacing the model; immutable server snapshots are never migrated in place.

## Folding bridge authoring

Choose **Folding bridge**, then place its final horizontal span. **Bridge length**
sets 3–8 cells; **Fold direction** selects the left hinge lowering right or the
right hinge lowering left. The canvas previews the upright board, swept area and
horizontal landing outline; clicking its swept area selects the component.
Terrain, one-way ledges or another exclusive component cannot occupy that swept
area, and it must fit inside the map. Place its activation area on a solid shore.
The generic channel, parameter, signal, undo and JSON export tools apply normally;
its `active` output can open a gate after locking. The editor preview is authoring
geometry, not evidence of an executed or completed bridge.

## Resource-bounded map dimensions

Ordinary V2 maps have integer dimensions of at least 16 columns and 12 rows,
with at most 16,384 total cells and 524,288 canonical UTF-8 bytes. Each axis
maximum is derived from the chosen other dimension. For example, 512 × 32,
1024 × 16 and 16 × 1024 are valid; 512 × 33 is rejected before new dense
layers are allocated. Entity, channel, link and track counts retain their
existing bounds. `rectangleCells` independently checks area before allocation.

Fit map can show the complete legal width or height. Below 12.5% zoom the
canvas displays a cached structural overview and labels it as such. The cache
is built once per immutable document and visible-layer choice; pointer feedback
and panning reuse it. Detailed terrain and repeated backgrounds visit only the
visible viewport. Rails use segment geometry instead of iterating every tile
position. See [ADR 0006](adr/0006-bound-authoring-by-resource-budget.md) for
format compatibility, official-level provenance and measurement boundaries.


## Map boundary windows

`ResizeTarget { originX, originY, width, height }` is an editor-only window in
old document coordinates. The serialized V2 document still starts at (0, 0):
`newX = oldX - originX`, `newY = oldY - originY`. Passing width/height alone
retains the original top-left-anchored API. A nonzero origin at the same extent
is a real translation. A canonical no-op keeps history and the redo branch.

`resize-analysis.ts` shares geometry between fit and blocker reporting: each
full authored footprint; the folding bridge's `(x, y - width, width,
height + width)` swing; every track point plus body size; and each activation
rectangle, translated to every ferry/elevator track point. Axis-aligned segments
need only their endpoints for bounds. Fit also scans terrain and both decoration
layers. It adds the requested margin; an empty document starts with 16 × 12.
No structural object is implicitly removed. At most 128 diagnostic entries are
rendered while the full blocker count is retained.

Cell and safe-integer checks precede allocation. Exact canonical UTF-8 size is
calculated using enum string lengths for the retained/default dense layers,
normal canonical serialization for translated entities/dimensions, and cached
unchanged bytes per immutable document. This rejects the 512 KiB limit before
cloning the candidate or constructing replacement layers. The final candidate
still passes the shared parser before publication.

The UI owns the staged target, source revision and painted-loss confirmation.
Numeric fields, four-side add-space, fit and eight pointer/keyboard handles use
the same analysis. Preview never changes the model, selection or viewport. Apply
rechecks the current revision and analysis, then publishes one `Resize map`
transaction. Cancel, invalid proposals and true no-ops do not dirty recovery or
consume undo. Actual browser and persistence acceptance is separate from the
core/DOM evidence in [large-map verification](evidence/2026-10-01-large-maps/README.md).
