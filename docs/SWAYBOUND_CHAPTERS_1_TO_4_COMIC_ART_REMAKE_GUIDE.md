# Swaybound 第 1–4 章校园漫画美术重制指南 / Campus Comic Art Remake Guide

编写日期：2026-10-01。状态：**正式资产、14 关美术接入及颜色／亮度机关移除已实现；自动化与平台验证见证据记录，真机和用户视觉验收待完成。**

**2026-10-02 current scope (supersedes the earlier colour-only pass):**
Chapters 1–4 contain fourteen tutorial stages (4 + 3 + 3 + 4). Both camera
colour and camera brightness gameplay are retired. The camera-only former 3-3
`colour-garden` is removed. Former 3-4 keeps its stable ID `shadow-theatre` and
becomes **3-3 · Rhythm Theatre**: retain rhythm and traversal, remove both camera
shutters and their gates/links. 4-1 retains its elevator; 4-4 retains elevator,
prism and rhythm. Other terrain, entities, thresholds and tracks remain unchanged.
QR camera capture/decoding for workshop playtests remains available. See the
[current verification record](evidence/2026-10-02-campus-comic-review/README.md).

**2026-10-02 visual review correction:** Remaining ferry hull/tiller, lift frame,
bridge decks/folding bodies and ClockTower rim/hand/hub now use dedicated comic
art. Bright mechanism instructions, activation areas, progress and lock feedback
remain state-driven. The additional cream character outline has been removed;
source CMYK misregistration and halftone edges remain. See the
[review correction evidence](evidence/2026-10-02-campus-comic-review/README.md).

**2026-10-02 user-directed selective rollback:** The user rejected the subsequent
readability pass as too deliberate. Only Courtyard v2's corrected Māori sign
remains; materials, mechanism sheets and character rendering are restored to
the version before `e3bf64f`. Courtyard's single Māori line follows Hiwa v2's
original facade-band placement. The separate known-v3 save compatibility fix
remains. See [rollback verification](evidence/2026-10-02-campus-art-rollback/README.md)
and [save compatibility](evidence/2026-10-02-campus-save-compatibility/README.md).

**2026-10-02 approved background colour-hold direction, pending inspection:**
The user approved the courtyard sample and requested replacement of campus
backgrounds, retaining the existing terrain, mechanisms, character and state
indicators. Bright facades and bilingual signs remain; background inks shift
toward slate blue, repeated leaves/windows become quieter colour groups, and
CMYK/Ben-Day texture is controlled by region. Eight complete phone panoramas now
replace the previous backgrounds, including separate full-room workshop,
library and theatre art. Proportional fitting inside the display safe area
preserves the complete original composition. Following the user's further
correction, illustrated scene extensions replace the rejected solid side
mattes, and cyan/magenta registration is more visible. The central 80% is kept
in the safe frame; the outer painted scenery absorbs phone ratio differences
without stretching or mirroring. Normal foreground/HUD occlusion remains.
No map, save or gameplay changes are included in that background pass. Its
original instruction was **do not commit before user inspection**; the subsequent
official-integration delivery authorization below supersedes that Git restriction. See
[the review evidence](evidence/2026-10-02-campus-background-color-holds/README.md).

**2026-10-02 official integration and delivery:** The user now authorizes commit,
feature-branch push and a pull request. PR merging and direct pushes to main
remain excluded. The normal Home → Play official levels flow contains fourteen
campus tutorials followed by main's four Chapter 5 stages. All chapters reuse
the shared HUD, paper menus, controls, settings and completion actions; remove
the campus-only title/Attempt background fill. Integrate main's schema-v3 save
reader and scenic 5-3/round-door 5-4 without changing those stage identities or
artwork. See [current integration evidence](evidence/2026-10-02-campus-official-integration/README.md).

**2026-10-02 story planning addition:** The [English story CG guide](SWAYBOUND_STORY_CG_GUIDE.md)
now defines six future comic/picture-book sequences, including the campus
introduction, bookshop transformation, colour memories and return to the desk.
This supersedes the earlier three-CG exclusion for **planning only**. Samples
and user selection precede production/functionality, followed by physical-phone
review. Preserve the scenic order **Sky Tower → CG05 → 5-3 orchard closing →
5-4**. No CG assets or runtime are implemented in this documentation addition.

