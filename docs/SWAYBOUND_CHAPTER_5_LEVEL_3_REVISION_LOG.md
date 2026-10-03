# Chapter 5-3 playtest revision log

Date: 2026-10-01. Branch: `feat/66-hobbiton-mordor-journey-stage-5-3`.

The [approved feedback](SWAYBOUND_CHAPTER_5_LEVEL_3_PLAYTEST_FEEDBACK.md) remains the acceptance checklist. This log distinguishes checked implementation milestones from unfinished work. The original milestones allowed local commits only. The user's later delivery instructions authorize pushing the feature branch to PR #88 and integrating main into it; merging the PR into main remains outside this task. Historical milestone restrictions below describe their original delivery scope.

Local rollback point: `f43798f`.

## Milestone A: artwork, scene presentation and uninterrupted transitions

The runtime now uses Orren, a warm, long-bearded grey-robed mentor; Brin and Tavi, two original short, curly-haired, barefoot travellers; and a pale mineral-backed cave animal. Their identities, costume details and dialogue are original. The user explicitly retained the literary high-fantasy silhouette and halfling characteristics after rejecting the first redesign. Chapter 5-1/5-2 production atlases were used as style references for the broad, opaque gouache treatment. This is an art direction record, not a legal clearance claim.

Generated source pixels and exact prompts are preserved. Rejected drafts and superseded film-character atlases remain historical production records and are excluded from runtime exports. The volcanic background is retained as a generic gouache volcanic landscape; its legacy master ID remains in provenance. The new village backgrounds have their own original layout and daytime/evening pair.

Implemented in this milestone:

- Profile-only cloaked walking, separate airborne cloak poses, a real chair-seated pose, and a slender pointed artist's paintbrush.
- Scene camera closeups for gifts and thanks; removed the duplicate right-side hero card. The feast hero walks in front of the table after standing.
- Pale cave-animal silhouette for contrast against purple-grey basalt and orange lava, at approximately traveller scale; removed the causeway cameo.
- Obsidian/red-vein bridge art, visible crank linkage, themed stone exits, checkpoint activation contrast and six painted collapse frames.
- Full flame ink fitted into its existing collision bounds without clipping the tip or root. No hazard enlargement is used to conceal the crop defect.
- Internal asset/input transitions freeze simulation using the controller's busy state without changing the player's pause state. Save failures remain visible in play. Explicit pause invalidates an unfinished activation, and background/resume remains paused until the player continues.
- New watermill, sluice, float, barrel and cart art is prepared for the next gameplay milestone; its presence is not evidence that M01/M02 are playable yet.

Checked commands (existing Flutter SDK `/Users/rione1/flutter`, Node 24.20.0):

| Command | Result |
| --- | --- |
| `python3 scripts/round-door/measure-art.py --check` | PASS: 30 byte-identical masters, alpha/anchors and references |
| `npm run check:round-door` | PASS: art, maps/campaign and audio |
| `SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter bash scripts/flutter-tool.sh analyze` | PASS: no issues |
| `SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter bash scripts/flutter-tool.sh test --no-pub test/round_door --reporter expanded` | PASS: 13 tests |
| `SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter bash scripts/flutter-tool.sh test --no-pub --reporter expanded` | PASS: 891 tests, 1 skipped |
| `SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter npm run check` | PASS: all art checks, lint, typecheck, tests and builds; Web 216, API 8, contracts 50 |
| `SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter ROUND_DOOR_CAPTURE_DIR=/tmp/round-door-feedback-art bash scripts/flutter-tool.sh test --no-pub test/round_door/scene_capture_test.dart --reporter expanded` | PASS; rerun after final camera/checkpoint presentation adjustment |
| `git diff --check` | PASS |

The new lifecycle regression holds an internal transition open, verifies no pause panel, verifies a visible failed-save message, pauses during that transition, then checks that background/resume cannot implicitly continue gameplay. Captures use the real game painter; capture fixtures select a scene time and are separate from normal-input traversal tests. Device acceptance remains pending.

Local rollback point for Milestone B: `2548958`.

## Milestone B: playable watermill/orchard and restored feast foreground

- Added Willowmead before the threshold. Water level, sluice leaf and buoyant deck share one platform position; bank control opts into the existing elevator/transport engine. Existing levels still require ordinary boarding. Capturing tilt Y uses the existing native sensor session without microphone access.
- Added deterministic moving apple barrels and delivery carts, hedges, ditches and safe checkpoints. Storage-cellar mouths mark the delivery endpoints. Hazard views are also the damage bounds passed to the shared simulation, preserving death-before-checkpoint/goal ordering and a clear interval after retry.
- Added explicit bounded encounter metadata to the stage hash. The new stage revision rejects stale route saves rather than misreading changed section indices.
- Addressed the user's screenshot: restored a full foreground cottage/pergola behind the feast; ropes connect lanterns to its beam. Checkpoint lanterns now have a painted post, hook and stone base. Sources, exact prompts and unchanged generated masters are recorded, including the two new built-in image generation outputs.
- Pastoral scenery now covers scrolling village views. The costume stays bare throughout the new region and until the threshold gift.

Checks: `SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter bash scripts/flutter-tool.sh analyze` passed with no issues; `... test --no-pub test/round_door --reporter expanded` passed 18 tests; `... test --no-pub --reporter expanded` passed 896 tests with 1 existing skip. `npm run check:round-door` passed. After the additional storage/checkpoint artwork, `python3 scripts/round-door/measure-art.py` validated 32 masters, `node scripts/round-door/build-art.mjs` exported 19 native masters / 94 sprites, and the focused tests and painter capture were rerun. Shared-engine tests verify opt-in bank control, legacy boarding, pause/stale-input stop, neutral rearming, riding, checkpoint restoration and native motion-only capture. Complete normal-input traversal includes the new orchard, without position overrides or altered physics. Captures in `production/review/` include raised water, deliveries and both feast closeups. Physical-device testing is still pending.

Local rollback point for Milestone C: `7ee58e4`.

## Milestone C: volcanic traversal, linked pressure and environmental hazards

