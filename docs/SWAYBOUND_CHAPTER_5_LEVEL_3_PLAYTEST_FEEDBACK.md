# Historical 5-3 device playtest feedback and revisions

Date: 2026-10-01. Branch: `feat/66-hobbiton-mordor-journey-stage-5-3`.
Playtest baseline: `e5646e5`, iPhone Profile entry `lib/round_door_main.dart`.

**Numbering note:** this is the original feedback record for the round-door
journey, now displayed as **5-4**. Its legacy filename and historical labels are
retained. Use the [current walkthrough](MOBILE_WALKTHROUGH.md) for player steps.

Recorded status: **R01–R51 and M01–M08 implemented and checked with the automated
and rendered evidence described below; a new complete physical playthrough and
user art acceptance remained pending.**

This document compares post-install user feedback with the guide and source.
On 2026-10-01 the user selected all M01–M08, chose holding Jump to open the cloak
for M03 and approved original identities/designs for the grey-robed wizard and
the wider cast/world. Initially this recorded decisions only; implementation
was subsequently authorised. See the [revision log](SWAYBOUND_CHAPTER_5_LEVEL_3_REVISION_LOG.md).
Requirements alone never prove implementation or a new device pass.

Names such as Hobbiton, Gandalf, Frodo, Sam, Gollum and Mordor appear only to
identify the old feedback/source baseline. New formal art, story and display
text follow the original-character direction in section 4.

## 1. Decisions and scope

- Retain the C01-C traveller, unified gouache style and broad grey-wizard /
  round-door journey concept.
- Match actual 5-1/5-2 production masters: opaque painted masses, paper texture,
  brushwork, edges and values. New characters and contrast fixes must not drift
  into realism or a different picture-book style.
- Add a playable pastoral village before the round-door commission, preserving
  the pre-village gameplay request. The traveller has no cloak before the gift.
- Retain the magic cloak, return feast and magic gouache brush. Show the cloak
  frontally within the scene; show the brush through a close-up handoff, without
  an extra full-body frontal character card.
- Keep the generic grey-robed wizard archetype but redesign identity/appearance.
  Replace the companions with original short villagers and the pursuer with an
  original cave creature. Update names, dialogue, locations and story links,
  not just NPC images.
- Implement all M01–M08. M03 uses the existing Jump button, without tilt-to-open.
- Start pursuit in `A passage for friends`; build the climax around rescue,
  crossing and bridge closure, followed by thanks only after safety.
- Reuse movement, bridges, light bridges, crumbling platforms, sensors, menus and
  saves; use 5-2 performance/breakup work rather than creating three runtimes.
- Interpret “checkpoint at the end of each level” as this stage's regional
  checkpoints/exits. That was a scoped reading of the playtest context, not
  authority to modify 5-1/5-2 or the whole chapter.
- Make local commits at independently reversible, validated milestones. The user
  explicitly removed an artificial low commit-count limit. The recorded scope
  excluded push, PR and merge.

## 2. Feedback and acceptance

The original message used item 3 twice; R01–R12 retain both. R13–R15 cover the
three subsequent additions, with R16 added during implementation.

