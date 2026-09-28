# 萤光洞窟风格规范 v1 · 已选方向 / Glowworm Cavern Style Bible v1 · Selected Direction

**中文：** 用户已提交选择：水粉方向、主角 A、K01 v3、B01 比例、熄灭腰饰旧灯及 D01 上排暖色微粒。H01 v3 水流修订已接受，P1 已于 2026-09-28 验收通过；本规范作为后续制作的美术基线。详见 [选择记录](SELECTION.md)。以 [关卡指南](../../../docs/SWAYBOUND_CHAPTER_5_LEVEL_1_GUIDE.md) 的机制语义为准；图稿不能改变规则。

**English:** The user selected the gouache direction, A, K01 v3, B01 proportions, the unlit belt lantern and D01's upper warm-fleck effect. H01 v3 and P1 were accepted on 2026-09-28; this document is the visual baseline for subsequent production; see the [selection record](SELECTION.md). The [level guide](../../../docs/SWAYBOUND_CHAPTER_5_LEVEL_1_GUIDE.md) remains authoritative for behaviour.

## 1. 母版分工 / Reference roles

| 范畴 / Role | 已确认参考 / Approved reference | 使用边界 / Boundary |
| --- | --- | --- |
| 总体笔触、岩体与光色 / Brushwork, rock and light | [K02](images/k02-cave-lighting-v1.png) | 深色不等于全黑；受光形体与安全落脚点仍可辨。 / Keep readable lit forms and footing within darkness. |
| 户外 / Exterior | [K01 v3](images/k01-pasture-entrance-v3.png) | 参考配色、空间高度与侧视地形；不直接复制地图。 / Reference color, height and side elevation, not map geometry. |
| 终章景观 / Scenic finale | [K03](images/k03-glowworm-hall-v1.png) | 大尺度、光点密度、反射与瀑布；全程安全。 / Scale, point density, reflections and waterfall; a safe route. |
| 主角 / Hero | [A（已选） / A (selected)](images/c01-a-traveller-v1.png) | 后续使用 A 的身份；B 仅作历史探索。 / Use A's identity; B remains an exploration archive. |
| 船与 NPC / Boat and guide | [B01](images/b01-ferry-guide-v1.png) | 已接受低舷木船与两人比例，主角使用 A。 / Low timber hull and two-person proportions accepted; use A. |
| 材质 / Materials | [M01](images/m01-material-studies-v1.png) | 看笔触和色块，不裁切为无缝纹理。 / Study brushwork and shapes; not seamless texture tiles. |
| 交互物 / Interactables | [H01 v3](images/h01-mechanisms-hazards-v3.png) | 水流修订已接受；尺寸/旋转/碰撞按合同制作。 / Current revision accepted; author dimensions, rotation and colliders from contracts. |

## 2. 媒介、形体与细节 / Medium, forms and detail

**中文：** 电影感构图的二维侧视水粉绘本。采用不透明水粉大色块，岩石具有厚重、可读的面；边缘不完全笔直，但可交互轮廓不能模糊。局部有克制的水彩晕染与细纸纹，无粗黑漫画描边。布、岩、木均为哑光；湿石仅在少量边缘出现反光。背景越远，色块越概括、对比越低。细节服务轮廓，不在小角色上堆积缝线和配饰。

**English:** Cinematic 2D side-on gouache storybook art. Use opaque broad shapes and substantial readable rock planes. Handmade edges remain clear where interactive. Restrained watercolor bleeding and fine paper grain replace heavy outlines. Cloth, stone and timber are matte; wet rock has sparse edge highlights. Distant forms become broader and quieter. Simplify costume details at sprite scale.

**中文：** 游戏平面严格侧视；远景允许空间透视。不要把行走路线画成伸向画面深处的三维小路。近景装饰避免盖住起跳边、丝线下端、桥的锁扣和船的登岸接触点。K01 v1 是氛围候选，不可作为这种透视规则的例外。

**English:** Keep the gameplay plane side-on while backgrounds may recede. Do not turn traversal into a path going into depth. Foreground decoration must not hide takeoff edges, thread tips, catches or boarding contacts. K01 v1 is an atmosphere study, not an exception.

## 3. 候选色板 / Candidate palette

