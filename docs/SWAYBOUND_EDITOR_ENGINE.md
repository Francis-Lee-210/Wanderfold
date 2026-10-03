# Swaybound editor engine

## Implementation boundary

`apps/web/src/editor/core/` implements the document engine, grid raster tools, local recovery codec and save-response tracking. These modules have no React, Canvas or HTTP implementation. The separate `view/` adapters and `Workshop.tsx` now connect a real Canvas, catalogue-driven properties, local recovery and file transfer. See the [workshop guide](SWAYBOUND_WORKSHOP_GUIDE.md) and [browser evidence](evidence/2026-09-08-editor/README.md). The backend save and mobile snapshot journey remain incomplete.

`EditorModel` owns the current validated V2 authoring document. `getSnapshot` returns a stable immutable snapshot until state changes; `subscribe` supplies an external-store boundary for the UI. Selection changes do not increment the document revision. Content edits, undo and redo increment a monotonically increasing local revision. This is separate from the API's eventual persisted draft revision.

## Material palette presentation

`apps/web/src/editor/view/material-icons.tsx` defines the 54 catalogue icons:
45 components, three terrain choices and six decoration choices. Typed IDs
such as `component:slideZone` keep the rendering independent of labels, fonts
and asset-pack artwork. `MaterialIcon` supplies a self-contained 40-unit SVG
at 32px, hidden from accessibility names and keyboard focus. The labelled
palette button retains click, pointer capture, drag and keyboard handling.
Search and normal category views use the same component.

Selected component headings use the same SVG at 32px inside their existing
backing card; Scene contents rows use it at 24px. Imported-only components
retain their catalogue names, coordinates and matching icons. The obsolete
character-icon table has been removed.

The standalone material atlas serializes this production component and records
its current working-tree source hashes separately from historical glyph and
runtime evidence. Icons identify materials consistently across themes; they
do not claim runtime artwork or gameplay support. The legacy compass beacon
has an icon for catalogue completeness but remains unavailable for new palette
placement. Runtime artwork and collision rules remain independent of icons.

## Paper light materials

`art/paper-light-materials.ts` shares the steady light deck and folded-firefly
appearance between authoring and desktop playtest. Authoring outlines identify
the intended crossing without claiming an active runtime. Steady support uses
the original 12px one-way deck band; visual perforations are not collision gaps.
Its runtime timer and fading use `materialized`, `progress` and
`remainingMs / holdMs`, so light slivers never add falling-platform physics.

Paper/Pixel prism devices sit outside the span on the two banks, while the
document footprint and bottom-row deck remain unchanged. Presentation culling
includes their overhang. Other asset-pack prefabs retain their previous mounting.
Version 1 linear alignment and version 2 circular alignment keep their existing
semantics.

The authoring colony starts at `((x + .5) * 32, (y + .5) * 32)` independently of
region dimensions. Runtime colony drawings consume every real `cavern.swarms`
snapshot directly, without guessing entity IDs or matching entries by order.
There is no stationary authoring duplicate when runtime snapshots exist. The
small resting glow and active configured light reach provide illumination only.
The three palette icons use the same visual cues without claiming runtime state.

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

The clipboard is currently application-local data, not an operating-system clipboard protocol. In the Workshop, Ctrl/Command + C copies and Ctrl/Command + V pastes through this editor-local clipboard. Ctrl/Command + Z undoes; Ctrl/Command + Shift + Z or Ctrl + Y redoes. Pasting a copied unique start/goal into a document that already has one is rejected by validation; use movement or whole-document import for those cases. Relative activation areas and tracks are retained on copy, so pasting near a boundary may correctly fail even if the component sprite alone would fit.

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

## Directional spike attachment

The editor-only `core/spike-attachment.ts` resolver places a spike in one clear
cell with its entire base touching a physical surface opposite its tip:
upward spikes use support below, downward spikes above, leftward spikes to
their right and rightward spikes to their left. Solid terrain supports every
direction. A one-way ledge supports upward spikes on its top face only.
Decorations, map edges, region components and component bounding boxes do not
provide physical support.

Low limestone arches use the runtime's twelve ceiling-root collision columns,
including their extension to the map top and exact fractional bottom heights.
Only an exposed face covering the whole base is eligible; the spike cell must
also clear those columns even above the authored footprint. No column edge is
rounded to the grid. The detailed canvas, placement/move ghosts and cached
overview draw that same ceiling-root silhouette, even when the authored anchor
is outside the viewport. Selecting or erasing a visible rock cell reaches the
arch; the authored rectangle remains an editing anchor. Invalid placement and
move previews outline the visible silhouette in red. Slopes provide a diagonal
landing surface in the current runtime, with no full-cell solid side or bottom collider, so they cannot support
an axis-aligned spike. Gates, moving platforms, bridges and crumbling ledges
remain excluded because their surfaces move, disappear or depend on runtime
state. This rule does not change shared V2 validation or Dart collision geometry.