- M03: hold the existing Jump control while airborne in an authored thermal to unfold the cloak. Lift has a fixed ceiling; outside the thermal the same flight descends at a bounded speed. Release ends the flight until landing. Shared movement/collision still resolves the trajectory, and the hero uses dedicated profile poses.
- M04: a ground pressure plate temporarily seals one vent and redirects pressure into another. The other vent always starts with its full warning, and both restart into clear cycles when the seal expires. The stone lid, painted vent, linkage and flame damage read the same state.
- M05: deterministic lava tide with advance warning, rising and falling liquid bounds, a low road and permanently supported dry islands. The first refuge begins before the flood boundary. All four tested arrival offsets can traverse the high route with normal input.
- M06: volcanic rockfalls use the unchanged AlpineMechanics warning, falling body, damage and retry rules with basalt art and ground landing cues.
- Painted lava and water faces now match the gouache palette and brush treatment; the original generation sheet, prompt and references remain unchanged. The liquid texture transform follows the actual water/hazard surface.

Checks: focused `... test --no-pub test/round_door --reporter expanded` passed 28 tests; `... test --no-pub --reporter expanded` passed 906 tests with 1 existing skip. `... analyze` passed with no issues. `npm run check:round-door` passed. Normal-input traversal and four lava-arrival variants passed with zero deaths. Tests also cover thermal ceiling, release/rearm, no-cloak gating, pause, pressure warning/contact/unseal/reset, tide damage and dry refuges, and shared rockfall contact/retry. Real painter captures are in the production gallery. The built-in generation output is recorded in `sources.json`; this milestone does not claim new physical-device testing.

Local rollback point for Milestone D: `0f7f907`.

## Milestone D: cooperative rescue, echo pursuit and reverse crossing

- M07 waits for both actual companion counterweights before allowing the shared bridge to lock. The visible entry grate protects stationary calibration. Both friends then walk and hop along a finite authored route.
- The former standalone pursuit region is merged into the aid region. Faster pursuit (208 world units/s; traveller 192), hedges, gaps, a crumbling crossing, vents and shared rockfalls create pressure. No beast appears in the causeway or reappears after the raised final bridge.
- M08 is a context touch button / E action with no microphone. Each of three stones is consumed once per attempt. The animal approaches and climbs continuously onto a real one-way shelf, investigates for a bounded interval and resumes chasing. Visual echo rings work with audio muted.
- A second physical grate protects final bridge calibration, then releases. At the far bank, fresh neutral followed by left tilt releases the same shared bridge latch and reverses its fold. Protected bodies prevent raising through the traveller, a companion or the animal. The animal is stopped on the left bank from the start of raising.
- Mid-route, open far-bank, closed-before-thanks and completed-thanks states restore safely. Pause invalidates reverse input and requires fresh neutral. Forged completed-thanks marks with an unsecured bridge are rejected. Same-scene thanks has spaced characters and no overlapping gameplay label.
- Updated the authoritative GUIDE, original names, campaign copy and reuse report. The separate obsolete pursuit map is removed. Added a painted gate master; generation provenance remains byte-identical.

Checked: focused tests passed **33**; full Mobile tests passed **911**, with **1 existing skip**. The scene capture test was then strengthened and rerun against the controller's actual per-region asset sets (rather than loading every master), and all frames passed. Root `npm run check` passed: Web **216**, API **8**, contracts **50**, plus lint/typecheck/build and art checks. Master validation passed **34** unchanged originals. Exact commands are the same as milestones A–C; final build/device evidence follows below. Review captures show cooperation, actual echo detour, raising, grounded blocked animal, thanks and the restored cottage/lantern supports.

## Final handoff checks

Final checked commands, all executed from the repository root with Node 24.20.0 and Flutter 3.47.2:

| Command | Actual result |
| --- | --- |
| `python3 scripts/round-door/measure-art.py --check` | PASS: 34 byte-identical source masters and reference hashes |
| `SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter bash scripts/flutter-tool.sh test --no-pub test/round_door --reporter expanded` | PASS: 33 focused tests |
| `SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter bash scripts/flutter-tool.sh test --no-pub --reporter expanded` | PASS: 911 tests, 1 existing skip |
| `SWAYBOUND_SENSOR_CAPTURE=/tmp/round-door-rescue-review ROUND_DOOR_CAPTURE_DIR=/tmp/round-door-rescue-review SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter bash scripts/flutter-tool.sh test --no-pub test/round_door/scene_capture_test.dart --reporter expanded` | PASS after strengthening to actual per-region controller asset sets; 29 scene captures |
| `SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter bash scripts/flutter-tool.sh test --no-pub test/round_door/route_test.dart --reporter expanded` | PASS after broadening pursuit arrival offsets to 0 / 30 / 60 / 90 / 120 ticks; 3 tests including full normal-input traversal |
| `SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter bash scripts/flutter-tool.sh analyze` | PASS: no issues |
| `SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter npm run check` | PASS: art/level/audio checks, lint/typecheck/build, Web 216 / API 8 / contracts 50 tests |
| `SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter bash scripts/build-desktop-playtest.sh --test` | PASS on rerun: 38 Dart runtime checks; compiled JS bridge checks 21 V2 maps, 19 stations, 2 vehicles, cavern, 4 Alpine snapshots and all 7 current round-door maps. Initial smoke run exposed obsolete `hobbiton` / `pursuit` fixture names; the test now reads the stage manifest and asserts the current region order. |
| `SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter bash scripts/round-door/build-preview.sh` | PASS: rebuilt `apps/mobile/build/round-door-production-web`; temporary wrapper dependency resolution did not change repository lockfiles |
| `SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter bash scripts/flutter-tool.sh build ios --profile --no-pub --target lib/round_door_main.dart` | PASS: signed `Runner.app`, 310.5 MB |
| `xcrun devicectl device install app --device <paired-iPhone> apps/mobile/build/ios/iphoneos/Runner.app` | PASS: installed `nz.ac.auckland.cs734.swaybound` on RIO’s iPhone 16 Pro |
| `xcrun devicectl device process launch --device <paired-iPhone> --terminate-existing nz.ac.auckland.cs734.swaybound` | NOT VERIFIED RUNNING: iOS rejected launch because the phone was locked. Installation succeeded; the user can unlock and open Swaybound. |
| `git diff --check` | PASS |

The iOS and preview bundles were read back: the stage JSON, foreground cottage and rescue gate have identical SHA-256 bytes to the source files. No stale bundle is claimed as the revised build. The isolated target uses separate preview storage; old-route continuation is rejected explicitly without deleting normal journey records.

Browser interaction was **not completed**: the browser permission check rejected opening `http://127.0.0.1:8771/` because the user denied access. No alternate browser or indirect workaround was attempted. The old `review/browser-preview.png` is historical baseline evidence only. Current review images are actual painter renders, not screenshots of a newly verified browser session.

