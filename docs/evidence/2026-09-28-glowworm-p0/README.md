# 5-1 萤光洞窟 P0 实施基线 / Glowworm Cavern P0 Implementation Baseline

**状态 / Status:** P0 已完成；P1 已验收；P2 未开始。 / P0 complete; P1 accepted; P2 not started.

**日期 / Date:** 2026-09-28（Pacific/Auckland）。

**代码基线 / Code baseline:** `cd281823f467da32274700068ed4e3fb3fb7ae5c`，分支 `feat/51-complex-mobile-level`。开始时已跟踪文件无修改，P1 美术目录和 GUIDE 为未跟踪成果；它们保留。 / Tracked files were clean at the start; the existing untracked P1 artwork and guide are preserved. This is the local checkout baseline, not a claim that remote main was refreshed.

[关卡指南 / Guide](../../SWAYBOUND_CHAPTER_5_LEVEL_1_GUIDE.md) · [Issue 快照 / Issue snapshot](issue-51-snapshot.md) · [文件基线 / File manifest](baseline-manifest.json) · [依赖任务草稿 / Dependency drafts](DEPENDENCY_ISSUE_DRAFTS.md)

## 1. 核对结论 / Requirements reconciliation

| 来源 / Source | 核对结果与处理 / Finding and disposition |
| --- | --- |
| Issue #51 | 已读取完整正文及活动；无用户评论。负责人 RIOne1，High，Medium，Todo；正文负责人/优先级仍为占位文字。保留真实元数据，后续同步远程说明。 / Full body and activity read; no user comments. Actual metadata is RIOne1 / High / Medium / Todo; body placeholders need later reconciliation. |
| Issue 与 GUIDE / Issue versus guide | Issue 要求复用运行时、全新机制另建关联任务；GUIDE 增加真实坡面、声音照明、多分区和演出船。采用现有纯 Dart 运行时扩展，分拆依赖，不把它们当作普通地图配置。 / Extend the existing runtime and track new capabilities separately; these are not merely map content changes. |
| 早期 MVP / Initial MVP | MVP 文档仅限 V1、两关及简易占位图；Issue 明确是 MVP 之外扩展，当前代码已有 V2 和 19 个官方入口。保留历史文档的适用范围，不回退实现。 / Initial V1/two-stage scope is historical; #51 explicitly adds post-MVP content. |
| ADR 0001 | 保持纯 Dart、固定步长、确定性运动；Flame 负责呈现与生命周期。坡面是显式扩展，不能偷偷引入刚体引擎改变旧规则。 / Preserve deterministic kinematic movement and the rendering boundary; slopes require deliberate extensions. |
| 输入文档差异 / Input documentation | `SWAYBOUND_LEVEL_V2.md:94` 仍要求拒绝权限不能阻断游玩；当前普通手机玩法及 GUIDE Q22 使用真实传感器并明确不可用。后续同步说明，同时保留 Web 作者等效输入。 / Reconcile the old fallback statement with current native-only ordinary gameplay; retain author equivalents. |
| 其他陈旧说明 / Other stale descriptions | Mobile README 开头仍称“跳过 2-2”，但当前 campaign 中 2-2 为 Prism Observatory；V2 文档仍称 20 关，contracts README 仍称 Mobile V2 未实现。基线采用实测清单与代码，后续修正文案。 / Use the live manifest/code rather than stale numbering, counts or implementation-status prose. |
| 美术 / Art | P1 已接受；旧 Paper Theatre 图元包不能直接塞入 PNG 路径。新图包须有独立身份、加载与版本检查，原章保持旧外观。 / P1 is accepted; bitmap assets need a separate validated pack rather than arbitrary paths in the existing vector pack. |

已读贡献规范、domain/issue-tracker 指引、CONTEXT、唯一现有 accepted ADR 0001、MVP 及实施指南相关章节、Foundation 维护、Mobile README、campaign/replay/V2 文档与对应源码。使用 `dart-run-static-analysis` 的检查流程；未应用自动修复或修改分析规则。 / Read repository governance, domain language, the accepted ADR and relevant implementation/source documentation. Static analysis was read-only, with no automatic fixes or lint changes.