The [P0 baseline](evidence/2026-10-02-campus-comic-baseline/README.md) preserves
the current maps, hashes, teaching text, renderer images and synthetic save
fixtures. The user waived real-phone save backup on 2026-10-02; it is not a P0
requirement or blocker. Physical-device acceptance remains a later stage. The
[P1 concept batch](../art/campus-comic/p1/README.md) records the completed selection.
The approved production direction is **C01-A v4** (v2 face/hair and v3 slim,
unbranded high-top shoes), **K05 v2 character scale**, and **K03 v1 halftone
silhouette shadow**. The ClockTower bridge receives a clock face with the hand
pointing to **12 (north)**; compass input, tolerances and locking remain unchanged.
The [selection record](../art/campus-comic/p1/selections/2026-10-02-production-direction.md)
is authoritative for this batch. The user approved an asset-led implementation
with limited presentation adaptation and reuse of existing gameplay code,
inspired by the urban universe of *Spider-Man: Across the Spider-Verse*.

Retired stage clears remain in local progress history, but no longer gate the
active journey. The changed `shadow-theatre`, `wind-and-colour` and
`homeward-light` hashes invalidate only their incompatible resumable checkpoints;
a removed-stage resume is discarded with the existing warning. Other stages'
resumes survive. Historical camera wire identities remain parseable; gameplay,
playtest and publication boundaries reject them instead of starting capture.
The separate [scenic guide](SWAYBOUND_CHAPTER_5_LEVEL_3_SCENIC_JOURNEY_GUIDE.md),
Chapter 5 renumbering, and all three standalone CG sequences remain outside this delivery.

The user authorises local commits at completed, validated and independently
reversible milestones as needed, with no fixed two-commit limit. No push, PR or
merge is authorised. Automated and platform results are recorded separately from physical-device
acceptance; no real-phone acceptance is claimed.

本指南把现有前四章教学关卡重新表现为一位 University of Auckland 学生行走于校园和 Auckland City 的美式漫画世界。范围是可玩关卡的美术、角色动作、环境表现与必要的接入工作。第五章保持水粉绘本风格；新增风景关和编号安排见[新 5-3 指南](SWAYBOUND_CHAPTER_5_LEVEL_3_SCENIC_JOURNEY_GUIDE.md)。

## 1. 决策状态与范围

| 状态 | 内容 |
| --- | --- |
| 用户已确认 | 重制前四章教学关美术；美式漫画风；UoA 学生身份；校园、上学场景与 Auckland City；Hiwa、白钟楼、城市剪影、Sky Tower 的辨识度。 |
| 本指南制作提案 | 各现有关卡对应的校园场景、章名、配色、主角 A/B 方案、素材批次和实施顺序。可以在概念选型时调整，不能写成用户已选图。 |
| 当前保留 | 保留 14 关的 stable ID、Movement Intent、Ground Jump、非相机机关的传感器含义/阈值、原地形、重试和存档规则；仅原 3-4 顺延为 3-3；移除颜色／亮度机关及依赖。 |
| 建筑参考 | 白钟楼和庭院使用用户照片；Hiwa 使用已核实的外立面供应商项目照片，来源和校验值随母版记录。内景为游戏设计，不伪称实景导览。 |
| 本轮不扩展 | 不增加教学机制、不重做按钮系统、不提供 Web 编辑器素材包或公共关卡能力；四个独立设备实验不新增专属场景美术。 |

本任务是用户明确授权的后续官方内容扩展。[First Release MVP](FIRST_RELEASE_MVP.md) 与[实施指南](FIRST_RELEASE_IMPLEMENTATION_GUIDE.md)中的占位美术是历史首发范围，不作为禁止此次正式美术的条件；其共享模拟、离线运行及数据边界仍须保留。

**重制美术不等于重做难度。** 新 5-3 的“无陷阱”约束不套用到教学关。已有跳跃、坑洞、危险识别和短距离重试教学继续存在；不能把有伤害的尖刺换成看似安全的草丛，也不能因为楼梯画得更漂亮就改变碰撞高度。

