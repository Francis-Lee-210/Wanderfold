# Glowworm production work log / 萤火虫洞正式制作记录

2026-09-28: The user authorized production art and the complete level on
`feat/51-complex-mobile-level`, with no commit or push. Remaining device checks
are deferred until implementation and automated verification are complete.
用户授权在当前分支完成正式美术和整个关卡，不执行 commit/push。剩余真机验证移至实现和自动检查之后。

Source of truth / 设计依据: `SWAYBOUND_CHAPTER_5_LEVEL_1_GUIDE.md`, approved P1
`STYLE_BIBLE_v1.md` and `SELECTION.md`. The P0 issue snapshot remains the local
issue reference; an attempted live refresh was unavailable in the browser.

## Implementation status / 实现状态

- [x] Production gouache assets, anchors, provenance and runtime exports / 正式水粉资产、锚点、来源与运行时导出
- [x] Shared component contracts, deterministic mechanics and authoring preview / 共享组件契约、确定性机制与编辑器预览
- [x] Versioned section manifest and whole-level identity / 分区清单与全关卡身份
- [x] S1–S8 authored route, six checkpoints, scenic ferry and ending / 完整路线、检查点、渡船与终点
- [x] Campaign integration, atomic resume, native input and settings / 章节集成、恢复、原生输入与设置
- [x] Automated regressions, browser visual inspection and legacy baseline / 回归、浏览器视觉检查与旧内容基线
- [ ] User device acceptance after delivery / 交付后用户真机验收

P2 device observations remain scoped to the tested prototype and the specific
water-continuity fix. They do not establish production-level performance or
complete acceptance. / P2 的测试结论不等同于正式关卡性能或完整验收。

Authorization update / 授权更新: The user subsequently allowed local commits
at verified development milestones on the current branch. Do not push to main,
open a PR, or merge. No push is needed for this implementation.
用户后续允许在关键开发节点通过检查后进行本地 commit；禁止推送 main、创建 PR 或合并。


## Local rollback points / 本地回退点

1. `8c59e6d` — checked gouache pack, matching client exports and image loader.
   / 正式美术包、两端导出和加载器，资源校验与解码测试通过。
2. The commit containing this completed work log — complete offline Chapter 5-1,
   recovery, native capture, authoring support and verified evidence.
   / 本记录所在的完整关卡提交：关卡、恢复、输入、作者工具及测试证据。

The first commit preserves the art independently of gameplay implementation.
Only meaningful checked milestones are committed; no remote operation was run.
See [production verification](evidence/2026-09-28-glowworm-production/README.md)
for exact commands, results, images and the pending device checklist.

## 2026-09-28: first production device feedback / 首轮正式真机反馈

The user reported 13 issues; this is a revision cycle, not final acceptance.
Local milestone `2ac2837` repairs camera-relative terrain tiling, contaminated
sprite crops, accidental continuous sensor activation, long/misaligned headlamp,
mirror calibration/shelf height, NPC pose, and missing disembark controls. Its
full Flutter check passed 805 tests with one existing skip. No remote action.

The next milestone authors 24 distinct shorter encounters (1,974 rather than
3,072 cells), varies terrain/cave dressing, reworks the scenic camera and layered
colonies/waterfalls/reflections, raises the NPC pier behind the sailing lane and
retracts its boarding gangway. Supplemental generated walking/rowing atlases
preserve the selected characters. Preview-only section selection speeds native
retests; obsolete preview checkpoints no longer prevent opening a revised map.

首轮反馈修订保留本地回退点。路线不再靠空地凑时长，测试入口可直接选择段落。
详见 [完整修订、命令与待复验项目](evidence/2026-09-28-glowworm-device-polish/README.md)。

- **Second milestone checks:** 29 focused and 807 full Flutter passes, one existing
  skip; analyzer clean; root `npm run check` passed; 35 desktop runtime checks and
  compiled JS coverage passed. Generated maps/art and legacy fingerprints passed.
  See the device-polish evidence report for commands, captures and all 13 mappings.
  **第二阶段检查：** 专项 29、完整 807 通过，原有跳过 1；静态、仓库、桌面、生成物和旧内容指纹检查通过，真机体验待复验。

## 2026-09-28 · Slope-seam retest and inspection lighting

Reproduced a 42-pixel backward push on the first descent. Full-foot-width slope
support now prevents flat/slope interpenetration; stance transitions use their
updated height. All light footprints now pass through terrain and low arches.
The dedicated diagnostics entry defaults to full cave lighting with a pause-menu
toggle; the ordinary campaign retains darkness. Hazards/input are unchanged.