| ID | Original concern | Confirmed revision | Acceptance |
| --- | --- | --- | --- |
| R01 | Missing pre-door village | Add a genuinely playable original village before `Before the round door`, including M01 sluice/float and M02 delivery route, not just extra walking. | Complete challenges before the commission; no cloak yet; readable hazards, landings and retries. |
| R02 | Frontal frames in movement | Remove frontal poses from cloaked/uncloaked walk/run cycles; retain story-only frontal poses. | Smooth both directions, turns, jumps, landings and cinematic walking, with stable feet/proportions. |
| R03 | Wizard presentation | Use in-scene enlarged character framing like the 5-2 rest scene; remove the separate right-side full figure. Show one frontal pose after the cloak appears. | Clear casting/gift, no duplicate traveller; return to side view and clear held inputs on handoff. |
| R04 | Clipped flame | Match vent/full-flame proportions and correct clipping/occlusion. | Root, body and tip visible; vent meets ground; visible danger matches damage without expanding hazards to hide an art defect. |
| R05 | NPC identities | Redesign wizard face/beard/hat/robe/staff/identity, original short companions and cave creature; replace direct franchise names/world links. This supersedes merely softening film resemblance. | Distinct companions; no copied iconic film combination; audit dialogue, hints, composition, atlases and notes. |
| R06 | Checkpoint/exit markers | Replace vertical light-line endings with region-appropriate art; distinguish save point from regional exit. | Visible activation and direction, preserved save/transition semantics, no early whole-stage clear. |
| R07 | Rock/light bridges | Replace relevant timber bridges with red-veined obsidian and recognisable controls/supports. | Understandable control/pivot/receiver/feedback; retain mirror, beam and alignment, not an automatically appearing reskin. |
| R08 | Crumbling rocks | Reuse 5-2's actual frame-based breakup with new cooled-lava material. | Whole → cracked → broken → gone, no trigger from passing below, loss of support matches art, retry restores. |
| R09 | Pursuer appears too early | Remove the watcher at the end of `The broken causeway`. | No creature/pursuit until the later assistance region. |
| R10 | Rescue/chase order | Start chase at `A passage for friends`, add mechanisms/traps, lower bridge, cross all three, reverse-close from far bank, then thank-you close-up. | Thanks only after everyone is safe and the closed bridge blocks the pursuer. |
| R11 | Weak pressure | Increase meaningful obstacle/mechanism density and pursuit pressure, with speed/start distance/pacing established in a playable slice. | Normal movement can escape; small mistakes allow recovery; long waits lose. No teleporting, unannounced acceleration or unavoidable flame phase. |
| R12 | Too few mechanisms | Select all M01–M08 across village, mill, thermals, volcanic route, rescue and pursuit. | Teach then combine; each is a playable encounter, not decoration, text or a test-only entry. |
| R13 | Unrequested pause menu | Normal checkpoint/cinematic transitions must not open `Take a breath`. | Continuous route with no extra Continue; preserve explicit pause, background recovery and deliberate save continuation; surface save failures. |
| R14 | Feast seating/occlusion/brush | Seat the traveller on the chair, then stand and walk in front of the table to the wizard; close-up the handoff. | Correct seat contact, continuous motion, actor in front after standing, visible casting and receipt. |
| R16 | Missing foreground / floating lanterns | Restore separate foreground house, eaves and supported shelter; attach lanterns to beams and embed round door in house. | Coherent normal/meal/gift framing, grounded supports and attached ropes without blocking the handoff. |
| R15 | Brush looks like cleaning tool | Use a slender painting handle, ferrule and tapered bristles. | Recognisable at normal/close-up scale; consistent loose and held props, no broad cleaning-brush silhouette. |

### R17–R23: later device feedback superseding conflicting proposals

| ID | Feedback | Revision and acceptance |
| --- | --- | --- |
| R17 | Float/water above left bank | Maximum water/platform y=480, level with left bank; right bank y=416, reachable by ordinary jump. |
| R18 | Stutter when hints change | Repeated native input/audio restarts on station/story configuration changes identified; reuse one session within a region while checking station position, valid input and neutral calibration separately. Physical frame rate needs retest. |
| R19 | Door belongs at regional end | Move round door to far-right high platform; put real exit inside its range. Finish the cloak gift, then walk there to transition. |
| R20 | Lava banks/three islands level | Both banks and three platforms at y=416; maximum lava damages at that height. Banks sit outside flood range; platforms are not permanent refuges. |
| R21 | Echo must use sound and turn monster back; separate rocks; fire before bridge | Later user decision: sound only, no button. Reuse short-sound detection; echo on the bank behind makes the creature turn continuously, then resume. Separate falling rocks; final lower fire has full warning then lasts 10 s; companions/player cross upper rock shelf while creature retreats below. Retain reverse bridge closure. |
| R22 | Floating feast furniture / tall chair | Align table, companions, wizard and chairs to visible grass; use a shorter player chair and match seated hip/seat anchors. |
| R23 | Cloak fragment beside brush | Tighten logical crop to exclude neighbouring fragment, preserving original master bytes. |