`previewPlacement` and `place` use the same resolver. An exact valid cell stays
exact; otherwise the resolver checks at most one cardinal cell away. Equal
distances are resolved by row then column. It does not search diagonally or
jump past obstacles. Clicking inside valid backing can snap directly outward;
a blocked request cannot snap to an unrelated supporting surface. Unsupported
requests return an instruction identifying the required support side.

`previewMove(ids, dx, dy)` returns `{ valid: true, entities }` with the actual
selected geometry, or `{ valid: false, reason }`, without modifying the draft,
selection, IDs or history. Committed movement uses the same preparation. A
single spike may snap; a group retains exactly one translation and all relative
offsets. Pasting validates the complete candidate after its terrain, entities
and links have been applied, so copying a region or group with its backing is
valid when the resulting surfaces still fit. Spike-only paste needs suitable
support at its exact destination.

Every transaction checks newly placed, pasted and geometry-edited spikes. It
also rejects terrain painting, erasure, fill, boundary cropping or support
deletion/geometry changes that detach a previously attached spike; move or
delete the spike first, or remove support and spike together. Failure retains
the current snapshot and redo branch. Successful commands and undo/redo retain
exact geometry in one history entry.

Loading or importing an existing V1/V2 authoring copy preserves unsupported or
embedded legacy spikes without migration. Unrelated edits and map-window
coordinate rebasing preserve those spikes too. Moving or pasting them enforces
the current attachment rule while retaining their component version. Immutable
saved snapshots and the shared parser are unchanged.
An existing spike embedded in solid terrain retains that cell as its physical
backing. Clearing or replacing it is rejected unless the surviving spike has
correct directional support in a clear cell; erasing the spike and its embedded
backing together remains valid.

## Paper slope presentation

`art/paper-terrain.ts` draws solid terrain and slopes with the existing Paper
Theatre `solid-*` sprites. A slope clips the folded-paper body to its authored
triangle and shears the exposed teal top strip along its diagonal surface.
Body tiles retain their world-grid phase; adjoining solid faces and slopes
suppress internal borders, so the low and high ends join the same ground
material in either `risesRight` direction.

The detailed editor, placement/move ghosts and Web desktop playtest share this
helper. The overview caches a triangle instead of the slope's rectangular
footprint. Drawing visits only visible tiles and top-strip segments. Desktop
bottom-boundary scenery remains artwork only, and static slopes bypass the
generic sensor marker pass. No authored coordinates, V2 validation, component
parameters or Dart collision/movement behaviour change.

`apps/web/scripts/paper-slope-browser-check.mjs` verifies both directions,
property undo/redo, placement and cancelled move previews in Chromium and
WebKit. A fictional owner map then runs through the production compiled Dart
bridge using actual keyboard input: the traveller climbs, descends and reaches
the goal without altering the editor document. Captures and source hashes are
recorded in `docs/evidence/2026-10-02-mechanism-scenes-paper-slopes/`.

## Paper hazard presentation

`art/paper-hazards.ts` provides native Paper/Pixel artwork for `crumblingLedge`,
`lowArch`, `rockfall`, `avalanche`, `blizzard` and `fallZone`. Editor placement
and movement previews and desktop playtest share this drawing. No missing
`sign-*` sprite or warm gouache texture is needed. Existing spikes, feeding
threads and other themes retain their existing paths.

The crumble shelf occupies its actual eight-pixel landing support. Runtime
`cavern.cracks` strengthens its fractures and removes it at collapse. The arch
uses the twelve fractional `lowArchSolidRects` columns connected to the map
ceiling, including when its authored anchor is outside the visible viewport.
Its folded material shares the terrain's world-grid phase.

Rockfall and avalanche guides describe transparent regions; solid rock or snow
appears only from an actual `alpine.hazards` falling front. Wind ribbons respect
`blowsLeft`; the fall-region wash and chevrons do not imply solid terrain or a
new death plane. Repeated details are limited to the visible area. Native
hazards bypass generic instrument drawing and the duplicate Alpine hazard pass
in the Paper renderer. Rendering never advances or changes the runtime state.

