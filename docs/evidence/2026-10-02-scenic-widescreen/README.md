# Scenic widescreen transitions and visible geothermal steam

Date: 2026-10-02 (Pacific/Auckland). Issue #91.

**Subsequent Rotorua rollback:** The user rejected the transition-image steam
overlay shown in this checkpoint. Rotorua's original procedural steam rendering
has been restored. The steam screenshots and Rotorua segment of the recording
below are historical evidence of the rejected overlay, not the current effect.
The widescreen frames, transition timing and teammate guide remain current.

The approved transition paintings are preserved in their original ten atlases.
Forty precise source crops were independently outpainted at the sides using the
built-in image generator. Selected outputs are 1846–1847 × 851–852 pixels,
approximately 2.17:1. All original atlases are byte-identical to the previous
commit. Two candidate frames with visible rectangular joins were rejected and
replaced before final verification.

[The artwork comparison gallery](../../../art/nz-scenic-journey/production/widescreen.html)
shows all originals and selected derivatives. Exact prompts, reference hashes
and reproducible crop rectangles/hashes are registered in the production pack.
Generative edits preserve the reviewed composition and paint treatment; this
does not assert pixel identity between the original crop and its derivative.

| Change | Rendered evidence |
| --- | --- |
| Rotorua has stronger painted billows and a clear nine-second dense-to-clear reveal | [Steam at interaction start](rotorua-steam.png), [revealed lake](rotorua-revealed.png) |
| Independent frames retain the full wide composition and load at 1024 pixels each | [First complete wave hold](wave-first.png), [last complete wave hold](wave-last.png) |
| Every scene remains traversable using normal input, including all ten transitions | [Complete 168.875-second recording](continuous-route.mp4), completion exactly once; [decoded-image measurements](metrics.json) |

The curtain now uses approximately 1.1 seconds to cover, 2.6 seconds to display
four paintings, and 1.1 seconds to reveal. Each painting gets a 0.425-second
full hold, with three 0.3-second crossfades between them. First/last paintings
also remain stable during covering/revealing. A delayed decode extends the
last opaque hold; pause freezes covering, holding and revealing separately.

The production painter is exercised at 874 × 402 and 1194 × 834. Uniform fitting
preserves the complete painting; at other aspect ratios a soft painted surround
fills the viewport. Actor/collision rules, level identity, progression, and the
deferred orchard NPC treatment are unchanged. No Easter egg character is added
to gameplay; its separate [teammate prompt guide](../../../art/easter-eggs/README.md)
is a preparation document.

## Focused verification

Executed from the repository root:

```bash
python3 scripts/scenic/build-art.py
python3 scripts/scenic/build-art.py --check
/Users/rione1/flutter/bin/dart format apps/mobile/lib/gameplay/scenic/scenic_controller.dart apps/mobile/lib/gameplay/scenic/scenic_scene.dart apps/mobile/lib/gameplay/scenic/scenic_transition.dart apps/mobile/lib/levels/scenic_stage.dart apps/mobile/test/scenic/scenic_controller_test.dart apps/mobile/test/scenic/scenic_visual_test.dart apps/mobile/test/scenic/scenic_media_test.dart
SCENIC_CAPTURE_DIR="$PWD/.tmp/issue-91/wide-transitions/visual-final" SCENIC_STORY_FRAMES="$PWD/.tmp/issue-91/wide-transitions/story" SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter bash scripts/flutter-tool.sh test --no-pub test/scenic
SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter bash scripts/flutter-tool.sh analyze --no-pub
git diff --check
```

Results: 107 exported masters and 319 sprites verified; **33 scenic tests passed**;
analysis reported no issues. The initial focused run found an old test that
waited only 350 ticks for Milford's transition. Its wait now accommodates the
approved 4.8-second presentation; rightward-only rowing and capture-stop
assertions are preserved and pass.

The continuous route records 1,351 frames at 8 fps (168.875 seconds), visits all
eleven scenes, and completes once. Peak per-scene decoded-image storage is
45,350,912 bytes (43.25 MiB, Abel Tasman), below the existing 48 MiB budget.
Auckland avoids decoding four unused prop atlases beside its painted show.
These are desktop decoded-image measurements, not total iPhone process memory
or GPU/frame-time profiling. Rowing in this recording uses the explicit author
fallback; it is not physical-device sensor evidence.

