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
