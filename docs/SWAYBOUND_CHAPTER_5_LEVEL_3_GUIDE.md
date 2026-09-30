# Swaybound 5-3 霍比屯与魔多制作指南 / Hobbiton–Mordor Production Guide

> **版本 / Version:** v1 · 2026-09-30。
>
> **状态 / Status:** C01-C 与场景方向已确认；第二步已实现并通过自动检查，等待第三步用户真机体验。 / Step two is implemented and checked; step-three user/device acceptance is pending.
>
> **当前授权 / Current authorization:** 在当前分支完成第二步，并在关键阶段通过检查后进行少量本地 commit；不 push 至 main、不提 PR、不 merge。 / Complete production on the current branch with a few verified local milestone commits; no push to main, PR or merge.
>
> **依据 / Basis:** 用户本轮故事与机制要求、[通用主题指南](THEME_LEVEL_GUIDE.md)、[5-1 指南](SWAYBOUND_CHAPTER_5_LEVEL_1_GUIDE.md)、[5-2 指南](SWAYBOUND_CHAPTER_5_LEVEL_2_GUIDE.md)及其[最终版本记录](evidence/2026-09-30-alpine-final/README.md)。旧指南中等待接入、旧雪崩和历史流程等表述不覆盖用户最新决定。 / Follow current user decisions and final implementation records rather than superseded passages in older guides.

## 1. 已确认设计与工作流程 / Confirmed brief and workflow

### 1.1 必须保留的用户要求 / Required user decisions

| 项目 / Item | 已确认要求 / Confirmed requirement |
| --- | --- |
| 起点 / Beginning | 主角起初身处新西兰的霍比屯电影布景。 / The traveller starts at the Hobbiton film set in New Zealand. |
| 求助 / Request | 一位类似甘道夫的灰袍巫师突然找到主角，说明 Frodo 和 Sam 需要帮助。 / A Gandalf-like grey-robed wizard approaches and says Frodo and Sam need help. |
| 穿越 / Threshold | 主角走过一扇布景的圆门，进入魔多。 / Walking through a round set door transports the traveller into Mordor. |
| 闯关 / Challenge | 在魔多完成闯关，主要新增机制是火焰喷发与咕噜追赶。 / Mordor traversal centres on erupting flames and pursuit by Gollum. |
| 返回与奖励 / Return | 回到霍比屯，以晚宴收束。 / Return to Hobbiton for a concluding feast. |
| 复用 / Reuse | 其他玩法主要沿用既有机制，配以符合主题的新资产。 / Reuse established mechanics with theme-appropriate art. |
| 制作顺序 / Delivery | 概念美术选型 → 正式美术与完整关卡 → 用户测试、反馈和优化。 / Concept selection → production art and complete stage → user playtesting and refinement. |

保留用户指定的 Frodo、Sam、Gollum 和魔多，不将其悄悄改为泛化角色或另一套世界观。巫师目前的要求是“类似甘道夫”，并未确定其必须叫 Gandalf；指南暂称“灰袍巫师”。这是一段为 Swaybound 编排的虚构援助故事，不声称重现小说或电影中的既定事件。

Keep the named characters and Mordor. The user subsequently confirmed direct use of Gandalf, Frodo and Sam. The quest is a fictional Swaybound episode rather than a claim of canonical events.

### 1.2 三步制作流程 / Three delivery steps

本指南属于开始前的需求准备，不另算一个用户制作步骤。下表覆盖通用指南的 P1–P4；技术验证、接入和检查放在第二步内部，最终验收归档放在第三步末尾。

This guide is preparatory. The following three steps incorporate the shared workflow; prototypes, integration and checks are internal production work, and acceptance records conclude step three.

| 步骤 / Step | 执行内容 / Work | 用户参与与完成条件 / User role and exit condition |
| --- | --- | --- |
| **第一步：概念美术 / 1. Concepts** | 生成霍比屯、圆门、魔多、火焰、咕噜追逐、晚宴及人物候选；提供统一编号的可比较图册。 / Generate comparable environments, actors, hazards and scene concepts. | 用户挑选、提出修改并确定整体美术方向。未选方向不进入正式批量制作。 / User selects and confirms the visual baseline before production. |
| **第二步：正式美术与完整 5-3 / 2. Full production** | 按选图连续完成资产、全部路线、两项新机制、演出、音景、存档、共享 UI、适用的 Web 复用和检查。 / Produce the complete stage, art, two mechanics, scenes, audio, persistence, shared UI, relevant authoring and checks. | 选图和核心设计清楚后直接推进，不反复要求批准普通实现步骤；交付可以从正式项目入口玩完整关的版本。 / Proceed after selection; deliver the full stage through the normal app. |
| **第三步：用户测试与优化 / 3. User iteration** | 安装测试版本；复现用户反馈、修复、回归、交付复测；确认后整理精简最终 evidence。 / Install, reproduce feedback, fix, regress and deliver revisions; archive concise evidence after acceptance. | 用户测试整关、指出细节问题并确认最终效果。 / User tests and accepts the final experience. |

本轮不启动第一步生成。后续用户要求开始概念美术后执行第一步；方向确认后按此流程连续完成第二步。普通制作调整自主完成，只有改变已选画风、角色身份、核心机制或故事结果的取舍才需要重新讨论。

This request does not generate concepts. Start step one when requested; after visual selection, continue through step two without additional routine approval gates. Discuss material changes to approved identity, style, core mechanics or story outcome.

### 1.3 建议与未决项 / Proposals and open decisions

- **制作建议：** 横屏、二维侧视、以向右前进为主，局部上下起伏与短折返；本关不继承 5-2 的持续向上攀登要求。 / **Proposal:** Landscape side view with mainly rightward progression and local elevation changes; no inherited alpine ascent requirement.
- **制作建议：** 主角仍是折角菱形兜帽旅者，调整为轻便旅行服与披风，保持水粉绘本媒介。 / **Proposal:** Preserve the diamond-hood traveller in lighter travelling clothes and a cloak within the established gouache language.
- **援助方式建议：** 主角开启一条受阻侧路，帮助 Frodo 和 Sam 穿过，再引开咕噜；两人抵达安全通道后，主角逃向回程圆门。 / **Proposed objective:** Open a blocked side route for Frodo and Sam, draw Gollum away, then escape through the return door.
- **待定：** 最终标题、精确援助动作、服装 A/B、魔多明暗程度、追逐速度、时长和检查点数量。候选参数均需实际路线验证。 / **Open:** Final title, aid choreography, outfit, darkness, pursuit tuning, duration and checkpoint count; validate on the real route.
- **默认不增加：** 战斗、武器系统、血量、背包管理、开放世界、长篇对话树或重演整个魔戒故事。若要加入，另列为设计变更。 / **Not in the working scope:** Combat, weapons, health, inventory, open-world play, dialogue trees or the full trilogy journey.

## 2. 体验、身份与美术基线 / Experience, identity and visual baseline

### 2.1 情绪与空间 / Emotional and spatial arc