## 2. 可复用与必须新增 / Reuse and extension map

下列均为本地源码核对结果；已有能力的测试不代表新组合已经可玩。 / Source-grounded inventory; existing tests do not prove the new combinations playable.

| 能力 / Capability | 当前实现与复用入口 / Existing implementation | 本关增量 / Required delta |
| --- | --- | --- |
| 折叠桥 / Folding bridge | `foldingBridge`，倾斜降低并锁定；`gameplay/world/mechanism_simulation.dart`，`test/campaign/prism_crossing_test.dart`。 / Existing tilt, dwell and latch. | 使用新外观，保留锁定与检查点规则。 / New skin with existing latch/recovery semantics. |
| 罗盘桥 / Compass bridge | `compassBridge` v1/v2；`gameplay/world/compass_bridge.dart`，`test/campaign/north_gardens_test.dart`。 / Existing heading tracking and lock. | 新地图用已支持 v2；不改变旧 v1 解释。 / Use supported v2 while preserving v1. |
| 倾斜船 / Tilt ferry | `ferryPlatform`，甲板激活区、校准、双端泊位；`gameplay/world/transport_motion.dart`。 / Deck ownership, neutral calibration and endpoint docking. | 中途岸边、NPC 登船、控制权转交、自动航程及船上续玩。 / Intermediate stop, passenger boarding, autopilot and aboard-boat recovery. |
| 镜面岔路 / Mirror detour | `prismBridge` v1/v2；已有旋转/反射与锁定。 / Existing rotation, reflected beam and permanent latch. | 用于可选岔路，保持返回安全；这不是通用洞穴动态光照。 / Optional safe-return route, not a general lighting engine. |
| 声音输入 / Sound input | `audioPulse`、`audioLevel`、噪声校准、`echoBellows` / `rhythmLock` 等；`gameplay/input/gameplay_sensor_input.dart`，`sensors/media_sensor_device.dart`。 / Existing processed microphone input. | 当前只拥有一个目标/来源；需要倾斜和麦克风并行，以及一次声事件对头灯与附近光群的受控分发。 / Concurrent tilt/mic and bounded lamp/swarm fan-out. |
| 环境音 / Soundscape | `gameplay/level_screen.dart:230,871` 明确采集麦克风时停音。 / Audio is explicitly stopped while the microphone owns capture. | 真机验证同时播放/采集及自触发抑制，保留旧关卡策略。 / Validate coexistence and feedback suppression without changing legacy rooms. |
| 坡面与滑铲 / Slopes and sliding | `movement/solid_collision_world.dart` 返回 AABB；`player_movement_controller.dart` 为矩形地形移动。 / Rectangle-based collision. | 真坡面接触、速度、低姿态、起身净空、倾斜加速及重放输入。 / Sloped support, low stance, headroom and tilt-driven acceleration. |
| 洞穴照明与陷阱 / Cave light and hazards | 现有 29 个 catalogue kind 中没有头灯、光群、悬丝、水流或开裂岩台。 / None of these are existing registered components. | 新规则、遮挡、辨识、周期/状态与恢复；低拱由地形和低姿态配合。 / Explicit new geometry, timers, visibility and recovery. |
| 检查点 / Checkpoints | `level_simulation.dart:233` 仅首次触碰捕获机制状态；`level_checkpoint.dart` 精确校验 10 个字段并绑定地图 hash。 / First-visit snapshots tied to an exact map. | 分区身份、六个 CP 与演出节点的恢复封装；不把旧存档当任意位置快照。 / Stage/section identity and safe scenic milestones. |
| 关卡与重放 / Campaign and replay | 一入口一 V2 文档；地图最大 128×64；重放 120 Hz、72,000 tick/10 分钟上限。 / One document per stage, bounded maps and ten-minute clips. | 多分区属于一个稳定关卡；分区目标不触发整关完成。先用分区重放，完整跨区编排另有验证；需要扩展时显式版本化。 / One stage across sections, final-goal-only completion, section replays and explicit orchestration/version tests. |

