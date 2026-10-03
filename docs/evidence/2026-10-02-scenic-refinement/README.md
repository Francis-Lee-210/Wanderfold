# Scenic refinement: implementation and verification

Date: 2026-10-02 (Pacific/Auckland). Issue #91. Runtime build: `949831f`.

This records the implementation of the [refinement specification](../../SWAYBOUND_CHAPTER_5_LEVEL_3_SCENIC_REFINEMENT_SPEC.md), including the latest Tekapo and Auckland clarifications. The [implementation record](../../SWAYBOUND_SCENIC_REFINEMENT_IMPLEMENTATION.md) explains scene behaviour and local checkpoints. These captures and automated checks are separate from the user's physical-device acceptance.

## Continuous route and visual evidence

[Watch the complete route](continuous-route.mp4). The recording uses the real production painter and controller, real image decoding, normal rightward input and required Interact actions across all eleven scenes. There are no scene teleports in this test. Rowing uses a clearly marked synthetic author-input fallback. The recording is silent, sampled at 8 fps, 874 × 402; it is not an iPhone screen recording or a frame-time benchmark. The desktop test font uses Ahem blocks for text, including countdown glyphs; the installed native build uses the platform text renderer.

The 1,154 captured frames represent approximately 144 seconds including transition frames. Simulation time excluding transition covers is 119.41 seconds with an always-advancing test driver and no repeated optional performances; this is not a prescribed completion time. A separate test verifies the total route stays below three minutes and non-performance travel below seventy seconds.

Representative production-painter captures:

| View | Evidence |
| --- | --- |
| Waipoua low continuous boardwalk | [Entry](forest-entry.png) |
| Beach-free automatic surfing | [Surf shot](beach-surf.png) |
| Napier close-up duet and dance | [Performance](napier-moment.png) |
| Milford wide framing and pre-moored boat | [Entry](milford-entry.png) |
| Preserved telescope and painted meteor | [Telescope](tekapo-moment.png) |
| Central church and explicitly triggered aurora | [Aurora](tekapo-aurora.png) |
| Fixed Auckland skyline, terrace and bystanders | [Painted fireworks](street-fireworks.png) |
| Sky Tower complete exterior panorama | [Wide view](tower-full-panorama.png) |
| Short 5-4-inspired orchard | [Tourists present](orchard-entry.png), [solitary endpoint](orchard-alone.png) |

The render suite also paints every regional entry and key interaction at 1194 × 834. Captures were inspected for background coverage, ground contact, wardrobe/hood direction, retained city people, central church composition, and disappearing tourists. Approved concept galleries are unchanged. The original duet is available at `apps/mobile/assets/audio/scenic-duet.wav`; hearing its balance with effects on the phone remains a user playtest item.

## Coverage against the specification

| Acceptance IDs | Implementation and verification |
| --- | --- |
| G01–G04 | Short authored routes; single Interact in the former Jump position; all jump inputs discarded; no skip; repeatable completed local moments; full-run, pause/repeat and real-widget tests pass. |
| G05 | Ten six-frame wardrobe walk atlases, right-facing reference geometry and per-sprite contact anchors. Production sources/provenance checked and runtime captures inspected; smoothness remains subject to device review. |
| W01, D01 | Low continuous forest path, bottom plants, kiwi and one hotspot; rapid sand reveal, no added plants, endpoint Interact dismount. Normal route and renderer tests pass. |
| B01–B03, R01 | Distinct barnacled pier, automatic open-sea surf/waves, board carry/put-down/exit; geothermal path and one interaction. Ownership/landing regressions pass. |
| N01, Q01 | Painted-promenade actor placement, duet/dance camera shot and dedicated music player; immediate seated mountain lookout. Controller audio lifecycle and backend seek/stop/music-setting tests pass. |
| M01–M02 | Clean pier, bench, afloat boat and wide mountain framing; established native tilt lifecycle with unavailable-device fallback. Synthetic adapter tests verify positive tilt, stale samples, pause, late start and next-scene isolation. Actual iPhone tilt feel is not established by these tests. |
| T01–T02 | Telescope/meteors retained. A second Interact trigger at the central church starts aurora. Arrival alone does nothing; natural completion restores walking; the right endpoint starts transition. Explicit regression and captures pass. |
| A01–A02 | Correct title and calm terrace; countdown directly on the lower tower shaft, then painted transparent fireworks frames over the unchanged city. Continuous sequence and visual captures pass. |
| S01–S05 | Central tower hotspot, no old props, local exterior view → rightward pan → full panorama → orchard. Visible city/tower movement, real touch traversal, restored tower and exactly-once completion regressions pass. Earlier repair evidence remains separate. |
| O01–O05 | Modern orchard tourists fade with maximum forward travel; exact 5-4 grass terrain reused; ordinary walking speed and far-right solitary endpoint. Backtracking/reload tests pass. Old hill production assets/prompt/gallery entry removed; concepts retained. |
| X01–X02 | Opaque transition transaction, loading failure/retry, lifecycle pause, saved boundaries and known legacy same-scene migration. Campaign handoff runs through 5-3 completion and all of 5-4 with synthetic mechanism inputs. Non-scenic campaign entries are unchanged. |