复现并修复下坡入口回推；完整脚底贴坡，站立/滑铲切换使用新高度。光源完整穿透地面；
专用测试入口默认全亮，可暂停切回黑暗，正式关卡保持原来的黑暗环境。

Final Flutter regression: 810 passed, one existing skip; analyzer clean; shared
Dart/compiled-JavaScript checks passed. Native comfort and input acceptance are
still awaiting user retest. See [evidence](evidence/2026-09-28-glowworm-seams-lighting/README.md).
本地关键阶段保存；未 push、未提 PR、未 merge。

## 2026-09-28 · Cave, prism and ferry follow-up / 洞穴、光桥与渡船复验

Implemented the user's nine follow-up items: removed translucent cave overlays
and side currents while retaining assets, connected the roof, replaced slide
blocks with a generated hanging stalactite, reduced fixed larvae to tiny points,
and moved the prism to a required level-ground crossing using the original V2
parameters and station-relative grip baseline. The NPC pier now rests on rock.
A generated replacement boat shares pixels with its foreground hull, which
continues occluding passengers after docking. The guide records these explicit
changes to the earlier current and optional-detour designs.

九项修订已实现；新船与大型钟乳石原图和提示词留档。固定光点、连续洞顶、平地光桥、
删除侧向溪流、岩石码头和靠岸图层同步修正，测试入口继续默认全亮。

Verification: 34 focused passes; 812 full Flutter passes, one existing skip;
analyzer clean; 35 desktop checks and compiled JavaScript coverage passed.
Generated art/levels and legacy fingerprints passed. The raw quaternion test
verifies prism activation through the real feature pipeline without restarting
microphone capture; it does not replace hardware acceptance. Final visual
captures and exact commands are in the [cave-review evidence](evidence/2026-09-28-glowworm-cave-review/README.md).
新版真机体验与美术确认仍待用户反馈；仅保存本地关键节点，未 push、未提 PR、未 merge。

## 2026-09-28 · Four-region request, presentation milestone

The user reports basic testing passed and requests four larger, denser regions
and ordinary campaign menus. First corrected sliding scale, hanging ceiling/
thread roots, extending wooden prism bridge, boat passenger placement and
stationary ferryman at the dock. Boat speed increases modestly; scenic duration
is now 105 seconds with proportional story/resume timing. Full Flutter checks:
812 passes, one existing skip; analyzer and shared desktop checks passed.
第一阶段先修正表现与船速，随后继续四区域和正式首页/章节/菜单接入。
See [revision evidence](evidence/2026-09-28-glowworm-four-regions/README.md).

## 2026-09-28 · Four continuous regions and normal campaign UI

Replaced 25 short runtime maps with four continuous official regions and moved
the former maps to regression fixtures. Six checkpoints remain inside the four
regions. Public V2 map limits and prior campaign data are unchanged; ADR 0003
records the explicit official-only parser and its finite limits. Cached surface
runs, grouped cavern entities and hanging collision reduce repeated work. Art
keeps its source aspect ratio. The ordinary home/journey/settings entry is
`lib/main.dart`, and 5-1 reuses the paper menus and shared preferences.
四区重构、六个内部检查点、专用有界解析、绘制缓存及正式菜单接入已完成。

Validation: 818 Flutter passes with one existing skip; analyzer clean; full
workspace checks passed (136 Web, 8 API, 45 contracts); 35 desktop checks plus
compiled JavaScript; generated art/regions and 128 legacy content hashes passed.
The full-app widget route covers home → Chapter 5 → 5-1 → settings → journey;
its native cleanup is stubbed, not hardware evidence. Changed 5-1 resumes restart
under the new hash; previous completion and preferences remain. New device
acceptance and performance measurement remain open. See
[full evidence and native checklist](evidence/2026-09-28-glowworm-four-regions/README.md).

## 2026-09-28 · Shared UI, eight-frame walk, darkness and river-entry fix

Reproduced the underground-river white screen as a null cavern access in the
walking hint after a successful region load. The hint now handles the ferry
explicitly; a mounted depths→river→manual-boarding regression passes. Extracted
the ordinary top row into shared `LevelHud` and reused `SensorGameplayHint`.
Background saves keep the pause panel stable; automatic capture reconfiguration
does not display it. Eight new imagegen poses reference `hero-atlas-v1.png` and
share foot anchors; grounded travel drives animation. The lamp gains small
gait-driven sway, disabled with reduced motion, and the unlit cave becomes
nearly black. Self-emitting stationary larvae remain tiny and distinct.

本轮修复五项反馈；八帧原图、提示词和游戏渲染留档。地图哈希与四区存档兼容保持不变。
此前四章共用原 UI 的抽取组件，不改变机制、输入阈值或地图。

