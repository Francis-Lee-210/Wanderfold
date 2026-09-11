# 第一版MVP正式规格（中文对照）

[English specification — authoritative](./FIRST_RELEASE_MVP_SPEC.md)

**规格状态：**于2026-09-11整理已确认需求；仍须经过团队正常Review和Merge。实现尚未完成。本文是第一版MVP规格，不是MVP已经通过验收的报告。

**Primary owner：**@RIOne1，负责规格维护、中英文一致性和验收协调。实现责任属于领取各项Implementation Issue的成员，不代表规格负责人承担全部MVP开发。

**文档任务：**[#15 — docs: add the first-release MVP specification](https://github.com/UOA-CS734-S2-2026/project-implementation-journalocracy/issues/15)。Priority：High。该任务交付规格文档，而非实现完整MVP。

**权威关系：**英文文档是第一版规格的权威版。本文仅为对照翻译，章节结构、US／D／AC编号及范围与英文一致，两版必须同步更新。MVP Scope是简明范围摘要，Implementation Guide提供详细工程约束。若与本规格已确认规则发生冲突，须在实施前解决并同步文档，不得静默选择另一套需求。最新课程官方要求、仓库贡献规则及已接受ADR在各自领域继续有效。GitHub Issues跟踪工作与决策，#15跟踪本规格的交付。本文整合[#4中的原始文档工作](https://github.com/UOA-CS734-S2-2026/project-implementation-journalocracy/issues/4)，不重新打开该已完成任务。

## 问题陈述

关卡创作者需要在桌面端制作小型平台跳跃关卡，并在手机上测试完全相同的已保存版本。创作者需要知道实际游玩的版本，以及收到的完成报告是否属于该版本。手机玩家也需要简短的离线入门流程，学习下载关卡所使用的相同操作和机制。

仓库已有可运行的应用基础和首个Mobile移动切片，但还没有形成完整产品。Debug移动测试房不能证明离线官方关卡流程、编辑器保存、不可变跨设备试玩或结果回传已经完成。第一版必须连接这些行为，同时不能暗示社区发布、最终视觉设计或课程最终交付已经完成。

## 解决方案

### 目标与范围

通过两条完整用户流程交付全部已确认的第一版Must Have。保留现有MVP范围、架构和安全边界。已同意的美术变更采用Pixel Frog的Pixel Adventure 1精选静态子集作为可替换的第一版美术。下列补充决策明确此前未指定的行为，不增加高级玩法或社区功能。

**离线官方关卡流程：**Mobile无需网络即可横屏启动；选择`Play Official Levels`；依次完成内置`Tutorial`和`Basic Level`；看到`MVP Complete`；安全返回Home。两个关卡均使用`LevelDocumentV1`和下载试玩共用的Flame Runtime。

**Web到Mobile试玩流程：**在Web注册并登录；编辑、验证并明确将一份Draft保存到PostgreSQL；创建不可变PlaytestSnapshot和24小时PlaytestSession；显示QR／PIN；Mobile解析访问；验证精确Document及Hash；到达终点；提交客户端声明的`Passed`；Web展示同一Session和Snapshot的结果。

MVP可在本地或LAN运行。任何步骤都不得由Seeded Success、管理员捷径或写死的成功响应代替。公网Cloud部署及其他课程交付门槛仍须在课程评估提交前完成，但不是本次本地／LAN MVP的完成条件。

### 当前实现基线

检查基线包含可运行的Web／API／Mobile／Contracts基础，以及[#13](https://github.com/UOA-CS734-S2-2026/project-implementation-journalocracy/pull/13)合并的移动切片：确定性Pure Dart移动、Solid Platform碰撞、键盘／多点触控适配器、Flame集成和Debug移动房。2026-09-11检查的基线是`2f0b372`，包含[#14](https://github.com/UOA-CS734-S2-2026/project-implementation-journalocracy/pull/14)的CI策略；检查#15文档分支时，本地main和远程跟踪引用均指向该提交。CI优化没有增加MVP产品能力。这是带日期的本地检出快照，不代表之后远程不会变化。

完整关卡契约、PostgreSQL／Prisma／Better Auth集成、编辑器、官方关卡、其余玩法、QR／PIN访问、结果及完整验收证据仍待实现。历史移动测试结果不能证明完整MVP通过。素材采用是需求，本规格不声称素材包已下载、检查或集成。

## 用户故事

### Mobile与离线游玩

1. **US-01：**作为手机玩家，我希望Home及其他页面始终横屏，以便操作和游戏使用一致方向。
2. **US-02：**作为手机玩家，我希望Home提供`Play Official Levels`和`Test a Level`，以便选择离线游玩或创作者的试玩。
3. **US-03：**作为离线玩家，我希望Tutorial和Basic Level内置于应用，以便无需注册或联网即可游玩。
4. **US-04：**作为新玩家，我希望Tutorial教授触控移动、Ground Jump、陷阱、死亡／重生、单向平台和终点，以便理解完整的基础规则。
5. **US-05：**作为玩家，我希望完成Tutorial后进入组合这些机制的简短Basic Level，以便练习所学内容。
6. **US-06：**作为玩家，我希望Basic Level完成后显示`MVP Complete`并提供安全返回Home的方式，以便流程有明确终点。
7. **US-07：**作为玩家，我希望能同时触控移动和跳跃，并具有一次可变高度Ground Jump、Coyote Time和Jump Buffer，以便操作灵敏、结果可预测。
8. **US-08：**作为玩家，我希望Solid Platform、单向平台、方向性尖刺和越界死亡在官方及下载关卡中一致，以便已学规则继续适用。
9. **US-09：**作为玩家，我希望一次死亡锁定输入、显示短暂反馈、重生且只增加一次尝试次数，以便失败清晰且不重复惩罚。
10. **US-10：**作为玩家，我希望Pause／Resume保留当前尝试次数并清除残留按住输入，以便恢复时不会意外移动或跳跃。
11. **US-11：**作为玩家，我希望Restart重置当前关卡并将尝试次数设为1，以便主动重新开始本关。
12. **US-12：**作为玩家，我希望Exit安全返回Home，以便离开任一种关卡时不会残留操作或游戏状态。

### 身份与桌面编辑

13. **US-13：**作为创作者，我希望使用Email／Password注册、登录和退出，以便保存的工作属于自己的账号。
14. **US-14：**作为创作者，我希望编辑器需要登录且Draft与其他账号隔离，以便其他用户不能读取或覆盖我的内容。
15. **US-15：**作为创作者，我希望拥有一份带Title和可选Description的Active Draft，以便MVP编辑流程清晰简单。
16. **US-16：**作为创作者，我希望使用固定32×18网格和32像素逻辑Tile，以便Web和Mobile解释相同的位置。
17. **US-17：**作为创作者，我希望有Solid Platform、单向平台、Spawn、Goal、四方向Spike和Erase工具，以便使用全部支持的机制制作关卡。
18. **US-18：**作为创作者，我希望放置新Spawn或Goal能以一个可撤销命令移动已有对象，以便避免意外重复。
19. **US-19：**作为创作者，我希望冲突放置被拒绝并得到有用解释，以便对象不会静默重叠或擦除无关内容。
20. **US-20：**作为创作者，我希望编辑命令支持Undo／Redo，以便在本地修正和比较修改。
21. **US-21：**作为创作者，我希望验证提示指出规则及相关坐标，以便在保存或试玩前修复无效内容。
22. **US-22：**作为创作者，我希望结构验证与可通关证明明确区分，以便合法地图不会被错误宣称一定可完成。
23. **US-23：**作为创作者，我希望明确Save并看到`Unsaved`、`Saving`、`Saved`、`Save failed`反馈，以便知道服务器是否接受当前工作。
24. **US-24：**作为使用多个标签页编辑的创作者，我希望旧版本保存被拒绝且本地修改不丢失，以便旧副本不会静默覆盖较新Revision。
25. **US-25：**作为创作者，我希望未保存时离开会收到警告，以便决定是否保留工作。
26. **US-26：**作为创作者，我希望首次保存前后都有防抖、账号专属的本地安全副本，以便中断后可恢复编辑内容。
27. **US-27：**作为创作者，我希望恢复过程保持账号边界且仍需明确保存到服务器，以便他人的本地数据不会进入我的Draft。

### 精确快照手机试玩

28. **US-28：**作为创作者，我希望只有当前Draft有效且成功保存后才启用`Test on Mobile`，以便测试代表已保存内容。
29. **US-29：**作为创作者，我希望试玩冻结带独立标识及Hash的不可变Snapshot，以便之后编辑不改变被测版本。
30. **US-30：**作为创作者，我希望新试玩替换此前Active Session，以便MVP只有一个当前可分享试玩。
31. **US-31：**作为创作者，我希望同时看到QR、六位PIN、有效期、Snapshot标识和结果状态，以便在手机上打开并辨认测试。
32. **US-32：**作为创作者，我希望同一标签页刷新后恢复仍有效的临时QR／PIN授权信息，以便普通刷新不会无谓中断试玩。
33. **US-33：**作为创作者，我希望缺失或过期的授权信息得到解释且只能明确操作后替换，以便应用不会伪称恢复凭据或静默新建Session。
34. **US-34：**作为手机测试者，我希望无需Web登录即可扫描QR或输入六位PIN，以便持有有效试玩凭据就能获得临时访问。
35. **US-35：**作为手机测试者，我希望只有主动扫描时才申请Camera权限，拒绝后仍可用PIN，以便不允许相机访问也能试玩。
36. **US-36：**作为手机测试者，我希望有清晰的加载、无效、过期、网络错误和重试状态，以便理解打不开试玩的原因。
37. **US-37：**作为手机测试者，我希望游戏开始前验证Session、Schema和Content Hash，以便不会游玩未知或被改变的关卡数据。
38. **US-38：**作为手机测试者，我希望到达终点后为精确Session和Snapshot Hash提交`Passed`，以便创作者收到正确结果。
39. **US-39：**作为手机测试者，我希望网络重试不会创建重复结果，以便一次完成只对应一个存储结果。
40. **US-40：**作为创作者，我希望Web只显示当前Session及Snapshot的结果，以便不会把旧结果误认为新测试。
41. **US-41：**作为手机测试者，我希望Session有效期间可重玩，以便一次完成报告不会过早终止试玩。
42. **US-42：**作为手机测试者，我希望其他解析替换我的Result Credential时有明确解释，以便重新解析访问而非反复使用旧凭据提交。
43. **US-43：**作为创作者，我希望结果明确标注为客户端声明，以便`Passed`不会被当作服务器验证的游戏过程或反作弊证明。

### 表现、团队交付与验证

44. **US-44：**作为玩家，我希望有清晰可读的静态角色、地形、陷阱、终点和背景美术，以便视觉表达支持的规则而不改变碰撞几何。
45. **US-45：**作为组员，我希望使用获准且可追溯的CC0 Pixel Adventure 1子集，以便导入素材有明确来源且便于理解、维护和分发。
46. **US-46：**作为组员，我希望最终品牌及素材包内不支持的功能仍在MVP之外，以便美术来源选择不会扩大玩法范围。
47. **US-47：**作为开发者，我希望TypeScript和Dart验证相同Fixtures及Hash，以便集成不依赖互不兼容的假设。
48. **US-48：**作为账号持有人，我希望有服务器所有权检查、输入限制、限流和凭据保护，以便产品不依赖信任浏览器或关卡文档。
49. **US-49：**作为组员，我希望有可重复的Setup、Build、Check、Migration和独立测试数据，以便无需其他开发者的私有环境即可复现。
50. **US-50：**作为评估者或组员，我希望两个平台都能构建启动，且实体手机完成QR到游戏再到Web的验收，以便跨设备产品具有真实证据。
51. **US-51：**作为贡献者，我希望能负责独立Implementation Issue并测试自己的工作，以便责任和贡献可见，而非将全部MVP交给一个人。
52. **US-52：**作为双语组员，我希望有指向英文权威版的对应中文翻译，以便语言辅助不会产生冲突需求。
53. **US-53：**作为团队成员，我希望明确MVP之后的部署、性能、平台和安全门槛，以便本地MVP不会与课程最终提交完成混淆。

## 实施决策

### D-01 — 架构、术语与兼容性

保持Mobile、Web、API及纯数据Contracts独立边界。Mobile使用Flutter／Dart和Flame；Web使用React／TypeScript／Vite；权威后端使用Fastify／TypeScript、Prisma、PostgreSQL和Better Auth。JavaScript包共享npm workspaces及一个根Lockfile；Flutter保留独立Package及Lockfile。配置与工具链政策由仓库管理，本规格不升级依赖。

统一使用`LevelDocumentV1`、`Draft`、`PlaytestSnapshot`、`PlaytestSession`、`PlaytestResult`、`ownerId`、`schemaVersion`。保留运动术语`Movement Intent`、`Ground Jump`、`Coyote Time`、`Jump Buffer`、`Solid Platform`。应用记录使用不透明UUID，JSON字段用lower camel case，时间用ISO 8601 UTC，传输Duration用整数毫秒。破坏性文档变更必须使用新Schema版本，不得改变版本1的含义。

身份、所有权、持久化、快照状态、访问和结果只由API决定。Web不得直接访问PostgreSQL；Mobile不得导入TypeScript实现代码。Contracts包含Schema、Fixtures、生成类型、验证错误码和Hash向量，不含UI、游戏、服务器或数据库逻辑。跨语言兼容性通过共享数据Fixtures证明。

### D-02 — 关卡几何、占位与上限

`LevelDocumentV1`使用`schemaVersion` 1，固定32列×18行，逻辑Tile为32像素。Terrain为确定性Row-major数组，正好576格；标识符仅有`empty`、`solid`、`oneWay`。Object标识符仅有`playerSpawn`、`goal`、`spikeUp`、`spikeDown`、`spikeLeft`、`spikeRight`，坐标为地图范围内的整数网格位置。

已保存／可游玩的文档恰好有一个Spawn和一个Goal。每格最多一个Object，所有Object只能位于`empty` Terrain，不能与`solid`、`oneWay`或其他Object重叠。Spike放在相邻空格，而非嵌入支撑Terrain。Object最多576个；该上限不放宽占位和唯一对象规则。

拒绝未知字段／标识符、类型错误、坐标越界、非法占位和不支持版本。不得静默去除字段或强制转换非法值。Title、Description、数据库ID、所有权、时间、试玩状态、Tutorial UI均在Level Document之外。可执行内容、任意URL、上传素材路径及第三方Sprite文件名都不是契约值。

Title去除首尾空白后包含1–80个Unicode码点。可选Description最多500个Unicode码点，空Description表示为`null`。按Unicode码点而不是UTF-16 Code Unit或显示字素计数。为避免字节计数歧义，64 KiB Document上限以验证并规范化后的UTF-8表示计算（65,536字节，不含外层Metadata）。完整Application JSON Request Body另设128 KiB（131,072字节）上限，包含Metadata和空白，在JSON解析前执行。两个限制都必须满足；格式排版不应改变Document大小或Hash结果。客户端和API必须对边界及Unicode样例达成一致；超限拒绝而非截断。

验证仅检查结构和确定性本地规则，不计算可通关性、跳跃可达性或难度。编辑器可暂时保有未完成的本地状态，但保存和试玩必须使用合法文档。

### D-03 — 规范化与快照标识

先验证，再按RFC 8785兼容规则规范化JSON，并对Canonical UTF-8字节计算SHA-256。小写十六进制Content Hash存为Snapshot Metadata，不是被Hash文档内部的字段。Web、API、Mobile使用一致的Valid／Invalid／Hash Fixtures。Mobile重算Hash，不匹配时拒绝游戏。

PlaytestSnapshot包含自身UUID、来源Draft ID、创建时捕获的Owner、Title／Description、Schema版本、不可变且已验证的JSONB Document、Hash及创建时间。不提供Snapshot更新Endpoint。之后Draft Save不会改变Snapshot；下载和存储文档在规范化后保持字节等价。

### D-04 — Web身份与PostgreSQL持久化

从首次实现开始使用PostgreSQL，通过Prisma访问及执行事务，使用Prisma Migrate管理经Review、可重复的Migration。使用Better Auth官方Prisma Adapter和Password／Session实现。在相应实施任务中选择、测试并锁定兼容的Better Auth／Prisma版本。通过支持的工具生成所需Auth Models，再Review并执行Migration；不手写Password Hashing，也不另建Session系统。

应用Owner从已认证Server Session取得。不得信任客户端Ownership，不把Auth内部结构暴露为应用记录。数据库Unique Constraint强制每个Owner只有一份可变Draft。Draft记录不透明ID、Owner、Title／Description、Schema版本、已验证JSONB Document、正整数Revision以及创建／更新时间。

首次明确Save仅在Draft不存在且`expectedRevision`为`null`时创建Revision 1。更新要求当前正整数Revision，并原子增加Revision。旧的首次Save或旧版本更新返回`409 DRAFT_REVISION_CONFLICT`，不能覆盖较新内容。加载不存在的Draft返回`404 DRAFT_NOT_FOUND`，不暗中创建。冲突时保留本地修改，不静默强制保存。

### D-05 — 桌面编辑器与恢复

提供注册、登录、受保护编辑器Route及退出。已认证用户进入编辑器；退出清除已认证应用状态并返回登录。按现有计划分离纯Editor State／Commands、Validation、React UI、Konva Rendering／Input、TanStack Query Server State和API Client。Canvas Node只是View，不是Source of Truth。编辑命令无需渲染Canvas即可测试。

提供必需Palette、Pointer放置、Erase、Title／Description、Undo、Redo。移动Spawn或Goal是一个原子可撤销命令。冲突放置或Terrain绘制必须拒绝并解释，不能部分修改关卡、删除已有内容或新增Undo记录。删除已有内容应明确使用Erase。加载不同权威Draft时清除不兼容历史。Pan／Zoom不是必需功能；若以后基本桌面可用性确实需要，也不得改变逻辑坐标。

Save由用户明确触发。只有API成功后显示`Saved`，并区分`Unsaved`、`Saving`、`Save failed`。有未保存修改时，Navigation／Close需警告。防抖安全副本按账号和Draft隔离：首次保存前使用临时`new`身份，创建后迁移至返回的Draft ID并删除对应临时副本。成功保存后按一致方式更新或清理对应副本。不得恢复其他用户的副本，也不能把它当作权威Server Autosave。

Invalid、Unsaved、Saving、Save Failed时禁用`Test on Mobile`。Session创建只冻结已保存Server Copy，不接收未保存Browser内容。Save／Session并发不能静默把另一Revision标成被测版本：服务器使用原子保存快照，以返回的Snapshot标识为准。

### D-06 — PlaytestSession与Web授权信息生命周期

Session包含自身UUID、Snapshot和Owner ID、创建时间、Expiry、撤销状态、可空且唯一的Active PIN Lookup、QR Token Hash及可空的当前Result Token Hash。按API时钟在创建后正好24小时过期。每个Owner最多一个Active Session。创建替代项必须原子撤销旧Session、清空旧Active PIN Lookup、创建不可变Snapshot并创建新Session；失败不能留下部分变化。

生成六位数字PIN，保留前导零。用HMAC-SHA-256及独立`PLAYTEST_PIN_HMAC_SECRET`计算Lookup；Secret至少32个随机字节，与Better Auth Secret分开。分配前释放过期／撤销PIN Lookup；通过数据库唯一性处理并发，碰撞时换PIN重试。Secret轮换必须有明确的Active Session失效或兼容计划。

QR和Result Credential使用密码学安全随机数，至少128-bit熵；只存SHA-256 Hash。QR携带不透明Token或包含该Token的严格文档化应用链接，不含Level Document。扫描器只接受选定格式；支持任意URL或操作系统Deep Link不是额外MVP要求。

Raw QR／PIN仅在Session创建响应中返回。Web同时展示Session标识、Snapshot ID／Hash摘要、Expiry及结果。临时创建授权信息仅存于当前标签页、按账号限定的`sessionStorage`。刷新后只有已认证API确认Owner Session标识一致、仍Active且Expiry匹配，才恢复它。退出、过期、撤销、替换或不匹配时清除。缺失时提供明确Create New Playtest，不声称可重建旧凭据。Raw Playtest Credential不得进入`localStorage`。

以有界Polling或受控Refetch更新结果，禁止无控制高频请求。显示的结果必须持续绑定当前Session／Snapshot。不得静默重建过期Session。

### D-07 — Mobile访问与单个当前结果凭据

Mobile无需Web登录，使用QR Token或六位PIN中的一项解析访问。API检查Active State及自身时钟，返回Snapshot Metadata、Canonical Document、Hash、Session ID和Session-scoped Result Credential。Mobile在开始前验证，并提供有用的Loading、Invalid、Expired、Network Error及Retry状态。仅在扫描开始时请求Camera权限，拒绝后仍可使用PIN。

每次成功Resolve都生成新的Result Credential，并原子替换Session存储的Result Token Hash。初始Hash可为Null，只有最后提交成功的Resolve所发凭据能提交结果。再次Resolve（包括在另一手机上）使旧结果凭据失效，但不改变Snapshot、不替换Session、不删除已有Passed，也不延长Expiry。被拒绝的Resolve不得轮换凭据。并发Resolve／Result必须遵守相同的事务有效性规则。

旧设备可能仍能显示已加载游戏，但过时凭据不能记录`Passed`。提交被拒绝时，说明访问已无效并提供明确重新解析，而非宣称成功或无限重试。撤销／过期仍会阻止后续有效访问及结果提交；不加入永久离线关卡库或后台离线提交队列。只有API确认后才能声称结果已保存。访问仍有效时可正常重试，但必须保持幂等。

### D-08 — Passed与API行为

PlaytestResult记录自身UUID、唯一Session ID、Snapshot ID、精确Hash、`passed`、`clientClaimed: true`及API时钟完成时间。要求当前Session-scoped Credential、Active且未过期Session以及精确Snapshot Hash。首次有效结果返回`201`；完全一致的重复有效提交返回已有结果及`200`。唯一Session约束及Transactional Create-or-read处理并发重复。即使结果已存在，也要拒绝不匹配、未知、过期、撤销或无效凭据的请求。`Passed`不会终止其他条件仍有效的Replay访问。

Application REST／JSON API位于`/api/v1`，Better Auth使用其支持的`/api/auth/*`边界。Route职责为Health、认证后的Singleton Draft读取／Upsert、认证后的Session创建与Owner-only Session／Result读取、无需Web认证但基于凭据的Resolve，以及凭据授权的结果提交。对应`GET /api/v1/health`、`GET/PUT /api/v1/draft`、`POST /api/v1/playtest-sessions`、`GET /api/v1/playtest-sessions/:sessionId`、`POST /api/v1/playtest-sessions/resolve`、`POST /api/v1/playtest-sessions/:sessionId/results`。

Body、Parameter、Query、Response均须Schema验证。使用稳定Error Code和GUIDE规定的HTTP语义：成功`200/201`；输入无效`400`；凭据缺失／无效`401`；未授权`403`或保护隐私的`404`（不应暴露存在性时优先后者）；未知资源`404`；无法解决的冲突`409`；可安全披露的过期／撤销访问`410`；超限Payload `413`；限流`429`；意外失败返回通用`500`。Owner读取不暴露凭据Hash，也不重建Raw Credential。Result Credential只授权自己的Session，不授权访问Owner Draft。

### D-09 — Mobile Runtime、流程与尝试次数

保留已接受的确定性Pure Dart固定步长Kinematic Movement及显式碰撞边界。Flame仍为表现／生命周期适配层，不以Forge2D替换运动核心。保留已接受的120 Hz步长、有界追赶、Responsive调校、输入聚合、100 ms Coyote Time和120 ms Jump Buffer作为当前基线。Gameplay Tuning集中保存。新增必需机制应明确扩展现有架构，不能因素材包演示其他物理而替换它。

逻辑几何独立于美术：Player表现为32×32逻辑像素，Hitbox为20×28，并保留现有Spawn Anchor。相反Movement Intent应可预测地合并；跳跃不能产生第二次空中跳。Pause、Focus Loss、Restart、Unload、Disposal清除按住输入。保留已接受的Contained／Static表现基线，不把后续Following Camera／Scenery想法加入MVP验收。

提供Solid Platform、单向平台、四方向尖刺、越界死亡和Goal。单向平台支持从上方落地，同时允许向上穿过。Tutorial通过UI Overlay教授这些行为，不使用可执行关卡内容。内置关卡及远程Snapshot共用Runtime和Contract。

明确表示Spawning、Alive、Dying、Respawning、Completed。只有Alive接受Movement Input。死亡只发生一次，锁定输入，显示约500 ms反馈，并重置位置／速度以重生。进入每关均为Attempt 1；一次死亡／重生只加一。Pause／Resume保留次数，Restart重置当前关卡及次数为1。Restart不创建、续期或延长Remote Session。Goal只完成一次，阻止之后重复死亡／完成／结果转换。Exit安全清理游戏状态并返回Home。

### D-10 — 静态Pixel Adventure 1美术

使用[Pixel Frog的Pixel Adventure 1](https://pixelfrog-assets.itch.io/pixel-adventure-1)精选子集作为默认、可替换MVP美术来源。官方页面将PNG素材包标为[CC0 1.0 Universal](https://creativecommons.org/publicdomain/zero/1.0/)，允许修改和分发（含商业用途），且不要求署名。官方来源与CC0条款于2026-09-11核对。项目仍要求署名／来源记录，这是项目证据要求，不是额外CC0条件。

只选择静态帧及地形Variant。不引入动画播放、Sprite State Machine、额外Skin、Enemy、Collectible、Moving Platform或其他Demo机制。这不是最终产品主题、故事、视觉识别或美术方向。素材包提供图片，不代表为本项目提供了可用的Gameplay或Demo代码许可。

提供透明Player、Solid Platform、明显区分的One-way Platform、方向清晰的Spike、Goal PNG及独立横屏背景。透明Padding、Cropping或视觉变化不得改变逻辑Hitbox。采用前检查实际压缩包及文件，公开页面不能证明每张所选图片都符合尺寸、透明度和可读性。必要时改造合适的素材，但不增加行为。在合规替代素材集成前，现有不透明Solid Platform图仍标为可替换的移动切片限制。

记录作者、Source URL、精确许可及链接、实际获取日期、压缩包名称／Checksum、所选源文件、用途，以及Cropping／Scaling／Recolouring等转换。记录真实下载Metadata，不编造版本或Checksum。维护限定于第三方素材的说明；素材CC0不改变仓库代码许可。迁移中保留旧生成素材时，保留真实来源记录。本规格不要求新一轮AI生成最终美术。

### D-11 — 安全、隐私与可部署性

使用JSON Schema／Ajv输入验证，在解析无界数据前限制Request Size，使用环境配置CORS，并在每个相关操作执行Server-side Ownership检查。通过有界失败处理，对注册、登录、Token／PIN解析及相关凭据Endpoint限流。Development／Test／Production数据环境分离，测试使用专用Database或Schema，不使用Production用户数据。

Password、数据库凭据、Auth Secret、PIN HMAC Secret、Raw PIN、QR／Result Token及Session Credential不得进入Source Control或Log。API不得暴露SQL、Prisma Error、内部表、Stack Trace或凭据Hash。Snapshot Content Hash是有意公开的完整性Metadata。安全环境示例、Production Build、Migration命令及Health Check须支持后续部署，无需重写代码或写死Hostname、私有IP、Port、Credential。后续公网部署按环境配置HTTPS及安全Cookie。Browser Storage不是XSS防护，必须防止不可信Script／HTML执行。

数据库唯一性保障Draft Ownership、Active PIN Lookup和每Session一个结果；并发下通过事务强制每Owner一个Active Session。添加合适的Owner／Snapshot／Expiry查询索引。Review Migration SQL，不修改已应用的共享Migration，不使用Production Schema Push作为部署流程。不预置虚假验收结果。

维护MVP OWASP风险／控制／测试Checklist，涵盖访问控制、注入、身份认证、错误配置、依赖漏洞、密码学、日志／监控。记录实际控制和证据，不宣称认证或完整OWASP合规。

### D-12 — 团队责任与文档交付

建议工作流仍为Mobile／Game、Web／Editor、API／Data／Auth及Contracts／Integration／QA。无论谁维护整体规格，成员都可领取独立Implementation Issue。每项Issue有自己的Owner、验收标准、测试和可Review PR。每位Owner测试自己的工作；集成协调不代表一个人承担全部测试。每周检查工作量和依赖。

对已同意的美术政策、尝试次数、占位、上限和结果凭据生命周期，保持MVP Scope、Implementation Guide及Spec的中英文同步。两份Spec使用相同US／D／AC编号并互相链接。仓库交付顺序为Issue → 最新main → 新短期Issue分支 → PR → Review／Checks → 作者Squash Merge。#15在文档验收条件及正常Review／Merge流程满足后可以关闭。该关闭不代表产品完成：下列全部MVP验收条件仍须通过独立负责的实施工作提供实现和证据。

## 测试决策

### 最高验收边界与已有下层测试边界

最高验收边界是用户可见的应用行为，包含离线官方关卡流程及完整Web／API／PostgreSQL／实体Mobile／Web流程。使用真实应用和测试PostgreSQL，不能加入绕过Endpoint、预置`Passed`或写死成功响应来通过验收。

复用现有Fastify Application Construction／`inject()`边界、React Testing Library Shell测试、Pure Dart移动测试及Mounted Flame集成。扩展这些边界以测试应用Route和新机制。在相应实现阶段加入Pure TypeScript Editor Command测试、共享TypeScript／Dart Contract Fixtures、Playwright Browser Flow及Mobile Integration／Device覆盖；这些是计划，不是当前已经完成的测试套件。断言可观察行为，不断言私有Helper结构、精确数据库查询调用顺序或Canvas Node内部实现。

### 必需覆盖

- **Contracts：**Valid／Invalid一致性、稳定Error Code、未知字段／标识符、精确Grid／Terrain大小、对象唯一性和占位、Unicode／大小边界、Canonical Hash向量。
- **Mobile：**移动／停止及多点触控；单次Ground Jump；宽限窗口和可变高度；Solid Platform和One-way碰撞；Spike／越界死亡；输入锁定；一次尝试次数增加；重生；Restart-to-1；Pause／Resume／Exit输入清理；单次Goal；离线流程；QR／PIN和权限回退；Hash拒绝；访问替换；过期／撤销访问；成功、失败和重试结果提交。
- **Web：**注册／登录／退出Guard；工具、原子Spawn／Goal移动、冲突拒绝和Erase；Undo／Redo；Validation；Save状态；Revision Conflict保留；离开警告；临时Safety Copy迁移／恢复／用户隔离；Saved-only Testing；sessionStorage恢复／清除／缺失Grant行为；精确Session结果展示。
- **API／PostgreSQL：**受支持的Better Auth账号／Session流程；未登录和跨用户拒绝；Singleton Draft约束；旧Create／Update及并发Save；不可变Snapshot；原子Session替换及Owner并发；六位PIN／HMAC／唯一性／碰撞重试／清理；凭据仅Hash存储；Resolve及结果凭据轮换（含并发）；过期／撤销；精确Hash；结果幂等（含并发重复）；Schema／Body上限；Rate Limit；安全Error；Health。
- **美术：**检查选用文件、透明度、方向可读性、尺寸、像素与Hitbox独立性、Editor／Runtime一致标识，以及完整来源／许可／修改证据。静态美术不得引入动画或额外机制。

### 可重复检查与设备证据

保留现有仓库验证，并提供`npm run typecheck`、`npm run test`、`npm run build`、`npm run contracts:check`、`npm run test:e2e`、`flutter analyze`、`flutter test`、`flutter test integration_test`的可重复等价入口，同时使用仓库相应Lint／Check入口。必需检查不能只是未记录的手动步骤。在检查基线中，`npm run check`覆盖现有JS／TS Lint、Typecheck、Test和Build，Flutter Analysis／Test独立运行。Contract Parity及E2E命令／设备套件仍待实现。当前Docs-only CI只执行Scope Detection和CI Policy Tests，不执行应用检查；其成功不能证明Runtime验收。未运行的检查仍未验证，CI配置本身不是通过结果。

记录Android和iOS构建／启动成功、两个平台的离线官方关卡和PIN路径，以及至少一台实体手机的QR扫描。记录Device／OS、Build Mode、日期、场景、结果和已知限制，不收集不必要的个人设备标识。

最终本地／LAN验收从独立测试PostgreSQL及Migration开始，启动真实API／Web，通过Web注册，创建并保存合法关卡，创建QR／PIN，在实体手机解析，完成精确Snapshot，获得API对`Passed`的确认并在Web显示。还须证明另一账号不能访问Owner Draft或Owner Session View。只有所有步骤成功才记录最终`Passed`。

## 验收标准

以下为产品级标准，不是#15的文档专用Checklist。本基线保持未勾选；标记满足前须链接实际实现及验证证据。确认或合并规格不等于产品完成。

- [ ] **AC-01 — 范围与语言：**英文权威Spec、中文对照及受影响MVP／GUIDE文档对全部确认需求一致，最终产品识别仍为TBD。
- [ ] **AC-02 — 架构：**Mobile／Web／API／Contracts边界、工具链／依赖锁定政策、安全配置、可重复Setup／Build／Migration和Health Check得到保留。
- [ ] **AC-03 — 契约：**精确Grid、标识符、占位、对象数量、Unicode文本限制、Document／Body上限及严格拒绝规则通过共享Fixtures验证。
- [ ] **AC-04 — 完整性：**TypeScript和Dart产生预期Canonical Hash；Mobile在游戏前拒绝无效版本或不匹配Snapshot。
- [ ] **AC-05 — 身份与所有权：**Better Auth注册／登录／退出及受保护Route工作；API拒绝未登录和跨用户数据访问。
- [ ] **AC-06 — Draft：**每Owner一份Draft持久化于PostgreSQL；明确Save正确创建／增加Revision，旧／并发写入不能覆盖新内容。
- [ ] **AC-07 — 编辑器：**所有必需工具、唯一Spawn／Goal移动、冲突拒绝、Erase、Undo／Redo及可操作Validation正常工作。
- [ ] **AC-08 — 保存／恢复：**Save反馈、离开警告、本地恢复、临时Key迁移和账号隔离通过；Safety Copy不被当作Server Autosave。
- [ ] **AC-09 — Snapshot／Session：**Saved-only Testing创建不可变Snapshot及每Owner唯一Active Session；替换／撤销和并发创建具备原子性。
- [ ] **AC-10 — 凭据：**六位PIN HMAC／唯一性／清理及Token仅Hash存储通过；再次Resolve仅替换当前Result Credential，不延长Expiry或删除结果。
- [ ] **AC-11 — Web授权信息：**QR／PIN／Expiry／Identity／Result展示和当前标签页Grant恢复／清除／替换通过，Raw Credential不持久化于localStorage。
- [ ] **AC-12 — Mobile访问：**QR及PIN解析正确Snapshot；Camera拒绝、无效凭据、加载、过期、网络失败、重试、旧结果凭据均有真实状态。
- [ ] **AC-13 — 玩法：**必需移动、Solid Platform、单向平台、方向性Spike、死亡／重生、尝试次数、Pause／Resume／Restart／Exit及单次Goal通过。
- [ ] **AC-14 — 离线流程：**Tutorial和Basic Level在共享Runtime离线工作，教授／组合所需机制，以`MVP Complete`结束并安全返回Home。
- [ ] **AC-15 — 结果：**有效精确Hash完成经确认并显示为客户端声明`Passed`；重复／并发提交幂等，无效访问绝不能记录成功。
- [ ] **AC-16 — 美术：**获准静态Pixel Adventure子集及保留的迁移素材有准确来源记录；所有必需视觉角色和透明度要求满足，不改变Hitbox或增加动画。
- [ ] **AC-17 — 安全：**输入／大小／频率／CORS／Auth／Credential控制、测试数据隔离、安全Error／Log及有证据支持的MVP OWASP Checklist完成。
- [ ] **AC-18 — 自动化验证：**相关Analysis、Lint、Unit／Component／Integration／E2E、Fixture、Migration和Build检查实际运行通过，并记录命令及结果。
- [ ] **AC-19 — 设备与完整流程：**Android和iOS Build／Launch、离线关卡、PIN路径通过；实体手机QR流程完成精确Snapshot并将`Passed`回传Web，跨用户拒绝得到验证。
- [ ] **AC-20 — 交付：**记录已知限制、每Issue Ownership、正常Review／Merge要求及强制Post-MVP课程门槛。只有全部MVP标准经验证完成才能宣称第一版产品完成，单独关闭#15不能。

## 范围之外

不包含公开关卡发布、审核、社区浏览、Like／Vote／Comment、素材上传、可执行关卡Script、自定义美术编辑器、多Draft、Draft List／Delete／Archive、每Owner多个Active Session、Server Autosave History或并存Result Credentials。不在选定Body-level Revision系统之外再加入ETag／If-Match。

不包含邮箱验证、密码恢复、OAuth、Admin UI、复杂角色、自定义Password／Session系统或替代的过渡应用数据库。不包含Double Jump、Dash、Wall Jump／Slide、Slope、Moving Platform、Checkpoint、Lives／Game-over、Enemy、Combat、Inventory、Skill、Score、Timer、Animation Runtime、Sprite State Machine、Skin、Audio、Haptics、Parallax、Final-art Pipeline及延期Following Camera改进。

不包含自动可通关证明、难度估计、Replay Verification、反作弊声明、永久社区内容缓存或持久离线结果提交队列。不要求Mobile浏览器优化、App Store发布、Production Signing，也不决定最终产品名称／故事／主题／UI。

**强制Post-MVP课程门槛：**公网HTTPS Web／API／持久PostgreSQL部署；有记录的部署Migration及Restart／Redeploy后持久性；外部网络手机试玩及评估URL；完整Android／iOS官方／远程测试矩阵；有记录且可重复的Performance Budget／Load／Frame证据（Cold Start单独记录）；最终部署安全／OWASP证据及接受的依赖风险；完整README／Run／Test信息、Project进展、每周会议／任务分配记录、可归属贡献和正确仓库卫生。以上在评估提交前仍为强制要求，不是可选未来想法。宣称最终课程合规前须核对更新的官方要求。

## 补充说明

- 本文是整体规格及验收基线。不同成员可领取独立Implementation Issue，并引用相应US／D／AC编号。文档任务不创建或分配这些Issue，不修改Milestone／Project，也不实现功能。
- #15为文档交付Tracker。其当前Label、Assignee、Priority、Project Status以GitHub Metadata为准，不复制为产品需求。编写文件不包含自动发布Tracker或修改Ready Label。
- 美术修订以选定CC0静态来源政策替代原AI-only政策。尝试次数、占位、上限和Result Grant规则已同步至Scope／GUIDE中英文。保留历史移动PR证据的历史性质，不能改写成当时已有新素材。
- 本规格任务未检查素材压缩包及精确Sprite选择。AC-16通过前，素材集成必须补齐这些证据。
- 实施顺序仍为Contract／Data／Auth基础；最小完整Saved Draft到Mobile再到Web垂直切片；然后官方关卡、错误／恢复流程、静态美术替换、安全／自动化覆盖及实体设备验收。这是依赖指导，不是新任务分配或编造日期。

### 范围追溯

| 既有Must Have领域 | 决策覆盖 | 产品验收 |
|---|---|---|
| 产品闭环与Mobile | D-07, D-08, D-09 | AC-12–AC-15, AC-19 |
| 仓库与架构 | D-01, D-11 | AC-02 |
| Web编辑与恢复 | D-04, D-05, D-06 | AC-05–AC-09, AC-11 |
| API、数据与身份 | D-04, D-06, D-07, D-08 | AC-05, AC-06, AC-09, AC-10, AC-15 |
| 共享契约与完整性 | D-02, D-03 | AC-03, AC-04 |
| 可替换美术（已确认来源变更） | D-10 | AC-16 |
| 测试与安全 | D-11、测试决策 | AC-17–AC-19 |
| Cloud-ready基础 | D-01, D-11 | AC-02, AC-20 |
| 团队责任与完成定义 | D-12 | AC-01、AC-20及全部产品标准 |
| 后续强制课程交付 | 范围之外：强制Post-MVP门槛 | AC-20记录这些门槛，但不代表已完成 |

### 来源基线

- [First Release MVP](https://github.com/UOA-CS734-S2-2026/project-implementation-journalocracy/blob/2f0b372/docs/FIRST_RELEASE_MVP.md)
- [First Release Implementation Guide](https://github.com/UOA-CS734-S2-2026/project-implementation-journalocracy/blob/2f0b372/docs/FIRST_RELEASE_IMPLEMENTATION_GUIDE.md)
- [仓库术语](https://github.com/UOA-CS734-S2-2026/project-implementation-journalocracy/blob/2f0b372/CONTEXT.md)
- [已接受的确定性运动ADR](https://github.com/UOA-CS734-S2-2026/project-implementation-journalocracy/blob/2f0b372/docs/adr/0001-use-deterministic-kinematic-player-movement.md)
- [已接受的移动设计](https://github.com/UOA-CS734-S2-2026/project-implementation-journalocracy/blob/2f0b372/docs/PLAYER_MOVEMENT_DESIGN.md)
- [贡献规则](https://github.com/UOA-CS734-S2-2026/project-implementation-journalocracy/blob/2f0b372/CONTRIBUTING.md)
- [现有占位素材来源](https://github.com/UOA-CS734-S2-2026/project-implementation-journalocracy/blob/2f0b372/docs/assets/PLACEHOLDER_ASSETS.md)
- [Pixel Adventure 1 — Pixel Frog](https://pixelfrog-assets.itch.io/pixel-adventure-1)及[CC0 1.0 Universal](https://creativecommons.org/publicdomain/zero/1.0/)，于2026-09-11核对。