**熟悉的旅行景点 → 突然被托付 → 圆门后的异世界 → 学会观察火焰 → 帮助他人 → 被追赶的紧张 → 安全归来 → 晚宴的温暖。**

**Familiar visitor setting → unexpected request → another world → reading fire → helping others → pursuit → safe return → shared warmth.**

与 5-1、5-2 的差异应落实在画面和操作中：霍比屯有日常生活与建筑，魔多有大面积负空间、火光和前进压力，结尾由人物共同庆祝完成。追逐不是整关常驻状态，休息与教学区给玩家观察机会。整体难度和时长由有效挑战及测试决定，不照搬上一关的尺寸或分钟数。

Differentiate through lived-in architecture, Mordor's open silhouettes and fire, forward pressure and a social finale. Pursuit is sectional, with time to observe elsewhere. Set duration and difficulty through meaningful play rather than copying earlier quotas.

### 2.2 三段色彩语言 / Three visual phases

| 场景 / Setting | 画面方向 / Art direction | 可读性 / Readability |
| --- | --- | --- |
| 霍比屯白昼 / Daylight set | 草绿、奶油白、蜂蜜色木材、少量花色；圆门、土坡屋顶、矮篱、菜园和水磨点景。 / Grassy greens, cream and honey timber; round doors, grassy roofs, fences, gardens and a mill. | 路面与背景草坡分开；建筑地基连地，真实落脚点清楚。 / Separate paths from background hills and ground every structure. |
| 魔多 / Mordor | 炭灰、暗褐、灰紫烟天、克制的橙红火光；火山裂隙、残桥、熔岩谷和远方巨大山体。 / Charcoal, dark umber, muted violet smoke and local orange fire; fissures, causeways and distant volcanic masses. | 可走石面比远景更清楚；安全暖光与危险喷口用形状、节奏和位置区分。 / Distinct landing surfaces; separate safe light from lethal vents using more than colour. |
| 霍比屯晚宴 / Evening feast | 返回同一组可辨认建筑与树木，变为暮蓝天空、金色窗灯、灯串和桌面烛光。 / Recognisable returning geography under blue dusk, warm windows, lanterns and candles. | 人物与餐桌不互相吞没；食物、手、杯子和椅子接触关系明确。 / Clear actor/table layering and convincing prop contact. |

保留不透明水粉色块、自然边缘、细纸纹与统一笔触尺度。不能将霍比屯画成柔和绘本，却把魔多改成照片岩壁或写实 3D；灾害的辉光也不能让全屏变成模糊橙雾。背景可以更概括，前景地形、角色、喷口和桥头必须清楚。

Keep opaque gouache, handmade edges and consistent brush scale across all settings. Mordor must belong to the same painted world, with restrained glow and clear foreground features.

### 2.3 主角与人物 / Traveller and cast

| 人物 / Actor | 保留或确定 / Identity | 必要动作 / Required motion |
| --- | --- | --- |
| 主角 / Traveller | 保留奶白折角菱形兜帽、小脸与比例；旅行外套、披风、鞋和小包待选图。不默认继承雪山安全带、冰镐、绳圈。 / Preserve the cream diamond hood and proportions; select travelling clothes without automatically carrying alpine equipment. | 行走、跑步表现、Ground Jump、下落、适用的滑行、开门、听取委托、援助、坐下和晚宴互动。 / Locomotion, door use, listening, helping and feast poses. |
| 灰袍巫师 / Grey Wizard | 灰袍、长胡须、宽檐尖帽与手杖的候选剪影，按同一水粉人物体系生成。 / A grey-robed, bearded, staff-carrying wizard in the same painted style. | 走近、示意停步、说出求助、指向圆门、带路或开门；结尾迎接。 / Approach, address, point, guide/open and welcome back. |
| Frodo 与 Sam | 两人必须可区分：服装、背包、头发与姿态分别锁定；保持旅者与他们的相对比例。 / Distinct clothing, packs, hair and posture at consistent relative scale. | 等候、招手、通过打开的通道、向主角致谢或示意；是否出席晚宴属于分镜建议。 / Wait, signal, cross the aided route and acknowledge help; feast attendance remains a storyboard proposal. |
| Gollum / 咕噜 | 瘦小、低伏、长臂与攀跳的剪影；追逐时与主角及灰色岩石保持可辨别轮廓。 / A low, long-armed silhouette distinguishable from the traveller and rock. | 远处窥视、伏低、奔跑、起跳、落地、转向、受阻、追近和失去目标。 / Observe, crouch, run, leap, land, turn, hesitate, approach and lose the target. |
| 晚宴配角 / Feast extras | 少量与霍比屯统一的角色变体，控制同屏数量，不要求大规模独立 NPC 系统。 / A bounded supporting cast, without a general crowd-AI system. | 端盘、点头、交谈手势、举杯；可用错开的短循环。 / Serve, nod, gesture and toast using staggered loops. |

人物母版在概念确认后固定。剧情前后不能突然换外套、兜帽形状或身高；进入魔多的灰尘和火光是同一服装的状态变化。行走有换腿和稳定脚底，披风不能靠整个人物淡入淡出来表现运动。主角始终保有自身身份，不变成 Frodo。

Freeze approved actor references. Preserve clothing, silhouette, scale and foot contacts across scenes; grime and lighting do not replace the outfit. The protagonist remains the traveller.

## 3. 故事、分区与完整路线 / Story and route

下列七段为**建议的叙事与验收分区**，不是已经创建的地图，也不强制一段对应一份 JSON。第二步根据路线与资源成本决定普通有界 V2 地图的合并或拆分，保留完整故事顺序。

The seven beats below are proposed narrative/acceptance regions, not existing maps or a fixed file count. Choose bounded map grouping during production without changing their order.

| 区域 / Region | 主要内容 / Experience | 玩法与安全交接 / Play and handoff |
| --- | --- | --- |
| R01 · 布景与委托 / The set and request | 在真实感的电影布景中短距离探索，灰袍巫师走近求助，引导主角走入圆门。 / Brief set exploration, the wizard's request and entry through the round door. | 使用移动、简单台阶或小跨越熟悉装束；剧情触发点安全。 / Familiar movement on safe terrain; safe scene trigger. |
| R02 · 灰烬入口 / Ash road | 从相同圆门轮廓迈出，外面已是魔多；看到第一处喷口。 / Emerge into Mordor and discover the first vent. | 先从安全距离观察完整喷发周期，再单独通过；无咕噜追赶。 / Observe and cross one full cycle without pursuit. |
| R03 · 断裂栈道 / Broken causeway | 残桥、火山石台、裂谷与少量咕噜远处窥视。 / Bridges, volcanic shelves, gaps and distant sightings. | 复用折叠桥、镜面光桥和碎裂岩台；静止机关在追逐前解决。 / Solve established bridges and crumble encounters before pursuit. |
| R04 · 援助通道 / Helping the companions | 找到 Frodo 和 Sam，按选定援助分镜打开道路，让两人先通过。 / Find the companions and visibly open their route. | 给出可理解的目标；援助完成落为稳定节点，随后预告咕噜。 / Clear objective and saved success before pursuit is introduced. |
| R05 · 咕噜追逐 / Gollum's pursuit | 从较短、易读的追逐开始，再组合已学会的火焰与跳跃。 / Begin with a readable pursuit, then combine learned fire and jumping. | 安全台阶 → 明确起跑 → 追逐 → 可见脱离点；长段按失败成本划分重试节点。 / Safe staging, visible start and escape boundary, with suitable retry anchors. |
| R06 · 回程圆门 / The return door | 看到回程门的暖光，完成最后穿越；咕噜被留在门外。 / Reach the warm-lit door and leave the pursuer behind. | 明确先判定安全到达，再交给演出；转场中没有隐形伤害。 / Resolve safe arrival before cinematic ownership; no transition damage. |
| R07 · 霍比屯晚宴 / Hobbiton feast | 从原来可辨认的地点返回，天已入夜；受到迎接，入席、上菜、举杯。 / Return to familiar geography at night, join the table and celebrate. | 少量安全移动衔接晚宴；演出结束或合法跳过后唯一整关结算。 / Brief safe approach; one completion after the finale or its valid skip. |

