# Swaybound 5-2 雪山攀登制作指南 / Alpine Ascent Production Guide

> **当前范围修订 / Current scope amendment (2026-09-30):** 本轮已获授权接入第五章；第 6.6 节旧雪崩方案由大雪球坠落替代。碎裂石采用少量连续 2–3 块组合。本文早期集成时序和雪崩描述以末尾当前实现说明为准。 / Chapter 5 integration is now authorized. Falling snowballs supersede the avalanche design, with short 2–3-stone crumble runs. The current implementation note below supersedes earlier integration timing and avalanche descriptions.

> **状态 / Status:** 第 3 步已交付独立测试版本：正式资产、六区路线、新机制、两段演出和编辑器主题已实现。自动检查与实际渲染证据见 [制作记录](ALPINE_PLAYTEST.md)，入口见 [测试交接](ALPINE_PLAYTEST.md)。等待用户真机测试与修改；尚未接入第五章。 / Step 3 is delivered as an isolated inspection build with production assets, six regions, mechanics, both scenes and editor themes. See the worklog and playtest handoff for evidence and entry points. User device testing/revisions and Chapter 5 integration remain pending.
>
> **日期 / Date:** 2026-09-29 · v2 production handoff
>
> **关联 / Tracking:** [Issue #55 — feat(campaign): add Mount Cook-inspired alpine ascent stage 5-2](https://github.com/UOA-CS734-S2-2026/project-implementation-journalocracy/issues/55)
>
> **工作分支 / Working branch:** `feat/55-mount-cook-ascent-stage-5-2`
>
> **暂定标题 / Working title:** 5-2 · 雪山攀登 / 5-2 · Alpine Ascent
>
> **依据 / Basis:** 本轮用户设计、[后续主题关卡指南](THEME_LEVEL_GUIDE.md)、[5-1 当前指南及其修订](SWAYBOUND_CHAPTER_5_LEVEL_1_GUIDE.md)、[已选水粉风格](../art/glowworm-cavern/p1/STYLE_BIBLE_v1.md)与[选图记录](../art/glowworm-cavern/p1/SELECTION.md)。 / The current user brief, shared theme workflow, current 5-1 guide/revisions, selected gouache style and selection record.

## 1. 使用方式、范围与流程 / Scope and workflow

**中文：** 本关以 Mt Cook / Aoraki 的雪山意象为灵感，构建虚构的侧视登山旅程。核心体验是从雨中的裸岩山脚向上攀登，经积雪、营地温暖、暴风雪和绳索保护的峭壁，最终迎接山顶日出。声音点火、抵抗风雪与打入固定钉是游戏规则；地图与演出不声称复现现实登山路线。

**English:** Inspired by Mt Cook / Aoraki, this fictional side-on journey climbs from rain-soaked bare rock through snow, camp warmth, storms and a rope-protected cliff to a summit sunrise. Sound-driven ignition, storm resistance and piton placement are game rules; the route and scenes are not a reconstruction of a real expedition.

### 1.1 决策状态 / Decision status

| 标记 / Status | 使用规则 / Rule |
| --- | --- |
| 已确认目标 / Confirmed requirement | 用户本轮明确提出，必须交付或明确重新讨论；技术困难不能静默删减。 / Explicitly requested; deliver or explicitly revisit rather than silently remove. |
| 工作解释 / Working interpretation | 用于连接需求中的省略或歧义，写明依据；不是额外的用户确认。 / Connects omissions or ambiguities, with its rationale stated; not additional user approval. |
| 制作建议 / Production proposal | 执行方案、控制映射、状态、配色、目录等可在原型和选图后调整。 / Proposed controls, states, palette, structure and paths may change through prototyping and selection. |
| 待验证 / To validate | 参数、可玩性、输入可靠性和性能未实测，不能写成已通过。 / Tuning, traversal, input reliability and performance remain unmeasured. |

**中文：** 本文保留中英文直到本关整体验收。5-1 的勾选、测试数量、时长和设备反馈不复制为 5-2 的完成证据。制作开始时已读取 Issue #55 全文与评论；按用户后续要求，先独立测试再接入章节。未修改远程 Issue。历史 MVP 的 V1-only、美术 TBD 与早期功能排除不代表当前后续关卡范围。

**English:** Keep both languages until this stage's acceptance. Do not inherit 5-1's checkmarks, test counts, timings or device approval as 5-2 evidence. Issue #55 and its comments were read at production kickoff. The later user instruction requires isolated testing before chapter integration; the remote Issue was not changed. Historical V1-only/TBD-art MVP scope does not describe this later stage.

**第二轮真机反馈修订 / Second device-feedback revision:** 岩台后方补上相连的山体，峭壁使用不同山峰与突出岩块；营地两人分别使用四相行走循环；落石从崖壁裂隙脱落，暴风雪改为向上攀登时持续发声抵抗下滑；5-2 直接共用 5-1 的水粉光桥绘制，只替换为岩石桥面；日出取景上移、主角位于左下，增加扑翼飞过的鸟群。 / Attached mountain roots, varied crags and natural holds, separate four-phase camp walks, cliff-shed rockfall, upward storm climbing with voice resistance, the actual shared 5-1 prism renderer with a rock deck, and higher sunrise framing with a bottom-left hero and animated birds are implemented. Historical evidence was removed at the user's request.

### 1.2 两处工作解释 / Two working interpretations

1. **分区：** 用户前文明确要求无雪、岩石多、背景下雨的山脚，最后简写分区时未列出。本文保留该明确要求，采用 **山脚 → 山腰 → 休息区 → 向山顶攀登区 → 峭壁区 → 登顶演出区** 六个叙事分区。叙事分区不强制对应六份地图文件。 / **Regions:** The final abbreviated list omits the explicitly requested rainy, snow-free rocky foothills. Preserve them as the first of six narrative regions; narrative regions need not equal six map files.
2. **步骤：** “第 4 步完成第二步后测试完整关卡”按完整交付意图解释为 **第 3 步完成后测试整关**。第 2 步是概念美术选择，不是完整关卡验收。 / **Sequence:** Interpret the final reference to testing after step 2 as testing the complete stage after step 3. Step 2 is concept selection, not full-stage acceptance.

### 1.3 本关四步流程 / Four-step delivery

| 用户步骤 / Step | 执行者工作 / Agent work | 用户参与与交付门槛 / User involvement and gate | 当前状态 / Current state |
| --- | --- | --- | --- |
| 1 · Guide | 整理本文件、需求追踪、机制复用和未决项。 / Prepare this guide, trace requirements and identify reuse/open decisions. | 核对核心设计与工作解释。 / Review core design and interpretations. | 已用作选图与制作基线 / Used as the concept and production baseline |
| 2 · 概念美术 / Concepts | 生成可比较的场景、同一主角的登山装束、NPC、地形与机制概念。 / Generate comparable scenes, alpine hero adaptations, NPC, terrain and mechanics. | 用户选图、提出调整，记录风格与角色基线。 / User selects and refines the art baseline. | 已完成；当前方向全部选定，基线已冻结 / Complete; all current directions selected and baseline frozen |
| 3 · 完整制作 / Full production | 按已选方向制作全部正式资产与完整可玩 5-2，包含新机制、演出、音景、保存与检查。 / Produce all assets and the complete stage, including mechanics, scenes, audio, persistence and checks. | 选图和核心需求清楚后连续推进；只对实质设计变更补充决定。 / Proceed continuously after selection; ask only about material design changes. | 已实现，见测试交接；等待用户验收 / Implemented; see handoff, awaiting user acceptance |
| 4 · 整关测试与优化 / Whole-stage iteration | 交付完整版本，复现反馈、修复并回归，保留版本与证据。 / Deliver the full build, reproduce feedback, fix and retest with evidence. | 用户试玩完整路线与两段演出，最终接受明确版本。 / User tests the route and both scenes, then accepts a specific build. | 等待用户测试与反馈 / Awaiting user testing and feedback |

**最新提交约束 / Current commit constraint:** 本轮优化完成后不 commit；用户完成所有优化后一起提交。 / Keep revision 5 uncommitted; the user will consolidate the optimizations later.

**中文：** 高风险验证是第 3 步的内部工作：先验证持续声音与风雪、真实竖向路线、攀爬与安全绳，再铺开全部资产和地图。不为每个普通原型新增用户签字关口；也不把只含开头的演示当作整关交付。当前已交付 guide、概念图册与独立整关测试版本。遵循用户授权，只保留少量已检查的本地里程碑提交；不 push、PR、merge 或写入 Issue。用户验收前不接入第五章。

**English:** Risk validation belongs inside step 3: prove sustained sound/storms, vertical traversal and climbing/rope behaviour before scaling production. Do not add routine approval gates or substitute an opening demo for the complete stage. The guide, concept gallery and isolated whole-stage build are available. Keep only a few checked local milestone commits under the user’s authorisation. No push, PR, merge or Issue write; chapter integration follows user acceptance.

## 2. 设计卡与已确认目标 / Brief and confirmed requirements

| 项目 / Item | 制作基线 / Baseline |
| --- | --- |
| 关卡 / Stage | 第五章 5-2，一个正式离线关卡，接在 5-1 后。 / One official offline Chapter 5 stage after 5-1. |
| 内容身份 / Identity | 官方内容 ID：`alpine-ascent`；资产包：`alpine-gouache-v1`；主题：`alpine-rain` / `alpine-snow` / `alpine-storm` / `alpine-cliff`。 / Official stage ID and asset pack; four registered theme IDs retained for compatibility, two offered for horizontal authoring. |
| 核心路径 / Traversal | 整体净进度向上，局部允许左右折返、断桥跳跃和短下降；高处与低处是实际可玩坐标。 / Net upward progression with local traverses, gaps and short descents; elevation is real geometry. |
| 画幅 / View | 工作解释：沿用横屏与二维侧视，改变推进方向及镜头；没有要求竖屏、俯视或旋转世界重力。 / Working interpretation: retain landscape and side view while changing route/camera direction. |
| 画风 / Style | 与 5-1 一致的水粉绘本媒介、笔触、纸感与层次。 / Preserve 5-1's gouache medium, brush scale, paper texture and hierarchy. |
| 主角 / Hero | 同一旅者，保留折角菱形兜帽身份；改为对应雪山的户外登山服装和装备。 / Same traveller and angular diamond hood, adapted to alpine clothing and equipment. |
| 天气 / Weather | 山脚无雪、岩石多、背景下雨；山腰出现积雪与降雪；上部有雪崩和强暴风雪；山顶日出。 / Bare rainy foothills, snowy mid-slopes, upper avalanches/blizzards and summit sunrise. |
| 休息区 / Camp | 多个帐篷构成营地；一位穿专业雪山服装和装备的夏尔巴 NPC 与主角握手、倒热茶递茶，再走出帐篷指路。 / A tent camp with a professionally equipped Sherpa NPC who shakes hands, pours and offers hot tea, then walks outside to indicate the route. |
| 复用机制 / Reuse | 现有桥与光桥、踩踏后碎裂的岩台、声音触发随身照明；按雨岩/积雪适配美术。 / Reuse bridges/light bridge, cracking ledges and sound-triggered personal light, reskinned for rain and snow. |
| 新增行为 / Extensions | 高坠失败回检查点、落石躲避、雪崩躲避、持续发声抵抗暴风雪推力、峭壁攀爬、发声打钉和安全绳保护。 / Fatal high falls, rockfalls, avalanches, sustained-sound wind resistance, cliff climbing, sound-driven pitons and rope protection. |
| 情绪建议 / Proposed arc | 艰难启程 → 雪线渐冷 → 营地温暖与信任 → 暴风雪压力 → 有保护的攀登 → 日出释放。 / Effort, cold, warmth/trust, storm tension, protected climbing, sunrise release. |
| 难度与时长 / Difficulty and duration | 待定；按有效挑战与试玩测量，不继承 5-1 时长、地图宽度或检查点数量。 / TBD through meaningful encounters and measurement; no inherited quota. |
| 设备 / Devices | 沿用通用流程：iPhone 优先，Android 另列验证；具体型号与验收范围待记录。 / iPhone-first workflow with separate Android evidence; exact devices/scope TBD. |

## 3. 竖向路线与六个分区 / Vertical route and six regions

**中文：** R01–R06 是叙事与验收标识；实现映射为 foothills、snowline、camp、upper、cliff、summit 六份普通有界 V2 地图，由独立清单串联。路线必须让玩家持续感到山脚远离、雪线升高、山顶接近，而不是给长横向关卡更换雪山背景。横向桥梁解决局部峡谷，完成后继续升高。

**English:** R01–R06 remain narrative/acceptance labels. The implementation sequences six ordinary bounded V2 maps: foothills, snowline, camp, upper, cliff and summit. Real elevation, receding foothills and approaching summit must communicate ascent. Horizontal bridges solve local ravines before the route gains further height.

| 分区 / Region | 路线与教学 / Route and teaching | 表现与出口 / Presentation and exit |
| --- | --- | --- |
| R01 · 雨岩山脚 / Rainy foothills | 从安全底部学会上坡与断桥跳跃，依次遇到旧桥、镜面光桥、碎裂岩台和单独教学的落石。之后组合两种已知挑战。 / Teach slope/gap traversal, established bridges, cracking ledges and a separate rockfall encounter, then pair learned rules. | 大量湿岩、碎石、无积雪，雨主要在背景；远处高峰可见。安全岩台后进入雪线。 / Wet rock and scree without snow, background rain and distant peaks; enter the snowline from a safe shelf. |
| R02 · 积雪山腰 / Snowy mid-slopes | 第一处避风平台教学短声点燃手持火把；复用雪景桥与光桥，组合明确可见的跳跃和岩台。 / Teach the hand-held torch at shelter, then use snow-adapted bridges and readable jumps/ledges. | 岩石逐渐覆雪、开始降雪；通过帐篷暖光预告休息区。 / Growing snow cover and snowfall lead towards warm tent light. |
| R03 · 山腰休息区 / Mid-slope camp | 暂停致命挑战，走入营地，完成握手 → 倒热茶 → 递茶 → NPC 出帐篷指路的动作序列。 / A safe camp stages handshake, pouring, cup handoff and the NPC walking outside to point. | 帐篷内暖色与室外冷雪对照；营地后安全出口恢复控制，再向上。 / Warm interior against cold snow; restore control at a safe uphill exit. |
| R04 · 向山顶攀登区 / Upper ascent | 保留普通跳跃。先单独教学雪崩与避难位，再从安全处教学持续发声抗风；安排有喘息间隔的短挑战。 / Retain platforming; teach avalanche shelters and sustained-sound storm traversal separately before short combinations. | 雪量、风向与暴露程度增强；到峭壁前提供稳定平台与新规则提示。 / Stronger snow/wind and exposure lead to a stable pre-cliff platform. |
| R05 · 峭壁区 / Protected cliff | 进入真实攀爬状态，学会到固定点发声打钉、安全绳连接，再逐段上攀；未保护时有高坠风险，已连接时不会致命坠落。 / Enter actual climbing, place a piton with sound and attach the rope before gaining height; attachment prevents fatal falls. | 可攀面、手脚点、固定钉和绳索清楚；最后从峭壁爬上安全山顶入口。 / Readable climb surface, contacts, pitons and rope; mantle onto the summit approach. |
| R06 · 登顶日出 / Summit sunrise | 完成最后实际登顶后进入安全演出，太阳升起、景观逐步展开，再进入唯一整关结算。 / Reach the actual summit, play the safe developing sunrise, then resolve one stage completion. | 冷蓝雪峰转暖金，主角停驻回望；演出可暂停、恢复、跳过。 / Cold peaks warm to gold while the traveller pauses and looks out; support pause/resume/skip. |

### 3.1 镜头与空间合同 / Camera and spatial contract

- **向上看得见：** 上攀时预留上方视野，下一落点、桥端、落石源预警与固定点在不可逆操作前可理解；不把角色固定在画面顶部。 / **Upward visibility:** Reserve look-ahead above the traveller for landings, bridge ends, warnings and anchors before commitment.
- **允许向下跟随：** 下落或返回低处时及时重构图，不能使用只升不降的镜头把玩家丢出视野；镜头边缘不等于死亡线。 / **Descent:** Follow falls/backtracking; no ascent-only camera that loses the player, and no camera-edge death rule.
- **世界稳定：** 背景保留比例与世界锚点，展示谷地远离；纹理不随镜头重新随机，不能通过旋转横向地图冒充攀爬。 / **Stable world:** Proportional world-anchored scenery conveys elevation without camera-time randomisation or a rotated horizontal map.
- **真实碰撞：** 积雪表面、台阶、桥面、崖面抓点与可玩几何对齐；风雪不是不透明遮屏，飘雪不填满空洞或盖住落点。 / **Honest geometry:** Snow/rock surfaces, bridge decks and climb contacts match collision; weather preserves usable visibility.
- **设置：** 尊重减少动态效果，降低装饰摇晃、镜头震动和日出拉远，但保留必要跟随与危险提示。 / **Preferences:** Reduce decorative motion while retaining necessary tracking and hazard information.
- **安全交接：** 转区发生在稳定立足点，不发生在空中、雪崩路径或悬绳中；进入新区先有稳定构图和必要准备。 / **Handoff:** Transition on safe footing, never midair, in an avalanche lane or while hanging.

## 4. 美术、主角与 NPC / Art, hero and NPC

### 4.1 保留 5-1 的媒介与身份 / Preserve the established style and identity

**中文：** 使用已选 C01-A 作为主角身份参考：奶白折角菱形兜帽、深色小脸、克制的青绿/暖金身份细节与既有头身比例。兜帽可以加厚、防风、覆雪，但不能变为圆兜帽、普通头盔或另一个主角。保留水粉大色块、细纸纹、自然边缘、哑光岩石和布料；不增加粗黑描边、照片贴图感、光滑 3D 或满屏霓虹。背景可有纵深，可玩平面保持严格侧视。

**English:** Use selected C01-A as the identity reference: cream angular diamond hood, small dark face, restrained teal/gold accents and established proportions. Insulate/weatherproof the hood without replacing it with a round hood, ordinary helmet or different protagonist. Keep broad gouache shapes, fine paper texture, handmade edges and matte materials. Background depth is compatible with strictly side-on gameplay.

| 项目 / Item | 必须保留 / Preserve | 概念阶段探索 / Explore in concepts |
| --- | --- | --- |
| 主角 / Hero | 菱形兜帽剪影、脸部可见程度、人物比例和手机尺寸辨识。 / Hood silhouette, face treatment, proportions and phone-scale identity. | 防水保暖外层、裤装、手套、登山靴、背包、安全带、绳圈与工具固定方式。 / Shell/insulation, trousers, gloves, boots, pack, harness, rope and tool placement. |
| 装备 / Equipment | 手持火把、固定钉与安全绳有实际接触点；不能重复绘制两套同一道具。 / Torch, pitons and rope have real attachment points without duplicate props. | 工具袋、锤具、护目镜等轮廓；服装颜色 A/B。同一装备外观不自动引入额外能力。 / Pouches, hammer and optional goggles; costume A/B colours without implied extra abilities. |
| 地形 / Terrain | 清楚的平地/坡面/崖面/空洞/平台边界与一致笔触尺度。 / Clear surfaces, cliffs, holes and platform edges at a consistent brush scale. | 雨湿暗岩 → 露岩积雪 → 厚雪与冰霜；冰的外观不默认增加滑冰物理。 / Wet dark rock, patchy snow, then deeper snow/frost; ice appearance does not imply new friction rules. |
| NPC | 用户指定的一位专业夏尔巴登山者，雪山装备完整，动作友好而自然。 / One professionally equipped Sherpa mountaineer with warm, natural gestures. | 防寒服、手套、靴子、背包、绳具、面部与比例；姓名/台词待定，不靠夸张族群符号表达身份。 / Alpine clothing, equipment, face and scale; name/dialogue TBD, without exaggerated ethnic markers. |
| 营地 / Camp | 数个帐篷、可进入的主帐篷、壶杯、热茶蒸汽、明确出口与上山方向。 / Several tents, a main tent, kettle/cup/steam and a clear uphill exit. | 帐篷色块、灯光和简单陈设；不增加商店、任务或对话树。 / Tent palette, lighting and simple furnishings, without a shop/quest system. |

**中文：** NPC 是本作虚构旅程中的人物，不把其身份写成 Mt Cook 的本地族群或现实线路标准配置。雪地角色以服装中间调、冷暖边缘和背景对比保持可读，不能只靠给奶白兜帽添加厚黑框。具体色值、装束与 NPC 母版由用户选图后确定。

**English:** The NPC belongs to this fictional journey; do not present that identity as indigenous to Mt Cook or as a standard real-route encounter. Use costume values, warm/cool separation and background contrast to keep the cream hood readable in snow. Exact colours, outfits and NPC masters await user selection.

### 4.2 配色、天气与道具状态 / Palette, weather and prop states

**制作建议 / Production proposal:** R01 用灰蓝雨雾、暗褐湿岩；R02 用冷白与蓝灰雪影，火把为局部暖橙；R03 用低饱和帐篷色与暖茶汽；R04–R05 用冷灰风雪但保留清晰地形层次；R06 由冷紫蓝向淡金、杏色过渡。危险与交互物依靠形状、运动和提示共同识别，不只靠颜色。

R01 uses blue-grey rain and dark wet rock; R02 cold snow with a local warm torch; R03 muted tents and warm tea steam; R04–R05 cold storm values with clear terrain; R06 moves towards pale gold/apricot. Shape, motion and cues supplement colour for hazards and interactions.

**中文：** 步行持火把时定义握把、火焰与光源锚点；双手攀爬、握手和接茶时必须有可读的收纳/交接动作，不让手同时穿过火把和茶杯。峭壁装备处理候选为固定在专用挂点、收起或暂熄，待动作样稿验证；任何改变照明规则的选择须写入机制配置。头灯不因复用代码自动出现在雪山角色头部。

**English:** Define hand, flame and light anchors for the carried torch. Climbing, shaking hands and receiving tea need explicit stow/handoff poses rather than overlapping props. A dedicated mount, stowing or temporary extinguishing is a candidate for cliff traversal; validate animation and document any lighting consequence. Reusing lamp code does not add a visible headlamp to this hero.

### 4.3 动画与正式资产覆盖 / Animation and asset coverage

| 类别 / Category | 必须制作或适配 / Required coverage |
| --- | --- |
| 主角地面 / Ground hero | 待机、行走、上/下坡、起跳、下落、适用落地、失败、完成、持火把点燃/保持。 / Idle, walk, slopes, jump, fall, appropriate landing, failure, finish and torch ignition/carry. |
| 主角攀爬 / Climbing hero | 进入/退出攀爬、抓握/移手移脚、打钉、连接绳索、受保护停挂、回到可攀状态、翻上崖顶。 / Enter/exit, hand/foot movement, piton placement, attachment, protected hang, recovery and mantle. |
| 双人演出 / Two-person scene | 双方握手；NPC 取壶倒茶递杯；主角接杯/饮茶/放杯；NPC 起身出帐篷指路。 / Handshake, pour/offer, receive/drink/return cup, NPC standing/walking out/pointing. |
| 地形与机关 / Terrain and mechanisms | 雨岩与雪岩的平/上坡/下坡/坑缘/崖面、桥的关键状态、碎裂岩台、帐篷层。 / Rain/snow surfaces, slopes, rims, cliffs, bridge states, cracking ledges and tent layers. |
| 新危险与保护 / Hazards and protection | 落石预警/石块/碰撞反馈、雪崩前沿与雪尘、风向提示、固定点/钉/绳/安全带连接。 / Rockfall warning/body/impact, avalanche front/powder, wind cues, anchors/pitons/rope/harness contacts. |
| 环境与结尾 / Environment and finale | 分层雨雪、远中近山体、帐篷暖光、茶汽、云隙、日轮与日照变化。 / Layered weather/mountains, camp light, tea steam, clouds, sun and changing illumination. |

**中文：** 动画保持人物体积与脚底/手部锚点，不用平移静态整个人像代替握手、倒茶或攀爬。普通 Ground Jump 沿用现行响应，不为每次跳跃强塞停顿。贴图帧数、尺寸、加载范围和内存估算在代表样件进入实际画幅后确定；生成完不等于审核通过。

**English:** Keep body volume and contact anchors consistent; translating static figures does not implement handshakes, pouring or climbing. Preserve current Ground Jump responsiveness. Set frame counts, texture size, loading scope and memory estimates after representative runtime inspection; generation is not approval.

## 5. 概念美术交付与选型 / Concept deliverables and selection

**中文：** 生成时已附上实际的 5-1 已选图，分别说明风格参考和主角身份参考。场景不复制旧洞穴构图；角色 A/B 是同一位菱形兜帽旅者的两套户外装束，不是重新选择主角。全部编号现已对应实际图板，见[概念图册](../art/alpine-ascent/p1/index.html)、[选择记录](../art/alpine-ascent/p1/SELECTION.md)与[已选风格基线](../art/alpine-ascent/p1/STYLE_BIBLE.md)。用户于 2026-09-29 先选择 C01-B 暖赭短款外套，随后确认“全部采用当前方向”；全部当前方向已选定，旧修订与 A 服装保留作对照。

**English:** Actual selected 5-1 images were supplied with explicit style and identity roles. New scenes use new compositions. Hero A/B compares two alpine outfits for the same diamond-hood traveller, not two protagonists. Every ID below now has a concept board in the linked gallery. On 2026-09-29 the user selected C01-B's short ochre parka, then accepted all current directions. The current versions form the selected baseline; earlier revisions and outfit A remain comparisons. See the [batch index and prompts](../art/alpine-ascent/p1/README.md) and [visual QA](../art/alpine-ascent/p1/QA_REPORT.md).

| ID | 交付内容 / Deliverable | 用户主要选择 / Main selection question |
| --- | --- | --- |
| C01-A / C01-B | 同姿态、同比例、同光照的登山装束，附雨岩/雪地小尺寸预览。 / Matched alpine outfits with phone-scale rain/snow previews. | 菱形兜帽身份是否保留，装备是否清楚且不过度拥挤？ / Recognisable identity and readable equipment? |
| K01 | 无雪雨岩山脚：真实向上路线、断桥、落石源与安全位。 / Rainy bare-rock ascent with gap, rock source and shelter. | 雨岩主题与纵向玩法是否同时可读？ / Clear rainy theme and upward route? |
| K02 | 积雪山腰：手持火把、雪覆桥/光桥与继续向上的落点。 / Snowy mid-slope with torch, bridges and higher landings. | 暖火与雪地是否统一，落点与桥状态是否清楚？ / Coherent warm/cold art and readable traversal? |
| K03 + N01 | 多帐篷营地、主帐篷内外与专业夏尔巴 NPC 比例/服装。 / Tent camp, main tent interior/exterior and equipped NPC. | 温暖停歇感、双人接触与帐篷比例是否可信？ / Convincing warmth, contact and scale? |
| S01 | 握手、倒茶、递茶、出帐篷指路的连续分镜。 / Sequential handshake, pour, handoff and pointing storyboard. | 动作顺序、壶杯所有权与路线指示是否明确？ / Clear sequence, prop ownership and direction? |
| K04 | 上部雪崩避难位与暴风雪抗风挑战，分开呈现。 / Separate avalanche-shelter and storm-resistance studies. | 风向、危险范围与避难选择是否可读？ / Readable force, danger and shelter? |
| K05 | 峭壁：主角攀爬、固定钉、安全带和连续绳路。 / Cliff ascent with piton, harness and connected rope. | 上攀方向、抓点、绳索保护关系是否清楚？ / Clear upward movement, contacts and protection? |
| K06 + S02 | 安全登顶、日出逐步照亮群山、主角回望分镜。 / Safe arrival, developing sunrise and traveller outlook. | 是否有与 5-1 同画风的终点回报？ / A rewarding finale within the same style? |
| T01 + H01/H02 | 雨岩/雪岩拼接与桥、裂岩、落石、雪崩、火把、固定钉/绳的状态板。 / Terrain joins and mechanism/hazard state studies. | 是否能转为连续地形与可读的实际资产？ / Can this become continuous, readable production assets? |

**中文：** 为便于选择，先交付 C01-A/B、K01、K02 和 K03/N01 的方向比较，再按反馈完成其余关键图。第 2 步结束前核心角色、营地、风雪/峭壁和日出均应有已选参考。提供图册与本地图片入口、版本差异和选择表；冻结本关 `STYLE_BIBLE.md`、`SELECTION.md`，记录被否决/替代图。概念图不直接当作碰撞地图或可裁切素材图集。

**English:** Start selection with the hero, foothills, snowy slope and camp/NPC, then complete the remaining keyframes in the chosen direction. Before step 2 closes, approve references for hero, camp, storms/cliff and sunrise. Provide working gallery/file links and selection records; freeze the stage's style/selection documents. Concepts are neither collision maps nor ready-to-cut atlases.

**英文提示词模板 / English prompt template:**

```text
Create {{concept or asset}} for Swaybound 5-2, Alpine Ascent, inspired by Mt Cook.
Attach the selected 5-1 images as style references and alpine C01-B as hero identity/outfit.
Use cinematic side-on 2D gouache storybook art: broad opaque painted shapes,
restrained watercolour bleeding, fine paper grain, handmade edges and matte materials.
Keep the same traveller's angular diamond hood, small dark face and proportions.
Adapt the outfit and equipment for alpine climbing; do not redesign the hero.
Region and weather: {{rainy snow-free foothills / snowy slope / camp / upper storm /
protected cliff / summit sunrise}}.
Show a real upward route with readable landings and clear vertical scale.
Subject/state: {{specific outfit, scene, gesture, mechanism or hazard state}}.
Contacts: {{feet, hand, torch, cup, piton, harness and rope anchors as applicable}}.
Output/layers: {{concept scene / transparent asset / separate diffuse and emission}}.
Keep weather and decoration away from essential gameplay silhouettes.
No unrequested characters, abilities, text, UI, logos or watermarks.
Avoid photographic textures, glossy 3D, thick black outlines and cave-specific props.
```

## 6. 机制、输入与失败规则 / Mechanics, input and failure

**中文：** 用户已确认本节中的体验结果。以下具体状态机、控制映射和恢复细节是为实现这些结果提出的制作方案，未声称是现有接口；数值在代表场景和真机验证后记录。机制不从美术像素推导，运动与碰撞仍由固定步长纯 Dart 模拟负责。

**English:** The experience outcomes are confirmed requirements. Detailed states, controls and recovery below are production proposals, not existing interfaces. Tune values through representative scenes/device testing. Fixed-step pure Dart simulation remains authoritative for movement and collision.

### 6.1 地面移动、高处坠落与检查点 / Ground traversal and high falls

**中文：** 普通路段保留左右移动、Ground Jump、Coyote Time、Jump Buffer 与可变跳跃高度，通过真实台阶、坡道和桥逐步爬升。高处无保护坠落必须判失败并返回最近有效检查点；尚无检查点时回到本关起点。普通跳跃落地和设计允许的短落差不失败。

**English:** Retain left/right movement, Ground Jump, Coyote Time, Jump Buffer and variable jump height on ordinary terrain. Unprotected high falls fail and return to the latest checkpoint, or the stage start before any checkpoint. Ordinary jumps and authored short drops remain safe.

**制作方案 / Proposed contract:** `supported → airborne → descending → landed / rope-caught / failed`。记录一次无支撑过程的下降距离，并区分落地、有效抓握和已连接绳索；触达不可恢复的高坠界限或致命下边界后只结算一次失败。阈值必须容纳最大正常跳跃及设计短落差，不按屏幕边界、相机位置或绝对海拔判死。同 tick 的落地、绳索保护与失败判定顺序要确定且有边界测试。

Track unsupported descent while distinguishing landing, valid grip and attached-rope protection. Resolve one failure at the configured fatal-fall boundary. The threshold must accommodate normal jumps and intended short drops, independent of the camera or absolute altitude. Define and test deterministic ordering for simultaneous landing, rope protection and failure.

**验证 / Verify:** 正常长按跳跃、边缘滑落、逐层短落差、一次高坠、崖面脱离、绳索拦截、同帧碰撞；不会重复增加死亡数或借转区清除坠落风险。 / Normal full-height jumps, edge slips, stepped drops, high falls, detached climbing, rope catches and same-tick contacts; no duplicate death count or transition exploit.

### 6.2 断桥、桥与镜面光桥 / Gaps, bridges and light bridge

**中文：** R01 的断桥跳跃使用现有运动能力，起跳与落点可见；完整桥和光桥必须跨越真正的缺口。优先复用 5-1 的 Folding Bridge & Dovetail Catch、Paper Mirror & Light Bridge；罗盘桥属于可选复用，未被本关明确指定为必需。R02 使用对应雪景资产，积雪不能盖住铰链、锁扣、镜面、接收器或金色激活标记。

**English:** R01 gaps use existing movement with visible takeoff/landing surfaces. Reuse the Folding Bridge & Dovetail Catch and Paper Mirror & Light Bridge for meaningful crossings. A compass bridge is optional, not an additional requirement. Snow must preserve hinges, catches, mirrors, receivers and activation marks.

**中文：** 保持所选组件版本的倾斜/相对旋转、校准、稳定锁定和检查点语义；光桥仍按原机制对准并锁定，不因手持火把熄灭而消失，也不自动改为语音控制。桥区的运动传感器与仍需工作的火把声音输入分别持有生命周期，互不抢占。旧地图的参数和行为不随本关换皮改变。

**English:** Preserve the selected versions' tilt/relative-rotation, calibration, latch and checkpoint semantics. Torch expiry does not disable the light bridge, and the bridge does not become voice-controlled. Keep bridge motion input and required torch capture independent without changing older maps.

### 6.3 碎裂岩台 / Cracking ledges

**中文：** 复用“踩上 → 可见裂纹预警 → 坍塌”的现有规则，适配湿岩和雪覆岩台。雪层要同步裂开，不让完整雪壳假装仍可站立。首个岩台有安全出口；检查点与营地不放在会碎裂的平台上。恢复到检查点时按所属挑战重置完整岩台和计时，不保留导致出生即坠落的相位。

**English:** Reuse contact, visible warning and collapse with wet/snow-covered skins. Snow breaks with the supporting rock rather than implying a remaining floor. Teach beside safe footing; never place a checkpoint/camp on a collapsing ledge. Restore the relevant encounter to an intact, safe phase.

### 6.4 落石躲避 / Rockfall avoidance

**中文：** 新增有明确源头、预警、运动路径和躲避位的落石。先在安全处看见岩缝碎屑/阴影或高处石块松动，再进入路径；玩家选择等待、躲入掩体或在空档通过。落石是实际运动危险，装饰碎屑无碰撞。制作起始方案为实际石块接触失败，具体碰撞形状与可避时间经试玩调整。

**English:** Add rockfalls with a visible source, warning, bounded path and usable refuge. Introduce debris/shadow or loosening rock from safety before requiring waiting, sheltering or crossing between events. The actual rock is hazardous; decorative particles are not. Initial proposal: physical contact fails the run, with collision and response time tuned through play.

**状态 / States:** `idle → warning → falling/rolling → impact → clear/rearm`。轨迹、速度、周期/单次触发、源与终点都为有界作者数据；不能每个渲染帧随机出生。高速接触需连续碰撞检查，预警和碰撞在暂停时一起停，恢复时从明确安全相位开始。

Bound path, speed, timing and endpoints in authored data. Avoid rendering-time random spawns; prevent high-speed tunnelling. Pause warnings and collision together, and restore an explicit safe encounter phase.

### 6.5 发声点燃手持火把 / Sound-lit hand-held torch

**中文：** 从 R02 开始，玩家在安全位置完成声音准备后，以普通音量短声点燃手上的火把。复用 5-1 随身照明的触发、有限时长和刷新思想，光源改为手持火焰；不是仅将头灯图片贴到手上。建议状态为未点燃、燃烧、将熄、熄灭；新短声刷新到有界完整时长而非无限叠加。5-1 的六秒只可作对比参考，不预设为雪山定值。

**English:** From R02, a short ordinary-volume sound lights the hand-held torch after safe audio preparation. Reuse personal-light activation, bounded duration and refresh concepts, with a real hand/flame anchor. Proposed states are unlit, burning, fading and extinguished; sounds refresh rather than accumulate unlimited time. The cave's six seconds is a reference, not fixed alpine tuning.

**中文：** 火把提供近身暖光和空间辨识；不默认提供攻击、抗寒数值、融雪或抗风能力。熄灭后仍看得见必要落点与危险，不强迫黑屏盲跳；照明范围采用逻辑距离，不随镜头缩放改变。火把不是开启光桥的光源，也不是持续声音抗风的资源条。

**English:** The torch supplies local warm light and readability, without automatically adding combat, temperature, melting or wind resistance. Essential hazards remain readable when it expires. Use logical light bounds independent of zoom. Torch fuel does not power the light bridge or represent storm resistance.

### 6.6 雪崩躲避 / Avalanche avoidance

**中文：** R04 新增明确预告的雪崩：高处雪面变化、落雪粉尘和可视方向共同提示危险，声音只能辅助。路线提供岩壁掩体/安全凹处或明确可完成的穿越空档。先单独教会躲避，再考虑与普通跳跃组合；不把首次雪崩和首次持续发声教学压在同一瞬间。

**English:** R04 avalanches need visible snow movement, powder and direction warnings, with audio as support. Provide verified shelters or achievable crossing windows. Teach avoidance before combining it with jumps; do not introduce avalanche and sustained-sound rules simultaneously.

**制作方案 / Proposed contract:** `idle → warning → moving-front → settling → clear`。真正危险是有边界的雪崩前沿/运动体，背景雪粉是表现层；碰到危险体失败，站在定义的掩体内安全。首版用作者路径与时序，不做全山雪体物理。触发范围、掩体、碰撞高度、预警与重复方式必须一起校验，任何恢复点不能位于下一瞬间就被扫过的位置。

Use a bounded hazardous front distinct from background powder. Contact fails; authored shelters protect. Start with deterministic authored motion rather than a whole-mountain snow simulation. Validate triggers, shelters, collision, warning and repetition together so recovery never spawns into an unavoidable sweep.

### 6.7 持续发声抵抗强暴风雪 / Sustained sound against blizzards

**2026-09-29 playtest revision:** Resistance belongs to a dedicated, fully snow-covered Slope. It is active only while the traveller stands on that slope inside the authored Blizzard region. Left/right movement follows the incline; voice counters downhill wind. Jumping ledges, airborne movement, Climb Walls and Safety Rope hangs have no resistance requirement. This supersedes the earlier upper-face prototype. The later horizontal-authoring decision removes Blizzard from the Web palette; legacy documents remain supported by the shared runtime.

**已确认结果 / Confirmed outcome:** 玩家在指定强暴风雪区持续发声，与风雪对抗；停止或不足时受到反向推力，可能被吹离立足点并高坠。持续发声不是自动向上飞行，也不直接移动角色。

The player sustains sound in marked blizzard stretches. Without sufficient input, opposing wind can push the traveller off footing into a fatal fall. Sound resists force; it does not levitate or automatically move the character.

**制作方案 / Proposed contract:** `outside/sheltered → preparing → resisting ↔ losing-resistance → exposed`。短暂合格声音不锁定永久免疫；有效持续输入将推力降低到玩家可控的范围，停止后经可见的短缓冲逐步恢复反向推力。风向以世界中明确的箭向/飘雪与区段配置为准，不随玩家转身或松开方向键立即翻转；“反向”解释为阻碍本段前往上方出口的推进方向。

Sustained valid input reduces wind to a controllable level without permanently latching immunity. A visible short release grace lets force return progressively. Author wind direction in world space and show it through snowfall/cues; it opposes progress through that stretch rather than flipping whenever the character faces the other way.

**中文：** 推力只在本区应用，有加速度和速度上限，不能通过火把状态推断。区域设计成多个短暴露段，中间可避风喘息；“持续”指穿越暴露段时保持普通音量的声音，不要求全关不间断喊叫。可见反馈区分输入有效、缓冲将尽、正在被吹动。阈值、缓冲、每段时长和推力都待测，发声更大不无限增强保护。

**English:** Apply bounded force only inside the storm volume, independently of torch state. Use short exposed stretches separated by breathing shelters. Sustained means ordinary-volume sound during exposure, not uninterrupted shouting throughout the stage. Show valid input, grace expiry and pushback distinctly; tune thresholds, grace, stretch duration and force without rewarding unlimited loudness.

**中文：** 普通静音/玩家主动停止与权限失效、采集断流是不同状态。后两者应暂停挑战并提示恢复，不以“玩家没有发声”继续把角色吹死。正常停止发声仍按已确认机制受风。雪崩避难位与抗风喘息位不必相同，但必须明确哪些危险受到阻挡。

**English:** Distinguish intentional silence from revoked permission or missing capture. Hardware failure pauses the challenge for recovery rather than killing the player as if silent; ordinary silence still restores wind as designed. Make each shelter's protection explicit.

### 6.8 峭壁攀爬、声音打钉与安全绳 / Cliff climbing, pitons and rope

**中文：** R05 是新的攀爬模式，不把走路姿势竖直平移当作攀爬。只在明确可攀崖面/抓点进入，限制在有界路线；上下移动、停握与翻上安全平台需要真实状态、碰撞和接触点。地面 Movement Intent 的既有含义保持不变，新增攀爬意图独立建模。

**English:** R05 adds a real climbing mode, restricted to authored surfaces/holds, with movement, holding and mantling states and actual collision/contact. Preserve existing Movement Intent semantics and model climbing intent separately.

**输入建议，待原型选择 / Proposed controls, to validate:** 普通地面保持左右与跳跃；进入攀爬后显示上下攀爬/停握的情境控件，桌面作者入口提供对应键位。发声仅负责在合格位置打入固定钉，不把声音同时解释为上攀。具体按钮、进入/退出和可访问性映射在最小可玩片段验证，不能静默重绑所有旧关卡。

Keep ground controls unchanged. Contextual up/down/hold controls and equivalent author keys are candidates during climbing. Sound places a piton at an eligible point; it does not simultaneously command upward movement. Validate exact controls and accessibility without remapping older stages.

| 状态 / State | 规则与反馈 / Rule and feedback |
| --- | --- |
| 未连接 / Unprotected | 显示首个可达固定点；从抓点脱离仍可能坠落。首次教学点靠近安全平台。 / Show a reachable first anchor; detaching can cause a fall. Teach next to safe footing. |
| 固定点可用 / Anchor eligible | 必须在当前可达打钉点、稳定抓握并完成声音准备；显示明确提示。 / Require a reachable socket, stable grip and ready sound input. |
| 打钉 / Placing | 一次新短声提交一次动作；连续同声不批量打钉，不作用于远处固定点。 / One fresh short sound submits one action, without repeated or remote placement. |
| 已连接 / Protected | 成功后钉固定于岩面、安全绳连续连接安全带；逻辑保护与成功反馈一致。 / Anchor, rope and harness connect visibly, with protection and feedback committed together. |
| 停挂/拦截 / Held or caught | 已连接时失手由绳索限制在安全范围，不继续自由落体或按高坠失败；能回到可攀状态。 / Rope arrests a slip within a safe envelope, without fatal freefall, and permits recovery to climbing. |
| 换固定点 / Transfer | 新固定点确认连接后才解除旧保护，不出现换点空窗；距离不足时停在可达范围，不自动断绳。 / Attach the next anchor before releasing the previous one; stop at reach limits rather than severing the rope. |
| 离开峭壁 / Exit | 确认脚下稳定地面后收绳、恢复普通控制；不在空中解除保护。 / Stow and restore ground controls only after reaching stable footing. |

**中文：** “打入固定钉后不会坠落”落实为 **有效连接期间不会发生致命自由坠落**；绳索可有短而受控的收紧/停挂表现，但不把玩家摔回山脚。保护不是限时效果，不要求持续发声维持，不设未预告断绳。首版不增加摆荡、抓钩、绳索弹射、随机断钉或体力耗尽；绳索是有界确定性约束，不必引入新的刚体引擎。

**English:** Once attached, the player cannot suffer fatal freefall while that connection remains valid. A short controlled catch is possible, without dropping to the foothills. Protection has no timer, vocal upkeep or surprise rope break. Initial scope excludes swinging, grappling, launching, random anchor failure and stamina depletion; use bounded deterministic constraints.

**中文：** 固定钉是本次攀爬中的保护，不自动等于永久检查点。暂停/继续保留有效连接，保存退出与进程恢复遵循第 9 节的安全锚点规则；只保留已持久化的钉状态。R05 首版不叠加雪崩直接冲击绳索或未知落石伤害，避免“有绳仍坠亡”破坏教学；后续组合需要明确规则与验收。

**English:** Pitons are run-time protection, not automatically permanent checkpoints. Pause preserves attachment; persistent continuation follows section 9 and retains only captured anchor state. Initially keep avalanche impacts and unrelated rockfall rules outside the cliff lesson; later combinations require explicit semantics.

### 6.9 三种声音用途与输入生命周期 / Three sound roles and lifecycle

| 用途 / Role | 所需输入 / Input | 不得发生 / Must not happen |
| --- | --- | --- |
| 火把 / Torch | 合格短声事件，刷新有界照明时间。 / Qualified short event refreshes bounded light. | 全局广播给所有机关或永久累加时长。 / Global activation or unlimited duration. |
| 抗风 / Wind resistance | 有时效的持续输入状态，缺少新的有效样本时失效。 / Fresh sustained state that expires without valid samples. | 把一次短声脉冲锁成永久抗风，或把旧缓冲当新输入。 / Latching immunity from one pulse or stale buffers. |
| 打钉 / Piton placement | 在合格固定点的新起音/短声；重新安静后才能再触发。 / Fresh onset at an eligible socket, with rearming. | 到达固定点前发出的声音被排队后自动打钉。 / Queuing earlier sounds for later placement. |

**中文：** 复用校准与原生采集经验，不把洞穴针对流水的检测阈值直接当作风雪检测方案。现有输入检测声音特征而非词义；不新增必须说出的关键词。持续抗风需要独立验证平稳声音、自然短暂停顿、过载、无样本和释放，不能只复用短声事件计数。R04 的持续抗风不自动“打钉”；R05 用到短声时可同时刷新火把，但不消耗同一事件造成互相抢占。若持续声音期间需要自动续灯，应作为明确的有界配置验证，不作为隐藏奖励。

**English:** Reuse calibration/capture experience, not cave water thresholds as a proven storm detector. This is sound-feature detection, not word recognition. Validate steady sound, natural gaps, clipping, missing samples and release separately from pulse counting. Storm input cannot place pitons; eligible piton sounds may also refresh light through explicit routing. Any sustained-sound torch refresh needs its own bounded, documented rule.

**中文：** 新会话先在安全位置显示安静校准；可沿用当前两秒有效样本窗口作起点，期间冻结相关玩法计时、风力与危险。暂停、死亡、后台、失焦、离区和场景演出释放采集并清除旧输入；恢复保持暂停直到 Continue，再重新准备。拒绝权限/硬件不可用时显示原因、重试和返回，不伪造成功。普通手机使用真实声音，等效按键/滑块留给作者入口并标注来源。

**English:** Prepare new sessions safely, using the current two-second valid-sample calibration as a starting point while relevant gameplay is held. Pause, death, background, focus loss, transitions and scenes release capture and stale inputs. Restore paused, then prepare after Continue. Explain denial/unavailability without fabricated success. Keep equivalent controls in clearly identified author tools.

## 7. 营地与登顶演出 / Camp and summit scenes

### 7.1 帐篷、握手与热茶 / Tents, handshake and hot tea

**已确认动作 / Confirmed beats:** 营地有多个帐篷；主角与专业夏尔巴登山者握手；NPC 倒热茶、把茶递给主角；NPC 走出帐篷为主角指示继续上山方向。不能省略倒茶与递茶，只展示两个静止人物。

The camp contains multiple tents. The Sherpa mountaineer shakes hands, pours hot tea and offers it, then walks outside to point uphill. Two static figures do not fulfil these actions.

**制作顺序建议 / Proposed sequence:** `safe approach → tent entry → handshake → pour → offer/receive → brief warm pause → set cup down → NPC exits → point uphill → restore control`。主角喝茶和放杯用于连接已确认动作，时长待分镜选择；不新增长篇对白或玩家必须完成的端杯小游戏。帐篷剖面/前景遮挡须让动作可见，两个角色脚下有实地，壶嘴、茶流、杯口和双手接触一致。

A short drink/cup-return connects the required actions, with timing decided in storyboards. Do not add a lengthy dialogue tree or mandatory cup-control minigame. Tent layers must reveal the scene; keep feet grounded and align kettle, stream, cup and hands.

**中文：** 演出前收起影响动作的火把和工具。演出由一个明确控制所有者驱动，锁定普通移动/跳跃和声音机关，保留暂停、设置、保存与退出。营地不受落石、雪崩或致命风力影响。NPC 指向真实的下一段上山路线，镜头让玩家看见目标；结束后先清空旧按键再恢复控制。

**English:** Stow obstructing props before the scene. One controller owns the choreography while movement, jumping and sound mechanics are suspended; retain pause/settings/save/exit. Keep the camp safe from hazards. Point to the actual next route, then clear stale input before returning control.

**制作建议 / Proposal:** 首次与重玩均可跳过营地演出；跳过只把双方和壶杯放到一致的安全结束状态、记录本段演出完成并恢复控制，不跳过 R04/R05 或整关。暂停菜单复用现有面板，不另建一套 UI。

Allow skipping on first play and replay by resolving actor/prop state to the safe scene end. It does not skip later gameplay or complete the stage. Reuse the existing paper menu.

### 7.2 登顶与日出 / Summit and sunrise

**中文：** R05 后保留玩家实际翻上或走上最终峰顶的动作。抵达稳定的最终登顶触发点后，关闭致命危险和声音任务，进入“站稳 → 风雪渐退/云隙展开 → 太阳升起 → 山体受光变化 → 主角看向远景”的安全演出。具体镜头和长度在 S02 中选定，不能直接沿用 5-1 的 105 秒航程。

**English:** Require the actual final mantle/walk onto the summit. At stable summit footing, end hazards and vocal tasks, then stage arrival, easing weather/clouds, sunrise, changing mountain light and the traveller's outlook. Choose framing/duration in S02 rather than inheriting the cave's voyage time.

**完成方案 / Proposed completion contract:** 最终登顶记录“已到达，演出待完成”；日出正常结束或玩家在登顶后选择跳过，统一进入可恢复的完成提交，再显示原有结算界面。只结算一次。演出中途退出可恢复，不丢失已登顶结果；R01–R05 的分区出口、营地演出和调试直达不触发正式完成。

Record summit arrival with the scene pending. Scene completion or a post-arrival skip resolves the same recoverable, once-only completion transition before the existing result UI. Interruptions preserve arrival; intermediate exits, camp scenes and inspection shortcuts never grant normal campaign completion.

## 8. 音景、提示与可读性 / Audio, cues and readability

**音景候选 / Proposed soundscape:** 雨打岩石与脚步 → 雪地脚步、风和火焰 → 帐篷挡风、布料、倒茶与杯响 → 强风与雪崩层次 → 崖面工具/绳具 → 日出时风渐缓。是否加入轻配乐待试听；不把洞穴的纯水声结论当作本关音乐禁令。

Rain/rock footsteps lead to snow, wind and torch; camp cloth/pouring/cups provide warmth; upper storms, tools and rope lead to softer summit wind. Optional music awaits audition; cave audio decisions do not impose a new-stage music ban.

- **防自触发：** 风声、火焰、雪崩和打钉效果不能驱动自身输入；扬声器、耳机、音量和背景噪声分别验证。并行播放/采集失效时记录实测原因，不单纯关闭所有音景就宣称达到设计。 / **Feedback:** Test weather, torch, avalanche and tool audio against self-activation across output conditions; do not claim success by silently removing all ambience.
- **连续性：** 动画换帧、NPC 起身或镜头换段不能重新启动整段背景音；真正天气/区域变化才交叉淡化。暂停、设置音量和麦克风释放顺序需检查。 / **Continuity:** Animation/camera updates do not restart ambience. Crossfade meaningful changes and verify pause/settings/capture ordering.
- **提示：** 沿用上方简短提示与可见标记，分别说明短声点火、持续抗风、合格点短声打钉；不能只用同一“Make a sound”解释全部机制。 / **Cues:** Distinguish short ignition, sustained resistance and eligible-socket placement rather than one generic sound instruction.
- **保护状态：** 未连接、已连接、绳索承重有可见区别；打钉成功音效只能在实际连接成功后播放。 / **Protection:** Show disconnected, attached and loaded-rope states; success audio follows real attachment.
- **公平性：** 雨雪/日出光晕不遮挡落点、危险前沿、固定点和人物；不能只用无天气的检查截图证明可玩性。 / **Fairness:** Verify normal weather/lighting visibility, not just clear inspection mode.

## 9. 检查点、演出节点与存档 / Checkpoints, scene milestones and saves

### 9.1 位置与身份 / Placement and identity

**制作建议 / Production proposal:** 至少评估山脚教学后、雪线声音教学前、营地前/后、上部风雪挑战前、峭壁入口与长峭壁中的稳定岩台、最终峰顶的恢复需求。这是候选位置清单，不预设固定检查点数量；以失败成本、有效挑战和安全准备空间决定。高坠不应反复重播已完成的长演出。

Evaluate recovery after foothill teaching, at the snowline, around camp, before upper storms, at cliff entry/intermediate safe ledges and at the summit. This is a placement inventory, not a fixed checkpoint count. Measure replay cost and avoid repeatedly replaying completed scenes after a fall.

**中文：** 明确区分普通检查点、临时绳索保护点、演出内部节点、分区出口与整关终点。沿用“保存并离开保存最近有效恢复点”的用户语义，不承诺任意半空位置都可持久化；暂停/继续可以保留当前受保护状态。新增保存字段须显式版本化，不能只隐藏一盏检查点灯就声称支持演出或悬绳续玩。

**English:** Distinguish checkpoints, temporary rope anchors, scene milestones, region exits and final completion. Save and leave persists the latest valid recovery point, not arbitrary midair position; pause can retain the current protected state. Version new persistence explicitly rather than disguising ordinary checkpoints as cinematic/hanging continuation.

### 9.2 恢复方案 / Proposed recovery matrix

| 对象 / Object | 死亡、保存退出或重启后的规则 / Recovery rule |
| --- | --- |
| 玩家与镜头 / Player and camera | 最近有效安全点，稳定构图；进程恢复先暂停，Continue 后再准备声音。 / Safe latest anchor, stable framing and paused relaunch before audio preparation. |
| 桥与已锁机关 / Latched mechanisms | 保留恢复点捕获的状态，回滚其后操作；回访同一点不默认重新快照。 / Retain captured state and roll back later actions; revisiting does not imply recapture. |
| 岩台、落石、雪崩 / Ledges, rockfalls, avalanches | 当前挑战恢复到可预测安全起始状态，不在出生点保留即将命中的危险体。 / Restore the active encounter to a predictable safe phase without imminent spawn impact. |
| 火把 / Torch | 建议在雪区恢复时提供有界初始照明和安全准备机会；具体时长待测，不继承墙钟消耗。 / Proposed bounded initial light and safe preparation in snow, without wall-clock decay. |
| 暴风雪 / Blizzard | 不保存“正在发声”；安全恢复/校准阶段停住风力，准备完成才重新按当前输入处理。 / Never persist an active voice state; hold force during recovery/calibration, then evaluate fresh input. |
| 固定钉/安全绳 / Pitons/rope | 只持久化安全恢复点捕获的固定点、连接身份和必要进度；不能还原悬空无绳、连到未知钉或半完成换点。 / Persist captured anchor identity/attachment/progress, never an unsupported half-transfer or unknown anchor. |
| 营地演出 / Camp scene | 建议在演出开始前和指路完成后设置内部安全节点；中断未完成演出可从开始重播或跳过，已完成的不强制重播。 / Proposed before/after milestones; interrupted scenes replay safely or skip, completed ones need not replay. |
| 日出演出 / Sunrise | 保存已登顶与演出节点；恢复为安全山顶观景状态，完成提交幂等。 / Persist arrival/scene milestone; restore safely and resolve completion idempotently. |
| 音频与输入 / Audio and input | 不保存原始录音、设备会话、校准样本、按住的按钮或持续发声标志；丢弃过期缓冲。 / Do not persist raw audio, sessions, calibration, held controls or voice flags; discard stale buffers. |
| 整关重开 / Full restart | 仅清除本关本次运行的检查点、固定点与演出进度；保留不相关关卡记录与设置。 / Clear this run's checkpoints/anchors/scenes while preserving unrelated progress/settings. |

**中文：** 演出恢复同时处理人物位置、控制权、道具所有权与演出进度。茶杯只能有一个所有者，不得重复生成 NPC、漂浮壶杯或继续倾倒旧茶流。换区保存失败保持最后有效恢复记录，显示重试/明确离开选项；不能先显示“已保存”。内容身份包含地图、规则、分区顺序和关键演出配置；不兼容的 5-2 更新只提示重开本关续玩，不删除历史完成或 5-1 存档。

**English:** Restore scene positions, control, prop ownership and progression together. A cup has one owner; do not duplicate actors/props or resume stale pouring. Failed transition saves retain the last valid state with retry/explicit-exit feedback. Hash maps, rules, ordering and relevant scene configuration; incompatible 5-2 continuation must not erase previous completion or 5-1 saves.

## 10. 当前基础、工程边界与交付结构 / Baseline and engineering boundaries

### 10.1 可以复用什么 / Reuse and required extension

**中文：** 下表来自本轮仓库文档与定向源码阅读，不是新运行的应用测试。5-1 已有山坡爬升与竖向镜头相关实现记录；5-2 需要将向上路线作为全关主轴验证，而不是宣称项目从未支持竖向移动。

**English:** This table follows repository documentation and focused source inspection, not newly executed application tests. 5-1 already records slopes/ascent and vertical-camera work; 5-2 must validate upward traversal as the whole-stage structure rather than claiming all vertical capability is new.

| 已有基础 / Existing basis | 5-2 必需工作 / Required 5-2 work |
| --- | --- |
| 固定步长 Dart 移动、碰撞、Ground Jump 与 V2 运行时。 / Fixed-step Dart movement, collision, jumping and V2 runtime. | 高坠合同、攀爬意图/状态、绳索约束、竖向整条路线与镜头验证。 / High falls, climbing state/intent, rope constraints and complete vertical-route/camera validation. |
| 桥、镜面光桥、坡面、`crackingLedge` 与随身灯。 / Bridges, slopes, cracking ledges and personal light. | 雨岩/雪景美术、火把锚点与区域配置；保留原组件版本语义。 / Alpine art, hand-held light and region configuration without changing old versions. |
| 洞穴短声检测、原生采集与音景调度。 / Cave pulse detection, capture and audio coordination. | 风雪下持续声音、短声/持续状态分发、新音景回灌与硬件失效处理。 / Sustained detection, explicit routing, storm feedback rejection and capture-failure handling. |
| 5-1 `SectionedRun` 与观景船的编排、恢复经验。 / Cave stage/scene lifecycle experience. | 本关区域与营地/日出的独立状态；共享必要生命周期，不复制船状态或假定现有清单通用。 / Alpine regions and camp/sunrise states with deliberate shared lifecycle extraction. |
| 共享水粉地形基础与主题元数据。 / Shared gouache terrain and theme metadata. | 显式注册雪山主题、表面/填充/陷阱能力与两端所需导出；不能靠“含头灯”推断画风。 / Explicit alpine identity, terrain/hazard capabilities and required exports, without headlamp-based inference. |
| 现有章节、菜单、设置与检查点继续。 / Existing campaign, menus, preferences and continuation. | 独立 5-2 测试入口、唯一结算及恢复；5-1 后解锁与章节卡片留待验收后。 / Isolated entry, once-only completion and recovery; unlocking and chapter cards follow acceptance. |

### 10.2 ADR 与地图约束 / ADR and map constraints

**中文：** [ADR 0001](adr/0001-use-deterministic-kinematic-player-movement.md) 继续约束运动：纯 Dart 固定步长为权威，Flutter/Flame 和 Web 表现读取状态。安全绳采用确定性约束提案；不增加第二套 TypeScript 物理。若真实原型证明需要改变已接受架构，先记录具体 ADR 取舍，不能在绘制层偷偷处理碰撞。

**English:** ADR 0001 keeps fixed-step pure Dart simulation authoritative. Rope constraints are proposed within that model; no second TypeScript physics system. Any required architecture change needs an explicit ADR decision, not hidden render-layer collision.

**中文：** [ADR 0002](adr/0002-compose-the-official-glowworm-stage-from-v2-sections.md) 与 [ADR 0003](adr/0003-bound-four-continuous-glowworm-regions.md) 的洞穴编排、固定四区、六个检查点和 `512×48` 官方上限属于 5-1 特例；普通 V2 编辑器上限仍为 `128×64`。六个雪山叙事分区不能直接塞入只接受洞穴固定区域的清单，也不能将 `512×48` 对调为 `48×512` 就视为已获支持。

**English:** Cave composition, four-region/six-checkpoint rules and the official `512×48` limit are specific to 5-1; ordinary editor V2 remains `128×64`. Alpine regions cannot simply reuse the cave's fixed-zone manifest, and swapping dimensions does not make a tall map supported.

**制作建议 / Proposal:** 优先评估普通有界 V2 子地图能否组成持续上攀体验。需要多地图/更高区域时，制定明确的官方编排合同、边界、入口出口、跨区高度表现、hash 与保存版本，并以补充 ADR 记录；保留旧洞穴解析与身份。只有实测能改善体验才扩容，不引入无界世界或让 JSON/theme 标志绕过公开校验。本 guide 不修改任何已接受 ADR 或 schema。

First evaluate ordinary bounded V2 submaps. If composition/taller regions are needed, record an explicit official-stage contract and supplemental ADR covering bounds, anchors, altitude continuity, identity and saves while preserving cave compatibility. No unbounded world or public-validator bypass is implied, and this guide changes no accepted ADR/schema.

### 10.3 Web 与公开能力边界 / Authoring and public-support scope

**最新用户决定 / Latest user decision (2026-09-29):** 取消山体兼容 Web 编辑器的要求。5-2 山体采用关卡专用水粉画稿与构图，移除自动拼接的线性多边形轮廓。Web 雪山主题仅提供普通横版关卡可复用的岩石材质、单向石板、坡面、雪景桥和光桥、碎裂岩台及灯等基础元素；提供雨岩和雪景两个横版示例。攀爬墙、固定钉、雪山灾害和高坠区域不再出现在该素材栏，旧地图导入与属性编辑继续兼容。此决定覆盖本指南早期纵向地形复用承诺，不改变官方向上攀登路线。 / Mountains become bespoke official-stage artwork and composition. Web offers horizontal rain/snow materials and ordinary mechanisms, with horizontal examples. Vertical alpine mechanics are no longer palette entries; legacy imports remain compatible. This supersedes earlier vertical authoring commitments while preserving 5-2's upward route.

**中文：** 按通用主题指南，为本关可复用地形/机制定义有界参数和对应素材。共享组件应覆盖 schema/catalogue、Dart 支持、Web 基本放置/属性/撤销重做/导入导出、作者等效声音与真实 Dart 试玩。能在本地画出新主题，不等于已经可以发布或通过 QR/PIN 载入。

**English:** Reusable content needs bounded data and corresponding art. Shared components should span contracts/catalogue, Dart support, basic Web placement/properties/history/round-trip and equivalent-input playtests using the Dart core. Local rendering does not establish public or QR/PIN support.

**中文：** 整关官方编排、营地和日出可以通过经过验证的数据清单制作，不额外承诺通用演出编辑器。新主题选择 UI 与通用预设持久化在通用指南中仍是缺口，实施前重新核对当前状态并按本关需要界定范围。API allowlist 扩展、公开 Publication、远程试玩和上线另行确定并做端到端验证；本关离线通过不自动扩大这些能力。

**English:** Validated manifests may author official composition and scenes without a general cinematic editor. Recheck the shared guide's outstanding theme-selector/preset work at implementation and scope what this stage needs. Public allowlists, Publication, remote playtests and deployment require separately defined scope and end-to-end evidence.

### 10.4 目录、资源与来源 / Paths, resources and provenance

下列目录已落地；正式源图、导出清单、来源记录和两端资源已检查。主题与普通有界分区决策见 [ADR 0004](adr/0004-alpine-ascent-and-reusable-themes.md)。 / These production paths now exist and their exports/provenance are checked. ADR 0004 records explicit themes and bounded region composition.

```text
docs/SWAYBOUND_CHAPTER_5_LEVEL_2_GUIDE.md
art/alpine-ascent/p1/images/
art/alpine-ascent/p1/prompts/
art/alpine-ascent/p1/STYLE_BIBLE.md
art/alpine-ascent/p1/SELECTION.md
art/alpine-ascent/production/masters/
art/alpine-ascent/production/prompts/
art/alpine-ascent/production/manifest.json
art/alpine-ascent/production/README.md
apps/mobile/assets/art/alpine/
apps/web/public/art/alpine/
apps/mobile/assets/levels/alpine-ascent.stage.json
apps/mobile/lib/alpine_main.dart
```

**中文：** 每项资产记录语义 ID、版本、用途/状态、参考图角色、工具与已知模型、日期、完整提示词、原始输出、后处理、来源许可、像素/逻辑尺寸、锚点、透明/发光层、导出校验和使用范围。模型未报告就写未提供，不猜测。原图、概念与正式导出分离，只有本关所需资源随运行加载；保留 5-1 已选资产及记录。

**English:** Track semantic/version/state identity, reference roles, known generation metadata, prompts, originals, processing, provenance, dimensions, anchors, layers, export checks and usage. Do not invent model metadata. Separate concepts/masters/exports, load only required assets and preserve 5-1 references.

**中文：** 正式地形要分别制作平/上坡/下坡表面和内部填充，共享世界纹理相位；洞口、空洞和平台底下仍为空气。雨雪粒子、绳索、灯光与高地图按视口裁剪，纹理与角色状态按需要缓存/释放。记录解码内存和最重场景帧时间，60 FPS 可作性能目标但不是当前承诺或已通过事实。

**English:** Build separate flat/up/down surfaces and shared interior fill with stable texture phase, preserving holes and finite platforms. Cull/cache/dispose weather, rope, lights and tall scenes deliberately. Record decoded memory and demanding-scene frame times; 60 FPS is a proposed target, not a verified result.

## 11. 完整制作顺序 / Full-production sequence

**中文：** 下列是第 3 步的内部顺序，不替代第 2 步用户选图，不额外拆成逐项等待批准的开发阶段。执行前读取 Issue #55 全文/评论，检查分支与未提交工作，并选择当时真正匹配任务的 Flutter/Dart skills。

**English:** These are internal steps of full production after art selection, not new routine approval gates. Before implementing, read Issue #55/comments, inspect the branch/worktree and load only skills matching the actual work.

1. **基线与合同：** 记录旧关卡/存档、确认内容身份，选择地图编排与攀爬输入，定义新增状态、参数、支持版本和必要 ADR。 / **Baseline/contracts:** Protect old content/saves; decide identity, composition, climbing input, states, bounds and required ADRs.
2. **代表片段：** 用一小段竖向地形同时验证高坠/镜头、火把、落石，再单独验证持续发声抗风与打钉/绳索；通过后扩展。 / **Risk slices:** Prove vertical traversal/falls/camera, torch and rockfall, then sustained wind resistance and piton/rope behaviour before expansion.
3. **正式资产：** 依据已选母版完成场景、主角动作、NPC、地形、机关、天气、道具与声音，实际检查接触和手机尺度。 / **Assets:** Produce the selected scenes, animations, terrain, hazards, weather, props and audio with runtime contact/scale review.
4. **完整地图：** 串联 R01–R06，完成首次教学、组合、恢复点、营地与日出、正式入口和唯一结算。 / **Whole route:** Join all regions with teaching, combinations, recovery, scenes, normal entry and completion.
5. **兼容与工具：** 贯通相关共享合同和作者入口，验证旧关卡、旧存档与当前支持边界；隔离调试直达存档。 / **Compatibility/tools:** Deliver relevant shared/authoring support, legacy regressions and isolated inspection saves.
6. **交付前检查：** 完成相关完整检查、实际渲染检查和正常入口构建，给出整关版本、进入方式、已知限制、准确测试结果与用户试玩重点。 / **Handoff:** Run relevant checks, inspect rendering, build the normal entry and deliver a complete version with honest evidence.

**中文：** 发现硬件或核心设计不可行时，提交具体复现、原因/假设和仍保留原意的备选方案。普通修复自主推进；改变菱形兜帽身份、取消某个已确认分区/机制或用不同核心玩法替代，需要用户决定。没有固定工时或截止日承诺。

**English:** For material feasibility problems, present reproduction, cause/hypothesis and concrete alternatives preserving the intent. Continue routine fixes independently; identity or core-scope changes require a user decision. No fixed labour budget or deadline is assumed.

## 12. 验证、验收与用户迭代 / Verification and acceptance

### 12.1 专项验证矩阵 / Focused verification matrix

| 范围 / Area | 必须验证 / Required cases |
| --- | --- |
| 竖向路线 / Vertical route | 六段可达、局部下降/回头、顶部/底部构图、小屏 HUD 遮挡、转区不误完成。 / Reachability, descent/backtracking, framing, small-screen HUD and non-final exits. |
| 高坠与保护 / Falls/protection | 正常跳跃无误杀、高坠只失败一次、钉前/钉后失手、换钉无保护空窗、绳长边界与稳定退出。 / Safe jumps, single fatal-fall result, pre/post-anchor slips, protected transfers, rope limits and safe exit. |
| 桥与岩台 / Bridges/ledges | 雨/雪外观下真实桥面、旋转对准与锁定、火把熄灭不撤桥、岩台预警/坍塌/恢复。 / Real surfaces, alignment/latching, torch independence and warning/collapse/recovery. |
| 落石/雪崩 / Rockfall/avalanche | 提前预警、可执行躲避、真实掩体、高速碰撞、暂停与安全重置；背景雪尘无误碰撞。 / Warnings, attainable avoidance, shelters, swept contact, pause/reset and non-hazard decoration. |
| 持续声音 / Sustained sound | 单短声不永久抗风、稳定声音有效、短暂停顿与释放、过载/断流/拒绝权限、停止后风力恢复。 / No pulse latch, stable input, gaps/release, clipping/dropout/denial and returning wind. |
| 声音路由 / Sound routing | 火把与桥传感器并行；打钉仅当前合格点；自身风声/火焰/雪崩/钉声不误触发。 / Concurrent sources, eligible-only pitons and rejection of game-audio feedback. |
| 营地 / Camp | 握手、倒茶、递茶、出帐篷指路均可见；每一拍暂停/退出/重启/跳过，道具不重复。 / All required gestures and interruption/relaunch/skip at each beat, without duplicate props. |
| 日出 / Sunrise | 真正登顶后才演出；首次/重玩跳过、保存失败、退出重启与唯一完成。 / Actual arrival, skip on first/repeat play, save failure, relaunch and once-only completion. |
| 存档 / Persistence | 检查点前后状态、未保存固定钉回滚、演出前后节点、内容版本变化、不相关记录保留。 / Snapshot rollback, uncaptured anchors, scene milestones, version changes and unrelated saves. |
| 画面与性能 / Visual/performance | 正常天气可读性、服装身份、手脚/壶杯/绳锚点、持续上移背景、最重风雪+火把场景、减少动态效果。 / Weather visibility, identity/contact, moving scenery, peak storm/light cost and reduced motion. |
| 平台 / Platforms | iPhone 与 Android 分开记录；合成输入、浏览器、模拟器、构建、安装和真机通关不混写。 / Separate hardware/platform evidence from synthetic, browser, simulator and build/install results. |

### 12.2 实现阶段命令 / Commands for implementation

**中文：** 第 3 步已运行下列检查，精确工具链、结果与未验证项见 [制作记录](ALPINE_PLAYTEST.md)。本地 SDK 位于 `/Users/rione1/flutter`，需设置 `SWAYBOUND_FLUTTER_SDK`；Node 配置同记录。真机启动由用户执行。

**English:** These checks were run for production; the worklog records exact toolchain overrides, results and omissions. Device launch remains with the user.

```bash
bash scripts/node-tool.sh npm run check
bash scripts/node-tool.sh npm run test:desktop-playtest --workspace @journalocracy/web
bash scripts/flutter-tool.sh analyze --no-pub
bash scripts/flutter-tool.sh test --no-pub
bash scripts/alpine/build-preview.sh
bash scripts/flutter-tool.sh build ios --profile --no-codesign --no-pub --target lib/alpine_main.dart
```

新资产、地图、音频复现检查已纳入 `check:alpine`；专项路线测试经过真实固定步长物理。截图测试设置演出状态以核对构图，不能代替路线测试、浏览器试玩或真机性能证据。 / `check:alpine` verifies art, maps and audio. Route tests traverse production fixed-step physics. Staged painter captures verify composition, not traversal, browser interaction or device performance.

### 12.3 整关完成清单 / Definition of done

以下仍作为用户最终验收清单；实现与自动验证状态单独记录在制作记录中。正式章节入口按用户要求延后。 / Keep these as final user acceptance items; the worklog records implemented and automated evidence separately. Campaign entry is intentionally deferred.

- [x] 用户选定主角登山装束与场景方向，菱形兜帽身份和 5-1 水粉绘本风格一致。 / Alpine outfit and references are selected and preserve the diamond-hood identity/style. — 2026-09-29: “全部采用当前方向”; see the P1 selection record.
- [ ] 无雪雨岩山脚、积雪山腰、帐篷营地、上部攀登、峭壁与日出六段全部可从正式入口体验。 / All six regions work from the normal entry.
- [ ] 通关主轴真实向上，普通跳跃、下落、爬墙与镜头均有可读、可控的实际表现。 / Upward progression, jumps, falls, climbing and camera are readable and controllable.
- [ ] 高坠回检查点、断桥/旧桥/光桥、碎裂岩台、落石和雪崩满足已定义规则。 / Falls, crossings, bridges, ledges, rockfall and avalanche meet their contracts.
- [ ] 短声点燃手持火把、持续发声抗风、合格点短声打钉三种用途可靠且不串扰。 / The three sound roles work reliably without cross-triggering.
- [ ] 固定钉与安全绳真实保护已连接主角，不误判致命坠落，也不依赖持续发声维持。 / Attached pitons/rope prevent fatal falls without vocal upkeep.
- [ ] 夏尔巴 NPC 的握手、倒热茶、递茶、出帐篷指路完整且接触自然。 / All required NPC gestures are complete and credible.
- [ ] 登顶日出演出完整，可暂停/恢复/跳过，正式完成只发生一次。 / Sunrise supports its lifecycle and once-only completion.
- [ ] 正常天气下地形、落点、危险、绳索与交互提示经过实际画幅检查。 / Normal-weather gameplay is visually verified at phone scale.
- [ ] 暂停、后台、死亡、断流、权限失败、保存失败和重启恢复经目标设备验证。 / Lifecycle and failure/recovery paths are device-verified.
- [ ] 5-1 与更早关卡、设置、完成记录和兼容存档无意外回归。 / Earlier content, settings and records have no unintended regression.
- [ ] 本关约定的作者工具/组件支持经过真实往返与试玩，未支持路径明确说明。 / Agreed authoring support round-trips/plays; unsupported paths are explicit.
- [ ] 相关完整检查、实际截图/录像、资源来源、设备和性能记录齐全，未验证项明确。 / Checks, visuals, provenance, device/performance evidence and omissions are recorded.
- [ ] 用户试玩完整版本，反馈已修复复验或明确接受保留项，记录最终版本与范围。 / User tests and accepts a specific build with resolved or accepted limitations.

### 12.4 用户交付与反馈记录 / Handoff and feedback

交付完整版本时列出 commit/内容身份、设备与构建类型、正式进入路径、保存兼容影响、已知限制，以及以下五个重点： / Deliver commit/content identity, device/build, normal entry, save impact, limitations and five observations:

1. **上攀与失败：** 是否看清下一落点，高坠是否公平，检查点重玩成本是否合理。 / **Traversal:** Landings, fair falls and replay cost.
2. **声音：** 火把/抗风/打钉的区别、正常音量、喘息间隔、自播放误触发。 / **Sound:** Distinct roles, ordinary volume, breathing gaps and audio feedback.
3. **绳索：** 连接是否清楚，失手保护、换点、暂停后继续是否可信。 / **Rope:** Clear attachment, catches, transfers and resume.
4. **美术与演出：** 菱形兜帽装束、雨雪地形、握手茶杯动作和日出是否达到选图方向。 / **Art/scenes:** Identity, weather terrain, contact choreography and sunrise.
5. **整关稳定性：** 暂停、后台、保存/重启、帧时间、声音连续性。 / **Stability:** Lifecycle, persistence, frame times and ambience.

**记录模板 / Record template:** `版本/设备 → 区域与步骤 → 预期 → 实际现象 → 截图/录像 → 原因或待验证假设 → 修复 → 自动回归 → 用户复测 → 状态`。先处理崩溃、卡关和数据，再处理控制与可读性，最后打磨动作与节奏；保留已经接受的局部设计。 / Record version/device, region/steps, expectation, observation, evidence, cause/hypothesis, fix, regression, user retest and status. Prioritise blockers/data, controls/readability, then polish, preserving accepted work.

## 13. 未决项与需求追踪 / Open decisions and traceability

### 13.1 不阻碍本轮 guide 的未决项 / Open items for later stages

| 未决项 / Item | 解决阶段与方法 / Resolution |
| --- | --- |
| 正式名称、内容/theme/asset pack ID / Final identities | 已实现：`alpine-ascent`、`alpine-gouache-v1` 与四个 `alpine-*` theme。 / Resolved in contracts and the isolated stage manifest. |
| 装束、配色、NPC 母版、演出镜头 / Art and framing | 已解决：2026-09-29 当前方向全部选定，保持菱形兜帽与已选基线。 / Resolved: all current directions selected on 2026-09-29; preserve hood identity and baseline. |
| 攀爬进入/退出、上下控制与停握 / Climbing controls | 已实现独立 Up/Down 意图、接触入墙与支撑面翻越，等待真机手感反馈。 / Separate Up/Down intent, contact entry and supported mantles implemented; device feel pending. |
| 火把在双手攀爬时如何收纳 / Torch during climbing | 第 2 步动作示意与第 3 步接触/照明原型共同确定。 / Resolve through poses and runtime contact/lighting. |
| 高坠阈值、风力、声音阈值/缓冲、火把时长、钉距/绳长 / Tuning | 专项原型和真实路线记录；不从概念图或旧关卡常量直接认定。 / Measure risk slices/routes rather than treating art or old constants as proof. |
| 地图边界、分区文件与保存版本 / Composition/save version | 已解决：四份 32×64 攀登地图、两份 32×18 演出地图、带 hash 的独立清单与恢复记录；见 ADR 0004。 / Resolved: four 32×64 traversal maps, two 32×18 scene maps, hashed manifest and isolated recovery; ADR 0004. |
| 检查点数量、难度、路线/演出时长 / Pacing and checkpoints | 完整路线计时与用户试玩；不以空走路或强制等待凑时长。 / Full-route timing and playtesting without padding. |
| iPhone/Android 型号、性能与最终范围 / Devices/performance | 交付前记录目标，验收时记录实际设备、结果与保留限制。 / Specify targets before handoff and actual evidence at acceptance. |

### 13.2 用户要求对应表 / User requirement map

| 用户要求 / User requirement | 本文位置 / Coverage |
| --- | --- |
| Mt Cook 灵感、水粉绘本、菱形兜帽登山装束 / Inspiration, style and alpine identity | 第 2、4、5 节 / Sections 2, 4, 5 |
| 主路径向上，雨岩山脚到雪线 / Upward route, rainy foothills and snowline | 第 3、6.1 节 / Sections 3, 6.1 |
| 帐篷、专业夏尔巴 NPC、握手倒茶递茶与指路 / Camp and required NPC actions | R03，第 4.3、5、7.1 节 / R03 and sections 4.3, 5, 7.1 |
| 普通跳跃、桥/光桥、碎岩、落石 / Jumps, bridges, ledges and rockfall | 第 6.1–6.4 节 / Sections 6.1–6.4 |
| 山腰降雪、手持火把与发声点火 / Snow and sound-lit torch | R02，第 6.5、6.9 节 / R02 and sections 6.5, 6.9 |
| 雪崩与持续发声抗暴风雪，停止后反向推落 / Avalanche and sustained storm resistance | R04，第 6.6–6.7 节 / R04 and sections 6.6–6.7 |
| 峭壁攀爬、发声打钉、安全绳防坠 / Climbing, voice pitons and protection | R05，第 6.8–6.9、9 节 / R05 and sections 6.8–6.9, 9 |
| 登顶太阳升起 / Summit sunrise | R06，第 7.2 节 / R06 and section 7.2 |
| Guide → 选图 → 全部资产与整关 → 用户测试优化 / Four-step workflow | 第 1.3、11、12 节 / Sections 1.3, 11, 12 |

## 14. 参考与当前证据边界 / References and evidence boundary

- [通用主题流程 / Theme workflow](THEME_LEVEL_GUIDE.md) · [5-1 当前指南 / Current 5-1 guide](SWAYBOUND_CHAPTER_5_LEVEL_1_GUIDE.md)：沿用现行修订，不继承已被替代的历史方案。 / Follow current revisions rather than superseded plans.
- [水粉规范 / Style bible](../art/glowworm-cavern/p1/STYLE_BIBLE_v1.md) · [已选角色与风格 / Selections](../art/glowworm-cavern/p1/SELECTION.md)：媒介与主角身份依据，不是雪山概念已获批准。 / Style/identity evidence, not alpine approval.
- [Mobile README](../apps/mobile/README.md) · [Web README](../apps/web/README.md) · [主题地形方案 / Terrain themes](SWAYBOUND_TERRAIN_THEMES.md)：当前入口、工具与能力边界。 / Current entry, tooling and support boundaries.
- [领域术语 / Domain language](../CONTEXT.md) · [贡献规范 / Contribution rules](../CONTRIBUTING.md) · [维护说明 / Maintenance](FOUNDATION_MAINTENANCE_NOTES.md)：术语、版本、生成物与验证要求。 / Terminology, versioning, generated files and verification.
- [洞穴机制 / Cave mechanics](../apps/mobile/lib/gameplay/glowworm/cavern_mechanics.dart) · [声音特征 / Sound features](../apps/mobile/lib/gameplay/glowworm/cavern_sound_features.dart) · [分区生命周期 / Section lifecycle](../apps/mobile/lib/gameplay/glowworm/sectioned_run.dart)：复用的输入与生命周期基础；新增行为见 [Alpine mechanics](../apps/mobile/lib/gameplay/alpine/alpine_mechanics.dart)。 / Reused input/lifecycle foundations; see Alpine mechanics for the implemented extension.

**当前实现 / Current implementation:** 用户已接受当前美术方向并授权接入第 5 章。5-2 使用正式入口、既有纸质 UI、战役检查点和完成记录，5-1 完成后解锁。雨山、初雪、上山区域各有一组两块及一组三块连续碎裂石，保留桥头、检查点和雪坡的稳定支撑。雪崩被带预警、明确碰撞和安全间隙的大雪球坠落替换。峭壁及营地/日出保持当前设计。 / The user accepted the current art direction and authorized Chapter 5 integration. Stage 5-2 follows 5-1 with normal paper UI and campaign persistence. Rain, snowline and upper ascent each contain a two-stone and a three-stone crumble run; bridge stations, checkpoints and the wind slope retain stable support. Discrete falling snowballs replace the avalanche front. Cliff, camp and sunrise staging remain.

**美术与清理 / Artwork and cleanup:** 保留最终运行资产、48 段专用边缘与 6 张山腹原图、必要合成输入、生成提示和概念图；删除未使用试验及历轮 5-2 evidence。前景继续采用原始水粉素材、认可的双峰轮廓和离线分块。用户确认本轮后再制作最终 evidence；保持未提交。 / Retain active assets, 48 selected rims, six interior originals, required composition inputs, prompts and concepts. Remove unused experiments and historical 5-2 evidence. Native gouache materials, accepted dual-peak silhouettes and offline row export remain. Final evidence follows user confirmation; changes remain uncommitted.