### R24–R30: further device feedback

| ID | Feedback | Revision and acceptance |
| --- | --- | --- |
| R24 | Cloak crop still includes fragments | Exclude shoe soles from the preceding atlas row, include complete right cloak edge, preserve master pixels and inspect casting. |
| R25 | Lava rises too late | Start rise on first landing on the first island; keep low beforehand, drown lingering players, reset after death. |
| R26 | Unreliable sound; reuse headlamp path | Share calibrated capture/fresh-pulse consumer; remove hidden creature-position activation gate. Sound lights the echo first, creature follows a continuous route. No button/shortcut substitute. |
| R27 | Left-tilt closure takes repeated attempts | Relax position/neutral tolerance, show preparation/hold progress, tolerate short sample gaps. Long loss/pause recalibrates; all-three-across and empty-deck checks remain. |
| R28 | Shelf too near bridge control; fire should precede it | Put fire before the shelf and add standing ground before controls. Companions wait on solid ground; creature retreats before fire. |
| R29 | Backwards walking in thanks scene | Face actual displacement rather than last input; test approach from both sides. |
| R30 | Raise brush, then walk to door | Add admire/lift/overhead/lower frames. After gift or skip, save and return control; only the glowing round door clears. Resume retains brush. |

These supersede the old rule that completing/skipping the feast immediately
clears the stage. Device sound/tilt acceptance is separate from synthetic tests;
see the revision log for builds and checks.

### R31–R36: route and art

| ID | Feedback | Revision and acceptance |
| --- | --- | --- |
| R31 | Longer cellar/delivery route and refuges | Expand orchard 72 → 108 cells; delivery tracks 680/992 units; four raised refuges 128–160 units, ordinary-jump reachable with cargo below. |
| R32 | Production art for rising air; smoke looks dangerous | Retire smoke columns. Initial gouache wind marks were still too large; R41 ultimately replaces them with fine 5-2-style particles. Glide physics unchanged. |
| R33 | Remove lava dots / irregular surface | Remove floating warning dots; clip to a fine uneven contour with peaks below the old maximum. Collision shares contour; three platforms remain unsafe at highest tide. |
| R34 | Longer friends passage | Expand 128 → 176 cells and redistribute echo, rocks, vents, gaps and rescue, retaining crossing/closure/thanks order. |
| R35 | Consecutive crumble challenge | Four independent causeway rocks and three rescue rocks, each breaking after 650 ms; reuse support/breakup logic with cooled-lava atlas. |
| R36 | Stretched feast table | Remake a naturally low long table, lower food, draw proportionally, align legs/actors to grass and keep companions' faces visible. |

Long maps reuse 5-1's official-region validation with an explicit round-door
entry; public-editor size limits and 5-1/5-2 maps remain unchanged. Evidence is
in the revision log.

### R37–R41: environment and hints

| ID | Feedback | Implementation |
| --- | --- | --- |
| R37 | Floating orchard platforms; cargo must stay visible | Extend four refuges to ground with `GouacheTerrain` soil/rock sections; draw barrels/carts/actors in front; preserve one-way support and delivery tracks. |
| R38 | Isolated pre-door portal | Embed the round door in a grass-covered mound/stone arch meeting the high bank; preserve real exit and gift. |
| R39 | Replace right-side Listening chip | Remove chip; one short bell near an unused echo stone and light on the stone. Honour volume/effects; discard bell/tail sound pulses to avoid self-trigger. Keep sound-only interaction. |
| R40 | Brush floats in post-feast walking close-up | Add four side-view brush walk frames plus jump/fall, with brush in hand; mirror for left movement, shared by close-up and resumed control. |
| R41 | Upward wind marks too large | Extract/reuse 5-2's fine snow/wind painter as short upward particles; remove large marks. Preserve 5-2 parameters. Reduced motion lowers/fixes particle movement; glide unchanged. |

