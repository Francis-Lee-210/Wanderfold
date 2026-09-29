# Alpine Ascent — first playtest revision

Local revision on `feat/55-mount-cook-ascent-stage-5-2`, based on `c528fba` and the user's nine physical-playtest findings. Campaign integration remains pending user acceptance. No push, PR or merge.

Stage content hash: `965afcda395afe1b42b8ce604db34209090820bee84622e6c24def925f341f46`. The changed geometry invalidates older inspection checkpoints through the existing content-mismatch notice; journey saves are separate.

## Feedback and changes

| Finding | Implemented response | Verification |
| --- | --- | --- |
| Tea pose overlaps the tent | Separate measured foot/seat anchors for each paired pose, including the shorter seated frame. | Handoff/drinking captures below. |
| Hero walks backward out of tent | New three-frame paired walk, both actors facing right. | Camp 22-second capture. |
| NPC already offers a handshake | New standing wave/neutral frames during approach. Existing proximity trigger starts the handshake. | Camp approach and handshake captures; lifecycle test. |
| Cliff needs lateral peak transfers and rope protection | Three progressively higher crags, right then left jumps, twelve pitons. Direction + Jump pushes off; the departure clip survives a nearby mantle. A missed jump is caught and Up returns to a reachable wall; already confirmed pins can be clipped again with a fresh sound. | Full authored route reaches all twelve pins without deaths; separate missed-jump/catch/recovery and landing-release tests. |
| Sunrise too slow, wrong facing, missing ending poses | 22 seconds total, sun rises within six, full-sun plate settles by eight. Six right-facing poses: stand, bend, crouch, sit, point and rest. | Selected timeline captures and completion lifecycle test. |
| Rock platforms block the hero's head | Mix thin one-way rock shelves with solid rest/bridge/cliff landings. One-way rocks use the same theme's rock surface. | From-below jump and top-landing regression; all four authored routes. |
| Light bridge looks like an unfolding timber bridge | Reuse `PaperPrismBeam` / `paperPrismBeam` and the existing shared angular target/dwell rules. Visible moving mirror, reflected beam, receiver progress and horizontal light deck. | Tilt-only input leaves the bridge inactive; correct rotation plus dwell materializes it. Existing native prism tests pass. |
| Avalanche looks like falling balls | New connected powder-plume artwork, gradual reveal from the cornice, advancing dense front and clear interval. The shared hazard model grows the front from its source. | Warning/falling captures; shared hazard tests and route waits. |
| Falling rocks float | Authored source shelves at the edge of each rockfall lane. One source chunk shakes, disappears while falling and reappears at the lip between cycles. | Source/falling captures and unobstructed authored routes. |

Ordinary terrain, cliff rendering, prism rendering and avalanche art are shared with the Web editor/playtest themes. Camp and summit actors remain official-stage-only. Four new original `image_gen` masters and their exact prompts/provenance are recorded in [the production pack](../../../art/alpine-ascent/production/README.md); no third-party artwork was added.

## Actual renderer captures

These are the Flutter production painter at staged camera/timeline states, not concept art, browser screenshots or a filmed device run. The route test separately uses normal production physics without teleporting. Painter-only text can use Flutter's test placeholder glyphs; phone-sized UI captures use the actual widget tree and loaded fonts.

| Greeting before approach | Proximity handshake |
| --- | --- |
| ![Wave](camp-0.png) | ![Handshake](camp-2.png) |

| Tea handoff | Seated grounding |
| --- | --- |
| ![Handoff](camp-11.png) | ![Drinking](camp-16.png) |

| Rightward departure | Cliff transfer gap |
| --- | --- |
| ![Walking](camp-22.png) | ![Next peak](cliff-gap.png) |

| Mirror before alignment | Aligned light bridge |
| --- | --- |
| ![Aim](prism-aim.png) | ![Bridge](prism-formed.png) |

| Rock on source lip | Continuous avalanche front |
| --- | --- |
| ![Rock source](foothills-warning.png) | ![Avalanche](upper-falling.png) |

| Sitting down | Pointing toward the risen sun |
| --- | --- |
| ![Crouch](summit-9.png) | ![Point](summit-15.png) |

[Full-sun rest pose](summit-21.png), [844×390 controls](cliff-ui-844.png), [667×375 controls](cliff-ui-667.png). Other captured timestamps are retained alongside these selected views.

## Exact verification

Commands ran from the repository root with:

```sh
export SWAYBOUND_NODE_BIN=/Users/rione1/.nvm/versions/node/v24.20.0/bin
export SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter
```

| Command | Result |
| --- | --- |
| `bash scripts/node-tool.sh npm run check` | Passed: resource/export checks, lint, types, 182 Web tests, 8 API tests, 47 contract tests and all builds. [Log](root-check.txt). |
| `bash scripts/node-tool.sh npm run test:desktop-playtest --workspace @journalocracy/web` | 36 shared runtime checks passed plus compiled JavaScript smoke tests, including all four alpine maps. [Log](desktop.txt). |
| `bash scripts/flutter-tool.sh analyze --no-pub` | No issues found. [Log](analyze.txt). |
| `ALPINE_CAPTURE_DIR=/tmp/alpine-final SWAYBOUND_SENSOR_CAPTURE=/tmp/alpine-final bash scripts/flutter-tool.sh test --no-pub --reporter expanded` | 861 passed, one existing Web-only case skipped. [Result excerpt](mobile-test-result.txt). |
| `SWAYBOUND_SENSOR_CAPTURE=/tmp/alpine-final ALPINE_CAPTURE_DIR=/tmp/alpine-final bash scripts/flutter-tool.sh test --no-pub test/alpine/scene_capture_test.dart --reporter expanded` | Passed after adjusting only the staged hazard camera to include the source lip. [Log](scenes.txt). |
| `bash scripts/alpine/build-preview.sh` | Isolated Web inspection build passed. [Log](preview.txt). |
| `bash scripts/flutter-tool.sh build ios --profile --no-codesign --no-pub --target lib/alpine_main.dart` | Profile build passed, 114.1 MB. [Log](ios.txt). Signing and installation are separate from this build. |
| `git diff --check` | Passed. |

The first workspace build was blocked at the Dart telemetry-cache write by the filesystem sandbox; the full command passed with SDK access. Two lint findings were fixed before the final analysis. Earlier route/test failures exposed the source-shelf head obstruction, redundant entry pins and a test incorrectly requiring recovery to a particular wall; the final geometry and corrected behavioral assertions pass. Earlier failures are not counted as successful checks.

[Route timings](route-timing.json): 28.1 / 27.6 / 30.8 / 24.4 seconds with ideal synthetic input, zero deaths; gains 1,728 / 1,728 / 1,728 / 1,760 world pixels. These numbers are not human pacing or physical sensor evidence.

The user still needs to retest the revised nine behaviors, native motion/voice, scene timing and performance. Previous browser access was denied; no alternate browser access was attempted. Web manual visual acceptance remains unverified. Use [the handoff](../../ALPINE_PLAYTEST.md) for controls and the region selector.