Still pending: opening/running on the unlocked phone, a complete human playthrough, native tilt comfort, chase difficulty, sustained frame timings, device interruption/audio behavior and the user's acceptance of the artwork. Installation and automated traversal do not establish those results. No push, pull request or merge.

## Milestone E: follow-up phone feedback R17–R23

The latest feedback supersedes the earlier dry-island lava route, button/E echoes and final protective grate. The user explicitly chose **voice/clap only, no echo button**.

- Watermill maximum water/deck height now matches the left bank (480). The right bank remains 64 units higher and is reachable by ordinary jumping; the painted deck is aligned with its support plane.
- The threshold portal and actual exit now occupy the far-right endpoint.
- Both lava banks and all three islands have their landing surface at 416. The high tide reaches that surface and causes contact damage; only the outer banks are safe waiting places. Normal-input tests wait for low tide and cross rather than indefinitely sheltering on an island.
- Hint/station/story changes retain one native capture/audio session for the region, eliminating their repeated asynchronous stop/start freeze. True region transitions, explicit pause/resume and microphone-active retries still cleanly release/restart resources. Retries flush queued native audio callbacks. Sustained physical-device frame timing is not claimed from these tests.
- M08 uses the existing calibrated short-sound detector. The incoming audio pulse is fresh, sequence-checked and consumed once. No touch or keyboard echo action remains. Initial quiet calibration holds the safe entry, denied microphone access pauses with sensor help, and playback is disabled while listening. The current browser inspection mode still has synthetic motion only; voice must be checked on the phone.
- Echo targets are on the previous banks, with continuously reversed animal movement and a finite listening delay. Rockfall positions are separated from echo markers. The final grate becomes a warning-first floor fire (1.2-second warning, 10-second burn) below a one-way upper shelf. Travellers use the upper route; the animal recoils along the lower route. The upper shelf is within the lowering crank's activation volume; both waiting companions have supported feet. Once it expires, the fire's label says to keep moving. The existing protected-body reverse bridge and checkpoint flow remain in use.
- Feast table, companions, wizard/seat and traveller now share the visible grass contact line. A smaller chair puts its seat under the traveller's seated hip. Walking/receiving stays in front of the table. Tightened the declared brush crop to exclude the neighboring cloak fragment; all 34 original image masters remain byte-identical.

Regression additions cover region-stable native sessions, denied microphone access, raw sensor-feature calibration/onset through the controller, microphone retry teardown, stale post-pause sound rejection, backward echo continuity, bounded warning/burn/expiry, lower animal versus upper companions, equal-height banks/islands and lethal peak-tide contact. Existing complete route, five chase arrival variants, four lava arrival offsets, bridge reversal and save/restore tests remain.

Milestone E checks (Node 24.20.0, Flutter 3.47.2):

| Command | Actual result |
| --- | --- |
| `python3 scripts/round-door/measure-art.py --check` | PASS: 34 unchanged source masters and references |
| `SWAYBOUND_SENSOR_CAPTURE=/tmp/round-door-followup ROUND_DOOR_CAPTURE_DIR=/tmp/round-door-followup SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter bash scripts/flutter-tool.sh test --no-pub test/round_door --reporter expanded` | PASS: 37 focused tests; 32 real per-region painter captures with fonts |
| `SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter bash scripts/flutter-tool.sh test --no-pub test/round_door/capture_test.dart --reporter expanded` | PASS: 3 tests, including the added microphone retry flush assertion |
| `SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter bash scripts/flutter-tool.sh analyze` | PASS: no issues |
| `SWAYBOUND_SENSOR_CAPTURE=/tmp/round-door-followup ROUND_DOOR_CAPTURE_DIR=/tmp/round-door-followup SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter bash scripts/flutter-tool.sh test --no-pub --reporter expanded` | PASS on final source: 915 tests, 1 existing skip; refreshed all 32 round-door captures |
| `PATH=/Users/rione1/.nvm/versions/node/v24.20.0/bin:$PATH SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter npm run check` | PASS: art/level/audio checks, lint/typecheck/build, Web 216 / API 8 / contracts 50 |
| `SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter bash scripts/build-desktop-playtest.sh --test` | PASS: 38 Dart runtime checks; compiled JS bridge, cavern, four Alpine and seven revised round-door maps |
| `git diff --check` | PASS |

The initial sandboxed Flutter/root-build attempts could not write the external SDK cache; the authorized escalated checks above completed successfully. No repository dependency or toolchain upgrade was made. Physical voice sensitivity, motion comfort and sustained frame timing remain device acceptance, not inferred from fake sensor readings or these captures.

Local rollback point for Milestone E: `6182633` (`fix(round-door): address follow-up traversal and scene feedback`).

### Follow-up build and iPhone handoff

- `SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter bash scripts/round-door/build-preview.sh`: PASS. The rebuilt preview stage bytes match the current source. Browser interaction was not retried after the prior access denial.
- `SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter bash scripts/flutter-tool.sh build ios --profile --no-pub --target lib/round_door_main.dart`: PASS, signed `Runner.app` (310.6 MB).
- Read back the iOS bundle: stage JSON, companions map, art manifest and foreground cottage match source SHA-256 bytes.
- `xcrun devicectl device install app --device <paired-iPhone> apps/mobile/build/ios/iphoneos/Runner.app`: PASS on RIO’s iPhone 16 Pro.
- `xcrun devicectl device process launch --device <paired-iPhone> --terminate-existing nz.ac.auckland.cs734.swaybound`: PASS, application launched. This supersedes the earlier locked-phone launch failure; it does not establish a completed human playthrough.

Branch remains `feat/66-hobbiton-mordor-journey-stage-5-3`. No push, PR or merge. Remaining human checks: short-sound sensitivity, hint-change smoothness on the phone, timed lava crossing, chase/bridge margin and acceptance of grounded feast/brush art.

## Milestone F: R24–R30 input, timing and final-door handoff

