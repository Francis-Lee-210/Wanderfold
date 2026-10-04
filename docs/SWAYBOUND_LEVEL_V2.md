# Swaybound V2 level format

## Status and version boundaries

The TypeScript contract, structural JSON Schema, catalogue, fixtures and validation are implemented. Mobile runs both V1 and V2, including the twenty bundled campaign/laboratory maps. V2 Dart parsing, compiled behaviours, editor controls and immutable snapshot endpoints are connected. See [runtime rules](SWAYBOUND_V2_RUNTIME.md) and [campaign evidence](evidence/2026-09-09-campaign/README.md); these software results do not establish physical sensor or device-performance acceptance.

`schemaVersion: 2` selects this format, `rulesVersion: "swaybound-1"` selects the initial simulation rules, and `assetPackId` identifies a versioned pack in the shared catalogue. `pixel-ruins-v1` remains readable for historical documents but was removed from the Workshop's available themes on 2026-10-03. Declared pack identities are not evidence that production packs are delivered. The current runtime support gate rejects packs or components missing from its supplied manifest.

All authored numbers are bounded integers. Times use milliseconds, positions/footprints use grid cells, speed/force use logical pixel units, and processed sensor values use normalized thousandths. Floating-point physics and physical sensor units remain inside runtime/input adapters. Canonical JSON still preserves array order; signal evaluation separately has a deterministic order so reordering authoring arrays cannot reorder dependency evaluation.

## Limits

| Property | Accepted range |
| --- | --- |
| Width × height | 16–512 × 12–512 cells, subject to the cell budget |
| Tile size | Exactly 32 logical pixels |
| Terrain and each decoration layer | Exactly width × height row-major cells; at most 16,384 |
| Components | At most 256 |
| Declared processed channels | At most 32 |
| Signal links | At most 512 |
| Outgoing links from one component | At most 8 |
| Incoming links to one named port | At most 1 |
| Track points | 2–8 for a moving component, none otherwise |
| Document size | At most 524,288 canonical UTF-8 bytes |
| Title | At most 80 UTF-16 units; nonblank for playable mode |
| Identifiers | 1–64 ASCII letters/digits/underscore/hyphen, starting with a letter |

IDs are unique within their respective entity, channel or link namespace. Unknown fields, kinds, versions, parameters and asset IDs are rejected. No document field contains scripts, expressions or arbitrary asset URLs. These are contract safety ceilings, not a measured device performance guarantee; final stress/profile evidence remains required.

## Root document

Every root field is required: `schemaVersion`, `rulesVersion`, `assetPackId`, `title`, `dimensions`, `terrain`, `decorations`, `channels`, `entities`, `links`.

`themeId` and `alpineBackground` are optional presentation fields. Explicit
`glowworm-outdoor` / `glowworm-cave` select the scene independently of headlamps.
Legacy cave documents without `themeId` retain their existing headlamp inference;
loading, restoring or saving does not insert a new field. All eight registered
scenes must match their declared pack.

`alpineBackground: "mountain-modules-v1"` is allowed only for the four Alpine
scenes at width 32 and height 12–512. The ordinary cell/byte budget still applies.
Absent fields preserve old Alpine appearance, dimensions and canonical hashes.
The field versions decorative far-background pixels and their frozen layout;
it never generates platforms, walls, collision or hazards. Background changes
change the hash of the new draft, never an earlier Level Snapshot, Saved Version
or Approved Version.

## Theme authoring and execution profiles

Web authoring now offers only Cave (outdoors,
cavern), Alpine (rain, snowline, storm, cliff) and Round Door (pastoral, volcanic)
use `THEME_AUTHORING_COMPONENTS`: 28, 29 and 23 entity kinds respectively,
including spawn, goal and checkpoint. Each pack shares its union across scenes.
All eight scenes offer Paper gate, Tilt rail, Folded wind, Steady light bridge,
Resonance stone and Rhythm lock. Round Door keeps its existing gate artwork.
Rail and wind support definition versions 1 and 2; the other four support 1.
They also offer the nine reviewed universal traversal kinds and Sway ferry
V1/V2. Tilt elevator already supports V1/V2 across these scenes. Paper retains
its 42-item palette, with ferry V1/V2 explicitly reviewed for execution.
New placement keeps each component's existing current version. Resonance stone
uses `motionPulse` (gentle shake); Rhythm lock uses `audioPulse` (sound rhythm).
Terrain remains empty/solid/oneWay. Non-Paper packs offer no new Paper decoration;
None still clears historical decoration. Web no longer draws historical Paper
decoration; its arrays and canonical identity remain unchanged.

