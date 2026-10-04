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

## 2026-10-03 ordinary-map editor amendment

The user explicitly approved the Cave/Alpine/Round Door editor plan, superseding
the earlier horizontal-only palette restriction. Ordinary Alpine maps expose
the 14 reviewed entity kinds, including climbing walls, pitons and Alpine
hazards. Scenes share the same authoring union. Paper Theatre and official
camp/summit controllers retain their scope; 5-3 scenic authoring remains deferred.

New Alpine sheets use width 32, default height 64 and editable height 12–512,
within the current 16,384-cell / 512 KiB document limits. A separate optional
`alpineBackground: "mountain-modules-v1"` opts into ordinary decorative far
scenery. Legacy maps keep their dimensions and look until explicit adoption;
conversion previews retained entities/cropped paint and blocks structural loss.
One successful conversion is one undo transaction.

The new art consists of top/bottom four-row caps, two alternating eight-row
middles and a one-row connector for each of rain/snow/storm/cliff. Layout is
anchored at the bottom; remainders use connector rows rather than stretching.
Visible roles and neighbours load on demand, reusing decoded modules with a
24 MiB background budget including in-flight decodes. V1 artwork, crop/export
rules and placement are frozen; later visual changes use a new identifier.
Official full mountains and stage documents stay separate and unchanged.

Explicit Cave scene IDs also supersede headlamp inference for new documents.
Scene selection and module layout are shared by editor, desktop and ordinary
Mobile maps. Reviewed pack-specific runtime manifests gate QR/PIN, submission,
approval and public play; camera retirement and old Paper capabilities remain.
Parsing/rendering/client verification precede enabling these profiles in the
deployed API. Local protocol fixtures and physical-device acceptance are separate
evidence. The user later selected `wanderfold.app`; its existing Render candidate
responds, but the new theme implementation has not been released to it.
The user clarified that another team member owns the unpushed phone QR/network
connection work. This branch retains the existing transport; integrate and
regress the member's changes before hosted phone acceptance.

Verification exposed one exception to the plan's no-migration assumption:
`playtest_snapshot_versions` is an existing database CHECK limited to Paper and
historical Pixel. A reviewed constraint-only migration adds the three ordinary
packs, without tables, columns or snapshot rewrites. The user approved this
scope adjustment on 3 October 2026. The migration is applied to the dedicated
test database and all 98 API integration tests pass, including the three theme
chains. The same migration is then applied to the local app database. Production
application and real-phone acceptance remain pending.

## Owner audio amendment — 4 October 2026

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

## 2026-10-04 cross-platform microphone and loudness follow-up