| 色彩用途 / Role | sRGB hex | 使用方式 / Use |
| --- | --- | --- |
| 纸、羊毛、兜帽 / Paper, wool, hood | `#EEE7D7` | 大块柔和浅色 / Soft broad light shapes |
| 日光与金色细节 / Daylight, gold | `#E4C58C` | 洞外暖光、少量身份点 / Warm exterior and small identity accents |
| 草地 / Grass | `#7E9470` | 低饱和暖绿 / Muted warm green |
| 苔藓与外衣参考 / Moss, coat reference | `#465F54` | 阴面与青绿衣料 / Shadows and muted teal cloth |
| 远山 / Distant hills | `#718791` | 空气透视 / Atmospheric depth |
| 洞穴暗部 / Cave darks | `#101B2D` | 保留大面积暗部 / Preserve broad dark areas |
| 岩体中间调 / Rock midtone | `#294653` | 受光形体 / Readable lit planes |
| 湿岩反光 / Wet rock | `#658083` | 少量窄高光 / Sparse narrow highlights |
| 生物光 / Bioluminescence | `#68CEC6` | 局部冷光 / Local cool light |
| 最亮光核 / Bright cores | `#D4F3DB` | 极少数微小亮点 / Very sparse tiny cores |
| 头灯 / Headlamp | `#F1D9AB` | 小范围象牙暖白 / Short warm ivory light |
| 木材 / Timber | `#725B4A` | 哑光棕木 / Matte brown timber |

**中文：** 这些是提示词中的候选目标色，不是从生成图逐像素测得的唯一颜色；画稿包含自然混色。不得把所有暗部压成纯黑，也不得用整屏蓝色泛光替代局部生物光。

**English:** These are prompt target colors, not a pixel-extracted exclusive palette; paintings contain natural variation. Avoid crushed black shadows and full-screen blue bloom.

## 4. 光、生态与危险可读性 / Light, ecology and hazard readability

- **头灯 / Headlamp:** 局部暖扇形，概念参考约画面宽四分之一；近处观察。 / A short warm cone, approximately a quarter of the reference view; near inspection.
- **引路光群 / Guiding swarm:** 小群虚构飞行光点，冷青柔光覆盖更宽的前方挑战；不画成洞顶丝线的成虫。 / A separate fictional flying cluster with wider cool illumination; not flying adults of the ceiling colonies.
- **洞顶群落 / Ceiling colonies:** 固定在岩壁上的微小发光点，疏密不均；取食丝线垂直、细、长短不同。 / Attached tiny lights with varied density and fine hanging strands of different lengths.
- **安全灯 / Safety lamps:** 固定暖光，与可休息地形一起出现。 / Stable warm light paired with safe resting terrain.
- **挑战悬丝 / Challenge threads:** 高光对齐真实可碰撞丝线；背景丝更暗、更远。 / Highlight real collision strands; place noninteractive strands farther back and quieter.
- **观景水与滴水 / Scenic water and drips:** 安全装饰；不沿用致命碰撞。 / Safe decoration without challenge colliders.

**中文：** 光晕、遮挡、反射与基础色在制作阶段分离。图稿的亮度不是已验证的运行时参数。手机验证前不冻结曝光、光半径、最细线宽或色彩提示。

**English:** Separate glow, occlusion, reflections and diffuse art during production. Painted intensity is not a validated runtime parameter. Freeze exposure, radius, minimum strand thickness and cues only after phone testing.

## 5. 角色与船 / Characters and ferry

**A：** 奶白折角菱形兜帽、深色小脸、青绿外扩披风、奶白前襟与斜金色细节。头灯、小包和靴子用于洞穴。旧灯已选为熄灭腰饰，不提供额外照明。 / Cream angular hood, tiny dark face, flared teal cloak, cream front and diagonal gold accent, plus lamp, pack and boots. The unlit belt lantern is selected and provides no extra light.

**B：** 奶白圆兜帽和小帽檐、短青绿外套、暖金围巾、可见双腿和靴子。保持与 A 相同材质；以轮廓和亲和力区别，不靠换画风。 / Rounded cream hood and small cap, short teal coat, gold scarf, visible legs and boots; distinguish silhouette within the same medium.

**NPC / Guide：** 灰蓝工作外套、实用圆沿帽、简单面部、平静动作。用户已接受 B01 中明显高于主角的比例方向。未来需要招手、登船、接管、指向、划船；本轮只交付造型与局部动作示意。 / Slate coat, practical brimmed hat, simple face and calm gestures. The user accepts B01's taller-guide proportions. Full waving, boarding, takeover, pointing and rowing animation comes later.

**船 / Boat：** 低舷、水平甲板、宽而稳定的棕色木船，清楚的首尾和接岸位置，保留两人的空间。船、角色、桨、水面遮挡独立制作。 / A stable low timber hull with a level deck, clear bow/stern and boarding contacts. Produce boat, occupants, oar and water occlusion separately.

## 6. 材质板读法 / Material-board map

**中文：** M01 上排从左至右是干石灰岩、湿岩、草地与苔藓边缘、奶白兜帽布；下排是青绿布、船木、取食丝、水面。H01 上排是折叠桥、罗盘桥、检查点灯、悬丝；下排是低拱、裂岩、侧向水流、可选镜面桥。这些都是不可直接切图入库的形体和笔触样本。

