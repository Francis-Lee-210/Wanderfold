# Four-region campaign revision / 四区域与正式章节修订

The user accepted basic testing of the previous build. This nine-point revision
changes geometry and presentation again, so new native acceptance remains open.
用户确认此前基本测试通过；本轮地图与表现已改变，需要再进行真机复验。

## Implemented / 已实现

- Sliding and standing use the same source-pixel scale; the slide is no longer
  forced into 18 px. / 滑行保持与站立一致的素材比例。
- Longer ceiling stalactites preserve their aspect ratio; isolated silk has
  visible limestone roots. / 洞顶更明显下垂，孤立丝线补接岩根。
- The mirror mechanism's deterministic deployment reveals a timber bridge
  left-to-right. / 镜面机关驱动木质桥从左向右伸展。
- The traveller's feet sit inside the hull and rise smoothly to the bank when
  walking ashore. The ferryman holds still after docking. / 主角进入船舷内，上岸
  顺接地面；靠岸后摆渡人停止划桨。
- Manual boat speed rises 20%, from 64 to 76.8 world px/s. The scenic leg is
  105 seconds, with proportional story and resume timing. / 手动船速增加 20%，
  观景缩为 105 秒并同比调整演出与恢复节点。
- Four actual maps: outside 252×36, entrance 260×36, depths 336×36, river 128×36.
  Six rests are distributed 1/2/2/1. Walking width is 848 instead of 1,974 cells.
  / 四张实际地图内保留六个检查点，步行总宽减少约 57%，陷阱交错编排。
- Official-only limits: 512×48 cells, 128 entities, 786432 canonical bytes.
  Public/editor V2 bounds remain unchanged. Previous 25 maps move to regression
  fixtures. Surface runs, cavern groups and hanging collision are cached;
  terrain is culled to the viewport; backgrounds retain source proportions.
  Animation repaints per frame without rebuilding unchanged HUD every frame.
  / 专用上限不扩大旧地图；缓存地表、实体与碰撞，按视野绘制并保持背景比例。
- Normal home, journey, settings and Chapter 5 run through `lib/main.dart`.
  The level reuses the paper menu, shared preferences, guide, restart/recovery,
  save retry and explicit leave confirmation. Predecessor unlock rules stay.
  / 正式入口恢复首页、旅程和设置，5-1 使用原关卡的菜单组件与解锁规则。

See [ADR 0003](../../adr/0003-bound-four-continuous-glowworm-regions.md) for
bounds, trust and compatibility. The changed stage identity invalidates old
5-1 in-progress resumes; completed stages and settings are retained.
新布局会使旧的 5-1 未完成续玩失效，已完成章节和设置保留。

Stage SHA-256: `c298ffa3ac31b0ee656c2fd62d47d7d84b4f00622b1c855e49e29670779b33df`.
Synthetic route: 131.8 s walking, 253.8625 s including shortest manual sailing,
boarding and scenic cruise. This is not human first-play timing and does not
justify padding the route. / 合成理想通路约 4 分 14 秒，不等于真人首次游玩时长。

## Verification / 验证

Commands in `apps/mobile`:

```sh
/Users/rione1/flutter/bin/flutter test --no-pub --reporter expanded
/Users/rione1/flutter/bin/flutter analyze --no-pub
GLOWWORM_CAPTURE_DIR="$PWD/build/glowworm-four-capture" /Users/rione1/flutter/bin/flutter test --no-pub test/glowworm
SWAYBOUND_SENSOR_CAPTURE="$PWD/build/glowworm-four-capture" SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter /Users/rione1/flutter/bin/flutter test --no-pub test/campaign/campaign_widget_test.dart --plain-name 'normal home opens'
```

- Full suite: **818 passed, 1 existing skip**. Analyzer: **no issues**.
- The focused mechanics/layout run passed 38 tests; the subsequently added menu
  and full-app tests are included in the 818-pass suite. Native sensor cleanup is
  stubbed in the full-app widget test; it is UI evidence, not native input proof.
- Boundaries reject public oversize documents, illegal official sizes, wrong
  art packs and forged JSON opt-in; six rests and second-rest cold restores pass.
- Synthetic author inputs traverse all three walking regions without teleporting
  or deaths. Pause clears held input on 568×320, 844×390 and 390×844 viewports.
- Menus test shared settings, background pause, restart choices, failed saves,
  retry, explicit unsaved-leave confirmation, home/chapter entry and exit.

Commands from repository root:

```sh
PATH=/Users/rione1/.nvm/versions/node/v24.20.0/bin:/usr/bin:/bin:/usr/sbin:/sbin:/usr/local/bin SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter npm run check
SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter bash scripts/build-desktop-playtest.sh --test
/Users/rione1/.nvm/versions/node/v24.20.0/bin/node scripts/glowworm/build-level.mjs --check
/Users/rione1/.nvm/versions/node/v24.20.0/bin/node scripts/glowworm/build-art.mjs --check
python3 scripts/glowworm/verify-legacy.py
git diff --check
```

All passed. Workspace: 136 Web, 8 API and 45 contracts tests plus builds and
static checks. Desktop: 35 Dart checks and compiled-JavaScript checks. Legacy:
128 immutable content hashes, 13 P1 images, all 19 previous campaign entries
and four chapter labels unchanged. Generation: four maps, 16 images, 62 sprites.
The first workspace check lacked the documented SDK variable at Web build;
rerunning with the variable set passed. No dependency/toolchain changes.

## Visual evidence / 画面证据

Flutter fixture captures, not phone screenshots. Title fonts use a readable
Roboto stand-in for the device Georgia face. Campaign history is test-owned;
real progress is not unlocked or overwritten by the fixture.
以下为 Flutter 测试渲染；字体有测试替代，不是手机截图或原生性能证明。

![Normal home](normal-home.png)
![Chapter five in the normal journey](chapter-five.png)
![Shared pause menu](glowworm-pause-menu.png)
![Sliding scale and hanging limestone](low-pendant.png)
![Connected deeper ceiling](ceiling-jump.png)
![Timber mirror crossing](mirror-crossing.png)
![Passenger inside the boat at the dock](docked-ferry.png)
![Scenic story beats](voyage-storyboard.png)

## Native review still required / 待真机复验

Use `flutter run --profile --no-pub --target lib/main.dart -d <device-id>` for
normal home → Play official levels → Chapter 5 → 5-1. Existing progression still
requires 4-4 to unlock 5-1. The standalone `lib/glowworm_main.dart` remains an
isolated inspection entry with four-region selection and full-light toggle.

Confirm sliding body size, silk roots while jumping, readable wooden extension,
passenger occlusion through docking, stationary guide, denser encounter pacing,
normal home/menu/settings return and frame times on the new larger regions.
Previously accepted sound behavior and scenic performance are historical
baseline evidence; they do not certify this new map build.

Native packaging on 2026-09-28: `flutter run --profile --no-pub --target
lib/main.dart -d 00008140-001474A13E7B001C` completed the signed Xcode build in
63.4 seconds. The built application contains manifest version 2 with four
regions. Swaybound is present on the paired iPhone 16 Pro (iOS 26.6.1).
Direct `devicectl` launch returned `FBSOpenApplicationErrorDomain: Locked`;
the user was asked to unlock the phone. Startup/frame performance remains
unverified until that succeeds. No application data was erased.
