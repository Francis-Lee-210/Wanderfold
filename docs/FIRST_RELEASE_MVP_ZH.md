# 第一版MVP

[英文范围摘要](./FIRST_RELEASE_MVP.md) · [英文正式规格（权威版）](./FIRST_RELEASE_MVP_SPEC.md) · [正式规格中文对照](./FIRST_RELEASE_MVP_SPEC_ZH.md)

本文是Must Have范围摘要的中文对照，英文为权威版。正式规格记录已确认的行为与验收条件，实施指南提供详细工程约束；三类文档及其中英文版本必须保持一致。

## MoSCoW决定

- 本文档只包含第一版MVP的**Must Have**要求。
- 所有条目都必须完成，第一版MVP才算完成。
- 项目名称、故事、设定、视觉识别、最终美术和最终UI/UX均为**TBD**。
- 第一版以正式开发骨架实现最小但完整的Web到Mobile产品闭环。
- 详细实施约束见`FIRST_RELEASE_IMPLEMENTATION_GUIDE_ZH.md`。

## 产品闭环

- Web用户注册并登录。
- Web用户创建、编辑、验证并保存一份当前有效地图草稿。
- Web用户创建一份24小时有效、内容不可变的Mobile试玩。
- Web显示QR Code和六位数字PIN。
- Mobile通过QR Code或PIN取得完全一致的已保存Snapshot。
- Mobile用户游玩Snapshot并在到达终点后回报`Passed`。
- Web显示收到的`Passed`结果。

## 仓库与架构

- 在课程提供的正式仓库中使用npm workspaces monorepo。
- `apps/mobile`存放Flutter和Flame。
- `apps/web`存放React和桌面地图编辑器。
- `apps/api`存放Fastify、Better Auth、Prisma和PostgreSQL访问代码。
- `packages/contracts`存放版本化共享Schema、Fixtures和生成类型。
- `docs`存放架构、测试、安全、素材和交付证据。
- 统一使用`/api/v1`下的版本化REST/JSON API。
- Mobile、Web和API必须依赖同一个`LevelDocumentV1`契约。
- 使用稳定UUID标识符和UTC时间。
- 配置、URL、端口、凭据和Secret不得写死在源代码中。

## Mobile Must Have

- Flutter应用支持Android和iOS。
- 所有Mobile页面均为横屏，包括开始界面。
- Home提供`Play Official Levels`和`Test a Level`。
- `Play Official Levels`依次运行`Tutorial`和`Basic Level`。
- 两个官方关卡均内置并可离线游玩。
- 教程教授触控移动、跳跃、陷阱、死亡、单向平台和终点。
- 基础关卡将已教授的元素组合为一个简短可玩关卡。
- 游戏包含出生、左右移动、一次地面跳跃、可变跳跃高度、Coyote Time和Jump Buffer。
- 游戏包含实体地面、单向平台、方向性尖刺、跌出边界死亡和终点。
- 死亡时锁定输入，显示约0.5秒反馈，尝试次数加一并重新出生。
- 进入关卡时为Attempt 1；每次死亡／重生只加一。Pause／Resume保留次数；Restart将当前关卡及次数重置为1，但不续期远程访问。
- 游戏包含Pause、Resume、Restart和Exit。
- `Test a Level`支持QR扫描和六位PIN输入。
- 仅在开始QR扫描时申请Camera权限。
- Camera权限不可用或被拒绝时仍可使用PIN。
- Mobile在游玩前验证Session、过期时间、Schema版本和内容Hash。
- 到达终点后提交`Passed`；该结果必须明确为客户端声明。
- iOS和Android分别通过构建与启动Smoke Test。
- 至少一台实体手机通过QR到游戏完整流程。

## Web Must Have

