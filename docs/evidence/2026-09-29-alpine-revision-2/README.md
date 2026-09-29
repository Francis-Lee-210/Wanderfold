# Alpine Ascent — second playtest revision

Local revision on `feat/55-mount-cook-ascent-stage-5-2`, based on `e7a7b1e` and the user's six new physical-playtest findings. Stage hash: `d40e27d7387ded7295486b89168681523beacbeb64a88a60598c0e85591ebf9b`. Chapter registration remains pending user acceptance. No push, PR or merge.

## Changes tied to feedback

| Finding | Implemented response |
| --- | --- |
| Thin shelves float | Both solid and one-way shelves grow decorative roots toward nearby lower shelves or the mountain base. Shared world-phase gouache fill joins those roots to terrain. These masses add no hidden head collisions. |
| Camp actors do not swap legs | Separate four-phase hero/NPC stride sheets with measured foot and hip pivots, offset cycles and brief transition blending. Both actors walk right; the greeting, handshake and tea sequence remain. |
| Floating rockfall and weak storm presentation | A permanent fractured cliff pocket holds the loose boulder before it shakes and falls. The same textured chunk rotates during its drop. Layered snow sheets, curved streaks and fine particles surround new braced/sliding hero poses. The authored storm now overlaps an upward climbing face: Up + sustained voice climbs; voice alone holds; silence after breathing grace pushes down. |
| Reuse the actual 5-1 light bridge | Extract the existing 5-1 gouache prism painter verbatim and call it from both stages: same mirror/receiver placement, target ray, gold shore mark, dwell labels and clipped deck reveal. Only 5-2's revealed deck uses a rock surface. The Web Alpine painter matches that composition. Angular input/dwell physics stay shared. |
| Floating cliffs and ladder-like lines | Three hand-painted crag variants root peak shelves into larger masses. Irregular, differently sized/flipped protruding rock holds replace white strokes. The existing right/left peak transfers and piton safety rope remain. |
| Higher sunrise view and flying birds | Move the summit composition downward to expose more sky, place the right-facing traveller bottom-left, and blend a new painted sky extension above the existing vista. Seven birds cross in formation with three wing phases. The existing 22-second sunrise/sit/point/rest sequence remains. |

The first, third, fourth and fifth changes are reusable through Web Alpine themes and desktop playtesting. Camp/summit choreography remains official-only. Six new original PNGs were generated with the built-in `image_gen` tool; [masters, exact prompts and provenance](../../../art/alpine-ascent/production/README.md) describe all 23 masters and 80 named frames. Original pixels are retained; runtime composition supplies the alpha blending and animation.

## Production-renderer captures

These are actual Flutter painter frames at staged camera/timeline states, not concept art, browser captures or a filmed device playthrough. Separate route tests traverse production physics without teleporting. Painter-only labels use Flutter's placeholder glyphs; UI captures use the real widget tree with loaded fonts.

| Attached mountain shelves | Rock breaking from the cliff |
| --- | --- |
| ![Foothills](foothills-0.png) | ![Rock source](foothills-warning.png) |

| Climbing holds and peak transfer | Same station, revealed rock deck |
| --- | --- |
| ![Cliff](cliff-gap.png) | ![Prism](prism-formed.png) |

| Upward voice resistance | Sliding after voice grace expires |
| --- | --- |
| ![Resist](storm-resist.png) | ![Slide](storm-slide.png) |

| Camp stride phase 1 | Camp stride phase 3 |
| --- | --- |
| ![Stride 1](camp-stride-1.png) | ![Stride 3](camp-stride-3.png) |

![Higher sunrise view, bottom-left hero, full sun and flock](summit-15.png)

[Cliff controls at 844×390](cliff-ui-844.png), [upper-ascent controls at 667×375](upper-ui-667.png), [rest after birds leave](summit-21.png). Other selected captures are stored alongside this report.

## Exact verification

Commands ran from the repository root with `SWAYBOUND_NODE_BIN=/Users/rione1/.nvm/versions/node/v24.20.0/bin` and `SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter`.

| Command | Result |
| --- | --- |
| `bash scripts/node-tool.sh npm run check` | Passed: art/map/audio export checks, lint/types, 182 Web tests, 8 API tests, 47 contract tests, all builds. [Log](root-check.txt). |
| `bash scripts/node-tool.sh npm run test:desktop-playtest --workspace @journalocracy/web` | 36 shared runtime checks and compiled JavaScript bridge smoke tests passed, including all four Alpine maps. [Log](desktop.txt). |
| `bash scripts/flutter-tool.sh analyze --no-pub` | No issues found. [Log](analyze.txt). |
| `SWAYBOUND_SENSOR_CAPTURE=/tmp/alpine-r2 ALPINE_CAPTURE_DIR=/tmp/alpine-r2 bash scripts/flutter-tool.sh test --no-pub test/alpine --reporter expanded` | 18 tests passed. [Log](focused.txt). |
| `SWAYBOUND_SENSOR_CAPTURE=/tmp/alpine-r2-final ALPINE_CAPTURE_DIR=/tmp/alpine-r2-final bash scripts/flutter-tool.sh test --no-pub --reporter expanded` | 862 passed, one existing Web-only test skipped. Includes 5-1 regression coverage and final captures after the source-cliff blending change. [Result](mobile-test-result.txt). |
| `bash scripts/alpine/build-preview.sh` | Isolated inspection Web build passed. [Log](preview.txt). |
| `bash scripts/flutter-tool.sh build ios --profile --no-codesign --no-pub --target lib/alpine_main.dart` | Profile build passed, 126.0 MB. Compilation only; signing/installation are separate. [Log](ios.txt). |
| `git diff --check` | Passed. |

The new behavioral regression covers silent Up sliding, voice + Up ascent, voice-only holding, breathing grace and renewed sliding. Widget tests check both the cliff and upper-ascent controls. Initial staged capture anchors were unsupported and correctly rejected; they were replaced with the actual route's supported entry. Two missing-brace lint findings were corrected. Earlier failures are not counted as successful checks.

[Route measurements](route-timing.json): 28.1 / 27.6 / 31.0 / 24.4 seconds, zero deaths, gains of 1,728 / 1,728 / 1,728 / 1,760 world pixels. These are ideal synthetic inputs, not human pacing or native sensor evidence.

## Remaining acceptance

The user should retest mountain scale/readability, leg alternation, cliff-source rock timing, upward storm voice feel, bridge gestures, peak transfers and sunrise framing/birds on the iPhone. Device frame time and aesthetic acceptance remain unverified. Previous browser access was denied; no alternate browser access was attempted. Manual Web editor visual/performance acceptance remains unverified. [Playtest handoff](../../ALPINE_PLAYTEST.md).