Checks: analyzer clean; 41 focused passes; final full Flutter suite 820 passes
and one existing skip. A first full-run balance timing failure passed alone and
on the final full rerun; details are retained in the evidence. Full workspace,
35 desktop plus compiled-JavaScript checks, generated assets/maps and legacy
fingerprints pass. Native art, comfort and performance acceptance remain open.
See [commands, captures and limits](evidence/2026-09-28-glowworm-ui-lighting/README.md).

## 2026-09-28 · Low-step walk, slide-jump landing and two-second quiet preparation

Lowered the seventh walking pose with a built-in imagegen v4 edit and added
short weighted blends between adjacent poses. Airborne animation now overrides
the slide flag; the original atlas supplies ascent, descent and a 0.14-second
landing pose without an input lock. Native cave sessions explicitly ask for
two quiet seconds, based on valid samples, before sound interaction. The game
holds still during preparation; capture remains active. Old ordinary-stage
detectors, collision and map/save identities are unchanged.

降低抬腿幅度并平滑切帧；滑行起跳与落地衔接使用原图集；先显示两秒安静倒计时，
完成校准才推进关卡并提示发声。新的两秒窗口取代 P2 三秒起始值，仍待真机可靠性复验。

Validation: 54 focused checks, 824 full Flutter passes and one existing skip;
analyzer clean; workspace and desktop checks passed; generation and legacy
fingerprints passed. Signed profile build, installation and launch on the paired
iPhone succeeded. No push, PR or merge. See [evidence, commands and limitations](evidence/2026-09-28-glowworm-motion-sound/README.md).

## 2026-09-28 · River audio, ceiling visibility and jump scope

The supplied iPhone error identifies an iOS audio-category configuration failure.
Cave and river playback now retain a compatible category after awaiting capture
teardown; the river still releases microphone capture, and active water is not
restarted by boarding or automatic sailing. Actual hardware recovery remains
for the user's next verification.
地下河音频修正会话配置及资源释放顺序；停止麦克风但保持连续水声，实际听感待复验。

Ceiling height now follows the dominant ground row instead of a raised shelf.
Standing phone captures show tiny fixed colonies without jumping. Only an
accepted slide-origin jump displays the original landing pose; ordinary jumps
return directly to idle/walk. Maps, save identity and walking code/art are
unchanged. Walking remains a research task per the user's explicit instruction;
see [the bilingual study](GLOWWORM_WALK_ANIMATION_STUDY.md).
洞顶降低后站立可见幼虫光点；仅滑铲起跳使用落地帧。步态只研究，不改代码或素材。

Verification: 59 focused and 829 full Flutter tests passed, one existing skip;
analyzer clean; root 136 Web / 8 API / 45 contracts passed; 35 desktop checks
plus compiled JS passed; generated assets/maps and legacy checks passed. The
normal campaign profile build completed in 20.5 seconds and was installed on
the iPhone. Initial launch was blocked by the locked device, so the user was
asked to unlock. No push, PR or merge. Detailed evidence and device follow-up:
[river and ceiling verification](evidence/2026-09-28-glowworm-river-ceiling/README.md).


## 2026-09-28 · Sheltered cove mooring; original walking retained

Replaced the detached rectangular NPC bank with a generated connected limestone
alcove and low timber landing. Wet roots, a small warm lantern and rope bollard
establish a used mooring. The presentation deploys a short gangway while docked,
walks the ferryman onto the boat, settles him behind the near hull and retracts
the gangway before sailing. World geometry, berth, cinematic duration and save
identity remain unchanged.
泊位改为连接洞壁的凹湾岩岸与低木台，加入浸水边缘、暖灯和缆绳柱；短跳板只在停靠
登船期间展开，人物坐稳后收回。地图与存档身份、航程时长不变。

The user rejected the independently generated walking alternatives because they
differed visibly from the old character. Restored the exact prior v4 walk art,
eight frame definitions and playback; both clients' old PNGs are byte-identical
to the preceding commit. Rejected frames are absent from the runtime pack.
按用户最新意见保留旧版步态；新增姿势不接入，不宣称步态问题已解决。

See [checks, screenshots and native acceptance limits](evidence/2026-09-28-glowworm-mooring/README.md).

Verification: 61 focused tests, 831 full mobile tests (one existing skip), clean
analysis; 136 Web / 8 API / 45 contracts and 35 desktop checks plus compiled JS
passed. Art, maps and legacy hashes passed. The 24.5-second profile build was
installed with app data preserved; launch is blocked by the locked iPhone and
native review remains pending. Only a local milestone commit is authorized;
no push, PR or merge.
检查通过：专项 61、全量移动端 831（既有跳过 1），其余仓库检查通过；新版已安装，
锁屏阻止启动，等待解锁与真机验收。