Paper Theatre and implicit-Paper V1 maps remain in the shared catalogue,
parser and Mobile runtime, but are unavailable on Web. `web-availability.ts`
applies this client-specific policy before editor, preview or computer-play
mounting. It also rejects non-Paper maps containing Prism wheel,
Echo bellows, Pitch bloom, Uncover ward, Ambient light bloom, Pressure island,
Region constellation, Intermittent rock current or Quiet crystal. Their rows
remain visible with an unavailable explanation. Import, recovery and restore
do not convert or delete a rejected map. Existing browser copies remain
exportable. Sway ferry remains available across the eight retained scenes.
Pixel retains its earlier retirement policy and neutral Web drawing, including
terrain, component footprints, tracks, editing overlays and saved-map previews.

All eight scenes additionally offer Flame vent, Tilt slide reach, Compass
bridge, Dangerous fall reach, Tilt elevator and the four directional spikes.
Slide V2 defaults to both directions; legacy V1 stays rightward until the
author explicitly upgrades that selected reach. See [retirement evidence](evidence/2026-10-04-web-paper-retirement/README.md).

Palette, search, clicks, drops, clipboard and editor-model commands all use the
same new-authoring policy. A mixed unsupported paste fails atomically. Import,
restore, movement, properties, deletion and undo preserve Web-available historical content.
Changing theme previews retained kinds and cropped paint; structural loss blocks
application. Cancel changes nothing; applying creates one undo record. Legacy
Alpine maps only adopt width 32 when the author explicitly chooses modules.
New Alpine sheets start at 32×64 with modules; other new sheets start at 32×18.

Remote grants use `WORKSHOP_RUNTIME_PROFILES`, independently of palette
visibility and catalogue membership. API create/approval/public grants and Mobile
QR/public parsing reject undeclared packs, component versions and backgrounds.
Existing experimental Paper support remains; retired camera channels remain
unsupported. Older clients fail closed and newer clients explain when an update
is required. No new tables, columns or general version-negotiation endpoint are
introduced. The existing `playtest_snapshot_versions` CHECK has a
constraint-only migration adding the three ordinary theme packs alongside
Paper and historical Pixel. The user approved this scope adjustment on
3 October 2026; it is applied to the dedicated test and local app databases,
with the full integration suite verified in the test database.
The production release must apply the same migration. It does not rewrite
documents, snapshots or hashes.

The 4 October 2026 shared-mechanism extension uses the same HTTP interfaces,
pack IDs, V2 format and canonicalisation. Independent TypeScript/API and Mobile
execution profiles explicitly add these six kinds. Ordinary-map Web and Flutter
painters use matching theme roles and authoritative mechanism snapshots; moving
rail visibility follows its current carriage. Station previews use the same
theme selection with a transactional simulation fork. Three supplemental native
RGBA atlases are deferred until the map or placement preview needs their sprite
roles; wind and timer feedback is drawn from state. Official story callers keep
their existing scene entry points. The additive
`fixtures/v2/theme-shared-mechanisms.json` covers all eight scenes without
regenerating historical canonical identities. See the [implementation and
acceptance evidence](evidence/2026-10-04-shared-theme-mechanisms/README.md).
Release matching clients and assets before enabling these profiles on the
production API; physical QR/PIN completion remains a separate acceptance step.

Issue #140 adds ferry V1/V2 to both independent execution manifests without
schema or database changes. `fixtures/v2/universal-transports.json` covers
legacy/current ferry and elevator, rightward slide and fall reaches; tests
clone it across all nine scenes without altering older fixtures. The themed
ferry follows its live bounds, with fixed caps, an extensible centre and
independently culled endpoint docks. Slide flow traces and fall dust keep a
complete visible region boundary during play and never supply terrain.
See [transport/reach evidence](evidence/2026-10-04-universal-transports-reach-art/README.md).

Terrain cells are `empty`, `solid` or `oneWay`. `decorations.back` and `decorations.front` use `none`, `grass`, `fan`, `cloud`, `gear` or `star`; they never create collision. Skin-specific tiles and neighbour-based edge selection belong to asset/rendering modules.

Draft mode allows zero spawn and/or zero goal, at most one of each, an empty title and temporarily unused declared channels. It still rejects malformed components, broken references and illegal placement. Playable mode requires one spawn, one goal, a nonblank title and only used channels. Neither mode proves a traversable route. Creating a snapshot additionally requires `validateSnapshotV2` with an actual compiled runtime support manifest.

## Components and placement

Each entity stores `id`, `kind`, `definitionVersion`, `x`, `y`, `width`, `height`, `rotation`, `parameters`, `binding`, `activation` and `track`. Fields without a role are explicit: `binding: null`, `activation: null`, `track: []` and `parameters: {}`. No defaults are silently added while loading a signed/hashed snapshot. Authoring tools may use `componentDefaults` when constructing a new entity.

