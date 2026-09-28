# River colonies and exposed paddles / 地下河光点与船桨遮挡

2026-09-29 · Issue #51 · `feat/51-complex-mobile-level`

## Result / 修改结果

The user confirmed that the boarding cove is correct. Its connected rock wall,
landing, gangway and geometry are retained. River ceiling dressing now uses
11 fixed formations instead of three, reusing all four existing silhouettes at
their original proportions. The cove's 1440–2040 world-coordinate interval stays
clear. Distant groups gain a fifth light point; near formations carry their own
small colonies and short beaded threads, drawn after the rock. Source-alpha
checks ensure colony anchors lie on opaque stone. Background light remains
correctly occluded by foreground rock.
用户确认登船凹湾正常，保留其洞壁、木台和跳板。地下河复用四种钟乳石，由三组增至
十一组，保留比例与凹湾空隙；远处增补光点，近处岩体表面增加小光点和少量短垂丝。

The near hull previously hid the paddle together with the guide's lower body.
An authored polygon now repaints only each rowing frame's exposed shaft/blade
over the hull, with the exact same source pixels, transform and transition
opacity as the guide. Hands remain connected and boots remain occluded. The
rested paddle is also drawn over the gunwale during the pointing beat. Existing
rowing/pointing timing, the docked static pose, passenger head turns, old v4
ground walk, level/save identity and audio lifecycle are unchanged.
前侧船舷原先把桨叶和人物下半身一起遮住。现在只将原划桨帧中的桨杆和桨叶重绘到
船舷前方，保持同一变换与透明度，手不脱桨、腿不露出；指引时横放的桨同样可见。

No new image or sprite rectangle is loaded: the pack remains **19 images / 78
rectangles**. World-space culling limits visible formations and their colonies.
There are additional bounded draw calls, so native frame timing still needs
measurement; automated rendering does not establish device performance.
没有增加纹理资源；新增绘制受视野裁剪限制，实际帧时间仍待真机测量。

## Visual evidence / 渲染证据

These are Flutter raster fixtures at an 874×402 logical phone viewport, not
native screenshots. Each sheet has two columns and three rows, read left to
right, top to bottom. The detail sheet uses a 2.7× crop to inspect paddle/hand
and hull/body relationships. Both sheets were visually inspected.
以下是 Flutter 渲染检查图，按从左到右、从上到下阅读；不是实机截图。

The close-up shows both rowing frames, resting, pointing, rowing again and the
stationary docked pose. No boot is repainted in front of the hull.

![Paddle strokes and resting pose](paddle-layering.png)

The full scenes show story-clock positions 0, 24, 48, 76, 106 and 120 along the
existing 105-second cruise. The confirmed cove remains intact.

![River formations and colonies](river-colonies.png)

## Commands and results / 命令与结果

From `apps/mobile`:

```sh
/Users/rione1/flutter/bin/dart format lib/gameplay/glowworm/gouache_paddle.dart lib/gameplay/glowworm/gouache_scene.dart lib/gameplay/glowworm/gouache_scenery.dart test/glowworm/river_scenery_paddle_test.dart
GLOWWORM_CAPTURE_DIR="$PWD/build/river-paddle-captures" SWAYBOUND_SENSOR_CAPTURE="$PWD/build/river-paddle-captures" SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter /Users/rione1/flutter/bin/flutter test --no-pub test/glowworm test/prototypes/glowworm/prototype_sound_features_test.dart --reporter expanded
/Users/rione1/flutter/bin/flutter test --no-pub --reporter expanded
/Users/rione1/flutter/bin/flutter analyze --no-pub
```

- Focused suite: **68 passed**.
- Full mobile suite: **838 passed, one existing skip**.
- Final analyzer: **no issues**. A missing-braces lint in the new pixel test was
  fixed after the full suite; formatting and analysis then passed. This was a
  test-only brace correction with no logic change.
- New raster regressions verify both blades survive an opaque hull while boots
  stay hidden; all four formation types retain proportions and leave the cove
  clear; colony anchors lie on opaque rock and the rendered lights are visible.
  Six-beat phone fixtures cover the scenic route and paddle choreography.

From the repository root:

```sh
PATH=/Users/rione1/.nvm/versions/node/v24.20.0/bin:/usr/bin:/bin:/usr/sbin:/sbin:/usr/local/bin SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter npm run check
SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter bash scripts/build-desktop-playtest.sh --test
/Users/rione1/.nvm/versions/node/v24.20.0/bin/node scripts/glowworm/build-art.mjs --check
/Users/rione1/.nvm/versions/node/v24.20.0/bin/node scripts/glowworm/build-level.mjs --check
python3 scripts/glowworm/verify-legacy.py
git diff --check
```

Root checks passed: **136 Web / 8 API / 45 contract tests**, lint, typechecks and
workspace builds. Desktop validation passed **35 runtime checks** and the
compiled JavaScript bridge. Art validation passed for 19 matching images and 78
rectangles. Four regions retain stage hash
`c298ffa3ac31b0ee656c2fd62d47d7d84b4f00622b1c855e49e29670779b33df`.
All 128 legacy hashes, 13 P1 images and 19 previous campaign entries remain
unchanged. Diff whitespace validation passed.

## Native follow-up / 真机复验

User acceptance remains open: inspect small near-rock lights along the river, both rowing poses outside
the near hull, the rested paddle during pointing, and static rowing at the final
dock. Check animation transitions and frame pacing on the actual phone.
真机需检查沿途岩体光点、两种划桨姿态、指引时放桨、靠岸后停止动作，以及帧时间。
Only one checked local milestone is intended. No push, PR or merge.

## Native handoff / 真机交付

The normal-entry signed profile build succeeded in **39.9 seconds** (72.0 MB
reported bundle). Installation preserved the existing app data. Launch succeeded
on the paired iPhone, process **64507**, from the same application directory
returned by this installation. This proves build/install/launch, not native
visual acceptance or measured performance.
正式入口 profile 构建、安装和启动成功，保留存档；真机视觉与性能验收仍待用户反馈。

```sh
# From apps/mobile:
/Users/rione1/flutter/bin/flutter build ios --profile --no-pub --target lib/main.dart
xcrun devicectl device install app --device 00008140-001474A13E7B001C --timeout 60 --quiet --json-output /private/tmp/glowworm-paddle-install.json build/ios/iphoneos/Runner.app
# From the repository root:
xcrun devicectl device process launch --device 00008140-001474A13E7B001C --timeout 30 --quiet --json-output /private/tmp/glowworm-paddle-launch.json nz.ac.auckland.cs734.swaybound
xcrun devicectl device info processes --device 00008140-001474A13E7B001C --timeout 20 --quiet --json-output /private/tmp/glowworm-paddle-processes.json
```