- Corrected the floating-cloak crop to exclude boots from the preceding row and retain the complete right edge. Added four isolated C01-C brush poses: admire, lift, hold overhead and lower. Original generation outputs are preserved, including the rejected overlapping draft; only the selected atlas is exported. Fixed body anchors prevent the lifted brush from shrinking the actor. No source pixel processing.
- Lava remains low until the first grounded landing on the first island; it then rises immediately, reaching island height in about 3.5 seconds. Pausing freezes the clock; retry clears the trigger. Four arrival offsets still traverse successfully, while stopping on an island is lethal.
- Extracted the existing headlamp’s fresh, sequence-checked sound consumer into `SoundPulseTrigger`, reused by both the headlamp and echoes. Capture/noise-floor/onset detection remain shared. Removed animal-position gates that silently rejected valid nearby voice input. A stone rings immediately; an animal behind its source approaches and then reverses continuously. There remains no echo button or keyboard shortcut. Runtime microphone loss now pauses with an explicit error.
- Widened the far-bank crank area to 128 units; neutral tolerance is ±200 for 22 ticks, left hold begins at −450 and tolerates drift to −350 for 30 ticks. A visible preparation/hold bar and short sample-gap tolerance improve feedback. Pause/departure/sustained loss still require rearming; protected-body checks still prevent unsafe closure. The ordinary checkpoint codec saves its central marker via an explicit bounded reach, with zero reach as the shared default.
- Moved the final bridge 128 units right, placed fire before the upper shelf, and left 160 units of ground between the shelf end and the lowering station. Companion hops finish on supported ground even if the hero stops. The lower animal recoils without stepping back into the preceding gap.
- Thanks-scene facing follows the actual scripted displacement. Painter captures exercise both movement directions with deliberately opposite last-input facing.
- The brush celebration remains in the closeup, then returns control at an authored safe checkpoint. The brush stays visible. Walking into the final round door completes the stage; ending or skipping the feast alone does not. Post-gift saves restore the brush and reject a forged pre-gift completion mark. Updated ADR 0005 and the guide to reflect the user’s changed completion rule.

Checks (Node 24.20.0, Flutter 3.47.2; no toolchain/dependency updates):

| Command | Actual result |
| --- | --- |
| `python3 scripts/round-door/measure-art.py --check` | PASS: 36 byte-identical generation masters and references |
| `node scripts/round-door/build-art.mjs --check` | PASS: 22 native masters / 102 sprites; 7 Web masters / 38 sprites |
| `node scripts/round-door/build-level.mjs --check` | PASS: seven regions, two workshop examples and campaign entry |
| `SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter bash scripts/flutter-tool.sh analyze` | PASS on final source, no issues |
| `SWAYBOUND_SENSOR_CAPTURE=/tmp/round-door-final-revision ROUND_DOOR_CAPTURE_DIR=/tmp/round-door-final-revision SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter bash scripts/flutter-tool.sh test --no-pub --reporter expanded` | PASS: 919 tests, 1 existing skip |
| `SWAYBOUND_SENSOR_CAPTURE=/tmp/round-door-final-revision ROUND_DOOR_CAPTURE_DIR=/tmp/round-door-final-revision SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter bash scripts/flutter-tool.sh test --no-pub test/round_door --reporter expanded` | PASS on final source after small painter/follower-hop polish: 41 tests, 38 real per-region painter captures |
| `PATH=/Users/rione1/.nvm/versions/node/v24.20.0/bin:$PATH SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter npm run check` | PASS: Web 216 / API 8 / contracts 50, lint, typecheck, builds and generated asset checks |
| `SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter bash scripts/build-desktop-playtest.sh --test` | PASS: 38 runtime checks and compiled JavaScript smoke coverage, including old cavern/Alpine and seven round-door maps |
| `git diff --check` | PASS |

The first focused run exposed the old narrow checkpoint capture behind the enlarged crank. The corrected explicit reach is now covered by restore/closure tests; ordinary zero-reach semantics are also checked. Dart style diagnostics were fixed before the successful final analysis. No failing check was waived.

`review/` contains refreshed production painter evidence. Raw fake-device features test initial calibration and multiple onsets through the native adapter; they do not establish physical microphone sensitivity. Browser interaction remains unverified after the prior access denial; no retry or workaround. Device build/install evidence follows separately. No push, PR or merge.

### Milestone F build and iPhone handoff

Local implementation rollback point: `4671228` (`fix(round-door): refine sound rescue and final brush handoff`).

- `SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter bash scripts/round-door/build-preview.sh`: PASS. Read-back checks confirm the stage, companions/feast maps, art manifest and selected brush atlas match source bytes. Browser interaction was not retried.
- `SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter bash scripts/flutter-tool.sh build ios --profile --no-pub --target lib/round_door_main.dart`: PASS, signed `Runner.app` (312.6 MB).
- Read-back of `Runner.app/Frameworks/App.framework/flutter_assets`: stage, companions map, feast map, art manifest and `hero-brush-raise-v2.png` all match the source byte-for-byte.
- `xcrun devicectl --timeout 60 device install app --device <paired-iPhone> apps/mobile/build/ios/iphoneos/Runner.app`: PASS on RIO’s iPhone 16 Pro.
- `xcrun devicectl --timeout 45 device process launch --device <paired-iPhone> --terminate-existing nz.ac.auckland.cs734.swaybound`: PASS; the installed app launched successfully.

The changed stage content hash rejects older 5-3 preview resumes with a restart notice; the separate preview storage leaves normal campaign records intact. Installation and launch are verified, not a physical playthrough. Please validate short voice/clap sensitivity, left-tilt comfort, first-island timing, rescue margin and the overhead brush/final-door sequence on the phone. Branch remains `feat/66-hobbiton-mordor-journey-stage-5-3`; no push, PR or merge.

## Milestone G: R31–R36 route spacing, upward wind and proportional feast

- Extended the continuous orchard from 72 to 108 cells and the rescue from 128 to 176. Cellar/cart paths now span 680/992 units; four 128–160-unit one-way refuges give room to wait above moving deliveries. Rescue echoes, rockfalls, vents, gaps and the final fire/cranks are spread along the longer route. Echoes remain voice-only, and chase speed remains 208 against player speed 192.
- Reused the existing bounded official 5-1 validator through an explicit asset-checked 5-3 factory in Dart/TypeScript. Public/editor limits remain 128×64; a submitted flag or theme cannot widen them. Added rejection coverage and preserved the old official entry point. ADR 0005 and the reuse report record the scope change; 5-1/5-2 maps and art are untouched.
- Four consecutive causeway slabs and three rescue slabs share existing independently timed cavern cracking and six basalt frames, with 650 ms warning each. Running crosses successfully; waiting loses support.
- Removed floating lava dots. Fine irregular surface strips now drive both the painted clipping edge and damage, with crests capped at the previous high-water line. The crest spacing keeps every flooded 20-unit-wide stance unsafe. First-island activation and arrival-delay crossings remain covered.
- Replaced the rejected smoke-like updraft with four mint/white gouache wind sprites, animated as nine sparse independent upward particles. Gentle lateral drift and fades use the existing stage clock; reduced motion holds them still. The lift volume/physics is unchanged. The smoke atlas remains archived, excluded from runtime.
- Remade the feast table at a naturally low, wide ratio, kept source proportions in the painter, and grounded its feet at y=490 with the actors. The tall first replacement was rejected during actual painter review because it obscured the companions; the selected low table leaves their faces and serving/toast poses visible. Generation originals and prompts remain preserved without pixel changes.