**English:** M01 top row: dry limestone, wet rock, grassy/mossy lip, cream hood cloth; bottom row: teal cloth, timber, feeding silk, water. H01 top row: folding bridge, compass bridge, checkpoint lamp, threads; bottom row: low arch, cracking ledge, lateral current, optional mirror bridge. These are form and brush references, not ready-to-cut production atlases.

## 7. 资产锚点草案 / Proposed asset anchors

**中文：** 下表是未来分层素材的对齐建议，不是当前概念 PNG 的裁切坐标，也不改变既有碰撞合同。坐标约定在正式导入前统一：画框左上为原点，向右 x、向下 y；锚点写入素材清单，以像素值和逻辑单位映射共同记录。切勿从整张插画自动推导碰撞。

**English:** These are alignment proposals for future layered assets, not crop coordinates for the concept PNGs and not changes to existing collision contracts. Use top-left origin, x right and y down, recording pixel anchors and logical mappings before import. Do not infer colliders from paintings.

| 对象 / Asset | 锚点草案 / Anchor proposal | 后续核对 / Later verification |
| --- | --- | --- |
| 主角 / Hero | 静止脚底接地参考点；所有帧保持同一基准 / Shared grounded-feet reference across frames | 旧 40×40、[16,38] 仅为现有合同；新尺寸需显式映射 / Explicitly map any new frame from the existing 40×40, [16,38] contract |
| NPC | 脚底；登船时另设甲板接触标记 / Feet, plus boarding deck contact | 坐姿不能直接复用站姿视觉高度 / Account for seated/standing height |
| 船 / Ferry | 甲板中心；独立记录首尾登船点和水线 / Deck center, bow/stern boarding points, waterline | 甲板碰撞保持水平，浮动绘制与实际运动区分 / Level collider and explicit motion |
| 折叠桥 / Folding bridge | 固定铰链中心，远端锁扣接点 / Hinge center and remote catch point | 旋转后桥面和燕尾接点对齐 / Align deck and catch after rotation |
| 罗盘桥 / Compass bridge | 圆环中心、桥面轴心、指针共同轴心 / Shared ring/deck/pointer center | 指针垂直桥面；锁扣在下；字母独立绘制 / Perpendicular pointer, lower latch, separate labels |
| 悬丝 / Thread | 岩顶挂点和可见下端 / Ceiling attachment and visible tip | 每条线独立长度、碰撞与高光 / Per-strand length/collider/highlight |
| 固定灯 / Lamp | 柱脚地面点；发光点另设 / Post base and separate emission point | 不把光晕当实体 / Glow is not solid |
| 裂岩、低拱 / Rock hazards | 可玩地面接缝与碰撞轮廓标记 / Terrain seam and contour markers | 开裂状态共享接地边；低拱净空真实匹配 / Shared crack-state edge and real arch clearance |
| 水流、瀑布 / Current, waterfall | 水源点、终点和分层遮挡边界 / Source, endpoint, layer boundaries | 横向水流有玩法作用；观景瀑布仅装饰 / Lateral current acts; scenic waterfall decorates |

## 8. 已选失败效果 / Selected failure treatment

**中文：** 用户已选 D01 上排的少量象牙/暖金颜料微粒；下排灰蓝笔触保留为未选对照。不沿用旧红色纸碎效果。效果时长、帧数和运行时开销尚未定义。

**English:** The user selected D01's upper ivory/gold paint flecks; the lower gray-blue wash remains an unselected alternative. Do not inherit red paper shards. Timing, frames and cost remain undefined.

## 9. 后续制作规则 / Subsequent production rules

1. 用户选定图稿与修改项后，记录具体 ID/版本，才把本批母版标为已确认。 / Record user-selected IDs/versions and changes before approving masters.
2. 每次只生成一个资产类别或一组明确状态，并说明每张参考是风格、身份还是构图参考。 / Generate one defined asset or state group, naming each reference's role.
3. 先做代表性分层样件并放入运行时，验证脚底、遮挡、灯光、手机可读性和性能，再批量铺开。 / Validate representative layered samples in runtime before bulk production.
4. 输出透明背景、diffuse/emission/occlusion 等层时逐项检查；不能靠裁切概念图制造伪透明素材。 / Inspect transparency and diffuse/emission/occlusion layers explicitly.
5. 前景可读性优先；保持相同笔触尺度与远近细节关系；新图对照已确认母版检查。 / Prioritize readable foregrounds and consistent brush/detail scales against approved masters.
6. 所有未被用户选中的版本保留来源记录，避免后续误用为母版。 / Retain provenance and mark unselected/superseded references.

[共用提示词 / Shared prompt template](prompts/shared-template.txt) · [返回画册 / Back to gallery](index.html)
