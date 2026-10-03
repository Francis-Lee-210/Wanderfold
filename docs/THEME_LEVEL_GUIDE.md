# Swaybound 后续主题关卡制作指南 / Theme Level Production Guide

适用范围：第五章 5-2、5-3 及后续不同主题的正式关卡。 / Scope: Chapter 5 stages 5-2, 5-3 and later themed official stages.

版本：v1 · 2026-09-29。状态：可复用的制作流程；尚未选定或开始实现任何新关卡。 / Version: v1. This is a reusable workflow, not an implemented or approved new stage.

本指南参考 [5-1 制作指南](SWAYBOUND_CHAPTER_5_LEVEL_1_GUIDE.md)、[制作记录](GLOWWORM_PRODUCTION_WORKLOG.md)和用户最新确认的流程。继承 5-1 的水粉绘本美术体系与开发经验；每关重新设计主题、角色适配、路线和机制组合。5-1 的实现或自动测试通过，不等于整关真机最终验收。

This guide carries forward 5-1's gouache art language and production lessons. Each new stage receives its own theme, character adaptation, route and mechanic design. Prior implementation or automated checks do not establish final device acceptance.

## 1. 固定流程与协作方式 / Workflow and responsibilities

**需求整理 → 参考美术 → 用户选图 → 连续制作完整关卡 → 用户真机测试 → 反馈修订 → 最终验收。**

**Brief → visual references → user selection → complete playable stage → user device testing → revisions → acceptance.**

| 阶段 / Phase | 执行内容 / Work | 用户参与 / User involvement | 交付结果 / Output |
| --- | --- | --- | --- |
| P0 需求基线 / Brief | 整理主题、必须实现的设计、候选机制和未决项。 / Capture theme, required ideas, candidate mechanics and open decisions. | 提供设想；只补充会影响核心体验的缺失信息。 / Supply ideas and resolve material gaps. | 单关设计指南初稿。 / Stage-specific brief. |
| P1 美术探索 / Art exploration | 制作场景、角色、地形与机关参考图，并提供可比较版本。 / Produce comparable environment, character, terrain and mechanism concepts. | 选择图稿，提出修改，确认本关美术基线。 / Select and approve references. | 已选母版、角色方向、风格规范、选择记录。 / Approved masters, character direction and selection record. |
| P2 完整制作 / Full production | 根据已选美术和设计需求，连续完成正式资产、机制、地图、UI、音频、存档及自动检查。 / Build assets, gameplay, route, UI, audio, persistence and automated checks. | 无须逐个批准普通实现步骤；重大设计取舍才补充决定。 / No routine implementation approvals; resolve major design trade-offs. | 可从正式入口完整通关的测试版本。 / Complete stage through the normal app entry. |
| P3 真机迭代 / Device iteration | 交付版本与检查清单，按用户反馈定位、修复并回归。 / Deliver a build and checklist, then fix and retest feedback. | 试玩整关，反馈可读性、手感、美术、节奏和故障。 / Test the whole experience and report issues. | 修订版本、问题记录、复测证据。 / Revisions and retest evidence. |
| P4 验收归档 / Acceptance | 核对约定目标、未决问题和平台证据，整理文档与素材。 / Reconcile goals, issues and platform evidence. | 明确确认接受的版本与范围。 / Accept a specific version and scope. | 可追溯的完成状态。 / Traceable completion record. |

用户选完美术、设计需求已明确后，按本流程直接进入 P2，不再反复询问“是否开始制作”。5-1 原有的独立 P2 技术原型、P3–P9 实现阶段，在这里合并为完整制作中的内部步骤。高风险机制仍先做最小验证，但不把每个原型都变成必须等待用户验收的关口。

After art selection and a sufficiently clear brief, proceed directly through production. The separate prototype and implementation phases in 5-1 become internal production steps. Validate risky mechanisms early without requiring user approval for each prototype.

只在缺少必要设计决定、需要改变已选角色身份或核心玩法、或出现确实无法独立验证的硬件问题时提问。继续推进不依赖该答案的工作；不得悄悄删掉已确认需求或换成未选美术。自动测试不能替代用户的审美与真机体验判断。

Ask only for missing material decisions, changes to approved identity/core play, or hardware observations that cannot be obtained independently. Continue independent work and record unresolved items rather than silently reducing scope. Automated checks do not replace aesthetic or device acceptance.

## 2. 哪些继承，哪些重新设计 / Shared and stage-specific decisions

| 继承 / Keep consistent | 根据主题重新设计 / Adapt per theme |
| --- | --- |
| 水粉绘本的媒介、笔触、材质表达、侧视规则和画面层次。 / Gouache medium, brush language, materials, side-on play and depth hierarchy. | 主色板、气候、地貌、植被、建筑、光源和音景。 / Palette, climate, landscape, structures, light and soundscape. |
| 已确认主角的身份辨识及小尺寸可读性。 / Recognisable hero identity and small-scale readability. | 服装、装备、局部配色及本主题专用姿势。 / Costume, equipment, accents and theme-specific poses. |
| 稳定的移动、Ground Jump、Coyote Time、Jump Buffer 和输入生命周期。 / Existing movement and input semantics. | 旧机制的主题包装、组合方式与确有价值的新规则。 / Reskins, encounter combinations and justified new rules. |
| 原首页、章节选择、设置、HUD、提示和暂停菜单。 / Existing app shell, HUD, hints and menus. | 本关介绍、教学提示、检查点造型和完成演出。 / Stage briefing, teaching, checkpoint art and finale. |
| 版本化数据、可恢复进度、资产来源与验证规则。 / Versioned data, recovery, provenance and verification. | 区域数量、路线长度、难度、检查点位置和结尾形式。 / Region count, route length, difficulty, checkpoint placement and ending. |

不默认复制萤火虫洞的洞穴、头灯、丝线、船、NPC 或观景航程；不固定四个分区、六个检查点、12–15 分钟时长或 105 秒结尾。它们属于 5-1 的具体设计。新关卡的长度由有效玩法和实测节奏决定。

