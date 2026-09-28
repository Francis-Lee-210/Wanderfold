# Slope seams and inspection lighting / 坡面接缝与全亮检查

User-reported retest: flat-to-slide entrance blocks movement; light has jagged
terrain shadows; darkness should be removed while inspecting the level.
本轮反馈：平地进入滑铲区域卡住、光域被地块切碎，以及需要无黑暗检查关卡。

## Changes / 修改

- Reproduced the first downhill entrance: walking right pushed x=1600.4667 back
  to x=1558. The centre-based slope height lowered the back of the collision
  body into the preceding flat tile. Slope support now uses the highest point
  under the entire foot width, extending across the seam. Pose changes feed
  slope settling the updated standing/sliding height. The ordinary flat-world
  solver and maps remain unchanged.
  / 已复现向左回推约 42 像素；改用完整脚底宽度贴坡，并统一姿态切换后的高度。
- All cave reveal lights use full analytic circular/cone paths. Removed the
  coarse terrain/low-arch ray stops that produced jagged silhouettes. Light
  radius, six-second headlamp duration and separate warm/cool colours remain.
  / 光域完整穿透地面与低拱，保留光源范围、时长和色温差。
- Dedicated debug/profile diagnostics default to full cave lighting. Pause has
  **Full cave lighting · test only** to restore darkness for lighting tests.
  A header label and copied report identify the mode. Ordinary campaign and
  release routes retain darkness; hazards and microphone input still operate.
  / 专用测试入口默认全亮，可从暂停菜单关闭；正式关卡仍为黑暗，陷阱和输入继续生效。

## Evidence / 证据

`inspection.png` and `cave.png` render the same camera and level with/without
the inspection mask. These are Flutter runtime captures, not iPhone photos.
The normal-light capture shows the complete cone continuing below the floor.

Regression coverage checks every authored slope without jumping or backward
movement, slide entry/release on all outdoor descents, the full 24-section
walking route, actual pixels illuminated below solid terrain, visibility away
from the lamp, and the diagnostics-only toggle/normal campaign default.

Automated and native launch results are recorded below; physical retest remains
pending. No push, pull request or merge is authorized or performed.

### Completed checks / 已完成检查

| Directory | Command | Result |
| --- | --- | --- |
| `apps/mobile` | `flutter test --no-pub test/glowworm/device_feedback_test.dart --plain-name 'flat-to-slope seams' --reporter expanded` | Failed before the fix: x=1600.4667 → 1558, reproducing the report |
| `apps/mobile` | `flutter test --no-pub test/glowworm/device_feedback_test.dart test/glowworm/authored_route_test.dart --reporter expanded` | 6 passed after seam fix |
| `apps/mobile` | `flutter test --no-pub test/glowworm --reporter expanded` | 31 passed before adding the extra slide-transition regression |
| `apps/mobile` | `flutter test --no-pub test/glowworm/device_feedback_test.dart --reporter expanded` | All 6 passed, including the added slide-transition regression |
| `apps/mobile` | `GLOWWORM_CAPTURE_DIR=<capture-directory> flutter test --no-pub --reporter expanded` | Final full suite: 810 passed, 1 existing skipped |
| `apps/mobile` | `flutter analyze --no-pub` | No issues |
| Repository root | `SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter bash scripts/build-desktop-playtest.sh --test` | 35 Dart adapter checks; compiled JS: 46 maps, 19 stations, 2 vehicles and cavern live-input/pause passed |
| Repository root | `python3 scripts/glowworm/verify-legacy.py` | 128 hashes, 13 P1 images, 19 old campaign entries and 4 chapter labels unchanged |
| Repository root | `git diff --check` | Passed |

SDK executable: `/Users/rione1/flutter/bin/flutter`. This revision changes
Flutter rendering and the shared Dart core; root TypeScript/API checks were
not repeated. The shared desktop runtime was explicitly recompiled and tested.

### Build and handoff / 编译与交接

- Repository root: `SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter bash scripts/glowworm/build-preview.sh` passed (17.9 s Web compile). The browser output is refreshed; no new browser interaction acceptance is claimed.
- `apps/mobile`: `flutter run --profile --no-pub --target lib/glowworm_main.dart -d 00008140-001474A13E7B001C` passed Xcode compilation (17.0 s), installed/launched (5.1 s), and connected a Dart VM service on iPhone 16 Pro. Process remains attached for retest.
- 真机新版已启动，默认全亮；可在暂停菜单关闭 **Full cave lighting · test only** 检查光源。实际滑铲手感与新版画面验收待用户反馈。