### 3.1 援助必须有可见结果 / Helping must have a visible outcome

**建议默认方案：** Frodo 和 Sam 停在受阻的侧路前，主角从主路线抵达桥的控制位置，通过已经学会的桥机关打开通道。两人依次通过并示意感谢；主角随后走上另一条通向回程门的路径，引走发现自己的咕噜。无需增加 Escort AI、两名同伴的血量或连续跟随寻路。

**Working proposal:** The companions wait at a blocked crossing. The traveller opens it using an established bridge, sees both companions cross safely and then draws Gollum onto a different escape route. Their passage can be authored choreography rather than an escort-AI feature.

这一方案让巫师的委托与玩家操作对应。援助成功不能仅靠一句台词宣布；至少有道路变化与两人通过的画面。具体机关和站位在概念及路线样段中确定，不因尚未确定细节而删去两位人物。

Make the request tangible through a changed route and visible passage. Choose the exact mechanism and staging during concept/route work; retain both named characters.

### 3.2 镜头与地形 / Camera and geometry

- 普通路线保留前方视野；追逐时同时读得到前方落点、最近喷口和后方追兵，必要时适度拉开镜头，不用突然缩放制造难度。 / Maintain readable forward terrain and a visible pursuer without abrupt zoom changes.
- 远方火山与烟柱负责纵深，近处承载角色的地形负责可玩空间。保留天空和谷地，不让整屏都变成高频岩石贴图。 / Separate distant volcanic scenery from playable terrain and preserve visual breathing room.
- 残桥两端、草坡地基、火山台地和熔岩岸缘有完整连接；有意悬挑与意外悬空必须可区分。 / Ground bridge ends, foundations and shelves, with convincing overhangs.
- 火焰必须从明确喷口或裂隙喷出；Gollum 必须从可解释的路径进入。不要凭空出现火柱或贴着镜头边缘瞬移追兵。 / Give hazards visible sources and the pursuer a credible entrance.
- 地表由独立几何定义；插画不产生隐形碰撞，普通单向平台可从下方跃过。 / Authored geometry owns collision; one-way support remains one-way.
- 进入魔多与返回霍比屯均在稳定立足处衔接；资源未就绪时暂停进度和危险。 / Transition on safe footing and freeze play until required assets are ready.

## 4. 第一阶段概念美术 / Step one: concept selection

首轮优先对比主角服装，以及霍比屯、魔多和追逐的整体方向；方向明确后补足人物、机关状态和晚宴分镜。不要在主角未选定前生成整套动画，也不要对每张图无目的地制作大量近似版本。

First resolve the traveller and the major settings, then complete actor, mechanism and finale boards. Avoid producing full animation sets before identity selection or many indistinguishable variants.

| 编号 / ID | 图稿 / Concept | 选型重点 / Decision |
| --- | --- | --- |
| C01-A / C01-B | 同一旅者的两套轻便奇幻旅行装束，附草地与魔多背景下的小尺寸预览。 / Matched travelling outfits in both settings. | 菱形兜帽身份、披风体积、配色和火光下的辨识。 / Hood identity, cloak volume and readability. |
| K01 | 霍比屯电影布景的横版入口，含可走小路和圆门。 / Side-view set entrance with a playable path. | 日常感、建筑接地与路线清晰。 / Familiarity, grounded buildings and route clarity. |
| N01 / S01 | 灰袍巫师与主角的比例，以及走近、求助、指门分镜。 / Wizard scale and request storyboard. | 人物气质、动作、台词位置。 / Character, motion and text placement. |
| K02 | 同一圆门两侧：布景内侧与魔多出口的对照。 / Matched doorway views across worlds. | 能否读懂真实布景变成通道。 / A convincing transformation. |
| K03 / H01 | 魔多火焰教学镜头及喷口安静、预警、喷发、冷却四态。 / Fire encounter and four hazard states. | 落脚点、喷口根部、火焰碰撞范围与画风。 / Readable surfaces, origin and danger extent. |
| K04 / N02 | Frodo、Sam 与主角在援助通道的站位及通过分镜。 / Companions and aid crossing. | 两人可辨认、帮助有结果、接触点可靠。 / Distinct actors and visible help. |
| K05 / H02 | Gollum 追逐横版构图，含前方火口、安全落点与后方追兵；补跑跳姿势。 / Pursuit framing and Gollum motion poses. | 追逐压力、公平视野、角色大小和间距。 / Tension, fair visibility and spacing. |
| K06 / S02 | 霍比屯晚宴全景，以及入席、递盘、举杯和拉远分镜。 / Feast composition and choreography. | 与开场地理对应，人物服装一致，结尾温暖。 / Continuity and a satisfying return. |
| T01 | 草地与火山地形、坡缘、单向平台、桥头和碎裂石的素材方案。 / Pastoral and volcanic terrain/props. | 可复用形态、轮廓变化、侧视落脚面和低重复感。 / Reuse, variation and clear support. |

生成时实际附上 5-1 已选风格、5-2 最终营地/日出等合适参考，明确哪些约束笔触、哪些约束主角身份、哪些约束构图。5-3 概念的服装和场景可以变化，不能只靠文字“同画风”而换掉全部媒介特征。

Attach actual approved references with separate style, identity and composition roles. Select coherent art rather than assuming a repeated prompt guarantees consistency.

第一步交付可打开的图册或本地图片入口、版本编号、精确提示词、选型记录和风格规范。用户选择后冻结 `STYLE_BIBLE.md` 与 `SELECTION.md`；概念图只是方向基线，正式资产仍须在实际画幅、透明通道和运动中检查。

Deliver accessible references, exact prompts, version IDs and selection records. Freeze the style and selection baseline, then validate production assets at runtime scale and in motion.

## 5. 旧机制复用 / Existing mechanics

