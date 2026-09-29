# Rock detail, grass-only surfaces and directional dissolution

2026-09-29 · Issue #51 · `feat/51-complex-mobile-level` · validated as working-tree
changes above `601e802`. The initial handoff remained uncommitted as requested.
The user subsequently authorised a commit including `THEME_LEVEL_GUIDE.md` and
preparation of a PR, stopping before publication. No merge is authorised.
本轮初次交付未提交；用户后续授权包含通用指南的 commit 和 PR 准备，停在发布前。

## Result / 修改

- Keep the accepted original limestone atlas and 240×128 world scale. Restrict
  colour mixing to the central 5.76 pixels of the existing 24-pixel row overlap;
  tile spacing and world coordinates stay fixed. Flutter uses high-quality fill
  sampling. Web's masked tile now retains its 671×300 source resolution rather
  than being reduced to 240×128 before drawing on high-DPI displays.
- Generate `grass-surfaces-v3` from the previous grass atlas and K01 v3. The
  three independent ribbons contain olive/gold grass, uneven tufts and hanging
  grass edges. Remove the old visible stone/flower rim. A configurable 20-pixel
  upper allowance keeps tall blades instead of cutting them to a flat line.
- Replace Mobile 5-1's instant disappearance/radial dots with a D01 row-one
  effect: the current pose erodes from its back towards its front and hood,
  with warm ivory/gold flakes trailing backwards. The facing transform mirrors
  the entire effect. Reduced motion limits drift and particle count. No new
  character texture; maximum 42 scheduled flakes, or 18 with reduced motion.

保留现有石灰岩美术，改进采样与接缝；草带改为长短不一的纯草。
死亡时保留原角色轮廓，从背部向前消散，头部前缘稍后消失，碎屑向后飘。

The new master is copied byte-for-byte from built-in OpenAI imagegen output;
no source-pixel postprocessing was applied. [Master](../../../art/glowworm-cavern/production/masters/grass-surfaces-v3.png)
and [exact prompt](../../../art/glowworm-cavern/production/prompts/grass-surfaces-v3.txt)
are retained. Earlier v2 source/prompt remain archived, while its two unused
client exports are removed. Still **20 loaded images / 83 rectangles** and
approximately **120.01 MiB** of source decoded RGBA. This is not a device memory
measurement. Web's fill cache gains about 0.65 MiB versus its old size.

Map/collision data, independent slopes, spikes, cave/river layouts, current
walk frames, audio and sensor input are unchanged. The existing 0.45-second
death recovery remains. Stage hash stays
`1a28ea49efc5d4e7745fd666ab109a351e543813973cf20e044c509f692108e7`;
current checkpoint continuation remains compatible.
地图、碰撞、机关、音频、步态及续玩身份保留；本次仅改地形和死亡呈现。

## Visual evidence / 视觉证据

Flutter raster fixtures cover all six outdoor slopes at 874×402 per panel.
The D01 storyboard uses original hero pixels, five progress points in both
directions. Installed Chrome rendered the actual shared terrain code at 2×
device pixel ratio, six views, **zero page errors**. These are automated render
captures, not iPhone screenshots. Native aesthetics and frame pacing remain
for user review. The temporary browser page/server were removed/stopped.

![Six Mobile slope views](six-slopes.png)

![D01 direction and progress](death-d01-storyboard.png)

![Six Web views at 2x](web-slopes-2x.png)

## Checks / 检查

From `apps/mobile`:

```sh
/Users/rione1/flutter/bin/dart format lib/gameplay/glowworm/gouache_assets.dart lib/gameplay/glowworm/gouache_terrain.dart lib/gameplay/glowworm/gouache_scene.dart lib/gameplay/glowworm/gouache_dissolve.dart test/glowworm/gouache_dissolve_test.dart
GLOWWORM_CAPTURE_DIR="$PWD/build/grass-dissolve-captures" SWAYBOUND_SENSOR_CAPTURE="$PWD/build/grass-dissolve-captures" SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter /Users/rione1/flutter/bin/flutter test --no-pub test/glowworm/terrain_layout_test.dart test/glowworm/gouache_assets_test.dart test/glowworm/gouache_scene_test.dart test/glowworm/gouache_dissolve_test.dart --reporter expanded
GLOWWORM_CAPTURE_DIR="$PWD/build/grass-dissolve-captures" SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter /Users/rione1/flutter/bin/flutter test --no-pub --reporter expanded
/Users/rione1/flutter/bin/flutter analyze --no-pub
/Users/rione1/flutter/bin/flutter build ios --profile --no-pub --target lib/main.dart
```

- First focused pass: **14 passed**, including directional erosion, mirrored
  facing, complete disappearance, atlas decoding, six joins and camera continuity.
- Final full Mobile suite: **843 passed / one existing skip**.
- Analyzer: **no issues**.
- One earlier full invocation enabled sensor screenshots without their required
  `SWAYBOUND_FLUTTER_SDK`; 11 fixture setup hooks failed to load fonts. Correcting
  that invocation resolved them; no test/product change was needed.

From the repository root:

```sh
PATH=/Users/rione1/.nvm/versions/node/v24.20.0/bin:/usr/bin:/bin:/usr/sbin:/sbin:/usr/local/bin SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter npm run check
SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter bash scripts/build-desktop-playtest.sh --test
/Users/rione1/.nvm/versions/node/v24.20.0/bin/node scripts/glowworm/build-art.mjs --check
/Users/rione1/.nvm/versions/node/v24.20.0/bin/node scripts/glowworm/build-level.mjs --check
python3 scripts/glowworm/verify-legacy.py
git diff --check
```

- Workspace lint, typechecks, builds and **138 Web / 8 API / 45 contract tests** passed.
- **35 desktop runtime checks**, compiled JavaScript bridge and cavern checks passed.
- Both client exports match 20 masters and 83 valid source rectangles.
- Four regions unchanged; **128 legacy hashes, 13 P1 images and 19 prior campaign entries** unchanged.

## Phone review / 真机复验

Check the limestone edges while walking, grass tufts at flat/slope joins, and
deaths facing right and left. Confirm the short dissolve reads clearly before
respawn, including reduced motion. Automated checks do not establish physical
device appearance, frame pacing or user acceptance.

Final normal-entry profile build: **34.2 seconds, 74.1 MB**. Installation
preserved app data and launch succeeded as process **64780**; the executable
directory matches the just-installed bundle. This confirms build/install/launch,
not visual acceptance. At that validation handoff, HEAD was `601e802` and the
changes were unstaged; the subsequent commit records these same tested pixels.
新版已安装并启动，保留数据；实际观感待用户验收，后续提交保存此处已验证的实现。

```sh
# From apps/mobile:
xcrun devicectl device install app --device 00008140-001474A13E7B001C --timeout 60 --quiet --json-output /private/tmp/glowworm-grass-install.json build/ios/iphoneos/Runner.app
# From the repository root:
xcrun devicectl device process launch --device 00008140-001474A13E7B001C --timeout 30 --quiet --json-output /private/tmp/glowworm-grass-launch.json nz.ac.auckland.cs734.swaybound
```
