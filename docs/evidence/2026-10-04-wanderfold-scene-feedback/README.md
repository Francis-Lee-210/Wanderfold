# Second iPhone scene-feedback pass — 4 October 2026

Scope: Issue #117, twelve owner requests following the `de039a8` iPhone build.
No push, PR creation or merge is authorized. Save IDs, map hashes, progression,
physics and platform identifiers are unchanged. This evidence supersedes the
first feedback pass where its audio or presentation requirements conflict.

## Implemented behavior

- Alpine microphone regions now actually play their selected weather bed on the
  recording-compatible session, before noise-floor calibration. Rain, snowy wind,
  fireside melody and broad summit harmonies have explicit routes.
- Scenic autosaves remain compatible and silent. Accepted Interact alone emits
  a short original cue and one light haptic; rejected repeated presses do not.
  Menus refer to saved scene progress rather than hazardous checkpoints.
- Auckland uses traffic/crowd synthesis, Sky Tower piano and Rotorua a relaxing
  score without water. Te Paki emphasizes grain-like sand with a distant coast.
  Napier/Tekapo keep their existing musical terms with lower water levels. The
  accordion/guitar duet is byte-identical to `de039a8` (SHA-256
  `05883147c6261bfff583f60538acea1c467f9f3618107bdcb9e7238773040f1c`).
- Cave water retains its six droplets at -31.06 dBFS peak, down from -25.19;
  depths/river water layers are also reduced. Slide! signs have no side dots.
- Gameplay labels and death notices are flat: white on dark scenes, dark ink on
  bright scenes. The main-menu wordmark's separately requested outline remains.
  Hint icons follow the immediate instruction rather than microphone capability.
- Chapter 5 stations use weathered material signs, real readiness cross/check
  marks, physical deck collars and settling bolts. Watermill, counterweights,
  reverse crank and echo stones share the scene's materials. Former wire links,
  hovering progress bars and bridge alignment labels are removed. The prism's
  functional light beam and physical steam pipes remain part of the mechanism.
- Chapter 1–4 official tutorial and 5-4 Jump sounds are removed; landing and
  haptics remain. Chapter 5 mechanism locking has no sound. Successful echo
  activation answers with an original two-second phrase, never on approach.
  The recording session remains open with a 288-tick playback/tail pulse guard.
  Lantern Feast selects the same orchard file as 5-3.

## Performance evidence

The opt-in `test/round_door/render_profile_test.dart` paints the same 960×540
scene 140 times (20 warm-up + 120 timed frames), with production asset ownership.
Recorded text is in `paint-before.txt` and `paint-after.txt`.

| Region | Previous decoded images | Revised decoded images |
| --- | ---: | ---: |
| Village | 90.00 MiB | 15.57 MiB |
| Threshold | 96.00 MiB | 27.96 MiB |
| Causeway | 66.00 MiB | 23.31 MiB |

Only region-needed atlases are decoded, bounded to 1024 pixels wide, and sprites
use bilinear sampling. Nearby-station collision/entity queries now run once per
paint in all three hazardous Chapter 5 painters. Checkpoint indices are computed
once per 5-4 paint. No cache survives teleport/pause with stale proximity state.

CPU paint timings were broadly unchanged in the isolated entry-view microbenchmark;
a repeat immediately after the full capture batch was slower (resource contention),
so no stable CPU/FPS improvement is claimed.
these measurements establish a 65–83% reduction in decoded image memory, not a
claimed phone FPS improvement. Native frame pacing and texture-upload stalls
still require the owner's Profile playtest.

## Safe asset cleanup

Removed 14 superseded WAVs totaling **1,865,594 bytes**: eleven scenic checkpoint
phrases, the old approach bell, the redundant feast track and the replaced forest
loop. Exact paths, reasons, sizes and recovery hashes are in
`art/audio/chapter5/retired-exports.json`. Runtime routes, tests and deterministic
exporters were migrated before removal.

The reference audit checked Mobile code/tests, asset manifests, story catalogue,
Web, shared packages and generators. Scenic footstep/sand/surf/firework filenames
are assembled dynamically and are retained. Story panel filenames come from the
catalogue and are retained. Source masters, archived art provenance, Web exports,
custom-map packs and unrelated application assets are preserved.