| 既有能力 / Existing behavior | 5-3 的主题表现建议 / Proposed presentation | 必须保留 / Invariant |
| --- | --- | --- |
| 移动、Ground Jump、Coyote Time、Jump Buffer | 旅行装束与披风；主题对应脚步声。 / Travelling outfit and surface footsteps. | 不用换主题改变基础移动、起跳响应和判定。 / Preserve established motion and input semantics. |
| Solid Platform、单向平台、坡面 | 霍比屯草顶土坡、木步道；魔多石台、残桥与斜坡。 / Grass/timber or volcanic shelves/causeways. | 图像落脚面与碰撞一致，区分实体阻挡与可穿越平台。 / Match support and collision. |
| Folding Bridge | 田园木桥或魔多带铰链的残桥。 / Timber or dark hinged bridge. | 复用激活区、倾斜、回中、展开方向和锁定逻辑。 / Preserve activation, neutral, direction and latching. |
| Prism Bridge | 霍比屯古老装置或魔多遗迹中的光桥；材质待概念选择。 / A themed optical crossing. | 必须先对准镜面/接收器并保持，再形成可通行桥；不能退化为向右倾斜直接展开。 / Keep mirror alignment and dwell. |
| Crumbling Ledge | 脆裂火山岩台，颜色与稳定石台可区分。 / Brittle volcanic shelves. | 从上方落地踩踏后计时；从下方跳过不误触发，逐帧碎裂而非倒计时线条。 / Preserve grounded activation and painted break-up. |
| 既有门/开关 / Gate or switch | 援助通道、回程门前的已学机关。 / The aided crossing or an established gate. | 显式机关条件；不能仅凭换成圆门图就出现任意传送逻辑。 / Explicit behavior, independent of the skin. |
| Checkpoint、失败与重试 | 田园路灯、避火石龛等主题标记，外观待定。 / Themed lantern/refuge markers. | 使用现有保存、尝试计数、暂停、整关重开与退出语义。 / Preserve progress and lifecycle rules. |
| 照明、滑行等可选复用 / Optional light or slide | 仅在实际遭遇需要时采用合适道具和动作。 / Include only where encounters justify it. | 不为复用数量强行加入头灯、持续发声或滑铲教学。 / Avoid unnecessary mechanics. |

现有合同中尚无本关的专用火焰喷口和咕噜追逐组件。它们需要新增或明确扩展行为；只替换雪崩、落石或尖刺贴图不足以完成本关设计。复用底层计时、碰撞和生命周期能力时，保持旧组件语义与旧关卡不变。

The current catalogue has no dedicated flame-vent or Gollum-pursuit component. Reuse suitable timing/collision infrastructure through explicit new behavior rather than changing existing hazards' meanings.

## 6. 新机制一：火焰喷发 / New mechanic: erupting flames

**玩家决策：观察预警与熄火窗口，选择等待、跳跃或连续通过。** 火焰是有节奏的环境危险，不要求新增复杂传感器操作。

**Player decision: read the warning and safe interval, then wait, jump or cross.** The environment supplies the timing challenge; a new sensor input is not required.

### 6.1 状态与判定 / States and collision

| 状态 / State | 可见表现 / Presentation | 行为 / Behavior |
| --- | --- | --- |
| 安静 / Dormant | 可辨认的石制喷口或裂缝，少量冷灰。 / Visible vent and sparse ash. | 无火焰碰撞；允许规划路线。 / No flame contact damage. |
| 预警 / Warning | 裂缝变亮、火星、地面轻颤与短促喷气声。 / Brightening fissure, sparks and a brief hiss. | 仍有反应时间；不能在预警之前先启用致命区域。 / Warning precedes lethal activation. |
| 喷发 / Active | 有根部、火舌、明确高度和方向的火柱。 / Rooted flame with a readable height/direction. | 真实火焰危险体随规定状态启用；不得把整块烟雾都算作伤害。 / Use explicit hazard geometry, not decorative smoke bounds. |
| 冷却 / Cooling | 火舌收缩、余火消散。 / Receding flame and embers. | 残留火焰若仍危险，必须有对应可见火体；完全熄灭后才进入明确安全期。 / Any residual damage must match visible flame. |

初期以向上喷口为主；侧向喷射若被采用，需要独立图稿、方向提示与碰撞定义。烟、灰烬和远景熔岩默认是表现层；任何可伤害区域都必须显式编排，不能靠颜色推断。

Start with upward vents. Directional variants require explicit art and collision. Smoke, ash and distant lava remain presentation unless an actual hazard is authored.

### 6.2 教学、组合与参数 / Teaching, combinations and tuning

- 第一处喷口可在安全台阶上完整观察；通过距离短，失败后不重播巫师委托。 / First encounter is observable and locally retryable.
- 第二组使用错开的喷发顺序与中间安全位；之后才与旧平台、短碎裂石段组合。 / Teach offset patterns and safe islands before combinations.
- **候选调参起点，未经测试：** 预警约 1.0–1.4 秒、喷发约 0.6–1.0 秒、明确安全窗口约 1.2–2.0 秒。具体取值由跨度、移速、起跳、镜头和追逐间距共同决定。 / **Unvalidated starting ranges:** roughly 1.0–1.4 s warning, 0.6–1.0 s active and 1.2–2.0 s safe; tune against actual traversal.
- 同屏连续喷口不能形成没有安全解的相位；路线测试需覆盖不同到达时间，不能只证明一种完美时刻能过。 / Validate varied arrival phases, not one ideal timing.
- 碎裂平台不能作为必需的长时间等待位；追逐中的火焰组合必须保留可执行的生存路线。 / Do not require waiting out a cycle on a collapsing support.

### 6.3 失败与恢复 / Failure and lifecycle

接触实际危险体触发现有失败与检查点恢复，不额外引入持续掉血。暂停、后台、加载、剧情接管期间冻结危险；死亡和检查点重试重建可预测周期，给出完整预警。不得在恢复第一帧直接喷发命中出生点。保存稳定的遭遇身份与恢复节点，不保存未处理声音事件或屏幕粒子位置。

Contact uses existing failure/retry behavior. Freeze during interruptions and transitions; restore a predictable cycle with a complete warning and safe spawn. Persist encounter identity, not particles or pending input events.

## 7. 新机制二：咕噜追赶 / New mechanic: Gollum pursuit

**玩家决策：在可读的追兵压力下持续前进，判断跳跃、喷口窗口和安全停靠位置。** Gollum 必须是实际可见、沿场景运动的追赶者，有跑跳动作和碰撞；不能仅用左侧阴影、倒计时或一张平移图片替代。

**Player decision: maintain forward progress while judging jumps, fire windows and refuges.** Gollum is a visible moving pursuer with animation and collision, not a screen-edge timer or translated still image.

### 7.1 追逐状态 / Pursuit states

`窥视 / observing → 起跑预告 / alerted → 追赶 / pursuing → 可见受阻或脱离 / blocked or escaped → 结束 / resolved`