Milestone H records tests, images, commits and device delivery. Bell/microphone
interaction and wind appearance still need physical acceptance.

### R42–R45: mechanism readability and spacing

| ID | Feedback | Implementation |
| --- | --- | --- |
| R42 | Small rock hides final flame | Remove the single-cell rock above the vent; retain right-side four-cell shelf, upper companion/player route and lower creature-repelling fire. |
| R43 | Dedicated pressure-plate art, shared with NPCs | New obsidian/aged-brass raised/pressed frames with amber active lamp, shared by ash path and both NPC plates; logic unchanged. |
| R44 | Save point overlaps orchard | Expand 108 → 124 cells; add eight cells before each delivery route, keep entry lantern left and >190 units from cellar art. Preserve track lengths/four refuges. |
| R45 | Falling rocks slightly faster | Four round-door rocks 260 → 300 speed, about +15%; retain 1.4 s warning/shared safe interval and unchanged 5-2 values. |

Changed map hashes invalidate old round-door resumable checkpoints through the
existing warning; other completed records remain. Milestone I records checks
and device delivery.

### R46–R50: supports, handoff and return glide

| ID | Feedback | Implementation and acceptance |
| --- | --- | --- |
| R46 | Cellar ends unsupported | Expand 124 → 130 cells, add three solid cells after each exit cellar; preserve gaps/save spacing and support the full 120-unit cellar plus edge terrain. |
| R47 | Final rescue flame still clipped | Expand 176 → 180 cells, make flame two cells tall, move shelf one cell later/lower to one-cell height; leave one cell between vent/shelf and 256 units to control. Retain ordinary/companion jumps, fire retreat and closure order. |
| R48 | NPCs teleport back after thanks | Commit final cinematic positions into actual NPC state, shared by drawing/recovery across full play, skip, pause, checkpoint and reload. |
| R49 | Thermal glide to return door | Expand return to 64 cells with wide updraft; hold Jump above five low vents and five spike groups, land by portal. Reuse cloak, wind, vents, spike collision and checkpoint retry; releasing into danger still hurts. |
| R50 | Obsidian square return portal | New gouache straight-edged obsidian frame with warm centre, proportionally drawn and grounded at actual exit; village/feast retain round doors. |

New art used built-in ImageGen with original PNGs, exact prompts and reference
hashes retained. Milestone J records automated/render/device evidence; user
physical visual acceptance remained pending.

### R51: orchard water

| ID | Feedback | Implementation and acceptance |
| --- | --- | --- |
| R51 | Blue gap bottoms should flow with uneven tops | Reuse gouache water for continuous horizontal flow, fine ripples and wave edge in both gaps. Ground masks banks; water remains below them. Mill uses same drawing with float-controlled height. Jumping, hazards and save hashes unchanged; reduced motion freezes flow but keeps contour. |

Checks and device delivery: Milestone K in the revision log.

## 3. Rescue, bridge closure and thanks

Required sequence:

1. Meet two original short companions in `A passage for friends`, with readable
   creature entrance/pursuit warning.
2. Complete the added route under pursuit pressure and reach rescue controls.
3. Lower the bridge; both companions visibly cross, not merely via subtitles.
4. Cross as the traveller and reverse the same bridge from the far-bank control.
5. The closed bridge visibly blocks the creature and ends pursuit damage.
6. Play the 5-2-inspired thank-you close-up, then resume the return route.

Handoff conditions:

- Never close while anyone occupies the deck or leave a companion in danger.
- Provide stable far-bank footing and a readable reverse → lift → block result.
- If closure needs stillness/neutral calibration, provide visible protection or
  demonstrated sufficient time rather than unavoidable capture during setup.
- Reverse closure extends the existing locked-bridge behaviour; reuse does not
  mean no code changes. Old stages retain permanent locking semantics.