The owner's subsequent device review reports missed voice/clap triggers and
quieter ascent scenes on either side of Mountain Camp. This supersedes the
voice-processing part of the earlier audio amendment. Chapter 5 now captures
unprocessed PCM (no voice-chat echo/noise suppression or automatic gain) and
uses the bounded, calibrated energy detector to reject the background. This
also avoids iOS voice processing's attenuation of separately played music;
[Apple describes that behavior in WWDC23](https://developer.apple.com/videos/play/wwdc2023/10235/).
No microphone is started in the camp or summit merely to equalize playback.
Alpine uses the same recording-compatible playback category across all six
regions, with independent Music and Sound effects controls.

All background routes share the prior Foothills reference of -46 integrated
LUFS at master volume 100%; First Snow's former extra -2 dB compensation is
removed. PCM assets and musical dynamics are unchanged. The existing generated
measurement profile and hash checks remain authoritative for digital gains.
Real speaker/headphone loudness and acoustic feedback rejection require a new
physical-device listening pass; those are not inferred from the unit tests.

## 2026-10-04 ordinary shared-mechanism amendment

The user approved opening gate, railPlatform, windField, stabilityBridge,
resonanceSwitch and rhythmLock to all eight Cave, Alpine and Round Door scenes.
This explicitly expands their authoring unions to 21, 20 and 16 and their
independently reviewed execution profiles. Rail/wind allow V1 and V2; the other
four allow V1. Canonical definitions, input families, parameters, interfaces,
pack IDs and historical snapshot hashes retain their existing identities.

Web and Flutter each use a shared six-kind theme painter in ordinary maps and
previews. Source atlases carry crops/provenance; runtime state owns open/closed,
blocked, moving, charge, disappearance, cooldown and beat feedback. Current
rail positions drive culling. Alpine ordinary paths replace the six Paper
fallbacks once; official stage paths keep their painters. Round Door reuses its
existing stone arch and iron gate. Supplemental textures load only when their
mapped roles are needed. Release matching clients/assets before the production
API advertises these combinations. See [verification and remaining device
acceptance](../evidence/2026-10-04-shared-theme-mechanisms/README.md).

## 2026-10-04 universal traversal amendment

The user approved nine existing traversal kinds in every Cave, Alpine and
Round Door scene: `flameVent`, `slideZone`, `compassBridge`, `fallZone`,
`tiltElevator`, `spikeUp`, `spikeDown`, `spikeLeft` and `spikeRight`. Their full
authoring unions are now 27, 28 and 22 respectively; the previous six shared
mechanisms remain available. Paper Theatre's 42-item authoring palette retains
its membership, while its execution manifest gains flame, slide, fall and
elevator support. Keep authoring and execution profiles independently explicit.
Reviewed profiles accept compass, elevator and spike versions 1/2;
slide, flame and fall remain version 1 after the withdrawal below. Asset pack IDs, snapshot protocol envelopes,
community/report lifecycle and ordinary-map resource limits remain unchanged.
This supersedes earlier narrower ordinary-map capability statements only for
these nine kinds. Official campaign composition and controllers remain separate.

### Slide withdrawal — owner decision, 4 October 2026

This decision supersedes the bidirectional Slide portion of PR #135 and the
initial official/Workshop isolation approach in PR #142. Completely withdraw
Slide V2, its direction parameter, upgrade command and signed-drive state
machine. Every supported Slide uses V1 with the exact `{speed}` parameters.
Retain the other universal traversal mechanisms and their theme artwork.

Restore `CavernMechanics`, live input selection, `LevelSimulation` and Alpine
mechanics to PR #142's pre-merge revision `90862d8`. This preserves the tested
rightward gesture, 64 px sign approach, valid fresh-neutral arming, 15-tick dwell,
rightward low-ceiling continuation, input priority and collision behavior.
No separate Workshop gesture branch can affect the official campaign.

Validation, JSON Schema and both runtime capability manifests reject retired
V2 Slide snapshots. Do not silently downgrade stored or published documents:
author a corrected Working Draft when needed. Official maps, save identity and
V1 canonical fixtures remain unchanged. The retired fixtures are retained only
as rejection-test inputs. Desktop/painter cue metadata is derived read-only
from the existing slide posture and overlapping reach, never stored as gesture
ownership or fed back into movement.


The themed Web/Flutter presentations consume authoritative flame phases,
compass angle/quality/lock, elevator position/docking, spike geometry and slide
owner/drive state. Cosmetic arrows or painted boundaries never grant collision,
control or success. Release matching clients and their atlases before the
production API advertises the expanded profiles. Local contracts, runtime,
render and protocol checks are separate from production rollout and physical
sensor acceptance; this amendment does not claim either is complete.

## 2026-10-04 universal transport and reach presentation amendment

Issue #140 adds `ferryPlatform` V1/V2 to all current ordinary-map authoring and
independent TypeScript/API/Dart execution profiles. Cave, Alpine and Round Door
now offer 28, 29 and 23 kinds; Paper retains its 42-kind palette. The existing
universal Tilt elevator remains available. Ferry horizontal tilt, neutral
departure, docking/reboarding, rider carry, blocked travel and moving Marked
Shore are unchanged. The additive transport fixture preserves older hashes.

Ordinary ferry bodies use fixed native-art end caps and an extensible centre,
with live-position culling and independently visible endpoint moorings. Paper
keeps its boat, Glowworm reuses approved boat/dock pixels, and new deferred
transparent atlases supply wet/snow Alpine and pastoral/volcanic Round Door
materials. Prompts, native hashes and measured crops are recorded; existing
masters, crop rectangles and official story controllers retain their identity.

The selected reach presentation uses tapered horizontal flow traces for slide
and fine descending strokes/dust for fall. A complete fine boundary remains
visible during play; selection adds the normal editor outline. Traces are
clipped to the region, anchored in world coordinates and drawn for visible
cells only. Read-only rightward slide cues control gold emphasis;
V1 behavior retains its existing rules. Dark-cave cues paint
after darkness. No collision, fatal-drop rule, parameter, snapshot format,
HTTP route or database migration is introduced.

See [verification and remaining native acceptance](../evidence/2026-10-04-universal-transports-reach-art/README.md).

## 2026-10-04 Web-only Paper retirement amendment

The owner approved removing Paper Theatre map functionality from Web ordinary
authoring, browsing, fixed-version previews, computer play and administrator
queues. Glowworm, Alpine and Round Door keep all eight scenes and their
28/29/23 unions; new Web stages default to Glowworm outdoors. This supersedes
earlier Web Paper-entry commitments, while shared Paper catalogue membership,
pack identity, V1 conversion rules, canonical hashes and Mobile capability lists
remain unchanged. Official Mobile entry/controllers and shared Dart physics
retain their behavior.

Web availability is a client policy separate from shared parsing. It blocks
Paper/V1 and maps containing the nine Paper-exclusive kinds before map UI mounts.
Imports, recovery and restores preserve the open draft and original recovery
instead of converting or deleting it. Historical decorations remain in arrays
without Web painting. Missing artwork and legacy Pixel use neutral geometry.
Common rendering, spike support and compass pose no longer depend on Web Paper
art; the generator retains shared masters and identical Mobile exports only.

Web opts into API list exclusion before pagination/counts using each concrete
fixed document, never its parent's mutable theme. Unfiltered/direct API access,
Mobile QR/PIN/public grants and receipts retain their contracts. No migration,
data cleanup or snapshot rewrite is authorized. Fresh phone creation confirms
replacement even when the old session is hidden. See [local verification and
remaining device boundaries](../evidence/2026-10-04-web-paper-retirement/README.md).

## 2026-10-04 official Slide preservation after PR #135

The owner's final direction withdraws bidirectional Slide completely, including
ordinary Workshop maps, superseding the intermediate isolation-only plan.
See the [Slide withdrawal decision](#slide-withdrawal--owner-decision-4-october-2026)
above. No campaign map, checkpoint identity, asset or native input configuration
changes as part of this withdrawal.

## 2026-10-04 calibration playback follow-up

The owner reports that speaker music resets the quiet countdown. When Chapter
5 capture plays music while listening, apply a temporary 0.25 multiplier to the
existing normalized/user gain during the original two-second noise-floor
measurement. Fade to the original gain over 400 ms, suppress input during the
fade, and require at least twelve fresh 50 ms windows at restored playback
before enabling sound actions. The bounded upper background percentile updates
the baseline; clipping, missing samples and excessive background remain visible
failures, never a wall-clock-only success. Checkpoint cues coalesce until ready.
Stop/scene replacement cancels pending fades and cues. Keep both native audio
contexts, recorder settings, haptic options, Music/Sound effects preferences,
track gains and assets unchanged. Muted music, author input and existing
no-playback microphone routes retain their original calibration path. This is
energy calibration, not echo cancellation; physical acoustic testing remains.