- 首次在安全场景远处出现，随后以攀上岩台、叫声和姿势变化预告追逐。玩家获得控制与正常视野后才开始有效追赶。 / Introduce at a distance and visibly signal the start after control is available.
- 使用预先验证的追赶路线与跳跃点。可采用与玩家相邻的岩脊通道，但跨越、绕路和再次接近都要能看懂。 / Use authored navigation/jump points with legible alternate ledges.
- 捕获由实际接触判定触发；手臂、影子或镜头边缘不是无说明的失败线。 / Capture follows explicit contact, not camera position or a decorative shadow.
- 跨坑有蓄力、跳跃和落地；停顿有伏低观察或绕路动作。不得用突然瞬移或未预告大幅加速追上玩家。 / Animate jumps and hesitation; avoid teleportation or unexplained catch-up bursts.
- 靠近时可以加重脚步和呼吸声，并辅以可见姿势或提示；关闭音效仍能判断危险。 / Supplement proximity audio with visible cues.
- 门内安全到达后立即结束追逐判定，Gollum 留在门外的表现只属于演出。 / Safe door arrival resolves pursuit before the cinematic.

### 7.2 公平性与旧机关 / Fairness and existing mechanisms

第一段追逐只结合普通跳跃与稳定平台；后续再加入已学会的火焰和少量碎裂石。主要操作仍是移动和 Ground Jump，不默认要求边逃跑边持续发声。

Begin with jumps and stable support, then combine known fire/crumble rules. Movement and Ground Jump remain the main controls without obligatory sustained voice.

需要静止对准、回中或等待锁定的桥，在追逐前解决，或放在有明确阻挡物保护的安全站位。不能把无法取消的传感器校准放进追赶过程中。若 Gollum 在某个火口等待，必须有一致可读的受阻规则；不能为了配时无故停住，又在下一次遇到相同障碍时毫无解释地穿过。

Solve stationary alignment mechanisms before pursuit or in visibly protected areas. Do not force calibration while being chased. Any pursuer wait at a hazard must follow a consistent visible rule.

追逐速度、初始距离、跳跃延迟与最长压力段是灰盒调参项。先证明正常操作可以逃脱，合理的小失误仍有恢复余地；不承诺未经测试的固定速度倍数。若使用受限的速度调整，范围与触发条件须显式配置，并验证玩家看到的运动连续。

Tune speed, head start, leap delay and encounter length in greybox. Demonstrate escape with ordinary play and tolerance for small errors. Any bounded speed adaptation needs explicit, tested conditions.

### 7.3 保存与重试 / Persistence and retry

- 每个压力段前有稳定恢复点；援助已完成时，追逐失败不要求重复长对话或同伴过桥演出。 / Retry pursuit without replaying completed aid scenes.
- 暂停、后台和资源加载同时冻结玩家、追兵、火焰与计时，清理按住的输入。 / Freeze all participants and clear stale input together.
- 在追逐中选择保存退出时，使用最近稳定检查点；继续后暂停显示，从该段安全起跑位置恢复，不保存“下一帧必被抓住”的瞬间。 / Save the latest stable checkpoint; resume paused at the safe encounter start.
- 重建合理起跑距离和预警；整关重开清除本关完成中的援助/追逐状态，不清除其他关卡进度。 / Restore a fair start; restarting affects only this stage's in-progress state.
- 追逐主逻辑放在确定性 Dart 运行时，表现层读取位置、状态与动画；Web 不另写一套不同规则的追逐物理。 / Keep deterministic pursuit authoritative in Dart.

## 8. 演出与叙事交接 / Cinematics and story transitions

### 8.1 灰袍巫师的请求 / The request

建议顺序：主角经过圆门附近 → 巫师从可见道路走近 → 双方停稳并面对 → 简短求助 → 手杖指向圆门 → 玩家恢复控制并自行走入。关键台词保留为 **“Frodo and Sam need your help.”**，可附中文“Frodo 和 Sam 需要你的帮助。”

Proposed sequence: approach, face the traveller, make the request, point to the door and return control. Retain the quoted English request. Subtitle styling should use the existing paper UI language; recorded dialogue is optional, not a new requirement.

不要让巫师一出现就已经完成全部动作，或主角未到位就开始接触演出。短字幕留够阅读时间，可推进或跳过；长篇解释、对话选项和人物配音不是必要范围。

Stage proximity and contact before choreography. Allow readable, skippable short captions without requiring branching dialogue or voice-over.

### 8.2 圆门跨界 / Crossing the round door

通过相同圆形门框、门槛与主角脚步建立连续性：外侧是绿色布景，门内的光和声音逐渐变为灰烬与低沉风声；跨过门槛后才展开魔多景观。使用可靠遮挡或短过渡掩护分区加载，不能让人物淡成半透明来掩饰资源交接。

Use matched door geometry and foot contact across the transition. Hide loading through the doorway or a brief controlled transition, retaining an opaque actor and safe gameplay handoff.

### 8.3 Frodo 与 Sam 的援助场面 / The aid scene

两人先在安全侧可见，通过招手或指向受阻路径传达目标。机关打开后依次移动，腿部换步、脚底落点和桥面高度一致。不要让两人穿过门板、桥栏或对方。援助结果在安全节点保存；是否有一句感谢台词、握手或点头，在概念分镜中选择。

Show the companions and their blocked route before the interaction. Their ordered crossing needs coherent gait, depth and contact. Persist the safe outcome; choose the acknowledgment in storyboards.

### 8.4 返回与晚宴 / Return and feast

建议分镜：主角冲入暖光圆门 → 门关上、追逐解除 → 听见晚宴笑声和餐具声 → 走到可辨认的霍比屯广场 → 巫师迎接 → 主角入席 → 配角递盘/上菜 → 举杯 → 镜头缓慢展开灯火中的村落。

Proposed sequence: safe door arrival, pursuit resolution, feast sounds, approach, welcome, seating, serving, toast and a wider village view.

晚宴应有真实动作变化与安静停留的节奏，不能只播放一张静图。姿态与服装沿用人物母版；坐下至少覆盖屈膝、落座、调整坐姿，手与杯盘有一致锚点。食物、桌布和灯火可丰富场面，但不遮挡人物。

Use actual staged motion rather than a static ending card. Keep actor references and prop anchors consistent, with coherent seating and serving actions.

所有演出使用现有暂停、继续与跳过方式；跳过落到合法的下一稳定节点。委托或门户演出的跳过不能直接完成关卡；最终晚宴合法结束或跳过后只生成一次整关结算。Frodo 与 Sam 是否亲自参加晚宴是建议项，不自动作为额外角色动画承诺。

Reuse pause/resume/skip. Earlier scene skips advance only to the next valid node; the final feast resolves completion exactly once. Companion attendance at the feast remains a concept decision.

## 9. 音景、输入与 UI / Audio, input and UI