上述 Mobile 源码路径相对于 `apps/mobile/lib/`，测试相对于 `apps/mobile/`。共享源为 `packages/contracts/src/catalogue.ts` 与 `level-v2.ts`；生成副本不作为运行时支持证据。 / Catalogue membership is not runtime support.

## 3. 身份与版本基线 / Identity and version baseline

| 项目 / Item | 本轮确定 / Decision |
| --- | --- |
| 稳定关卡 ID / Stable stage ID | `glowworm-cavern`；已检查当前 19 个入口中不存在，满足现有 slug 规则。 / Reserved, collision-free, valid under current ID rules. |
| 显示位置 / Position | 第 5 章第 1 关；暂名 `5-1 · 萤光洞窟 / Glowworm Cavern`，第五章标题暂用同名，正式名称可后改。 / Chapter 5, stage 1; working chapter/stage title may change without changing the ID. |
| 解锁 / Unlock | 按现有故事顺序接在 `homeward-light`（4-4）之后；原 15 故事关与 4 实验不重排。 / Follow 4-4 in story progression; leave prior ordering intact. |
| 资源命名空间 / Resource namespace | 预留 `glowworm-cavern-*`；分区边界由 P2 灰盒验证，GUIDE S1–S8 是叙事段落，不强制等同八个文件。 / Reserve a prefix; do not prematurely equate narrative beats with file boundaries. |
| 新美术包 / Art pack | 预留 `glowworm-gouache-v1`；尚未注册，不能写进当前可运行 V2 文档。 / Reserved only; not accepted by current validators/runtime. |
| 文档与内容版本 / Version strategy | 本地计划基线 `p0-1`，P1 图稿保持各自版本。每份分区仍以 V2 为起点；新增组件用独立 kind/definitionVersion，新外层 stage manifest 拟从 1 起。若需要改变既有语义或结构，在 P3 明确新 rules/schema 版本及兼容规则；本轮不伪造支持。 / Plan revision p0-1; retain V2 where compatible, add explicit component versions and a proposed version-1 stage envelope. Breaking semantics require a reviewed rules/schema decision in P3. |
| 内容身份 / Content identity | P3 定义 stage manifest 的规范化 hash，覆盖有序分区、每区真实 contentHash、演出与资源版本。现阶段无新地图，不填写虚构 hash。 / Define a canonical stage identity in P3; do not invent content hashes before content exists. |
| 证据 / Evidence | 本目录保存 P0；后续按 `docs/evidence/<date>-glowworm-p2-<topic>/` 分批，记录 commit、设备、命令、已知限制。 / Dated evidence directories with code and device identity. |

以上是制作约定，不是对 `campaign.json`、存档、catalogue 或运行时代码的修改。 / These are documented reservations, not runtime registrations.

## 4. 保存下来的旧基线 / Preserved legacy baseline

`baseline-manifest.json` 保存 **211 个已跟踪文件**的 SHA-256/大小、19 个现役入口的原 ID/位置/contentHash、13 张已验收 P1 PNG 的 hash 与当前 commit。 / The manifest preserves tracked file identity and the existing campaign/P1 inventory.