- Persist closed bridge, safe companion positions and thanks completion. Death/
  resume must not duplicate companions, reopen the bridge or retain chase
  damage during the close-up.

Implemented organisation: former `Footsteps behind` merged into assistance;
adding the village left seven regions. The creature stays on the left bank
following closure and does not return in the homeward passage.

## 4. Art and performance continuity

### Traveller and two gifts

- Start/village remain uncloaked until casting completes.
- Frontal poses are story-only. Inspect actual masters, crop mappings and frame
  order rather than trusting asset names.
- Keep visible cloak magic and an in-scene close-up/frontal reveal.
- Retain the post-feast brush gift with clear cloak/brush visibility, an actual
  scene handoff and no separate full-body card on the right.
- Reuse 5-2's framing, scale, prop handoff and control ownership, not necessarily
  its tent, tea or mountain setting.

### Feast motion, layering and brush

- Show arrival, real seating, meal/toast, standing and walking to the wizard;
  a plate-holding pose floating beside a chair is not seated animation.
- Layer chair back, actor, table and utensils spatially. After standing/walking
  in front, put the table behind the traveller.
- Keep wizard, traveller, magic trajectory and handoff together; the brush must
  reach the hand rather than appear on a separate character image.
- Use a slender handle, ferrule and taper. Effects must not obscure the tip or
  suggest a broad broom; update loose/held versions consistently.

### Autosave and cinematic transitions

- Autosave is not player pause. Hide movement during story ownership without
  opening `Take a breath`.
- Resource/capture changes needing a brief freeze use internal transition state,
  not a menu-producing paused state.
- Check saves, wizard entry/exit, thanks, feast phase handoffs and regional loads;
  separately regress explicit pause, background return, resume and save failure.

### Original wizard, companions, creature and world

**Additional direction, 2026-10-01:** the user rejected the short-bearded soft-hat
wizard and ordinary-human-proportioned companions. Retain classical fantasy
archetypes: pointed hat, long beard/robe and wooden staff; short stocky travellers
with curls, shorts and large hairy bare feet. Use original identities, names,
faces and clothing details without film-actor likenesses or specific film
costume combinations. Originality must not erase the requested archetype.
The creature needs strong value/silhouette contrast against purple-grey volcanic
rock and orange lava: broad pale bone-grey masses and dark structural divisions,
reviewed on real backgrounds at phone size, not just transparent masters.

The user explicitly superseded both the old named-character requirement and
an interim “soften film appearance but retain book identities” proposal.

| Old association | Confirmed direction |
| --- | --- |
| Gandalf | Original friendly elder grey-robed wizard who casts/gives cloak and brush, with redesigned face, beard, hat, robe, staff, name, dialogue and history |
| Frodo / Sam / Hobbits | Two original short village travellers with distinct hair, clothing, props and personalities; no original character names or Hobbit species label in new formal text |
| Gollum | Original cave creature with distinct face/proportions/skin/movement; retain low posture, climbing/leaping/pursuit and comparable scale without copying the full film design |
| Hobbiton film set | Original pastoral village: grass-roof homes, round doors, gardens, mill and feast, recomposed rather than claiming a set recreation |
| Mordor / Middle-earth labels | Original volcanic realm with ash, lava, obsidian bridges/ruins and original geography, symbols and landmarks |
| Named wizard sends player to named realm to rescue named characters | Original wizard commissions a round-door journey to rescue two stranded companions, celebrate at home and receive a brush; retain helping/return themes |

- Adopted names: Orren, Brin, Tavi, Willowmead and Cinder Reach. Production records
  hold palette/masters; user art acceptance remains separate.
- Renaming alone is insufficient if face, costume, staff and silhouette still
  copy a film design. Prompts/references follow the same original direction.
- Audit titles, summaries, guides, subtitles, hints, atlases, exports and release
  notes. Preserve or explicitly migrate internal legacy IDs needed for saves.
- Retain truthful source/use records for old concepts, marked superseded. New
  runtime assets must not reference old film-like art under misleading filenames.