- Web以桌面浏览器为优先；不要求适配Mobile浏览器。
- Better Auth提供Email和Password注册、登录、退出和Session。
- 不包含邮箱验证、找回密码、OAuth和复杂角色。
- 每位已登录用户只有一份当前有效Draft。
- 编辑器使用固定32×18逻辑网格，每个逻辑Tile为32像素。
- 工具包括实体Tile、单向平台、Player Spawn、Goal、四方向尖刺和Erase。
- 编辑器包含Title和可选Description。
- 编辑器为编辑命令提供Undo和Redo。
- 编辑器验证恰好一个Spawn、恰好一个Goal、合法标识符、坐标范围和占位合法性。
- 每格最多一个Object，且只能放在`empty` Terrain上。冲突放置必须拒绝并反馈，不删除已有内容、不新增Undo记录；合法的Spawn／Goal移动是单个原子可撤销命令。
- Title去除首尾空白后为1–80个Unicode码点；可选Description最多500个Unicode码点，空Description保存为`null`。
- 结构验证不宣称地图一定可通关。
- Save必须由用户明确触发，并显示Saved、Saving、Unsaved和Error状态。
- 存在未保存内容时，离开页面必须警告。
- 使用以`userId`和`draftId`为Key的防抖`localStorage`安全副本。
- 只有当前有效Draft已保存后才能使用Test on Mobile。
- Test on Mobile显示QR、PIN、过期时间、Snapshot标识和试玩结果。
- 编辑器不包含脚本、上传、移动平台、检查点、自定义美术和服务器自动保存历史。

## API、数据与身份Must Have

- 使用Fastify和TypeScript。
- 第一版开始即使用PostgreSQL；不得把SQLite作为中间应用数据库。
- 使用Prisma完成Schema、Migration、类型安全访问和Transaction。
- 使用Better Auth完成Web身份和Session；不得手写Password Hashing。
- 服务器从已认证Session中取得`ownerId`。
- 用户只能读取和修改自己的Draft。
- Draft文档和不可变Snapshot以通过验证的PostgreSQL `jsonb`保存。
- `Draft`可修改；`PlaytestSnapshot`不可修改。
- 修改Draft不能改变已经存在的Snapshot。
- `PlaytestSession`在24小时后过期。
- 每位用户最多拥有一个有效`PlaytestSession`；创建新Session时必须撤销之前的有效Session。
- PIN为六位数字，并在有效Session中保持唯一。
- QR只包含不透明高熵Token或链接，绝不包含Level JSON。
- 数据库只保存QR Token的SHA-256 Hash。
- 每次成功QR／PIN解析都生成新的Result Credential，并原子替换其存储Hash。只有最新凭据可以提交结果；轮换不得延长有效期、改变Snapshot或删除已有结果。
- Session过期前，Mobile可以重复游玩该Snapshot。
- `PlaytestResult`记录`Passed`、内容Hash和完成时间。
- Result验证必须检查Access Token、Session状态、过期时间和精确Snapshot Hash。
- 返回幂等结果前仍须验证当前Result Credential；已过期、撤销或被替换的凭据不能被当作成功提交。
- MVP的Result验证不宣称具备Replay Verification或Anti-cheat能力。
- 提供`GET /api/v1/health`。
- 提供可重复执行的Prisma开发和部署Migration。

## 共享契约Must Have

- 规范契约名称为`LevelDocumentV1`。
- 稳定领域名称包括`Draft`、`PlaytestSnapshot`、`PlaytestSession`和`PlaytestResult`。
- JSON字段使用lower camel case。
- 契约标识符只能是白名单数据值，不能是可执行代码或素材URL。
- 契约只支持Empty、Solid、One-way Platform、Player Spawn、Goal和方向性Spike标识符。
- 教程提示和说明属于应用UI，不属于`LevelDocumentV1`。
- TypeScript和Dart必须验证同一组Valid和Invalid Fixtures。
- 不可变Snapshot使用确定性JSON Canonicalisation和SHA-256 Hash。
- Object最多576个；验证并规范化后的UTF-8 Document最多64 KiB（65,536字节）。完整Application JSON Request Body（含Metadata及空白）另设128 KiB（131,072字节）上限，在解析前执行。