Verified commands (Node 24.20.0 / Flutter 3.47.2):

| Command | Actual result |
| --- | --- |
| `python3 scripts/round-door/measure-art.py --check` | PASS: 40 preserved generation masters, prompt/reference hashes |
| `node scripts/round-door/build-art.mjs --check` | PASS: 24 native masters / 106 sprites; 7 Web masters / 38 sprites |
| `node scripts/round-door/build-level.mjs --check` | PASS: seven regions, two workshop maps and campaign hash |
| `SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter bash scripts/flutter-tool.sh analyze` | PASS: no issues |
| `SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter SWAYBOUND_SENSOR_CAPTURE=/tmp/round-door-spacing-review ROUND_DOOR_CAPTURE_DIR=/tmp/round-door-spacing-review bash scripts/flutter-tool.sh test --no-pub --reporter expanded` | PASS: 924 tests, 1 existing skip; includes 46 round-door checks and 42 real painter frames |
| `PATH=/Users/rione1/.nvm/versions/node/v24.20.0/bin:$PATH SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter npm run check` | PASS: Web 216, API 8, contracts 51; lint, typecheck, builds and generated checks. Final table export was rechecked afterward. |
| `SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter bash scripts/build-desktop-playtest.sh --test` | PASS: 38 runtime checks plus compiled JavaScript smoke, old cavern/Alpine regressions, bounded round-door maps and rejection of the official long map by the public bridge |
| `git diff --check` | PASS |

Updated hard-coded sensor/fire capture positions for the longer authored route. The first regression run exposed stale coordinates and the former 128-cell assumption; those fixtures now read course metadata. A new parser test initially expected the wrong exception type and now checks `LevelFormatException`. Static-analysis style feedback was corrected. Painter review also caught a paused crumble screenshot fixture; it now advances the real world and asserts partial/complete collapse. The final `SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter SWAYBOUND_SENSOR_CAPTURE=/tmp/round-door-spacing-review ROUND_DOOR_CAPTURE_DIR=/tmp/round-door-spacing-review bash scripts/flutter-tool.sh test --no-pub test/round_door --reporter expanded` passed all 46 checks and refreshed 42 frames after that fixture correction. No failing check was waived.

`production/review/` contains refreshed 42-frame painter evidence. Manual inspection covered upward wind on dark terrain, irregular lava, both refuge lanes, consecutive crumble phases, the separated fire/crank approach, closing bridge, and the low grounded table. Browser interaction remains unverified after the earlier access denial; no retry or workaround. Synthetic traversal and fake microphone samples do not establish physical microphone sensitivity or handheld tilt feel. Device delivery is recorded separately below. No push, PR or merge.


Milestone G delivery checks:

- `SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter bash scripts/round-door/build-preview.sh`: PASS; isolated preview rebuilt. Selected maps, manifest, wind and table assets match source bytes.
- `SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter bash scripts/flutter-tool.sh build ios --profile --no-pub --target lib/round_door_main.dart`: PASS; signed 313.9 MB Runner.app. The preview entry point retains isolated saves; existing campaign progression is not cleared. Layout hashes change, so old 5-3 in-progress checkpoints do not resume against different terrain.
- `xcrun devicectl --timeout 60 device install app --device <paired-iPhone> apps/mobile/build/ios/iphoneos/Runner.app`: PASS; installed the new build on the paired iPhone. Bundled maps, manifest and selected wind/table images match repository bytes.
- `xcrun devicectl --timeout 45 device process launch --device <paired-iPhone> --terminate-existing nz.ac.auckland.cs734.swaybound`: PASS; installed application launched. This confirms process launch, not a complete human playthrough or device frame-time acceptance.

The branch remains `feat/66-hobbiton-mordor-journey-stage-5-3`. No push, PR or merge. The remaining acceptance is the user's actual phone playthrough: wind readability, refuge timing, extended pursuit pacing and the remade feast table.

## Milestone H: R37–R41 grounded scenery, held brush and fine upward wind

- Grounded all four orchard refuges with the existing `GouacheTerrain` soil/rock fill and grass edge. The rear terraces extend to the floor; barrels and carts render in the foreground lane and remain visible. Existing one-way collision and delivery timing are unchanged.
- Added a broad grassy mound and stone arch around the threshold's endpoint door. The mound meets the high bank; the same doorway still contains the exit trigger.
- Removed the right-side Listening chip. Each unused echo announces itself once on approach with a short original bell; the stone glows in the world. Effects/volume settings apply. The bell is preloaded before microphone capture, then reuses the recording route without restarting capture or changing context at a stone. A bounded onset/tail guard discards bell-generated pulses and delayed copies of those sequences. Fresh subsequent voice/claps still trigger M08; no button or keyboard shortcut was introduced.
- Replaced the separately offset brush with dedicated C01-C held-brush walk/jump/fall frames, shared by the post-gift closeup and controlled movement. Left-facing motion mirrors the whole hand/brush pose.
- Superseded the large painted gouache wind swashes at the user's request. Extracted the existing 5-2 fine wind/snow loop into `paintWindParticles`; 5-2 keeps its original density, trajectories, widths and shapes. 5-3 uses shorter, thinner upward particles with mild lateral drift and endpoint fades. Reduced motion uses fewer stationary particles. No cloak physics or thermal volume changes.
- Preserved both generated PNGs byte-for-byte, with exact prompts/references and body/crop metadata. The rejected `updraft-wind-v2` remains an archived production original, excluded from runtime. Current pack: **42** preserved masters; **25 / 109** native masters/sprites; **7 / 38** generic Web masters/sprites. No maps, content hashes, saved stage identity or dependencies changed.

Verification (2026-10-01):