- This reduces direct associations; it does not claim licensing, legal review
  or guaranteed absence of risk. Formal release scope needs its own review.

### World objects

- Keep red veins readable in dark obsidian bridges; controls/supports must not
  vanish into scenery.
- Distinguish safe cooled-lava slabs from deadly lava/vents using silhouette,
  motion and state, not colour alone.
- Audit both lamps and exits when replacing vertical goal lines; different
  functions must not all become ambiguous glowing objects.

## 5. Selected mechanisms M01–M08

The user selected **all eight** on 2026-10-01. These were implementation targets;
precise durations, speeds, parameters and map splits required playable slices.

| ID / region | Action and visible result | Reuse / new work | Acceptance |
| --- | --- | --- | --- |
| M01 — village sluice/float | Tilt at controls to raise water and the timber float, then cross stream | Reuse tilt/calibration/platform carrying/collision; add water/float coupling, not a bridge-image swap | Consistent level/platform, stable boarding, safe initial footing/landing, no runaway motion after pause/input loss |
| M02 — orchard deliveries | Jump rolling barrels, time cart gaps, cross low fences/channels; no sensor | Reuse movement, collision, periodic behaviour; add village props/routes | Explain entry points, teach separately then combine; not empty length or decorative traffic |
| M03 — cloak thermal/glide | Jump into updraft, hold Jump to open, rise, glide slowly outside, release to fall, reset on landing | Reuse movement/jump/collision/external forces/lifecycle; add cloak state, lift/descent limits and side animation | Gift required; real trajectory change, matching pose, no infinite rise, retries and old movement preserved |
| M04 — plug / pressure transfer | Step on weight to seal one vent; linked vent warns before releasing diverted pressure | Reuse flame phases/timing/collision; add explicit links/switch | Plug, connection and hazard agree; warning and traversable timing window |
| M05 — lava tide | Wait on outer banks, cross three level islands promptly; highest lava reaches footholds | Reuse deterministic hazard/recovery; add liquid-level damage/presentation | Visible warning/level/damage agree; safe outer banks, unsafe peak islands, arrival-phase coverage; teach alone before combining |
| M06 — basalt falls | Dust/landing warning precedes falling rock; use stable shelters/gaps | Reuse 5-2 rock/snowball warning/fall; volcanic art/new placements | Warning before damage, full motion/collision; chase combinations leave reachable safe landings |
| M07 — companion counterweights | Both companions stand on weights while player operates third control; lock route, then companions cross | Reuse switch/bridge/platform/choreography; bounded cooperation state, no general escort AI | Both visibly contribute, no deadlock when one leaves; retain final player-controlled reverse closure |
| M08 — echo lure | Short voice/clap at listening point causes an echo behind; creature visibly turns, buying time | Reuse microphone onset, pursuit route/timing; add investigation target and resume state | Continuous route, finite effect/no free permanent lock, teach before hazards, visual feedback with effects muted |

### M03 controls and slide reuse

`receive cloak → jump into thermal → hold Jump to unfold → rise → glide outside
thermal → release to fold or land to exit`

- Reuse Jump; retain normal ground jump/variable height. No new glide button or
  tilt-to-open default.
- Require the cloak and this stage's allowed airborne thermal/glide encounter.
  Lift acts only inside the thermal, while the established glide can continue
  outside instead of abruptly reverting at its edge.
- Folding restores gravity; landing restores ordinary movement. No extra air
  jump, infinite climb or stacking lift by repeated toggling. Test rise/fall
  speed and reopening rules in the slice.
- Sliding retains normal gravity and mainly changes speed/body height; copying
  it directly would make a fast long jump. Reuse framework, region gating and
  exit/recovery lessons but create an independent cloak airborne state.
- `PlayerMovementController` already exposes vertical external force; use it
  while retaining shared collision, landing and hazard handling.
- Provide side-view unfold, supported, glide, fold and landing assets preserving
  C01-C identity; no frontal locomotion frames.
