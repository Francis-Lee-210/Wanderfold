# Ceiling variety and midpoint river gesture / 洞顶变化与地下河中段演出

2026-09-28 · Issue #51 · `feat/51-complex-mobile-level`

## Result / 修改结果

- **Ceilings:** four new limestone silhouettes (long fang cluster, folded curtain,
  forked pendant and broken needle shelf), alternated with fixed world positions,
  restrained size variation and mirroring. Original image proportions are kept;
  roots overlap the opaque roof, with tips above the same ordinary traversal
  envelope. River foreground pendants also use different shapes instead of
  vertically stretching one sprite. Collision and existing giant slide hazards
  are unchanged. / 四种轮廓按固定世界坐标组合，根部相连、保持比例；不改变碰撞。
- **Passenger:** the existing `hero-atlas-v1` supplies separate named body,
  right-looking head and upward-looking head rectangles. Left looks mirror only
  the head around its neck. The body stays fixed; short head-only blends connect
  the poses. Occasional four-to-six-second holds make the looks readable; the
  passenger looks up during the guide's gesture. Reduced motion removes idle
  scans and blends, retaining the meaningful upward look. The original v4
  ground walk is intact. / 复用旧版主角像素，仅头部左右观望或仰望，身体不翻转。
- **Midpoint:** the boat eases to a stop, the ferryman rests the oar, points using
  `npc-6` (row 2, column 3 of `npc-atlas-v2`), lowers his hand, retrieves the paddle
  and resumes rowing/motion. The paddle rests visibly along the gunwale during
  the pointing beat. Passengers stay behind the near hull. / NPC 复用指定指引帧，
  放桨、指引、收手、重新持桨，再继续航行。

Choreography uses the existing deterministic 0–120 story clock. Speed eases down
from 53 to 56, remains zero from 56 to 61 and eases up from 61 to 64. The plateau
therefore lasts **4.375 seconds** in the current 105-second cruise. The remaining
travel compensates smoothly, keeping the same overall duration, start berth,
final dock and end-on-foot rule. Scene/water time continues during the deliberate
stop; game pause freezes both. The existing scenic save anchors at 0/40/100/120
restore using the same new position function, and skip still lands paused at the
safe shore. No audio session, capture or ambience restart was introduced.
中段停留计入原有 105 秒；水与观景继续，游戏暂停则整体冻结。续玩节点、终点和真正
上岸完成的规则保持不变，没有修改音频或在停船时重启水声。

## Art source and cost / 图稿来源与开销

The ceiling atlas was generated with OpenAI's **built-in imagegen**, using the
existing cave-props atlas as the material/style reference. Its original
1254×1254 RGBA output is copied unchanged into the
[production master](../../../art/glowworm-cavern/production/masters/ceiling-variants-v1.png).
The [exact prompt](../../../art/glowworm-cavern/production/prompts/ceiling-variants-v1.txt)
and master SHA-256 are retained. No external download or pixel editing occurred.
The head and NPC poses are reused from existing original atlases, not generated
again. Every prior asset hash and sprite rectangle is unchanged.
内置 imagegen 生成钟乳石，原图与提示词入库；主角和 NPC 不重绘，所有旧素材保持。

The pack contains **19 images / 78 named rectangles**, adding about **6 MiB** of
decoded RGBA for the ceiling atlas; source texture total is about **114.01 MiB**.
These are arithmetic texture estimates, not measured process/GPU memory. Culling
bounds visible roof pieces; head/guide blend layers are small and only occur
around transitions. Native frame timing and user visual approval remain pending.
仅新增约 6 MiB 解码纹理；不额外加载角色图片。真机性能和美术验收仍需用户检查。

## Visual checks / 渲染检查

These are Flutter raster fixtures, not photographs or native screenshots.
The boat detail strip shows left, right and upward looks plus the requested
pointing pose. The six-frame scene shows approach to the stop, rested paddle,
pointing hold, return to the paddle and renewed sailing. Body/head attachment,
NPC scale, hull masking and ceiling roots were visually checked.
以下为 Flutter 渲染，展示左右观望、仰望和停船指引的顺序，已查看接缝及遮挡。

![Original head pixels and pointing pose](boat-heads-pointing.png)
![Midpoint stop sequence](midriver-stop.png)
![Ceiling shapes under inspection lighting](standing-phone-1-inspection.png)
![Ceiling shapes under normal darkness](standing-phone-1-dark.png)