The catalogue defines allowed/default dimensions, parameter types/ranges/defaults/units, compatible channel sources, named ports, occupancy and a stable visual ID `component.<kind>`. Display labels can change without renaming visual assets. Definitions are frozen at runtime; authoring edits change document instances.

The anchor is the footprint's top-left grid cell. V1 spawn migration retains its bottom-centre spawn-cell interpretation at world construction. All footprints stay inside the map. Ordinary entities are exclusive, including every cell of a multi-cell gate/bridge/platform. Wind regions may overlap other entities and terrain. Starts, goals and checkpoints may overlap one-way cells but not solids; directional spikes may occupy terrain; other solid mechanisms/stations require empty footprint cells. This preserves valid V1 one-way/spike overlap semantics.

All current definitions require `rotation: 0`. Directional spikes use distinct kinds; rotating decoration does not implicitly add rotating-solid or slope collision. Tracks start at the entity anchor, remain on their declared horizontal or vertical axis, have distinct adjacent points and keep the complete footprint in bounds. Every grid position along a track is checked for incompatible terrain. The new ferry/elevator kinds additionally require strictly monotonic track points: increasing or decreasing coordinates are valid, but reversing along an existing segment is rejected with `TRACK_DIRECTION`. Legacy rail and pressure-lift tracks retain their previous acceptance rules. Runtime travel remains continuous and does not rewrite the authored anchor.

The 29 definitions cover journey objects, directional hazards, instruments and mechanisms, folding/compass bridges, and the sway ferry, tilt elevator and prism bridge. Catalogue membership alone does not authorize execution; the compiled runtime support gate remains separate. `compassBeacon` remains a valid kind for imported maps, editing and immutable snapshots, but is omitted from the new-component palette. New compass bridges default to north; the `north`, `east`, `south`, `west` enumeration and imported target values remain valid.

`quietCrystal` binds `audioLevel`. Its defaults are `threshold: 200`,
`hysteresis: 100`, `dwellMs: 1000` and `latch: true`. A usable value at or below
the threshold begins charging; once charging, values up to threshold plus
hysteresis are tolerated. A higher or unusable reading clears unfinished charge.
The completed latch persists when sampling stops. These are normalized relative
sound values, not decibels or proof that missing microphone input means quiet.

### Travelling and optical prefabs

The following version-1 kinds are additive. Existing `railPlatform`, `windField`,
`prismWheel`, and their snapshots keep their original identities and parameters.

| Kind | Footprint in cells | Channel and track | Parameters and ports |
| --- | --- | --- | --- |
| `ferryPlatform` | Width 2–8 (default 3), height 1 | `tiltX`, horizontal | `speed` 16–256 px/s (default 96); `enabled` held input |
| `tiltElevator` | Width 2–8 (default 3), height 1 | `tiltY`, vertical | `speed` 16–192 px/s (default 64); `enabled` held input |
| `prismBridge` | Width 4–12 (default 6), height 3 | `relativeRotation`, no track | `target` −1000–1000 (default 0), `tolerance` 20–500 (default 150), `dwellMs` 100–10000 (default 800); `enabled` held input and `active` held output |

For the two vehicles, `activation` remains a grid rectangle in initial world
coordinates. During play it follows the vehicle's displacement from its authored
anchor. The editor defaults to the two rows directly above the starting deck
and to the deck's width; at row 1 it uses one row above. Placement at row 0 is
rejected with an actionable boarding-area message. Moving a vehicle moves its
activation and full track; editing the first track point moves the initial
anchor and activation, while later points only change the route. Resizing an
unchanged default boarding area follows the deck width; explicitly customised
rectangles retain their dimensions.

The initial boarding rectangle must reach the deck from above and overlap it
horizontally (`ACTIVATION_DECK`). Its translated rectangle must remain inside
the map at every track point (`TRACK_ACTIVATION_BOUNDS`). These checks apply to
the two new vehicle kinds; historical stationary activation rules are retained.

For `prismBridge`, the complete three-row volume is reserved. The bridge surface
starts at `(entity.y + entity.height - 1) * 32`, and is 12 logical pixels thick.
The mirror and receiver sit at opposite ends. There is no bridge collision
before the alignment hold succeeds. Success creates the deck and permanently
locks it for that run; no `latch` parameter permits turning that rule off. This
is a relative-rotation mechanism, separate from absolute magnetic direction.

## Processed channels and alternatives

Each channel declares `{id, source, fallback}`. Sources are `tiltX`, `tiltY`, `motionPulse`, `stability`, `relativeRotation`, `heading`, `audioLevel`, `audioPulse`, `pitch`, `cameraHue`, `cameraLuminance`, `proximityRelease`, `ambientLux`, `pressure` and `regionSeed`.

