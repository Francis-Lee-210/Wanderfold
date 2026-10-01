# Chapter 5-3 playtest revision log

Date: 2026-10-01. Branch: `feat/66-hobbiton-mordor-journey-stage-5-3`.

The [approved feedback](SWAYBOUND_CHAPTER_5_LEVEL_3_PLAYTEST_FEEDBACK.md) remains the acceptance checklist. This log distinguishes checked implementation milestones from unfinished work. Local commits are permitted at useful rollback boundaries; no push, pull request or merge is authorized.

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
