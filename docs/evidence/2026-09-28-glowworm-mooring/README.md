# Sheltered mooring and retained walk / 凹湾泊位与旧版步态

2026-09-28 · Issue #51 · `feat/51-complex-mobile-level`

## Implemented / 已实现

The intermediate mooring now uses a connected limestone wall and bank with a
low timber landing, small warm lantern, rope bollard and submerged irregular
roots. The original image-generation outputs and exact requests are preserved
in the [production pack](../../../art/glowworm-cavern/production/README.md).
`river-cove-v2` is selected; v1 remains a superseded candidate. No image pixel
editing was applied. The renderer clips the right edge to an irregular rock
outline and adds six narrow broken-reflection bands and small water highlights.
泊位连接洞壁，采用低木台、暖灯、缆绳柱与不规则浸水岩脚，原图及提示词可追溯。

The guide waits at y=754 instead of y=716. The gangway crosses less than 60 world
pixels and drops 11 pixels to the boat. During the existing three-second boarding
phase it deploys first, stays extended while the guide walks, then retracts after
the guide settles into the boat. The bank renders behind the boat and the near
hull remains in front of both passengers. No map, collision, checkpoint, save,
audio, boat speed, or scenic-duration change is included.
木台降低，短跳板高差缩至 11 逻辑像素；先展开、后登船，坐稳收回再开船。

The user rejected the new independently generated walking alternatives because
they differed visibly from the old character. The `hero-walk-v4` eight poses,
source rectangles, foot alignment and playback are restored exactly to the prior
commit. Existing image and sprite definitions are unchanged. The v2/v4 client
PNGs are byte-identical to HEAD before this milestone; the new walk alternatives
are neither exported nor loaded. Walking smoothness is still open, not accepted.
用户认为新步态与旧版差别明显；保留旧版 v4 八帧和原播放方式，不接入新姿势，
不将行走连贯性标记为已验收。

The pack now loads 18 PNGs / 71 named sprites. The cove adds one 1536×1024 texture,
6 MiB decoded RGBA, bringing the source texture estimate to 108.01 MiB. This is
not a measurement of process/GPU memory. Mooring draws are culled outside view;
the reflection reuses the same image. No extra walk frames or animation textures
are loaded. Actual phone performance remains for native verification.
新增凹湾增加 6 MiB 解码纹理；未增加行走帧。实际进程内存与帧时间待真机复验。

## Visual fixture / 渲染检查

The following is a 1200×900 Flutter raster fixture, not an iPhone screenshot.
Read left-to-right, top-to-bottom: approach, stopped with gangway retracted,
early boarding, crossing the gangway, settled with gangway retracting, departure.
The six views were visually reviewed for bank/boat ordering, water contact,
path continuity and hull masking. New mooring art still needs user acceptance.
以下为 Flutter 渲染分镜：接近、停靠、开始登船、经过跳板、坐稳收板、驶离。
自动渲染和人工查看不替代用户真机美术验收。

![Approach, boarding and departure](cove-boarding-sequence.png)

## Exact checks / 实际检查命令

From `apps/mobile`:

```sh
/Users/rione1/flutter/bin/dart format lib/gameplay/glowworm/gouache_mooring.dart lib/gameplay/glowworm/gouache_scene.dart lib/gameplay/glowworm/gouache_scenery.dart test/glowworm/gouache_mooring_test.dart
/Users/rione1/flutter/bin/flutter analyze --no-pub
GLOWWORM_CAPTURE_DIR="$PWD/build/cove-final-captures" SWAYBOUND_SENSOR_CAPTURE="$PWD/build/cove-final-captures" SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter /Users/rione1/flutter/bin/flutter test --no-pub test/glowworm test/prototypes/glowworm/prototype_sound_features_test.dart --reporter expanded
/Users/rione1/flutter/bin/flutter test --no-pub --reporter expanded
/Users/rione1/flutter/bin/flutter build ios --profile --no-pub --target lib/main.dart
```

Formatting: unchanged. Analyzer: no issues. Focused suite: **61 passed**.
Full suite: **831 passed, one existing skip**. The first focused invocation
omitted `SWAYBOUND_FLUTTER_SDK`, so the UI fixture could not find its font;
rerunning with the required environment passed. The new boarding check verifies
that the guide waits for the ramp, follows its slope and settles before retraction.

From the repository root:

```sh
PATH=/Users/rione1/.nvm/versions/node/v24.20.0/bin:/usr/bin:/bin:/usr/sbin:/sbin:/usr/local/bin SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter npm run check
SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter bash scripts/build-desktop-playtest.sh --test
/Users/rione1/.nvm/versions/node/v24.20.0/bin/node scripts/glowworm/build-art.mjs --check
/Users/rione1/.nvm/versions/node/v24.20.0/bin/node scripts/glowworm/build-level.mjs --check
python3 scripts/glowworm/verify-legacy.py
git diff --check
```

Art/map/legacy checks passed: 18 matching client images, 71 sprites, four regions;
stage hash `c298ffa3ac31b0ee656c2fd62d47d7d84b4f00622b1c855e49e29670779b33df`
unchanged; 128 legacy content hashes, 13 P1 images and 19 earlier campaign entries
preserved. Root checks passed: 136 Web, 8 API and 45 contract tests, lint,
typechecks and all workspace builds. Desktop validation passed 35 runtime checks
and the compiled JavaScript bridge. The signed normal-entry iOS profile build
completed in 24.5 seconds (70.6 MB reported app bundle).

## Native acceptance still pending / 待真机确认

- Sail to the cove: the bank should read as part of the cave wall, not a floating
  rectangle. / 确认岩岸与洞壁相连，不再像孤立方块。
- Watch the whole stop/board/depart sequence: feet follow the deck and short ramp,
  the ramp retracts before movement, and the hull masks seated passengers.
  / 检查脚底、跳板时序、坐入船内及船舷遮挡。
- Confirm the old traveller design is retained; this change does not claim to
  solve the remaining walking smoothness concern. / 确认沿用旧角色与原步态。
- Check water continuity and phone frame timing during the scene; automated
  raster fixtures do not establish native audio or performance acceptance.
  / 检查水声连续性和真机帧时间，自动测试不等同真机验收。


## Native handoff / 真机交付状态

The profile app was installed successfully on the paired iPhone, preserving app
data. Launch was refused because the phone is locked (`CoreDeviceError 10002`,
underlying `FBSOpenApplicationErrorDomain 7: Locked`). The user was asked to
unlock. Installation success does not establish a running app, native audio
recovery, visual acceptance or measured frame timing.
新版已安装，存档保留；启动因 iPhone 锁屏被 iOS 拒绝，已提示解锁。

```sh
# Install from apps/mobile; launch from the repository root.
xcrun devicectl device install app --device 00008140-001474A13E7B001C --timeout 60 --quiet --json-output /private/tmp/glowworm-cove-install.json build/ios/iphoneos/Runner.app
xcrun devicectl device process launch --device 00008140-001474A13E7B001C --timeout 30 --quiet --json-output /private/tmp/glowworm-cove-launch.json nz.ac.auckland.cs734.swaybound
```

This is a local milestone only. No push, PR or merge was performed.
仅本地阶段提交，没有 push、PR 或 merge。