The cave, headlamp, threads, ferry, four regions, six checkpoints and historical timing targets belong to 5-1. They are not mandatory features of later stages. Meaningful play and measured pacing determine length.

**2026-09-29 编辑器范围修订：** Web 主要服务普通横版关卡。主题复用的是岩石材质、石板、坡面、雪景桥、雪景光桥等横版素材与机制，不要求复用官方关卡的整座山体或纵向构图。5-2 山体改为官方专用水粉美术；编辑器选择雪山主题不会自动生成山峰。原有地图与组件合同保留兼容。

**Editor scope amendment:** Web primarily serves ordinary horizontal stages. Reuse materials, stone slabs, slopes and snowy bridges/prism bridges rather than whole official mountains or vertical composition. Stage 5-2 owns bespoke gouache mountain scenery; choosing an alpine theme does not generate mountains. Preserve existing maps and component contracts.

**2026-10-03 普通地图编辑器修订：** 上述“仅横版”编辑器范围已由用户的新计划替代。
洞穴、雪山、圆门按各自正式关卡实际使用情况限制新增组件，同主题场景共用白名单；
纸剧场保留入口，本次暂缓改造，5-3 旅行场景继续暂缓。新雪山普通地图采用独立的
装饰拼接远景，宽 32 格、高 12–512 格；平台、岩壁与碰撞由作者独立编辑。官方整幅
山体、地下河航行、营地、日出、追逐和宴会流程不进入素材栏。组员清单的删除、退役
建议仅是来源材料，不作为本次自动删除指令。

