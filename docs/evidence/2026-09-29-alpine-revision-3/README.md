# Alpine Ascent — third playtest revision

Local revision on `feat/55-mount-cook-ascent-stage-5-2`, based on `dfca6e9`. Stage hash: `e9c13e3f1974fa2a363503809b8b37c28e038fb4097f563870327e988d5fd455`. No Chapter 5 registration, push, PR or merge. User acceptance is pending.

## Changes

| Feedback | Implemented response |
| --- | --- |
| Camp costumes change across poses | A canonical ground/stride master, NPC master and four paired hospitality poses now supply all active camp phases. Hood, parka colours, trousers, harness, helmet, backpack and rope remain consistent. Individually measured foot, hip and height anchors keep actors at the same scale. The hero stays left of the NPC through greeting and tea; the NPC leads the rightward walk and points while the hero resumes control in the same position. |
| Foreground flicker above the shelter | Shelf and cliff culling uses the full world-space mountain silhouette, including the root down to the map base. Cliff caps blend into the body instead of ending at a hard rectangular crop. A pixel comparison checks continuity across the former cliff culling threshold. |
| Floating bottoms and vertical mountain edges | Roots continue below the map, with sloping shoulder/flank polygons that join the mountain on the corresponding side of the valley. The central valley and actual jumping gaps stay legible. Identical formulas and world-aligned artwork are used in Flutter and Web. The silhouettes are decorative; thin ledges remain one-way and do not gain hidden head colliders. |
| Resistance mixed with jumping/climbing | A dedicated 12×8-tile left-rising Slope replaces the upper storm wall. A thick generated snow material follows its real collision surface. Resistance requires grounded Slope contact inside the Blizzard region. Jump, air, flat ledges, Climb Walls and rope hangs clear it. Ordinary horizontal controls walk uphill; sustained voice counters downhill wind with breathing grace. Web inspector guidance explains this reusable composition. |
| Avalanche looks like one moving image | Production behavior is unchanged. A separate complete-loop motion proposal shows a stationary cornice, continuous snow supply, varied rolling parts, ice chips, powder and a draining tail. Approval is required before production integration, per the agreed sequence. |

## Visual evidence

These are actual production painter/UI captures using authored map states. They are not device screenshots or proof of native performance.

| Greeting | Handshake | Tea |
| --- | --- | --- |
| ![Greeting](camp-0.png) | ![Handshake](camp-2.png) | ![Tea](camp-11.png) |

| Leaving the tent | Resumed play |
| --- | --- |
| ![Walk](camp-22.png) | ![Exit](camp-31.png) |

| Dedicated snow slope | Downhill slide after grace |
| --- | --- |
| ![Resist](storm-resist.png) | ![Slide](storm-slide.png) |

[Foothill mountain roots](foothills-0.png), [upper mountain roots](upper-warning.png), [cliff transfer](cliff-gap.png), [upper UI without climb controls](upper-ui-667.png), [cliff UI retaining climb controls](cliff-ui-844.png).

[Watch the 12-second avalanche proposal](../../../art/alpine-ascent/proposals/avalanche-v1/preview.mp4). This is an offline composition using the production mountain/snow pack and a separately generated motion sheet. Neither its experimental painter nor its motion master is included in gameplay.

## Verification

Commands ran from the repository root with `SWAYBOUND_NODE_BIN=/Users/rione1/.nvm/versions/node/v24.20.0/bin` and `SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter`.

| Command | Result |
| --- | --- |
| `bash scripts/node-tool.sh npm run check` | Passed: art/map/audio checks, lint/types, 182 Web tests, 8 API tests, 47 contract tests, all builds. [Log](root-check.txt). |
| `bash scripts/node-tool.sh npm run test:desktop-playtest --workspace @journalocracy/web` | 36 runtime checks and the compiled JavaScript bridge passed, including all four Alpine maps. [Log](desktop.txt). |
| `bash scripts/flutter-tool.sh analyze --no-pub` | No issues. [Log](analyze.txt). |
| `SWAYBOUND_SENSOR_CAPTURE=/tmp/alpine-r3-final ALPINE_CAPTURE_DIR=/tmp/alpine-r3-final bash scripts/flutter-tool.sh test --no-pub --reporter expanded` | 865 passed; two intentional skips (existing Web-only check and opt-in proposal capture). Includes the complete 5-1 regression suite. [Result](mobile-test-result.txt). |
| `SWAYBOUND_SENSOR_CAPTURE=/tmp/alpine-r3-fonts ALPINE_AVALANCHE_PREVIEW=/tmp/alpine-avalanche-frames bash scripts/flutter-tool.sh test --no-pub --reporter expanded test/alpine/avalanche_proposal_capture_test.dart` | Passed separately; 288 frames, 24 fps, 12 seconds. Encoded with ffmpeg/H.264 and format verified with ffprobe. |
| `bash scripts/alpine/build-preview.sh` | Isolated Web inspection build passed. [Log](preview.txt). |
| `bash scripts/flutter-tool.sh build ios --profile --no-codesign --no-pub --target lib/alpine_main.dart` | iOS profile build passed, 133.0 MB. [Log](ios.txt). Signing/installation are separate. |
| `git diff --check` | Passed. |

Regression checks cover grounded slope/voice/grace, air/jump/flat/wall/rope exclusions, torch input ownership, camera-culling continuity, full-depth roots, upper/cliff controls and complete normal-physics routes. Initial synthetic placements on a non-tile slope were correctly rejected by the disembark guard; fixtures now enter from safe terrain through normal movement. The route driver recognises slope entry before aiming at the upper landing. Brace warnings were corrected before final analysis.

[Route measurements](route-timing.json): 28.1 / 27.6 / 30.1 / 24.4 seconds with zero deaths, using ideal synthetic inputs. These are not human pacing or native sensor measurements.

## Device launch

The profile build was signed, installed and launched successfully on the previously authorised paired iPhone 16 Pro. Flutter reported the Metal Impeller backend and an active run session. This confirms installation/launch only, not a physical playthrough or sensor/performance acceptance.

## Remaining acceptance

Check camp costume continuity and transitions, mountain silhouette/camera movement, and walking against snow-slope wind on the iPhone. Jumping and cliff climbing should require no wind resistance. Native performance, microphone thresholds and aesthetic acceptance remain for the user. Browser interaction/Canvas performance remain unverified because the earlier browser-access denial was not bypassed.

Approve or revise the separate avalanche motion loop before production integration. The Chapter 5 campaign stays unchanged until the full level is accepted. [Playtest handoff](../../ALPINE_PLAYTEST.md).