## 2026-09-28 · Ceiling silhouettes, passenger gaze and midpoint pointing

Added four generated limestone roof silhouettes with fixed world placement,
source proportions and opaque roof overlap. Boat-only head scans reuse the old
hero atlas while leaving the body and v4 ground walk intact. The ferryman uses
the explicitly requested `npc-6` pointing pose. A deterministic, eased midpoint
stop lasts about 4.4 seconds within the unchanged 105-second scenic duration;
the guide rests the oar, points, lowers the hand, retrieves the oar and resumes
rowing. Pause, skip and existing scenic checkpoint anchors retain their contract.
四种洞顶形状与船上观望接入；复用旧主角和指定摆渡人姿态。中段停船指引纳入原有
105 秒航程，暂停、跳至岸边和安全节点续玩保持兼容。

[Visual evidence, exact checks and native limits](evidence/2026-09-28-glowworm-river-gestures/README.md).

Verification: 65 focused and 835 full mobile tests passed (one existing skip),
clean static analysis; 136 Web / 8 API / 45 contracts, 35 desktop checks and
compiled JavaScript passed. Generated art, map and legacy integrity checks
passed. The 25.0-second profile build installed with app data retained. Initial
launch was blocked by a locked iPhone; the user was asked to unlock for review.
Only a local milestone is saved; no push, PR or merge.
专项与全量检查通过，真机已安装但锁屏阻止启动，待解锁验收；仅保存本地阶段提交。

## 2026-09-29 · River colony density and paddle layering

The user confirmed the connected boarding cove is correct. Retained the cove
and expanded river ceiling dressing to 11 formations using all four existing
silhouettes. Near rock now carries visible tiny colonies and short threads;
distant colony groups gain a light point. No new texture is loaded.
用户确认凹湾正常；保留泊位，地下河复用四种钟乳石扩展至十一组，补充岩体光点和短垂丝。

Both rowing poses now repaint only the exposed paddle over the near hull using
the original pose's pixels and transform. Hands stay attached and boots stay
behind the hull. The rested paddle is visible during pointing. Old walking,
boat choreography, map/save identities and audio behavior are unchanged.
船桨前景层修复遮挡，腿部仍在船舷后；指引时横放的桨可见，原步态与演出时序保持。

Verification: 68 focused and 838 full mobile tests passed (one existing skip),
final analyzer clean; 136 Web / 8 API / 45 contract tests, 35 desktop runtime
checks and compiled JavaScript passed. Art/maps/legacy checks passed. Phone
fixtures were visually reviewed; native visual/performance acceptance remains
open. See [commands, images and native handoff](evidence/2026-09-29-glowworm-river-paddle/README.md).

The 39.9-second profile build installed with existing app data preserved and
launched successfully on the paired iPhone (PID 64507). Save one verified local
milestone; no push, PR or merge. / 新版已成功安装并启动，保留存档；仅本地阶段提交。

## 2026-09-29 · Continuous terrain, independent slope surfaces and spikes

Unified solid/slope fills, fixed their texture phase in world space, removed
buried flat grass caps and selected independent flat/up/down surface sprites.
Cave ground retains old artwork with the same layout rules. Mobile and both Web
renderers share manifest anchors and scale. Terrain metadata prepares simple
theme palettes; the theme selector and public support expansion remain future
work. The river mooring renderer and original v4 character walk are retained.
统一方格与坡道填充，使用独立坡面并去除坡底草带；洞内复用原素材，三端共用主题参数。
本轮为主题面板准备基础，尚未实现选择 UI；保留地下河泊位及旧角色步态。

Added ten existing-mechanism spikes: three outside, three in the entrance and
four in the depths, with ground support and clearance from checkpoints/low arches.
The authored route still completes without synthetic deaths. The map content
hash changes: old 5-1 in-progress resumes require restarting this stage; prior
completion records and settings remain. 两段各三处、深处四处，旧版中途续玩需重开本关。

Reused the pre-existing surface v2 candidate and generated bedrock v3 through
built-in imagegen, retaining original masters and exact prompts. The pack now
has 21 images / 83 frames, approximately 126.01 MiB source decoded RGBA.