**Ordinary-map amendment:** The approved editor plan supersedes the earlier
horizontal-only authoring restriction. Cave, Alpine and Round Door use their
reviewed scene-wide unions. Ordinary Alpine modules are decorative and distinct
from official mountains; authors control all collision. Imports/legacy sizes
remain compatible until explicit background adoption. See [V2 authoring policy](SWAYBOUND_LEVEL_V2.md#theme-authoring-and-execution-profiles)
and [ADR 0004](adr/0004-alpine-ascent-and-reusable-themes.md).

早期 MVP 文档中的“美术 TBD”、V1-only 和早期功能排除是历史范围，不用于否定已获授权的后续 V2 关卡。新制作仍遵循当前贡献规范、领域术语、已接受 ADR 和适用应用 README；若有冲突，明确指出。

Historical MVP placeholders do not override the approved later V2 work. Continue to follow current repository rules, domain terms, accepted ADRs and application documentation, surfacing any conflict.

## 3. P0：每关先填写的设计卡 / Stage brief

在 `docs/SWAYBOUND_CHAPTER_5_LEVEL_<n>_GUIDE.md` 建立单关指南；本文件保留通用流程。以下是待填写模板，不是已经批准的 5-2 或 5-3 设计。未回答项标为“待定”，建议标为“候选”，不能写成用户决定。

Create a stage-specific guide using the template below. Unknowns remain TBD and suggestions remain candidates until adopted.

```text
关卡编号 / Stage number:
稳定内容 ID / Stable content ID:
暂定标题与 theme ID / Working title and theme ID:
主题灵感 / Inspiration:
核心情绪与记忆点 / Emotional arc and signature moment:
用户必须实现的设计 / Required user ideas:
角色调整范围 / Character adaptation:
希望复用的旧机制 / Reused mechanics:
候选新机制及玩家的新决策 / Proposed new mechanic and player decision:
大致难度、目标时长与测试设备 / Difficulty, timing target and devices:
路线与可选内容 / Main route and optional content:
是否需要 NPC、载具、演出 / NPC, transport and scenic needs:
明确不包含的内容 / Exclusions:
未决问题、假设和风险 / Open decisions, assumptions and risks:
```

执行者补齐一页路线草案和机制复用清单，用简短说明将用户要求映射到具体场景。只追问阻碍选图或制作的关键缺口，不要求用户先自行写完整策划案。时长与性能数值先作为目标，测试后记录实测值。

Turn the user's ideas into a route outline and reuse inventory. Ask only about gaps that block art selection or implementation; the user need not author a complete design document. Treat unmeasured timing/performance numbers as targets.

## 4. P1：参考美术与选型 / Concepts and selection

### 4.1 首批交付 / First concept batch

下列数量是控制探索规模的建议，可按主题增减；不是每关的硬性资产数。先做足以选择方向的图，不在角色选定前生成整套动画。

The following is a recommended starting batch, not a fixed asset quota. Establish direction before producing a full animation set.

| 编号 / ID | 参考图 / Concept | 选型要回答的问题 / Selection purpose |
| --- | --- | --- |
| K01 | 入口与初见主题。 / Arrival and first view. | 是否一眼区别于 5-1，同时属于同一画风？ / Distinct theme within the same style? |
| K02 | 核心挑战的实际侧视构图。 / Side-on signature challenge. | 能否看懂角色、路面、危险和可交互物？ / Readable player, route, hazards and interactions? |
| K03 | 高潮或结尾场景。 / Climax or ending. | 是否有值得到达的景观与情绪变化？ / A meaningful visual/emotional payoff? |
| C01-A / B | 同一主角的两种主题适配方向，条件相同。 / Two adaptations of the same hero under equal conditions. | 哪套服装、装备和剪影适合主题？ / Which adaptation fits? |
| T01 | 平地、上坡、下坡、坑缘、平台及内部材质示意。 / Terrain and material study. | 是否能拼成一个连续场景？ / Can these form continuous terrain? |
| H01 | 主要旧/新机关和陷阱，展示关键状态。 / Mechanisms and hazards with important states. | 外观能否解释行为和危险？ / Does appearance communicate behaviour? |
| N01 / V01（按需 / optional） | NPC、载具及主角相对比例。 / NPC/transport and relative scale. | 站位、接触点与使用动作是否可信？ / Credible contact, scale and use? |

可以先对最不确定的关键画面提供 A/B，再按选中方向统一剩余图；不要为每张图无目的地生成大量版本。角色比较必须使用同一姿态、视角、画面占比和光照，并附实际手机比例的小尺寸预览。

Offer alternatives where direction is uncertain, then propagate the selected language. Compare character variants in matching poses, scale and lighting, including phone-scale previews.

### 4.2 交付与确认 / Delivery and approval

- 提供可直接打开的图册或文件链接，标清 ID、版本、用途和候选差异。网页图册须实际检查可访问性，同时保留本地图片入口。 / Supply working gallery/file links with IDs, versions and meaningful differences; retain local image access.
- 保存选择表：项目、选中版本、修改意见、确认日期。未选、被否决和被替代版本标记清楚。 / Record selected versions, requested changes and approval dates; distinguish rejected/superseded work.
- 冻结 `STYLE_BIBLE.md` 与 `SELECTION.md`，明确风格、角色、色板、材质和比例参考。 / Record approved style, character, palette, materials and proportions.
- 选择表示认可方向，不是逐像素验收，也不表示概念图可以直接切成游戏素材。 / Direction approval is neither pixel-level acceptance nor production-asset approval.
- 用户确认后连续推进完整制作；后续小幅对齐、切图和同风格补帧由执行者处理。身份、画风或核心玩法的实质改变才回到用户选择。 / Proceed after selection; routine production refinements need no new approval, while identity/style/core-play changes do.

## 5. 系列美术与角色适配 / Series art and character adaptation

### 5.1 跨主题固定的视觉语言 / Shared visual language

二维侧视手绘水粉绘本：不透明水粉大色块、克制水彩晕染、细微纸张颗粒、自然手绘边缘。没有粗黑漫画描边、照片贴图感、光滑塑料 3D 或整屏霓虹。岩石、布、木等材料通过色块和笔触区分；背景越远越概括、对比越低，角色与可玩地表清楚。

Cinematic side-on 2D gouache storybook: opaque broad shapes, restrained watercolour bleeding, fine paper grain and handmade edges. Avoid heavy outlines, photographic texture, glossy plastic 3D and full-screen neon. Distinguish materials through painted shapes, keeping distant layers quieter than the player and playable surface.

可玩平面严格侧视；背景允许纵深。装饰不盖住落脚点、陷阱尖端、机关接点和角色。纹理笔触要在实际游戏缩放后仍属于同一尺度，不因素材分辨率不同显得一件粗糙、一件精细。

Keep traversal side-on while backgrounds recede. Preserve visible landings, hazard tips and interaction contacts. Match perceived brush scale at runtime, not merely source resolution.

每个主题另设背景、可玩地形、角色、危险、交互提示与局部高光的色彩角色。无需沿用 5-1 的全部绿/蓝配色；统一的是材质语言、明暗层级和交互可读性。亮场、暗场均做手机比例检查。

Assign palette roles per theme rather than copying the cave's greens and blues. Preserve material language, value hierarchy and interaction readability in both bright and dark scenes.

### 5.2 主角变化范围 / Hero variation

默认仍是玩家认识的旅者。将已确认角色作为身份参考，按主题调整服装、鞋帽、装备、局部颜色与必要动作。例如保暖层、防雨罩或攀行工具只是候选，不预先决定下一关主题。更换装备不能自动赋予新能力，能力必须写进玩法设计。

Keep the recognisable traveller by default, adapting costume, equipment, accents and required poses. Equipment does not imply new gameplay abilities unless the design specifies them.

- 每关记录“保留的身份特征”和“允许变化的部分”；若需要全新主角，明确作为选图决策。 / Record identity invariants and permitted changes; a new protagonist requires an explicit choice.
- 优先复用适配的已选帧；需要重绘时以同一母版制作，核对体积、头身比、左右朝向和脚底锚点。 / Reuse suitable approved poses; redraw against one reference and verify volume, proportions, facing and foot anchors.
- 步态按接触、下沉、通过、抬升等连续姿势检查，不靠盲目增加独立生成帧数解决顿挫。先做少量连续动作小样，再补真正缺少的过渡。 / Check a coherent gait cycle; add only useful transitions after reviewing a small motion sample.
- 新帧不能让角色在行走、滑铲、跳跃间忽大忽小。脚底、肩颈、持物点及载具站位分别定义。 / Keep scale consistent across movement states and define feet, neck, hand and transport anchors.
- 普通 Ground Jump 不插入强制落地帧；沿用现行规则，仅滑铲接跳跃使用已定义的短落地表现。若新关卡确需改规则，限于明确的新设计并验证输入响应。 / Preserve current jump presentation: only slide-origin jumps use the special landing pose unless a new scoped design changes this.
- 实际动画预览通过后再批量导出；记录纹理尺寸、帧数、加载范围和内存估算。5-1 的旧步态仍有体验反馈，不能当作“已证明丝滑”的标准。 / Review actual playback and texture cost; 5-1's retained gait is not certified as perfectly smooth.

### 5.3 通用生成提示词 / Reusable prompt

生成时实际附上已选参考图，并标明分别用于风格、角色身份还是构图。不要只写不存在的参考文件名。以下占位符必须替换；提示词本身不保证风格一致，仍需筛选和返工。

Attach the actual approved references and state their roles. Replace placeholders; prompt consistency does not remove the need for visual review.

```text
Create {{asset / scene}} for Swaybound Chapter 5, Stage {{n}}, theme {{theme}}.
Style reference: {{approved style image ID/version}}.
Character identity reference: {{approved hero image ID/version, if relevant}}.
Composition reference: {{reference or explicit new composition}}.
Use cinematic side-on 2D gouache storybook art, broad opaque painted shapes,
restrained watercolour bleeding, fine paper grain and handmade edges.
Match the approved brush scale, material rendering and visual hierarchy.
Theme palette and lighting: {{palette roles, light sources and value ranges}}.
Preserve these identity features: {{invariants}}.
Allowed theme adaptations: {{costume, equipment, accents, poses}}.
Gameplay purpose and visible state: {{what the player must understand}}.
Camera, dimensions and anchors: {{side view, scale, feet/surface/hinge points}}.
Output: {{concept / production asset / animation poses / layered background}}.
Background and layers: {{opaque scene or actual transparent asset; separated layers}}.
Join requirements, if terrain: {{matching endpoints, scale and repeat boundaries}}.
Do not invent extra abilities, characters, mechanisms, text, UI or watermarks.
Avoid photographic textures, glossy 3D, pixel art, heavy black outlines,
uncontrolled bloom, hidden hazards and inconsistent character proportions.
```

中文使用顺序：指定关卡与主题 → 附已选母版 → 写本主题配色与光源 → 固定角色身份 → 列允许调整项 → 说明玩法用途、锚点、透明与拼接要求。概念图允许完整背景；正式精灵的透明通道必须检查，背景长图必须核对比例和拼接。

## 6. 主题驱动的关卡设计 / Theme-driven level design

### 6.1 先确定这一关独有的体验 / Define the signature experience

把“这个主题为什么值得做成一关”写成一句话，再据此选择机制。建议先围绕一个核心新意，搭配少量旧机制；这是控制复杂度的起点，不是强制限制。新意可以来自空间布局、机制组合、环境变化或新机制，不要求每关发明一套全新传感器玩法。

State why this theme deserves its own stage. Start with one clear signature idea and a manageable set of established mechanics; novelty may come from layout, combinations or environmental change rather than new hardware input.

| 复用方式 / Approach | 说明 / Meaning | 必须检查 / Check |
| --- | --- | --- |
| 旧机制换主题外观 / Reskin | 行为不变，按主题重做形体和材质。 / Keep behaviour, adapt appearance. | 激活区、碰撞、动作方向与提示仍一致。 / Preserve input, collision and cue meaning. |
| 旧机制重新组合 / Recombine | 改变前后顺序、地形条件和观察信息。 / Change sequence, terrain or information. | 组合确实产生新的玩家决策，不只是同时堆放。 / Create a meaningful decision, not clutter. |
| 参数化变化 / Parameter variant | 在既有支持范围内改变距离、时序或路径。 / Use supported distance/timing/path variation. | 不修改旧组件版本的含义或原有关卡默认值。 / Preserve old semantics and defaults. |
| 新机制 / New mechanic | 引入旧组件表达不了的新规则。 / Introduce a genuinely new rule. | 定义状态、输入、失败、恢复、编辑与验证合同。 / Specify state, input, failure, recovery and authoring. |

### 6.2 每个遭遇段都要有作用 / Purposeful encounters

按“安全看见 → 单独尝试 → 与旧能力组合 → 有变化的挑战 → 适量休息或景观奖励”组织路线。不是每段都必须严格套五步，但新规则不能第一次出现就要求盲跳或必死试错。

Introduce, practise, combine and vary a rule, with purposeful rests or scenic rewards. Do not demand unseen rules at lethal proximity.

- 缩短无选择、无变化的安全平地；保留教学、起跳、落地、校准和恢复必需的安全空间。 / Remove empty padding while preserving necessary safe space.
- 陷阱必须能提前辨认、有可执行的躲避方法，落点与碰撞轮廓一致；不以密集堆尖刺代替设计。 / Make hazards readable and avoidable with honest landing geometry.
- 地形高度、视野、声音和环境物参与编排。复用桥应跨越真正需要解决的障碍，并有清晰激活和通过理由。 / Give mechanisms a genuine traversal purpose.
- 地形和装饰保持空间连接：树根连树、岩拱连洞顶、悬挂物有挂点、岸线接水，避免无意悬空。 / Connect environmental forms credibly.
- 同类素材用少量轮廓、大小、朝向和疏密变化组合；保持比例，固定世界坐标，避免镜头移动时随机重排。 / Use bounded, stable variation rather than repeated identical placements or camera-time randomisation.
- 结尾根据主题选择；如有观景段，必须持续有景观或动作变化，支持合理的暂停、恢复及跳过流程。 / Design a theme-appropriate ending; scenic segments need progression and usable controls.
- 检查点按失败成本和新挑战安排，恢复位置安全；不固定数量，不把检查点直接放在危险边缘。 / Place safe checkpoints according to challenge and recovery cost.

### 6.3 新机制卡 / Mechanic contract template

```text
名称与目的 / Name and player decision:
复用来源或新增理由 / Existing source or reason for new behaviour:
可见预告与教学 / Visual cue and teaching:
几何、碰撞与可站立面 / Geometry, collision and support:
激活条件、输入来源和所有权 / Activation, input source and ownership:
状态与转换、锁定或计时规则 / States, transitions, latch/timer:
成功反馈与失败条件 / Success feedback and failure:
暂停、死亡、离区与检查点恢复 / Lifecycle and checkpoint recovery:
Web 放置、参数范围与等效作者输入 / Authoring and equivalent input:
正式素材状态与锚点 / Art states and anchors:
专项测试、真机观察与性能风险 / Tests, device observations and cost:
```

## 7. P2：选图后的完整制作顺序 / Full production after selection

以下步骤由执行者连续完成；每步有可检查的产物，不默认要求用户逐项签字。若新机制技术验证失败，先尝试保持设计意图的修复，只有实质改变需求才提出具体备选方案。

Complete these steps continuously, with reviewable outputs and internal checks. Resolve technical problems within the approved design before proposing a material scope change.

| 顺序 / Step | 制作工作 / Work | 内部完成检查 / Internal completion check |
| --- | --- | --- |
| 1 基线与合同 / Baseline | 检查当前代码、适用技能、贡献规范、ADR、旧关卡与存档；确定 ID、文件、素材包和关卡入口。 / Inspect current architecture and compatibility; define identities and entry points. | 记录复用来源、变更范围与旧行为基线。 / Document reuse and protected behaviour. |
| 2 代表性场景与风险验证 / Representative slice | 做一小段实际地形、角色、主题机关与必要输入；先验证关键几何、锚点、声音/运动输入和加载。 / Validate a small real scene and risky inputs. | 可见图像与真实碰撞、状态一致，早发现不可行组合。 / Prove the critical interaction without a separate user gate. |
| 3 正式美术 / Production art | 依据已选图生成或复用背景、地形、角色、机关、陷阱、NPC/载具等实际需要的素材。 / Produce the assets needed by the actual route. | 透明、缩放、拼接、锚点、状态、动画、层级与来源检查。 / Validate production properties and provenance. |
| 4 机制与地图 / Mechanics and route | 完成所需组件，搭建全路线，安排教学、组合、检查点、转区和终点。 / Implement mechanisms and assemble the entire route. | 合成路线可达，失败/恢复可测，没有临时占位断路。 / Traversal and recovery work through the whole stage. |
| 5 整关接入 / Integration | 接入原首页/章节/UI/设置、音景、保存恢复、关卡介绍和完成流程。 / Integrate the normal shell, audio, persistence and completion. | 正式入口可开始、暂停、退出、续玩和完成。 / The normal entry supports the complete lifecycle. |
| 6 复用与编辑 / Reuse and authoring | 按涉及范围更新共享合同、主题配置、Web 素材显示、组件参数和作者试玩。 / Integrate shared data and supported authoring paths. | 组件与素材能力边界清楚，不把官方专用编排宣称为公开编辑器功能。 / Verify actual capabilities without overstating support. |
| 7 全关检查与交付 / Verification and handoff | 修复自动检查和可复现故障，检查真实渲染，构建正常入口测试版。 / Complete regression and visual checks, then build. | 交付整关、已知问题、准确命令结果和重点真机清单。 / Deliver a complete build and honest evidence. |

当前 5-1 的 `SectionedRun`、分区标识和清单验证包含洞穴专用规则，不是假定任意 theme 可直接套用的通用框架。5-2/5-3 先确认能否使用普通 V2 单图；需要多分区时，提取明确的共享能力、配置和验证，避免复制整套洞穴运行时后只改名字。

The current 5-1 composition has cave-specific region and validation rules. Prefer an ordinary V2 map when sufficient. If a later stage needs sections, generalise the necessary configuration and lifecycle deliberately instead of cloning the entire cave runtime.

[ADR 0001](adr/0001-use-deterministic-kinematic-player-movement.md) 的确定性、固定步长 Dart 逻辑继续作为运动权威。表现层读取状态，主题图片不定义碰撞；不添加第二套 TypeScript 物理。单纯新增关卡不应引入无必要的框架、状态库或数据服务。

Keep the deterministic Dart simulation authoritative. Presentation reads state; painted pixels do not define collision. A themed stage does not justify a second physics system or unnecessary dependencies.

## 8. 正式资产、目录与记录 / Production assets and records

下面是新关卡的推荐目录，`<theme-slug>`、`<stage-slug>` 和 `<n>` 都是占位符，开始制作时才确定。不覆盖 `art/glowworm-cavern/` 的已选图或旧关卡资源。

This is a proposed convention. Resolve placeholders at kickoff and retain existing packs.

```text
docs/THEME_LEVEL_GUIDE.md                      # 本通用指南 / shared workflow
docs/SWAYBOUND_CHAPTER_5_LEVEL_<n>_GUIDE.md      # 单关需求、地图、参数、状态
art/<theme-slug>/
  p1/
    images/                                   # 概念原图 / concept originals
    prompts/                                  # 原始请求 / exact requests
    STYLE_BIBLE.md                             # 本主题风格与角色适配
    SELECTION.md                              # 用户选图 / user selections
  production/
    masters/                                  # 正式原始输出 / original outputs
    prompts/
    manifest.json                             # 身份、尺寸、锚点、来源与导出
    README.md
apps/mobile/assets/art/<theme-slug>/           # 生成的运行时导出
apps/web/public/art/<theme-slug>/              # 同源 Web 导出
docs/evidence/<date>-<stage-slug>/              # 检查、截图、真机反馈
```

素材清单至少记录：语义 ID、版本、用途/状态、像素尺寸、逻辑尺寸、来源矩形、脚底/表面/铰链等锚点、透明和发光分层、参考图角色、生成工具与已知模型、日期、完整提示词、原始输出、后处理、来源许可、选用状态、使用区域及校验信息。工具没有报告的模型信息写“未提供”，不猜测。

Record semantic IDs, versions, states, pixel/logical dimensions, source rectangles, anchors, alpha/emission layers, reference roles, known tool/model, date, exact prompts, original output, processing, provenance, approval, usage and validation. Do not invent unavailable generator metadata.

原图、候选图和运行时导出分开。构建脚本可重复生成两端所需资源，并提供只检查不改文件的模式。旧资源按实际使用保留；被否决图不加载到运行时。新关卡不自动加载所有历史主题贴图。

Separate masters, candidates and exports. Make exports reproducible with a read-only verification mode. Keep rejected art out of runtime loading and load only the themes a run needs.

角色/NPC、载具、手持物和前景遮挡分别定义接触关系；若源帧已经包含道具，不再重复绘制第二份。船舷等前景应遮住正确身体部分，但不吞掉应该位于外侧的工具。根部、岸脚、水线和接地阴影在实际场景中检查。

Specify contact and layering for characters, vehicles and tools. Avoid duplicated props, hidden external tools, floating roots or arbitrary waterline cuts; inspect them in the real composition.

## 9. Terrain 与 Web 主题复用 / Terrain and Web theme reuse

采用用户提出的简单模型：**选择一个主题 → 显示该主题的 terrain 和可用陷阱 → 放置、调参数、试玩。** 单图/分区使用一个主题；主题内部可有少量相关地形预设，例如同一旅程的草地和岩石。第一版不要求跨多个无关素材包任意混搭。

Use one theme per map/region with a matching terrain/hazard palette. Related terrain presets may coexist within a pack; arbitrary cross-pack mixing is not required initially.

| 层 / Layer | 保存的内容 / Responsibility | 不应该负责 / Exclusion |
| --- | --- | --- |
| 地形几何 / Geometry | 平地、坡面、平台、尺寸和位置。 / Shapes, size and position. | 不由一张背景插画猜碰撞。 / No collision inferred from an illustration. |
| 机制 / Behaviour | 移动、支持、伤害、输入与状态。 / Movement, support, hazards and state. | 不因换皮静默改变规则。 / No silent behaviour changes from a skin. |
| 主题 / Presentation | 表面、内部填充、端点、锚点、材质和可用组件清单。 / Surfaces, fill, anchors, material and palette capabilities. | 不嵌入任意脚本或远程资源地址。 / No arbitrary scripts or asset URLs. |

地形制作要求：

1. 平地、上坡、下坡具有独立表面定义；统一逻辑比例与接缝锚点，不能把整块平地岩壁旋转拉伸冒充坡道。 / Define independent flat/up/down surfaces at a common scale.
2. 相连实心区域共用填充与世界纹理坐标；只绘制真正暴露的边，隐藏坡底草带和内部接缝。 / Share connected fill and world texture phase; suppress buried edges.
3. 空洞、浮空平台和单向平台保持真实形状，不把下方空气填成岩石。 / Preserve holes and finite platform geometry.
4. 纹理与装饰跟随世界，背景保留比例；地形不能随镜头产生横向闪烁或重新随机铺设。 / Keep stable world placement and proportional scenery.
5. 把地形布局缓存、视野裁剪和资源释放纳入实现；验证移动中效果，而不只看静态拼图。 / Cache and cull deliberately, then inspect motion.

**现状边界：** [主题地形方案](SWAYBOUND_TERRAIN_THEMES.md)已记录 5-1 的共享 `terrainThemes` 配置与三端绘制基础；主题选择 UI、通用预设持久化和公开支持尚未完成。现有 Web 的头灯推断只属于过渡适配，新主题应显式注册、保存和读取主题/地形预设，不能继续靠“有没有头灯”决定外观。

**Current boundary:** Shared 5-1 terrain metadata/rendering exists, but the selector, general preset persistence and public support remain unfinished. Later themes need explicit registered identity rather than the current headlamp inference.

新增素材包或组件时核对共享 schema/catalogue、Dart 支持、Web 属性与导入导出；支持名单受限时明确显示不支持。`assetPackId` 不是任意文件夹名，注册新值可能需要合同与验证改动。发布或 QR/PIN 兼容须另做端到端验证，不能因本地可画、catalogue 有名称就扩大 API allowlist。

Register new packs/components across the contract and relevant consumers. Local rendering or catalogue membership does not prove Mobile Level Snapshot or public support; validate those flows before expanding allowlists.

[ADR 0003](adr/0003-bound-four-continuous-glowworm-regions.md) 的 512×48 上限及四个固定区域仅授权官方 5-1；普通编辑器仍为 128×64 等既有限制。新关卡如需不同编排，应明确兼容设计和适用范围，不让 JSON 标志绕过公开校验，也不自动获得 5-1 特例。

The existing larger-region exception belongs to official 5-1. Later stages need an explicit composition/compatibility decision; public limits must not be bypassed through content flags.

## 10. 输入、音景、UI 与恢复 / Input, audio, UI and recovery

按本关实际需要选择传感器，不为“复杂”而要求玩家持续同时操作多个来源。复用旧机关时先检查正常关卡的已验证逻辑，尤其是进入激活区、握姿校准、回中、锁定与离开后的行为。

Use only inputs that serve this theme. Reuse established activation, calibration, neutral, latching and release semantics before creating variants.

- 声音关卡先明确提示安静校准，再允许触发。沿用当前两秒安静提示时，要验证有效样本而非只等计时器；音乐、流水、风声等自播放音景不能触发自己的机关。 / Calibrate from valid quiet samples and test against the game's own audio.
- 若设计确需倾斜移动与发声同时进行，分别管理输入所有权；一种输入不能中断另一种。静止放置手机不应自行触发需要主动动作的机关。 / Manage concurrent inputs independently and prevent unintended idle activation.
- 暂停、失焦、后台、死亡、离区和恢复要清理旧输入。保存可恢复玩法状态，不保存原始录音、校准样本或按住的按钮。 / Clear stale input and persist gameplay state rather than live capture state.
- 音景按稳定状态连续播放；NPC 登场、上船、移动或动画变化不应无意重启。iOS 音频会话与麦克风释放顺序须实测。 / Keep ambience continuous across animation events and verify native audio transitions.
- 默认普通手机游玩采用真实传感器；不可用时明确反馈，作者等效输入留在开发/编辑器入口。如要触控替代，先作为本关明确设计决定。 / Keep hardware and author-equivalent input distinct.
- 复用原 HUD、提示、纸质菜单和设置；不另做一套不一致的 “Take a breath” 页面。 / Reuse the shared UI rather than introducing parallel menus.
- 正式入口保持 `lib/main.dart`；新关卡加入第五章并按既有解锁规则连接。调试直达不修改正式完成记录。 / Retain the normal campaign entry and progression rules.
- 暗场、迷雾等主题提供仅限检查入口的全亮/分区选择等手段，隔离测试存档。测试模式不能泄漏到普通游玩。 / Provide isolated inspection aids where useful.
- 分区或场景转换保持原子状态交接，失败保留最后有效恢复点。保存内容身份，地图/规则变更时验证旧续玩兼容，并明确说明需要重开的情况。 / Make transitions and save compatibility explicit.

## 11. 交付用户前的验证 / Verification before user testing

### 11.1 最低交付检查 / Minimum handoff checks

- [ ] 正式入口可开始并走到真实终点；区域出口不会提前报整关完成。 / Start through the normal entry and complete only at the real final goal.
- [ ] 每种机关、主要组合、检查点恢复与生命周期有针对性验证；新增测试覆盖实际风险，不只重复实现。 / Test meaningful behaviour, combinations and recovery.
- [ ] 按实机画幅检查地形、坡脚坡顶、角色动作、透明边缘、遮挡、光照、移动中背景及 UI。 / Inspect actual rendering at phone aspect, including movement.
- [ ] 危险在正常灯光/天气下可辨认；全亮截图不能替代正常模式检查。 / Check hazards under real gameplay visibility.
- [ ] 保存/继续、整关重开、死亡、设置、后台、离区与权限失败不白屏、不串输入、不误完成。 / Verify failure and recovery paths.
- [ ] 老关卡、已有角色/美术和存档没有意外回归，相关检查通过。 / Verify affected legacy behaviour.
- [ ] 记录每主题加载的纹理、解码估算、最重场景和实际可测帧时间。 / Record asset cost and available performance evidence.
- [ ] 构建、安装、启动状态分别写清，保留应用数据；不能把“构建成功”写成“已真机通过”。 / Separate build/install/launch from acceptance.

### 11.2 可复用命令 / Reusable commands

以下是后续实现时的命令模板，不是本指南创建时的测试结果。使用当前仓库要求的工具链；通过现有 wrapper 或已准备 SDK 运行，缺依赖时按应用 README 处理。`SWAYBOUND_FLUTTER_SDK`、`SWAYBOUND_NODE_BIN` 指向实际已安装路径，不照抄他人机器目录。

These commands are for future implementation, not evidence that this document ran them. Use the current repository toolchain and actual local SDK paths.

```bash
# 仓库根目录 / Repository root
bash scripts/node-tool.sh npm run check
bash scripts/node-tool.sh npm run test:desktop-playtest --workspace @journalocracy/web
bash scripts/flutter-tool.sh analyze --no-pub
bash scripts/flutter-tool.sh test --no-pub

# 仅在检查 5-1 生成物或修改共享管线时使用 / Existing 5-1 checks
bash scripts/node-tool.sh node scripts/glowworm/build-art.mjs --check
bash scripts/node-tool.sh node scripts/glowworm/build-level.mjs --check
python3 scripts/glowworm/verify-legacy.py

# iOS 正式入口 profile 构建，需本机签名 / Normal-entry signed build
bash scripts/flutter-tool.sh build ios --profile --no-pub --target lib/main.dart
```

新主题必须有对应的资产和关卡一致性检查，不把旧 `scripts/glowworm/*` 或仅检查旧包的 `check:art` 当作新关卡覆盖。新增章节可能需要有意更新旧清单断言；逐项解释预期增量，不能关闭保护或改掉历史基线来掩盖回归。涉及 API 时补充该应用要求的适用检查。

Add checks for the new theme and route. Existing Glowworm/Paper Theatre checks do not automatically cover new content. Explain intended catalogue additions without erasing legacy regression evidence; run relevant API checks when affected.

开发中先专项检查，交付前运行相关完整检查；通过后只因新改动、失败或未解决风险而重跑。记录准确命令、结果和未运行项，不复制上一关的通过数量。文档修改本身只需文档完整性检查，不冒用应用测试结果。

Use focused checks during development and relevant full suites before handoff. Record actual results and omissions, not inherited test counts. Documentation-only edits need document validation rather than claims of application verification.

## 12. P3：用户测试与修订 / User testing and revision loop

交付时给用户一份短清单：版本/commit、如何进入、是否影响旧续玩、重点观察的 3–5 项、新关卡已知限制。先 iPhone，再按发布目标补 Android；一次平台的通过不能代表另一平台。

Provide a short handoff with version, entry steps, resume impact, 3–5 observations and known limitations. Iterate on iPhone first and verify Android as required by the release scope.

用户测试应覆盖完整路线，并重点观察：

| 类别 / Category | 观察点 / Observation |
| --- | --- |
| 美术 / Art | 是否属于同一画风、角色是否保持身份、素材是否单调、地形是否连续。 / Style, identity, variation and continuity. |
| 手感 / Movement | 坡道接缝、跳跃落点、滑行转换、步态与乘载动作。 / Joins, landing, transitions, gait and transport. |
| 玩法 / Design | 是否看懂规则、机制是否有实际作用、陷阱是否公平、是否有空走路。 / Understanding, purpose, fairness and padding. |
| 传感器 / Sensors | 安静/静止误触发、主动动作响应、组合输入、权限和校准。 / False triggers, intended response and calibration. |
| 生命周期 / Lifecycle | 暂停、后台、死亡、重开、保存退出、重新启动和转区。 / Interruptions, restart, persistence and transitions. |
| 声音与性能 / Audio and performance | 音景连续性、音量、卡顿、纹理加载、最重场景和长时间运行。 / Continuity, volume, stalls, loading and sustained cost. |

收到反馈后记录“用户现象 → 复现证据 → 原因或待验证假设 → 修改 → 回归 → 用户复测”。优先处理崩溃/卡关/数据问题，再处理控制与危险可读性，再处理动画、美术和节奏。用户明确要求只检查或先讨论时，按该轮范围暂停修改对应部分。

Track observation, reproduction, cause/hypothesis, fix, regression and user retest. Prioritise blockers and data loss, then control/readability, then polish. Respect a later request to inspect or discuss before changing an item.

```text
问题 ID / Issue ID:
报告版本、设备、区域 / Version, device and region:
用户原始反馈 / Original observation:
复现方式与预期行为 / Reproduction and expectation:
状态 / Status: reported | reproduced | fixed | awaiting-retest | accepted
修改范围、验证结果、对应 commit / Change, verification and commit:
是否影响存档 / Save impact:
用户复测反馈与日期 / User retest and date:
```

同一轮保持已确认的部分，避免为了修局部而重绘全部角色、改全关输入阈值或改旧关卡。用户提出美术身份差异时优先回到已选母版；新增帧数不是默认解法。修订后交付同样简短的复测清单。

Keep accepted parts stable. Fix locally instead of unnecessarily replacing characters or changing global input defaults. Return to approved references when identity drifts.

## 13. P4：完成标准 / Acceptance

下列清单在每关开始时复制，所有条目默认未完成；不预填 5-1 的历史结果。用户接受的范围、设备和版本要明确记录。

Copy this checklist with all items initially open. Record the accepted scope, platform and build.

- [ ] 已选参考、角色适配和正式关卡属于同一视觉体系。 / References, character adaptation and final stage are coherent.
- [ ] 所有已确认设计已实现，变更/延期有明确记录。 / Confirmed requirements are delivered or explicitly revised.
- [ ] 主路线完整，核心机制有意义，陷阱公平，无明显重复空路。 / Complete, purposeful and fair route.
- [ ] 地形、动画、碰撞、光照和前后遮挡经过实际检查。 / Presentation and collision are verified together.
- [ ] 输入、权限、音频、暂停、后台和恢复在目标设备上验证。 / Native lifecycle and hardware behaviour are verified.
- [ ] 正式首页/章节/设置保留，新关卡入口、解锁与完成逻辑正确。 / Campaign integration is correct.
- [ ] 检查点、续玩和版本变更不损坏不相关关卡记录。 / Recovery and version changes preserve unrelated progress.
- [ ] 相关完整检查通过，真实截图/设备证据和未验证项齐全。 / Checks and evidence are complete and honestly scoped.
- [ ] 实测节奏、帧时间和资源成本满足约定目标；用户明确接受仍保留的限制。 / Measured experience meets agreed targets or accepted limitations.
- [ ] 用户确认最终版本，待复测问题已关闭或明确延期。 / The user accepts the final build and issue disposition.

单关指南继续在同一文件保留中英文，直到该关整体验收后按用户要求整理最终语言。不要因为 5-2 完成就删除本通用指南的英文、5-1 的记录或其他关卡的待办。

Keep each stage's bilingual guide until its own acceptance and the requested final-language cleanup. Completing one stage does not alter other guides or this reusable workflow.

## 14. 阶段保存与操作边界 / Milestones and operation boundaries

实际开始新关卡实现前，按 [CONTRIBUTING.md](../CONTRIBUTING.md) 检查当前分支与未提交工作，选择合适的新关卡分支；保留尚未完成的 5-1 工作，不擅自 merge、覆盖或重写历史。本通用文档的创建不等于已开始新关卡开发或授权远程操作。

Prepare an appropriate feature branch before implementation while preserving unfinished work. Creating this guide does not start a stage or authorise remote operations.

允许在完成并检查过的关键节点保存少量本地 commit。建议节点是：正式美术与代表场景接入、全关卡可通关、真机反馈集中修订完成；简单关卡可以合并节点，不按每张图片或每个小改动提交。保存代码、正式素材、生成来源和证据，不提交缓存、签名私密信息或构建产物。

Use a few checked local milestones: integrated art, complete playable route, and a coherent device-feedback revision. Combine milestones where appropriate rather than committing every small change.

沿用当前授权边界：仅本地工作与允许的阶段 commit；不 push、不提 PR、不 merge，除非用户之后明确更改授权。不能把指南中的未来任务理解成自动发布 GitHub Issue、消息或远程部署的指令。

Keep work local with authorised milestone commits. No push, PR or merge without a later explicit change of scope. Future checklist items are not instructions to publish issues, messages or deployments.

## 15. 下一关的开工请求模板 / Kickoff template

```text
请按 docs/THEME_LEVEL_GUIDE.md 开始制作 Swaybound 5-<n>。
主题/灵感：...
核心体验与必须包含的设计：...
希望复用的机制/希望探索的新机制：...
角色随主题调整的方向：...
难度或时长偏好（可暂定）：...
不希望出现的内容：...

先整理设计卡并生成参考美术供我选择。
选图和设计需求明确后，按该指南直接完成整个关卡，再交给我真机测试。
重要未知项简短提问，其余常规实现自主推进。
在完成并检查过的关键阶段保存少量本地 commit；不 push、不提 PR、不 merge。
```

```text
Use docs/THEME_LEVEL_GUIDE.md to begin Swaybound 5-<n>.
Theme/inspiration: ...
Core experience and required ideas: ...
Mechanics to reuse or explore: ...
Character adaptations: ...
Difficulty/timing preferences, if any: ...
Exclusions: ...

Prepare the brief and reference art for my selection first.
Once references and requirements are clear, build the complete stage and then
hand it to me for physical-device testing. Ask briefly about material unknowns;
continue routine implementation independently. Save a few checked local
milestones. Do not push, open a PR or merge.
```

## 16. 参考资料 / References

- [5-1 设计与实现指南](SWAYBOUND_CHAPTER_5_LEVEL_1_GUIDE.md)：参考其当前设计与迭代经验，注意历史方案已被后续修订替代。 / Read current revisions rather than copying superseded plans.
- [5-1 已选风格](../art/glowworm-cavern/p1/STYLE_BIBLE_v1.md)与[选择记录](../art/glowworm-cavern/p1/SELECTION.md)：视觉语言来源，不强制继承洞穴色板与专用道具。 / Style references, not mandatory cave content.
- [正式资产与来源](../art/glowworm-cavern/production/README.md)、[制作工作记录](GLOWWORM_PRODUCTION_WORKLOG.md)、[步态研究](GLOWWORM_WALK_ANIMATION_STUDY.md)：资产、验证与已知经验。 / Production lessons and evidence.
- [主题地形方案](SWAYBOUND_TERRAIN_THEMES.md)与[地形拼接验证](evidence/2026-09-29-glowworm-terrain/README.md)：当前可复用基础与尚未完成的主题选择能力。 / Implemented terrain foundation and remaining editor work.
- [Mobile README](../apps/mobile/README.md)、[Web README](../apps/web/README.md)、[Web 优化规范](WEB_OPTIMIZATION_SPEC.md)：应用入口、当前命令和已有编辑功能。 / Current operation and authoring capabilities.
- [领域术语](../CONTEXT.md)、[ADR 0001](adr/0001-use-deterministic-kinematic-player-movement.md)、[ADR 0002](adr/0002-compose-the-official-glowworm-stage-from-v2-sections.md)、[ADR 0003](adr/0003-bound-four-continuous-glowworm-regions.md)：行为、兼容及官方关卡特例。 / Architecture and compatibility boundaries.
