# 5-1 device-feedback revision / 5-1 真机反馈修订

The user reported 13 issues on the first production iPhone trial. This report
tracks repairs and their evidence; automated checks do not imply renewed device
or visual acceptance. / 首轮正式真机试玩反馈 13 项问题；修复检查与用户复验分别记录。

## Milestone 1: correctness / 第一阶段：基础修复

- Character crop boxes included preceding-row boot pixels. Tightened old crops,
  added a dedicated four-frame walk strip and disabled atlas mipmap bleed.
  / 修正角色裁切，引入独立换腿行走帧。
- Terrain now tiles from stable world run origins, not the camera's first tile;
  cap and slope fills share clipped physical surfaces. / 修复地块随镜头重新铺贴的闪动。
- Bridges still use the existing `MechanismSimulation` implementations. Ordinary
  levels enter explicit aiming stations; 5-1 continuously receives sensor input.
  Added stage-scoped deliberate input gates: neutral then right tilt for folding,
  away from N then back to N for compass. Slide requires neutral, then >420 input
  for 125 ms. Upright tilt uses normalized lateral gravity rather than unstable
  `atan2(x, -z)`. Existing ordinary-level detector defaults are unchanged.
  / 保留旧桥梁模拟；5-1 连续输入需明确手势，侧向重力算法避免竖直持机抖动放大。
- Headlamp lasts six seconds; origin follows the hood lamp. Keeping relative
  rotation available across cave sections avoids restarting the microphone at
  the mirror reach. The optional mirror shelf is two tiles above the main route.
  / 头灯 6 秒、发光点对齐；镜面段不中断声音会话；镜桥降低并补台阶。
- Boat bow stops at x=3740 before the x=3744 bank; player begins disembark at
  x=3622 on the supported deck. Shore touch controls are explicitly restored.
  NPC faces its boarding direction and uses integrated hands/paddle frames.
  / 船停岸前，由玩家沿船面上岸；恢复靠岸触控按钮，修正 NPC 朝向与握桨。

Checks from `apps/mobile` / 已执行检查：

```sh
flutter test --no-pub test/glowworm --reporter expanded
GLOWWORM_CAPTURE_DIR=<this-directory> flutter test --no-pub --reporter expanded
flutter analyze --no-pub
```

First milestone: **27 focused checks; 805 full-suite passes, 1 existing skip**.
See `milestone-1-flutter-tests.txt`. `pasture.png`, `cave.png`, and `hall.png`
are generated runtime captures, not physical-device screenshots.
第一阶段专项 27 通过，完整回归 805 通过、1 项原有跳过；截图是运行时渲染证据。

## Milestone 2: encounters and scenery / 第二阶段：路线与观景

All 24 walking reaches now have separate encounter layouts and hints. Their
combined width drops from 3,072 to 1,974 cells (35.7%). Six rests remain. Pointed
limestone, no-jump silk, low slide passages, interrupted crumbling islands and
currents with different periods provide distinct combinations. The whole route
is traversed using ordinary movement and derived author signals without player
teleportation; the optional low mirror route has a separate climb/solve/return
check. This establishes a possible route, not human difficulty acceptance.
24 段独立编排，减少 35.7% 横向格数；保留六次休息，路线可行性和人类难度分开判断。

The 120-second voyage now has six visible beats, continuous parallax, a slow
hall reveal, varied colonies and safe silk, passing islands, two waterfalls,
moving reflections/wake and an exit reveal. Reduced motion retains progression
while freezing decorative animation and removing the zoom. The raised NPC
pier is behind the boat lane; its boarding gangway disappears before sailing.
NPC walk/rowing frames and hero gaze make the transition visible.
120 秒观景保留六个变化节点；后景高岸与临时跳板避免船体穿过码头。

`lib/glowworm_main.dart` remains a separate preview save. A changed stage hash
starts a fresh test rather than throwing on the previous checkpoint. Its pause
menu offers **Test section · fresh run**, only in diagnostics/non-release use.
Choose 1 (pasture), 4 (folding), 6 (compass), 14 (low arch), 16 (mirror) or
25 (ferry) and Continue. This creates a fresh test run, not campaign progression.
测试入口使用独立存档；段落选择仅用于复验，不是正式关卡的跳关机制。

All 13 observations have implementation changes; user/device re-acceptance is
still pending. Original normal campaign assets and map identities are retained.
13 项均有对应修订，但全部仍待用户新版真机复验。

