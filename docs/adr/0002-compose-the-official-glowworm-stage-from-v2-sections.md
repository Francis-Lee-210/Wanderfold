---
status: accepted
---

# Compose the official Glowworm stage from bounded V2 sections

The section count and ordinary-map bounds below are superseded by
[ADR 0003](0003-bound-four-continuous-glowworm-regions.md). Other lifecycle and
identity decisions remain in force.

The approved Chapter 5-1 guide requires a long offline journey, simultaneous
movement and sound, six visible checkpoints and a safe scenic ferry. Preserve
ADR 0001's fixed-step pure Dart movement instead of introducing another physics
engine or expanding the bounded editor document into an unbounded world.

Use additive V2 component versions and a separate, hash-bound official stage
manifest. `SectionedRun` owns the ordered sections, whole-stage clock and result,
checkpoint envelope and ferry phases. Each walking section executes the same
`LevelSimulation` used by the desktop Dart runtime. Only walking onto the final
shore goal completes the whole stage. A section goal is an internal transition.

Checkpoint envelope version 2 contains an ordinary version 1 local checkpoint,
the stage hash, section, whole-stage counters and optional scenic anchor. Existing
version 1 saves retain their meaning. Restore validates both identities, begins
paused and recreates fresh sensor sessions; it never serializes raw recordings,
held buttons, detector calibration or half-completed NPC animation. A changed
stage hash invalidates its resume while old campaign completion remains intact.

The new gouache pack is presentation only. Named sprite rectangles and source
hashes do not define collision; emission and occlusion are runtime layers. Legacy
assets and map identities are retained. The experimental water-envelope-v2
feature extractor is now scoped to this stage; ordinary sensor defaults remain.

## Consequences

- Authoring, canonical fixtures and desktop playtesting support individual V2
  sections and the nine new mechanics. The whole-stage manifest is official
  offline composition, not a new public publication or cinematic-editor format.
- Existing remote snapshot support remains explicitly restricted. A new
  component or gouache pack must pass a future end-to-end support review before
  being added to those allowlists; catalogue membership does not grant support.
- The art pack and 25 section documents are generated from tracked sources.
  Production source atlases, prompts and the approved P1 references are retained.
- Native frame time, calibration comfort, first-play timing and final art
  acceptance remain user/device gates; automated author input is not evidence
  of hardware reliability.

Scope authority: user-approved `docs/SWAYBOUND_CHAPTER_5_LEVEL_1_GUIDE.md` and
2026-09-28 authorization to implement locally, with milestone commits and no
push, PR or merge.

## 2026-10-04 Sheep Trail checkpoint compatibility amendment

Issue #117's fourth owner review removes exactly four outdoor spikes while
retaining their art. This is a narrow exception to blanket hash invalidation:
`SectionedRun.migrateSaved` accepts only stage hash
`1a28ea49efc5d4e7745fd666ab109a351e543813973cf20e044c509f692108e7` when the
installed stage is exactly
`17472142c94cc5717c87ff23cdbc7facce05a9e0472774ce1a82d2af786858d9`.

All surviving entity IDs, terrain, six rest locations and the three cave maps
are unchanged. Outdoor checkpoints must also match the exact old local hash;
only the four removed spikes' inert entity rows are discarded. All remaining
state passes normal current-map validation before Campaign persists the new
hash. Cave checkpoints retain their local bytes and scenic ferry anchors.
Statistics, visited rests and bridge state remain intact; resuming still begins
paused and increments Attempt normally. Unknown revisions, missing old entity
rows and invalid retained state are rejected. No save schema changes, generic
hash bypass or direct edits to device saves are introduced.

## 2026-10-04 Cave Entrance sign clearance amendment

The owner requests removal of the single pointed stone overlapping the final
painted Slide sign in Cave Entrance. Remove only `spikeUp-27` at tile (224, 23),
after stable entity IDs are assigned; the sign, passage, remaining hazards and
art asset stay intact. The new stage hash is
`6635453bc566e1e7331df96286ac3877538a4192b52e0fb7433f95740bfed2d1`.

`migrateSaved` now targets that exact revision from either of the two known
preceding hashes above. Cave Entrance checkpoints must match the previous local
hash `535e3d530aec461652f5b889221e0159cd0a66a0a453416e2a2cb9e7d5276f0a`;
only the removed spike's inert mechanism row is discarded. The original Sheep
Trail migration is composed for older saves when needed. All six rests, counts,
surviving mechanism state and other regions retain full validation. Missing
removed rows, unknown revisions and invalid retained state still fail closed.

## 2026-10-04 Glowworm Depths sign clearance amendment

The next owner playtest removes only `spikeUp-39` at tile (82, 23), beside the
first painted Slide sign in Glowworm Depths. Keep the artwork, sign, slide zone,
terrain and every other entity. The installed stage hash becomes
`00d77cef69b1757f721dbd786091b08520045b734e876920280d5acdae324305`.

Compose the three exact preceding revisions above into this revision. Only a
Depths checkpoint with old local hash
`62a16f1ddaa26c2e3252da7dd8d7b1495c0400e760a196856a195c89827ac57e`
may discard the removed hazard's required inert row. Existing Sheep Trail and
Cave Entrance migrations apply only to their original revisions. All six
rests, ferry anchors, statistics and surviving mechanism state still pass the
normal strict validator; unknown revisions and damaged saves remain rejected.