## 可替换MVP美术Must Have

- 默认使用[Pixel Frog的Pixel Adventure 1](https://pixelfrog-assets.itch.io/pixel-adventure-1)精选静态子集，作为可替换的第一版美术来源，适用[CC0 1.0 Universal](https://creativecommons.org/publicdomain/zero/1.0/)。
- 提供透明Player、Solid Platform、明显区分的One-way Platform、方向清晰的Spike、Goal PNG，以及独立横屏背景。必须检查实际文件后才能宣称通过这些要求。
- Hitbox独立于图片像素；不增加动画、Skin、素材包Demo机制或最终视觉主题。
- 记录作者、来源／许可链接、实际获取日期、压缩包／Checksum、选用文件、用途和修改。即使CC0不要求署名，来源记录仍是项目要求。
- 对保留的旧生成素材继续维护真实的工具／日期／用途／Prompt记录。选定新来源不等于已经下载或集成。
- 只提交权利和来源清楚、经过团队确认的项目素材。

## 测试与安全Must Have

- 测试是实施的一部分，不得在项目末尾临时补做。
- 在TypeScript和Dart中测试契约验证。
- 测试移动、跳跃、死亡、重生和到达终点逻辑。
- 测试编辑器命令、Validation、Undo/Redo、Save状态和安全副本恢复。
- 测试身份认证、未登录访问和跨用户Draft拒绝。
- 使用测试PostgreSQL测试Draft、Snapshot、Session、Expiry、PIN/Token、Hash和Result API流程。
- 测试完整本地/LAN Web到Mobile闭环，并要求最终结果为`Passed`。
- Production数据库和Test数据库必须分开。
- 使用JSON Schema和Ajv验证API输入。
- `.env`、Password、数据库凭据、Session Token和QR Token不得进入Git或日志。
- CORS只允许配置的Origin。
- 通过环境配置使用适合Production的Session和Token设置。
- 维护覆盖相关OWASP风险的MVP安全检查表。

## Cloud-ready基础Must Have

- 第一版MVP可在本地或LAN运行；公网Cloud部署不是MVP完成条件。
- Web、API和数据库配置必须可在不重写代码的情况下部署。
- 提供`.env.example`、Production Build命令、Migration命令和Health Check。
- 不得写死localhost、私有IP、Hostname、Port或Secret。
- 公网Cloud部署、完整性能测试、最终OWASP证据和完整Android/iOS矩阵是MVP之后的课程强制交付门槛。

## 建议的四人分工

- Mobile/Game：Flutter外壳、Flame Runtime、控制、官方关卡、Mobile QR/PIN流程和Mobile测试。
- Web/Editor：身份页面、编辑器UI、命令、Validation UX、Test on Mobile面板和Web测试。
- API/Data/Auth：Fastify、PostgreSQL、Prisma、Better Auth、安全控制、Migration和API测试。
- Contracts/Integration/QA：共享Schema和Fixtures、Hash、跨客户端集成、CI、设备矩阵、素材记录和交付证据。
- 每位负责人必须测试自己的工作。
- Contracts/Integration/QA负责跨组件验收协调，不承担全组所有测试。
- 每周检查工作量，并在某一工作流阻塞其他工作流时重新平衡。

## 正式技术栈

- Node.js 24 LTS
- Flutter和Dart
- Flame
- TypeScript
- React
- Fastify
- PostgreSQL
- Prisma
- Better Auth

## MVP完成定义

- 所有Must Have均已实现。
- 必需Analysis、Tests、Builds、Migrations和Contract Checks均报告`Passed`。
- Android和iOS Smoke Tests均报告`Passed`。
- 实体手机QR/PIN Playtest将`Passed`成功回报Web。
- 不暗示已经决定最终名称、故事、主题、美术或高级功能。
- 已知限制和MVP之后的课程强制交付门槛均有记录。