`apps/web/scripts/paper-hazards-browser-check.mjs` checks both themes in
Chromium/WebKit, six placement previews, exact JSON preservation, real crumble
collapse and actual falling rock/snow snapshots. Evidence is recorded in
`docs/evidence/2026-10-02-paper-hazards/`. The standalone atlas keeps its older
snapshots and usage statistics and adds a separate local capture batch.

## Paper journey presentation

`art/paper-journey.ts` supplies shared Paper/Pixel artwork for `slideZone`,
`fixedLamp` and `climbWall`, including authoring placement/movement previews
and desktop playtest. Transparent forward arrows describe the slide reach;
the separately authored slope or terrain supplies its collision. The current
game core requires neutral tilt before a brief positive/right tilt and drives
the crouched traveller right. Runtime artwork reads the actual sliding state
and uses its eight-pixel foot anchor, restoring the standing fourteen-pixel
anchor when the core permits standing.

The folded safety lamp uses its real configured radius and light origin,
`((x + .5) * 32, y * 32 - 12)`. It is constant illumination; its region is not
a platform or damage immunity. Selected/preview artwork may outline the light
reach. The climb region uses translucent paper grips over separately authored
backing terrain, with active details driven by actual climbing state. It does
not introduce a solid wall or an extra top landing.

The isolated `apps/web/scripts/paper-journey-browser-check.mjs` exercises actual
controls, lamp-radius undo, previews, rightward slide start/stop and Up/Down
climbing through the production compiled Dart runtime. Evidence belongs in
`docs/evidence/2026-10-02-paper-journey/`. No contract, authored-map or physics
change is required for these appearances.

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
rectangle, translated to every version 1 ferry/elevator track point. Version 2
automatic moving Marked Shores are logical input regions, not structural
footprints; their above-map portion does not block cropping. Axis-aligned segments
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

## Direct geometry and moving Marked Shores

Single-selected materials expose a central four-arrow move handle, including
fixed-size materials. Variable axes in the catalogue add edge resize handles;
component corner handles are omitted. `EntityGeometryPatch` includes position, dimensions, track and
activation. Preview and commit share the same candidate preparation and full
validation, including spike attachment checks. Size changes fix the opposite
edge, update the first track point and perpendicular coordinates, and retain
later points' travel-axis world coordinates. The move handle uses the whole-object
Move command to translate the footprint, complete route and any manual activation
area together. Imported two-to-eight-point routes retain every node. Map boundary
editing retains its eight edge/corner handles.

Pointer gestures use their original entity, revision, scale and pointer position.
Valid release commits once. Escape, cancellation, focus loss, selection changes
and stale revisions discard previews; no-ops add no history. Screen-space handles
have 24px hit targets and at least 32px between their centres. Keyboard preview
uses arrows (one tile), Shift + arrows (ten), Enter and Escape. The map toolbar
offers Adjust map size and canvas Apply/Cancel; technical numeric controls remain
inside collapsed Advanced settings.

`railPlatform`, `pressureLift`, `ferryPlatform` and `tiltElevator` now default to
component definition version 2, while supporting version 1. V2 `activation` is
null; shared helpers and the Dart runtime derive `(x, y - 4, width, 5)` at the
current board position. Only painting is clipped at map boundaries. Input
eligibility uses body overlap, including airborne motion; carriage uses foot
support. Jump parameters, ferry reboarding/neutral and elevator stop calibration
remain unchanged. Schema version 2 and `swaybound-1` stay unchanged.

`BrowserDraft` chooses server versus recovery content before running the explicit
`upgradeMovingMechanisms` transaction. This updates only editable lifetimes and
creates one Undo entry. Undo does not retrigger it in the same lifetime. Import
uses a separate upgrade after replacement. Recovery schedules the updated copy
with its original base revision; `RemoteDraft` retains the original server
baseline, so the update remains dirty until Save draft. Fixed Saved Versions,
published snapshots, official maps and universal parsing never upgrade in place.

Desktop snapshots expose eligible moving IDs, fresh-input requirements and a
controlled ferry/elevator independently of physical riding. `WorldInputFrame`
supports default-empty object exclusions: leaving and re-entering requires a
fresh operation for that object, without disabling other same-source consumers.
Generic per-source controls serve V2 moving mechanisms; V1 keeps aboard controls.
Pause, blur, death, restart and completion clear held ownership. API runtime
version support expands only for its already-supported rail and pressure kinds.

Native capture retains its existing single-target source ownership. First entry
may start already-authorized input; departure, target changes, pause, focus loss,
death and restart require a new **Use platform** action or explicit chooser
selection before a V2 target can resume. Captured frames carry object exclusions
while rearming is required, and airborne eligibility retains the current owner.
Version-one auto-reentry behaviour remains unchanged.