Verification: 71 focused and 841 full Mobile tests passed (one existing skip),
clean analyzer; 138 Web / 8 API / 45 contracts and 35 desktop runtime checks plus
compiled JavaScript passed. Art/maps/legacy integrity checks passed. Six slope
phone fixtures and six installed-Chrome editor/runtime canvases were visually
reviewed, with zero browser page errors. The normal profile build succeeded in
39.2 seconds. Native appearance, spike difficulty and memory remain for user
acceptance. [Evidence and commands](evidence/2026-09-29-glowworm-terrain/README.md)
and [theme follow-up](SWAYBOUND_TERRAIN_THEMES.md).

The build installed with app data preserved and launched successfully on the
paired iPhone, process 64653. Only a checked local milestone is saved; no push,
PR or merge. / 新版已安装并启动，保留数据；仅本地阶段提交。

## 2026-09-29 · Original limestone fill restored

The user requested the earlier rock character. Reused the original terrain
atlas's large limestone facets, moss and fissures at 240×128 world-pixel scale.
Keep continuous masks and independent slope ribbons; stagger upright rows and
blend their narrow overlaps to reduce hard cuts. Both clients share the new
presentation parameters. Fine-grain bedrock v3 is archived, not loaded; source
decoding falls by about 6 MiB to 120.01 MiB (20 images / 83 rectangles).
按反馈恢复原图集岩石，保留连续填充与独立坡面；错位铺贴和窄重叠过渡减少接线，
不修改原图像素、地图、输入或续玩身份，细颗粒 v3 留档而不加载。

Verification: 12 focused and 841 full Mobile passes (one existing skip), clean
analysis; 138 Web / 8 API / 45 contracts plus desktop runtime checks passed.
Art/maps/legacy consistency passed. Six phone-aspect slopes and six real Web
terrain views were inspected, with no browser page errors. Native appearance
and frame pacing still need user review. See [commands and images](evidence/2026-09-29-glowworm-rock-material/README.md).

The 20.8-second normal-entry profile build installed with app data preserved
and launched on the paired iPhone, process 64753. One local milestone only;
no push, PR or merge. / 新版已安装并启动，仅保存本地阶段提交。

## 2026-09-29 · Sharper limestone, K01 grass and D01 dissolution

Preserved the accepted original limestone atlas. Narrowed colour mixing within
the existing overlap and enabled high-quality fill sampling; Web now caches at
source resolution instead of world-pixel size. Generated grass-surfaces-v3 with
K01 as reference: pure grassy edges, varied tuft heights and no stone/flower
rim. Original output/prompt retained, old v2 source archived, selected texture
count and decoded RGBA estimate unchanged (20 / 83, approximately 120.01 MiB).
保留认可的岩石原图并改进清晰度；草带参考 K01，纯草、长短不一，保留独立坡面。

Mobile 5-1's death now erodes the existing pose from back to front, with ivory
and muted gold flakes trailing behind. Facing mirrors the effect; reduced
motion lowers particle count/drift. Original walk animation and 0.45-second
respawn timing stay intact. No map, collision, audio or input change.
死亡效果参考 D01 第一排，从后向前消散，不重绘角色，不改恢复时序。

Verification: 14 initial focused passes; final full Mobile suite 843 passed,
one existing skip; clean analysis. Workspace 138 Web / 8 API / 45 contracts,
35 desktop checks and compiled JavaScript passed. Art/maps/legacy checks passed.
Reviewed six phone-aspect slopes, a bidirectional D01 storyboard and six Chrome
terrain views at 2× pixel density (zero page errors). The final normal profile
build completed in 34.2 seconds, 74.1 MB, installed preserving app data and
launched successfully on the paired iPhone as process 64780.
Native aesthetics/frame pacing remain for user review. See
[evidence, exact commands and asset provenance](evidence/2026-09-29-glowworm-grass-dissolve/README.md).

At the initial handoff, this revision remained **uncommitted**. No
commit, push, PR or merge. / 按本轮指示仅保留工作区修改，暂不提交或推送。

## 2026-09-29 · Commit and unpublished PR preparation

The user subsequently authorised committing the verified changes together with
`THEME_LEVEL_GUIDE.md`, pushing this feature branch for comparison, and preparing
a repository-template PR covering the whole 5-1 branch. Stop before the final
Create pull request action; no push to main or merge. Corrected three old
`docs/GUIDE.md` references inside the renamed guide and checked its local links.
用户后续授权提交本轮修改与通用指南，并准备整个分支的 PR；停在发布按钮前，
不推送 main、不 merge。通用指南已修正三个旧文件名引用并通过本地链接检查。

The immediately preceding full checks still cover the unchanged implementation;
the follow-up changes are documentation only. PR evidence must distinguish
author-reported earlier iPhone tests, automated captures, the final successful
profile install/launch, and pending final native visual/performance and Android
acceptance. Use Related to #51 while those acceptance items remain open.