## Validation commands

Run from the repository root with `SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter`
and `SWAYBOUND_NODE_BIN=/Users/rione1/.nvm/versions/node/v24.20.0/bin` as needed:

```sh
bash scripts/flutter-tool.sh analyze --no-pub
bash scripts/flutter-tool.sh test --no-pub --concurrency=2
bash scripts/node-tool.sh npm run check
bash scripts/node-tool.sh bash scripts/build-desktop-playtest.sh --test
WANDERFOLD_PAINT_PROFILE=1 bash scripts/flutter-tool.sh test --no-pub test/round_door/render_profile_test.dart
ROUND_DOOR_CAPTURE_DIR=/tmp/wanderfold-scene-captures bash scripts/flutter-tool.sh test --no-pub test/round_door/scene_capture_test.dart
bash scripts/flutter-tool.sh build apk --debug --no-pub --target lib/main.dart
bash scripts/flutter-tool.sh build ios --profile --no-pub --target lib/main.dart
git diff --check
```

Focused regressions cover actual microphone/weather coexistence through injected
players, accepted versus rejected scenic interactions, silent saves, echo
activation/mute/pause, neutral readiness, flat text and official tutorial jump
silence. Production render tests cover all seven 5-4 regions and cinematic poses.

Initial focused runs caught a missing ash doorway atlas in the tighter asset
set; that atlas was restored to its actual consumer. The first complete run
identified four old scenic menu-label expectations; they now assert the revised
progress wording while preserving their save/recovery behavior checks. The
baseline profiling fixture initially used a real native teardown; it was rerun
successfully with explicit test devices before measuring the revised source.

The final full suite passed 1042 tests with four conditional skips (including
the opt-in profiling workload). Static analysis reported no issues. Root Node
checks passed: 375 Web, 11 API and 63 Contracts tests plus tool/art checks. All
38 desktop runtime checks and compiled Chapter 5 checks passed. The final
production/campaign capture run passed seven cases; the cave hint capture passed
eight. Native build/device outcomes and rollback commits follow below. Physical music quality, microphone acoustic isolation, sign readability
and frame pacing remain owner acceptance rather than automated-test claims.


## Final native delivery and rollback

- Android Debug APK and signed iOS Profile app both built successfully. The iOS
  `codesign --verify --deep --strict --verbose=2` check passed using the native
  trust service. All 60 bundled WAVs in both packages match current source bytes;
  all 14 retired WAVs are absent. No bundle ID, save root or version migration
  changed in this pass.
- Installed **in place** and launched successfully on the owner's iPhone 16 Pro,
  iOS 26.6.1 (23G83). Wanderfold remains `nz.ac.auckland.cs734.swaybound`, version
  1.0.0 (1). No uninstall, save clearing or direct save edit was performed.
  Installation/launch does not prove gameplay, sound quality or physical FPS.
- The final Waipoua screenshot exposed a bright canopy under Attempt while its
  title sits over dark bark. The status now uses dark ink and the title remains
  white, both flat. The subsequent campaign/scenic/HUD run passed **13 cases**;
  final static analysis remained clean.
- `079010a`: audio/interaction feedback and flat scene text.
- `53b9bb8`: material signs/locks, hint icons, rendering resource bounds and
  production captures.
- The immediately following `chore(assets): remove retired scene audio exports`
  checkpoint contains only retired asset removal, provenance and handoff docs.
  It can be reversed to restore those unused files while retaining gameplay.
  Revert the whole pass newest-to-oldest to preserve shared helper dependencies;
  use a focused corrective commit for one scene instead of a broad hard reset.

No push, PR creation or merge occurred. Issue #117 remains open for owner review.

## Selected production captures

![Watermill readiness uses the real sluice state](village-water-raised.png)
![Volcanic activation sign and physical bridge](causeway.png)
![Latched crossing and used echo stone](echo-detour.png)
![Active cave microphone switches to the Slide instruction icon](slide-context-and-flat-hud.png)
![Flat scene title and independently contrasted Attempt label](scenic-flat-hud.png)