- **旧关卡 / Old stages:** 15 故事关 + 4 实验；`three-bearings` 退役地图仍由文件清单与旧测试保护。普通章节上限 16，关卡集合上限 64，第五章无需为了编号改 schema。 / Preserve the retired map too; chapter numbering alone needs no format change.
- **存档 / Saves:** 当前 `CampaignProgress.schemaVersion = 2`，目录仍为 `swaybound/campaign-v1`；校验和双槽交替写入。稳定关卡 ID 保留完成记录，最好成绩绑定地图 hash。未来版本文件受到保护。 / Version-2 saves use the existing directory and checksummed alternating slots, with stable IDs and hash-bound bests.
- **检查点 / Checkpoints:** format 1，rules `swaybound-1/checkpoint-1`，单条最多 131,072 字节，绑定 contentHash；不保存原始媒体或活动传感器句柄。 / Strict, map-bound checkpoints contain no raw media/session handles.
- **重放 / Replays:** 保存当前及历史 clip/fixture hashes。`record_route_replays.dart --check` 验证 Firstlight、Sway 两条路线；其他保留路线的覆盖来自完整测试日志，不能把该命令说成覆盖全部十九关。 / Distinguish the two recorded-route checks from broader test coverage.
- **旧美术 / Existing art:** shared pack、导出副本和生成器验证不变；生成检查确认 78 sprites / 82 files，35 brand files。 / Preserve current pack and exported asset identity.
- **证据边界 / Evidence limits:** 没有读取或备份用户真机实际存档，也没有新跑手机 UI 或音频/传感器场景。存档证据是实现、已有 fixture/test 和本轮自动测试，不是设备备份或真机验收。 / No personal device save was accessed; tests are not a device backup or hardware acceptance.

已有设备/界面记录见 [官方续玩](../2026-09-27-official-checkpoint-resume/README.md)、[恢复操作](../2026-09-27-checkpoint-recovery/README.md)、[双槽存档](../2026-09-27-campaign-save-slots/README.md) 和 [菜单](../2026-09-27-level-menus/README.md)；这些是历史证据，本轮未重拍。 / These remain historical evidence, not newly repeated device trials.

## 5. 实现任务与依赖 / Implementation tasks and dependencies

**负责人 / Ownership:** Issue 实际负责人 RIOne1 对范围与验收负责；当前约定由 Codex 执行本地实现、由用户执行真机试玩；团队独立 PR reviewer 尚未指定。下表是本地执行分工，不是远程指派。 / RIOne1 owns acceptance, Codex performs authorized local implementation, and the user supplies physical-device playtests. An independent team reviewer is still unassigned; no remote assignments were made.

| 任务 / Task | 依赖 / Depends on | 可检查交付 / Reviewable result | 执行 / Execution |
| --- | --- | --- | --- |
| T1 坡面滑铲 / Slope-slide prototype | P0/P1 | P2 最小房间，坡面/低拱/坑洞/停止；旧运动回归不变。 / Playable room and legacy movement checks. | Codex + 用户试玩 / device playtest |
| T2 并发输入与声音 / Concurrent input/audio | P0；最终联测需 T1 / integration needs T1 | 倾斜不中断麦克风，环境音不误触发；暂停/后台统一清理。 / Native coexistence and lifecycle evidence. | Codex + 用户 iPhone / iPhone QA |
| T3 光与危险辨识 / Lighting prototype | T2；可先注入测试事件 / synthetic events initially | 头灯与光群对比、遮挡、细丝、到期和刷新；无真实权限时明确失败。 / Readable light/hazards and bounded event response. | Codex + 用户视觉审核 / visual review |
| T4 观景性能切片 / Scenic stress slice | P1；可独立 / independent | 密集光点、反射、瀑布、两乘客的真机采样与画质取舍。 / Phone profile with quality decisions. | Codex + 用户真机 / hardware QA |
| T5 分区与船上恢复 / Section and boat recovery | P0；与 T2 协调 / coordinate lifecycle | 跨区原子转换、NPC/船一致恢复、最后上岸才完成。 / Minimal orchestration and failure recovery. | Codex + 用户恢复试玩 / recovery trial |
| T6 数据合同 / P3 contracts | T1–T5 结论 / findings | schema/catalogue/support/fixtures、stage identity 与存档/重放版本。 / Cross-language contracts and compatibility. | Codex；团队 review / team review |
| T7 正式资产 / P4 art | P1 + T3/T4/T6 规格 / specifications | 分层场景、角色动画、光层/锚点、船/NPC；三种拼接布局。 / Reusable runtime art pack. | Codex + 用户选图 / art acceptance |
| T8 户外切片 / P5 outdoors | T1/T6/T7 | 爬山、滑铲、双桥、CP1/CP2。 / Outdoor playable slice. | Codex + 用户试玩 |
| T9 洞穴组合 / P6–P7 cave | T2/T3/T6/T7 | 教学→两两组合→最后挑战，CP3–CP6与岔路。 / Taught cave progression and recovery. | Codex + 用户试玩 |
| T10 船与观景 / P8 scenic ferry | T4/T5/T6/T7 | 手动→登船→自动观景→上岸，跳至码头与续玩。 / Full scenic lifecycle. | Codex + 用户试玩 |
| T11 组装与交付 / P9–P10 delivery | T8–T10 | 单关离线身份、Web/合同一致性、全程 Android/iOS、回归与最终证据。 / Integrated stage and final platform evidence. | Codex、用户、独立团队 reviewer |