| Exact command from repository root | Result |
| --- | --- |
| `python3 scripts/round-door/measure-art.py` | PASS: 42 unchanged masters and reference hashes; metadata only. |
| `node scripts/round-door/build-art.mjs` | PASS: generated reproducible native/Web manifests and unchanged source PNG copies. |
| `SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter bash scripts/flutter-tool.sh analyze` | PASS: no issues after final import cleanup. |
| `SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter SWAYBOUND_SENSOR_CAPTURE=/tmp/round-door-h-review ROUND_DOOR_CAPTURE_DIR=/tmp/round-door-h-review bash scripts/flutter-tool.sh test --no-pub --reporter expanded` | PASS: 929 tests, 1 existing skip; 49 round-door painter captures. |
| `SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter bash scripts/flutter-tool.sh test --no-pub test/round_door --reporter expanded` | PASS: 51 tests after strengthening the cue test to use calibrated native-equivalent capture. |
| `PATH=/Users/rione1/.nvm/versions/node/v24.20.0/bin:$PATH SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter npm run check` | Art/audio/map checks, lint, typecheck and Web 216 / API 8 / contracts 51 tests passed. The build step encountered a sandbox denial writing Dart's telemetry file. |
| `PATH=/Users/rione1/.nvm/versions/node/v24.20.0/bin:$PATH SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter npm run build` | PASS when rerun with normal SDK/cache access; includes compiled Dart desktop runtime and Web/API/contracts builds. |
| `SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter bash scripts/flutter-tool.sh test --no-pub test/alpine --reporter expanded` | PASS: 33 tests after final import cleanup. |
| `git diff --check` | PASS. |

Focused coverage includes bell/mute configuration, preloaded-route reuse, cancellation of pending/queued playback on pause, non-blocking output failure, self-pulse and delayed-sequence rejection, subsequent voice activation, unchanged native session counts and the removed HUD overlay. Painter review covered ground contact with both deliveries directly in front of their refuges, the threshold mound/door, upward fine particles, all four closeup walk poses and held-brush left/jump/fall views. The production review directory contains the 49 current captures.

An initial focused run found a test trying to instantiate the native audio plugin; the capture fixture now injects the optional cue probe. Later import cleanup temporarily removed an Alpine terrain import; it was restored and static analysis plus the Alpine suite rerun. These failures were fixed before the milestone commit. Physical microphone/bell interaction, wind appearance in motion and the complete phone playthrough remain user acceptance checks; synthetic input and painter captures do not establish them. Browser interaction remains unverified after the earlier access denial; no retry or workaround was attempted. Device delivery is recorded separately below.

Milestone H local rollback point: **`5a2f520`**. Delivery preparation:

- `SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter bash scripts/round-door/build-preview.sh`: PASS; local author preview rebuilt.
- `SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter bash scripts/flutter-tool.sh build ios --profile --no-pub --target lib/round_door_main.dart`: PASS; signed **316.9 MB** iPhone Profile package.
- Byte comparison of 12 selected source files (all eight round-door level/stage files, manifest, new brush atlas, mound and bell) against both preview and iPhone asset bundles: PASS.
- The first install attempt could not locate the previously available paired phone. A fresh CoreDevice listing showed it as **unavailable**. The new build is ready; installation and launch are not yet confirmed. No browser interaction was attempted.

The branch remains `feat/66-hobbiton-mordor-journey-stage-5-3`; no push, PR or merge.


Milestone H device delivery follow-up (2026-10-01):

- The paired iPhone reconnected. Rechecked the app bundle identifier and all 12 selected asset/map files against current source: PASS.
- `xcrun devicectl --timeout 60 device install app --device <paired-iPhone> apps/mobile/build/ios/iphoneos/Runner.app`: PASS; installed the existing signed 316.9 MB Profile build containing implementation commit `5a2f520`.
- `xcrun devicectl --timeout 45 device process launch --device <paired-iPhone> --terminate-existing nz.ac.auckland.cs734.swaybound`: PASS; the installed application launched successfully.

This supersedes the disconnected-phone delivery status above. Installation and process launch are confirmed; the user's physical playthrough and visual/audio acceptance remain separate. No push, PR or merge.

## Milestone I: R42–R45 pressure plates, clear approaches and faster rockfalls

- Removed the single one-way tile above the final rescue fire mouth. The four-cell upper escape shelf and all fire/animal/bridge behavior remain; the player and companions still cross safely above the ground route.
- Generated `pressure-plate-v1` with the built-in image tool. The byte-identical master and exact prompt are tracked in the production pack. The two states show an inactive raised brass tread and a depressed tread with an amber indicator in the same basalt base. M04 and both NPC counterweights now share this atlas and `_pressurePlate`; artwork keeps its aspect ratio and its recessed base alignment. Existing pressure and occupancy rules remain authoritative.
- Extended the orchard from 108 to 124 cells, adding eight clear cells before each delivery lane. The first checkpoint remains at cell 28; the second approach checkpoint is now at cell 64. Painted lamps are over 190 world units clear of the cellar art on their right. Delivery spans remain 680/992 units, with the same periods and phases. Four grounded one-way refuges retain their lengths and relative lane positions.
- Increased all four authored 5-3 rockfall speeds from 260 to 300 (~15%), preserving the full 1400 ms warning, existing routes and shared safe-cycle bound. No 5-2 parameter or common hazard-engine changes.
- Regenerated the affected maps, stage and campaign hashes. Older 5-3 continuation snapshots follow the existing mismatch/restart flow; other campaign records remain unchanged. No dependency or public capability changes.

Checks (2026-10-01), run from repository root:

| Exact command | Result |
| --- | --- |
| `python3 scripts/round-door/measure-art.py` | PASS: 43 unchanged original PNGs and their reference hashes. |
| `node scripts/round-door/build-art.mjs` | PASS: 26 native masters / 111 sprites; 7 Web masters / 38 sprites. |
| `node scripts/round-door/build-level.mjs` | PASS: regenerated seven official regions, stage/campaign hashes; workshop examples unchanged. |
| `SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter SWAYBOUND_SENSOR_CAPTURE=/tmp/round-door-i-review ROUND_DOOR_CAPTURE_DIR=/tmp/round-door-i-review bash scripts/flutter-tool.sh test --no-pub test/round_door --reporter expanded` | PASS: 54 tests; 52 painter captures. |
| `SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter bash scripts/flutter-tool.sh analyze` | PASS: no issues. |
| `SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter bash scripts/flutter-tool.sh test --no-pub --reporter expanded` | PASS: 932 tests, 1 existing skip. |
| `PATH=/Users/rione1/.nvm/versions/node/v24.20.0/bin:$PATH SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter npm run check` | PASS: art/audio/map reproducibility, lint, typecheck, Web 216 / API 8 / contracts 51 tests and all production builds including compiled Dart desktop runtime. |
| `git diff --check` | PASS. |