- Preserve 5-1 sliding, 5-2 movement and other-stage parameters; explicitly gate
  glide and regress old behaviour.

### M08 default and full-stage arrangement

- **Later user decision: sound only, no button.** Reuse short-sound/clap detection
  with safe-entry calibration. Send echo to the bank behind, then continuous
  creature investigation/return. Remove touch button and E shortcut. If the
  microphone is unavailable, explain/pause/offer permission rather than silently
  restoring a button.
- Teach M01/M02 before cloak, M03 after gift and M04–M06 before pursuit, then
  combine appropriate encounters.
- M07/M08 belong to assistance/pursuit; no early creature in the causeway.
- Spread mechanisms across the route rather than simultaneously demanding water,
  gliding, lure and precise aiming. Stationary actions need safe readable spots;
  pursuit tests learned movement and quick decisions.
- Shared M07/final-bridge foundations must retain explicit lower → three across
  → reverse-close → safe thanks.
- The brush remains an ending gift, never a prerequisite for earlier puzzles.

## 6. Historical source comparison before revisions

These observations explain the old feedback. Linked files now reflect later
source; the table is neither a current implementation description nor device
reproduction evidence.

| Observation at baseline | Source | Implication |
| --- | --- | --- |
| Seven regions started at commission/door, without a distinct village challenge | [Stage manifest](../apps/mobile/assets/levels/round-door-journey.stage.json) | Add route, resources/order and resume identity, not just a title. |
| Four `walk` frames plus separate `front-*` story poses | [RoundDoorScene](../apps/mobile/lib/gameplay/round_door/round_door_scene.dart) | Inspect actual art/mapping before blaming a frame index. |
| `_reveal` drew an enlarged right-side frontal figure; commission used ordinary framing | [RoundDoorScene](../apps/mobile/lib/gameplay/round_door/round_door_scene.dart) | Replace the separate card with composed performance framing. |
| Vent fixed at 50 × 23; flame clipped to damage rectangle | [RoundDoorScene](../apps/mobile/lib/gameplay/round_door/round_door_scene.dart) | Audit source dimensions/anchors and align visible/damage extents. |
| Checkpoints were lamps, some goals vertical lines/arrows | [RoundDoorScene](../apps/mobile/lib/gameplay/round_door/round_door_scene.dart) | Feedback involved both checkpoint and regional-exit art. |
| Round-door crumble used one slab/fade/drawn cracks; alpine selected six frames | [RoundDoorScene](../apps/mobile/lib/gameplay/round_door/round_door_scene.dart), [AlpineScene](../apps/mobile/lib/gameplay/alpine/alpine_scene.dart) | Share progress with dedicated cooled-lava frames. |
| `causeway` drew `gollum-watch`; pursuit ran only in `pursuit` | [Scene](../apps/mobile/lib/gameplay/round_door/round_door_scene.dart), [Run](../apps/mobile/lib/gameplay/round_door/round_door_run.dart) | Remove early watcher and reorder chase/rescue/story triggers. |
| Pursuer speed 148 versus player 192; pursuer waited at active vents | Historical `gollum_pursuit.dart` (since replaced), [GameTuning](../apps/mobile/lib/gameplay/movement/game_tuning.dart) | Tune route/stops/mechanism time together; one speed ratio is not difficulty acceptance. |
| Menu shown for `run.paused` or `controller.busy`; configuration paused/resumed while saving had separate state | [Page](../apps/mobile/lib/gameplay/round_door/round_door_page.dart), [Controller](../apps/mobile/lib/gameplay/round_door/round_door_controller.dart) | Investigate internal freeze/persistence/user pause separately; do not assume every save pauses before reproducing. |
| Traveller drawn before table in feast | [Scene](../apps/mobile/lib/gameplay/round_door/round_door_scene.dart) | Foreground walking needs different layering; also audit chair/seat anchors. |

## 7. Earlier guides and reuse boundaries

