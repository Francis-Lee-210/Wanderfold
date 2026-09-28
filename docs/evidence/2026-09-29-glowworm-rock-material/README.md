# Restore the original limestone character / 恢复原岩石质感

2026-09-29 · Issue #51 · `feat/51-complex-mobile-level`

## Change / 修改

The user found the new continuous fill insufficiently rocky and requested the
earlier appearance. `pasture-bedrock` now refers to the exact original
`grass-fill` rectangle in `terrain-atlas-v1`: `[893,545,671,300]`. Its 240×128
world-pixel tile size restores the earlier large limestone facets, fissures and
moss instead of the fine-grain `grass-bedrock-v3` texture.
用户要求恢复先前岩石观感；复用原图集的岩层和原岩块尺度，替换细颗粒填充。

The first render-only trial exposed four-way mirrored motifs; a staggered trial
then exposed hard horizontal row cuts. The final treatment keeps strata upright,
alternates horizontal facing, offsets alternate rows by half a tile and blends
only a 24-pixel vertical overlap. The remaining facets stay sharp. Both clients
read the same pattern, scale and overlap values from the manifest. Web caches
the faded tile; Flutter isolates the visible rows for compositing.
试绘发现四向对称图案及横向接线；最终不倒置岩层，错位铺贴并只在窄重叠带过渡。

Continuous solid/slope masks, independent flat/up/down surface ribbons, stable
world texture phase and all terrain collision remain unchanged. Cave and river
materials, characters, new spikes, audio and input are untouched. Source atlas
pixels were not edited. No image generation or new texture was required.
保留连续地形轮廓、独立坡面和固定世界纹理坐标；不改地图、角色、输入或原图像素。

The rejected v3 master and prompt remain under `production/`; its two client
exports and manifest load entry were removed. The selected pack now has
**20 images / 83 named rectangles**, about **120.01 MiB** of source RGBA,
approximately 6 MiB less than the previous revision. This excludes GPU copies
and compositing surfaces and is not a measured process-memory result.
v3 原图和提示词留档，不再加载；解码量约减少 6 MiB，不能等同于实际进程内存降幅。

## Visual verification / 视觉检查

Six outdoor slopes were visually reviewed in existing Flutter phone fixtures,
including both endpoints and their fill. These are raster fixtures, not native
screenshots. Installed Chrome also rendered six actual shared terrain views
with zero page errors; the temporary browser fixture was then removed.
六处坡道的移动端渲染图与浏览器地形图均已检查，真机审美与帧时间仍待用户复验。

![Six phone-aspect slopes](six-slopes.png)

![Web terrain views](web-slopes.png)

## Verification commands / 检查命令

From `apps/mobile`:

```sh
/Users/rione1/flutter/bin/dart format lib/gameplay/glowworm/gouache_terrain.dart
GLOWWORM_CAPTURE_DIR="$PWD/build/terrain-rock-captures" SWAYBOUND_SENSOR_CAPTURE="$PWD/build/terrain-rock-captures" SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter /Users/rione1/flutter/bin/flutter test --no-pub test/glowworm/terrain_layout_test.dart test/glowworm/gouache_assets_test.dart test/glowworm/gouache_scene_test.dart --reporter expanded
/Users/rione1/flutter/bin/flutter test --no-pub --reporter expanded
/Users/rione1/flutter/bin/flutter analyze --no-pub
```

- Focused rendering/geometry suite: **12 passed**, including the existing
  camera-boundary pixel comparison and all six slope joins.
- Full Mobile suite: **841 passed, one existing skip**.
- Static analysis: **no issues**.

From the repository root:

```sh
PATH=/Users/rione1/.nvm/versions/node/v24.20.0/bin:/usr/bin:/bin:/usr/sbin:/sbin:/usr/local/bin SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter npm run check
SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter bash scripts/build-desktop-playtest.sh --test
/Users/rione1/.nvm/versions/node/v24.20.0/bin/node scripts/glowworm/build-art.mjs --check
/Users/rione1/.nvm/versions/node/v24.20.0/bin/node scripts/glowworm/build-level.mjs --check
python3 scripts/glowworm/verify-legacy.py
git diff --check
```

- Workspace: **138 Web / 8 API / 45 contract tests**, lint, typechecks and builds passed.
- Desktop: **35 checks**, compiled JavaScript bridge and cavern checks passed.
- Art: **20 matching client images / 83 valid rectangles**; pattern/overlap checked.
- Maps: four regions unchanged, stage hash
  `1a28ea49efc5d4e7745fd666ab109a351e543813973cf20e044c509f692108e7`.
- Legacy checks: **128 hashes, 13 P1 images and 19 previous campaign entries unchanged**.

## Compatibility and acceptance / 兼容与验收

This visual revision preserves the current 5-1 in-progress resume identity.
Inspect moving terrain, slope joins and frame pacing on the phone; aesthetic
acceptance remains with the user. The earlier cave, river and controls do not
need new behaviour approval for this material-only change.
当前 5-1 续玩身份保留；真机重点检查移动中的岩面、坡道接缝和帧时间。

## Native handoff / 真机交付

Normal-entry profile build succeeded in **20.8 seconds**, reported bundle
**74.3 MB**. Installation preserved app data, and launch succeeded as process
**64753**, using the same application directory returned by this installation.
This is build/install/launch evidence; native appearance and performance remain
for user review. Only one checked local milestone is saved; no push, PR or merge.
正式入口已构建、安装并启动，保留应用数据；实际视觉和性能待复验，仅保存本地阶段提交。

```sh
# From apps/mobile:
/Users/rione1/flutter/bin/flutter build ios --profile --no-pub --target lib/main.dart
xcrun devicectl device install app --device 00008140-001474A13E7B001C --timeout 60 --quiet --json-output /private/tmp/glowworm-rock-install.json build/ios/iphoneos/Runner.app
# From the repository root:
xcrun devicectl device process launch --device 00008140-001474A13E7B001C --timeout 30 --quiet --json-output /private/tmp/glowworm-rock-launch.json nz.ac.auckland.cs734.swaybound
```