New regression checks cover safe waiting at both independently spaced orchard checkpoints for longer than a delivery cycle, clear collision space above the final fire with the upper shelf retained, and all four falls retaining the full warning then travelling 300 units in one second. Complete ordinary-input route traversal, pursuit hesitation variants and existing lava/bridge/checkpoint scenarios all pass. Refreshed painter evidence shows both checkpoint approaches, raised/pressed plates, NPC reuse and the unobstructed fire. Actual phone feel and user artwork acceptance remain separate from these automated results.

The branch remains `feat/66-hobbiton-mordor-journey-stage-5-3`. No push, PR or merge. Preview/device delivery follows below.

Milestone I rollback point: **`cf271f1`**. Delivery completed on 2026-10-01:

- `SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter bash scripts/round-door/build-preview.sh`: PASS; preview updated.
- `SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter bash scripts/flutter-tool.sh build ios --profile --no-pub --target lib/round_door_main.dart`: PASS; signed **318.2 MB** Profile package.
- Byte comparison of 11 selected source files (new pressure-plate PNG, manifest, campaign and all eight round-door map/stage files) against both preview and iPhone bundles: PASS.
- `xcrun devicectl --timeout 60 device install app --device <paired-iPhone> apps/mobile/build/ios/iphoneos/Runner.app`: PASS.
- `xcrun devicectl --timeout 45 device process launch --device <paired-iPhone> --terminate-existing nz.ac.auckland.cs734.swaybound`: PASS.

Installation and application launch are verified. The user's real phone playthrough remains the acceptance check for plate visibility, checkpoint spacing and rockfall feel. No browser access retry, push, PR or merge.

## Milestone J: R46–R50 supported cellars, persistent thanks and the glide home

- Extended the orchard from 124 to 130 cells. Each exit cellar gains three cells of supporting ground, including a soil margin beyond its full 120-unit painted footprint. Ditches, later refuges, cart route and checkpoints move together; delivery spans/periods and the accepted checkpoint separation remain.
- Extended the rescue from 176 to 180 cells. The last flame now uses a vertical 32-by-64 region instead of the former flattened 64-by-32 region. The landing shelf moves right by one cell and down by one cell; a clear cell separates fire and shelf, with 256 units from the shelf end to the bridge activation. Ordinary player jumps and the companions' adjusted arc clear the entire damaging flame. The warning, finite burn, ground-only animal fear and reverse-bridge rules are reused.
- Added a shared thank-you endpoint calculation. Scene completion or a legal skip writes those endpoints into the companions' actual state and stops subsequent following. The existing scenic checkpoint mark restores the same arrangement after continuation, respawn or Return to rest. No new save codec.
- Extended the return from 48 to 64 cells. One broad thermal reuses `CloakGlide` and the fine upward particle painter. The lower bed has five existing flame vents and five groups of three standard `spikeUp` entities. Continuous Jump hold clears the full bed and lands close to the portal; releasing over the spikes causes a real death and resumes at the launch-bank lamp.
- Generated original `obsidian-portal-v1` and `volcanic-spikes-v1` with the built-in `image_gen.imagegen`, using the existing volcanic props and landscape as references. Both unmodified PNGs, exact prompts, alpha/crop measurements and reference hashes are preserved. The square carved portal follows the actual goal position and retains its source aspect ratio. Current pack: **45 preserved masters; 28 native masters / 113 sprites; 7 Web masters / 38 sprites**. Existing village and feast round doors remain.
- Updated the guide, approved feedback and review gallery. Regenerated map/stage/campaign hashes; old 5-3 snapshots use the existing content-mismatch restart flow. No changes to 5-1/5-2 maps, shared movement tuning, dependencies or public authoring capabilities.

Checks on 2026-10-01, from repository root:

| Exact command | Result |
| --- | --- |
| `python3 scripts/round-door/measure-art.py` | PASS: 45 unchanged source masters and prompt/reference hashes; metadata only. |
| `node scripts/round-door/build-art.mjs` | PASS: 28/113 native masters/sprites; 7/38 generic Web masters/sprites. |
| `node scripts/round-door/build-level.mjs` | PASS: seven official regions, stage/campaign hashes; workshop examples unchanged. |
| `SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter SWAYBOUND_SENSOR_CAPTURE=/tmp/round-door-j-review ROUND_DOOR_CAPTURE_DIR=/tmp/round-door-j-review bash scripts/flutter-tool.sh test --no-pub test/round_door --reporter expanded` | PASS: 59 focused tests and 60 painter captures. |
| `SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter bash scripts/flutter-tool.sh test --no-pub --reporter expanded` | PASS: 937 tests, 1 existing skip, including older chapter regressions. |
| `SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter ROUND_DOOR_CAPTURE_DIR=/tmp/round-door-j-review bash scripts/flutter-tool.sh test --no-pub test/round_door/scene_capture_test.dart --reporter expanded` | PASS: final capture-only refinement selects a real visible active vent during the flight, without setting its state; all 60 frames refreshed. |
| `SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter bash scripts/flutter-tool.sh analyze` | PASS: no issues, rerun after the final capture-only edit. |
| `PATH=/Users/rione1/.nvm/versions/node/v24.20.0/bin:$PATH SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter npm run check` | PASS: generated consistency checks, lint, typecheck, Web 216 / API 8 / contracts 51 tests, production builds and compiled Dart desktop runtime. |
| `git diff --check` | PASS. |

Initial checks caught an over-strict exact-pixel landing assertion (shared ground support allows a 0.5-unit probe) and a contracts fixture still expecting the old 176-cell rescue map. Both were corrected before the passing runs. The map generator also initially used an unsupported generic spike identifier; the final content uses the existing version-2 `spikeUp` component with its standard one-cell geometry. The normal-input complete journey, pursuit hesitation, three return-flight arrival phases, full companion fire-clearance arc, dangerous early release/retry, cellar support margins and completed/skipped/restored thank-you positions all pass. Painter inspection confirms the complete fire, grounded cellars, stable NPC endpoints, active lower vents, visible spike beds and grounded square portal.

Implementation is local to `feat/66-hobbiton-mordor-journey-stage-5-3`. No push, PR or merge. Phone feel and artwork acceptance remain the user's physical playtest; captures and synthetic input do not establish them. Preview and device delivery are recorded below when completed.

Milestone J rollback point: **`eacb8b8`**. Delivery completed on 2026-10-01:

