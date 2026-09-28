# Cave, prism and ferry review / 洞穴、光桥与渡船复验

2026-09-28 · Current branch: `feat/51-complex-mobile-level`. This follows the
user's nine-point production review, with one local checked milestone and no
push, PR or merge. Updated physical-device acceptance remains pending.
本轮对应九项反馈，按授权保存一个检查通过的本地节点；新版实际体验等待用户复验。

Stage hash: `14d7860c1e193405ae11660489fabf08b63990241a7fa7a3bd2ff17dbaff958f`.

## Changes / 修改

| Feedback | Implemented revision / 实现 |
| --- | --- |
| 1 · Translucent background / 半透明背景 | Removed translucent arch and stream-mouth overlays and mineral seams; solid cave background plates remain. / 删除半透明岩拱、出水口叠图及淡色岩纹，保留完整背景画。 |
| 2 · Floating roof while jumping / 跳跃露出悬空洞顶 | Added an opaque roof mass up to the map top and attached overlapping stalactites; the camera can rise without exposing their upper ends. / 不透明岩体连接地图上缘，钟乳石根部重叠衔接。 |
| 3 · Rectangular slide obstacles / 滑行方块 | Generated a giant hanging pendant and replaced block art with it. Twelve authored solid columns follow its taper and reach the map top; minimum tip clearance is 20 px for the 16 px slide stance. / 新钟乳石轮廓与独立碰撞连接洞顶，不再存在能跳上去的悬空块。 |
| 4 · Oversized wall larvae / 岩壁幼虫过大 | Fixed colony points use a 0.7–1.05 world-pixel radius and subtle halo; guiding swarms retain larger moving points and broader light. / 固定群落为细小静止点，明显区别于移动引路光群。 |
| 5 · Unusable/pointless bridge / 光桥无效 | Replaced the optional raised shelf with a necessary eight-cell gap between equal-height banks. Reuses original Prism Observatory V2 target -250, tolerance 75 and 350 ms dwell. The gold mark recentres relative rotation without restarting microphone capture; beam deflection matches the shared simulation. / 改为平地必经跨沟，握姿基准、光束显示与锁定规则一致。 |
| 6 · Remove side currents / 删除侧向溪流 | No `sideCurrent` entity remains in the official stage; decorative stream outlets also removed. Component support, original art and exports remain. / 地图与装饰出水口移除，美术及组件留档。 |
| 7 · NPC platform / 摆渡人木台 | Replaced the stream mouth below the pier with opaque rock fill and a rock lip. / 木台下方改为实心岩岸。 |
| 8 · Boat redraw / 重绘船 | New shallow side-on timber punt preserves the gouache palette; runtime export and reflection updated. / 新侧视浅底木船保持水粉风格，同步倒影。 |
| 9 · Guide over hull after docking / 靠岸后人物图层 | Foreground hull renders after passengers in every ferry phase. Boat and hull share precisely aligned source pixels. / 前景船舷在所有摆渡阶段持续遮住乘员下半身。 |