This feedback superseded named franchise identities, distant causeway watcher,
pursuit only after assistance, separate right-side full figures, and the old
scope limiting new mechanisms to flames/pursuer. The guide was updated; old
versions remain in Git. Automated and device acceptance remain distinct.

[ADR 0005](adr/0005-round-door-shared-runtime.md) records seven regions, original
pursuer, explicit bridge reversal and selected mechanisms. Deterministic shared
runtime, appearance-only themes, stable recovery and preservation of older
stages remain. Glide needs an explicit gameplay region/state, not a theme
switch. Web editor availability requires a separate decision.

Reuse `LevelSimulation`, bridges/light bridges, breakup progress,
`GouacheAssets`, `GouacheTerrain`, sensor capture, input aggregation, paper menus
and campaign saves. 5-2 choreography/breakup are references, not permission to
refactor 5-1/5-2 in this work.

## 8. Recorded implementation checks and remaining acceptance

Checked boxes mean code, deterministic-input or actual painter review at the
recorded revision, not user art acceptance or a complete physical playthrough.
Exact commands/results are in the [revision log](SWAYBOUND_CHAPTER_5_LEVEL_3_REVISION_LOG.md).

- [x] M01/M02 playable teaching, carrying, old platform semantics, hazards, pause/recovery.
- [x] M03 lift cap, continued glide, release/landing reset, disabled without cloak; old movement checks.
- [x] M04 full warnings, M05 damage/four arrival phases, M06 warning/collision/retry.
- [x] M07 real counterweights, M08 sound-only continuous turn, no button/shortcut; final crossing/closure/thanks.
- [x] Village precedes door; uncloaked state and gift timing correct.
- [x] Both side-view movement sets, cloak/brush/thanks close-ups, seating/table-front walking/slender brush reviewed through the painter.
- [x] R16 supported house, shelter, lantern ropes and checkpoint lights restored using actual regional asset sets.
- [x] Orren, Brin, Tavi, creature, original places and formal text aligned; historical sources truthfully archived.
- [x] Full flames, checkpoint/exits, obsidian/light-bridge controls and six-frame rocks checked visually/in runtime.
- [x] Full deterministic traversal passed, including pursuit start delays of 0 / 0.25 / 0.5 / 0.75 / 1 s; long waits lose. This does not make every wait/action safe.
- [x] Explicit pause, background, save failure, retry, regional recovery, story skip and stale hashes covered; other completion records preserved.
- [x] Automatic transitions do not open Take a breath; explicit pause outranks pending asynchronous transitions.
- [x] Full Mobile/root Web/API/contracts checks and analysis passed at the recorded revision; see log.
- [x] Signed Profile build installed on iPhone, with matching level/foreground-house/sluice resources.
- [x] R17–R23, R24–R30 and R31–R36 Profile packages installed and automatically launched; this proves process launch only.
- [ ] New browser interaction acceptance: prior access was denied and not retried/bypassed; inspection mode lacks real microphone input for sound-only echo.
- [ ] User physical movement/tilt, pursuit difficulty, scale, gouache/brush/foreground review; sustained frames, audio mixing and interruption recovery.

## 9. References

- [Historical 5-3 guide / current 5-4 pointer](SWAYBOUND_CHAPTER_5_LEVEL_3_GUIDE.md)
- [Implementation and earlier checks](SWAYBOUND_CHAPTER_5_LEVEL_3_IMPLEMENTATION.md)
- [5-2 performances, bridges and crumbling rocks](SWAYBOUND_CHAPTER_5_LEVEL_2_GUIDE.md)
- [Chapter 5 reuse report](SWAYBOUND_CHAPTER_5_REUSE_REPORT.md)
- [Sensor interaction contract](SWAYBOUND_SENSOR_INTERACTION.md)
- [Slide regions and movement](../apps/mobile/lib/gameplay/glowworm/cavern_mechanics.dart)
- [Shared movement / vertical force](../apps/mobile/lib/gameplay/movement/player_movement_controller.dart)
