# 第一版实施指南

[英文实施指南](./FIRST_RELEASE_IMPLEMENTATION_GUIDE.md) · [英文正式规格（权威版）](./FIRST_RELEASE_MVP_SPEC.md) · [规格中文对照](./FIRST_RELEASE_MVP_SPEC_ZH.md)

本文仅为中文对照，英文文档为权威版。

## 目录

- [1. 用途与约束优先级](#guide-1)
- [2. 第一版结果](#guide-2)
- [3. 系统边界](#guide-3)
- [4. 命名与兼容性规则](#guide-4)
- [5. LevelDocumentV1](#guide-5)
- [6. PostgreSQL与Prisma Model规则](#guide-6)
- [7. API契约](#guide-7)
- [8. Web实施](#guide-8)
- [9. Mobile实施](#guide-9)
- [10. 占位美术与UI](#guide-10)
- [11. 身份、安全与隐私](#guide-11)
- [12. 测试与Quality Gate](#guide-12)
- [13. 建议四人工作流](#guide-13)
- [14. AI辅助开发约束](#guide-14)
- [15. MVP实施顺序](#guide-15)
- [16. 课程强制交付门槛](#guide-16)
- [17. 正式技术栈及用途](#guide-17)
- [18. 最终MVP验收Checklist](#guide-18)

<a id="guide-1"></a>

## 1. 用途与约束优先级

本指南将第一版MVP转化为四人团队分工和AI辅助开发可直接遵守的实施约束。

- 英文正式规格记录已确认需求和验收基线；本指南提供工程细节，MVP Scope提供简明摘要。三类文档及中文对照必须同步，实施前解决不一致。
- 项目名称、故事、设定、最终美术方向和最终UI/UX均为TBD。
- 第一版MVP只包含Must Have工作。
- 某项功能看起来有用并不足以加入；它必须服务于已确认的Must Have。
- 如果COMPSCI 734 Canvas Brief或Rubric更新，以最新课程要求为准。
- 仓库已有的Contribution和Git规则继续有效。
- 公共发布、审核、社区浏览、脚本、素材上传、高级移动和最终视觉完善不属于本MVP。
- 公网Cloud部署和最终课程交付证据在MVP后仍为强制要求，但不是MVP完成条件。

<a id="guide-2"></a>

## 2. 第一版结果

只有以下两个必需产品流程都真实工作，第一版才算完成。

### 2.1 离线官方关卡流程

1. Mobile无需网络即可直接进入横屏Home页面。
2. 用户选择`Play Official Levels`。
3. Mobile离线加载内置`Tutorial`关卡。
4. Tutorial教授触控移动、一次地面跳跃、陷阱、死亡与重生、单向平台和终点。
5. 完成Tutorial后进入内置`Basic Level`。
6. Basic Level组合移动、跳跃、实体地面、单向平台、方向性尖刺、死亡、重生和到达终点。
7. 完成Basic Level后显示`MVP Complete`并安全返回Home。

两个关卡都必须使用`LevelDocumentV1`以及与下载Playtest Snapshot相同的Flame Gameplay Runtime。Tutorial教学说明属于Application UI，不得以可执行Level Data形式嵌入契约。

### 2.2 Web到Mobile试玩流程

1. Web用户注册并登录。
2. 用户编辑一份固定尺寸Draft并保存到PostgreSQL。
3. API验证已保存内容并冻结为不可变`PlaytestSnapshot`。
4. API创建24小时有效、包含QR Token和六位PIN的`PlaytestSession`。
5. Mobile通过任一凭据取得完全一致的Snapshot。
6. Mobile验证Schema和SHA-256 Content Hash。
7. 玩家在Flame Runtime中完成Snapshot。
8. Mobile为精确Snapshot回报客户端声明的`Passed`。
9. Web显示该Session的`Passed`结果。

两个流程中的任何步骤都不得以Seeded Success Data、Admin Shortcut或Hard-coded Success Response代替。

<a id="guide-3"></a>

## 3. 系统边界

### 3.1 Monorepo目录

```text
apps/
  mobile/                 Flutter应用和Flame Runtime
  web/                    React应用和桌面编辑器
  api/                    Fastify API、Better Auth、Prisma
packages/
  contracts/              JSON Schema、Fixtures、生成的TS Types
docs/                     架构、测试、安全、素材、交付证据
package.json              npm workspaces和共享命令
.env.example              只包含变量名，不含真实Secret
```

必须遵守的边界：

- `apps/mobile`不得Import TypeScript或Web实现代码。
- `apps/web`不得直接访问PostgreSQL。
- `apps/api`是身份、所有权、Draft、Snapshot、Session和Result的唯一权威来源。
- `packages/contracts`只包含数据契约，不包含React、Flame、Fastify、Prisma或数据库逻辑。
- 跨语言兼容性通过共享JSON Fixtures证明，不能通过共享Runtime代码伪装。

### 3.2 组件职责

Mobile负责：

- 横屏Application Shell；
- 内置官方关卡；
- Game Simulation和Rendering；
- Touch Controls；
- QR扫描和PIN输入；
- 下载Snapshot验证；
- `Passed` Result提交；
- Android/iOS Smoke Tests。

Web负责：

- 注册、登录和退出页面；
- 桌面Editor UI；
- 本地Edit History和Safety Copy；
- 明确的Server Save；
- Validation Feedback；
- QR/PIN展示；
- Session Result展示。

API负责：

- Better Auth集成；
- Server-side Authorisation；
- Prisma和PostgreSQL访问；
- Request和Response Validation；
- Snapshot创建和Hash；
- PIN和Token生命周期；
- Result Validation；
- 稳定API Errors。

Contracts负责：

- `LevelDocumentV1` JSON Schema；
- 稳定标识符和Validation Error Codes；
- Valid/Invalid Fixtures；
- TypeScript Type Generation；
- Dart Asset Synchronisation；
- Canonicalisation/Hash Test Vectors。

<a id="guide-4"></a>

## 4. 命名与兼容性规则

以下领域术语必须原样使用：

| 术语 | 含义 |
|---|---|
| `LevelDocumentV1` | 版本化游戏几何和支持的Object数据 |
| `Draft` | 由一名已登录Web用户拥有、可修改的编辑状态 |
| `PlaytestSnapshot` | 已保存Draft的不可修改、已验证副本 |
| `PlaytestSession` | 通过QR/PIN临时访问一个Snapshot |
| `PlaytestResult` | 对一个Session和Snapshot Hash的客户端声明结果 |
| `ownerId` | 应用数据使用的稳定Better Auth User ID |
| `schemaVersion` | 整数契约版本；MVP固定为`1` |

命名规范：

- TypeScript和Dart Type/Class：`PascalCase`。
- TypeScript、Dart和JSON Field：`lowerCamelCase`。
- PostgreSQL Table和Column：`snake_case`，必要时通过Prisma Mapping。
- REST Path：小写复数Resource Noun，必要时使用Hyphen。
- Environment Variable：`UPPER_SNAKE_CASE`。
- UUID：不透明字符串；客户端不得从中解析业务含义。
- 时间：JSON使用ISO 8601 UTC；PostgreSQL使用带Timezone的Timestamp。
- Duration：整数毫秒，不使用浮点秒数。

兼容性规则：

- 不得改变已有`schemaVersion`的含义。
- Breaking Contract Change必须创建新Schema版本。
- 未知Object或Tile Identifier必须拒绝。
- 不得静默删除未知JSON字段。
- API边界不得把非法值Coerce成合法值。
- Database ID、Ownership、Session状态和UI教学内容不得写入`LevelDocumentV1`。
- Level Document中不得出现可执行Script、Dart、JavaScript、HTML、任意URL或上传素材路径。

<a id="guide-5"></a>

## 5. `LevelDocumentV1`

### 5.1 规范结构

Gameplay Document的概念结构：

```json
{
  "schemaVersion": 1,
  "dimensions": {
    "width": 32,
    "height": 18,
    "tileSize": 32
  },
  "terrain": [],
  "objects": []
}
```

规则：

- `width`固定为`32`。
- `height`固定为`18`。
- `tileSize`固定为`32`逻辑像素。
- `terrain`以确定性的Row-major形式表示全部576个Cell。
- Terrain Identifier仅允许`empty`、`solid`和`oneWay`。
- Object Identifier仅允许`playerSpawn`、`goal`、`spikeUp`、`spikeDown`、`spikeLeft`和`spikeRight`。
- Object Coordinate为整数Grid Coordinate。
- 必须且只能有一个`playerSpawn`。
- 必须且只能有一个`goal`。
- 每格最多一个Object。包括Spawn、Goal和Spike在内的所有Object只能占用`empty` Terrain，不能与`solid`、`oneWay`或其他Object重叠。
- Spike放在支撑Terrain旁的空Cell中，不能嵌入支撑Terrain。
- Hazard和Goal必须在地图范围内。
- 未知字段和Identifier必须Validation失败。
- Title、Description、Database ID、Owner、Timestamp、Playtest Status和Tutorial UI Text存放在Document之外。

### 5.2 Validation层级

Structural Validation检查：

- 支持的`schemaVersion`；
- 固定尺寸和Tile总数；
- 允许的数据类型和Identifier；
- Coordinate Bounds；
- Spawn和Goal数量；
- 非法Terrain／Object占位及重复占用Cell；
- Object最多576个；
- 验证并规范化后的UTF-8 Document最多64 KiB（65,536字节）。

Semantic Validation只检查可确定的本地规则，例如Required Object和合法Occupancy。

Validation不包含：

- Pathfinding；
- Jump Reach Simulation；
- 自动Solvability Proof；
- Difficulty Estimation；
- Anti-cheat Verification。

实际Mobile通关和`Passed`为MVP提供手动可玩性证据。

### 5.3 Canonicalisation与Hash

- 先Validation，再Canonicalisation。
- 使用RFC 8785兼容JSON Canonicalisation。
- 对Canonical UTF-8 Bytes计算SHA-256。
- Snapshot Metadata保存小写Hex Hash。
- 不得把`contentHash`嵌入被Hash的Bytes。
- Web、API和Mobile必须对公开Fixture及Expected Hash达成一致。
- Mobile计算结果与API Metadata不一致时必须拒绝Snapshot。

### 5.4 文本和Payload上限

- Title必填：去除首尾空白后，必须为1–80个Unicode码点。
- Description可选，最多500个Unicode码点；空Description表示为`null`。
- Web、API和Dart验证统一按Unicode码点计数，不按UTF-16 Code Unit或字素计数。
- 64 KiB Document上限在验证／规范化后计算，不包含Title、Description等外层Metadata。
- 完整Application JSON Request Body另设128 KiB（131,072字节）上限，包含Metadata及空白，在JSON解析前执行。两个限制均须通过；超限必须拒绝，不能截断。

<a id="guide-6"></a>

## 6. PostgreSQL与Prisma Model规则

### 6.1 Better Auth数据

- 使用Better Auth官方Prisma Adapter。
- 使用Better Auth CLI生成所选Better Auth配置需要的Prisma Models。
- Review生成的Models后，使用Prisma Migrate创建并执行Database Migrations；Better Auth CLI不能替代Prisma Migrate。
- 在Foundation阶段选择经过测试且相互兼容的Better Auth与Prisma版本组合，并在`package.json`和Lockfile中锁定精确版本。
- Better Auth Tables由Auth Module负责。
- 其他Module可依赖稳定User ID，但不得直接操作Password或Session。
- Application Table不得重复保存Password Hash。
- 不得建立第二套Custom Session System。

### 6.2 Application Records

`Draft`必须包含：

- UUID `id`；
- 具有Unique Constraint的Better Auth `ownerId`；
- 有长度上限的`title`；
- 可空且有长度上限的`description`；
- 整数`schemaVersion`；
- 已验证的`jsonb document`；
- 正整数`revision`；
- `createdAt`；
- `updatedAt`。

MVP规则：

- API对每位Owner暴露一份Active Draft。
- 数据库通过`ownerId` Unique Constraint强制执行一人一份Draft。
- Draft ID保持不透明和稳定。
- `PUT /api/v1/draft`是Singleton Upsert：第一次有效Save创建Revision 1，之后的有效Save更新同一份Draft。
- 第一次Save提交`expectedRevision: null`，且仅在Draft不存在时成功；之后提交当前正整数`expectedRevision`。
- 只有数据库中的Revision与`expectedRevision`一致时才更新Draft，并在同一Transaction中增加Revision。
- 过期的Create或Update返回`409 DRAFT_REVISION_CONFLICT`，绝不能静默覆盖较新内容。
- MVP UI不提供Delete、List、Archive和Multi-draft管理。

**Future Option——不在MVP实现：**如果用户未来需要多份Draft，增加复数`/api/v1/drafts`资源以及明确的Draft ID、List、Create、Select和Lifecycle操作。该方案保留版本化Level Contract，但替换MVP的Singleton Ownership规则。

`PlaytestSnapshot`必须包含：

- UUID `id`；
- Source `draftId`；
- 创建时记录的`ownerId`；
- 创建时记录的Title和Description；
- 整数`schemaVersion`；
- Canonical且已验证的`jsonb document`；
- SHA-256 `contentHash`；
- `createdAt`。

Snapshot规则：

- 不提供Update Route。
- 之后的Draft Save不影响已有Snapshot。
- 用于Hash和Download的Snapshot经过Canonicalisation后必须保持Byte-equivalent。

`PlaytestSession`必须包含：

- UUID `id`；
- `snapshotId`；
- `ownerId`；
- 可为Null且Unique的HMAC-SHA-256 `pinLookup`，用于有效六位数字PIN；
- SHA-256 QR Token Hash；
- 单个当前Result Access Token的可空SHA-256 Hash；
- `createdAt`；
- `expiresAt`；
- Revocation State。

Session规则：

- 创建后正好24小时过期。
- MVP中每名Owner最多拥有一个Active `PlaytestSession`。
- 创建Session时，必须在同一Transaction中撤销该Owner之前的Active Session并清空其`pinLookup`，再插入替代Session。
- PIN正好六位数字。
- 使用HMAC-SHA-256和至少包含32个随机Byte的独立`PLAYTEST_PIN_HMAC_SECRET`计算`pinLookup`。
- 不得把Better Auth Secret复用为PIN HMAC Secret；两个Secret都必须置于Source Control之外。
- 分配PIN前清空Expired或Revoked Session的`pinLookup`。数据库Unique Constraint负责发现并发碰撞，发生碰撞时使用新PIN重试。
- QR和Access Token使用Cryptographically Secure Random Generator，至少128-bit Entropy。
- 高熵QR和Result-access Token只保存SHA-256 Hash，不保存Raw Token。
- 每次成功Resolve生成新Result Token并原子替换存储Hash；首次成功Resolve前为Null。以最后提交成功的Resolve为准，包括跨手机解析。
- 轮换不得改变Snapshot、延长Expiry或删除已有`Passed`；失败Resolve不得轮换凭据。
- Server Database和Log不得持久化Raw PIN、QR Token或Result-access Token。
- 不得信任Client Clock判断过期。
- `Passed`后Session在过期前仍可Replay。
- 更换`PLAYTEST_PIN_HMAC_SECRET`会使Active PIN Lookup失效；只有在明确使Active Session失效或具备兼容计划时才能Rotation。

**Future Option——不在MVP实现：**只有在需要并发Device Testing、多Draft、Collaboration或独立Snapshot链接时，才允许多个Active Sessions。优点是不需要使旧链接失效即可同时测试；代价是必须增加Session List/Revocation UI、Per-session Status、更复杂的PIN Lifecycle规则，以及明确的Result-to-Session选择。

`PlaytestResult`必须包含：

- UUID `id`；
- 具有Unique Constraint的`sessionId`；
- `snapshotId`；
- 精确`contentHash`；
- Result Value `passed`；
- `clientClaimed: true`；
- 来自API Clock的`completedAt`。

Result规则：

- 第一次有效`Passed`创建Result并返回`201`；完全一致的重复有效报告返回现有Result和`200`。
- 通过`sessionId`数据库Unique Constraint，以及发生唯一性Race后的Transactional Create-or-read处理强制保证Idempotency。
- Expired、Revoked、Unknown或Hash Mismatch Session必须拒绝。
- 创建或返回Result前都必须验证当前Result Credential，包括幂等重复请求。即使Result已存在，被替换的旧凭据也必须失败；以事务有效性检查测试Resolve／Result并发。
- 不得将Result描述为Verified Gameplay、Replay Proof或Anti-cheat Evidence。

### 6.3 Database实践

- Development、Test和后续Deployment均使用PostgreSQL。
- Automated Test使用独立Database或Schema。
- 使用Prisma Migrate；Production不得以`db push`作为Deployment流程。
- 应用Migration前Review生成SQL。
- 已应用的共享Migration不得修改。
- Seed仅用于Development/Test数据和Better Auth测试流程必需的最少Local数据。
- Acceptance Demonstration不得Seed虚假`Passed`。
- Save-and-snapshot和Idempotent Result Creation使用Transaction。
- 为`Draft.ownerId`、Active `PlaytestSession.pinLookup`和`PlaytestResult.sessionId`添加数据库Unique Constraints。
- 为`snapshotId`、Owner/Session Lookup、Expiry Cleanup和Result Display Query添加Non-unique Indexes。
- `DATABASE_URL`、`PLAYTEST_PIN_HMAC_SECRET`和Better Auth Secrets不得进入Source Control。

<a id="guide-7"></a>

## 7. API契约

### 7.1 通用规则

- Application API Base Path为`/api/v1`。
- Better Auth在其文档规定的`/api/auth/*`边界运行。
- 除无Body Health Check外，REST Payload使用JSON。
- Request Body、Parameter、Query和Response均需Schema Validation。
- 返回稳定、Machine-readable Error Code。
- 不得暴露Prisma Error、Stack Trace、SQL、Secret、Token Hash或Internal Table Name。
- 创建和过期判断使用API Clock。

建议Application Routes：

```text
GET  /api/v1/health
GET  /api/v1/draft
PUT  /api/v1/draft
POST /api/v1/playtest-sessions
GET  /api/v1/playtest-sessions/:sessionId
POST /api/v1/playtest-sessions/resolve
POST /api/v1/playtest-sessions/:sessionId/results
```

### 7.2 Route行为

`GET /api/v1/draft`

- 要求Web Authentication。
- 只返回当前用户的Draft。
- 用户没有Draft时返回稳定`404 DRAFT_NOT_FOUND`。
- 绝不能通过隐藏副作用创建Record；第一次创建由用户明确Save触发`PUT`完成。

`PUT /api/v1/draft`

- 要求Web Authentication。
- 忽略或拒绝Client提交的Ownership。
- 验证Title、Description和`LevelDocumentV1`。
- 为Authenticated Owner执行Singleton Upsert。
- 第一次创建只接受`expectedRevision: null`，之后的Update接受当前正整数Revision。
- 只有Draft不存在时才创建Revision 1；否则Atomic Update匹配的Revision并将其增加。
- 过期Create或Update返回`409 DRAFT_REVISION_CONFLICT`。
- 返回权威Saved Draft、新`revision`和`updatedAt`。

**Future Option——不在MVP实现：**当API需要标准Conditional Request语义、可互操作HTTP Tooling、Cache集成或更多独立Client时，可使用HTTP `ETag`和`If-Match`替代Body中的`expectedRevision`。MVP使用Integer Revision，因为它更容易暴露、测试和解释；不得同时实施两套Concurrency System。

`POST /api/v1/playtest-sessions`

- 要求Web Authentication。
- 要求已保存Draft有效。
- 使用Server已保存副本，不使用Browser未保存状态。
- 在一个Transaction中撤销Owner之前的Active Session、清空其`pinLookup`、创建Immutable Snapshot并创建替代Session。
- Raw QR Token/Link和PIN只在Creation Response中返回。
- 返回Expiry、Session ID、Snapshot ID和Content Hash。

`GET /api/v1/playtest-sessions/:sessionId`

- 要求Owner的Web Authentication。
- 返回Session State、Expiry、Snapshot Identity和`Passed`状态。
- 绝不返回Stored Token Hash，也不重建Raw QR、PIN或Result Credential。

`POST /api/v1/playtest-sessions/resolve`

- 必须且只能接收`pin`或`token`之一。
- Mobile无需Web Login即可调用。
- 使用Environment配置Rate Limit。
- 验证Active State和API Clock Expiry。
- 返回Snapshot Metadata、Canonical Document、Content Hash、Session ID和Session-scoped Result Credential。
- 每次成功Resolve均按第6.2节原子轮换Result Credential；只有最新凭据可以提交，且不延长Session。
- 不得泄漏其他用户无关Draft是否存在。

`POST /api/v1/playtest-sessions/:sessionId/results`

- 要求当前Session-scoped Result Credential，幂等重试也不例外。
- MVP只接受`passed`和精确`contentHash`。
- 第一次有效Result以`201`创建；完全一致的重复回报以`200`返回现有Result。
- Expired、Revoked、Unknown和Mismatch数据必须拒绝。
- 返回权威Stored Result。

### 7.3 HTTP Status预期

- `200`：成功Read/Update/Resolve/Idempotent Result。
- `201`：新建Session或Result。
- `400`：Malformed或Structural Invalid Request。
- `401`：缺少或无效Web/Session Credential。
- `403`或保护隐私的`404`：已登录但无权限。
- `404`：Unknown Public Session，且不泄漏额外信息。
- `409`：无法在Server内部重试的Draft Revision、PIN Generation或State Conflict。
- `410`：在可安全披露时表示Known但Expired/Revoked Playtest Access。
- `413`：Document/Request超过限制。
- `429`：超过配置Rate Limit。
- `500`：Unexpected Server Failure，客户端只收到Generic Message。

<a id="guide-8"></a>

## 8. Web实施

### 8.1 Routes与Access

必需Routes：

```text
/register
/login
/editor
```

- `/register`和`/login`将已登录用户Redirect到`/editor`。
- `/editor`要求有效Better Auth Session。
- Sign-out清除Web认证状态并返回`/login`。
- 不实施Email Verification、Recovery、OAuth、Role Management或Admin Page。

### 8.2 Editor架构

必须分离：

- Pure TypeScript Editor State和Commands；
- Pure Contract Validation Adapter；
- React UI State；
- Konva Rendering/Input Adapter；
- TanStack Query Server-state Access；
- API Client。

规则：

- Konva Node只是Editor State的View，不是Source of Truth。
- Editing Command无需Rendering Canvas即可测试。
- Undo/Redo只保存本地Command History。
- 加载不同Authoritative Draft时清除不兼容Edit History。
- TanStack Query不能替代Unsaved Local Editor State。
- Pointer Move时不得把完整Editor Document持续写入Global Context。

### 8.3 Editor行为

- 渲染固定32×18逻辑Grid。
- 支持Pointer Place和Erase；只有正常桌面使用确实需要时才可加入Pan/Zoom，且不能改变Coordinate。
- 必需Palette：`solid`、`oneWay`、`playerSpawn`、`goal`、四方向Spike、`erase`。
- 放置新Spawn时，通过一个可Undo Command移除或移动旧Spawn。
- 放置新Goal时，通过一个可Undo Command移除或移动旧Goal。
- Spawn／Goal原子移动前先验证目标Cell。冲突Object放置或Terrain绘制必须拒绝并提示规则／坐标；所有内容及Undo History保持不变。删除已有内容必须明确使用Erase。
- Erase删除目标Cell中的Tile/Object。
- Spike方向通过不同Whitelist Identifier表示。
- Title去除首尾空白后为1–80个Unicode码点。
- Description可选，最多500个Unicode码点，空值为`null`（第5.4节）。
- Validation Message指出Rule，适用时指出Grid Coordinate。
- Invalid、Unsaved、Saving或Save Failed状态下禁用Test on Mobile。

### 8.4 Save与Recovery

- 只有明确Save操作才写入Server。
- 显示`Unsaved`、`Saving`、`Saved`和`Save failed`。
- Server成功Response前不得显示`Saved`。
- 存在Unsaved Change时，关闭Route或Navigation必须警告。
- 每次Save都提交`expectedRevision`；API返回`409 DRAFT_REVISION_CONFLICT`时保留Local Edits。
- 第一次Server Save前，在`draftSafety:v1:{userId}:new`下维护Debounced Safety Copy。
- Upsert返回Draft ID后，将Safety Copy迁移到`draftSafety:v1:{userId}:{draftId}`并删除对应`:new` Entry。
- Safety Copy只是Recovery辅助，不是Authoritative Server Autosave。
- Server Save成功后，以一致规则Update或Clear对应Safety Copy。
- 绝不能Restore其他用户的Safety Copy。

### 8.5 Test on Mobile Panel

- 只从最近一次成功Server Save创建Session。
- 显示QR Code、六位PIN、24小时Expiry、Snapshot ID/Hash Summary和Result State。
- Creation Response中的Raw QR Token/Link、PIN、Session ID、Snapshot ID和Expiry只保存在当前Tab的`sessionStorage`中，并使用由`userId`限定的Key。
- 同一Tab Reload后，只有在确认Owner Session仍为Active且Identity/Expiry与API Response一致时，才能恢复Temporary Grant。
- Sign-out、Expiry、Revocation、Replacement或Identity Mismatch时清除Temporary Grant；Raw Playtest Credential绝不能进入`localStorage`。
- Temporary Grant缺失时，不得声称可以重建旧QR/PIN。提供明确Create New Playtest操作；API创建替代Session时撤销之前的Active Session。
- `sessionStorage`中的值仍是Same-origin JavaScript可读取的Bearer Credential；必须防止Untrusted Script/HTML执行，不能把Browser Storage描述为XSS Protection。
- 可以Poll或受控Refetch Result；禁止不受控High-frequency Polling。
- `Passed`必须对应精确Session和Snapshot。
- Expired Session显示明确Expired状态，不得静默重新创建。

<a id="guide-9"></a>

## 9. Mobile实施

### 9.1 Application Flow

```text
Home
|- Play Official Levels
|  |- Tutorial
|  `- Basic Level
`- Test a Level
   |- Scan QR
   `- Enter PIN
```

- 所有页面横屏。
- Official Levels无需Network。
- Tutorial完成后进入Basic Level。
- Basic Level完成后显示`MVP Complete`并安全返回Home。
- Test a Level解析Remote Access、验证Content、启动Gameplay并回报`Passed`。

### 9.2 Gameplay边界

保留已接受的[确定性运动ADR](./adr/0001-use-deterministic-kinematic-player-movement.md)和[移动设计](./PLAYER_MOVEMENT_DESIGN.md)：Pure Dart固定步长模拟和显式碰撞，Flame负责表现／生命周期适配。为下列必需机制扩展已有移动切片；该切片以前的排除项不等于完整MVP的排除项。

包含：

- Horizontal Movement；
- 一次Ground Jump；
- Gravity；
- Variable Jump Height；
- Coyote Time；
- Jump Buffer；
- Solid Collision；
- One-way Platform；
- Directional Spike Death；
- Out-of-bounds Death；
- Spawn和Respawn；
- Goal Completion；
- Pause、Resume、Restart、Exit；
- Attempts Counter。

不包含：

- Double Jump；
- Dash；
- Wall Jump或Wall Slide；
- Slope；
- Moving Platform；
- Checkpoint；
- Lives或Game-over System；
- Enemy、Combat、Inventory、Skill、Score或Timer System；
- Animation System、Skin、Audio和Haptics。

所有Tuning Value集中在一个有文档的Configuration Object，例如：

```text
GameTuning
|- moveSpeed
|- groundAcceleration
|- airAcceleration
|- gravity
|- jumpVelocity
|- coyoteTimeMs
|- jumpBufferMs
|- deathFeedbackMs
|- outOfBoundsMargin
```

不得把Tuning Constant分散在多个Component中。

### 9.3 Player State

使用等价的明确State：

```text
spawning -> alive
alive -> dying -> respawning -> alive
alive -> completed
```

- 只有`alive`状态接受Movement Input。
- Hazard和Out-of-bounds Death只Transition一次到`dying`。
- `dying`锁定输入并显示约500 ms反馈。
- Respawn恢复Position和Velocity，并正好增加一次Attempts。
- 进入任何官方或远程关卡时均为Attempt 1。Pause／Resume保留当前次数并清理残留按住输入。
- Goal Transition只发生一次，并防止后续Death/Result重复。
- Restart将当前关卡及Attempts重置为1，不创建或延长Remote Session。Restart、Focus Loss、Unload和Disposal时清除按住输入；Exit安全返回Home。

### 9.4 Tutorial与Basic Level

Tutorial：

- 使用Application Overlay，不使用Contract内嵌Script；
- 教授Left/Right Touch Controls；
- 教授一次Jump；
- 演示安全Death和Respawn；
- 演示One-way Platform行为；
- 演示Directional Spike危险；
- 要求到达Goal。

Basic Level：

- 使用与Remote Playtest相同的Contract和Runtime；
- 组合Movement、Jump、Solid Ground、One-way Platform、Spike和Goal；
- 足够简短，适合重复Assessment Demonstration；
- 不要求高级移动。

### 9.5 QR/PIN与Network Error

- 只有用户选择Scan QR后才Request Camera Permission。
- Platform Configuration和UI说明Permission用途。
- Camera Denial后安全返回，并保留Enter PIN。
- QR Parser只接受文档规定的Application Token/Link格式。
- PIN只接受六位数字。
- 显示明确Loading、Invalid、Expired、Network Error和Retry状态。
- Schema和Hash Validation通过前绝不启动Gameplay。
- 不得把Remote Playtest缓存为Permanent Community Content。
- 只有在API Clock Expiry之前允许Session Replay。
- 任何手机重新Resolve都会替换此前Result Credential。旧手机仍可能显示已加载关卡，但旧凭据提交被拒绝时不得显示结果已保存为`Passed`；应解释访问无效并提供明确重新解析，而非无限重试。

### 9.6 Android与iOS

- Platform-specific Code仅限Permission和必需Plugin Configuration。
- 两个平台都尽早进行Build-and-launch Smoke Test。
- 两个平台都运行Official Level和PIN Path。
- 至少一台实体手机运行QR Scanning。
- MVP不要求Store Publication或Production Signing。

<a id="guide-10"></a>

## 10. 占位美术与UI

必需Assets：

- Transparent Player PNG；
- Transparent Solid-platform PNG；
- Transparent One-way-platform PNG或清楚区分的Variant；
- Transparent Spike PNG，可明确Orient；
- Transparent Goal PNG；
- 单独Landscape Background PNG。

规则：

- 默认使用[Pixel Frog的Pixel Adventure 1](https://pixelfrog-assets.itch.io/pixel-adventure-1)精选静态子集，适用[CC0 1.0 Universal](https://creativecommons.org/publicdomain/zero/1.0/)，作为可替换MVP来源。这替代AI-only政策，不替代上述必需视觉角色。
- 导入前检查实际压缩包和选定文件；只选静态帧，必要时改造适合的元素以满足透明度和可读性。来源选择不等于完成集成的证据。
- Hitbox基于逻辑Gameplay Geometry，不基于Image Opaque Pixel。
- 不加入Animation、Sprite State Machine、Skin、Parallax或Final Art Pipeline。
- 不导入素材包动画、额外机制或Demo代码，也不将其视为最终产品视觉识别。只使用权利明确的素材，不暗示作者背书。
- 记录作者、Source URL、精确许可／链接、实际获取日期、压缩包／Checksum、选用源文件、用途和转换。CC0不要求署名，但来源记录仍为项目要求；不得编造素材包版本或Checksum，也不得把素材许可套用于仓库代码。
- 保留旧素材时继续维护工具／日期／用途／Prompt／修改记录。现有不透明Solid Platform占位图是移动切片的限制，不满足透明素材要求。
- UI需要清晰和可用Touch Target，但不需要Final Branding或视觉完善。

<a id="guide-11"></a>

## 11. 身份、安全与隐私

### 11.1 Better Auth

- 通过Better Auth实现Email和Password注册。
- 使用Better Auth的Password和Session实现；绝不保存或比较Plaintext Password。
- Auth Wiring集中在API Auth Module和窄范围Web Auth Client。
- 使用Better Auth User ID作为稳定Application Identity。
- Application API Contract不得暴露Better Auth Internal Table Structure。
- 不加入Email Verification、Password Reset、OAuth、Admin Role或Custom Identity Flow。

### 11.2 Authorisation

- Authentication不等于Authorisation。
- 每个Draft和Owner-only Playtest Query都必须按Server Session `userId` Filter。
- 绝不信任Request JSON、Query、Route、localStorage或Hidden Field中的`ownerId`。
- 明确测试Cross-user Read和Write。
- 无需泄漏Record存在性时，优先使用保护隐私的Not-found行为。

### 11.3 API与Token安全

- 后续公网Deployment必须使用HTTPS。
- CORS仅允许配置Origin，只有需要时才允许Credentials。
- 按部署Domain配置Production Cookie Security。
- 通过Environment设置限制Registration、Sign-in、Session Resolve、PIN和Token Endpoint频率，包括限制PIN Resolve的连续失败次数。
- 使用Cryptographically Secure Random Value。
- 高熵QR/Result Token使用SHA-256 Hash；六位PIN Lookup使用独立`PLAYTEST_PIN_HMAC_SECRET`执行HMAC-SHA-256。
- Raw QR Token、Result Token和PIN不得进入Log、Exception、Analytics或Database Query Message。
- 在解析前执行128 KiB Application JSON Body上限，并独立执行64 KiB Canonical Document上限（第5.4节）。
- Production Error只返回Generic Message。

### 11.4 Secret与Data Minimisation

- 提交`.env.example`；忽略所有真实`.env`。
- 绝不提交`DATABASE_URL`、Better Auth Secret、`PLAYTEST_PIN_HMAC_SECRET`、Password、Session Token或Provider Credential。
- Test不得使用Production User Data。
- 只收集MVP Account和Draft Flow所需的Email和数据。
- 不记录Password或完整Authentication/Session Credential。

### 11.5 MVP OWASP Checklist

至少记录：

- Broken Access Control；
- Injection；
- Identification and Authentication Failures；
- Security Misconfiguration；
- Vulnerable and Outdated Components；
- Cryptographic Failures；
- Security Logging and Monitoring Failures。

Checklist必须指出相关Control和Test，但不得宣称完整OWASP Compliance。

<a id="guide-12"></a>

## 12. 测试与Quality Gate

### 12.1 Test Ownership

- 每位Contributor为自己的Implementation编写和运行Test。
- Mobile/Game负责Game和Mobile Test。
- Web/Editor负责Editor和Web Test。
- API/Data/Auth负责API、Database、Auth和Authorisation Test。
- Contracts/Integration/QA负责Shared Fixture Parity并协调End-to-end Acceptance。
- Integration Owner不能替代其他成员承担全部测试责任。

### 12.2 必需Automated Coverage

Contracts：

- Valid Fixture在TypeScript和Dart中均接受；
- Invalid Fixture返回稳定、匹配的Error Code；
- Canonical Fixture产生相同SHA-256 Hash；
- Unknown Identifier和Field被拒绝；
- 占位、重复Cell、576个Object、Unicode Title／Description以及Document／Body大小边界在客户端与API之间一致。

Mobile：

- Movement Direction和Stopping；
- Ground Jump且不存在Air Second Jump；
- Coyote Time和Jump Buffer；
- Variable Jump Release；
- Spike和Out-of-bounds Death；
- Input Lock和Single Attempt Increment；
- Respawn State Reset；
- 进入时Attempt 1、每次死亡／重生只加一、Restart重置为1且不续期Session；
- One-way Platform行为；
- Goal只完成一次；
- QR/PIN Input Validation；
- Snapshot Hash Rejection。

Web：

- Tool Selection和Placement；
- Unique Spawn和Goal Command；
- 冲突放置被拒绝，不修改内容、不新增Undo记录；
- Erase；
- Undo/Redo；
- Structural Validation Message；
- Unsaved/Saving/Saved/Error State；
- Navigation Warning；
- Provisional Safety-copy创建、Key Migration、User Isolation和Recovery；
- Playtest `sessionStorage` Restore、Clear、Expiry和Missing-grant Replacement行为；
- Authentication Route Guard；
- Test on Mobile Disable/Enable规则。

API：

- 通过支持的Better Auth Test Flow测试Registration/Session Integration；
- Unauthenticated Draft Access被拒绝；
- Cross-user Draft Read/Write被拒绝；
- Draft Singleton Upsert、Owner Uniqueness、Revision Increment、Stale Revision Conflict和Invalid Document Rejection；
- Immutable Snapshot Creation；
- 创建Replacement时撤销Previous Active PlaytestSession；
- HMAC PIN Lookup、Active Uniqueness、Collision Retry、Expired/Revoked Lookup Release和Six-digit Validation；
- QR Token Hash Storage；
- Valid和Expired Resolve；
- 每次成功Resolve轮换Result Token，即使结果已存在也拒绝旧凭据，并验证Resolve／Result并发有效性；
- Mismatched Hash Rejection；
- Database-enforced Idempotent `Passed`，包括Concurrent Duplicate Submission；
- Health Endpoint。

### 12.3 Integration与Device Gate

MVP必需Manual/Integration流程：

1. 启动Test PostgreSQL并应用Migration。
2. 使用Test-safe Configuration启动API和Web。
3. 通过Web注册并登录。
4. 创建有效地图并Save。
5. 创建Playtest并取得QR/PIN。
6. 在实体手机Resolve。
7. 完成精确Snapshot。
8. 确认Mobile回报`Passed`。
9. 确认Web显示`Passed`。
10. 确认另一用户无法访问Draft或Owner Session View。

最终记录状态必须为`Passed`。Partial Flow、Mock Result或未解释的Skipped Platform不能通过。

Android/iOS MVP证据：

- 两个平台Build并Launch；
- Official Levels运行；
- PIN Path运行；
- 一台实体手机运行QR Scanning；
- 记录Failure和Device Detail。

### 12.4 必需命令

正式仓库必须提供等价可重复命令：

```text
npm run typecheck
npm run test
npm run build
npm run contracts:check
npm run test:e2e
flutter analyze
flutter test
flutter test integration_test
```

命令名称可遵循仓库Guide，但任何Required Check都不能只存在于未记录的Manual Step。

<a id="guide-13"></a>

## 13. 建议四人工作流

### 13.1 Mobile/Game

主要工作：

- Flutter App Structure和Landscape Routing；
- Flame Game State和Tuning；
- Collision、Death、Respawn、Goal；
- Official Tutorial和Basic Level；
- QR/PIN Mobile UI；
- Mobile Network和Contract Adapter；
- Android/iOS Configuration；
- Mobile Automated/Device Tests。

### 13.2 Web/Editor

主要工作：

- Register/Login/Editor Routes；
- React Editor Shell；
- Pure Command Model和Undo/Redo；
- Konva Rendering/Input；
- Validation UX；
- Explicit Save和Local Safety Copy；
- QR/PIN/Result Panel；
- Web Component/End-to-end Tests。

### 13.3 API/Data/Auth

主要工作：

- Fastify Module Structure；
- Prisma Schema和Migration；
- PostgreSQL Setup；
- Better Auth Integration；
- Owner Authorisation；
- Draft/Snapshot/Session/Result Service；
- Token、PIN、Expiry和Security Configuration；
- API/Database Tests。

### 13.4 Contracts/Integration/QA

主要工作：

- `LevelDocumentV1` Schema和Identifier；
- Fixture和Cross-language Validation Parity；
- Canonicalisation和Hash Vector；
- Shared API Schema/Type；
- CI Check；
- Cross-component Acceptance Coordination；
- Device/Test Evidence；
- Placeholder Asset Provenance；
- Deployment-readiness Documentation。

### 13.5 工作量判断

该分工只有在保持弹性时才合理：

- Mobile/Game和Web/Editor都是大型Feature Stream。
- API/Data/Auth承担较重Security和Integration工作。
- Contracts/Integration/QA前期范围较窄，随后会扩展到CI、跨语言Fixture、Device Test、Asset Evidence和Deployment Preparation。
- Contract稳定后，Contracts/Integration/QA应帮助当前被Block的工作流。
- 每周Planning依据Issue数量、复杂度、Blocker和可证明Contribution检查工作量，不能假设四个Label自然代表工作量相等。

<a id="guide-14"></a>

## 14. AI辅助开发约束

修改代码前，AI Assistant必须：

- 指出被分配的Must Have Requirement；
- 阅读受影响Contract和Test；
- 列出受影响Mobile/Web/API/Contract Component；
- 保留稳定命名和边界；
- 在Dirty Worktree中避免无关修改。

AI Assistant不得：

- 加入Excluded Feature；
- 未经批准修改固定Map Dimension或Identifier；
- 重命名Canonical Domain Term；
- 为方便而绕过Better Auth或Authorisation；
- 用本地Shortcut替换PostgreSQL/Prisma；
- 把Ownership或Trust Decision放入Client；
- 绕过Revision Check或静默覆盖Stale Draft；
- 把ETag/`If-Match`、Multiple Active Session或Plural Draft API作为MVP实现；
- 用Plain Hash替代PIN HMAC，或复用Better Auth Secret作为PIN Lookup Secret；
- 在Database、Log或`localStorage`中持久保存Raw QR/PIN/Result Credential；
- 为让Test通过而削弱Validation；
- 提交Generated Secret、Credential、Cache、Build Output或Local Database；
- 宣称Client-reported `Passed`已通过Anti-cheat Verification；
- 未经明确授权Commit、Push、Merge、Rewrite History或修改Branch Policy；
- 未实际运行并记录结果就声称Check为`Passed`。

Implementation Change必须保持Small、Testable、Reviewable。Schema Migration、Auth Boundary Change、API Breaking Change、New Dependency或Scope Expansion均需要Team Review。

<a id="guide-15"></a>

## 15. MVP实施顺序

### Foundation

- 建立Monorepo目录和Package Boundary。
- 固定Node.js 24 LTS和Package Manager Policy。
- 配置TypeScript、Flutter Analysis、CI和Environment Template。
- 建立PostgreSQL和Prisma Foundation。
- 使用Better Auth CLI生成所需Prisma Model，Review后通过Prisma Migrate创建Migration，并集成Registration/Session Foundation。
- 配置独立PIN HMAC Secret、必需Unique Constraint和Session Lookup Lifecycle规则。
- 定义`LevelDocumentV1`、Fixture和Hash Vector。

### Vertical Slice

- 实现Draft Singleton Upsert、Revision Conflict Handling、Ownership和Safety-copy Key Migration。
- 实现最小Web Editor。
- 实现最小Flame Runtime。
- 创建Immutable Snapshot和Single-active PlaytestSession Replacement。
- Mobile Resolve QR/PIN。
- 回报并显示`Passed`。

### MVP Hardening

- 加入两个Official Level和Tutorial Overlay。
- 完成Undo/Redo、Recovery、Error、Pause/Restart和Placeholder Art。
- 完成Automated Test和Security Checklist。
- 运行Android/iOS Smoke Tests。
- 运行实体手机Acceptance Flow。
- 所有Required Check记录为`Passed`。

<a id="guide-16"></a>

## 16. 课程强制交付门槛——不属于第一版MVP

以下内容必须在课程Implementation提交前完成，但不阻塞第一版本地/LAN MVP：

### Public Deployment

- 将Web、Fastify API和Persistent PostgreSQL部署到HTTPS可访问环境。
- 所选Platform可直接从Repository Build应用。
- 通过记录的Deployment Command应用Prisma Migration。
- 验证API Restart/Redeployment后数据仍存在。
- 验证Web和实体手机通过External Network完成QR/PIN Playtest。
- 提供供Assessor安全使用的Run/Test Instruction和Working URL。

第一次Thin Staging Deployment不得拖到最后几天。Local Vertical Slice稳定后就应部署，以尽早发现CORS、Secure Cookie、PostgreSQL SSL、Migration、Environment和Mobile Networking问题。

### 完整Platform Verification

- 在Android和iOS完成全部Official Level和Remote-playtest Matrix。
- 记录Device/OS、Build Mode、Date、Result和Known Limitation。
- 除Test Evidence必要信息外，不保存个人Device Identifier。

### Performance Evidence

- 为Warm Environment的API、Web Editor和Mobile Frame/Load建立有记录Budget。
- Deployment稳定后执行可重复API Load Test。
- 单独记录Expected Cold-start Behaviour。
- 不允许未解释5xx，也不允许持续Game/Editor Jank。
- Result和Command保存在Repository Documentation。

### Final Security Evidence

- 完成相关OWASP Mapping。
- 验证Deployed CORS、Cookie、HTTPS、Rate Limit、Error、Secret和Authorisation行为。
- 运行Dependency/Security Check并记录Known Accepted Risk。
- 不得宣称Certification或完整OWASP Compliance。

### Course Repository Evidence

- README包含Overview、Architecture、Features、Setup、Environment、Migration、Test Command、Deployment URL和Known Limitation。
- GitHub Project记录Planning、Ownership和Progress。
- Wiki记录至少每周一次Meeting Minutes和Task Allocation。
- Commit保持Regular、Fine-grained、Attributable，并符合Repository Workflow。
- `.gitignore`排除Dependency、Build、Cache、Local Data和Secret，同时不隐藏必需Source/Asset。

<a id="guide-17"></a>

## 17. 正式技术栈及用途

### 17.1 简洁版

- Node.js 24 LTS
- Flutter和Dart
- Flame
- TypeScript
- React
- Fastify
- PostgreSQL
- Prisma
- Better Auth

### 17.2 详细版及用途

| 范围 | 技术 | 用途 |
|---|---|---|
| Runtime | Node.js 24 LTS | 受支持的Production JavaScript Runtime |
| Monorepo | npm workspaces | Web/API/Contracts Package管理和共享命令 |
| Mobile | Flutter和Dart | 课程要求的Android/iOS应用和UI |
| Game | Flame与Pure Dart Kinematic Core | Flame负责表现／生命周期、Component、Input和Camera；已接受的Pure Dart核心负责确定性Movement及Collision |
| Mobile State | Provider加本地Widget State | Shared Durable State和Ephemeral Screen State |
| Mobile Routing | `go_router` | 明确Application Navigation |
| Mobile HTTP | `package:http` | 访问Fastify REST API |
| Mobile QR | `mobile_scanner` | 基于Camera的QR Resolution |
| Web | React和TypeScript | 桌面Authentication/Editor应用 |
| Web Build | Vite | Development Server和Production Build |
| Web Routing | React Router | Register/Login/Editor Routes |
| Editor Rendering | Konva和`react-konva` | Grid Canvas和Pointer Interaction |
| Web Server State | TanStack Query | API Fetch、Mutation、Status和Invalidation |
| Web Styling | CSS Modules和Custom Properties | Scoped Style和Minimal Token |
| Backend | Fastify和TypeScript | Authoritative REST API和Schema Hook |
| Database | PostgreSQL | Relational Integrity、Transaction、Persistent `jsonb` |
| Data Layer | Prisma | Schema、Migration、Type-safe Access、Transaction |
| Identity | Better Auth | Web Email/Password Registration和Session |
| API/Contract Validation | JSON Schema和Ajv | Strict Language-neutral Validation |
| Integrity | RFC 8785兼容Canonicalisation和SHA-256 | Immutable Cross-client Snapshot Verification |
| Web/API Tests | Vitest | TypeScript Unit和Integration Tests |
| React Tests | React Testing Library | Behaviour-focused Component Tests |
| API Integration | Fastify `inject()` | 无Network Port的Route Tests |
| Mobile Tests | `test`、`flutter_test`、`integration_test` | Logic、Widget和Device-level Validation |
| Web E2E | Playwright | Registration/Editor/Session Browser Flow |
| CI | GitHub Actions | 可重复Analysis、Tests、Builds和Contract Checks |
| 后续Performance | `autocannon`或等价且有文档的工具 | Deployed API Baseline/Load Evidence |

技术版本必须由Lockfile和Project Configuration固定。Foundation阶段必须记录并测试一组兼容的Better Auth与Prisma版本；可重复Build和CI不得使用无边界`latest` Dependency。

<a id="guide-18"></a>

## 18. 最终MVP验收Checklist

- [ ] Repository Boundary和Name符合本指南。
- [ ] Project Name、Story、Setting、Final Art和Final UI仍明确为TBD；选定可替换MVP美术不代表决定这些事项。
- [ ] 精选静态Pixel Adventure素材满足所有必需视觉角色和透明度要求，具有来源／许可／修改证据，不增加动画或游戏机制。
- [ ] `LevelDocumentV1` Fixture在TypeScript和Dart中通过。
- [ ] Web Registration、Login、Logout和Route Protection通过。
- [ ] Draft Singleton Upsert、Revision Conflict、Ownership Uniqueness和Cross-user Denial在PostgreSQL中通过。
- [ ] Editor Tool、Validation、Undo/Redo和Recovery通过。
- [ ] Tutorial和Basic Level在同一Flame Runtime中通过。
- [ ] Movement、Jump、Death、Respawn、Pause、Restart和Goal通过。
- [ ] Snapshot Immutability、Single-active-session Replacement、HMAC PIN Lookup、Token、Expiry、Hash和Idempotent Result Check通过。
- [ ] 实体手机QR/PIN Flow回报`Passed`且Web显示结果。
- [ ] Android和iOS Build-and-launch Smoke Test通过。
- [ ] Required Automated Check和Build报告`Passed`。
- [ ] Required Secret和Local Data未进入Git。
- [ ] MVP Security Checklist已记录，且无夸大Claims。
- [ ] Public Deployment和Final Course Gate明确记录为Post-MVP强制工作。
