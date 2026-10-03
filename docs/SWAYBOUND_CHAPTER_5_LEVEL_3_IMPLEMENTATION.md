# Beyond the Round Door: step-two handoff

This document records the original `e5646e5` playtest baseline. The subsequent [approved feedback](SWAYBOUND_CHAPTER_5_LEVEL_3_PLAYTEST_FEEDBACK.md) supersedes its cast, route and presentation decisions. Current work and fresh validation are tracked in the [revision log](SWAYBOUND_CHAPTER_5_LEVEL_3_REVISION_LOG.md); historical test counts below are not evidence for the revision.

Date: 2026-10-01. Branch: `feat/66-hobbiton-mordor-journey-stage-5-3`. Step two implements the full stage; user/device acceptance is still step three.

## Delivered behavior

The normal `lib/main.dart` journey contains **5-3 · Beyond the Round Door** after 5-2, with ordinary completion-based unlocking. Seven bounded V2 regions cover Hobbiton, ash road, broken causeway, the companions’ passage, Gollum’s pursuit, the return door and the feast.

The selected C01-C traveller begins without a cloak. Gandalf approaches, requests help, conjures a floating cloak with animated magic, then the camera presents a four-second front reveal. The round door opens and normal movement resumes. The companions visibly cross only after the player latches their bridge. Gollum is about traveller scale (52-pixel traveller, 42-pixel hunched Gollum), follows an authored ground/jump path, and causes defeat by contact with his real hitbox. After sitting, serving and toasting at the return feast, Gandalf magically gives a gouache paintbrush, followed by a six-second front cloak/brush reveal. Only that finale, or a valid skip of it, completes the stage.

Fire is a shared deterministic Dart mechanism: clear mouth → nonlethal warning → damaging body → nonlethal cooling. Retries grant a clear interval; paused worlds freeze it. Folding bridges, the mirror bridge and crumbling ledges retain their existing simulation. No microphone mechanic is added.

Each gift/aid handoff occupies an authored checkpoint. Mid-scene saves restart safe choreography; completed handoffs preserve the cloak and latched aid bridge even if the preceding lantern was bypassed. Pursuit recovery restores a safe start instead of an imminent capture. Shared menus, keyboard/touch controls, preferences, input clearing, save-error retry and the two-slot campaign store are retained.

## Art and audio

[Production review gallery](../art/round-door-journey/production/index.html) shows actual game-painter renders. Fourteen original image-generation PNGs are retained, thirteen current masters supply 72 native sprites, and four generic masters supply 24 Web sprites. The archived Gollum v1 is not exported. Original pixels remain unchanged; manifests carry crop rectangles and measured feet/pivots. Exact prompts, source paths, reference hashes and measurement metadata are stored beside the masters.

Three original 12-second generated audio loops cover meadow, ash road and feast; existing shared cues cover movement, rest, failure, mechanism success and gift/completion feedback. Device listening and performance remain manual acceptance items.

## Reuse and workshop scope

The [Chapter 5 reuse report](SWAYBOUND_CHAPTER_5_REUSE_REPORT.md) distinguishes direct reuse from repeated orchestration glue. No 5-1/5-2 official map, art or native stage implementation was rewritten. [ADR 0005](adr/0005-round-door-shared-runtime.md) records the additive runtime boundary.

The workshop has pastoral and volcanic themes and two undoable horizontal examples. Theme changes preserve geometry and create no hazards or narrative actors. `flameVent` is an explicit editable component. Desktop playtest reads the same Dart fire phases/bounds as Mobile; changing away from the round-door theme retains a visible fire fallback. Named cast and official scenes are excluded from the Web pack. Public/API capability allowlists are unchanged.

## Review and launch

Normal app: **Play official levels → Chapter 5 → 5-3** after clearing 5-2. No existing campaign progress was fabricated or reset.

Isolated native inspection (debug/profile only; separate storage):

```sh
SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter bash scripts/flutter-tool.sh run --profile -t lib/round_door_main.dart
```

Browser inspection (equivalent tilt/rotation, session-only saves):

```sh
SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter bash scripts/round-door/build-preview.sh
python3 -m http.server 8771 --bind 127.0.0.1 --directory apps/mobile/build/round-door-production-web
```

Open `http://127.0.0.1:8771/`. The pause menu offers a stage guide and **Inspect region · fresh run**. A/D or arrows move, Space jumps, Escape pauses. Hold Space for higher jumps. At gold bridge marks, browser sliders supply equivalent tilt/rotation; the normal native game uses the existing sensor capture/calibration. Tap-to-hold is available in Settings. Pause clears toggles and held input. The diagnostic report labels input origin, build mode and measured frame samples; Web/debug timings do not establish device FPS.

## Verification ledger

The commands below were run on this checkout with Flutter SDK `/Users/rione1/flutter` and Node 24.20.0. Environment prefixes select existing toolchains; no package upgrade was requested.

| Command | Result |
| --- | --- |
| `python3 scripts/round-door/measure-art.py --check` | PASS: 14 masters, alpha metadata and references |
| `npm run check:round-door` | PASS: original-byte art exports, seven regions, campaign manifest, two examples and audio |
| `SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter bash scripts/flutter-tool.sh analyze` | PASS: no issues |
| `SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter bash scripts/flutter-tool.sh test --no-pub --reporter expanded` | PASS: 890 passed, 1 skipped |
| `SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter bash scripts/build-desktop-playtest.sh --test` | PASS: 38 Dart runtime checks plus compiled JavaScript bridge checks, including all seven round-door maps and every fire phase |
| `SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter npm run check` | PASS: art checks, lint, typecheck, Web 216 tests, API 8 tests, contracts 50 tests, fixture checks and all builds |
| `SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter bash scripts/round-door/build-preview.sh` | PASS: isolated full-stage Web build |
| `SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter bash scripts/flutter-tool.sh build ios --debug --no-codesign --no-pub` | PASS: normal-entry `build/ios/iphoneos/Runner.app`, unsigned and not installed |
| `git diff --check` | PASS |

The 12 focused round-door tests are part of the mobile total and were rerun after the final responsive camera adjustment. The compiled bridge smoke test was also rerun after adding the seven round-door maps. They cover a complete seven-region traversal using normal movement and synthetic sensor frames (no teleport, state edits or scene skips in that traversal), a one-second pursuit hesitation, contact/retry/pause, scene skips and restores, gift timing, final-only completion, saved aid-bridge state, flame boundaries, two phone-size menu flows, and all region/gift renders. Capture-only fixtures may position actors or select scene times; they are distinct from the normal-input traversal test.

Browser inspection verifies visible loading, pause/settings, normal movement into the cloak scene and safe return to play. The internal review images are production-review material, not final user-acceptance evidence.

## Remaining acceptance boundary

A physical iPhone/Android full-stage playthrough, actual motion-sensor feel, audio mix, interruption/permission behavior on the device, sustained profile-mode frame timings and the user’s visual acceptance remain unverified. No device installation, public deployment, push, pull request or merge is claimed. Android packaging was not run.

Local milestone 1: `4552690` — selected concepts, production masters, reproducible art/audio exports. The next checked local commit records gameplay, integration, tests and this handoff. Both remain on the feature branch.