- 霍比屯：鸟鸣、脚步、木门、水车与远处生活声；魔多：风、低沉环境声、裂隙预警、喷火和咕噜脚步；晚宴：餐具、轻声交谈和温暖原创配乐。 / Theme-specific ambience, vent/pursuit cues and a warm feast soundscape.
- 火焰与追逐不新增麦克风权限用途；复用声音或运动机关时，沿用真实传感器、激活区、校准与输入所有权。 / New hazards need no microphone; reused sensor mechanisms retain their contracts.
- 传感器准备必须在安全区域完成；游戏自播放音频不能触发自己的声音机关。切换麦克风与播放时复用并验证既有音频生命周期。 / Prepare sensors safely and prevent self-triggering audio.
- 音量、静音、减少动态效果和控制偏好沿用当前设置。降低装饰闪烁、烟尘和震动时保留火焰状态与追兵位置线索。 / Respect preferences without hiding essential hazard cues.
- 复用首页、章节卡、LevelHud、LevelMenuPanel、ThumbControls、提示与 Stage guide；正式菜单不显示分区检查或合成信号控件。 / Reuse the existing application shell and paper components; keep inspection controls separate.
- 正式入口为 `lib/main.dart`。按既有章节解锁关系在 5-2 后加入 5-3；开发直达与合成进度只属于独立测试数据。 / Add the stage after 5-2 through the normal campaign without altering real progress for testing.

## 10. 正式资产与 5-2 经验 / Production assets and lessons

### 10.1 必要资产覆盖 / Required coverage

| 类别 / Family | 需要覆盖的内容 / Coverage |
| --- | --- |
| 背景与构图 / Environments | 霍比屯日间/晚间对应构图、魔多远山与天空、峡谷与援助/追逐路线的中前景、圆门两侧。 / Day/night village, Mordor layers and matched portal sides. |
| 地形 / Terrain | 草地、土坡、火山岩、实体地面、单向落脚台、坑缘、坡面、桥头及自然收口。 / Coherent terrain, supports, slopes, edges and bridge contacts. |
| 旧机关新外观 / Reskins | 折叠桥、镜面/接收器/光桥、碎裂岩台、门、检查点的全部必要状态。 / All relevant states of reused mechanisms. |
| 火焰 / Fire | 喷口根部、预警、成形、持续火舌、收缩与余火；烟尘和辉光单独受控。 / Rooted vent states with bounded secondary effects. |
| 追兵 / Pursuer | Gollum 的窥视、奔跑、转向、跳落、受阻与门外收尾姿态。 / Coherent pursuit and resolution poses. |
| 人物演出 / Actors | 主角、巫师、Frodo/Sam 的指定动作；少量晚宴循环、桌椅、食物、杯盘和手持物。 / Required character choreography and feast props. |
| 音频与反馈 / Audio/cues | 原创环境声、喷发预警、追逐距离反馈、过门转场、晚宴音景和提示。 / Original cues and ambience with clear transitions. |

### 10.2 必须继承的制作经验 / Lessons to retain

1. **先定路线与画幅，再定地形画稿。** 标出出生点、桥端、喷口、落点、NPC 脚底、检查点与出口。场景按可玩路线组织，避免为了图片弯曲改坏跳跃空间。 / Establish route anchors before composing foreground art.
2. **自然边缘专门绘制。** 草坡、屋基、岩嘴、凹壁和熔岩岸缘有厚度与收口，避免用整张纹理裁出硬直边；不需要复制 5-2 双峰轮廓。 / Paint appropriate edges without importing alpine silhouettes.
3. **连接与留白同时成立。** 实体山腹/台地有可信支撑，真正谷地露出背景；不用铺满屏幕解决边界，也不用半透明覆盖掩饰缝隙。 / Preserve grounded forms and real openings.
4. **用色块与材质区分落脚点。** 不靠额外上下描线补救对比，不能让安全平台、装饰岩块和喷口长得一样。 / Distinguish support by material and values.
5. **有限但真正不同的变体。** 主要岩层、草坡和建筑模块按固定布局变化；可辨认的大块素材避免在同一镜头反复出现。 / Use meaningful, stable variations.
6. **原始绘画细节优先。** 不默认采用 Real-ESRGAN、强锐化或低清整图放大。按实际手机取景评估原图；需要更高细节时沿选定参考重画，检查接缝。 / Evaluate native painting detail at actual display scale without assuming upscaling preserves style.
7. **运行时只加载需要的资源。** 正式全景可在完成后切为连续图块按镜头加载；每帧不要重合成整片地形。控制火焰、烟尘、透明层和同屏角色的成本。 / Bound loading and overdraw; separate storage tiles from repeated textures.
8. **动作先做小样。** 核对换腿、速度、脚底、左右朝向、手持物与服装；不靠大量独立生成帧、半透明叠帧或整个人物平移掩盖问题。 / Validate coherent motion and contacts before scaling asset generation.

记录每张母图、精确提示词、参考用途、工具实际返回信息、原始尺寸、后处理、使用区域和导出哈希。素材与音频来源遵循 [CONTRIBUTING.md](../CONTRIBUTING.md)；生成角色和主题资产应保持本项目画风，不把电影截图或电影原声当作默认运行素材。

Record provenance and actual tool metadata. Follow repository source requirements and produce project-style assets rather than treating film frames or soundtrack recordings as bundled production content.

## 11. Web 复用、数据与兼容边界 / Authoring and compatibility

### 11.1 横版主题复用 / Horizontal authoring

沿用 5-2 最终确定的范围：Web 主要用于普通横版关卡。提供霍比屯田园与魔多火山两套候选主题，包含材质、地表、坡面、普通/单向平台、桥、光桥和碎裂石等可复用内容。选择 theme 只改变表现与可用素材，不自动产生门户、火焰或追逐。

Follow the established horizontal-authoring boundary. Candidate pastoral and volcanic themes supply reusable materials and mechanisms; a Theme does not create gameplay behavior.

**制作建议：** 火焰喷口作为可复用的新组件，明确方向、尺寸、周期、相位和预警参数，并覆盖放置、属性、撤销重做、导入导出和真实 Dart 试玩。咕噜专名角色、援助事件、跨世界圆门、电影布景全景和晚宴属于官方关卡编排，不要求编辑器提供通用剧情或角色追逐编排器。

**Proposal:** Offer flame vents as a bounded authorable hazard with shared runtime support. Keep the named pursuer and story composition official-only; no general cinematic or pursuit editor is required.

火焰可复用范围在实现前锁定到合同。若追逐需要公共数据表达，先定义通用参数和授权边界，不能让任意主题 ID 绕过官方入口。公开发布和 QR/PIN 兼容须按现有支持名单另行验证，不由本地主题成功推断。

Define the flame contract before implementation. Preserve explicit official/public boundaries and independently verify publication/QR/PIN support where included.

### 11.2 运行时与存档 / Runtime and persistence