Each source has a fixed signal type, normalized range, required hardware families and an explicit equivalent control (`slider`, `dial`, `hold`, `pulse`, `colour` or `choice`). A source's declared alternative is mandatory; refusing permission must not strand a playable campaign. A hold control can produce a normalized stability value; the control widget's gesture type does not change the channel's signal type.

Camera brightness and ambient-light readings remain distinct sources and families. Relative rotation declares acceleration plus gyro fusion; heading declares magnetic plus gravity/acceleration input. These declarations guide capability checks but do not establish native hardware or adapter availability. Channel values/quality/timestamps are runtime data, not map content. Microphone/camera media and precise location do not belong in level documents or gameplay replay fixtures.

A sensor component binds one compatible declared channel and supplies an explicit in-bounds rectangular activation area. This supports safe stations and shared subscriptions. The shape alone does not prove comfort or safety; level design and device verification still assess the actual route. Baselines, permissions, stale samples, recentering and quality state belong to the shared input pipeline, not a hardware subscription per entity. Per-component dwell, threshold, pitch confidence, colour saturation and similar gameplay choices come from its parameter definitions.

New ferries and elevators accept input while their deck supports the traveller.
They use live input rather than station preview transactions. Ferry positive
`tiltX` moves right; elevator positive `tiltY` moves up. Departure requires a
neutral sample (`abs(value) <= 120`) held for 180 ms, followed by directional
input (`abs(value) >= 220`). A ferry locks at its berth until the traveller
lands on the shore and boards again; an elevator stops at each track point
and requires neutral before continuing. Leaving a vehicle clears its equivalent
input, so a later boarding starts at neutral.

## Signal links

A link is `{id, from, output, to, input}`. Endpoints must name existing entities and declared ports of the same signal type (`held` or `pulse` in the current component ports). One target port has one source, source fan-out is bounded, and cycles/self-links are rejected. No arbitrary expressions or JavaScript/Dart can execute from a map.

`signalEvaluationOrder` uses topological order with ASCII identifier ordering for independent ties. The pure Dart mechanism runtime now samples processed world input once per fixed step, evaluates sources before targets and broadcasts pulses to bound consumers once each. The TypeScript module defines/validates the graph. For gates, held `open` is the baseline state for the step and a simultaneous `toggle` pulse flips that state once; synthetic runtime tests cover this precedence and array-order independence. See [runtime rules](SWAYBOUND_V2_RUNTIME.md) for the current implementation and remaining presentation/native-integration boundaries.

Deleting an entity in the editor atomically removes affected links; undo restores both. Group copy allocates fresh entity/link IDs and remaps internal links, leaving external links out by default. Reused channel bindings intentionally share processed sources. These operations are implemented and tested in the editor engine and connected to the Workshop UI.

## Migration, fixtures and extension

`upgradeV1ToV2` validates V1, detaches the document, preserves terrain/object semantics and assigns deterministic `legacy-<index>` IDs. It creates a new authoring copy with the requested title and empty decorative/sensor/link layers. It never rewrites the original snapshot or changes the original V1 hash.

The historical V2 catalogue fixture contains its original components, canonical text and a SHA-256 vector. Later kinds have additive fixtures, including `folding-bridge.json`, `compass-bridge.json` and `travelling-mechanisms.json`; the original fixture identity is unchanged. Per-component fixtures and focused tests cover valid examples and rejected parameter/footprint variants. Additional mutations cover unsupported versions, missing/incorrect channels, fallback, activation, tracks, IDs, links and transforms. These fixtures are structurally playable by contract terminology, but are intentionally not solved campaign maps.

The generator also emits integer/Unicode canonical vectors and the compiled Dart catalogue copy. Dart tests consume the same fixtures and the actual editor-exported artifact, requiring matching canonical identity and rejection codes. Generated catalogue metadata is not a runtime support manifest.

When adding a component: update its declaration and parameter defaults, implement and register the compiled Dart behaviour, add editor properties/placement, visual states and equivalent controls, extend shared valid/invalid fixtures and replay tests, and author a playable example. Regenerate reviewed schema/catalogue artifacts explicitly; the test command checks they match. Do not build a runtime support manifest from catalogue keys: a definition alone cannot authorize execution.

### Withdrawn Slide V2

`slideZone` supports definition version 1 and exact `{speed}` parameters only.
The direction parameter and V2 authoring/runtime support have been removed.
`fixtures/v2/retired-slide-controls.json` is a negative-test corpus: these old
immutable snapshots must be rejected, never rewritten to a different route.
The historical V1 Glowworm fixture and official campaign hashes are unchanged.