New originals and exact built-in imagegen prompts are documented in the
[production art README](../../../art/glowworm-cavern/production/README.md#cave-review-revision--洞穴复验修订).
The bilingual [guide](../../SWAYBOUND_CHAPTER_5_LEVEL_1_GUIDE.md#32-洞穴复验后的当前设计--current-design-after-cave-review)
records that the main-route prism and removal of currents supersede the original
optional-detour/current design. 原始设计变更已写回中英文指南。

## Verification / 验证

Flutter executable: `/Users/rione1/flutter/bin/flutter`. Node executable:
`/Users/rione1/.nvm/versions/node/v24.20.0/bin/node`.

| Directory | Exact command | Result |
| --- | --- | --- |
| `apps/mobile` | `GLOWWORM_CAPTURE_DIR="$PWD/build/glowworm-cave-review-captures" /Users/rione1/flutter/bin/flutter test --no-pub test/glowworm --reporter expanded` | 34 passed; final capture refresh after removing scenic stream outlets |
| `apps/mobile` | `/Users/rione1/flutter/bin/flutter test --no-pub --reporter expanded` | 812 passed, 1 existing skip |
| `apps/mobile` | `/Users/rione1/flutter/bin/flutter analyze --no-pub` | No issues after correcting five test-only brace style warnings |
| Repository root | `SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter bash scripts/build-desktop-playtest.sh --test` | 35 Dart checks; compiled JS: 46 V2 maps, 19 stations, two vehicles, cavern simultaneous input/pause passed |
| Repository root | `node scripts/glowworm/build-art.mjs --check` | 16 PNGs, 62 named source rectangles, hashes and both client exports match |
| Repository root | `node scripts/glowworm/build-level.mjs --check` | 25 generated sections match the current stage identity |
| Repository root | `python3 scripts/glowworm/verify-legacy.py` | 128 immutable hashes; 13 P1 images, 19 old campaign entries and four chapter labels preserved |
| Repository root | `git diff --check` | Passed |

The full suite preceded the final removal of two decorative scenic stream-mouth
draws and test brace formatting; all 34 focused tests and static analysis were
rerun on the final code. The first desktop command completed its Dart assertions
but could not write SDK analytics in the sandbox; rerunning with permitted SDK
access completed compilation and JavaScript checks. No TypeScript/API code or
dependencies changed; root `npm run check` was not repeated for this revision.
完整测试后仅删除两处观景出水口绘制并修正测试格式，最终代码已重跑全部专项和静态检查；桌面初次受 SDK 文件权限限制，重跑后全部通过。

The raw-sensor test feeds quaternion/gravity samples through `CavernCapture`
and the real feature pipeline, walks onto the mark from a changed orientation,
then rotates 45 degrees to latch the prism. Capture starts exactly once and
continues owning microphone and gyro. This is synthetic input evidence, not a
physical iPhone gesture result. 全路线测试逐段行走并触发必经光桥，无路线内传送；合成理想计时约步行 4 分 57 秒、全程 7 分 17 秒，不代表真人首玩时长。

Logs: [focused](focused.txt), [full suite](full-tests.txt),
[analysis](analyze.txt), [desktop](desktop.txt), [route timing](route-timing.json).

## Rendered review captures / 渲染检查图

These are real renderer output from deterministic Flutter fixtures, not phone
screenshots. Test-font labels can appear as blocks. Actual phone scale, legibility,
sound and sensor comfort still need the user's test. / 下图来自正式渲染器的测试场景，非手机截图；测试字体可能显示为方条。

![Connected roof exposed by jumping](ceiling-jump.png)
![Giant hanging slide obstacle](low-pendant.png)
![Flat prism crossing](mirror-crossing.png)
![Guide boarding from solid rock](boarding.png)
![Passengers occluded by the hull after docking](docked-ferry.png)
![Scenic voyage without stream-mouth overlays](voyage-storyboard.png)

## Native retest / 真机复验

- Repository root: `SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter bash scripts/glowworm/build-preview.sh`
  passed; Web compilation took 17.8 s. The existing local server now serves the
  refreshed files. No new browser-interaction acceptance is claimed.
- `apps/mobile`: `/Users/rione1/flutter/bin/flutter run --profile --no-pub --target lib/glowworm_main.dart -d 00008140-001474A13E7B001C`
  built in Xcode in 17.1 s, installed/launched in 5.5 s and connected the Dart VM
  service on RIO's iPhone 16 Pro. The process remains attached for user retest.
- 新版浏览器产物已刷新；iPhone profile 版本已编译、安装并启动，实际体验尚待复验。

The diagnostics entry retains full cave lighting by default. Pause offers
**Full cave lighting · test only** and section selection. Focus on
**The low passage**, **The mirror alcove**, and **The starlit water**. For the
mirror, stand on the gold mark, rotate the phone like a steering wheel until the
beam meets the receiver, hold briefly, then cross. Native activation, collision
comfort and approval of the new art remain pending user feedback.
测试入口继续默认全亮，可在暂停菜单选择上述段落；光桥需在金色区域像方向盘一样转动手机，对准后稍作停留，再通过。新版真机触发、碰撞手感及美术验收待用户反馈。
