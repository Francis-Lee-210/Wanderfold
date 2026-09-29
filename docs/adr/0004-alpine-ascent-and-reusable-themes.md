# 0004 — Alpine ascent uses bounded V2 regions and explicit theme IDs

Status: Accepted for local development on Issue #55 (2026-09-29).

The approved 5-2 art direction needs vertical traversal, reusable editor themes,
and two official-only scenic sequences. The user explicitly requires isolated
inspection and testing before Chapter 5 integration.

## Decision

- Use ordinary V2 maps within 128 × 64 and existing byte/entity caps. A hashed
  offline stage manifest sequences six regions. Do not extend the trusted
  Glowworm exception in ADR 0003 or enable remote publication by implication.
- Add an optional `themeId` with a closed registry and matching asset pack.
  Absent fields stay absent: existing canonical documents and hashes remain
  unchanged. Themes affect presentation only; hazards require explicit entities.
- Implement rockfall, avalanche, blizzard, climb walls, pitons and fall zones in
  shared fixed-step Dart. Desktop equivalent controls drive the same simulation.
- Ground movement remains unchanged. Climbing has a separate up/down intent,
  requires contact with an authored wall, and mantles only onto verified support.
  A fresh sound pulse places a reachable piton. A committed piton limits a fall
  with a visible rope; it does not silently become a permanent checkpoint.
- Checkpoints preserve confirmed protection only. Pause, retry and section
  changes discard transient input and hazard timers. No raw media is persisted.
- Camp hospitality and summit sunrise belong to the official stage presenter,
  not public level documents or the editor component catalogue.
- Ship a separate local inspection entry using existing preferences, controls,
  hints and menu components. Campaign selection/unlocks remain unchanged until
  the user's subsequent testing and revision sign-off.

## Consequences

Contracts, schema, Dart validation, editor import/export, desktop playtest and
rendering must evolve together. Legacy fixtures and campaign tests remain
regression gates. Production images carry provenance and bounded sprite frames;
terrain collision remains authored geometry, never inferred from image pixels.

## 2026-09-29 scope amendment — official mountains and horizontal authoring

The user rejected the long polygon edges in the reusable mountain system and
explicitly removed mountain composition from Web authoring scope. Stage 5-2
now owns its painted mountain masses and their world-space placement. A Theme
alone must never synthesize mountains from terrain or opt a snapshot into the
official composition. Mountain plates are excluded from the Web asset export.

The Web alpine palette offers wet/snowy rock material, one-way stone slabs,
ordinary slopes, folding and prism bridges, crumbling ledges, lights and the
normal spawn/checkpoint/goal markers. Rain and snow examples are horizontal.
Climb walls, pitons, alpine hazards and high-fall regions are no longer offered
by that palette. Existing four theme IDs and component contracts remain valid
for old imports, selection/property editing and the shared Dart runtime; no
saved content is removed. Camp/sunrise and mountain staging remain official-only.
This amendment supersedes earlier commitments to reusable vertical mountain
composition without changing deterministic movement or publication scope.
