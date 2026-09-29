# Terrain joins, theme foundation and measured spike additions

2026-09-29 · Issue #51 · `feat/51-complex-mobile-level`

## Result / 修改结果

Outside flat ground and slopes previously used different texture scales, fill
origins and cap placement. They now share a connected solid/slope fill mask and
world-anchored rock texture phase. Separate flat, uphill and downhill ribbons
keep their vertical scale and align authored baselines to the actual surface.
Buried horizontal grass caps beneath slopes are no longer drawn. Cave ground
uses the same layout rules with the old cave artwork; finite platforms remain
finite instead of filling empty space below them. River moorings, characters,
audio, lighting and physical slope behaviour are unchanged.
洞外平地和坡道统一填充及纹理坐标，使用独立平地、上坡和下坡表面，去除坡底多余
草带。洞内复用旧素材和同一拼接规则；保留地下河泊位、角色和既有输入/碰撞逻辑。

Ten single-cell natural spikes were added, spaced away from checkpoints and
low arches. Their columns (zero-based) are:

| Region | Added columns | Added / final spike count |
| --- | --- | --- |
| Outside | 94, 168, 241 | 3 / 4 |
| Entrance | 66, 158, 224 | 3 / 5 |
| Depths | 38, 82, 201, 322 | 4 / 7 |

These use the existing `spikeUp` collision and visuals. Tests check solid support,
clear overhead, spawn/checkpoint distance and low-arch clearance. The existing
authored-route simulation completes all three walking regions without deaths.
This establishes synthetic reachability, not human difficulty or dark-scene
readability. 新增十处尖刺：洞外三处、洞穴前段三处、洞穴深处四处；实际难度待真机。

## Theme preparation / 主题系统准备

The art manifest adds presentation metadata for pasture and limestone. Flutter,
Web editor and browser playtest use identical sprite anchors, scale and fill
sizes. Web's repeated whole-cell terrain and separately drawn slopes now share
one renderer. Geometry caches rebuild for a new immutable document. This does
not add a second simulation, change `LevelDocumentV2`, enlarge public map limits,
or enable new public runtime capabilities.

The recommended next step is one theme per map/region, with a matching terrain
and hazard palette. The explicit theme selector and compatibility UX remain
future work. The current section-to-material adapter is documented, including
its headlamp inference on Web. See [the scoped plan](../../SWAYBOUND_TERRAIN_THEMES.md).
建议一个地图/分区选一个主题，提供匹配的地形与陷阱；本轮完成基础，尚未制作选择面板。

## Art and memory / 美术与内存

`grass-surfaces-v2` and `grass-bedrock-v2` were pre-existing local candidates.
Their source files and recorded prompts remain unchanged. Built-in OpenAI
imagegen generated `grass-bedrock-v3` from the latter reference this turn; its
original output is preserved byte-for-byte with the exact prompt. Only surface
v2 and bedrock v3 are exported; v2 bedrock is provenance only. No external image
download or pixel postprocessing was used.

The pack now loads **21 textures / 83 named rectangles**. Source RGBA decoding is
approximately **126.01 MiB**, up about 12 MiB; this excludes GPU copies and
framework/render-target overhead. View culling and cached geometry limit drawing
work, but native memory and frame pacing still need measurement.
新增两张运行时纹理，源图解码约增加 12 MiB；不等同于实际进程内存，仍需真机观察。

## Visual evidence / 视觉证据

These six slope views are Flutter raster fixtures at an 874×402 logical phone
viewport, arranged in two columns. They are not iPhone screenshots. All six
joins were visually inspected for surface continuity and exposed flat caps.

![All six outdoor slopes](six-slope-joins.png)

The cave fixture disables darkness for inspection; normal campaign darkness is
retained. It shows the first added entrance spike using existing cave artwork.

![Cave ground and spike](cave-spikes.png)

Installed Chrome rendered six real renderer canvases through Vite at port 5173:
uphill, downhill and cave terrain in both editor and desktop playtest. There
were **zero page errors**. The temporary fixture was removed after capture.
Background framing differs between these existing views; this check establishes
terrain shape/material parity, not full scene or authoring-flow equivalence.