## 2. 源码基线与关卡清单

基线为分支 `feat/66-hobbiton-mordor-journey-stage-5-3`、提交 `adc2eac`。核对来源为 [campaign.json](../apps/mobile/assets/levels/campaign.json)、[CampaignLibrary](../apps/mobile/lib/campaign/campaign_library.dart)、[Mobile README](../apps/mobile/README.md) 和[官方关卡说明](SWAYBOUND_CAMPAIGN.md)。实施前应再次核对届时的源码。

冻结基线含 **15 个 story 关卡**；当前删除相机专属关后为 **14 个：4 + 3 + 3 + 4**。`uncover-lab`、`ambient-lab`、`pressure-lab`、`region-lab` 是另列的设备实验，不把它们当成第四章或补成第十六个教学关。

编号注意：`prism-observatory`、`chime-relay` 的历史资产标题仍含 2-3、2-4，但当前登记 number 为 2、3，`OfficialLevel.title` 会按当前顺序重写标题前缀。下面采用 **运行时 2-2、2-3**，以 stable ID 消除歧义，不借美术任务清理旧地图标题或改变其 hash。

### 2.1 章节气氛提案

| 章 | 暂定视觉主题 | 气氛与色彩 | 地标分配 |
| --- | --- | --- | --- |
| 1 | Finding My Way / 初到校园 | 明净蓝、奶油白、砖红；清楚的日间路径 | 校园草坪庭院、教学楼通道、Hiwa 外观与连廊。 |
| 2 | A Campus of Signals / 校园里的信号 | 白石、青绿、蜂蜜黄；建筑与光线的变化 | 白钟楼、校园庭院、玻璃教学楼及声音工作间。 |
| 3 | Listening to the City / 听见城市 | 青蓝、珊瑚红、紫色点缀；展览与学生生活 | 练习室、图书馆、艺术工作间、校园剧场。 |
| 4 | Across Auckland / 穿过奥克兰 | 下午暖光渐至蓝紫黄昏；城市远景更开阔 | Hiwa 回望、城市步道、滨水空间、Sky Tower 剪影。 |

这些名称仅是美术组织名称，首次接入不必更改现有英文关卡名、菜单文本或关卡身份。校园路线是为游戏组织的综合场景，不伪称真实楼宇内部导览。

### 2.2 逐关映射与保留的教学内容

