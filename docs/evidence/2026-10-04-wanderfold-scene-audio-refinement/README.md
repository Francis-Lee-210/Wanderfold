# Wanderfold: fourth owner feedback pass

Issue: https://github.com/UOA-CS734-S2-2026/project-implementation-journalocracy/issues/117

Branch: `feat/117-wanderfold-mobile-ui`. Baseline: `90837a8`.
Local commits and continuing in-place iPhone test delivery are authorized;
no push, pull request or merge is permitted.

## Implemented scope

- Sheep Trail and all six 5-2 regions use flat white titles/death notices;
  their default Attempt label follows white. No outlines or shadows were added.
- Only Sheep Trail's four spike entities were removed. All art, cave hazards,
  terrain, surviving entity IDs and six rest locations remain unchanged.
  The exact old/new 5-1 hash pair has a validated migration that preserves
  checkpoint identity and retained mechanism state. It removes only four inert
  spike rows; unknown revisions or malformed retained data remain rejected.
- Entrance and optional meeting cave now share calm harmony/melody and six
  softened droplets, with no flowing-water bed. Depths and underground river
  retain their calm musical phrases and sparse droplets without flowing water.
  Music and Sound effects remain independent, including during recording.
- All four exposed 5-2 regions now use distinct restrained adventure scores
  without rain or wind. Camp and summit PCM are unchanged. Legacy filenames
  remain for route compatibility; names do not describe the new contents.
- 5-3 has twelve distinct accepted-Interact responses. Nine are byte-for-byte
  restored original scene melodies; dunes landing, beach putting down the board
  and Tekapo's second interaction have separate new phrases. Autosave remains
  silent. Rejected repeated input does not duplicate sound or haptic output.
  Napier's existing duet and surfing/rowing/fireworks effects remain intact.
- During closing/holding/opening page-turn covers, only the lower progress
  phrase remains, at weight 600. Title, Attempt, upper controls/hint and save
  warning are hidden. Normal HUD/controls return after reveal; explicit pause,
  background and error recovery retain their behavior.
- The obsolete generic Interact WAV was removed after checking runtime routes,
  generators and tests. Its path, hash and `90837a8` recovery source are retained
  in `art/audio/chapter5/retired-fourth-pass.json`. No artwork was deleted.

## Evidence

The [audio comparisons](audio-changes.json) record seven changed backgrounds,
ten explicitly preserved tracks and the nine restored original PCM phrases.
The new twelve WAVs have unique hashes. Waveform checks retain zero loop edges
and the cave's existing 6 dB transient budget (measured rise: 5.00 dB).
These measurements do not establish perceived loudness or microphone isolation.

[Closing](closing.png), [holding](holding.png) and [opening](opening.png) captures
come from the actual `ScenicPage`, with production artwork and capture fonts.
The widget regression checks all three cover phases, the lower text weight,
absence of upper UI, no automatic pause menu, and HUD restoration afterward.
These are software-rendered widget captures, not physical phone screenshots.

## Validation

From the repository root, using Flutter 3.47.2 / Dart 3.13.2 at
`SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter` and Node 24.20.0 at
`SWAYBOUND_NODE_BIN=/Users/rione1/.nvm/versions/node/v24.20.0/bin`:

```sh
bash scripts/flutter-tool.sh analyze --no-pub
SCENIC_TRANSITION_CAPTURE_DIR=/tmp/wanderfold-fourth-transitions bash scripts/flutter-tool.sh test --no-pub --concurrency=2 --timeout=2m
VITEST_MAX_WORKERS=2 bash scripts/node-tool.sh npm run check
bash scripts/node-tool.sh node scripts/glowworm/build-level.mjs --check
bash scripts/node-tool.sh bash scripts/build-desktop-playtest.sh --test
python3 scripts/scenic/build-audio.py --check
git diff --check
```

- Static analysis: **No issues found**.
- Final complete Mobile suite: **1,054 passed, four conditional skips**, including
  the new transition capture, all twelve real walking/interaction paths, all six
  previous rests, campaign cold-load persistence, invalid-save rejection and
  microphone-compatible Music/Sound effects separation. Targeted tests: 42 passed.
- Root Node checks: **375 Web, 11 API, 63 Contracts tests passed**, plus lint,
  typecheck, production builds, service and art/audio/level generation checks.
  The scenic generator's final count message was corrected and its full
  byte-for-byte check rerun successfully afterward.
- Independent Glowworm generation: four regions and new stage hash verified.
- Desktop: **38 runtime checks passed**, followed by successful compilation and
  the shared JavaScript/Chapter 5 bridge smoke checks.
- `git diff --check`: passed. No dependency or lockfile changes.

The first targeted run caught the four inert spike rows in old checkpoints;
the migration now removes those exact rows and validates everything retained.
A capture helper initially awaited image encoding in fake time; it now uses
`tester.runAsync`. The complete first Mobile run passed 1,053 tests with four
conditional skips but found one old assertion requiring outdoor spikes. That
assertion now requires their absence while retaining all cave-placement checks.
Three analysis style notices in new tests were fixed; no checks were disabled.

## Native package and device delivery

```sh
bash scripts/flutter-tool.sh build ios --profile --no-pub --target lib/main.dart
bash scripts/flutter-tool.sh build apk --debug --no-pub --target lib/main.dart
codesign --verify --deep --strict --verbose=2 apps/mobile/build/ios/iphoneos/Runner.app
python3 docs/evidence/2026-10-04-wanderfold-scene-audio-refinement/audit-native-packages.py
xcrun devicectl device install app --device DEVICE_ID apps/mobile/build/ios/iphoneos/Runner.app
xcrun devicectl device process launch --device DEVICE_ID nz.ac.auckland.cs734.swaybound
```

Both final native builds passed. The strict signature verification passed when
run with system trust-store access; its initial sandboxed invocation returned
`CSSMERR_TP_NOT_TRUSTED`. No certificate or trust settings were changed.

The [package audit](native-package-audit.json) verifies **69 WAVs, three existing
cue PNGs, their manifest and three updated level documents** byte-for-byte in
both packages. All **18 retired WAVs** across the cleanup passes are absent.
The stable bundle identity is `nz.ac.auckland.cs734.swaybound`, Wanderfold 1.0.0 (1).

The Profile app was installed **in place** and successfully launched on the
owner's **iPhone 16 Pro, iOS 26.6.1 (23G83)**. Both device commands reported
success. No uninstall, save clearing or direct device-save editing occurred.
The new exact-revision migration runs through ordinary application load.
Android was built and package-audited; no physical Android playtest is claimed.

Successful installation and automated tests do not establish final listening
acceptance, speaker/microphone coexistence or physical frame pacing. Check the
5-1 entrance/meeting/depths/ferry, four exposed 5-2 scores, and 5-3's twelve
interaction points on the device. Milford's title and all artwork are unchanged.

## Local rollback checkpoints

- `936f7a9`: white scene labels, transition UI, Sheep Trail spike removal and
  precise old-checkpoint compatibility, plus related regression coverage.
- `ee6b993`: revised cave/ascent music, twelve scene/action cues and safe removal
  of the superseded generic interaction WAV.
- The following documentation commit records guide updates and delivery evidence.

Revert the relevant logical commit for a whole-group rollback; use a focused
correction when only one sound or scene needs adjustment. Reverting audio does
not require reverting UI/maps. A full source rollback uses newest-to-oldest
reverts. Avoid `reset --hard` when other local work must survive. Downgrading to
an older map build does not support newer 5-1 resume hashes; do not reinstall an
older build as a save-preserving rollback without a corresponding compatibility
fix. Completed campaign records and unrelated levels remain separate.
