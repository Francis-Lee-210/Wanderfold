# Terrain themes: current foundation and next editor step

2026-10-04 update: Web offers Glowworm, Alpine and Round Door's eight scenes,
with 28/29/23 component unions and Glowworm outdoors as the new-stage default.
Paper Theatre is Mobile-only. Its shared pack, data, hashes and Mobile drawing
remain supported; Web direct links show an availability notice. Historical
Paper decoration remains in documents but does not draw on Web. Missing
artwork and legacy Pixel maps use neutral geometry, without Paper fallback.
See [retirement evidence](evidence/2026-10-04-web-paper-retirement/README.md).

2026-10-03 foundation: explicit theme/scene selection, the 15/14/11 new-authoring
unions and ordinary Alpine modules now implement the follow-up below. New Cave
documents select outdoors/cavern independently of lamps; legacy inference remains
only when the field is absent. See [current V2 policy](SWAYBOUND_LEVEL_V2.md#theme-authoring-and-execution-profiles)
and [current editor evidence](evidence/2026-10-03-theme-editor/README.md).
The remainder records the 2026-09-29 foundation and its original proposed next step.

2026-09-29 · Issue #51 · Scope: theme-ready terrain presentation, not a new
editor or public level format.

## Recommended authoring model

Use one theme for a map or official region. Selecting it presents that theme's
terrain and compatible hazards. A theme can contain a small set of related
materials: for example, the Glowworm pack contains pasture and limestone.
Mixed, unrelated art packs within one map are unnecessary for the first version.

Separate three responsibilities:

| Responsibility | Example | Owner |
| --- | --- | --- |
| Geometry | Flat ground, upward/downward slope, one-way platform | Level document |
| Behaviour | Solid collision, lethal spike, sliding input | Shared Dart simulation |
| Presentation | Grass ribbon, limestone fill, natural spike silhouette | Versioned theme manifest |

Choosing a grass slope means placing slope geometry with the theme's slope
appearance. It must not rotate and stretch an entire flat cliff sprite. A themed
spike retains the established hazard behaviour. Keep decoration that has no
collision clearly separate from terrain and traps in the palette.

## Implemented in this revision

- `glowworm-gouache-v1` gains `terrainThemes` metadata for pasture and limestone.
  It records fill, tile dimensions/pattern/overlap, surface sprites, baselines
  and ribbon scale/depth/rise. Pasture now reuses the original rock atlas with staggered,
  vertically upright rows and a narrow overlap blend; the fine-grain bedrock
  candidate is retained only as source history.
- Mobile and both Web views consume these values. Geometry caches are keyed by
  immutable document identity; rebuilding an edited document rebuilds its mask.
- Ground cells and slope triangles share a connected fill mask and world texture
  phase. Only exposed top surfaces are painted; flat caps under slopes disappear.
- The grass-only v3 ribbons retain varied blade heights through a configured
  upper allowance. Source-resolution Web fill caches and high-quality Mobile
  fill sampling preserve the accepted rock detail.
- The six outside slopes use independent uphill/downhill sprites. Cave terrain
  retains existing artwork. The river's established mooring renderer is retained.
- No second physics engine, new package, schema field, or remote asset loader.

The current renderer still chooses pasture versus limestone from section context
(the Web views detect the headlamp component). This is a transitional adapter,
not the desired author-facing selection rule. The theme selector, palette
filtering and arbitrary per-cell material mixing are **not implemented** here.

## Smallest useful editor follow-up

1. Add an explicit theme choice to the existing editor; reuse `assetPackId` for
   pack identity. If one pack exposes multiple terrain presets, decide and version
   their persisted identity before adding a control. Do not rely on a placed lamp
   to decide the user's chosen terrain appearance.
2. Filter the existing terrain/hazard palette using a bundled capability list.
   Begin with flat, upward/downward slope, one-way platform and supported traps.
   Preserve existing controls, drafts, undo/redo and playtest entry points.
3. Preview a theme change and preserve layout. Keep incompatible components
   visible and identify them; never silently delete or remap their behaviour.
   Allow undo to restore the prior theme.
4. Verify editor, browser runtime and Mobile Level Snapshot display the same
   ground shape, anchors and hazard hitboxes before expanding API runtime support.
5. Add each later theme as an asset pack, metadata and compatibility tests. Reuse
   terrain layout and gameplay mechanisms; do not copy each renderer or physics.

The API's current local-playtest capability gate and public map limits remain
unchanged. Official 5-1's larger region allowance must not leak into community
levels. See ADR 0003 and the existing Web optimisation specification for those
boundaries. This plan does not imply that whole multi-region 5-1 is already
publishable through the community editor.

## 中文说明

“选主题，再放该主题的地形和陷阱”可行，适合先做简单版本。主题决定素材与可选组件，
地形决定平地、坡道等形状，碰撞和机关仍共用原有逻辑。萤火虫洞主题内部可以包含
草地、石灰岩两类相关地形，无须先做任意混搭的复杂系统。

本轮已完成共用地形配置、连续填充、独立坡面和三端接入；主题选择面板尚未实现。
后续应明确保存用户选择的地形预设，不继续依靠“是否放了头灯”推断外观；切换主题
先预览，保留布局，不静默删除不兼容的陷阱。扩展公开试玩前另做完整兼容检查。
