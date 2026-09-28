# 5-1 UI, animation, lighting and river-entry revision

## Changes / 本轮修订

- `LevelHud` extracts the existing Chapters 1–4 top row without changing its
  callbacks, spacing or button styles. 5-1 uses that same component and the
  existing `SensorGameplayHint`. Only cave title text changes to light ink for
  contrast. Ordinary chapters keep their previous controls and behavior.
  / 共用原关卡顶部按钮和提示组件，洞穴标题使用浅色保持可读。
- A pending checkpoint save no longer inserts `Preparing…` or disables the
  entire pause panel. Automatic sensor reconfiguration retains the game view
  instead of briefly opening `Take a breath`; explicit pauses still open it.
  Saves retain their serialized queue and failed-save exit confirmation.
  / 后台保存不造成布局跳动或按钮闪动，传感器自动切换不短暂弹出菜单。
- Eight new walking poses reference `hero-atlas-v1.png`, with common crop size,
  foot baseline and scale. Grounded travel drives the cycle, excluding pause,
  air time and sliding. Built-in imagegen master and exact prompt are preserved
  under `art/glowworm-cavern/production/`; old frames remain available.
  / 参考原图集生成并接入八帧，按实际落地移动切换，原始素材和提示词留档。
- The headlamp rotates about its lamp pivot by up to 0.055 radians (3.15°)
  with walking cadence. Standing, airborne and reduced-motion views stay steady.
  A soft cone edge and warm fringe share the same angle and fade. Lights still
  pass through terrain. Unlit rock is nearly black instead of translucent blue;
  the small player silhouette and self-emitting stationary larvae remain.
  / 头灯随步态小幅晃动，减少动态效果时静止；无光处加深，保留微弱角色轮廓及固定光点。
- The river-entry crash was reproduced at the real depths exit: the map loaded,
  but its walking hint force-unwrapped `world.cavern`, which is null in the river
  map. An explicit ferry-approach hint and nullable cavern lookup fix the crash.
  / 白屏原因是地下河入口提示访问不存在的洞穴组件，已修复并覆盖实际切区与上船路径。

Stage identity remains
`c298ffa3ac31b0ee656c2fd62d47d7d84b4f00622b1c855e49e29670779b33df`;
four-region resumes remain compatible. There are no map, save-schema, input
threshold or old-campaign content changes. / 地图哈希未改变，四区续玩保留。

## Verification / 验证

From `apps/mobile`:

```sh
/Users/rione1/flutter/bin/flutter analyze --no-pub
GLOWWORM_CAPTURE_DIR="$PWD/build/glowworm-refinement-capture" SWAYBOUND_SENSOR_CAPTURE="$PWD/build/glowworm-refinement-capture" SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter /Users/rione1/flutter/bin/flutter test --no-pub test/glowworm
/Users/rione1/flutter/bin/flutter test --no-pub --reporter expanded
/Users/rione1/flutter/bin/flutter test --no-pub test/gameplay/motion_mechanisms_native_gameplay_test.dart --plain-name 'balance capture stops' --reporter expanded
```

- Analyzer: **no issues**. Focused suite: **41 passed**. Final full suite:
  **820 passed, one existing skip**. Logs are beside this report.
- The first full run, concurrent with workspace builds, had 819 passes and one
  failure in the pre-existing balance re-calibration timing test: progress was
  `0.04166666666666667` instead of `0` at line 330. That fixture uses a real
  `Stopwatch` and 20 ms delays. It passed alone, then the whole suite passed
  after the other builds finished. The old test and balance code were unchanged;
  scheduling sensitivity is a likely explanation, not a proven root cause.
- A gated background save keeps the menu button position and enabled state
  unchanged. A gated sensor stop at the real depths→river boundary shows no
  pause panel, resumes, and permits walking onto the boat without an exception.
- Raster checks exercise all eight distinct hero frames, paused travel distance,
  moving/steady cone differences, near-black unlit distant terrain, short-range
  light and light passing below the floor. Inspection lighting remains available.