## Exact checks and results

Commands ran from the repository root, using Flutter 3.47.2 / Dart 3.13.2:

```bash
python3 scripts/scenic/build-art.py --check
python3 scripts/scenic/build-audio.py --check
SWAYBOUND_NODE_BIN=/Users/rione1/.nvm/versions/node/v24.20.0/bin bash scripts/node-tool.sh node scripts/scenic/build-level.mjs --check
SWAYBOUND_NODE_BIN=/Users/rione1/.nvm/versions/node/v24.20.0/bin bash scripts/node-tool.sh node scripts/round-door/build-level.mjs --check
SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter bash scripts/flutter-tool.sh analyze --no-pub
SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter bash scripts/flutter-tool.sh test --no-pub test/scenic test/campaign
SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter bash scripts/flutter-tool.sh test --no-pub
SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter bash scripts/flutter-tool.sh test --no-pub test/gameplay/audio/game_audio_test.dart
SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter SCENIC_CAPTURE_DIR="$PWD/.tmp/issue-91/refinement/visual-latest" SCENIC_STORY_FRAMES="$PWD/.tmp/issue-91/refinement/story-frames-final" bash scripts/flutter-tool.sh test --no-pub test/scenic/scenic_visual_test.dart test/scenic/scenic_journey_capture_test.dart
SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter bash scripts/flutter-tool.sh build ios --profile --no-pub --target lib/main.dart
codesign --verify --deep --strict apps/mobile/build/ios/iphoneos/Runner.app
git diff --check
```

- Art: **50 unchanged masters, 232 sprites**, prompt/reference provenance and transparent-atlas bounds passed.
- Audio: **10 regional loops, five effects and original duet** passed source/export checks.
- Level exporters: **11 scenic regions** and **7 unchanged round-door regions / two examples / 5-4 identity** passed.
- Focused scenic/campaign suite: **180 passed**.
- Full mobile suite: **974 passed, one existing Web-only test skipped**, exit 0.
- Additional audio-backend regression, added after the full run: **7 audio tests passed**, including dedicated duet seek, non-looping playback, player reuse, queued-play cancellation and muted-music behaviour. Production code did not change after the full run.
- Recorded renderer/controller run: **2 passed**; every scene reached, no deaths/jump, exactly one final completion.
- Static analysis: **no issues**. Whitespace check passed.
- Signed integrated iOS profile build: **passed**, 438.5 MB; Xcode build 26.5 seconds. Signature verification passed.

[Desktop metrics](desktop-metrics.json) report per-scene decoded RGBA image sizes of about 18.3–28.5 MiB, bounded below 48 MiB per scene by tests. They exclude engine overhead, GPU duplication and the concurrently prefetched next scene. Decode timing was measured on the desktop while other verification ran; it is not an iPhone loading/performance result. Phone memory, frame time, actual sound balance and sensor feel remain unmeasured here.

## iPhone delivery and save preservation

The signed `lib/main.dart` build was installed over the existing app on the paired **iPhone 16 Pro**, bundle `nz.ac.auckland.cs734.swaybound`, using `xcrun devicectl device install app`. Launch with `device process launch --terminate-existing` succeeded, and `device info processes` confirmed the process from the newly installed bundle was still running.

Read-only `device copy from` snapshots of both campaign slots before and after installation/launch were **byte-identical**. No save was uploaded, fabricated, reset or relocated. Existing 5-4 progress remains intact. Private saves, device identifiers, signing configuration and raw device logs remain outside Git in the ignored local evidence directory.

For the next playtest, open **Play official levels → Chapter 5 → 5-3 · The Colours Along the Way** and start/replay the stage. In Tekapo, use the telescope first, then Interact at the central church; after the aurora, walk to the right edge. In Milford, tilt the phone right after boarding. Completion of the orchard still hands off to the unchanged 5-4 normally.

Installation and a live process are verified; the user's complete physical playtest and phone profiling are not claimed. No push, pull request or merge was performed.