- 遵循 [ADR 0001](adr/0001-use-deterministic-kinematic-player-movement.md)：固定步长、确定性 Dart 逻辑，图像不定义碰撞。 / Keep Dart authoritative and collision independent of art.
- 参考 [ADR 0002](adr/0002-compose-the-official-glowworm-stage-from-v2-sections.md) 与 [ADR 0004](adr/0004-alpine-ascent-and-reusable-themes.md) 的 stage/region、身份哈希和恢复经验。现有 Cavern/Alpine 解析器都含主题专用约束，不能仅替换名称就视为通用运行时。 / Reuse composition/lifecycle deliberately rather than cloning specialised parsers.
- [ADR 0003](adr/0003-bound-four-continuous-glowworm-regions.md) 的扩容特例只属于 5-1。5-3 优先采用普通 V2 的有界地图，不自动扩大编辑器或公开文档上限。 / Do not inherit the Glowworm-only size exception.
- 第二步为新增行为与官方编排记录适用 ADR/合同；本指南是设计提案，不自动修改已有 Accepted 决定。 / Record implementation decisions separately; this guide does not amend accepted ADRs.
- 检查点保存 stage hash、区域、稳定剧情/援助/追逐节点和必要机关状态；不保存原始录音、按住的按钮、未完成校准或任意动画帧。 / Persist stable state and identity, not transient input or animation.
- 恢复先暂停；校验内容身份，重建安全起点与本段危险。旧 5-1、5-2 完成记录、续玩和偏好不得被开发调试清除。 / Validate identity and preserve unrelated progress.
- 区域出口不是整关完成。只有返回后的最终晚宴节点可产生一次 completion；保存失败、重复回调和重启不得重复结算。 / Finish exactly once at the final post-return node.

## 12. 第二步的内部实施顺序 / Internal production sequence

以下是概念方向确认后连续执行的工作，不是新的用户签字关口。

These are internal steps after concept approval, not additional user approval gates.

1. **核对基线与保护范围：** 确认 5-3 的 Issue/开发分支与稳定 ID，记录已有 5-1/5-2 行为、资源和存档；遵循贡献规范，保留当前未提交工作。 / Establish the feature scope and preserve existing work.
2. **火焰与追逐代表样段：** 用小段真实路线验证预警、碰撞、等待窗口、追兵跳跃、逃脱、失败恢复及镜头。先解决公平性，再扩展全关。 / Validate the risky encounters before scaling.
3. **正式母版与资产：** 按已选风格完成角色、NPC、两套地形、关键机关和演出素材；检查透明、锚点、清晰度与加载成本。 / Produce and inspect approved assets.
4. **完整路线与演出：** 串联布景、委托、过门、火焰教学、援助、追逐、回程和晚宴；全部内容可达，不能只交付魔多样段。 / Build the complete journey.
5. **正式项目与复用：** 加入第 5 章 5-3、沿用解锁/UI/存档；完成约定的 Web 主题和火焰复用。 / Integrate campaign and agreed authoring support.
6. **检查与安装：** 跑专项和适用完整检查，检查真实渲染，构建正式入口并安装用户测试设备。 / Validate and hand over a complete normal-entry build.

### 12.1 拟定文件命名 / Proposed paths

只在本轮创建第一行指南。以下 slug 和其余路径是第二步的命名建议，创建前核对当前架构；不把不存在的文件写成已落地功能。

Only the guide exists from this request. Other paths and IDs below are proposals to resolve before implementation.

```text
docs/SWAYBOUND_CHAPTER_5_LEVEL_3_GUIDE.md
art/round-door-journey/p1/              # concepts, exact prompts, selection/style
art/round-door-journey/production/      # used masters, provenance and exports
apps/mobile/assets/art/round-door/
apps/web/public/art/round-door/         # reusable subset only
apps/mobile/assets/levels/round-door-journey.stage.json
scripts/round-door/                    # reproducible generators and --check
docs/evidence/<date>-round-door-final/  # concise final evidence after acceptance
```

建议内容 ID `round-door-journey`、资产包 `round-door-gouache-v1`；候选 theme ID 为 `round-door-pastoral` 与 `round-door-volcanic`。本轮没有注册这些值，也没有把 5-3 关联到 5-2 的 Issue #55。

Proposed identifiers remain unregistered. Stage 5-3 does not inherit Issue #55, which belongs to 5-2.

### 12.2 资产与 evidence 数量管理 / Asset and evidence discipline

保留用户选择的概念图、实际使用母图、精确提示词、必要重建输入和运行导出。试验、被替代素材与中间检查图不进入运行包。生成阶段的临时截屏/日志放忽略目录或临时目录；最终只保留能证明故事、机制、菜单和真机结果的代表材料。

Keep selected concepts, used masters, prompts, required regeneration inputs and runtime exports. Keep experiments and transient checks outside production bundles and final evidence.

清理前基于 manifest、代码引用和制作依赖列明保留/可删项；不能仅因 Git 条目多就删源图或记录。沿用用户当前边界：未经新的删除授权不清理已有文件；本轮不 commit、push、提 PR 或 merge，后续提交权限以用户明确要求为准。

Audit dependencies before cleanup; file count alone is not a deletion criterion. Existing files and Git history remain untouched without the user's subsequent authorization.

## 13. 第三步测试与完成标准 / Testing and acceptance

### 13.1 实现阶段自动检查 / Checks during implementation

| 范围 / Area | 必须验证 / Required verification |
| --- | --- |
| 火焰 / Fire | 全状态、几何一致、多个到达相位、安全窗口、首帧恢复、暂停和关卡重开。 / State timing, geometry, varied arrival phases and lifecycle. |
| 追逐 / Pursuit | 触发、起跑距离、实际碰撞、可达追赶路径、跳落、合理失误容忍、安全脱离、存档重建和一次性结束。 / Start, navigation, contact, escape and restoration. |
| 组合 / Combined route | 不必盲跳；不被强制等待机关与追兵夹死；碎裂岩台和火口有可执行路线。 / Feasible combinations without forced traps. |
| 故事 / Story | 委托、圆门、援助结果、返程、晚宴均可触发；每段暂停/跳过/恢复到合法节点。 / Complete narrative with legal skip and resume. |
| 章节与存档 / Campaign | 5-2 后解锁 5-3、正式入口、共享菜单、退出与恢复、失败存档提示、旧关卡记录保留。 / Unlock, UI, persistence and legacy behavior. |
| 美术 / Art | 手机比例、脚底和手部、连贯步态、地形接缝、不同光照下落点、烟火密度与追兵可读性。 / Actual-scale visual and motion QA. |
| 编辑器 / Authoring | 两类主题与约定火焰组件的放置、属性、撤销重做、往返数据、共享 Dart 试玩；旧地图不变。 / Verified authoring and round-trips. |

未来实现时从仓库根目录运行以下现有命令；它们不是本指南创建时的测试结果。使用仓库 wrapper 和实际准备好的 SDK/Node 环境变量。

Future implementation commands, not results of this documentation-only task:

```sh
bash scripts/node-tool.sh npm run check
bash scripts/node-tool.sh npm run test:desktop-playtest --workspace @journalocracy/web
bash scripts/flutter-tool.sh analyze --no-pub
bash scripts/flutter-tool.sh test --no-pub
python3 scripts/glowworm/verify-legacy.py
bash scripts/flutter-tool.sh build ios --profile --no-pub --target lib/main.dart
```

新增 5-3 必须有自己的资产/地图一致性检查、实际路线和新机制测试；上述旧测试不会自动证明新关卡成立。追加章节会改变清单数量，应明确保护全部旧条目并解释新增项，不能关闭 legacy 检查。先专项后全套，通过后只因新变化、失败或未解决问题而重跑。

Add stage-specific generation and traversal checks. Explain the intended campaign addition while preserving legacy entries. Use focused checks, then relevant full suites; do not inherit prior test counts as evidence.

### 13.2 用户真机验收 / User device pass