| 运行时位置 / stable ID | 现有核心教学 | 建议场景与机关外观 | 接入时的硬检查 |
| --- | --- | --- | --- |
| 1-1 `firstlight-quay` | 移动、长短 Ground Jump、单向平台、检查点、危险和短坑 | 草坪庭院→入口台阶→校园步道；花坛边、矮墙、开放式步行平台 | 保留可穿越单向台与实体地面的区别；庭院长桌仅作装饰，不能冒充落脚点。 |
| 1-2 `sway-channel` | 登上 ferry、校准、左右倾斜、停靠 | Auckland 滨水教学段；小型观景摆渡平台，明确两岸和系泊结构 | 控制区随船移动；必须登船才能驾驶的原规则不变。 |
| 1-3 `windridge-walk` | tiltElevator、前后倾斜、高处跳跃 | Hiwa 外观背景＋虚构外侧升降平台与连廊 | 电梯轨道/支撑落地；不能把虚构装置说成 Hiwa 真实设施；平台、坑缘完整可见。 |
| 1-4 `prism-crossing` | foldingBridge 下放、保持并锁定 | 校园水景上的有铰链步行桥；木/金属漫画材质 | 未锁定不能站立，锁定后水平；画出转轴、锁扣和对岸接点。 |
| 2-1 `north-garden` | compassBridge 指北、保持方向 | 白钟楼庭院的校园导向装置和桥 | 按用户最新决定改为 12/3/6/9 钟面，12 点对应北向；保留目标弧、保持进度和真实方位输入。 |
| 2-2 `prism-observatory` | 相对旋转、镜面瞄准、prismBridge | 玻璃教学楼的光学展示廊 | 光源→镜面→接收器路径清晰；不是 compass；光桥未成形时无假实体。 |
| 2-3 `chime-relay` | echoBellows、麦克风校准与持续声音 | 学生声音工作间的风箱/声学装置 | 按实际 briefing 的柔和持续声音表现，不能被旧 summary 中“brief sound”误导成拍手脉冲。 |
| 3-1 `echo-workshop` | 两个 rhythmLock 节奏站 | 校园排练室和展台；两组独立节拍灯 | 两拍、三拍顺序可见；环境声不充当玩家输入。 |
| 3-2 `quiet-gallery` | echoBellows 与 quietCrystal 的声音/安静对比 | 图书馆走廊与安静阅读庭院 | 发声区和静默区明显不同；保持校准、锁定和重试规则。 |
| 3-3 `shadow-theatre` | Rhythm Theatre：rhythmLock、平台跳跃、检查点 | 黑箱剧场和学生剪影布景 | 两个亮度机关及对应门控已删除；节奏站和终点门、地形和检查点保留。 |
| 4-1 `wind-and-colour` | Campus Lift：tiltElevator 与高处跳跃 | Hiwa 周边的校园连廊→城市方向 | 已删除颜色门控；电梯从开始可用，但仍必须登台才能控制，轨道和速度不变。 |
| 4-2 `needle-walk` | stabilityBridge＋prismBridge | 城市高架步道、远处 Sky Tower | 稳定保持和旋转瞄准各有独立构件；远景道路不能看成可站立表面。 |
| 4-3 `resonant-isles` | rhythmLock 解锁 ferry，再倾斜驾驶 | Auckland 滨水步道、小岛与码头 | 先节奏、后登船的依赖清楚；船体/脚底/水面不漂移。 |
| 4-4 `homeward-light` | elevator、prism、rhythm 的综合运用 | 黄昏校园与城市灯光长景；Sky Tower 提供方向感 | 已删除颜色装置和颜色门；其余三类机制与现有 goal 保留，不由“看到地标”提前完成。 |

上述地面、码头、桥和升降架属于美术映射。若真实校园外形无法服从现有地图，优先把它放到中远景，使用风格一致的虚构近景承接原碰撞。确有必要改变地图时另记 gameplay delta、重新审核路线与 hash，不混进“纯换皮”提交。

## 3. 已收到的实拍参考

照片按用户提供的字节原样归档，供后续概念生成引用；本轮未修图。它们是构图和建筑参考，不直接作为游戏贴图。

| 参考 | 应提取的内容 | 不应推断的内容 |
| --- | --- | --- |
| [UoA 校园庭院](assets/future-chapters-references/uoa-campus-courtyard.jpg) | 草坪、野餐桌、遮棚、浅色玻璃立面、垂直玻璃交通体、深浅建筑对照与开阔天空 | 用户未明确该照片的楼名；不能自动标成 Hiwa。照片中的路人不作为角色肖像。 |
| [白钟楼正面实拍](assets/future-chapters-references/uoa-clocktower.jpeg) | 浅色石质立面、细长中央钟塔、钟面、尖拱长窗、装饰竖线、中央门洞与入口台阶 | 不能把拍摄仰角直接变成歪斜的可玩平台；未拍到的侧面与内景不称为实拍还原。 |

白钟楼用“完整地标远景＋可玩入口近景”两套构图：远景保留塔尖和比例，近景保留门洞、石阶和栏杆。照片顶端不能硬裁成横版游戏背景；需重新绘制横向构图，必要时由天空补足画幅，建筑不横向拉伸。