- Existing route, sound, ferry audio-continuity, recovery, menu and original
  campaign tests pass. These are synthetic checks, not native input acceptance.

From the repository root:

```sh
PATH=/Users/rione1/.nvm/versions/node/v24.20.0/bin:/usr/bin:/bin:/usr/sbin:/sbin:/usr/local/bin SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter npm run check
SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter bash scripts/build-desktop-playtest.sh --test
/Users/rione1/.nvm/versions/node/v24.20.0/bin/node scripts/glowworm/build-art.mjs --check
/Users/rione1/.nvm/versions/node/v24.20.0/bin/node scripts/glowworm/build-level.mjs --check
python3 scripts/glowworm/verify-legacy.py
git diff --check
```

All passed. Workspace checks include 136 Web, 8 API and 45 contract tests and
builds. Desktop checks: 35 plus compiled-JavaScript coverage. Generated pack:
17 PNGs and 70 named sprites. Four maps and their hash are unchanged. Legacy
validation retains 128 content fingerprints, 13 P1 images, 19 previous campaign
entries and four chapter labels.
自动检查通过；真机视觉、输入体验和新光照的帧时间仍须用户复验。

## Visual evidence / 画面证据

These are Flutter fixture renders, not phone screenshots. HUD fixtures use the
campaign colors; desktop font substitution and synthetic author sliders remain
visible. The eight-pose contact sheet enlarges actual game-rendered poses 3×
with inspection lighting solely to show leg positions.
以下为测试渲染；八帧图放大三倍并使用检查照明，方便观察换腿，不代表正式关卡常亮。

![Shared HUD and hint](glowworm-game-hud.png)
![Stable pause panel](glowworm-pause-menu.png)
![Eight walking poses](walking-eight-poses.png)
![Unlit cave, with entrance lamp left](unlit-cave.png)
![Short cone at the same position](headlamp-only.png)

## Native review / 真机复验

Use the normal `lib/main.dart` entry, then Chapter 5 → 5-1. Check opening and
closing pause/settings, walking in both directions, lamp sway and no-light
visibility, then depths→river→manual boarding. Reduced motion should keep the
cone steady. New art and lighting remain pending user acceptance.

本轮按正式首页入口安装，重点复验菜单、双向行走、头灯晃动、无光黑暗和地下河切区上船。
没有宣称完成新的真机验收；没有执行 push、PR 或 merge。

Native packaging command:

```sh
/Users/rione1/flutter/bin/flutter run --profile --no-pub --target lib/main.dart -d 00008140-001474A13E7B001C
```

Signed Xcode build completed in 20.3 seconds. Launch initially waited while
`devicectl device info lockState` reported `passcodeRequired: true`; the user
was asked to unlock. Application launch and native performance are separate
from the successful build result.
签名构建成功；首次启动遇到手机锁屏，等待用户解锁，不把构建成功记为真机验收。

After the user unlocked, Xcode's existing debug session had already timed out.
Installed the exact signed bundle directly, without deleting application data:

```sh
xcrun devicectl device install app --device 00008140-001474A13E7B001C --timeout 60 --json-output /private/tmp/glowworm-refinement-install.json build/ios/iphoneos/Runner.app
xcrun devicectl device process launch --device 00008140-001474A13E7B001C --timeout 30 --quiet --json-output /private/tmp/glowworm-refinement-launch-final.json nz.ac.auckland.cs734.swaybound
xcrun devicectl device info processes --device 00008140-001474A13E7B001C --timeout 20 --quiet --json-output /private/tmp/glowworm-refinement-processes.json
```

Install and launch succeeded. The installed app contains the matching new
eight-frame atlas, and the process query confirmed Runner process 63943 at the
new installation URL. This confirms launch only; visual comfort, native inputs
and this build's frame performance still await the user's in-game check.
解锁后直接安装并启动新版，确认新安装路径对应的进程运行；未删除用户数据，未将启动成功等同于体验验收。