优先交付 iPhone 完整关卡，之后按项目发布范围单独验证 Android。交付说明包含版本、入口、是否影响当前续玩、已知限制与重点观察项。用户测试至少围绕以下体验给出反馈：

Deliver a complete iPhone build first, with Android verification separately scoped. State version, entry, resume effects and known limitations.

1. 霍比屯、魔多和晚宴是否一眼不同，却仍是同一水粉绘本画风；主角及 NPC 是否始终同一套服装与比例。 / Distinct environments with coherent style and actors.
2. 火焰是否能提前看懂，跳过、等待与恢复是否公平，是否存在看不见的伤害。 / Readable, fair fire behavior.
3. 咕噜是否真正跑跳追赶；间距、视野、速度、失败成本是否合理，是否出现强制停下却必被抓住的情况。 / Credible and fair pursuit.
4. 巫师委托、Frodo/Sam 的帮助结果、圆门转场和晚宴是否完整自然；走路、接物、入席是否穿模或闪烁。 / Coherent story and choreography.
5. 暂停、后台、锁屏、保存退出、重新启动、检查点重试、整关重开与演出跳过是否正确。 / Reliable lifecycle and recovery.
6. 最多火焰/烟尘、咕噜追逐和晚宴多人同屏时是否卡顿；声音与传感器是否互相干扰。 / Sustained device performance and audio/input behavior.

60 FPS 可作为制作目标，不是既有事实。记录实际设备、系统、构建类型、帧时间与长时间运行表现；纹理解码估算不等于进程内存，自动化合成输入不等于传感器验收。用户反馈按“现象 → 复现 → 原因或假设 → 修改 → 回归 → 用户复测”处理，保持已经满意的部分稳定。

Treat 60 FPS as a target, measure the device and distinguish estimates from observations. Resolve feedback with scoped fixes and retests while preserving accepted work.

### 13.3 完成清单 / Definition of done

- [ ] 用户选定主要场景、主角、巫师、同伴、Gollum 与晚宴方向，正式资产与母版一致。 / Concepts selected and production consistent.
- [ ] 布景 → 求助 → 圆门 → 魔多 → 援助 → 追逐 → 返回 → 晚宴全部可体验。 / Complete narrative journey.
- [ ] 火焰与咕噜追逐具有真实规则、动作、可读预警和公平恢复；其他机制正确复用。 / Functional, readable and fair new mechanics.
- [ ] 正式第 5 章入口、5-2 后解锁、共享 UI、存档与一次性结算通过检查。 / Campaign integration and persistence verified.
- [ ] 地形连续、落点清楚、动作/服装一致，无已知阻断性穿模、闪烁或资源加载故障。 / Visual and technical blockers resolved.
- [ ] 约定的 Web 横版主题与火焰复用完成，官方演出边界明确。 / Agreed authoring support verified.
- [ ] 适用自动检查与旧关卡回归通过，实际命令、结果和未验证项目有记录。 / Honest automated and compatibility evidence.
- [ ] 用户完成真机测试，问题已修复复测或明确接受，最终 evidence 精简且可追溯。 / User acceptance and concise final evidence.

## 14. 需求追踪与参考 / Traceability and references

| 用户要求 / User request | 对应设计 / Coverage |
| --- | --- |
| 起初位于新西兰电影布景 / Film-set opening | R01、K01、白昼地理与结尾重访。 / Opening, concept and return geography. |
| 类似甘道夫的灰袍巫师求助 / Wizard request | N01/S01、第 8.1 节与固定关键台词。 / Wizard concept, staging and exact request. |
| Frodo 和 Sam 需要帮助 / Help the companions | R04、第 3.1 与 8.3 节；具体援助方式为建议。 / Visible aid with a proposed action. |
| 通过圆门进入魔多 / Enter Mordor through the door | K02、第 8.2 节与安全转区。 / Matched portal staging. |
| 火焰喷发 / Erupting flames | R02/R05、H01、第 6 节。 / Teaching, combination and full contract. |
| 咕噜追赶 / Gollum pursuit | R03 预告、R05 主机制、H02、第 7 节。 / Introduction, pursuit and lifecycle. |
| 其余沿用旧机制、适配资产 / Reuse with themed assets | 第 5、10、11 节。 / Reuse, art and authoring. |
| 回到霍比屯，有晚宴 / Return and feast | R06/R07、K06/S02、第 8.4 节。 / Return and staged finale. |
| 三步制作 / Three steps | 第 1.2、4、12、13 节。 / Selection, full production and user iteration. |

参考来源：

- [通用主题制作指南](THEME_LEVEL_GUIDE.md)：流程、共享美术、输入、复用和证据边界；后续已实现能力以当前代码和 ADR 为准。
- [5-1 指南](SWAYBOUND_CHAPTER_5_LEVEL_1_GUIDE.md)与[已选风格](../art/glowworm-cavern/p1/STYLE_BIBLE_v1.md)：水粉媒介、旅者身份、危险可读性和剧情交接。
- [5-2 指南](SWAYBOUND_CHAPTER_5_LEVEL_2_GUIDE.md)、[当前资产说明](../art/alpine-ascent/production/README.md)、[山体制作说明](../art/alpine-ascent/painted-edges-v1/README.md)、[最终 evidence](evidence/2026-09-30-alpine-final/README.md)：最终美术、共享 UI、动画、资产与用户验收经验。
- [领域术语](../CONTEXT.md)、[Mobile README](../apps/mobile/README.md)、[Web README](../apps/web/README.md)：当前术语、运行入口和工程边界。
- [Hobbiton 官方介绍](https://www.hobbitontours.com/)：真实电影布景的地点与景观参考；不作为本关虚构门户、魔多冒险或机制的事实依据。

**本指南的证据边界 / Evidence boundary:** 上述正文保留原始制作要求。2026-10-01 的实现和检查结果以 [implementation handoff](SWAYBOUND_CHAPTER_5_LEVEL_3_IMPLEMENTATION.md) 为准；用户真机验收仍未完成。 / The body preserves the original brief. The implementation handoff records delivered behavior and checks; user/device acceptance remains pending.

## 15. Confirmed production amendments — 2026-10-01

The user selected C01-C and authorized full production. The traveller starts without a cloak. Before entering the round door, Gandalf magically grants the selected sage cloak; animate the transformation and hold a front-facing cloak reveal. After the return feast, Gandalf gives a magic gouache paintbrush; present the cloaked traveller from the front again. Gollum must be approximately the traveller’s scale. Preserve shared movement, input, mechanisms, paper menus and campaign storage. Report existing 5-1/5-2 reuse without an unrelated rewrite. Make a small number of local commits only at checked milestones; do not push to main, open a PR or merge.


## 16. Production handoff

Step two is implemented on the current feature branch. See [implementation and checks](SWAYBOUND_CHAPTER_5_LEVEL_3_IMPLEMENTATION.md) and the requested [5-1/5-2 reuse audit](SWAYBOUND_CHAPTER_5_REUSE_REPORT.md). Historical proposals and unchecked user-acceptance items above are not claims that step three has been accepted.