执行顺序为 T1 → T2 → T3；T4/T5 可在接口明确后单独推进。P2 每项都要保存真实运行证据与限制；当前仅完成准备工作，表内任务均未实现。 / Start with T1, then T2 and T3. Independent work may follow once interfaces are clear; no P2 prototype is implemented here.

## 6. 本轮验证 / Verification performed

所有命令使用已有依赖，没有升级或重新生成关卡/重放。 / Existing dependencies were used; maps/replays were not regenerated.

| 检查 / Check | 结果 / Result | 日志 / Log |
| --- | --- | --- |
| Flutter 分析 / Analyze | Exit 0，No issues found | [flutter-analyze.txt](flutter-analyze.txt) |
| Mobile 全套 / Full test suite | Exit 0，731 passed，1 skipped；跳过的是仅 Web 路径的 station case。 / One Web-only station case skipped on VM. | [flutter-test.txt](flutter-test.txt) |
| Contracts | Exit 0，43 passed；V2 与 public-play 生成物匹配。 / Generated fixtures match. | [contracts-test.txt](contracts-test.txt) |
| 旧图包 / Art | Exit 0，78 sprites、82 shared files、35 brand files | [art-check.txt](art-check.txt) |
| 路线重放 / Recorded routes | Exit 0，Firstlight 531 ticks / 9 steps；Sway 734 / 5，均无死亡抵达终点。 / Both complete without deaths. | [replay-check.txt](replay-check.txt) |

从 `apps/mobile` 执行 / Run from `apps/mobile`:

```sh
/Users/rione1/flutter/bin/flutter analyze --no-pub
/Users/rione1/flutter/bin/flutter test --no-pub --reporter expanded
/Users/rione1/flutter/bin/cache/dart-sdk/bin/dart run tool/record_route_replays.dart --check
```

从仓库根目录执行 / Run from repository root:

```sh
SWAYBOUND_NODE_BIN=/Users/rione1/.nvm/versions/node/v24.20.0/bin bash scripts/node-tool.sh npm run test --workspace @journalocracy/contracts
SWAYBOUND_NODE_BIN=/Users/rione1/.nvm/versions/node/v24.20.0/bin bash scripts/node-tool.sh npm run check:art
python3 docs/evidence/2026-09-28-glowworm-p0/verify_baseline.py
```

前五条命令实际用 `> <本目录对应日志> 2>&1` 保存输出；Mobile 工作目录下的相对路径为 `../../docs/evidence/2026-09-28-glowworm-p0/`。 / The first five commands redirected stdout/stderr to the linked logs.

**环境处理 / Environment:** 初次 Flutter/Dart 命令被 SDK/用户级缓存写权限阻止，获准后重跑通过；Node wrapper 默认缓存未准备，显式使用现有且版本匹配的 NVM Node。未安装依赖或改环境设置。 / Cache permission retries and an existing matching Node path resolved environment constraints; no installation or settings changes.

**未运行 / Not run:** 完整 Web/API suite、数据库集成、Android/iOS build、手机手工路线、传感器与性能测试。本轮为 P0 文档与现有基线，不把上述项目标为通过。 / Web/API, database, device builds and physical sensor/performance validation remain unverified by this turn.