![Web editor and runtime terrain](web-terrain-parity.png)

## Commands and results / 命令与结果

From `apps/mobile`:

```sh
GLOWWORM_CAPTURE_DIR="$PWD/build/terrain-theme-captures" SWAYBOUND_SENSOR_CAPTURE="$PWD/build/terrain-theme-captures" SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter /Users/rione1/flutter/bin/flutter test --no-pub test/glowworm test/prototypes/glowworm/prototype_sound_features_test.dart --reporter expanded
/Users/rione1/flutter/bin/flutter test --no-pub --reporter expanded
/Users/rione1/flutter/bin/flutter analyze --no-pub
/Users/rione1/flutter/bin/flutter build ios --profile --no-pub --target lib/main.dart
```

- Focused suite: **71 passed**; full Mobile: **841 passed, one existing skip**.
- Analyzer: **no issues**. Initial brace-only lints were corrected before the
  final analysis. An initial capture fixture used a flat-support helper directly
  on a slope; it was corrected to approach from actual flat ground. Stale asset
  counts and a missing SDK environment variable were also corrected before the
  passing run.
- Signed normal-entry profile build: **39.2 seconds**, reported bundle **77.3 MB**.

From the repository root:

```sh
PATH=/Users/rione1/.nvm/versions/node/v24.20.0/bin:/usr/bin:/bin:/usr/sbin:/sbin:/usr/local/bin SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter npm run check
SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter bash scripts/build-desktop-playtest.sh --test
/Users/rione1/.nvm/versions/node/v24.20.0/bin/node scripts/glowworm/build-art.mjs --check
/Users/rione1/.nvm/versions/node/v24.20.0/bin/node scripts/glowworm/build-level.mjs --check
python3 scripts/glowworm/verify-legacy.py
git diff --check
```

- Workspace: **138 Web / 8 API / 45 contracts**, lint, typechecks and builds passed.
  An earlier build without `SWAYBOUND_FLUTTER_SDK` could not find Dart; the full
  check passed with the documented environment above.
- Desktop: **35 runtime checks**, compiled JavaScript bridge and cavern checks passed.
- Art: **21 matching client images / 83 valid rectangles**, theme anchors valid.
- Maps: all four regions generated consistently. Legacy: **128 file hashes,
  13 P1 images and 19 previous campaign entries unchanged**.

## Save compatibility and native review / 存档与真机复验

The new traps change the stage hash to
`1a28ea49efc5d4e7745fd666ab109a351e543813973cf20e044c509f692108e7`.
Previous 5-1 in-progress checkpoint resumes are rejected as incompatible and
require restarting this stage; chapter completion and preferences remain intact.
尖刺改变了关卡内容，旧版 5-1 中途续玩需要重新开始本关；完成记录与设置保留。

On the phone, inspect all six slope endpoints while moving, cave-floor texture
motion, spike visibility with the headlamp, and jump clearance. Synthetic tests
do not replace native visual, difficulty or performance acceptance. Only a local
milestone commit is authorized; no push, PR or merge.

## Native handoff / 真机交付

Installation preserved app data and launch succeeded on the paired iPhone,
process **64653**. The running executable belongs to the application directory
returned by this installation. This verifies build/install/launch, not native
visual acceptance or performance. 新版已安装并启动，保留应用数据，等待实际体验反馈。

```sh
# From apps/mobile:
xcrun devicectl device install app --device 00008140-001474A13E7B001C --timeout 60 --quiet --json-output /private/tmp/glowworm-terrain-install.json build/ios/iphoneos/Runner.app
# From the repository root:
xcrun devicectl device process launch --device 00008140-001474A13E7B001C --timeout 30 --quiet --json-output /private/tmp/glowworm-terrain-launch.json nz.ac.auckland.cs734.swaybound
xcrun devicectl device info processes --device 00008140-001474A13E7B001C --timeout 20 --quiet --json-output /private/tmp/glowworm-terrain-processes.json
```