The full mobile suite also passed: **985 tests passed, one existing Web-only skip**, using `SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter bash scripts/flutter-tool.sh test --no-pub`.

## Reproducible export and local checkpoints

Final export verification exposed an existing unordered set used to append
reused orchard terrain sprites. Python's hash seed could change JSON key order
and cause a false stale-manifest failure. Sorting that set makes the export
deterministic. Both generated manifests are semantically identical to runtime
commit `777a994`; their only follow-up difference is key ordering. The following
checks both passed with 107 masters and 319 sprites:

```bash
PYTHONHASHSEED=1 python3 scripts/scenic/build-art.py --check
PYTHONHASHSEED=2 python3 scripts/scenic/build-art.py --check
```

Local checkpoints: `18895c2` contains the teammate prompt guide; `777a994`
contains the artwork, runtime refinements, tests and rendered evidence. The
follow-up commit containing this delivery record adds deterministic export
ordering. No push, pull request or merge was performed.

## Integrated iPhone delivery

The signed profile build uses the integrated `lib/main.dart` entry point.
Build and signature verification passed:

```bash
SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter bash scripts/flutter-tool.sh build ios --profile --no-pub --target lib/main.dart
codesign --verify --deep --strict apps/mobile/build/ios/iphoneos/Runner.app
```

With `SCENIC_PHONE_ID` set to the paired device identifier, delivery and read-only
save backups used these commands from the repository root:

```bash
xcrun devicectl --timeout 40 device copy from --device "$SCENIC_PHONE_ID" --domain-type appDataContainer --domain-identifier nz.ac.auckland.cs734.swaybound --source 'Library/Application Support/swaybound/campaign-v1' --destination .tmp/issue-91/wide-transitions/phone-save-preinstall --json-output .tmp/issue-91/wide-transitions/backup-before.json
xcrun devicectl --timeout 60 device install app --device "$SCENIC_PHONE_ID" apps/mobile/build/ios/iphoneos/Runner.app --json-output .tmp/issue-91/wide-transitions/install.json
xcrun devicectl --timeout 40 device process launch --device "$SCENIC_PHONE_ID" --terminate-existing nz.ac.auckland.cs734.swaybound --json-output .tmp/issue-91/wide-transitions/launch.json
xcrun devicectl --timeout 40 device info processes --device "$SCENIC_PHONE_ID" --json-output .tmp/issue-91/wide-transitions/processes.json
xcrun devicectl --timeout 40 device copy from --device "$SCENIC_PHONE_ID" --domain-type appDataContainer --domain-identifier nz.ac.auckland.cs734.swaybound --source 'Library/Application Support/swaybound/campaign-v1' --destination .tmp/issue-91/wide-transitions/phone-save-postinstall --json-output .tmp/issue-91/wide-transitions/backup-after.json
```

Installation, launch and both backup operations reported success. The running
process executable matched the newly installed app container. Both
`progress-0.json` and `progress-1.json` were byte-identical before and after
delivery. Private save files and device logs remain in ignored local storage.
No save reset, overwrite or teleport was performed. Physical playtest acceptance
and device performance measurements remain for the user's testing; successful
installation and launch alone do not establish either.

## Rotorua-only rollback

The original `_steam` method and its call are byte-identical to `777a994^`.
Every other byte of the scene painter is unchanged from `377736d`; assets,
transition timing and controller logic are unchanged. The
[restored entry render](rotorua-restored.png) shows the scene without the
transition-image overlay. This targeted rollback uses the existing visual test
at phone and tablet sizes; it adds no new animation or character changes.

Commands run from the repository root:

```bash
/Users/rione1/flutter/bin/dart format apps/mobile/lib/gameplay/scenic/scenic_scene.dart
SCENIC_CAPTURE_DIR="$PWD/.tmp/issue-91/rotorua-rollback/visual" SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter bash scripts/flutter-tool.sh test --no-pub test/scenic/scenic_visual_test.dart
SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter bash scripts/flutter-tool.sh analyze --no-pub
SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter bash scripts/flutter-tool.sh test --no-pub
git diff --check
```

The iPhone installation documented above predates this rollback. This rollback
does not reinstall or launch the app, or access campaign saves.

Results: the focused production-rendering test passed; static analysis reported
no issues; all 985 mobile tests passed with one existing Web-only skip;
`git diff --check` passed. The restored phone-sized entry render was inspected.