## Final automated verification / 最终自动验证

Revision map hash: `5560e9347d776b7d438ea7b38eb93e8e633d2db3dde2d60f77a3d854deabce3f`.

Commands below were run with `/Users/rione1/flutter/bin` and Node 24.20.0.
`GLOWWORM_CAPTURE_DIR` was set to this evidence directory for the Flutter tests.

| Working directory | Exact command (SDK on PATH) | Observed result |
| --- | --- | --- |
| `apps/mobile` | `flutter test --no-pub test/glowworm --reporter expanded` | 29 passed |
| `apps/mobile` | `flutter test --no-pub --reporter expanded` | 807 passed; 1 existing skipped |
| `apps/mobile` | `flutter analyze --no-pub` | No issues |
| Repository root | `npm run check` | Passed lint, typecheck, Web 136 tests, API 8 tests, builds |
| Repository root | `SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter bash scripts/build-desktop-playtest.sh --test` | 35 Dart adapter checks; compiled JS: 46 maps, 19 stations, 2 vehicles, cavern live tilt/sound/pause passed |
| Repository root | `node scripts/glowworm/build-art.mjs --check` | 14 images / 61 sprite rectangles checked in both clients |
| Repository root | `node scripts/glowworm/build-level.mjs --check` | All 25 sections and manifest valid |
| Repository root | `python3 scripts/glowworm/verify-legacy.py` | 128 hashes, 13 P1 images, 19 older campaign entries and 4 chapter labels unchanged |
| Repository root | `SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter bash scripts/glowworm/build-preview.sh` | Independent browser preview compiled |
| Repository root | `git diff --check` | Passed |

The desktop cavern scenarios were updated from the old exit coordinate and
18-second light to the revised low-arch approach, deliberate neutral/tilt and
six-second headlamp. Both Dart and compiled-JavaScript execution were rerun.
桌面回归同步更新了旧地图位置与旧灯光时长，并重新验证编译后的执行结果。

`voyage-storyboard.png` shows the actual runtime at six voyage beats;
`boarding.png` checks the intermediate mooring, gangway and NPC facing.
`route-timing.json` records a 435.95-second synthetic ideal route. This excludes
human observation, optional exploration and failures; the historic 12–15 minute
target is not grounds for adding empty distance. Browser compilation and canvas
captures are not native-device acceptance or measured iPhone performance.

## Observation coverage / 13 项反馈对应修改

| User item | Implemented change | Remaining manual check |
| --- | --- | --- |
| 1, 10 | Tight hero crops; separate alternating walk frames for hero/NPC | Leg clarity and any remaining stray pixels on phone |
| 2, 7 | World-anchored, clipped terrain fills/caps; camera-boundary pixel regression | Movement over pasture and cave slopes |
| 3 | Stable upright lateral tilt; deliberate station and slide arming; old mechanism core retained | Still phone never slides/locks; intentional gestures work |
| 4 | Six-second headlamp and hood-aligned light origin | Stand, walk and slide lamp placement |
| 5, 12 | Scrolling depth layers, rock/ceiling variation, staggered terrain | Readable forward motion and visual variety |
| 6 | Continuous cave microphone configuration; optional low mirror route with steps | Sound at entry and optional climb/solve/return |
| 8 | Raised background bank; temporary gangway; facing-correct boarding and integrated hands/paddle | Full boarding and rowing transition |
| 9 | Bow stops before bank; supported deck; restored touch controls | Walk off the boat to completion |
| 11 | 35.7% shorter walking maps; separate encounters and readable hazard combinations | Human difficulty, fairness and pacing |
| 13 | Six voyage beats, moving depth, waterfalls, reflections and exit reveal | Scenic interest and 120-second pacing |

No push, pull request or merge was performed. Native launch follows the checked
local milestone; renewed user acceptance and device performance remain pending.
未推送、未提 PR、未合并；新版真机验收与性能仍待用户实际测试。

### Native handoff / 真机交接

`flutter run --profile --no-pub --target lib/glowworm_main.dart -d 00008140-001474A13E7B001C`
from `apps/mobile`: Xcode build passed (17.5 s); install/launch completed (8.3 s),
and a Dart VM service connected on the paired iPhone 16 Pro. This confirms build
and startup only. User retest, physical gesture reliability, perceived animation
and final device frame timing remain open. The profile process stays attached.
新版已在 iPhone 16 Pro 启动并保持日志连接；不等于 13 项用户验收通过。