- `SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter bash scripts/round-door/build-preview.sh`: PASS; isolated preview rebuilt.
- `SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter bash scripts/flutter-tool.sh build ios --profile --no-pub --target lib/round_door_main.dart`: PASS; signed **322.2 MB** Profile app.
- Byte comparison of 12 current source files (all eight round-door map/stage files, campaign, manifest and both new PNGs) against preview and iPhone bundles: PASS. The app bundle identifier was also verified.
- `xcrun devicectl --timeout 60 device install app --device <paired-iPhone> apps/mobile/build/ios/iphoneos/Runner.app`: PASS; installed on the paired iPhone 16 Pro.
- `xcrun devicectl --timeout 45 device process launch --device <paired-iPhone> --terminate-existing nz.ac.auckland.cs734.swaybound`: PASS; installed app launched.

Installation and launch are confirmed. The complete physical playthrough and acceptance of flame visibility, glide feel and new art remain the user's check. Browser access was not retried. No push, PR or merge.

## Milestone K: R51 flowing gouache water below the orchard ditches

Replaced the exposed lower background in both orchard jumping ditches with the existing painted water material. A shared `_water` painter scrolls adjacent mirrored copies horizontally, adds small moving highlights, and clips them to two overlapping low-amplitude waves. The surface stays between y=502 and y=508, below the banks. World-space phases avoid camera-relative swimming; terrain masks the stream beneath the banks. The watermill also uses this painter, with its original float-controlled level and crests below its bank-height ceiling. Pause freezes the simulation clock; reduced motion freezes the current and retains an irregular silhouette. No new image generation or changes to maps, collision, hazards, movement, assets, manifests, content hashes or checkpoint compatibility.

Checks on 2026-10-01 from repository root:

| Exact command | Result |
| --- | --- |
| `/Users/rione1/flutter/bin/dart format apps/mobile/lib/gameplay/round_door/round_door_scene.dart apps/mobile/test/round_door/scene_capture_test.dart` | PASS. |
| `SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter ROUND_DOOR_CAPTURE_DIR=/tmp/round-door-k-review bash scripts/flutter-tool.sh test --no-pub test/round_door/scene_capture_test.dart --reporter expanded` | PASS: 64 painter frames. The first standalone capture lacked production review fonts; the full run below regenerated those frames with fonts. |
| `SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter bash scripts/flutter-tool.sh analyze` | PASS: no issues. |
| `SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter SWAYBOUND_SENSOR_CAPTURE=/tmp/round-door-k-review ROUND_DOOR_CAPTURE_DIR=/tmp/round-door-k-review bash scripts/flutter-tool.sh test --no-pub --reporter expanded` | PASS: 937 tests, 1 existing skip; 64 stage frames with production review fonts. |
| `SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter bash scripts/round-door/build-preview.sh` | PASS: refreshed local preview. |
| `git diff --check` | PASS. |

Visual review covered both ditches at the shoreline, two times 0.75 seconds apart, reduced motion, and the raised watermill. Read-only pixel comparison in the first ditch's water rectangle found 6,693 changed pixels between the two times and zero changed pixels between reduced motion and the frozen initial time. Twelve orchard captures were refreshed; other stage captures remain from the prior milestone. Original generated pixels remain unmodified. Root Web/API/contracts checks were not rerun for this mobile-painter-only change; their last full result is Milestone J. Actual animation feel on the phone remains user acceptance.

Milestone K device delivery on 2026-10-01:

- `SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter bash scripts/flutter-tool.sh build ios --profile --no-pub --target lib/round_door_main.dart`: PASS; signed 322.2 MB Profile package.
- Compared all eight round-door map/stage files, campaign, art manifest and the reused water master with both preview and iPhone bundles: all 11 files match source bytes. No content hash or checkpoint migration is introduced.
- `xcrun devicectl --timeout 60 device install app --device <paired-iPhone> apps/mobile/build/ios/iphoneos/Runner.app`: PASS.
- `xcrun devicectl --timeout 45 device process launch --device <paired-iPhone> --terminate-existing nz.ac.auckland.cs734.swaybound`: PASS.

Installation and process launch are confirmed; the animation's physical phone appearance remains the user's acceptance. The branch stays `feat/66-hobbiton-mordor-journey-stage-5-3`. No browser-access retry, push, PR or merge.

## Milestone L — official campaign entry and shared UI (2026-10-01)

The user reported that 5-3 still behaved like a standalone inspection. The
campaign registration, unlock and persistence wiring were present, but all recent
device packages selected `lib/round_door_main.dart`. That entry omitted the main
navigation and used Flutter's default theme. Extracted the official app's exact
paper theme for reuse by both entry points; aligned the existing shared HUD,
thumb controls and paper menu actions with 5-1/5-2. Corrected the campaign guide
to explain 5-3's motion controls and voice-only echo interaction.

Extended Home → Chapter 5 widget coverage through 5-2 and 5-3, including unlock,
guide, settings, restart availability, return navigation and no inspection-only
actions. Added campaign checkpoint/gift/completion regression coverage and tested
ordinary/mirrored touch movement. All test unlocks remain in memory; real saves,
level hashes, artwork and numbering are unchanged.

Focused tests: 10 passed. Full Flutter suite: 938 passed, 1 existing skip.
Static analysis: no issues. Built the signed 325.3 MB iOS Profile app explicitly
from `lib/main.dart`, verified the generated target and ten packaged asset files.
This revision has not been installed on a phone. Exact commands, evidence limits
and five real-widget screenshots are recorded in
[the campaign/UI verification record](evidence/2026-10-01-round-door-campaign/README.md).
No main conflict resolution or remote update is included in this milestone.

## Milestone M — integrate main without losing the round-door stage (2026-10-01)

Integrate main `464efb4` into the existing feature branch based on `5dda6a7`.
Combine the ordinary resource budget, overview renderer and local-service checks
with the official round-door callers, artwork and stage checks. Regenerate the
shared catalogue/schema/fixtures. Correct stale diagnostic variables, old width
expectations (including the compiled desktop test), and the missing flame-vent
help topic. Update current budget documentation while retaining ADR 0006's
proposed status. Stage/map/art identities are unchanged by this integration.

Full checks: Web 353, API unit 8, contracts 63, local services 7, Flutter 947
(1 existing skip), API database integration 95; static analysis, generated assets,
production builds, 38 desktop-runtime checks and compiled bridge/large-map smoke
checks pass. Signed normal-entry iOS Profile build: 325.3 MB; not installed in
this milestone. See [exact commands and evidence limits](evidence/2026-10-01-round-door-main-integration/README.md).

The user authorized a normal feature-branch push to PR #88. No main push, history
rewriting or PR merge is part of this milestone. Fresh review and required CI
remain separate delivery gates.
