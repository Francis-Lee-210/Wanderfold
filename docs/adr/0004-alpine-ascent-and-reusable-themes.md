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

## 2026-09-30 campaign and snowball amendment

After physical-device iteration, the user accepted the current artwork and
explicitly authorized Chapter 5 integration. The normal application now registers
5-2 after 5-1, with unchanged unlock rules, campaign save ownership and shared
paper controls/menus. The isolated inspection entry remains separate.

The former avalanche front is replaced by one compact falling snowball with
round collision, source-edge warning and a clear crossing interval. The existing
`avalanche` V2 component identifier and parameter schema remain readable; its
runtime presentation and hazard body now represent the snowball in both clients.
No new public publication or editor capability is implied. Three ordinary ascent
regions reuse short consecutive crumbling ledges; scenic and cliff regions do not.

Unused art trials and historical 5-2 evidence are removed at the user's request.
Final assets, concepts, prompts and required regeneration inputs remain. Final
evidence will be created after the user's confirmation. No commit, push, PR or
merge is included in this authorization.

## 2026-09-29 presentation amendment — hiking decks

Following the user's landing-readability feedback, flat alpine surfaces use
warm wooden hiking decks; snowy themes add thin snow while retaining visible
timber. This supersedes the stone appearance of ordinary one-way slabs above,
without changing their component identity, collision or import/export schema.
The same material is available in horizontal Web maps. Rock fill, natural
inclines, cliff protrusions, crumbling rock and the previously requested rock
prism bridge retain their distinct appearance. Official rockfall outlets join
the regional painted mountains; this staging still belongs only to 5-2.
# Owner audio amendment — 4 October 2026

Issue #117's second physical-device feedback requires audible region-specific
weather/music throughout 5-2, including microphone-enabled regions. Alpine now
uses the established cavern `playAndRecord`/echo-cancellation path with ambience
running before sound-floor calibration. The Music setting controls this bed;
Sound effects separately controls checkpoint phrases. Rain, snowy wind, a warm
camp melody and a broad summit score have separate authored routes. No capture
restart is introduced when emitting feedback. Physical speaker/microphone
coexistence remains a device acceptance requirement.

## 2026-10-04 presentation handover clarification

Issue #117's third device pass separates automatic region resource preparation
from user pause. The controller's existing busy gate freezes simulation while
art/capture changes; it does not show Take a breath. Explicit pause/background
still invalidates pending activation and requires Continue. Generated gouache
signs, latches and tether fibres are presentation only; Confirmed Piton and
Safety Rope protection retain their existing simulation/save semantics.

## 2026-10-04 fourth owner audio amendment

The latest owner request supersedes the earlier rain/wind presentation. The
four exposed ascent regions now use distinct restrained minor-key adventure
scores without any rain or wind layer. Camp's warm melody and the summit score
remain unchanged. Existing asset paths and region hashes remain stable. The
recording-compatible playback route, Music/Sound effects separation and
physical microphone acceptance requirements above remain in force.
