# Glowworm Gouache v1 / 萤火虫洞正式水粉资产

This is the production pack for Chapter 5-1. It follows the approved P1
`../p1/STYLE_BIBLE_v1.md` and `../p1/SELECTION.md`. P1 concept illustrations are
references, not cropped runtime sprites. / 本目录是正式制作资产，沿用已确认的 P1 风格；概念图不直接裁切为游戏素材。

`masters/` preserves original image-generation outputs. `prompts/` records each
request. The selected exports are named in `manifest.json`; NPC and cave-prop
v1 masters are retained as superseded candidates, with v2 selected for export.
The manifest also records SHA-256, dimensions and hand-reviewed sprite source
rectangles. Backgrounds are opaque; atlas backgrounds use alpha transparency.
原始文件保留不变；清单记录选用版本、哈希、尺寸和检查过的运行时裁切区域。

14 selected PNG files provide 61 named frames: 16 traveller poses, eight ferryman
poses, boat/hull/oar/dock, terrain, bridge and mirror parts, natural cave props,
and five background plates. The hero uses the approved cream hood and teal
cloak. The ferryman is taller; passengers are drawn between the boat and its
near hull. 14 张选用 PNG 共提供 61 个命名画面；逻辑碰撞与素材尺寸独立。

Terrain fill rectangles deliberately sample the opaque interior. Renderers tile
those samples rather than stretching a cliff face to the bottom of the screen.
Hero poses use a common standing scale and foot anchor. Lamps, occlusion,
particles, thread hitboxes, reflections and water movement are runtime layers.
岩壁内部纹理重复铺贴，角色统一脚部锚点；光照和碰撞由运行时独立控制。

## Provenance / 来源

Generated using OpenAI image generation for this project. References are the
selected local P1 concepts: C01-A for the traveller, B01 for boat/ferryman, K01 v3
for pasture/terrain, K02 for cave, K03 for scenic plates, and H01 v3 for mechanisms
and cave props. No external image download was used. Each output has its exact
prompt in this directory. AI 生成，参考本项目选定的 P1 概念图，没有引入外部下载图像。

## Export and verify / 导出与检查

From the repository root / 在仓库根目录执行:

```sh
node scripts/glowworm/build-art.mjs
node scripts/glowworm/build-art.mjs --check
```

Exports are identical in `apps/mobile/assets/art/glowworm/` and
`apps/web/public/art/glowworm/`. The script never alters masters; `--check`
verifies master hashes, PNG dimensions, source rectangles and client copies.
Mobile atlas decoding is covered by `test/glowworm/gouache_assets_test.dart`.
脚本不会修改原图；检查模式核对原图、锚点范围和两端导出的一致性。

## Device-feedback animation revision / 真机反馈动画修订

`hero-walk-v2`, `npc-motion-v3` and `npc-row-v3` are supplemental OpenAI
built-in imagegen outputs generated from the existing approved characters.
Exact requests are under `prompts/`; masters preserve original alpha pixels.
The dedicated walk strip avoids cross-row crop contamination. Rowing frames
include the hands and paddle together; no independently floating oar is drawn.
NPC boarding mirrors the right-facing walk sequence to face the actual path.
新增行走条带和握桨动作保持原角色；划桨时手与桨属于同一帧，上船时朝向与移动一致。
