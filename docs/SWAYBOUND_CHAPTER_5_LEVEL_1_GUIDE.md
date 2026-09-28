# Swaybound 5-1 萤光洞窟制作指南 / Glowworm Cavern Production Guide

> **状态 / Status:** 四区版本持续真机打磨。本轮修正地下河音频会话切换，降低洞顶让站立时可见固定幼虫，仅滑铲起跳保留落地帧。行走连贯性先研究，不改行走代码与图集，待用户复验。 / Device polish: stable cave/river audio session, standing-visible ceiling colonies and landing poses only after slide jumps. Walking continuity is under study; walking code and atlases remain unchanged.
>
> **日期 / Date:** 2026-09-28
>
> **关联 / Tracking:** [Issue #51 — Add a complex mobile level combining mechanics and a new visual theme](https://github.com/UOA-CS734-S2-2026/project-implementation-journalocracy/issues/51)
>
> **工作分支 / Working branch:** feat/51-complex-mobile-level
>
> **工作名 / Working title:** 5-1 · 萤光洞窟 / 5-1 · Glowworm Cavern
>
> **中文：** 本文件记录设计访谈 Q1–Q30 及最终确认后的制作基线。各阶段状态与证据见第 9 节；P1 图稿和选图已完成；正式实现与自动证据见制作报告，尚未声称整关真机通过。先在同一个文件内保留中英文；整个关卡实现并验收完成后，再删除英文对照、保留完整中文指南。主角已选 C01-A；正式关卡名与具体参数在后续探索和验收阶段确定。
>
> **English:** This file records the production baseline confirmed through design questions Q1–Q30 and the final shared-understanding confirmation. Section 9 records phase status and evidence; P1 artwork and selections are complete; production implementation and automated evidence are recorded in the production report, while whole-stage device acceptance remains pending. Keep Chinese and English together in this file until the entire level is implemented and accepted, then remove the English counterpart while retaining the complete Chinese guide. C01-A is the selected protagonist; the final title and numerical tuning remain subject to later exploration and acceptance.

## 1. 使用方式与决策边界 / How to use this guide

**中文：** 内容分为四种状态：**已确认目标**必须实现或回到设计讨论；**原型起始值**允许依据记录的试玩结果调整；**美术探索项**需要先产出样稿、由用户选择；**后续评估项**不属于当前完成条件。工程结构建议是实现这些目标的路线，不能被当作现有代码接口。后文所有制作复选框初始都未完成。

**English:** Four statuses apply: **confirmed goals** must be delivered or explicitly reconsidered; **prototype starting values** may be tuned from recorded playtests; **art exploration items** require samples and user selection; **later evaluation items** are outside the current completion gate. Engineering proposals describe a route to the goals, not existing code interfaces. All production checkboxes begin unchecked.

**中文：** 本关是现有 V2 旅程之后的内容与能力扩展。历史 First Release MVP 的两个 V1 关卡和占位美术限制不能代表这次已确认的范围。新画风只作用于本关及其明确选择的美术包，其他章节继续使用自己的资源。保留固定步长、确定性运动与碰撞、表现层独立的既有架构。

**English:** This level extends the current V2 journey. The historical First Release MVP's two V1 levels and placeholder-art limits do not describe the confirmed scope here. Apply the new look only to this level and its explicitly selected art pack; other chapters retain their own resources. Preserve fixed-step deterministic movement/collision and the separation of simulation from presentation.

**中文：** 开发顺序为：视觉探索 → 用户确认风格与主角 → 高风险技术原型 → 正式资产与组件 → 分区组装 → 全关卡验收。项目范围保留全部已确认设想；技术困难或审美不达标要记录、重新讨论，不能悄悄删除功能或切换为旧的像素美术备用方案。开始实现前重新阅读 Issue #51 的完整正文与评论；本文件以本次用户确认的设计为依据，未声称已经修改远程 Issue。

**English:** Work in this order: visual exploration → user selection of art and protagonist → high-risk technical prototypes → production assets/components → section assembly → full-level acceptance. Retain all confirmed ideas. Record and revisit technical or aesthetic problems rather than silently removing features or switching to the old pixel-art fallback. Re-read the complete Issue #51 body and comments before implementation. This guide follows the user's confirmed design and does not claim to have updated the remote issue.

## 2. 已确认的体验目标 / Confirmed experience goals

| 决策 / Decision | 制作基线 / Production baseline |
| --- | --- |
| 情绪 / Emotion · Q1 | 探险、适度紧张，最后由壮观景色带来放松与惊艳；不是恐怖关。 / Adventure and moderate tension, resolved by relief and visual wonder rather than horror. |
| 时长 / Duration · Q2 | 原 12–15 分钟为历史起始目标。首轮真机反馈后优先删除重复安全路段，以有效挑战和实际试玩节奏为准；观景保持 120 秒、可跳过，并增加逐段变化。 / The original 12–15 minutes is a historical starting target. Device feedback prioritises removing repetitive safe travel and measuring meaningful play; the skippable 120-second voyage now has staged visual progression. |
| 范围 / Scope · Q4 | 保留全部设想，接受分阶段投入；没有在本次访谈中约定固定截止日期或工时预算。 / Retain all ideas and deliver in stages. No fixed deadline or labour budget was agreed in this interview. |
| 公平性 / Fairness · Q5 | 危险在进入致命距离前可识别；黑暗制造压力，不依赖盲跳和必死试错。 / Hazards must be readable before lethal proximity. Darkness creates pressure without mandatory blind jumps or trial-by-death. |
| 美术 / Art · Q3, Q8, Q9 | 本关独立的手绘水粉绘本方向；同时探索主角 A 和主角 B，由用户比较后选定。 / A distinct hand-painted gouache storybook direction for this level; explore protagonist A and B for user comparison. |
| 路线 / Route · Q11, Q16 | 清晰向前、有显著洞外爬升与少量短岔路；不是迷宫。 / Clear forward progression, substantial outdoor ascent and short optional detours, not a maze. |
| 叙事 / Narrative · Q15 | 环境、动作、音景和镜头讲故事；摆渡人以招手、登船、掌舵和指向洞顶交流。 / Tell the story through environment, gestures, soundscapes and framing; the guide waves, boards, takes the helm and points upward. |
| 设备 / Devices · Q6, Q18, Q22 | iPhone 优先真机迭代，随后 Android；默认真实传感器，没有普通游玩触控替代。 / Iterate on physical iPhone first, then Android; use real sensors without a normal-play touch substitute. |
| 制作工具 / Authoring · Q28 | 新机制进入共享格式与运行时，补齐 Web 基本放置、参数编辑、导入导出和试玩。 / Add new mechanics to the shared format/runtime and support basic Web placement, properties, import/export and playtesting. |
| 地图方案 / Map strategy · Q26 | 当前采用 A：一个关卡、多个相连分区。B：单张连续巨大地图保留为理想方向，全部完成并测试后再评估。 / Build A now: one stage with connected sections. Keep B, one continuous large map, as an ideal to evaluate only after full completion and testing. |

### 2.1 生物与幻想的边界 / Biology and fantasy

**中文：** 洞顶 glowworm 参考新西兰真菌蚋幼虫的蓝绿色发光、丝管与带黏液珠的悬丝。幼虫可在丝管内移动，不能把它们解释为飞舞的甲虫。会被声音唤醒并飞向前方的“引路光群”是另一类幻想生物。丝线触碰致命是游戏规则与尺度夸张，声音驱动飞行不是对真实动物行为的陈述。两者共享色系，但静止群落、串珠悬丝与飞行光群有不同形态。

**English:** Base the ceiling glowworms on New Zealand fungus-gnat larvae: blue-green light, silk tubes and hanging threads beaded with sticky droplets. Larvae can move within their tubes; do not depict them as flying beetles. The sound-awakened guiding swarm is a separate fictional creature. Lethal thread contact is a gameplay/scale exaggeration, and sound-driven flight is not a claim about real animal behaviour. Share a colour family while distinguishing the colony, beaded threads and flying swarm.

## 3. 路线、节奏与关卡分区 / Route, pacing and sections

**中文：** 下表是制作编排，不是已经存在的地图。S1–S8 为文档分段标识；实际资源分区边界在灰盒阶段确定，不必一行对应一份文件。所有分区属于同一个 5-1。以无反复死亡的路线计时，并单独记录首次探索、岔路与失败时间。

**English:** This is a production layout, not an existing map. S1–S8 are guide labels; determine actual resource-section boundaries during greyboxing rather than requiring one file per row. Every section belongs to the same 5-1 stage. Measure the route without repeated deaths, recording initial exploration, detours and failures separately.

| 段落 / Act | 内容与情绪 / Content and emotion | 起始配时 / Initial pacing | 检查点 / Checkpoint |
| --- | --- | --- | --- |
| S1 牧场与洞口 / Pasture to cave | 山脚羊群 → 多层爬升 → 山脊俯瞰 → 滑铲坑洞 → 折叠桥 → 罗盘桥。远山、谷地与镜头上移体现真实高度。 / Sheep below, layered ascent, ridge outlook, slide gaps, folding bridge and compass bridge. Valley parallax and vertical camera travel communicate altitude. | 约 3 分钟 / About 3 min | 山脊 CP1；洞口固定灯 CP2 / Ridge CP1; entrance lamp CP2 |
| S2 进入黑暗 / Entering darkness | 在安全灯下学习声音点灯，再处理短小落差；前方由暗到隐约可见。 / Learn voice lighting at a safe lamp, then negotiate small drops and limited visibility. | 约 1.5 分钟 / About 1.5 min | 第一处近距离群落 CP3 / First close colony CP3 |
| S3 丝线与水 / Threads and water | 先展示悬丝、光群引路与岩岸缺口，再轻度组合；侧向水流已按复验反馈移除。 / Introduce threads, guided light and broken rock banks before combining them; lateral currents were removed after review. | 约 2 分钟 / About 2 min | 安全岩台 CP4 / Safe ledge CP4 |
| S4 深处探索 / Deeper exploration | 大型垂下钟乳石、开裂岩台与已有危险形成两两组合；CP4 后通过平地镜面光桥跨沟。 / Pair giant hanging stalactites and cracking ledges with learned hazards; cross the level-ground prism bridge after CP4. | 主路约 2 分钟 / About 2 min main route | 最终挑战前 CP5 / CP5 before the final challenge |
| S5 最后挑战 / Final challenge | 用已教过的滑行、观察与光群完成最后一组陷阱，不再突然增加新规则。 / Combine learned movement, observation and guided light without introducing a surprise rule. | 约 1.5 分钟 / About 1.5 min | 登船岸边 CP6 / Boarding shore CP6 |
| S6 遇见摆渡人 / Meeting the guide | 安全的倾斜驾驶 → 中途岸边停稳 → NPC 登船并接管。 / Safe tilt steering, an intermediate mooring, then NPC boarding and takeover. | 手动约 20–35 秒，登船另计 / About 20–35 s manual steering, plus boarding | 最后陆地 CP6；接管完成内部续玩记录 / Last land CP6; internal resume after takeover |
| S7 地下星河 / Underground stars | 低顶星廊 → 巨大萤光大厅 → 静水出口，加入瀑布、薄雾、滴水与倒影。 / Low star corridor, vast luminous hall, still-water exit, with waterfall, mist, droplets and reflections. | 先按 120 秒 / Start at 120 s | 接管、大厅、出口三个内部续玩节点 / Takeover, hall and exit resume milestones |
| S8 上岸 / Landing | 船锁定码头，恢复角色控制，走上岸到达终点。 / Moor the boat, restore character control and walk ashore to the goal. | 约 15 秒 / About 15 s | 上岸终点才完成 / Completion only at the shore goal |

**中文：** 配时合计只是灰盒参考，不能用强制等待凑满 12–15 分钟。主路线优先清晰；岔路奖励景色而非必须收集的物品。窄通道、岩拱或洞口适合掩护分区转换，但转换点必须安全，不发生在跳跃、急流、丝线或登船动作的中途。

**English:** The pacing budget is a greybox reference, not a reason to pad the level with forced waiting. Keep the main route readable and reward detours with scenery rather than mandatory collectibles. Use narrow passages, arches or entrances to conceal section transitions, always at safe locations rather than during a jump, current, thread crossing or boarding animation.


### 3.1 首轮真机反馈后的路线修订 / Route revision after the first device trial

**历史记录 / Historical record:** 此轮的镜面岔路与水流设计已由下方 3.2 的用户复验修订替代。 / The mirror detour and currents in this revision are superseded by the user's follow-up in 3.2 below.

**中文：** 24 个步行分区仍属于同一关；每段改为独立编排，横向总格数由 3,072 减至 1,974（减少 35.7%）。保留六个检查点和镜面岔路，移除重复长平地。新增石笋跳跃、低悬丝禁跳、断续开裂岩台、不同节奏的水流以及“滑行—站起—跳跃”的组合。石笋复用既有 `spikeUp` 逻辑，用同风格石灰岩表现，不引入另一套碰撞系统。正常步速的无支撑缺口最多三格；宽滑铲缺口保留足够助跑和落脚处。

**English:** The 24 walking sections remain one stage, now individually authored. Their total width drops from 3,072 to 1,974 cells (35.7%). Six checkpoints and the mirror detour remain. Encounters combine pointed limestone jumps, low silk that discourages jumping, interrupted cracking shelves, differently timed currents and slide–stand–jump sequences. Limestone fangs reuse `spikeUp` collision. Unsupported normal-speed gaps are at most three cells; wider slide gaps retain approach and landing room.

**中文：** 合成理想输入主路约 4 分 56 秒，加最短手动划船、上船和 120 秒观景约 7 分 16 秒。这不是首次人类试玩时长；不会加等待或空路把数字拉回 12–15 分钟。观察、镜面岔路、失败和恢复时间由新版真机测试记录。

**English:** Synthetic ideal input takes about 4m56s on foot and 7m16s including the shortest manual ferry, boarding and 120-second scenery. This is not a human first-play measurement. Do not add empty travel or waiting to restore the old target; measure exploration, detour, failures and recovery separately.

**中文：** 观景编排为稀疏星廊 → 光群引路 → 大厅拉远 → 水帘与石窗 → 暖色洞口 → 靠岸步行。景物采用固定世界位置或不同深度的视差，不随镜头重新随机摆放；减少动态效果关闭缓慢拉远与装饰运动。NPC 码头位于后景高岸，上船跳板仅在登船时出现，自动航行前收起；终点船头停在岸前，恢复触控步行。

**English:** Scenic beats progress through a sparse corridor, guiding lights, a widening hall, waterfalls and stone windows, a warm exit and disembarkation. Scenery uses stable world/parallax positions; reduced motion removes zoom and decorative animation. The NPC pier is on the raised background bank, with a temporary boarding gangway retracted before sailing. The final bow stops before the bank and touch walking resumes.

**复验记录 / Retest record:** [真机反馈修订与检查 / Device-feedback revision and checks](evidence/2026-09-28-glowworm-device-polish/README.md).

### 3.2 洞穴复验后的当前设计 / Current design after cave review

**中文：** 按最新九项反馈，移除半透明岩拱/出水口叠图，洞顶用连续不透明岩体连接；滑行障碍使用大型下垂钟乳石，碰撞向上接至洞顶，不能跳上悬空块。岩壁群落表现为约 0.7–1.05 世界像素的静止亮点；引路光群保留更大的移动亮点和照明范围。

**English:** The latest nine-point review removes translucent arch/stream-mouth overlays and connects the roof with opaque rock. Giant hanging stalactites replace slide blocks, with ceiling-connected collision and no floating top to stand on. Stationary wall larvae are roughly 0.7–1.05 world-pixel light points; guiding swarms remain larger, moving and more illuminating.

**中文：** The mirror alcove 改为主路线平地跨沟：两岸同高、缺口八格、激活区在左岸。复用原 Prism Observatory V2 的相对旋转目标 -250、容差 75、稳定 350 ms；进入标记时记录当前握姿，不重启洞内麦克风。光束角度与逻辑对准一致，锁定后桥保持。此修订明确替代“可选高处镜面岔路”。

**English:** The mirror alcove is now a main-route crossing with level banks, an eight-cell gap and a left-bank activation mark. It reuses Prism Observatory V2's relative-rotation target -250, tolerance 75 and 350 ms dwell. Arrival establishes the playing-grip baseline without restarting cave microphone capture. Beam angle matches alignment logic and the solved bridge latches. This supersedes the optional raised mirror detour.

**中文：** 侧向溪流从正式地图移除，美术与组件支持保留。摆渡人木台立于实心岩岸。重绘木船，船身与前景船舷使用同一原图，最终靠岸后依旧遮住船内摆渡人下半身。当前自动理想输入计时约步行 4 分 57 秒、全程 7 分 17 秒；真实试玩、观察与失败时间另行记录，不增加空路凑时长。测试入口继续默认全亮。

**English:** Lateral currents are removed from the official maps while assets/component support remain. The guide's timber pier stands on solid rock. The redrawn boat and foreground hull use one master, keeping the guide's lower body inside the boat after docking. Synthetic ideal timing is about 4m57s on foot and 7m17s overall; human exploration and failures remain separate, without padding. The diagnostics entry still defaults to full cave lighting.

**复验记录 / Retest record:** [九项修订、截图与验证 / Nine fixes, captures and verification](evidence/2026-09-28-glowworm-cave-review/README.md).

### 3.3 当前四区版 / Current four-region revision

**中文：** 本节替代上方历史小分区编排。实际地图只保留四个连续区域：洞穴外（252×36 格）、洞穴前段（260×36）、洞穴深处（336×36）、地下河区（128×36）。六个检查点在四区内按 1/2/2/1 分布。步行地图总宽由 1,974 格减至 848 格，减少约 57%；坑洞、石笋、低垂钟乳石、悬丝和开裂岩台交错布置，镜面木桥设在深处同高岩岸之间的必经跨沟位置。保留侧向溪流美术，地图不放置侧向溪流。不会为了恢复旧时长添加空走路或等待。

**English:** This supersedes the historical small-section layout above. Four real continuous regions remain: outside (252×36 cells), entrance (260×36), depths (336×36), underground river (128×36). Six rests are distributed 1/2/2/1. Walking width falls from 1,974 to 848 cells, about 57%, with gaps, limestone fangs, hanging stalactites, silk and cracking shelves interleaved. The mirror-operated wooden bridge spans a required gap between level banks in the depths. Current artwork is retained without current hazards in these maps. Do not pad walking or waiting to restore the old duration.

**中文：** 滑行动作与站立采用相同素材像素比例；洞顶钟乳石延长并保持比例，孤立丝线补接石灰岩根部；镜面机关锁定后木桥从左向右伸展。主角脚部降低至船舷内，并在上岸时平滑回到地面。摆渡人靠岸后停止划桨。手动船速增加 20%（76.8 逻辑像素/秒）；观景暂定 105 秒，演出与内部恢复点同比缩放。当前合成理想输入约 2 分 12 秒步行、加最短划船和观景共 4 分 14 秒；不代表真人首次游玩时间。

**English:** Sliding and standing share source-pixel scale. Ceiling stalactites extend downward without distortion and isolated silk connects to limestone roots. The mirror mechanism extends a timber bridge left-to-right. Passenger feet sit inside the hull, then smoothly join the bank during landing; the guide stops rowing at the dock. Manual speed increases 20% to 76.8 logical px/s. Scenery takes 105 seconds with proportionally placed story/resume beats. Synthetic ideal traversal takes about 2m12s on foot or 4m14s including minimum sailing and scenery; this is not human first-play timing.

**中文：** 第五章使用原首页、关卡选择和设置入口，正式启动目标为 `lib/main.dart`；暂停、指南、检查点恢复、整关重开和退出确认采用原关卡的纸质菜单。原有关卡解锁规则保留。独立检查入口仍可关闭黑暗并选择四个区域，不写入正式旅程进度。5-1 新布局身份改变会使旧的未完成续玩失效，但保留已完成章节与设置。

**English:** Chapter 5 uses the original home, journey and settings via `lib/main.dart`. Pause, guide, checkpoint recovery, whole-stage restart and exit confirmation reuse the ordinary paper menu. Existing unlock rules remain. The separate inspection entry can disable darkness and select any of the four regions without writing campaign progress. Changed 5-1 content invalidates its old in-progress resume while preserving completed stages and settings.

**中文：** 官方四区专用上限为 512×48 格、128 实体、786432 字节；公共/旧地图仍为原限制。地表轮廓、实体分组与低拱碰撞缓存，仅绘制镜头附近地表；背景按原始比例铺接。详细决策见 [ADR 0003](adr/0003-bound-four-continuous-glowworm-regions.md)，验证与新真机清单见[本轮证据](evidence/2026-09-28-glowworm-four-regions/README.md)。

**English:** Official regions are bounded to 512×48 cells, 128 entities and 786432 bytes; public/legacy limits stay unchanged. Cached surfaces, entity groups and hanging-rock collision reduce repeated work; viewport culling and proportion-preserving backgrounds control drawing. See [ADR 0003](adr/0003-bound-four-continuous-glowworm-regions.md) and [current evidence](evidence/2026-09-28-glowworm-four-regions/README.md).

## 4. 美术风格规范 / Art direction bible

### 4.1 共用风格描述 / Shared visual description

**中文：** 具有电影构图的二维侧视手绘水粉绘本。用不透明水粉的大色块塑造岩体、布料、木船和坡地，辅以少量水彩晕染与细微纸张颗粒。轮廓具有手工绘制的不规则感，但角色、可站立表面与危险边界清楚。背景柔和、细节密度较低；前景装饰适度遮挡画框边缘，不遮住落脚点或丝线。用分层视差、局部明暗和色温变化表现纵深，不以透视改变可玩平面。湿岩有克制的局部反光；布料和木头保持哑光；发光只属于光源、受光表面和受控的散射区域。

**English:** A cinematic, side-on 2D storybook painted in opaque gouache. Build rock, cloth, timber and hills from broad painted shapes, with restrained watercolour bleeding and fine paper grain. Edges feel handmade while characters, standing surfaces and hazard boundaries remain readable. Keep distant scenery softer and less detailed; foreground framing must not hide landings or threads. Use layered parallax, local value contrast and colour temperature for depth without changing the playable plane. Wet rock has restrained highlights, fabric and wood remain matte, and glow belongs to actual sources, illuminated surfaces and controlled scattering.

### 4.2 画面与资产必须统一的规则 / Consistency rules for scenes and assets

| 项目 / Item | 规则 / Rule |
| --- | --- |
| 视角 / View | 游戏素材以严格侧视为主；场景远景可有轻微绘本透视，但平台顶面、船甲板、桥与角色脚底必须对齐游戏平面。 / Use strict side profiles for gameplay assets. Backgrounds may suggest illustrated depth; platforms, decks, bridges and feet must align to the game plane. |
| 形体 / Form | 大形先行、细节从属；羊群圆润，岩体厚重，木船细长稳定，主角轮廓容易从暗背景分离。 / Prioritise large forms: rounded sheep, substantial rocks, a stable elongated boat and a protagonist readable against darkness. |
| 笔触 / Brushwork | 同一视觉尺度的短水粉笔触和低对比颗粒；避免某个资产突然变成照片、矢量图标、像素图或光滑 3D。 / Consistent gouache strokes and low-contrast grain; no isolated photorealistic, vector-icon, pixel-art or glossy 3D assets. |
| 描边 / Outlines | 避免粗黑漫画描边；用较深的局部色和明暗边界分离物体。 / Avoid thick black cartoon outlines; separate forms with darker local colour and value edges. |
| 光影 / Lighting | 基础漫反射与动态发光分层；头灯、光群与水面反射不能预先烘焙成每张素材里互相矛盾的光向。 / Separate diffuse painting from dynamic emission; do not bake conflicting headlamp, swarm and reflection directions into every asset. |
| 危险可读性 / Hazard readability | 悬丝本体、黏液珠、坑缘与水势变化要清楚；不是只用颜色表示危险。 / Read threads, droplets, pit rims and changing water shape through form and motion, not colour alone. |
| 装饰层 / Decoration | 装饰不生成碰撞；前景雾、水滴和钟乳石不掩盖即时操作信息。 / Decorations do not create collision; foreground mist, drips and stalactites must not hide immediate gameplay information. |
| 界面 / UI | 概念图中的文字只作布局参考，正式按钮和文字由真实 UI 绘制；保持操作对比度与安全区。 / Text in concepts is only a layout reference; real UI renders labels/buttons with readable contrast and safe-area placement. |

### 4.3 候选调色板 / Candidate palette

**中文：** 以下颜色是可执行的第一轮样稿输入，不是经过用户选图或手机验证的最终色值。确认母版后以版本号冻结色板，并同步检查不同屏幕亮度下的可读性。颜色比例和明暗关系比逐像素匹配更重要。

**English:** These colours are actionable starting inputs for concept work, not final swatches approved from images or validated on phones. Freeze a versioned palette after selecting master references and test readability at different display brightness settings. Colour relationships and value hierarchy matter more than pixel-perfect matching.

| 用途 / Role | 候选色 / Candidate |
| --- | --- |
| 纸面与羊毛 / Paper and wool | #EEE7D7 |
| 温暖日光 / Warm daylight | #E4C58C |
| 山坡草地 / Hillside grass | #7E9470 |
| 深草与苔藓 / Deep grass and moss | #465F54 |
| 远山 / Distant hills | #718791 |
| 洞穴最暗处 / Deep cave shadow | #101B2D |
| 岩体中间调 / Cave rock midtone | #294653 |
| 湿岩亮部 / Wet-rock highlight | #658083 |
| 自然生物光 / Natural bioluminescence | #68CEC6 |
| 高光光核 / Bright light core | #D4F3DB |
| 头灯与码头暖灯 / Headlamp and dock lamp | #F1D9AB |
| 木船 / Timber boat | #725B4A |

**中文：** 洞外保持柔和暖绿；入口逐步减少暖色；挑战区保留深靛暗部、冷青受光岩壁和小范围暖头灯；大厅增加蓝青光点密度与水面倒影，而不是把整个画面提亮为霓虹。危险提示可以增加局部对比，但不把所有自然物体涂成同一种警告红。

**English:** Begin with soft warm greens, reduce warmth through the entrance, and retain indigo shadows, cool illuminated rock and a small warm headlamp in the challenge area. Increase blue-green point density and water reflections in the great hall rather than turning the entire scene into neon. Use local contrast for hazards without painting every natural object the same warning red.

### 4.4 两套主角探索 / Two protagonist explorations

**主角 A / Protagonist A**

**中文：** 保留已有旅者的奶白折角头罩、较小深色面部、青绿色外衣与金色识别点，以水粉重绘，加入合适的头灯和小背包。现有手提金灯属于旧角色身份；本关可转为腰侧熄灭的纪念物或在新设计中有意整合，具体在角色设定图选择时确认，不能默认再增加一个无限照明源。保持与背景和船同一笔触、材质和侧视规则。

**English:** Reinterpret the existing traveller's cream folded hood, small dark face, teal outerwear and gold accents in gouache, adding a suitable headlamp and small pack. The old warm hand lantern is an identity cue; decide at the character-sheet gate whether it becomes an unlit keepsake or is deliberately incorporated. It must not silently become a second unlimited light source. Match the scenery and boat in brushwork, materials and side-view construction.

**主角 B / Protagonist B**

**中文：** 全新幻想探险者，不预设真人身份、年龄或性别。第一轮尝试圆润而清晰的探险头罩、短外套、小背包和稳固靴子，使用与 A 相容的奶白、低饱和青绿和暖金细节；通过头身比例、衣服剪影与面部可见程度探索差异。不要只换颜色冒充新方案，也不要因为是新角色就换另一种渲染风格。具体造型属于待用户选图的探索项。

**English:** Explore a new fictional adventurer without assuming a real identity, age or gender. Start with a readable rounded explorer hood, short outerwear, compact pack and sturdy boots in compatible cream, muted teal and warm-gold accents. Explore proportion, clothing silhouette and face visibility. It should be a genuinely distinct design within the same rendering language, not a recolour or a different art style. The exact design remains an image-selection decision for the user.

**中文：** A/B 对比页应使用同一姿态、相同画面占比、同一背景光照和并列的洞外/洞内缩略图。先比较角色身份、轮廓、亲和力与小尺寸可读性，再选定一个方案制作完整动画。当前旅者参考为 40×40 逻辑画框、脚底锚点 [16,38]；这是现有事实，不限制新素材的输出分辨率。新画框如改变，需要明确映射锚点与碰撞参考。

**English:** Compare A and B in the same pose, image scale and lighting, with matching outdoor/indoor thumbnails. Judge identity, silhouette, warmth and small-screen readability before committing to a full animation set. The current traveller uses a 40×40 logical frame with feet anchor [16,38]; that is an existing contract, not a limit on new texture resolution. If the presentation frame changes, explicitly map its anchors and collision reference.

### 4.5 场景、船、NPC 与危险物 / Environment, boat, NPC and hazards

**中文：** 山坡用连续草地、裸露石灰岩、栅栏片段和远处羊群体现新西兰牧场气质；羊群属于背景生命感，不作为随机阻路敌人。洞穴由有重量感的石灰岩、岩拱、裂缝、钟乳石和水体组成，避免同一背景纹理机械重复。挑战区与观景区共享地质语言，但观景区增加垂直尺度、层次和更宽水面。

**English:** Suggest New Zealand pasture through continuous grassy slopes, exposed limestone, occasional fencing and distant sheep. Sheep provide background life rather than random obstructing enemies. Build the cave from substantial limestone, arches, fissures, stalactites and water, avoiding obvious repeated backdrops. Share geological forms between challenge and scenery areas, with greater height, layering and broader water in the finale.

**中文：** 船采用稳定、低舷、适合两人乘坐的小木船方向；保留清晰水平甲板与靠岸接触关系，船体装饰不改变碰撞。摆渡人以温和沉静的身形、雨披或厚外套、实用灯具与自然划船动作建立可信度；人物细节在草图阶段选择，不借未经研究的文化符号表达“新西兰”。动画重点是招手、登船、接管、指向洞顶及划船。

**English:** Explore a stable low-sided timber boat with room for two. Keep its deck and mooring contacts readable; decorative hull changes do not alter collision. Give the guide a calm silhouette, practical outerwear, a useful lamp and natural rowing gestures. Select specifics in sketches; avoid using unresearched cultural symbols as shorthand for New Zealand. Key actions are waving, boarding, taking over, pointing and rowing.

**中文：** 致命悬丝由细丝和黏液珠共同构成，长短、疏密有变化。可碰撞丝线的高光必须与实际细碰撞形状对应；背景非交互悬丝应降低对比并移到明确的背景深度。观景区的悬丝和水滴全部为安全景物，不能继续套用挑战区的死亡碰撞。

**English:** Build lethal threads from fine strands and sticky beads with varied lengths and spacing. Their highlights must correspond to precise collision shapes; non-interactive background threads need lower contrast and clearly different depth. Scenic threads and droplets are safe decoration, not leftover lethal challenge colliders.

### 4.6 分层与动画合同 / Layer and animation contracts

**中文：** 场景至少区分远景轮廓、中景岩体、可玩地形、交互对象、角色、发光层、受控前景装饰和 UI。基础色、发光、遮光与反射按需要分离。手绘发光外观可以作为参考，但动态照明、遮挡和危险可读性必须在游戏中实际验证。概念插画不是直接裁切即可运行的素材包。

**English:** Separate distant silhouettes, midground rock, playable terrain, interactables, characters, emission, controlled foreground decoration and UI. Split diffuse colour, emission, occlusion and reflection where needed. Painted glow may guide the look, but dynamic lighting, occlusion and hazard readability must be tested in the game. A concept illustration is not automatically a production-ready sprite pack.

**中文：** 角色基础动画包括待机、跑动、跳跃、下落、落地、死亡与完成；新增滑铲进入/保持/退出、倾斜斜坡上的步行表现、登船/稳定乘船/下船及抬头观景。NPC 与船单独制作状态，船的运动不能依赖角色图片移动来伪装。帧数、贴图大小、帧率与压缩格式在样稿进入运行时后确定并记录；不默认沿用旧纸碎死亡效果。

**English:** Retain idle, run, jump, fall, landing, death and finish states. Add slide entry/hold/exit, slope-compatible walking, boarding/stable riding/disembarking and looking upward. Animate the NPC and boat independently; moving a character image is not a substitute for transport simulation. Set frame counts, texture sizes, playback rates and compression after importing representative samples. Do not automatically inherit the old paper-fragment death effect.

## 5. AI 美术生产与一致性 / AI artwork production and consistency

### 5.1 先做哪些样稿 / First concept deliverables

| 编号 / ID | 交付物 / Deliverable | 审核问题 / Review question |
| --- | --- | --- |
| K01 | 牧场、山坡和洞口关键画面 / Pasture, hillside and entrance keyframe | 是否有明显高度变化、羊群和通向洞口的路线？ / Does the ascent, flock and cave approach read clearly? |
| K02 | 头灯、丝线和引路光群的挑战画面 / Headlamp, threads and swarm challenge keyframe | 两种光源用途是否一眼可辨，危险是否清楚？ / Are the light roles and hazards immediately legible? |
| K03 | 船、NPC、瀑布与萤光大厅关键画面 / Boat, guide, waterfall and great-hall keyframe | 是否有空间尺度、冷暖对比和令人停留的景色？ / Does it convey scale, temperature contrast and a compelling view? |
| C01-A / C01-B | 两套主角正侧面对比与小尺寸场景插图 / Two protagonist comparison sheets and small in-scene examples | 同风格下哪套更符合旅程？ / Which design better serves the journey within the same style? |
| B01 | 船、甲板、两人站位和靠岸草图 / Boat, deck, two-person layout and mooring sketches | 美术比例是否支持真实登船与接管？ / Do the proportions support actual boarding and takeover? |

**中文：** 这些样稿完成并经用户选择后才冻结风格母版。统一提示词有助于一致性，但不能保证每张生成结果一致；后续生成应使用已确认的母版和角色参考，并进行实际筛选、对照与必要返工。

**English:** Freeze the visual masters only after these samples are reviewed and selected by the user. Shared prompts help but do not guarantee consistency. Use the approved masters and character references for subsequent generation, then compare, select and revise the actual outputs.

### 5.2 共用提示词模板 / Shared prompt template

**中文模板：**

~~~text
为 Swaybound 第五章第一关“萤光洞窟”制作 {{资产或场景}}。
参考已确认的风格母版 {{母版ID/版本}} 和角色设定 {{角色ID/版本}}。
统一风格：电影构图的二维侧视手绘水粉绘本，不透明水粉大色块，
克制水彩晕染、细微纸张颗粒、自然手绘边缘；无粗黑漫画描边。
前景角色和可交互物轮廓清晰，背景柔和、低细节。
暖绿牧场向深靛蓝石灰岩洞穴过渡；生物光为蓝青，
头灯为局部象牙暖白；发光有明确来源，保留深暗区域。
保持母版的形体比例、笔触尺度、材质、配色和光照逻辑。
当前任务：{{单项形体、状态、构图和功能说明}}。
视角与锚点：{{侧视方向、脚底/甲板/铰链位置、比例参考}}。
输出用途：{{概念图 / 分层背景 / 透明单资产 / 动画参考}}。
交付约束：{{需要的背景、留白、遮挡/发光分离、重复边缘要求}}。
不要加入未要求的文字、界面、水印、额外角色或额外机关。
避免照片质感、光滑3D、像素化、厚黑描边、满屏霓虹和模糊危险边界。
~~~

**English template:**

~~~text
Create {{asset or scene}} for Swaybound Chapter 5, Stage 1, Glowworm Cavern.
Use approved style master {{master ID/version}} and character reference
{{character ID/version}}.
Unified style: cinematic side-on 2D gouache storybook, broad opaque painted
shapes, restrained watercolour bleeding, fine paper grain and handmade edges;
no thick black cartoon outlines.
Keep characters and interactables crisp; use softer, lower-detail backgrounds.
Transition from warm green pasture to deep indigo limestone caves.
Bioluminescence is blue-green; the headlamp is a local ivory-warm light.
Give light a clear source and retain substantial dark areas.
Match the master's proportions, brush scale, materials, palette and lighting.
Specific subject: {{form, state, composition and gameplay purpose}}.
View and anchors: {{side direction, feet/deck/hinge placement, scale reference}}.
Output purpose: {{concept / layered background / isolated asset / animation reference}}.
Delivery constraints: {{background, padding, emission/occlusion separation, tiling edges}}.
No unrequested text, UI, watermark, extra characters or extra mechanisms.
Avoid photographic textures, glossy 3D, pixelation, thick black outlines,
full-frame neon and unreadable hazard boundaries.
~~~

**中文：** 概念图可有完整背景；独立资产需要干净透明背景或可可靠分离的底色，并在导出时实际检查透明通道。不要把整张场景图当作透明精灵，也不要把生成模型画出的文字作为游戏 UI。请求动画表时仍需逐帧核对角色体积、锚点和服装一致性。

**English:** Concepts may contain complete environments. Isolated assets need a clean transparent background or a reliably separable backing, with alpha checked during export. Do not treat a whole scene as a transparent sprite or use model-drawn text as UI. Generated animation sheets still require frame-by-frame checks for volume, anchors and costume consistency.

### 5.3 可附加的单项描述 / Asset-specific prompt additions

| 资产 / Asset | 中文附加描述 / Chinese addition | English addition |
| --- | --- | --- |
| 山坡模块 / Hillside module | 连续侧视草坡，有草顶、裸岩侧面与可衔接端点；装饰羊群独立，不画进碰撞边缘。 | Continuous side-view grassy slope with grass top, exposed rock side and joinable ends; keep sheep separate from collision edges. |
| 悬丝组 / Thread cluster | 长短不一的细悬丝和串珠状黏液高光，轮廓锐利；提供稀疏教学组与密集挑战组。 | Fine hanging threads with varied lengths and beaded highlights; crisp silhouettes, with sparse teaching and denser challenge variants. |
| 引路光群 / Guiding swarm | 小型幻想光点生物，蓝青柔光，形态区别于洞顶幼虫；提供休眠、唤醒、飞行和停留的动作参考。 | Tiny fictional blue-green luminous creatures distinct from ceiling larvae; show dormant, waking, travelling and hovering references. |
| 船与 NPC / Boat and guide | 同一水平甲板容纳主角与摆渡人，侧视木船；分别展示空船、上船、掌舵与指向洞顶。 | Side-view timber boat with a consistent horizontal deck for traveller and guide; show empty, boarding, rowing and upward-pointing states. |
| 瀑布 / Waterfall | 景观层瀑布，带分离的水流、薄雾与水面涟漪；形体与洞内岩壁一致，不画成可通行平台。 | Scenic waterfall with separate flow, mist and ripple layers; match cave geology without implying a walkable platform. |
| 桥与镜面装置 / Bridges and mirror | 保留铰链、锁扣、罗盘方向和镜面受光关系，用旧木、哑光金属和水粉材质重绘。 | Retain hinge, catch, compass orientation and mirror-light relationships, repainted in timber, matte metal and gouache. |

### 5.4 资产台账与检查 / Asset ledger and review

**中文：** 每个资产记录：语义 ID、用途、状态、母版版本、生成工具/模型、日期、完整提示词、参考图、输出版本、人工修改、来源许可、逻辑尺寸、像素尺寸、锚点、透明/发光层、导出方式、使用场景和审核结果。可采用“关卡—类别—对象—状态—版本”的文件命名结构；正式路径和打包方案在技术原型阶段确定。原始母版与导出物分开，避免直接修改会被生成器覆盖的文件。

**English:** Track semantic ID, purpose, state, master version, generation tool/model, date, full prompt, references, output revision, manual changes, provenance/licence, logical and pixel dimensions, anchors, alpha/emission layers, export method, usage and review result. A level-category-object-state-version naming scheme is suitable; establish final paths and packaging during technical prototyping. Separate masters from exports and avoid editing generated files that will be overwritten.

- [ ] 三张关键画面属于同一画风，洞外到洞内的色温变化连贯。 / The three keyframes share a style and a coherent outdoor-to-cave temperature progression.
- [ ] 主角 A/B 对比条件一致，最终选型经过用户确认。 / A/B use equivalent comparison conditions and the final selection is user-confirmed.
- [ ] 船、人物、羊、岩石和机关没有明显笔触或材质断层。 / Boat, people, sheep, rocks and mechanisms have consistent brushwork and materials.
- [ ] 在实际手机画面比例下，角色、落点、丝线与水流提示仍可辨认。 / Characters, landings, threads and current cues remain readable at phone scale.
- [ ] 拼接、缩放、透明边缘、动画锚点和发光层经运行时检查。 / Joins, scaling, alpha edges, animation anchors and emission are checked in the runtime.
- [ ] 资产来源与生成记录齐全，概念图和正式素材身份明确。 / Provenance and generation records are complete, and concepts are distinguished from production assets.

## 6. 机制、输入与陷阱规则 / Mechanics, input and hazards

### 6.1 爬山与滑铲 / Ascent and sliding

**中文：** 洞外必须有真实可玩高低落差。上坡以移动和 Ground Jump 为主，山脊后进入有明确材质或提示的可滑行区域。向右倾斜进入低姿态并获得受控加速，中立姿态减速，跳跃按钮仍可跨越坑洞。保留既有 Coyote Time、Jump Buffer 与可变跳跃高度的可理解性；新滑铲参数不能悄悄重写旧关卡的运动手感。

**English:** The exterior needs actual playable elevation. Ascend using movement and Ground Jump, then enter clearly marked slide terrain beyond the ridge. Rightward tilt enters a low stance and controlled acceleration, neutral reduces speed, and jump remains available across gaps. Preserve understandable Coyote Time, Jump Buffer and variable-height jumping. Slide parameters must not silently change movement in existing levels.

**中文：** 工程原型需验证斜坡接地、上下坡连接、速度上限、跳离坡面、低顶空间与站起空间、丝线接触及高速穿透。具体倾角、摩擦、坡度、姿态尺寸与速度上限属于原型参数。坡面绘画不能覆盖矩形碰撞后就被称为“真实坡面”。桥区和船上使用对应机制输入，不同时控制角色滑行。

**English:** Prototype slope grounding, joins, speed limits, jumping off slopes, low ceilings and stand-up clearance, thread contact and high-speed tunnelling. Tilt thresholds, friction, slope angles, stance dimensions and maximum speed are tuning values. Painting a hill over rectangular colliders does not implement true slopes. Bridge and boat regions route input to their mechanisms rather than simultaneously sliding the player.

### 6.2 折叠桥、罗盘桥与镜面光桥 / Folding, compass and mirror bridges

| 机制 / Mechanism | 行为 / Behaviour | 本关制作要求 / Level-specific work |
| --- | --- | --- |
| Folding Bridge & Dovetail Catch | 向落地方向侧倾，桥放下后卡入燕尾锁扣，锁定保持水平。 / Tilt toward the landing bank, lower the bridge into its dovetail catch and keep it locked flat. | 保留明确铰链、桥面与锁扣；锁定反馈可见且可听，后续检查点记录完成状态。 / Preserve hinge, deck and catch readability, visible/audible lock feedback and checkpoint persistence. |
| Compass Disc Bridge | 使用绝对磁方位，在水平面转动手机；指针保持与桥面垂直，两者共用旋转角度并同步吸附，朝目标稳定后锁定。 / Rotate heading on a level plane using absolute magnetic direction; keep the pointer perpendicular to the deck, rotate and snap both together, and hold at the target before locking. | 第一版复用北向规则，N 上、E 右、S 下、W 左；锁扣位于环下方，不遮住方向字母。 / Initially retain north, with N above, E right, S below and W left; place the latch below the ring without obscuring labels. |
| Paper Mirror & Light Bridge | 使用相对旋转调整镜面，把固定光束投向接收器，展开并锁定短桥。 / Use relative rotation to aim a fixed beam at a receiver, unfolding and latching a short bridge. | CP4 后同高岩岸之间的必经跨沟桥；左岸金色标记重新确定握姿基准，不消耗头灯资源。 / A required crossing between level banks after CP4; the left-bank gold mark establishes the grip baseline without consuming headlamp resources. |

**中文：** 现有罗盘桥 version 2 的行为包括北向容差与稳定停留，完整环形占地需要留空；其具体参数与合同在实现前再从源码核对。镜面使用相对陀螺旋转而非磁方位。复用功能不等于复用现有美术，也不意味着为本关修改旧快照的含义。

**English:** The existing version-2 compass bridge includes north-target tolerance and a stability dwell, with clear space required for its circular footprint. Recheck exact parameters/contracts in source before implementation. The mirror uses relative gyro rotation rather than magnetic heading. Reusing behaviour does not require reusing the art or changing the meaning of old snapshots.

### 6.3 三类光 / Three kinds of light

**2026-09-28 真机复验修订 / Device retest revision:** 头灯、光群、固定灯与检查点的光域均穿透地面和低拱，使用完整圆形或平滑扇形，不按地块切出齿状阴影。专用 debug/profile 测试入口默认移除黑暗遮罩，并提供暂停菜单开关；正式关卡仍保留黑暗。全亮模式只改变画面，不关闭碰撞、陷阱或声音输入。

Headlamp, swarm, fixed-lamp and checkpoint light footprints pass through terrain and low arches as complete circles or smooth cones. The dedicated debug/profile inspection entry defaults to darkness disabled, with a pause-menu toggle. The ordinary campaign retains darkness. Full lighting changes only presentation; collision, hazards and sound input remain active.

| 类型 / Type | 角色 / Role | 起始规则 / Starting rules |
| --- | --- | --- |
| 头灯 / Headlamp | 近距离、随身、方向性观察 / Near, personal and directional | 象牙暖白小扇形，约参考屏宽四分之一；真机反馈后改为 6 秒，最后 2 秒渐暗；一声短音刷新到完整时长，不无限累加。 / Small ivory-warm cone, roughly one quarter of the reference viewport width; six seconds after device feedback, fading during the last two seconds; one short sound refreshes to full duration without unlimited stacking. |
| 引路光群 / Guiding swarm | 看清前方一整段挑战 / Reveal a full challenge ahead | 蓝青柔光，范围更宽；沿预设短路线飞行并停留；缩短路线后当前版本为 24 秒；有效期结束收拢回巢，可再唤醒。 / Broader blue-green light; follow a short authored route and dwell for 24 seconds in the shortened route revision; gather and return when time expires, then become available again. |
| 洞顶群落与固定灯 / Colony and fixed lamps | 氛围、局部轮廓、可靠休息点 / Atmosphere, local silhouettes and safe rest | 群落微光只照亮部分岩体；洞口与检查点有稳定灯光。 / Colonies weakly illuminate parts of the rock; entrance and checkpoints have stable light. |

**中文：** 朝向随角色面向变化，不要求额外瞄准。将“屏宽四分之一”转换为经过手机验证的有界逻辑距离，避免镜头缩放改变机制能力。头灯不能替代光群的大范围规划作用。头灯关闭时保留极弱近身轮廓；危险轮廓仍须在玩家做出不可逆跳跃前可理解。头灯、群落与光群不提供伤害或无敌效果。

**English:** The headlamp follows facing direction without an extra aiming control. Convert the quarter-screen reference into a bounded logical range verified on phones so camera zoom does not alter the mechanic. It must not replace the swarm's route-planning role. Retain a faint near-body outline when the lamp expires and make danger understandable before an irreversible jump. None of these lights grants damage or invulnerability.

**中文：** 每个光群段落需要作者指定休眠位置、可响应范围、飞行路径、停留位置、返回路径与安全落脚点。再次发声刷新头灯，同时唤醒或延长附近符合条件的光群；只影响声明范围内的对象，不广播到全洞穴。配置与验证应避免意外重叠的响应区域；有意同时响应时在画面中清楚呈现。发声不使正在飞行的光群瞬间跳回起点，也不因连续噪声自动无限叠加时间。

**English:** Author each swarm's resting position, response range, travel path, dwell point, return route and safe landings. Another sound refreshes the lamp and wakes or extends eligible nearby swarms, not every swarm in the cave. Validate accidental response-zone overlaps and clearly show deliberate joint responses. Retriggering must not teleport a travelling swarm to its origin or accumulate unlimited time from continuous noise.

**中文：** 在光群到期或玩家等待后，必须仍能在安全位置重新获得照明。用实际路线时间检查停留时间，并预留观察余量。光群停留与陷阱周期要可暂停、可重放、可恢复，不能只在绘制帧中维护倒计时。具体范围、预警时间、冷却和多光源合成成本在原型中确定。

**English:** After expiry or waiting, players must still be able to regain light from a safe position. Compare dwell time to actual traversal plus observation margin. Swarm timers and hazard cycles must pause, replay and restore correctly rather than living only in rendering frames. Tune ranges, warning time, cooldown and light-compositing cost in prototypes.

### 6.4 声音交互与环境音 / Sound input and ambience

**已确认目标 / Confirmed target**

**中文：** 在需要声音的洞穴区域，玩家可以直接发出普通音量的一声短音，不需要每次先点击开始监听；同一声刷新头灯并作用于附近符合条件的光群。按 2026-09-28 用户提出的方向，当前洞内试作采用纯自然音景：柔和持续流水与稀疏滴水，不使用旋律背景音乐；最终听感待用户试听确认。进入观景航程后不再要求发声维持照明，让原生麦克风退出并完整恢复观景音景。

**English:** In sound-enabled cave areas, a short sound at ordinary volume should work without tapping Start for each event. The same event refreshes the lamp and affects eligible nearby swarms with audible gentle flowing water and sparse drips. Following the user’s 2026-09-28 direction, the current cave trial uses a natural soundscape without melodic background music; final auditory quality awaits user audition. The scenic cruise requires no vocal maintenance: release the native microphone and restore its full soundscape.

**已知事实与缺口 / Known facts and gap**

**中文：** 既有正式关卡的输入是经校准的声音强度/起音检测，不是关键词或人声识别。每个新会话需要安静校准，现有录音配置未启用回声消除，应用在采集期间有意关闭游戏音频。原有近邻机关所有权也不等于随身头灯能力。因此需新增玩家/区域级采集所有权与有界事件分发，并在真机验证扬声器回灌、环境噪声、不同握持、设备音量和耳机条件。不能仅删除静音逻辑就宣称解决。

**English:** The existing campaign baseline detects calibrated sound level/onset, not words or human voice. New sessions require quiet calibration, echo cancellation is disabled in the current recorder configuration, and the app deliberately stops game audio during capture. Existing nearby-mechanism ownership is not a player-attached lamp ability. Add player/region-level ownership and bounded event routing, and test speaker feedback, background noise, grip, device volume and headphone conditions on hardware. Removing the mute gate alone does not prove success.

**中文：** 将同时播放与采集列为早期技术门槛。记录原始输入可用性、误触发、漏触发和响应感受；游戏声音在无人发声时不应不断点灯。若目标不可靠，记录证据并回到设计选择，不擅自改为必须按按钮或全程静音。处理的是即时音频特征；不把原始麦克风录音写入关卡、存档或重放。

**English:** Treat playback plus capture as an early feasibility gate. Record availability, false triggers, missed events and response feel; game audio must not repeatedly activate lights in silence. If unreliable, document the evidence and revisit the interaction rather than silently substituting tap-to-listen or permanent silence. Process live features without storing raw microphone recordings in maps, saves or replays.

**P2 迭代背景 / P2 iteration history — 2026-09-28：** 独立原型请求系统回声处理并允许音景与采集并行后，早期真机试验仍报告拒绝声音/音景误触发。随后增加 [流水与滴水试听版](../art/glowworm-cavern/p2-audio/README.md)，洞穴与观景房间均采用无旋律音景，并继续修正检测器；最终反馈见下段。 / Early device trials still rejected sounds or self-triggered after concurrent capture/playback and system echo processing were enabled. A water/drip audition replaced cave and scenic music, followed by detector corrections; the latest result follows.

**P2 历史反馈 / Historical P2 feedback：** 水声背景判定 v2 曾完成 iPhone 复测，用户确认水声不再误触发、主动发声及滑行点灯正常。该版本采用先播放后校准、至少 3 秒测量、连续短声确认及静音保留校准；参数与 58 项专项测试见 [P2 证据](evidence/2026-09-28-glowworm-p2/README.md)。这不是当前正式版本的声音验收。 / The P2 v2 retest reported no remaining water feedback or intended-trigger problems. That historical version used playback-first calibration with at least 3 seconds of measurement, sustained-short-sound confirmation and silence-tolerant calibration; its evidence does not certify the current production build.

**当前修订 / Current revision：** 根据最新真机反馈，每次洞穴声音会话开始时先显示“Stay quiet for 2 s”，以实际有效采样倒计时至准备完成。等待期间冻结关卡步进，避免消耗灯光或走入陷阱；完成后才提示短促发声。窗口改为两秒且至少 40 个样本，过载/缺失会重新等待；恢复新会话也重新校准。保持水声阈值、安全重置、短声连续窗口确认及重复触发间隔，普通章节检测器不变。 / Each cave capture session now starts with a visible two-second quiet countdown based on valid samples. Gameplay holds still during preparation, preserving light time and position. At least 40 samples over two seconds are required; invalid input restarts the window, and a new session recalibrates. Existing water thresholds and onset/rearm safeguards remain. These changes need another native water-feedback and intentional-trigger check.

**组合输入 / Concurrent input**

**中文：** 洞内低拱滑铲需要倾斜输入，同时头灯与光群仍需接受短声。当前单一来源/目标的采集所有权不能直接承担这一组合。必须支持符合区域条件的移动倾斜与麦克风事件并行：发声刷新光源不能取消滑行输入，进入滑行区不能关闭仍需使用的麦克风。分别管理来源、目标与停止条件，在全局暂停、死亡或后台时一起清理；桥区与船上仍按各自控制权规则运行。

**English:** Sliding through cave arches needs tilt while the lamp and swarm still accept sound. Current single-source/target ownership does not directly support this combination. Eligible movement tilt and microphone events must coexist: refreshing light must not cancel slide input, and entering slide terrain must not stop a still-required microphone. Manage sources, targets and stop conditions independently, clearing them together on global pause, death or backgrounding. Bridge and ferry regions retain their own control-ownership rules.

**生命周期 / Lifecycle**

**中文：** 暂停、死亡、后台、失去焦点、切换分区和离开关卡都应释放或可靠中止采集，丢弃过期缓冲与旧触发。恢复时保持暂停直到用户继续，校准/权限等待期间位于稳定照明的安全位置。拒绝权限或硬件不可用时提供原因、重试、设置说明和返回；不得伪造成功值。Web 作者等效输入和测试夹具保留，但不出现在普通手机游玩流程中。

**English:** Pause, death, backgrounding, lost focus, section changes and leaving the stage must release or reliably suspend capture and discard stale buffers/events. Resume paused until Continue, using a safely lit location for permission/calibration waits. Explain denial or unavailable hardware with retry, settings guidance and return options; never fabricate success. Retain equivalent inputs for Web authoring and fixtures, not ordinary phone gameplay.

### 6.5 五类陷阱 / Five hazard candidates

**中文：** 原五类候选都已制作；最新真机反馈明确要求移除侧向水流，因此当前地图保留四类，溪流素材和组件留档。先为每类做可独立理解的教学实例，再组合；具体数量、摆放与最终保留形态依据试玩记录确认。第一版悬丝位置固定，轻微摆动只作表现；加入移动致命丝线需要新的明确玩法验证。

**English:** All five original candidates were implemented; the latest device feedback explicitly removes lateral currents, leaving four in the current maps while preserving current assets and component support. Teach each independently before combining them. Confirm counts, placement and final forms from playtest records. Initially thread positions are fixed and small sways are visual only; lethal moving threads would need a deliberate additional gameplay review.

| 类型 / Type | 规则 / Rule | 制作与验证重点 / Build and verify |
| --- | --- | --- |
| 坑洞、断层 / Pits and gaps | 通过观察与跳跃/坡面速度跨越，跌入明确的深坑死亡。 / Cross using observation, jumping and slope momentum; explicit deep falls are lethal. | 起跳边与落点可辨；为首个滑铲跳保留学习空间。 / Readable take-off/landing edges and a forgiving first slide jump. |
| 悬丝 / Hanging threads | 触及可交互丝线死亡；高度不同，允许规划跳跃或低姿态通过。 / Contact with gameplay threads is lethal; varied heights support planned jumps or low traversal. | 细碰撞形状与珠光一致；检查高速穿透和宽矩形误杀；背景丝不碰撞。 / Precise shapes, swept-contact checks and no broad invisible kill boxes; background threads are non-colliding. |
| 间歇侧向水流（留档） / Intermittent lateral current (archived) | 已按用户复验意见从正式路线移除。 / Removed from the official route at the user's request. | 保留美术资源及组件，不作为本轮通关或验收要求。 / Retain art and component support; not required for current completion or acceptance. |
| 大型垂下钟乳石 / Giant hanging stalactites | 使用已学滑铲低姿态穿过最低尖端下方，出口有安全落点。 / Slide under the lowest tip to a safe exit. | 岩体和碰撞连至洞顶，无悬空顶面；最低处留 20 px、滑行身体高 16 px。 / Connect art/collision to the roof with no floating upper surface; 20 px minimum clearance for a 16 px sliding body. |
| 开裂岩台 / Cracking ledges | 站上后先预警，再坍塌；要求及时离开。 / Warn after contact, then collapse unless the player leaves in time. | 裂纹、碎屑、声音与真实消失时刻一致；恢复与重放确定性明确。 / Align cracks, debris and sound with the real collapse; define deterministic reset/replay. |

**中文：** 当前组合建议：头灯＋短坑；光群＋静态丝线；钟乳石下滑铲＋短丝帘；开裂岩台＋已照亮跳跃。不要在第一次见到新规则时同时要求长跳、连续发声、判断三类陷阱和切换传感器。水声不能成为唯一危险提示，因为设备音量和声音输入可能变化。

**English:** Current combinations: headlamp plus small gap; swarm plus static threads; slide under stalactites plus a short thread curtain; cracking ledge plus an already illuminated jump. Do not introduce a rule while also requiring a long jump, repeated vocalisation, three hazard judgments and a sensor switch. Water audio cannot be the only warning because volume and input conditions vary.

### 6.6 手动船、NPC 与观景 / Manual ferry, NPC and scenery

**中文：** CP6 之后进入安全体验。第一段复用船上中立校准与左右倾斜驾驶，水道和岩壁提供空间感，但不增加致命陷阱。中途岸边必须停稳后再播放 NPC 登船，接管完成才切换自动航行。中途泊位、NPC、自动驾驶及乘船姿态是新增行为，不是原有双码头 ferryPlatform 的一个美术参数。

**English:** After CP6, the experience is safe. Initially reuse onboard neutral calibration and lateral tilt steering; water and rock provide space without lethal traps. Stop fully at the intermediate shore before NPC boarding, then transfer to autopilot only after takeover completes. The intermediate berth, NPC, autopilot and riding pose are new behaviour, not an art parameter on the existing two-berth ferryPlatform.

**中文：** 推荐实现明确状态顺序：码头待登船 → 手动航行 → 中途停靠 → NPC 登船 → 接管完成 → 星廊 → 大厅 → 静水出口 → 终点停靠 → 玩家上岸 → 实际终点触发。中断时每个状态都要有唯一恢复位置和控制所有者。观景时锁定角色移动、跳跃和倾斜驾驶，保留暂停与设置；到终点确认船稳后恢复角色控制。

**English:** Implement an explicit sequence: waiting to board → manual sailing → intermediate mooring → NPC boarding → takeover complete → star corridor → hall → still-water exit → final mooring → disembarkation → actual goal trigger. Every interruptible state needs a unique recovery position and control owner. Disable movement, jumping and tilt steering during scenery while preserving pause/settings; restore character control only after safe final mooring.

**中文：** 观景编排为低顶近景到开阔大厅，再回到温暖码头；以光点密度、空间高度、倒影、瀑布雾、滴水涟漪与 NPC 指向动作提供变化。瀑布应是远近分层的景观，不把船冲走；滴水不伤害玩家。镜头缓慢、稳定，减少动态效果设置应限制视差、缩放和粒子运动。当前试听方向在 NPC 接管后继续使用纯自然音景，以水流远近、水滴回声和瀑布层次展开空间感；不自动恢复旋律音乐，避免重复大音量效果破坏安静。

**English:** Progress from a close low ceiling to a vast hall and finally a warm dock. Vary light density, height, reflections, waterfall mist, drip ripples and the guide's pointing gestures. Scenic waterfalls do not push the boat and droplets do not hurt the player. Keep the camera slow and stable, with reduced-motion settings limiting parallax, zoom and particle motion. The current audition direction continues natural ambience after takeover: vary water distance, drip echoes and waterfall layers without automatically restoring melodic music or adding repetitive loud effects.

**中文：** 暂停菜单在首次游玩和重玩均提供“跳至码头”。跳过时安全完成必要的场景状态、释放声音输入、停靠船并恢复可上岸状态；不自动发送通关结果、不跳过最后上岸终点。隐藏加载期间的旧输入不可导致立即离船。观景长度的验收依据是是否持续有可看的变化，而不是单纯更长。

**English:** Offer Skip to dock in Pause on both first play and replay. Resolve the necessary scene state safely, release input capture, moor the boat and restore disembarkation. Do not automatically send completion or bypass the shore goal. Stale inputs must not make the player leave the boat immediately after a hidden load. Judge scenic duration by meaningful visual progression, not length alone.

## 7. 检查点、存档与恢复 / Checkpoints, saves and recovery

### 7.1 六个可见检查点 / Six visible checkpoints

| ID | 位置 / Position | 功能 / Purpose |
| --- | --- | --- |
| CP1 | 山脊、滑铲下坡前 / Ridge before the slide descent | 保护已完成的爬山 / Preserve completed ascent |
| CP2 | 双桥之后的洞口固定灯 / Fixed entrance lamp after both bridges | 开始黑暗教学 / Begin darkness teaching |
| CP3 | 第一处近距离 glowworm 群落 / First close glowworm colony | 开始丝线与光群挑战 / Begin thread/swarm challenges |
| CP4 | 首组丝线与岩岸缺口之后的安全岩台 / Safe ledge after the first thread/broken-bank sequence | 中段挑战与平地镜面跨沟 / Mid-level challenges and level-ground mirror crossing |
| CP5 | 最后一组复杂陷阱之前 / Before the final combined challenge | 独立练习最后难点 / Isolate practice of the final difficulty |
| CP6 | 安全登船岸边 / Safe boarding shore | 最后可见陆地检查点 / Last visible land checkpoint |

**中文：** 通常失败后重玩约 30–90 秒是调试目标，不是无条件固定距离。检查点有稳定灯光和安全站立区域；玩家等待权限、校准或阅读提示时不受攻击。若实际路线反复丢失两三分钟，应调整长度、危险分布或检查点位置，而不是仅改文档中的配时。

**English:** Aim for roughly 30–90 seconds of replay after a typical failure, rather than imposing a fixed distance. Checkpoints have stable light and safe standing space for permissions, calibration and reading. If failures repeatedly cost several minutes, adjust the route, hazard distribution or checkpoint rather than merely changing the written timing.

### 7.2 明确的恢复策略 / Explicit recovery policy

| 状态 / State | 死亡或普通续玩 / Death or ordinary continuation |
| --- | --- |
| 玩家 / Player | 回到最近检查点；无有限生命数；恢复前清除旧输入。 / Return to the latest checkpoint; no finite lives; clear old input before resuming. |
| 桥与已锁定机关 / Bridges and latches | 保留检查点记录之前的完成；回滚其后的操作。 / Preserve completion captured by the checkpoint and roll back later actions. |
| 头灯 / Headlamp | 恢复完整可用时长。 / Restore a full usable duration. |
| 当前挑战的光群 / Current-encounter swarms | 恢复明确的待唤醒位置。 / Return to defined wakeable resting positions. |
| 当前挑战的水流、岩台 / Current-encounter water and ledges | 恢复预设的安全起始相位/完整岩台。 / Restore the defined safe phase and intact ledges. |
| 镜面跨沟 / Mirror crossing | 遵循相同检查点回滚；到达下一检查点前完成，不保证跨失败永久记住。 / Follow normal checkpoint rollback; completion before reaching the next checkpoint is not a permanent discovery record. |
| 麦克风与其他原生会话 / Native sessions | 不序列化采集会话或原始媒体；按前台权限与校准规则重新取得输入。 / Do not serialize sessions/raw media; reacquire input through foreground permission/calibration rules. |
| 镜头与视觉效果 / Camera and effects | 从恢复点稳定构图；不保留导致眩晕的过渡中间态。 / Re-establish stable framing rather than preserving a disorienting transition midpoint. |

**中文：** 此策略是本关的确认目标，不能直接假定现有 snapshot codec 已支持。对“当前挑战”建立明确的区域/遇敌段归属，防止恢复时把不相关分区的机关也重置。安全重置后的状态仍需生成合法、确定性的存档，并在死亡、保存退出、进程重启和重放中保持一致。

**English:** This is a confirmed goal for this level, not a claim that the existing snapshot codec already supports it. Explicitly associate state with an encounter/section so recovery does not reset unrelated areas. The safe-reset result must remain valid and deterministic across death, save-and-leave, process restart and replay.

**中文：** 现有检查点只在首次触碰时捕获机关世界；返回同一盏灯不会自动重新保存后来解开的镜面。既有“保存并离开”保存的是最近检查点世界及更新后的统计，不是任意当前位置。这些行为需要在本关帮助与验收中清楚说明。整关重开必须清除本关分区、检查点和演出进度；统计沿用现有明确定义的规则，不随意归零其他关卡记录。

**English:** Existing checkpoints capture mechanism state on first contact; revisiting the same lamp does not automatically capture a newly solved mirror. Save and leave currently persists the last checkpoint world plus updated statistics, not arbitrary current position. Explain and test these semantics. Full-stage restart must clear this stage's section/checkpoint/scenic continuation, while statistics follow explicit existing rules and other stages remain untouched.

### 7.3 观景续玩节点 / Scenic continuation milestones

**中文：** 除 CP6 外，增加三个内部续玩节点：NPC 接管完成、大厅入口、静水出口入口。退出或关闭应用后，从最近观景段起点恢复并保持暂停，选择继续后再航行。不重复已完成的 NPC 登船；观景记录不等于关卡已完成。若首次中途登船尚未完成，恢复到可安全重演该过程的状态，不把 NPC 留在半空或重复生成。

**English:** Add internal resume milestones at takeover completion, hall entry and still-water-exit entry. After leaving or restarting the app, restore paused at the most recent scenic segment's start and sail only after Continue. Do not repeat completed boarding or treat a scenic save as stage completion. If boarding was interrupted before completion, restore a safe replayable state without an airborne or duplicated NPC.

**中文：** 船、乘客、NPC、控制权、分区、镜头段和演出阶段必须一起恢复。当前普通检查点是地面锚点，不能把一盏检查点灯隐藏起来就声称实现船上续玩。内部节点属于新存档行为；保存失败要有可见反馈、重试与明确的离开选择，不能先显示已保存。

**English:** Restore boat, passengers, NPC, control ownership, section, camera segment and scenic phase together. An existing ground-anchored checkpoint cannot become aboard-boat continuation merely by hiding its lantern. Internal milestones require new persistence behaviour with visible failure, retry and an explicit exit choice rather than a premature Saved claim.

## 8. 当前能力、缺口与工程边界 / Existing capabilities, gaps and engineering boundaries

### 8.1 经源码核实的基础 / Source-verified baseline

| 领域 / Area | 当前基础 / Current baseline | 需要新增 / Required extension |
| --- | --- | --- |
| 旅程 / Campaign | 四章，正常新 5-1 排在 4-4 后；按前一个故事关完成解锁；稳定 ID 保留完成记录。 / Four chapters; new 5-1 follows 4-4 under predecessor-based unlocking; stable IDs retain completion. | 第五章入口、分区关卡编排、统一身份与结算。 / Chapter entry, multi-section orchestration, unified identity and completion. |
| 地图 / Maps | 每个官方关卡一个 V2 文档，最大 128×64 格、每格 32 逻辑像素；有其他实体/字节上限。 / One V2 document per official stage, capped at 128×64 cells and 32 logical pixels per cell, plus entity/byte limits. | 方案 A 的分区加载、转场、内容身份与续玩。 / Section loading, transitions, identity and continuation for A. |
| 移动 / Movement | 固定步长运动、矩形地形、单向平台、跳跃宽容与缓冲。 / Fixed-step movement, rectangular terrain, one-way platforms and jump forgiveness/buffering. | 真斜坡、低姿态与倾斜加速。 / True slopes, low stance and tilt acceleration. |
| 机关 / Mechanisms | 折叠桥、罗盘桥、镜面桥、双端泊位倾斜船。 / Folding, compass and prism bridges, and a tilt ferry with endpoint moorings. | 中途 NPC 泊位、登船、自动航行与演出状态。 / Intermediate NPC stop, boarding, autopilot and scenic state. |
| 光与危险 / Light and hazards | 原有绘制与尖刺等危险，不含本关光照/悬丝/水流合同。 / Existing rendering and hazards do not include this level's lighting, thread or current contracts. | 遮暗、光锥、光群、细丝碰撞、水流、岩台。 / Darkness, cone, swarm, thin-thread collision, currents and cracking platforms. |
| 麦克风 / Microphone | 近邻目标、校准音量/起音、采集期间停止游戏音频。 / Nearby ownership, calibrated level/onset and audio shutdown during capture. | 区域/随身交互、同时音景、可靠分发与回灌抑制。 / Regional/personal interactions, simultaneous ambience, reliable routing and feedback rejection. |
| 存档 / Saves | 单地图检查点与严格字段校验；没有分区 ID、NPC 或演出阶段。 / Strict single-map checkpoint codec, without section ID, NPC or cinematic phase. | 版本化扩展、分区与演出恢复、安全重置规则。 / Versioned extension, section/scenic restoration and safe-reset policy. |
| 美术 / Art | 共享代码生成的 Paper Theatre 向量包；不是手绘位图管线。 / Shared code-generated Paper Theatre vectors, not a painted raster pipeline. | 新包选择、导出/缓存/生命周期、Web/Mobile 渲染。 / New pack selection, export/cache/lifecycle and Web/Mobile rendering. |

**中文：** 地图上限不证明 12–15 分钟一定放不下，时长也受谜题与探索影响；它只否定“可以不受限制地向右扩展”的假设。方案 A 是用户选择的实施路线，不是现有加载器已经具备的功能。

**English:** The map cap does not prove that a 12–15-minute experience cannot fit; duration also depends on puzzles and exploration. It does rule out assuming unlimited rightward expansion. A is the selected implementation route, not a feature the current loader already has.

### 8.2 分区方案 A 的实现提案 / Implementation proposal for section strategy A

**中文：** 建议引入版本化的官方关卡分区清单，描述稳定关卡 ID、有序分区及其文档身份、入口/出口锚点、转场与演出节点。字段名与版本号须在合同阶段定义；本文件没有添加任何实际 schema。保留旧单文档关卡的加载分支，让旧内容保持原行为。

**English:** Introduce a versioned official-stage section manifest describing the stable stage ID, ordered section document identities, entry/exit anchors, transitions and scenic milestones. Define exact field names and versions during contract work; this guide adds no schema. Retain the existing single-document loading path for old content.

**中文：** 每个分区应有独立可验证的有界地图与可重复的入口状态；分区入口、普通检查点、观景节点和最终终点有不同语义。现有 V2 可玩模式要求 spawn/goal，必须明确如何扩展或包装“分区出口”，避免每经过一个分区的 goal 就报整关 Passed。内容身份应覆盖分区顺序、各文档身份、关键规则与演出配置；更改内容后按明确的兼容规则处理旧续玩。

**English:** Each section needs a bounded validated map and reproducible entry state. Distinguish section entry, ordinary checkpoint, scenic milestone and final goal. Current playable V2 requires spawn/goal, so deliberately extend or wrap section exits rather than reporting whole-stage Passed at every local goal. Content identity should cover section order, document identities, relevant rules and scenic configuration, with explicit continuation compatibility after changes.

**中文：** 转区应原子化：保存可恢复状态、阻止重复输入、关闭旧采集、释放或复用旧资源、加载新分区、校验身份、放置角色/船、恢复正确控制权。失败时保留最后有效续玩，不产生半保存。短岔路优先在同一分区内往返，跨区往返如实际路线需要则应验证已解机关与已访问节点的一致性。

**English:** Make transitions atomic: capture recoverable state, prevent duplicate input, close old capture, release/reuse resources, load and verify the new section, place player/boat and restore the correct control owner. On failure retain the last valid continuation rather than a partial save. Prefer containing short detours within one section; if the route requires cross-section return, verify solved mechanisms and visited-node consistency.

### 8.3 新组件与共享编辑 / New components and shared authoring

**中文：** 先明确新组件的几何、参数、状态、输入与恢复，再实现代码。候选能力包括：坡面/滑行区、随身灯或灯能力配置、光群与光路、细丝危险、水流区、开裂岩台、分区出口及演出船配置。它们是能力清单，不是已经注册的 kind 名称。参数使用有界数据；地图不嵌入脚本、任意 URL 或本机图片路径。

**English:** Define geometry, parameters, state, input and recovery before coding each component. Candidate capabilities include slopes/slide regions, headlamp capability configuration, swarms/routes, thin-thread hazards, current regions, cracking ledges, section exits and scenic-boat configuration. These are capabilities, not registered kind names. Keep authored values bounded; maps must not embed scripts, arbitrary URLs or local image paths.

**中文：** 每个新能力横向贯通：共享 catalogue/schema/验证与跨语言 fixtures → 编译的 Dart 行为和支持清单 → 绘制与新美术 → Web 放置、属性、撤销重做与等效作者输入 → 试玩与重放 → Mobile 真机。API 的 snapshot 支持校验也必须认识新版本，不能仅因为 catalogue 有名字就授权执行。复杂章节编排与演出可先使用已验证的清单制作，不额外承诺完整可视化演出编辑器。

**English:** Deliver each capability across shared catalogue/schema/validation and cross-language fixtures, compiled Dart behaviour/support manifests, rendering/art, Web placement/properties/undo-redo/equivalent author input, playtesting/replay and physical Mobile validation. API snapshot-support validation must recognise the versions; catalogue membership alone does not authorise execution. Complex stage/scenic composition may initially use validated manifests without promising a complete visual cinematic editor.

### 8.4 美术管线与兼容 / Art pipeline and compatibility

**中文：** 新手绘包需要明确、可验证的身份与资源目录，不能把 PNG 路径塞进当前只接受几何图元的 Paper Theatre pack。选定逻辑尺寸、锚点、语义 ID、色彩/透明处理、发光层、导出方式及缓存销毁规则；同一资源在 Web 与 Mobile 保持一致。保留旧美术包与旧组件版本；新包不自动替换整段旅程。

**English:** Give the painted pack a validated identity and resource catalogue rather than inserting PNG paths into the geometry-only Paper Theatre pack. Specify logical dimensions, anchors, semantic IDs, colour/alpha handling, emission layers, export and cache disposal. Use consistent resources on Web and Mobile while preserving old packs and component versions. Do not automatically reskin the entire journey.

**中文：** 当前规范存在历史差异：V2 文档仍有“拒绝权限不得阻断游玩”的早期替代输入表述，而当前普通手机交互与本次 Q22 明确采用真实传感器、无触控替代。这里保留序列化的作者等效输入支持，普通手机按本次确认显示不可用状态。实现时同步相关说明，不能将该差异隐藏为已一致。旧美术文件中的 Paper Theatre→像素备用流程也不自动适用于本关新探索。

**English:** Historical documentation differs: the V2 guide retains an earlier statement that permission refusal must not strand play, while current phone interaction and confirmed Q22 use real sensors without touch substitutes. Preserve serialized author-equivalent input support and show explicit unavailability in ordinary phone play as agreed here. Reconcile the relevant documentation during implementation rather than claiming it is already consistent. The old Paper Theatre-to-pixel fallback does not automatically govern this new exploration.

## 9. 分阶段实现路线 / Staged implementation plan

**中文：** 每阶段完成一个可检查的结果，再进入后续工作。阶段之间可以安排独立素材制作，但涉及已确认美术、核心交互与存档合同的依赖不能跳过。以下均为将来执行的任务，不表示已修改代码。

**English:** Finish an inspectable result at each stage before advancing dependent work. Independent asset tasks can overlap, but do not bypass dependencies on selected artwork, core interaction or save contracts. These are future tasks, not claims of code changes.

### P0 — 建立实施基线 / Establish the implementation baseline

- [x] 重新读取 Issue #51、相关评论、贡献规范与适用 ADR，记录与本指南不一致之处。 / Re-read Issue #51, comments, contribution rules and relevant ADRs; record discrepancies.
- [x] 保留当前旧关卡、旧存档、重放和现有美术的基线证据。 / Preserve baseline evidence for old stages, saves, replays and artwork.
- [x] 为新关卡确定稳定 ID、临时显示名、版本记录与证据位置；最终标题仍可后选。 / Establish stable ID, working display name, version record and evidence location; the final title can be selected later.
- [x] 将实现拆成可独立检查的任务，分别记录负责人和依赖；本指南不自动创建远程任务。 / Break implementation into reviewable tasks with owners and dependencies; this guide does not automatically create remote issues.

**2026-09-28 P0 完成 / P0 completed:** [实施基线与任务顺序 / Baseline and task order](evidence/2026-09-28-glowworm-p0/README.md) · [Issue #51 核对 / Issue review](evidence/2026-09-28-glowworm-p0/issue-51-snapshot.md) · [旧资源与存档实现文件哈希 / Legacy file hashes](evidence/2026-09-28-glowworm-p0/baseline-manifest.json) · [新增能力关联任务草稿 / Dependency issue drafts](evidence/2026-09-28-glowworm-p0/DEPENDENCY_ISSUE_DRAFTS.md)。预留稳定关卡 ID `glowworm-cavern`、5-1 与新图包 `glowworm-gouache-v1`，尚未注册到运行时。自动基线：Mobile 731 通过 / 1 跳过、分析无问题、contracts 43 通过、旧图包与两条记录重放通过；真机未在本轮重新验证，未修改远程 Issue。 / Reserved stage/pack identities are not yet registered. Automated baseline passes; no new device validation or remote issue changes.

### P1 — 美术探索与用户选择 / Art exploration and user selection

- [x] 产出 K01–K03、C01-A/B 和 B01，并在手机比例下比较（静态画册缩略；真机运行时验证仍属后续阶段）。 / Produce K01–K03, C01-A/B and B01 and compare at phone scale (static gallery previews; actual device/runtime validation remains later work).
- [x] 记录用户提交的视觉方向与主角选择，以及 H01 水流修改项；用户未提供逐项理由，不代写。 / Record the submitted style/hero choices and H01 current revision; no individual reasons were supplied or invented.
- [x] 输出风格规范 v1、角色设定、色板、材质样本、资产锚点草案和共用提示词；风格方向已选，H01 v3 修订已接受。 / Deliver style bible v1, character sheets, palette, material samples, anchor proposals and shared prompts; direction selected and H01 v3 accepted.
- [x] 用户已选 D01 上排暖色颜料微粒、熄灭的旧灯腰饰、B01 船/NPC 比例。 / The user selected D01's upper warm flecks, the unlit belt lantern and B01 boat/guide proportions.
- [x] 用户确认 H01 v3 侧向水流修订，第三份选择记录没有新的修改意见。 / The user accepts H01 v3's lateral current revision with no new revision notes in the third selection record.
- [x] 用户于 2026-09-28 明确确认“P1验收通过”。 / The user explicitly accepted P1 on 2026-09-28. [验收记录 / Acceptance record](../art/glowworm-cavern/p1/selections/2026-09-28-p1-acceptance.md)

**2026-09-28 图稿交付与选择 / Artwork and selection:** [P1 选图画册 / Review gallery](../art/glowworm-cavern/p1/index.html) · [图稿清单 / Inventory](../art/glowworm-cavern/p1/README.md) · [风格规范 v1 / Style bible v1](../art/glowworm-cavern/p1/STYLE_BIBLE_v1.md) · [用户选择与修订 / Selection and revision](../art/glowworm-cavern/p1/SELECTION.md)。新目录现有 13 张 PNG（首批 11 张及 H01 v2/v3）。用户选择水粉方向、C01-A、K01 v3、B01 比例、熄灭腰饰旧灯、D01 上排；唯一提出的修改为 H01 侧向水流。用户接受 v2 的天然岩缝向右涌流方向，但要求修正下方不自然水流；v3 加入清楚岩床、短落差与相连水潭，已在第三份选择记录中接受。没有替换旧资源或接入运行时。 / Thirteen PNGs include the initial eleven and H01 v2/v3. The user chose the gouache direction, C01-A, K01 v3, B01 proportions, the unlit keepsake and upper D01 effect. The sole requested revision is H01's lateral current. The user accepts v2's natural rightward flow but requested more natural lower water; v3's supporting rock bed, short drop and connected pool were accepted in the third selection record. Existing assets and runtime are unchanged.

**阶段完成条件 / Exit gate:** 用户确认视觉方向，能够用同一套约束继续生成不同类别素材；不是只选一张漂亮概念图。 / The user approves a direction that can consistently produce multiple asset categories, not just one attractive concept.

### P2 — 高风险原型 / High-risk prototypes

**2026-09-28 进展 / Progress:** 三间独立测试房已实现；声音专项 58 通过，新增暂停/恢复专项 5 通过，船只/存档专项 18 通过，最新完整回归 777 通过 / 1 跳过，静态分析通过。用户确认 iPhone v2 声音复测已无问题，声音与音景共存通过，滑行时发声正常；用户另确认暂停/后台恢复符合预期；已收到观景 Native/Profile 报告（17,396 帧，构建/栅格超预算 0 帧，p95 为 1.44/3.34ms）；船阶段水声重播已修复并通过 29 项专项测试，用户复听反馈“测试通过”，音频连续性验收通过。船只/恢复观察、坡面和照明体验仍待补齐验收。详见 [P2 运行指南与证据 / Run guide and evidence](evidence/2026-09-28-glowworm-p2/README.md)。 / Three isolated rooms are implemented; 58 sound-focused and 5 new interruption/recovery tests pass; 18 boat/storage checks pass; latest full regression is 777 passed / 1 skipped with clean analysis. The user accepts iPhone v2 sound/ambience coexistence and sound during slide. The user also accepts physical pause/background recovery. A Native/Profile scenic report records 17,396 frames, zero build/raster budget overruns and p95 of 1.44/3.34 ms. Water restarting at ferry transitions is fixed with 29 focused checks passing; the user accepts the iPhone listening retest and audio continuity. Boat/restore observations, slope and lighting experience still need acceptance evidence.

- [ ] 做最小坡面房间：上坡、下坡、滑铲、低拱、跳坑与安全停下。 / Build a minimal slope room with ascent, descent, slide, low arch, gap and safe stopping.
- [x] 做 iPhone 声音房间：灯与光群同时响应，游戏音景开启，检查自触发和噪声；2026-09-28 用户确认当前 v2 试验通过。 / Build an iPhone sound room with lamp/swarm fan-out and game audio enabled; check self-triggering and noise. User accepted the current v2 trial on 2026-09-28.
- [x] 在洞内滑铲过程中发声刷新头灯与光群，验证倾斜、麦克风与音景同时工作，以及中断后的共同清理。用户已确认并行发声与暂停/后台恢复真机测试通过。 / Refresh lamp and swarm during a cave slide, verifying concurrent tilt, microphone and ambience plus coordinated interruption cleanup. The user accepts both concurrent sound and physical pause/background recovery.
- [ ] 做照明房间：头灯/光群的范围差异、岩体遮挡、细丝辨识与光源到期。 / Build a lighting room for light-role contrast, rock occlusion, thread visibility and expiry.
- [ ] 做峰值景观片段：大量光点、反射、瀑布与两名乘客，进行手机性能采样。 / Profile a peak scenic slice with dense points, reflections, waterfall and two passengers.
- [ ] 做分区与船上续玩最小样例，验证身份、暂停恢复和乘客位置。 / Prototype section transitions and aboard-boat continuation with identity, paused recovery and passenger placement.

**阶段完成条件 / Exit gate:** 每项有真实运行证据、已知限制和下一步结论；麦克风与音景共存必须有真机证据。 / Each prototype has running evidence, limitations and a decision; microphone/ambience coexistence specifically requires hardware evidence.

**2026-09-28 制作记录 / Production record:** P3–P9 below are implementation and automated-check completions, not final device/art acceptance. The user explicitly deferred remaining P2 physical checks and P10 until the complete production build. Production evidence, limits and exact commands are in [the production report](evidence/2026-09-28-glowworm-production/README.md). P1 approval is preserved; newly generated production frames still need the user's in-game review. / 以下 P3–P9 勾选表示实现与自动检查已完成，不表示正式真机或美术最终验收；P2 剩余真机项目按用户授权移至整关完成后，新正式素材仍需用户在游戏中验收。

### P3 — 合同、版本与状态 / Contracts, versions and state

- [x] 定义新组件、参数范围、输入绑定、几何、占地、状态机与支持版本。 / Define new components, bounded parameters, bindings, geometry, occupancy, state machines and supported versions.
- [x] 定义官方分区清单、内容身份、分区出口与整关完成语义。 / Define the official section manifest, content identity, section exits and whole-stage completion.
- [x] 定义本关安全恢复策略、观景节点及存档迁移/失效规则；保留旧完成记录。 / Define safe recovery, scenic milestones and save migration/invalidation while retaining old completion.
- [x] 添加跨语言有效/无效 fixtures、规范化 hash 和明确的运行时支持拒绝检查。 / Add cross-language valid/invalid fixtures, canonical hashes and explicit unsupported-runtime rejection.
- [x] 有意重新生成共享导出物，并检查差异；不手工修补生成文件掩盖漂移。 / Intentionally regenerate shared exports and review the diff rather than hand-patching generated drift.

**阶段完成条件 / Exit gate:** 新数据能往返，旧数据保持原解释，未知版本明确失败，分区终点不会误报整关完成。 / New data round-trips, old data keeps its meaning, unknown versions fail clearly, and section exits do not falsely complete the stage.

### P4 — 正式美术包与动画 / Production art pack and animation

- [x] 建立新包与导出/清单流程，处理透明、发光层、锚点、缓存和版本。 / Establish the pack, export/manifest pipeline, alpha, emission, anchors, caching and versions.
- [x] 完成地形模块、角色动画、羊群、桥、灯、丝线、水流、岩台、船、NPC 和景观层。 / Produce terrain modules, character animation, sheep, bridges, lamps, threads, currents, ledges, boat, NPC and scenery layers.
- [x] 用相同模块搭至少三个小布局，检查坡面连接、接缝、轮廓和跨客户端一致性。 / Assemble at least three small layouts to verify slopes, joins, silhouettes and cross-client consistency.
- [x] 每批素材在目标尺寸下审核，记录通过/返工而非仅记录已生成。 / Review each batch at target scale and record approval/rework rather than generation alone.

**阶段完成条件 / Exit gate:** 正式资产可复用、可拼接、可追溯，既有章节外观保持原样。 / Assets are reusable, joinable and traceable, while existing chapters retain their appearance.

### P5 — 洞外纵向关卡切片 / Outdoor playable slice

- [x] 完成 S1 的真实爬升、CP1、滑铲教学、两座桥与 CP2。 / Implement real ascent, CP1, slide teaching, both bridges and CP2 in S1.
- [x] 同步 Web 的坡面/滑行作者配置与相关素材显示。 / Add matching Web slope/slide authoring and visuals.
- [x] 验证镜头竖向跟随、坑洞落点、传感器切换与死亡恢复。 / Verify vertical camera follow, landings, sensor handoff and death recovery.

**阶段完成条件 / Exit gate:** 可从山脚完整到达洞口，爬升与速度变化有真实手感。 / A complete playable path reaches the cave and communicates real elevation and momentum.

### P6 — 黑暗与光群切片 / Darkness and guided-light slice

- [x] 从安全固定灯开始教学，实现随身灯、光群路径和同声分发。 / Teach from a safe lamp and implement the personal light, swarm routes and shared sound event.
- [x] 加入权限、校准、后台、暂停、死亡和离区的完整输入生命周期。 / Implement permission, calibration, background, pause, death and exit lifecycle.
- [x] 同步作者等效输入、光源配置和 Web 试玩。 / Add equivalent author controls, light configuration and Web playtesting.
- [x] 验证光群过期后仍可在安全位置继续，且不依赖盲跳。 / Verify safe recovery after swarm expiry without blind jumps.

**阶段完成条件 / Exit gate:** 在 iPhone 上自然发声可得到预期响应，照明差异服务于实际路线。 / Natural sounds work on iPhone and the two light roles materially support the route.

### P7 — 陷阱、镜面跨沟与检查点 / Hazards, mirror crossing and checkpoints

- [x] 分别实现五类候选陷阱的几何、预警、触发、暂停和恢复。 / Implement each candidate's geometry, warning, trigger, pause and recovery.
- [x] 先制作单项教学，再组装 S3–S5 与 CP3–CP6。 / Build individual teaching examples before assembling S3–S5 and CP3–CP6.
- [x] 按复验修订，CP4 后镜面桥改为同高岩岸之间的主路跨沟。 / Following review, place the mirror bridge on the main route between level banks after CP4.
- [x] 验证先前机关保持、后续操作回滚、光照补足与当前挑战安全重置。 / Verify retained latches, post-checkpoint rollback, light refill and safe encounter reset.

**阶段完成条件 / Exit gate:** 危险可预判、失败成本合理、无不可恢复死局，镜面桥可触发并实际支持跨沟。 / Hazards are predictable, replay cost is reasonable, no unrecoverable traps exist and the mirror bridge activates and supports the required crossing.

### P8 — 摆渡与观景切片 / Ferry and scenic slice

- [x] 实现安全手动段、中途泊位、NPC 登船和清晰的控制权交接。 / Implement safe manual sailing, intermediate mooring, NPC boarding and explicit control handoff.
- [x] 实现三个观景段、瀑布/滴水/倒影、镜头、自然音景与减少动态效果。 / Implement the three scenes, waterfall/drips/reflections, camera, natural ambience and reduced motion.
- [x] 实现内部续玩节点、首次和重玩均可跳至码头、真实上岸完成。 / Add internal resume, first/repeat-play skipping to the dock and actual shore completion.
- [x] 验证每个演出阶段中断、重启、重复点击和保存失败。 / Test interruption, relaunch, repeated actions and save failures at every scenic phase.

**阶段完成条件 / Exit gate:** 观景安全、可暂停/恢复/跳过，有逐步展开的视觉回报。 / Scenery is safe, pausable, resumable and skippable, with a developing visual payoff.

### P9 — 全关卡与 Web 集成 / Full-stage and Web integration

- [x] 连接全部分区，统一计时、尝试、死亡、进度、内容身份与完成结果。 / Join sections with coherent time, attempts, deaths, progress, identity and completion.
- [x] 新组件支持放置、选择、属性、复制、删除、撤销重做、JSON 导入导出与试玩。 / Support placement, selection, properties, copy/delete, undo/redo, JSON import/export and playtesting for new components.
- [x] 验证共享快照入口对组件、版本与美术包的实际支持，拒绝未实现组合。 / Verify actual component/version/art support at shared snapshot ingress and reject unsupported combinations.
- [x] 正式入口在 4-4 之后解锁；调试入口能直达本关或测试分区。 / Unlock the formal entry after 4-4 and allow debug entry to the stage/test sections.
- [x] 保留旧关卡、旧存档、已有输入来源和发布/试玩行为。 / Preserve old stages, saves, input provenance and existing publication/playtest behaviour.

**中文：** 本阶段承诺新组件与分区的基本 Web 制作能力。完整多分区整关的公开发布协议和可视化演出编排器不是默认追加目标；如需要，应另行记录范围与兼容设计。官方 5-1 必须可以离线完整游玩。

**English:** This stage commits to basic Web authoring for components/sections. A public whole-multi-section publication protocol and visual cinematic editor are not implicitly added; scope and design them separately if required. Official 5-1 must be fully playable offline.

### P10 — 真机打磨与完成 / Device polish and completion

**岩石质感恢复 / Restored rock material:** 用户希望恢复连续填充改动前的岩石观感。草坡内部改回原图集的大块石灰岩、裂隙和苔藓，保持原岩块尺度；错位铺贴与窄重叠过渡减少横向接线，保留连续填充轮廓、独立坡面和世界坐标。细颗粒岩层 v3 不再加载，原图留档。地图、尖刺、碰撞和续玩身份不变。 / Restore the original limestone facets, fissures and moss at their former scale, with staggered rows and a narrow overlap blend. Retain connected geometry, independent slope surfaces and stable texture phase. Archive fine-grain v3 without loading it; map, hazards, collision and resume identity remain unchanged. [检查记录 / Evidence](evidence/2026-09-29-glowworm-rock-material/README.md).

**连续地形与适量尖刺 / Continuous terrain and measured spikes:** 草地采用独立平地、上坡和下坡表面，保持统一比例与锚点；方格和坡面共用岩层填充及世界纹理坐标，去除坡底多余水平草带。洞内保留原美术并统一铺设规则。洞外、洞穴前段、洞穴深处分别新增 3、3、4 处尖刺，避开检查点和低矮滑行障碍。两端共用主题地形配置，为“选择主题后放置该主题地形与陷阱”的编辑器准备基础；选择面板尚未实现。因地图内容改变，旧版 5-1 中途续玩失效，需要重新开始本关，完成记录和设置保留。 / Flat, uphill and downhill surfaces use separate sprites with consistent scale and anchors. Solid cells and slopes share rock fill and world texture phase without buried horizontal grass caps; caves retain existing art with consistent placement. Add 3 outside, 3 entrance and 4 depths spikes away from checkpoints and low arches. Shared terrain metadata prepares a matching theme palette; its selector is not implemented. The map change invalidates prior 5-1 checkpoint resumes, while completion records and settings remain. [检查记录 / Evidence](evidence/2026-09-29-glowworm-terrain/README.md) · [主题方案 / Theme plan](SWAYBOUND_TERRAIN_THEMES.md).

**地下河光点与桨的前后关系 / River colonies and paddle layers:** 用户确认登船凹湾正常，保留该处。地下河复用现有四种钟乳石，增加至十一组；近处岩体上补充微小光点和短垂丝，远处光点也略增密。划桨时只把桨杆与桨叶绘制在前侧船舷上方，人物腿部仍被船舷遮住；指引时横放的桨可见。无新纹理，真机效果与性能待复验。 / Retain the user-confirmed cove. Eleven river formations reuse all four silhouettes; near rocks carry tiny colonies and short threads, with slightly denser distant lights. Only the paddle shaft/blade is repainted over the near hull while boots remain hidden; the rested paddle stays visible during pointing. No new textures; native visual/performance review remains open. [检查记录 / Evidence](evidence/2026-09-29-glowworm-river-paddle/README.md).

**钟乳石与中段演出 / Ceiling variety and midpoint gesture:** 洞顶新增长尖簇、褶皱石幔、双叉垂柱、碎针岩棚四种轮廓，保持根部相连和原图比例。船上主角只复用旧图集的头部，间歇左右观望，摆渡人指引时仰望；身体和旧行走保持不变。航程中段平缓减速，停留约 4.4 秒；NPC 放下桨，用 `npc-atlas-v2` 第二排第三格向上指，收手后拿桨继续前行。总观景时长仍为 105 秒，暂停冻结演出，续玩恢复已有安全节点。 / Four proportional, roof-connected limestone silhouettes replace repeated clusters. The passenger scans with existing head pixels and looks up during the guide's gesture; the body and ground walk are retained. Midway, the boat eases to a roughly 4.4-second stop; the guide rests the paddle, points using row 2 column 3, then resumes rowing and motion. Total cruise remains 105 seconds with pause and existing scenic-anchor recovery. [检查记录 / Evidence](evidence/2026-09-28-glowworm-river-gestures/README.md).

**凹湾泊位与旧版步态 / Sheltered mooring and retained walk:** 地下河中途泊位采用连接洞壁的石灰岩凹湾、低木台、暖灯和缆绳柱。岩脚浸水并有破碎倒影，船沿岸前停靠；停稳后展开短跳板，NPC 登船坐稳后收回，再开始航行。用户否决本轮新生成的行走图集，继续使用旧版 `hero-walk-v4` 八帧及原播放逻辑，步态流畅度不视为已验收。 / The intermediate mooring now joins the cave wall with a low timber landing, warm lantern and rope bollard. Submerged roots and broken reflections connect it to the water. The boat docks in front; the short gangway deploys after docking and retracts after boarding. The user rejected the new walk alternatives: retain the previous `hero-walk-v4` eight frames and playback. Walking smoothness remains open. [本轮检查 / Verification](evidence/2026-09-28-glowworm-mooring/README.md).

**地下河与动作规则复验 / River and pose follow-up:** 洞内和地下河恢复音景时保持相同的 iOS 播放/录制兼容配置；先等录音资源释放，地下河仍停止麦克风采集。固定幼虫随主要地面高度锚定的低洞顶显示，站立时即可看见；碰撞和地图身份不变。只有实际从滑铲状态起跳才保留 0.14 秒落地帧，普通跳跃直接回到站立/行走。 / Cave and river playback retain a compatible iOS audio category after capture teardown; microphone capture remains off on the river. Lower world-anchored colonies are visible while standing. Only an accepted slide-origin jump receives the 0.14-second landing pose; ordinary jumps return directly to idle/walk.

**行走暂缓实现 / Walking implementation deferred:** 用户再次指出顿挫，当前八帧与整图混合未获体验验收。本轮只写[连贯步态研究](GLOWWORM_WALK_ANIMATION_STUDY.md)，推荐先做统一骨架导出序列帧的小样；未经下一步授权不替换当前步态。 / The user still reports jerky walking. The existing eight poses and crossfades are not accepted as smooth. This revision only studies a rig-authored sprite sequence; no walking implementation or art changes. See [verification](evidence/2026-09-28-glowworm-river-ceiling/README.md).

**步态与声音复验修订 / Motion and sound follow-up:** 低幅度抬脚替换突兀抬膝帧，相邻步态短暂平滑衔接；滑行起跳优先上升/下落动作，触地后显示原图集落地帧 0.14 秒，不锁定输入。两秒安静提示优先于机关提示，完成前不推进关卡。[本轮证据](evidence/2026-09-28-glowworm-motion-sound/README.md)保留测试与图稿来源。 / A shallow passing step and short pose blends smooth walking. Airborne poses override sliding, followed by 0.14 seconds of the original landing pose without blocking input. Quiet preparation takes priority over mechanism hints and holds the game until ready. See the linked evidence for checks and art provenance.

**2026-09-28 修订 / Revision:** 5-1 与前四章共用顶部按钮和提示组件；后台保存不改变暂停菜单布局，自动传感器切换不再短暂弹出暂停菜单。新增八帧主角行走，以实际落地移动距离切换；头灯围绕灯口随步态上下约 ±3° 晃动，“减少动态效果”时关闭。无光区域接近黑色，固定幼虫只保留微小自发光点，光群及检查点仍提供局部照明，光源继续穿透地面。地下河入口已复现并修复无洞穴组件时读取提示的空值异常；实际切区和上船回归测试覆盖该路径。地图内容哈希未改变，现有四区续玩保留。详见 [本轮证据](evidence/2026-09-28-glowworm-ui-lighting/README.md)。

5-1 now shares top controls and hint components with Chapters 1–4. Background
saving keeps the pause menu stable; automatic capture reconfiguration no longer
briefly opens it. Eight traveller poses follow actual grounded travel. The
headlamp rotates about its lamp pivot by approximately ±3° with walking; reduced
motion disables sway. Unlit terrain is nearly black, while tiny stationary
larvae, swarms and checkpoints retain their distinct lighting roles. Light still
passes through terrain. A reproduced null access in the river-entry hint is fixed
and covered by a real region-transition/boarding widget test. The map content
hash is unchanged, preserving current four-region resumes. See the evidence
link above; these changes do not close the native acceptance items below.

- [ ] iPhone 完成整关与故障场景后，完成 Android 对应矩阵。 / Complete the iPhone journey/failure matrix, then the Android equivalent.
- [ ] 测量时长、死亡热点、发声频率、输入可靠性、帧时间与观景停留感。 / Measure duration, death hotspots, vocal frequency, input reliability, frame times and scenic engagement.
- [ ] 完成下节自动检查、手工检查、用户美术验收和证据记录。 / Complete the following automated/manual checks, user art approval and evidence.
- [ ] 全部完成并测试后才打开方案 B 的评估；B 未采纳不阻止 A 的完成。 / Open B's evaluation only after completion/testing; declining B does not block completion of A.
- [ ] 整关验收后将本文件整理为中文最终版，保留参数、证据、来源和方案 B 记录。 / After full acceptance, retain a Chinese-only guide with parameters, evidence, sources and B's decision record.

## 10. 完整资产与技术交付清单 / Asset and technical inventory

| 类别 / Category | 最少需要覆盖 / Minimum coverage |
| --- | --- |
| 角色 / Protagonist | A/B 探索、选中角色的基础/滑铲/斜坡/乘船/观景/死亡/完成状态。 / A/B exploration and the selected hero's base, slide, slope, boat, scenic, death and finish states. |
| NPC 与船 / NPC and boat | 招手、登船、掌舵、指向、划船；船体、甲板、舵/桨、靠岸和水面接触。 / Wave, board, helm, point and row; hull, deck, rudder/oar, mooring and water contact. |
| 洞外 / Exterior | 草顶、坡面、裸岩、平台、坑缘、山脊、羊群、远山、云和栅栏点景。 / Grass tops, slopes, rock, platforms, rims, ridge, sheep, hills, clouds and fencing accents. |
| 洞内 / Cave | 可拼接岩体、岩拱、裂缝、钟乳石、前后景、固定灯与安全岩台。 / Modular rock, arches, fissures, stalactites, foreground/background, fixed lamps and safe ledges. |
| 机关 / Mechanisms | 折叠桥铰链/锁扣、罗盘环/指针/桥板、镜面/接收器/光桥，全部关键状态。 / Folding hinge/catch, compass ring/needle/deck, mirror/receiver/bridge, with all important states. |
| 光与生物 / Light and creatures | 头灯外观、光锥、休眠/飞行光群、洞顶群落、发光/遮光/反射素材与配置。 / Headlamp, cone, dormant/flying swarms, ceiling colonies, emission/occlusion/reflection assets and configuration. |
| 陷阱 / Hazards | 丝线组、水流各相位、泡沫、岩台完整/预警/坍塌状态、危险可读性标记。 / Thread groups, current phases, foam, intact/warning/collapsed ledges and readable danger cues. |
| 观景 / Scenery | 星廊、大厅、瀑布、薄雾、滴水、涟漪、静水反射、终点码头与暖灯。 / Star corridor, hall, waterfall, mist, drips, ripples, still-water reflections, final dock and warm lamp. |
| 提示与音频 / Feedback and audio | 移动/倾斜/罗盘/声音提示、检查点状态、不可用反馈、脚步/锁扣/水声/配乐与音量规则。 / Movement/tilt/heading/sound hints, checkpoint/unavailable states, footsteps/catches/water/music and mixing rules. |
| 工程 / Engineering | 新合同/支持清单、固定步长行为、共享渲染、编辑工具、分区编排、版本化续玩、fixtures/replays 与设备证据。 / Contracts/support manifests, fixed-step behaviour, shared visuals, authoring, orchestration, versioned continuation, fixtures/replays and device evidence. |

## 11. 验收与验证 / Acceptance and verification

### 11.1 完成标准 / Definition of done

- [ ] 三张关键场景、最终主角、船与摆渡人经过用户确认，正式素材保持同一美术体系。 / The user approves keyframes, final hero, boat and guide, and production art remains coherent.
- [ ] 主路线与必经镜面桥完整通关；保留的四类陷阱有实际试玩评估，侧向水流按反馈移除且素材留档。 / The main route and required mirror crossing work; four retained hazard types receive playtest evaluation, with lateral currents removed and their assets preserved.
- [ ] 实际爬升与滑铲不是视觉伪装；桥与传感器输入清晰、无串扰。 / Ascent/sliding are real behaviours and bridge/sensor ownership is clear without cross-triggering.
- [ ] 头灯有限、光群显著扩大路线信息；黑暗中的致命危险可预判。 / The limited lamp and broader swarm provide different information, with readable lethal hazards.
- [ ] 同声点灯与唤醒、环境音共存通过 iPhone 与 Android 真机验收。 / Shared sound activation and audible ambience pass on physical iPhone and Android.
- [ ] 洞内倾斜滑铲与短声点灯可同时使用，互不取消采集或运动。 / Cave tilt sliding and sound-triggered light coexist without cancelling capture or movement.
- [ ] 六个检查点、安全恢复、分区与三个观景续玩节点符合定义。 / Six checkpoints, safe recovery, sections and three scenic milestones meet their contracts.
- [ ] NPC 接管明确；观景无伤害、可暂停/恢复/跳过；只有最后上岸才完成。 / NPC takeover is clear, scenery is safe/pausable/resumable/skippable, and only the final shore goal completes the stage.
- [ ] 新 Web 组件可编辑、往返导入导出并真实试玩，等效输入不伪装成真机证据。 / Web components edit, round-trip and play correctly; equivalent input is not claimed as hardware evidence.
- [ ] 旧关卡、存档、重放、既有快照与美术行为无回归，相关全套检查通过。 / Relevant full checks pass without regressions to old stages, saves, replays, snapshots or art.
- [ ] 12–15 分钟目标与观景节奏经过实测；延长观景有实际内容依据。 / Timing and scenic pacing are measured, and any extension is supported by meaningful content.
- [ ] 以稳定 60 FPS 为性能目标，有实际帧时间/卡顿与设备记录；减少动态效果有效。 / Target stable 60 FPS with recorded frame-time/stall/device evidence and effective reduced motion.
- [ ] 资源来源、生成记录、许可与所需 AI 使用说明完整，双语内容保持同步至最终验收。 / Provenance, generation records, permissions and applicable AI disclosure are complete, with bilingual content kept aligned until final acceptance.

**中文：** 60 FPS 是目标而非已验证事实。记录实际设备、系统、构建类型、屏幕尺寸、图形设置、温度/长时间运行情况和关键场景表现。达不到时先定位和优化，再记录仍需用户决定的画质取舍，不把平均帧率或模拟器截图当作真机稳定性证明。

**English:** 60 FPS is a target, not a verified fact. Record device, OS, build type, viewport, graphics settings, sustained/thermal conditions and demanding scenes. Investigate and optimise failures, then record remaining quality trade-offs for a user decision. Average frame rate or simulator images alone do not prove device stability.

### 11.2 自动检查命令 / Automated commands

**中文：** 下列命令经当前仓库脚本与文档核对，供将来的实现阶段使用；创建本指南时没有运行应用测试。使用已准备好的固定版本 Node/Flutter 工具链。Flutter wrapper 会进入 apps/mobile；本机 SDK 不在默认位置时，设置 SWAYBOUND_FLUTTER_SDK 指向已安装的兼容 SDK。

**English:** These commands were checked against current repository scripts/docs for future implementation. Application tests were not run to create this guide. Use the prepared pinned Node/Flutter toolchain. The Flutter wrapper enters apps/mobile; set SWAYBOUND_FLUTTER_SDK to an installed compatible SDK when it is not at the default location.

**仓库根目录，完整相关检查 / Repository root, relevant full suite:**

~~~bash
bash scripts/node-tool.sh npm run check
bash scripts/node-tool.sh npm run test:desktop-playtest --workspace @journalocracy/web
bash scripts/flutter-tool.sh analyze
bash scripts/flutter-tool.sh test
~~~

**针对性检查，按实际改动选择 / Focused checks selected by actual changes:**

~~~bash
# 仓库根目录 / Repository root
bash scripts/node-tool.sh npm run test --workspace @journalocracy/contracts
bash scripts/node-tool.sh npm run check:art
bash scripts/flutter-tool.sh test --no-pub test/campaign

# 已构建 contracts 后 / After contracts have been built
bash scripts/node-tool.sh node scripts/generate-campaign-levels.mjs --check
~~~

**已准备 SDK 的 shell，在 apps/mobile 中 / In apps/mobile with the prepared SDK on PATH:**

~~~bash
dart run test/campaign/approved_campaign_routes.dart
dart run tool/record_route_replays.dart --check
~~~

**中文：** 现有路线脚本不会自动覆盖新 5-1；先补充真实可走路线、分区与演出支持，再将其作为证据。当前 check:art 检查旧生成管线，新手绘包要有对应的导出一致性验证。若修改 API 的数据库或端点行为，还需按 apps/api/README.md 执行适用的集成检查。生成命令会修改文件，与 --check 不同；不要在只读验证时误用。

**English:** Existing route scripts do not automatically cover 5-1. Add actual traversable routes and section/scenic support before citing them as evidence. Current check:art covers existing generated pipelines; add corresponding consistency checks for the painted pack. If API database/endpoint behaviour changes, run applicable integration checks from apps/api/README.md. Generation mutates files and differs from --check; do not substitute it during read-only verification.

### 11.3 真机与恢复矩阵 / Device and recovery matrix

| 场景 / Scenario | 必须观察 / Required observation |
| --- | --- |
| 坡面与桥 / Slopes and bridges | 左右倾斜、回中、跳跃、锁桥、罗盘校准和输入所有权交接。 / Tilt, neutral, jump, bridge latch, heading calibration and ownership handoff. |
| 声音与音景 / Sound and ambience | 安静/有环境声、不同游戏音量、扬声器/耳机；人不发声时不自触发。 / Quiet/noisy surroundings, game volume and speaker/headphones; no self-activation in silence. |
| 组合输入 / Concurrent input | 在低拱或丝帘下滑铲时发声刷新光源；倾斜、麦克风和音景互不取消，暂停/死亡/转区后无旧事件。 / Refresh light while sliding under an arch or thread curtain; tilt, microphone and ambience coexist, with no stale events after pause, death or transition. |
| 光群 / Swarms | 唤醒、飞行中再发声、停留、到期返回、重新唤醒、离区。 / Wake, retrigger in flight, dwell, return, reawaken and leave the area. |
| 陷阱 / Hazards | 首次见到的可读性、光灭边缘情况、滑铲接触细丝、水流/岩台相位一致。 / First-encounter readability, expiry edge cases, sliding thread contact and coherent current/ledge phases. |
| 生命周期 / Lifecycle | 每类机关运行时暂停、失焦、后台、死亡、转区和权限变化。 / Pause, focus loss, background, death, transition and permission changes during each mechanic. |
| 存档 / Saves | CP 前后保存、重启、写入失败、旧版本续玩、不相关关卡记录保留。 / Save before/after CP, relaunch, write failure, old-version continuation and unrelated-stage preservation. |
| 船与 NPC / Boat and NPC | 登船各阶段中断、接管后重启、三个观景节点、跳过后上岸。 / Interrupt boarding phases, relaunch after takeover, restore each scenic milestone and land after skipping. |
| 性能与显示 / Performance and display | 最高光点密度、瀑布、反射、宽高比、安全区、减少动态效果与长时间运行。 / Peak points, waterfall/reflections, aspect ratios, safe areas, reduced motion and sustained running. |
| 编辑器 / Editor | 放置/属性/撤销重做/导入导出、独立分区试玩与旧地图兼容。 / Placement, properties, undo/redo, import/export, section playtests and old-map compatibility. |

### 11.4 证据记录模板 / Evidence record template

| 字段 / Field | 记录要求 / Requirement |
| --- | --- |
| 构建 / Build | commit、分支、关卡/分区内容身份、美术版本 / Commit, branch, stage/section identity and art version |
| 环境 / Environment | 设备、系统、屏幕、构建类型、输入来源、音频条件 / Device, OS, viewport, build type, input provenance and audio conditions |
| 操作 / Action | 可重复的步骤与触发点 / Reproducible steps and trigger |
| 预期 / Expected | 对应设计目标或恢复规则 / Matching design target or recovery contract |
| 实际 / Actual | 实际结果、误触发、死亡位置、时长、性能 / Observed result, false events, death location, duration and performance |
| 附件 / Attachments | 截图/录像/日志，明确概念、合成输入或真机身份 / Screenshots, video or logs, distinguishing concepts, synthetic input and hardware |
| 结论 / Outcome | 通过 / 失败 / 未运行；后续修复与复测 / Pass, fail or not run, with repair and retest |

## 12. 方案 B：完成后评估单张巨大地图 / Strategy B: evaluate a single large map later

**中文：** 用户更理想的呈现是 B：整关位于一张连续巨大地图。当前先完成 A。只有全部功能、美术、Web 支持与设备测试完成后，才开展 B 的评估；不在 A 制作途中自动扩容或重写成 B，也不把未采用 B 记作 A 未完成。

**English:** The user's ideal presentation is B: the entire stage in one continuous large map. Complete A first. Evaluate B only after all features, art, Web support and device tests are complete. Do not automatically enlarge/rewrite A midway or treat declining B as unfinished A.

**后续评估清单 / Later evaluation checklist**

- [ ] A 的实际分区转换是否可察觉、是否损害沉浸？ / Are A's transitions perceptible and harmful to immersion?
- [ ] 单图能带来哪些已观察到的体验改善，而不只是尺寸更大？ / What observed experience would a single map improve beyond size alone?
- [ ] TS schema/validator、Dart parser、编辑器和内存预算如何一致扩展？ / How will schema, validators, parser, editor and memory budgets expand together?
- [ ] 超长场景的视口裁剪、资源加载、粒子与照明是否在手机上稳定？ / Do culling, resource loading, particles and lighting remain stable on phones?
- [ ] 稳定关卡身份、内容 hash、旧存档、观景续玩与重放如何兼容？ / How will identity, hashes, saves, scenic continuation and replay remain compatible?
- [ ] 对比 A/B 的实测帧时间、加载、内存、编辑体验与恢复结果。 / Compare measured frame times, loading, memory, authoring and recovery for A/B.
- [ ] 向用户提交证据后决定采用、推迟或不采用；保留原因。 / Present evidence for a user decision to adopt, defer or decline, recording the reason.

**中文：** 主角 A/B 与地图方案 A/B 是两组不同选择。主角最终选择在美术阶段完成；地图 B 的评估在整关完成测试之后。

**English:** Protagonist A/B and map strategy A/B are separate decisions. Select the protagonist during art exploration; evaluate map B only after full-stage completion and testing.

## 13. 设计追踪与保留的验证点 / Decision trace and planned validation

| 来源 / Source | 本文件中的落点 / Where recorded |
| --- | --- |
| Q1–Q7 | 体验、时长、美术探索、完整范围、公平性、设备顺序、双语生命周期 / Experience, duration, art exploration, full scope, fairness, device order and bilingual lifecycle |
| Q8–Q15 | 风格规范、双主角、真实/幻想生物、路线、滑铲、五类陷阱、同声分发、环境叙事 / Style bible, two heroes, biological/fantasy distinction, route, slide, hazards, shared sound and environmental storytelling |
| Q16–Q23 | 洞外序列、两类照明规则、麦克风与音景、镜面岔路、摆渡演出、观景跳过、传感器不可用、先美术后实现 / Outdoor sequence, light roles, audio coexistence, mirror detour, ferry scenes, skip, unavailability and art-first production |
| Q24–Q30 | 六检查点、安全恢复、分区 A 与后评估 B、观景续玩、Web 作者能力、入口解锁与完成标准 / Six checkpoints, safe recovery, A and later B, scenic continuation, Web authoring, unlocking and completion gates |
| 后续补充 / Additional instruction | 观景增加瀑布与钟乳石滴水 / Add waterfall and stalactite drips to scenery |
| 最终确认 / Final confirmation | 用户确认共同理解并授权写入本指南 / User confirmed shared understanding and authorised this guide |

**中文：** 以下不是隐藏假设，而是已安排阶段的验证任务：主角 A/B 的最终选择；色板与材质母版；灯的实际扇角/逻辑距离、声事件阈值/冷却和光群范围；坡度/速度/摩擦；水流与岩台时序；分区清单与存档版本的具体字段；纹理与粒子预算；整体难度、时长与观景长度。记录最终值、理由和证据；改变已确认的玩法目标时重新征求设计意见。

**English:** These are explicit stage-gated validation tasks rather than hidden assumptions: final protagonist selection; palette/material masters; lamp angle/range, sound thresholds/cooldown and swarm bounds; slope/speed/friction; current/ledge timing; manifest/save field definitions; texture/particle budgets; and final difficulty, duration and scenic length. Record settled values, reasons and evidence. Revisit design approval when changing a confirmed gameplay goal.

**当前制作状态 / Current production status**

- 设计基线：已确认并记录。 / Design baseline: confirmed and documented.
- 新概念图、生产素材、代码、关卡地图：尚未制作。 / New concepts, production assets, code and level maps: not produced.
- 应用自动测试、浏览器试玩、真机传感器与性能：本次文档工作未运行。 / App tests, browser playtests, hardware sensors and performance: not run for this documentation task.
- 远程 Issue、提交、推送与 PR：本次文档工作未修改。 / Remote issue, commits, push and PR: not changed by this documentation task.

## 14. 参考资料与事实来源 / References and factual sources

### 14.1 用户提供的机制 HTML / User-provided mechanism HTML

**中文：** 主要参考为用户提供的文件，物理 HTML 第 3 行包含压缩后的故事板内容。以下本地链接只用于追溯来源，不是运行时依赖。文件 SHA-256 为 a64c4f43f72b51036ee2fec82f052617a126ec26939841892ec078631ae48f27。

**English:** The primary reference is the user's file, whose minified storyboards are on physical HTML line 3. This local link is provenance, not a runtime dependency. Its SHA-256 is a64c4f43f72b51036ee2fec82f052617a126ec26939841892ec078631ae48f27.

[用户提供的 HTML / User-provided HTML](</Users/rione1/Downloads/Swaybound-Mechanism-Design-Preview-EN.html>)

**中文：** 采用 M01 Sway Ferry & Twin Berths、M04 Folding Bridge & Dovetail Catch、M05 Compass Disc Bridge、M07 Paper Mirror & Light Bridge 的相关行为，以及 M09-A Wake the Paper Bird 的短声唤醒灵感。M09-A 在该参考中是较早的备选，M09-B 吹灭火焰是另一关较新的选择；本关明确采用 A 的灵感，不因此更改原关卡。M02 Tilt Elevator 保留为备选，不是当前必须新增的内容。HTML 是设计故事板，不是全部已经实现的证明。

**English:** Use relevant behaviour from M01 Sway Ferry & Twin Berths, M04 Folding Bridge & Dovetail Catch, M05 Compass Disc Bridge and M07 Paper Mirror & Light Bridge, plus the short-sound inspiration of M09-A Wake the Paper Bird. M09-A is an earlier alternative in that reference and M09-B extinguishing fire is the later choice for another stage. This level deliberately revisits A without changing that original stage. M02 Tilt Elevator remains a reserve idea, not a mandatory addition. The HTML is a storyboard, not proof that everything shown is implemented.

**中文：** [仓库预览](SWAYBOUND_MECHANISM_DESIGN_PREVIEW_EN.html)不是同一份文件：本次检查 SHA-256 为 6e6c0081bbeff2b14e77116fee71b378adafce277ea7490c6891e7143701e767。不要把两者当作逐字一致的来源。本指南已记录实际使用的机制语义；团队环境若没有用户本地文件，可先查此处说明和仓库预览，再核对需要的原始细节。

**English:** The [repository preview](SWAYBOUND_MECHANISM_DESIGN_PREVIEW_EN.html) is not byte-identical: its checked SHA-256 is 6e6c0081bbeff2b14e77116fee71b378adafce277ea7490c6891e7143701e767. Do not treat them as identical sources. This guide records the mechanism semantics used; environments without the user's local file can consult these descriptions and the repository preview, then verify any required original detail.

### 14.2 仓库来源 / Repository sources

| 来源 / Source | 核对内容 / What it supports |
| --- | --- |
| [贡献规范 / Contribution guidelines](../CONTRIBUTING.md) · [Issue 流程 / Issue process](agents/issue-tracker.md) | 分支、评审、验证、来源与任务流程 / Branches, review, validation, provenance and issue workflow |
| [领域术语 / Domain language](../CONTEXT.md) · [运动 ADR / Movement ADR](adr/0001-use-deterministic-kinematic-player-movement.md) | 规范术语与确定性运动边界 / Canonical terms and deterministic movement boundary |
| [Mobile README](../apps/mobile/README.md) · [Web README](../apps/web/README.md) | 当前入口、共享运行时和验证方式 / Current entry points, shared runtime and checks |
| [旅程规范 / Campaign guide](SWAYBOUND_CAMPAIGN.md) · [加载器 / Library](../apps/mobile/lib/campaign/campaign_library.dart) · [进度 / Progress](../apps/mobile/lib/campaign/campaign_progress.dart) | 单文档关卡、稳定身份、解锁、续玩 / Single-document stages, stable identity, unlocking and continuation |
| [V2 格式 / V2 format](SWAYBOUND_LEVEL_V2.md) · [合同 / Contracts](../packages/contracts/README.md) | 数据限制、版本、生成物与作者扩展 / Data limits, versions, generated files and authoring extensions |
| [运动控制 / Movement controller](../apps/mobile/lib/gameplay/movement/player_movement_controller.dart) · [碰撞 / Collision](../apps/mobile/lib/gameplay/movement/solid_collision_world.dart) | 现有运动与斜坡缺口 / Existing motion and missing slope support |
| [关卡模拟 / Simulation](../apps/mobile/lib/gameplay/world/level_simulation.dart) · [机关状态 / Mechanisms](../apps/mobile/lib/gameplay/world/mechanism_simulation.dart) · [存档合同 / Checkpoint codec](../apps/mobile/lib/gameplay/world/level_checkpoint.dart) | 检查点捕获、回滚、严格状态字段 / Checkpoint capture, rollback and strict state fields |
| [运输运动 / Transport](../apps/mobile/lib/gameplay/world/transport_motion.dart) | 原有双端船与中立输入规则 / Existing endpoint ferry and neutral-input rules |
| [传感器交互 / Sensor interaction](SWAYBOUND_SENSOR_INTERACTION.md) · [游戏输入 / Gameplay input](../apps/mobile/lib/gameplay/input/gameplay_sensor_input.dart) | 所有权、前台生命周期与普通手机流程 / Ownership, foreground lifecycle and ordinary phone flow |
| [录音 / Recording](../apps/mobile/lib/sensors/media_sensor_device.dart) · [音频处理 / Audio processing](../apps/mobile/lib/sensors/media_channel_processor.dart) · [游戏页面 / Level screen](../apps/mobile/lib/gameplay/level_screen.dart) | 校准、起音与音频静音边界 / Calibration, onset and audio muting |
| [旧资源合同 / Existing art contract](../art/paper-theatre/README.md) · [源图形 / Art source](../art/paper-theatre/source.mjs) · [旅者帧表 / Traveller sheet](evidence/2026-09-09-campaign/paper-runtime/traveller-frames-contact.png) | 主角身份、40×40 画框、锚点与向量管线 / Hero identity, 40×40 frames, anchors and vector pipeline |
| [旧风格探索 / Earlier styles](SWAYBOUND_STYLE_DIRECTIONS.md) | 旧全局方向与本关新探索的范围区别 / Scope distinction between the earlier global direction and this exploration |
| [维护说明 / Maintenance](FOUNDATION_MAINTENANCE_NOTES.md) · [根 README / Root README](../README.md) | 工具链、生成文件与检查命令 / Toolchain, generated files and validation commands |

### 14.3 自然参考 / Natural references

- [Te Ara — New Zealand's glow-worms](https://teara.govt.nz/en/glow-worms/page-1)：发光与洞穴景观参考。 / Light and cave-display reference.
- [Te Ara — Life cycle](https://teara.govt.nz/en/glow-worms/page-2)：幼虫、飞行成虫与捕食悬丝的区别。 / Larvae, flying adults and feeding-thread distinctions.
- [DOC — Waitomo Walkway](https://www.doc.govt.nz/parks-and-recreation/places-to-go/waikato/places/waitomo-area/tracks/waitomo-walkway/)：牧场、溪流与石灰岩地貌参考。 / Pasture, stream and limestone-landscape reference.
- [Discover Waitomo — Glowworm Caves](https://www.waitomo.com/glowworms-and-caves/waitomo-glowworm-caves)：地下河、洞顶光景与安静游船体验参考。 / Underground river, luminous ceiling and quiet boat-journey reference.

**中文：** 自然资料支撑形态与氛围；滑铲、致命丝线、声音驱动光群、周期陷阱和 NPC 自动航行属于本作设计。美术概念图、源码检查、自动测试与真机验证应在证据中分别标明。

**English:** Natural sources inform form and atmosphere. Sliding, lethal threads, sound-driven swarms, periodic traps and NPC autopilot are game design choices. Distinguish concept art, source inspection, automated tests and physical-device validation in the evidence.