Hiwa 单独制作参考板。大学官方介绍确认它是 recreation centre，包含运动与休闲设施；建筑轮廓仍需照片或经核实的外观参考，不能用任意玻璃大楼代替。[UoA Hiwa 官方介绍](https://www.auckland.ac.nz/en/news/2024/12/02/hiwa-recreation-centre-opens.html)

白钟楼的名称和地标身份可参考[UoA ClockTower](https://www.auckland.ac.nz/en/on-campus/our-campuses/landmarks-facilities/the-clocktower.html)。艺术处理以用户照片的视觉特征为主，不需把建筑史塞入教学提示。

参考校验值（SHA-256）：

```text
uoa-campus-courtyard.jpg
1fab3cc095277bb7b0ba63be0138c1f2f055c0ed8b45a2cbc94f527db6ebb308
uoa-clocktower.jpeg
9eeea7a0daaa3edc952ec56b505432847d702da90b9619d938b33075436390a6
```

## 4. 美式漫画风格规范

### 4.1 与第五章的区别

| 项目 | 前四章：校园漫画 | 第五章：既有水粉 |
| --- | --- | --- |
| 轮廓 | 明确墨线、粗细变化、局部排线 | 以明暗和局部色分边，不用粗黑轮廓统一包边。 |
| 色块 | 大块平涂、清楚的两到三级阴影、少量网点 | 不透明水粉块面、柔和手绘边缘、细纸纹。 |
| 空间 | 都市漫画构图，远景可有建筑透视 | 绘本视差和层叠景深。两者的可玩平面都严格侧视。 |
| 动态 | 简洁伸缩、动作重音、短促速度线 | 连贯身体动作与克制的环境粒子。 |
| 装饰 | 少量漫画框边、章节标题卡、环境拟声视觉 | 水粉空气、光色与自然轮廓。 |

风格关键词：**contemporary American campus comic, confident variable-weight ink lines, flat colour blocks, selective halftone, clear cel shadows, expressive but grounded student proportions**。不指定某位在世画师或现成漫画角色。不要把“美式漫画”误解成超级英雄盔甲、写实肌肉或全屏爆炸字。

漫画边框只用于短暂区域介绍或局部环境装饰；运行中不能把一条路切成多个同时活动的分格，也不能遮挡脚底、目标、感应提示或触控区域。全部按钮和教学文字由实际 UI 渲染，生成图片中的文字不作为正式文本。

### 4.2 手机画幅与层次

1. 远景：天空、城市剪影、校园地标，较淡墨线与低对比。
2. 中景：楼体、窗格、树、院墙；地标建筑不可重复平铺。
3. 可玩层：脚下路径、平台、机关，最清楚的轮廓和接触边缘。
4. 角色层：学生主角与少量环境人物；人物不是随机障碍。
5. 前景：树叶、栏杆、柱脚、花盆，可局部掩映，不能盖住教学机关。
6. UI：沿用实际 SafeArea 和输入组件；地标招牌不能冒充按钮。

以现有横屏视口和主角投影大小制作概念验证图。建筑可占据高大空间，但主角应保持游戏中的小比例；另附角色特写页。相同楼宇从概念到正式素材保持门高、楼层节奏、光向与描边尺度。

## 5. 主角与动作

主角已选定 **C01-A v4**：采用 v2 面部/发型与 v3 修长、无明显品牌标识的高帮鞋。以下 A/B 方案保留为选型历史，不再作为待选事项。

| 方案 | 探索方向 | 两套共同要求 |
| --- | --- | --- |
| C01-A | 奶白连帽上衣＋青绿外套/背包，以帽形和配色呼应第五章旅者 | 日常学生装束，轻便鞋与背包，小尺寸清晰，气质亲和。 |
| C01-B | 帽子放下的轻夹克＋斜挎包/背包，以发型、领口和随身物体现学生身份 | 同样画风、比例、光照与姿态；差别应是轮廓和穿搭，不只是换色。 |

增加一张“校园学生 ↔ 第五章既有旅者”的身份对应页，展示共同的身形、配色、表情或衣物细节。由用户选择如何对应，不自动修改已经选定的 5-1/5-2/未来 5-4 主角。

正式动作最少覆盖：待机、双向行走/跑动、起跳、空中、下落、落地、短暂受挫/恢复、登船、稳站、离船、站立操作机关、完成。以当前逻辑状态清单核对，缺帧不能由随意缩放整个人像替代。

- 行走使用侧面，朝向跟随真实位移；正面表情只能出现在明确的待机或短演出中。
- 为脚底、双手、包带和持物点建立锚点；帧间头身比例不跳变。
- 普通行走不持续举手机或书本挡脸；实际传感器由玩家操作，不把虚构的角色动作当作真实输入证明。
- 疲惫和迷茫可在待机中表现为短暂叹气、低头再抬头；不降低响应速度、不强制停住玩家。

## 6. 地形、机关、存档点和终点

每类机关需要 **未激活、可用、运行、锁定/完成** 的状态板；状态缺失时不能仅靠 UI 文字解释。复用一个动作模型并替换材料，不为 14 关分别做 14 套机关逻辑。

| 对象 | 美术要求 |
| --- | --- |
| 地面/高台 | 铺装、土石或建筑结构支撑到地面；单向平台用薄板/开放下缘，避免画成与穿越规则冲突的实心墙。 |
| 桥和升降台 | 转轴、轨道、缆绳、锁扣与岸边连接真实可读；装饰运动取自机制状态。 |
| 感应区域 | 固定的校园装置/地面标记配合紧凑提示；颜色以外还有图形和明确的空间归属。 |
| 危险 | 延续原碰撞和明显不安全的形状；采用漫画式机械尖齿/隔离标识等候选，选图验证后统一，不用普通人群或无辜动物作为伤害源。 |
| 检查点 | 有底座的步道灯、校园信息柱或休息标记；每章统一一套变体，触发后有清楚状态变化。不是悬空竖光。 |
| 终点 | 与路径衔接的门口、出口标记或拱廊；可走入位置与 goal 接触范围一致。装饰换皮不提前完成。 |
| 水面 | 细波形上缘、缓慢水平流动和岸边遮罩；水线不穿过岸，镜头运动不让纹理游走。 |

桌椅、灯和招牌必须有连接物；椅脚落地，坐姿臀部接触椅面。宽桌、栏杆、屋檐须由适配比例的独立素材或有明确规则的拼接构成，不能拉长单张图。

## 7. 概念图与正式素材交付

### 7.1 第一轮选型

| 编号 | 内容 | 审核重点 |
| --- | --- | --- |
| C01-A/B | 两套学生主角，正/侧/背、同姿势小尺寸预览、跨画风身份页 | 学生身份、亲和力、与第五章的联系。 |
| K01 | 1-1 庭院侧视可玩关键帧，使用已提供实拍 | 场地辨识度、平台与人物比例。 |
| K02 | Hiwa 外观＋升降连廊关键帧 | 建筑参考准确；已用核实外观参考制作 Hiwa v2，含两行校名。 |
| K03 | 白钟楼完整远景与入口玩法近景 | 钟塔轮廓、可玩层不被照片透视带歪。 |
| K04 | 图书馆/工作间/剧场的三联环境板 | 室内差异和声音/节奏机关可读性。 |
| K05 | Auckland 黄昏剪影和 Sky Tower | 与地面层分离，都市气质且不抢操作信息。 |
| T01/M01 | 地形、桥、升降台、声音与节奏装置、检查点状态板 | 实际功能与视觉暗示一致。 |

先交付 C01、K01、K03、K05 供用户选择，再补完剩余图板。所有图注明 candidate / selected / superseded；选择记录明确到 ID 和版本。没有选图，不开始整章批量生成。首批候选已存入 [P1](../art/campus-comic/p1/README.md)；用户选择 C01-A v2 的面部与发型、v3 的修长鞋型，已合并为获选 v4；正式角色比例采用 K05 v2，边缘网点采用 K03 v1。

### 7.2 正式资产包

新包路径为 `art/campus-comic/`；当前 `p1/` 保存候选图、确切提示词、来源记录和选型画廊。已收到的实拍继续保存在 `docs/assets/future-chapters-references/`；`production/` 正在保存正式母版、提示词、测量与接入检查。源图不混进构建输出。

- 一套主角母版与完整动作 atlas；不同天气可有少量服装变体，共用锚点规范。
- 四章远/中/前景组合；Hiwa、白钟楼、Sky Tower 独立地标板，不以重复背景 tile 代替。
- 一套基础路面/墙体/草土/水面材料和必要边缘，记录可拼接、不可拉伸区域。
- 复用机制家族的漫画外观与状态帧；检查点/终点有章节变体。
- 记录源图、确切 prompt、参考图角色、SHA-256、原始尺寸、裁切框、透明边距、脚/手锚点、draw order、使用位置和审核状态。

像 5-3 一样保存生成原图的字节；像素生成或修正使用图像工具，程序只做声明过的 manifest、导出、测量和运行时裁切/变换。拒绝“连着别的角色半只手/披风角”的图集单元。先在亮/暗底、四倍放大和真实手机尺寸检查 alpha，再接入动画。

## 8. 代码复用与兼容性

遵循 [ADR 0001](adr/0001-use-deterministic-kinematic-player-movement.md) 与 [ADR 0004](adr/0004-alpine-ascent-and-reusable-themes.md)。美术换皮属于 presentation；Theme 不生成机关或改变碰撞。

| 层 | 当前入口 | 本次后续实现建议 |
| --- | --- | --- |
| 物理与机制 | `gameplay/world/level_simulation.dart`、`gameplay/movement/`、`world/mechanism_simulation.dart` | 直接复用，不复制控制器。 |
| 普通关卡页面 | `gameplay/level_screen.dart`、`gameplay/flame/level_game.dart` | 保留输入、菜单、暂停与 lifecycle。 |
| 现有纸艺表现 | `gameplay/flame/level_paper_scene.dart`、`paper_terrain.dart`、`paper_*` 机制画法 | 在明确的官方关卡外观选择处接入漫画 renderer/素材配置；只抽出确实共用的绘制合同。 |
| 传感器 | `gameplay/input/gameplay_sensor_input.dart`、`sensors/` | 保留权限、校准、激活区、拒绝权限反馈和停止采集语义。 |
| 进度/设置/音频 | `campaign/`、`preferences/`、`gameplay/audio/` | 直接复用。材质变化不创建新的存档格式。 |

以上相对路径位于 `apps/mobile/lib/`。参考[Chapter 5 复用审计](SWAYBOUND_CHAPTER_5_REUSE_REPORT.md)：底层已经复用，重复主要存在于章节编排。前四章不需要四套新的 stage runtime，也不需要为换美术迁移整个应用架构或安装状态管理依赖。

优先通过官方 stage ID 的本地表现配置选择漫画外观，避免改写旧 map 的 `themeId` 和 content hash；Web/public 使用原有表现。若最终方案必须修改合同，先说明 hash/续玩影响，并运行跨端验证；不得将纯美术任务悄悄变为 schema 重构。

加载材质不反复重启传感器；提示文案变化不重新 configure 输入。存档写入和小演出不弹出 `Take a breath`。本计划不承担控制按钮重制，装饰应给届时 SafeArea 留空间。

## 9. 从 5-1、5-2、现 5-3 继承的制作检查

| 已发生的问题 | 本计划的预防规则 | 验证证据 |
| --- | --- | --- |
| 概念透视漂亮但无法侧向游玩 | 先定脚下路线与真实角色比例，再画建筑深度 | keyframe 同时附碰撞线叠加图。 |
| 图片裁切残片、动作混入正脸 | 每一帧单元留 gutter，轮廓逐帧检查 | 亮/暗背景 contact sheet＋实际双向行走录屏。 |
| 椅子/人物/灯漂浮、桌子被拉伸 | 定义脚/座面/挂点与素材比例 | 游戏镜头和近景各检查一次。 |
| 大前景遮住机关和落点 | 按 layer/锚点布置，主路径保留可读空间 | 走完整条路线，检查机关运行全过程。 |
| 重复提示引起明显卡顿 | 提示显示与 capture lifecycle 分离 | 输入会话计数与 Profile 帧时间记录。 |
| 自动节点打开暂停菜单 | 节点保存与显式 Pause 分离 | 连过两个节点不被菜单打断；手动 Pause/后台恢复正常。 |
| 只证明生成或安装，未证明体验 | 截图、自动测试、安装、真机体验分别记录 | 每个证据写版本、步骤、结果和未验证项。 |

这些规则分别来自 [5-1 guide](SWAYBOUND_CHAPTER_5_LEVEL_1_GUIDE.md)、[5-2 guide](SWAYBOUND_CHAPTER_5_LEVEL_2_GUIDE.md)、[现 5-3 guide](SWAYBOUND_CHAPTER_5_LEVEL_3_GUIDE.md)与[真机修订记录](SWAYBOUND_CHAPTER_5_LEVEL_3_REVISION_LOG.md)，不把旧关的测试结果当作新美术已通过。

## 10. 实施顺序与可回退节点

1. **P0 基线冻结：**记录 15 关 ID、实际标题、hash、地图和传感器行为；拍现状对比图，保存已有 campaign 进度样本。
2. **P1 概念选型：**补参考，交付 C01/K01–K05/T01/M01，用户选择后记录 STYLE_BIBLE 与 SELECTION。
3. **P2 代表切片：**先接入 1-1、一个移动平台关、一个声音/节奏关和白钟楼场景；检查墨线尺度、性能、输入与存档。
4. **P3 分章正式美术：**按第 1 章、第 2–3 章、第 4 章完成，不一次替换全部后才开始检查。每批有旧/新对比和明确资产清单。
5. **P4 完整回归：**14 关路线、机制、恢复与四个实验兼容；旧相机机关拒绝执行、QR 扫码保留；旧第五章表现未受全局开关污染。
6. **P5 真机验收：**完整 iPhone 横屏体验、Android 构建/启动与有条件的设备验证，按反馈继续局部调整。

每个可独立回退、通过相应检查的阶段可做本地 commit；不必刻意减少次数，也不按每个文件机械提交。不要把生成源图、接入和补丁混成不可拆的巨大提交。最新正式接入授权包括 commit、推送功能分支和创建 PR；仍不允许 merge 或直接推送 main。

## 11. 验证与验收

以下为实施验收清单；仅以随后记录的实际命令、输出与审图证据确认完成。实现期间按 [Mobile README](../apps/mobile/README.md) 和根命令执行；从仓库根目录选择符合版本的 SDK：

```bash
SWAYBOUND_FLUTTER_SDK=/path/to/flutter bash scripts/flutter-tool.sh analyze
SWAYBOUND_FLUTTER_SDK=/path/to/flutter bash scripts/flutter-tool.sh test --no-pub test/campaign test/gameplay
SWAYBOUND_FLUTTER_SDK=/path/to/flutter bash scripts/flutter-tool.sh test --no-pub
git diff --check
```

新增美术导出脚本时同步提供 `--check` 并写出真实命令，不提前声称有 `check:campus`。若修改共享合同、公共 renderer 或构建资源，追加 `npm run check` 和 `bash scripts/build-desktop-playtest.sh --test`；这属于兼容性回归，不是为编辑器制作新功能。正式交付还需实际的平台构建/启动记录，不以静态截图替代。

- [x] 用户已选择校园主角与四章风格，Hiwa/白钟楼/Sky Tower 的参考明确。
- [x] 全部 14 个保留的教学 story 关已接入，四个实验入口与原有逻辑由自动化回归验证。
- [ ] 前四章墨线、平涂、网点统一，与第五章水粉明显区分。
- [ ] 保留的教学步骤、危险辨识、校准和锁定状态仍可理解（需用户/真机验收；颜色与亮度教学已明确移除）。
- [ ] 无悬空支撑、剪裁残片、道具脱手、异常拉伸、移动正脸或滑步。
- [ ] 主路径、触控、安全区和输入提示无遮挡；小尺寸文字实际可读。
- [x] 相同 ID 的已完成记录保留；移除关及三处变更地图的旧续玩失效，其他地图仍可恢复。
- [ ] 暂停、后台、返回检查点、整关重开、冷启动恢复均按原规则工作。
- [ ] 新外观不污染第五章或公共地图；共享改动的回归通过。
- [ ] 记录确切命令、帧时间/加载表现、真机试验和用户未验收项。

## 12. 实施状态与待验收项

正式原图、精确 prompt、参考与测量值位于 [production](../art/campus-comic/production/README.md)。14 关通过官方入口选择漫画外观；角色动画复用原状态，机关仍由共享模拟层控制。素材、接入与相机机关移除分别形成可回退的本地提交。

[预览页](../art/campus-comic/production/review/index.html) 提供实际截图与角色动画。用户的最终视觉验收、真机传感器体验和设备性能记录仍待完成；自动化测试不代替这部分验收。后续局部调整继续保留上一版本与原因。