## Commands and results / 命令与结果

From `apps/mobile`:

```sh
/Users/rione1/flutter/bin/dart format lib/gameplay/glowworm/scenic_ferry.dart lib/gameplay/glowworm/sectioned_run.dart lib/gameplay/glowworm/gouache_scene.dart lib/gameplay/glowworm/gouache_scenery.dart test/glowworm/scenic_ferry_test.dart
GLOWWORM_CAPTURE_DIR="$PWD/build/river-gesture-captures" SWAYBOUND_SENSOR_CAPTURE="$PWD/build/river-gesture-captures" SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter /Users/rione1/flutter/bin/flutter test --no-pub test/glowworm test/prototypes/glowworm/prototype_sound_features_test.dart --reporter expanded
/Users/rione1/flutter/bin/flutter analyze --no-pub
/Users/rione1/flutter/bin/flutter test --no-pub --reporter expanded
/Users/rione1/flutter/bin/flutter build ios --profile --no-pub --target lib/main.dart
```

Focused suite **65 passed**. Full mobile suite **835 passed, one existing skip**.
Analyzer: **no issues**. New tests cover continuous monotonic travel, the full stop,
pause/resume, restored scenic positions, eventual departure, safe docking, roof
attachment/proportions/camera stability, and rendering of the original poses.
Existing tests retain total-duration, final-on-foot and audio-lifecycle coverage.

From the repository root:

```sh
PATH=/Users/rione1/.nvm/versions/node/v24.20.0/bin:/usr/bin:/bin:/usr/sbin:/sbin:/usr/local/bin SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter npm run check
SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter bash scripts/build-desktop-playtest.sh --test
/Users/rione1/.nvm/versions/node/v24.20.0/bin/node scripts/glowworm/build-art.mjs --check
/Users/rione1/.nvm/versions/node/v24.20.0/bin/node scripts/glowworm/build-level.mjs --check
python3 scripts/glowworm/verify-legacy.py
git diff --check
```

Assets/maps/legacy passed: 19 matching images, 78 rectangles; four region maps
retain stage hash `c298ffa3ac31b0ee656c2fd62d47d7d84b4f00622b1c855e49e29670779b33df`;
128 legacy content hashes, 13 P1 images and 19 previous campaign entries remain
unchanged. Root checks passed: 136 Web / 8 API / 45 contract tests, lint,
typechecks and all workspace builds. Desktop validation passed 35 runtime checks
and the compiled JavaScript bridge. The signed normal-entry profile iOS build
completed in 25.0 seconds (72.0 MB reported bundle) and installation succeeded
with existing app data preserved. Native launch status is recorded below.

## Device acceptance / 真机待验收

1. In both walking cave regions, check the varied roof silhouettes while walking
   and jumping, with no floating roots or new visual obstruction of hazards.
   / 洞穴行走和跳跃时检查形状、根部连接及陷阱可读性。
2. On the river, observe left/right head turns without body reversal. Around the
   middle, verify a clear short stop, the exact upward-pointing pose, a raised
   passenger gaze and resumed rowing/forward travel. / 检查主角观望及停船指引顺序。
3. Pause during the stop, continue, and try skip/resume. Check uninterrupted water
   ambience and frame timings on the actual phone. / 检查暂停恢复、跳过、水声和帧时间。

No push, pull request or merge is authorized or performed. / 仅本地阶段保存。


## Native handoff / 真机交付

Installation succeeded without removing app data. The initial launch was blocked
by iOS because the phone was locked (`CoreDeviceError 10002`, underlying
`FBSOpenApplicationErrorDomain 7: Locked`). The user was asked to unlock. No
successful native launch or visual/performance acceptance is claimed here.
安装成功且保留存档；首次启动被锁屏阻止，已请求解锁，仍待实际运行与用户验收。

```sh
# Install from apps/mobile; launch from the repository root.
xcrun devicectl device install app --device 00008140-001474A13E7B001C --timeout 60 --quiet --json-output /private/tmp/glowworm-gesture-install.json build/ios/iphoneos/Runner.app
xcrun devicectl device process launch --device 00008140-001474A13E7B001C --timeout 30 --quiet --json-output /private/tmp/glowworm-gesture-launch.json nz.ac.auckland.cs734.swaybound
```
