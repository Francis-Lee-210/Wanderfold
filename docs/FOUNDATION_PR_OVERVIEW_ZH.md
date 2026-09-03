# Foundation PR 详细介绍

[English authoritative version](./FOUNDATION_PR_OVERVIEW.md) · [Foundation Maintenance Notes](./FOUNDATION_MAINTENANCE_NOTES.md)

> **文档状态：**本文档固定记录为[Issue #6 — Create the runnable and testable project foundation](https://github.com/UOA-CS734-S2-2026/project-implementation-journalocracy/issues/6)准备的Foundation工作。编写本文档时，改动位于`chore/6-create-project-foundation`分支，尚未合并。英文版是权威版本；中文版是范围和章节结构完全对应的参考译文。

## 快速概览

- 建立Web、API、Mobile和共享Contracts四个清晰的Package边界。
- Web、API和Contracts使用同一个根npm workspace与lockfile；Flutter Mobile保持独立，并使用自己的lockfile。
- 提供可启动、可扩展的最小React/Vite、Fastify和Flutter项目Shell。
- 为Web UI、API健康路由、Contracts编译导入和Mobile UI增加真实smoke test。
- 固定所需Node、npm、Flutter和Dart基线，并记录安全的本地安装方法。
- 为JavaScript/TypeScript workspaces和Flutter Mobile增加独立的CI Job。
- 扩展仓库卫生规则，同时确保源码、测试、manifest、lockfile、素材和原生平台工程仍可被Git跟踪。
- 明确不包含完整Gameplay、Editor、身份认证、数据库、QR/PIN、部署和最终视觉设计。

## 目录

- [1. 用途与文档状态](#foundation-1)
- [2. Foundation范围](#foundation-2)
- [3. 明确不属于本PR的内容](#foundation-3)
- [4. 架构与Package边界](#foundation-4)
- [5. 根工具链与环境](#foundation-5)
- [6. Web Foundation](#foundation-6)
- [7. API Foundation](#foundation-7)
- [8. Mobile Foundation](#foundation-8)
- [9. Contracts Foundation](#foundation-9)
- [10. 测试与CI](#foundation-10)
- [11. 仓库卫生与可复现性](#foundation-11)
- [12. 本地验证证据](#foundation-12)
- [13. 已知限制与后续工作](#foundation-13)

<a id="foundation-1"></a>

## 1. 用途与文档状态

本文档说明Foundation PR引入了什么、为什么采用这些边界、如何验证每个Package，以及哪些内容被有意留在本次改动之外。目标读者包括Pull Request Reviewer和之后继续扩展仓库的开发者。

Foundation是一个实施骨架，并不是已经完成的第一版产品。它的任务是在Feature团队添加Gameplay、Editor、身份认证、持久化和跨设备流程之前，让仓库具备可运行、可测试、可复现且可安全扩展的基础。

以下来源的约束优先于这份固定的PR记录：

- [第一版MVP范围](./FIRST_RELEASE_MVP_ZH.md)定义已商定的产品结果。
- [第一版实施指南](./FIRST_RELEASE_IMPLEMENTATION_GUIDE_ZH.md)定义详细技术约束和边界。
- [Contribution Guidelines](../CONTRIBUTING.md)定义权威的Git、Review、测试和仓库卫生流程；[简体中文参考译文](./CONTRIBUTING.zh-CN.md)便于中文查阅。
- [Foundation Maintenance Notes](./FOUNDATION_MAINTENANCE_NOTES.md)提供持续维护的工具链和依赖安全注意事项。

编写本文档时，所有Foundation改动仍是`chore/6-create-project-foundation`上的本地候选内容。CI workflow已经配置，但在GitHub Actions对已推送Commit或Pull Request真实运行之前，不能描述为“CI已通过”。

<a id="foundation-2"></a>

## 2. Foundation范围

Foundation只处理一个明确目标：团队成员应当能够按照文档安装依赖、启动基础应用、运行有意义的自动检查，并理解后续工作应放在哪个Package中。

| 范围 | Foundation结果 | 本分支中的证据 |
|---|---|---|
| 仓库根目录 | 可复现工具链、workspace命令、安全环境示例和仓库卫生规则 | [`.nvmrc`](../.nvmrc)、[`package.json`](../package.json)、[`package-lock.json`](../package-lock.json)、[`.env.example`](../.env.example)和[`.gitignore`](../.gitignore) |
| Web | 可以启动、Build、Type-check、Lint并在测试中Render的最小桌面React应用 | [`apps/web`](../apps/web) |
| API | 具有真实版本化Health Route和Injection Test的最小Fastify应用 | [`apps/api`](../apps/api) |
| Mobile | 具有横屏设置、静态分析和项目专用Widget Test的最小Android/iOS Flutter应用 | [`apps/mobile`](../apps/mobile) |
| Contracts | 可编译、可导入且只包含数据的JSON兼容TypeScript边界 | [`packages/contracts`](../packages/contracts) |
| 自动化 | 分开的JavaScript/TypeScript和Flutter验证Job | [`.github/workflows/ci.yml`](../.github/workflows/ci.yml) |
| 文档 | 安装、开发、验证、边界和维护说明 | [根README](../README.md)和本组文档 |

当前可见的Web和Mobile Shell有意保持简单。它们用于证明项目专用代码已经正确挂载且可以测试，而不是把占位页面描述成已经完成的产品功能。

<a id="foundation-3"></a>

## 3. 明确不属于本PR的内容

本PR没有实现以下内容：

- 完整Flame Gameplay、物理、移动、碰撞、Hazard、Goal、官方关卡或Progression；
- Web注册、登录、Editor工具、Undo/Redo、地图验证、社区浏览、排行榜、点赞、评论或发布；
- PostgreSQL、Prisma、Better Auth、Migration、应用数据Model或生产持久化；
- 完整`LevelDocumentV1` JSON Schema、生成的跨语言Model、验证规则或Canonical Fixture；
- 不可变Playtest Snapshot、Session、QR Token、六位PIN、内容Hash或结果回报；
- 公网Cloud部署、生产监控、最终安全加固或Release配置；
- 最终产品美术方向、完整响应式产品UI、Accessibility或视觉打磨。

这些内容不是被隐藏的遗漏，而是有意设定的范围边界。这样可以让Issue #6保持可Review，并避免早期基础设施工作错误声称后续MVP已经完成。

<a id="foundation-4"></a>

## 4. 架构与Package边界

```text
project-implementation-journalocracy/
├── apps/
│   ├── web/          React和TypeScript桌面应用
│   ├── api/          Fastify和TypeScript Server
│   └── mobile/       Flutter Android/iOS应用
├── packages/
│   └── contracts/    只包含数据的共享JSON兼容TypeScript Contracts
├── docs/             范围、实施、Contribution和PR文档
├── package.json      npm workspace定义和根命令
└── package-lock.json Web、API和Contracts共用的npm依赖锁
```

| 边界 | 当前责任 | 未来责任 | 重要约束 |
|---|---|---|---|
| `apps/web` | Render并测试Web Foundation Shell | 身份认证UI、桌面Editor、Playtest和社区页面 | 必须使用共享Contracts，不能自行创造不兼容Payload |
| `apps/api` | 构建并启动Fastify；公开和测试`/api/v1/health` | 权威验证、身份认证、持久化、Snapshot、Session和结果 | App构建与网络启动保持分离，使Route可以通过Injection测试 |
| `apps/mobile` | 在Android/iOS上Render并测试Flutter Foundation Shell | 离线官方关卡和下载Snapshot的Gameplay | 保持在npm workspaces之外，且不能Import TypeScript实现代码 |
| `packages/contracts` | 导出最小JSON兼容数据Type | 为商定跨应用文档提供Schema、Fixture和生成Type | 只包含数据，不使用Runtime Dependency |

Web、API和Contracts共用根npm安装与`package-lock.json`。Mobile使用Dart Pub和`apps/mobile/pubspec.lock`。混合这两套依赖系统会降低安装和CI的可预测性，因此不得把`apps/mobile`加入npm workspace列表。

Contracts Package目前有意保持很小。它证明共享Data-only Package可以编译和导入，但不会提前替代后续对`LevelDocumentV1`的专门设计与Review。

<a id="foundation-5"></a>

## 5. 根工具链与环境

### 5.1 必需基线

| 工具 | Foundation基线 | 仓库来源 |
|---|---:|---|
| Node.js | `24.20.0` | [`.nvmrc`](../.nvmrc)和根`engines` |
| npm | `11.19.0` | 根`packageManager`、`engines`和CI |
| Flutter | `3.47.2` stable | CI和[根README](../README.md) |
| Dart | `3.13.2` | Flutter工具链和Mobile SDK Constraint |

根npm workspace只包含：

- `apps/web`
- `apps/api`
- `packages/contracts`

### 5.2 根命令

| 命令 | 用途 |
|---|---|
| `npm run dev:web` | 启动Vite Development Server |
| `npm run dev:api` | 通过`tsx watch`启动Fastify Server |
| `npm run lint` | 运行所有可用workspace lint script |
| `npm run typecheck` | 运行所有可用workspace type-check script |
| `npm run test` | 运行所有可用workspace test script |
| `npm run build` | 运行所有可用workspace production build |
| `npm run check` | 按顺序运行Lint、Type-check、Test和Build |

安装依赖前应当选择仓库配置的Node版本：

```bash
nvm install
nvm use
npm install
```

CI和Clean Reproducibility Check使用`npm ci`。它会按照lockfile安装完全一致的Dependency Graph，并且不会重写lockfile。

### 5.3 安全环境示例

根[`.env.example`](../.env.example)只包含非敏感的Listener默认值：

```dotenv
HOST=127.0.0.1
PORT=3000
```

真实`.env`文件、Secret、Credential、Signing Key和机器专用Override仍然被忽略。Example文件用于记录变量名和安全默认值，不得存放真实Credential。

<a id="foundation-6"></a>

## 6. Web Foundation

Web Package使用React、React DOM、TypeScript、Vite、ESLint、Vitest、React Testing Library、jest-dom Matcher和jsdom。当前Dependency Graph解析为React `19.2.8`、Vite `8.2.2`、TypeScript `6.0.2`、ESLint `10.9.1`和Vitest `4.1.11`。

主要文件包括：

| 文件 | 责任 |
|---|---|
| [`src/App.tsx`](../apps/web/src/App.tsx) | 项目专用Foundation UI |
| [`src/App.test.tsx`](../apps/web/src/App.test.tsx) | 检查可见Journalocracy内容的Smoke Test |
| [`src/test/setup.ts`](../apps/web/src/test/setup.ts) | 共享Browser Test Matcher |
| [`vite.config.ts`](../apps/web/vite.config.ts) | Vite和React Build配置 |
| [`vitest.config.ts`](../apps/web/vitest.config.ts) | jsdom测试环境和Setup配置 |
| [`eslint.config.js`](../apps/web/eslint.config.js) | Web Lint规则 |
| [`tsconfig.json`](../apps/web/tsconfig.json) | TypeScript Project Reference |

常用命令：

```bash
npm run dev --workspace @journalocracy/web
npm run lint --workspace @journalocracy/web
npm run typecheck --workspace @journalocracy/web
npm run test --workspace @journalocracy/web
npm run build --workspace @journalocracy/web
```

Smoke Test确认Journalocracy标题和Foundation信息可以Render。它并不表示身份认证、Editor、地图、排行榜、点赞、评论或发布已经存在。

<a id="foundation-7"></a>

## 7. API Foundation

API Package使用Fastify `5.12.1`、TypeScript `6.0.2`、`tsx` `4.23.13`、ESLint和Vitest。

Source被有意拆分为两个责任：

| 文件 | 责任 |
|---|---|
| [`src/app.ts`](../apps/api/src/app.ts) | 构建和配置Fastify App，但不打开Network Port |
| [`src/server.ts`](../apps/api/src/server.ts) | 读取`HOST`/`PORT`、启用Logging并启动Listener |
| [`test/health.test.ts`](../apps/api/test/health.test.ts) | 通过`fastify.inject()`发送真实In-process Request并检查Response |

将App构建与Server启动分开，可以让Route Test保持快速且确定。测试可以验证Fastify Routing、Response Serialisation和Response Schema，而无需占用真实Port，也不会留下运行中的Server Process。

当前Endpoint：

```http
GET /api/v1/health
```

预期Response：

```json
{
  "status": "ok"
}
```

Response具有Fastify Schema：要求`status`存在，并将序列化Output限制为已声明的Property。这样可以建立真实API Test模式，同时不假装数据库或身份认证Route已经存在。

常用命令：

```bash
npm run dev --workspace @journalocracy/api
npm run lint --workspace @journalocracy/api
npm run typecheck --workspace @journalocracy/api
npm run test --workspace @journalocracy/api
npm run build --workspace @journalocracy/api
```

Development Server运行时，还可以手动检查Route：

```bash
curl -i http://127.0.0.1:3000/api/v1/health
```

<a id="foundation-8"></a>

## 8. Mobile Foundation

Mobile是独立Flutter Package，目标平台为Android和iOS。Foundation使用Flutter `3.47.2` stable、Dart `3.13.2`和`flutter_lints`规则集。

主要文件包括：

| 文件 | 责任 |
|---|---|
| [`lib/main.dart`](../apps/mobile/lib/main.dart) | 将支持方向锁定为横屏，并Render项目专用Shell |
| [`test/widget_test.dart`](../apps/mobile/test/widget_test.dart) | 验证可见Journalocracy内容，并排除默认Flutter Demo文本 |
| [`pubspec.yaml`](../apps/mobile/pubspec.yaml) | 声明Dart Constraint和Mobile Dependency |
| [`pubspec.lock`](../apps/mobile/pubspec.lock) | 记录解析后的Dart Package Graph |
| [`.metadata`](../apps/mobile/.metadata) | 必须保留在版本控制中的Flutter生成Project Migration Metadata |
| [`android`](../apps/mobile/android)和[`ios`](../apps/mobile/ios) | 必需的原生平台Project |

Mobile安装和检查必须在自己的目录中运行：

```bash
cd apps/mobile
flutter pub get
flutter analyze
flutter test
flutter run
```

当前UI证明项目可以用自定义代码启动，并具有可测试的横屏Shell。它不是Flame Game，尚不包含关卡、物理、触控操作、离线内容或Playtest下载。

Flutter生成Cache、中间Build Product、CocoaPods Output、本地Android Property、Xcode User Data和Signing Material会被忽略。源码、测试、lockfile、Flutter Metadata、素材以及必需Android/iOS Project文件仍可被跟踪。

<a id="foundation-9"></a>

## 9. Contracts Foundation

Contracts Package建立一个只包含数据的共享TypeScript边界。当前导出：

- `JsonPrimitive`：JSON兼容的Primitive Value；
- `JsonValue`：递归的JSON兼容Value、Array和Object。

该Package没有Runtime Dependency。TypeScript会把Declaration和JavaScript Build到被忽略的`dist`中；测试会先Build Package，再验证Node可以Import编译后的Entry Point。

主要文件包括：

| 文件 | 责任 |
|---|---|
| [`src/index.ts`](../packages/contracts/src/index.ts) | 最小JSON兼容共享Type |
| [`tsconfig.json`](../packages/contracts/tsconfig.json) | 严格NodeNext编译和Declaration Output |
| [`test/import.test.mjs`](../packages/contracts/test/import.test.mjs) | 编译Package Import Smoke Test |
| [`package.json`](../packages/contracts/package.json) | Export Map、Build命令和Data-only Package Metadata |

这里未来将保存商定的Schema、Fixture和生成Type。当前有意不定义完整`LevelDocumentV1`，因为该Contract需要专门的设计和跨语言验证工作。

<a id="foundation-10"></a>

## 10. 测试与CI

### 10.1 真实Smoke Test

| Package | 测试 | 证明内容 |
|---|---|---|
| Web | React Testing Library Render `App` | 项目专用Web Shell可以在类似浏览器的环境中挂载 |
| API | Vitest调用`fastify.inject()` | 真实的版本化Health Route返回HTTP 200和`{ "status": "ok" }` |
| Contracts | Node Test Runner Import编译Output | 声明的Package Export可以Build并被消费 |
| Mobile | Flutter Widget Test Render `JournalocracyApp` | 项目专用Mobile Shell可以Render，默认Counter Demo已经移除 |

根`npm run check`执行顺序：

```text
lint → typecheck → test → build
```

这些都是真实Package命令。没有任何检查被替换成`echo`、Seeded Success或Hard-coded Passing Script。

### 10.2 GitHub Actions配置

[CI workflow](../.github/workflows/ci.yml)会在Pull Request和Push到`main`时运行。

| Job | 环境 | 主要步骤 |
|---|---|---|
| JavaScript and TypeScript | Ubuntu、`.nvmrc`中的Node、npm `11.19.0` | `npm ci`，然后`npm run check` |
| Flutter Mobile | Ubuntu、Flutter `3.47.2` stable | `flutter pub get`、`flutter analyze`和`flutter test` |

Workflow只具有读取Repository Contents的权限，并会取消同一Branch或Pull Request已经过时的运行。编写本文档时，它已经在本地完成语法检查，但尚未在GitHub运行，因为候选Commit和PR还不存在。

<a id="foundation-11"></a>

## 11. 仓库卫生与可复现性

根[`.gitignore`](../.gitignore)与Framework级Ignore文件共同排除：

- npm Dependency和JavaScript/TypeScript Build Output；
- 测试Coverage、Browser Runner Report、Cache、Log和Temporary File；
- Flutter/Dart Cache和Build Output；
- Android Gradle/CMake Output和机器专用Property；
- CocoaPods Output、Xcode Derived Data和User State；
- Application Archive和安装包；
- 本地环境文件、Credential、Signing Key和Certificate；
- 本地Database文件及其Journal；
- 常见操作系统和IDE Artifact。

规则有意允许Git跟踪：

- Application Source和自动测试；
- 文档和项目素材；
- Package Manifest和配置；
- 根`package-lock.json`和Mobile `pubspec.lock`；
- 安全的`.env.example`文件；
- Flutter `.metadata`；
- Android/iOS Source和必需原生Project配置；
- 放在`fixtures`目录下、确实需要版本控制的Database Fixture。

这个双向规则非常重要：提交Generated Junk会造成问题，但忽略必需的Manifest、lockfile、Migration、Fixture、平台文件或素材，同样可能导致项目无法运行或无法被评分。

提交前审计将Git可见的全部文件复制到不含被忽略Cache和Build Output的临时Clean Snapshot中。只依靠这组候选文件即可恢复依赖并通过检查，因此比只在开发者已有Working Directory中测试提供了更强的证据。

<a id="foundation-12"></a>

## 12. 本地验证证据

创建PR之前，以下检查已在**2026-09-02（Pacific/Auckland）**本地完成：

| 检查 | 结果 |
|---|---|
| `node --version` | `v24.20.0` |
| `npm --version` | `11.19.0` |
| 临时Clean Candidate Snapshot | 包含所有必需可跟踪文件，且不含Dependency、Build、Flutter Cache、Coverage、Pods或Gradle Cache目录 |
| 在Clean Snapshot运行`npm ci` | 通过；可选平台专用Install-script提示没有阻止安装 |
| 在Clean Snapshot运行`npm run check` | 所有workspace Lint、Type-check、Test和Build命令通过 |
| Web Smoke Test | 1个通过 |
| API Health Test | 1个通过 |
| Contracts Compiled-import Test | 1个通过 |
| 在Clean Snapshot运行`flutter pub get` | 使用`pubspec.lock`成功恢复依赖 |
| 在Clean Snapshot运行`flutter analyze` | 没有发现问题 |
| Mobile Widget Test | 1个通过 |
| `npm audit --audit-level=high` | 报告0个Vulnerability |
| Secret和Personal-path扫描 | 候选内容中未发现高置信度Credential、Private Key、个人绝对路径或Apple Development Team Identifier |
| `.gitignore`代表路径检查 | Generated Output被忽略；必需Source、Test、Manifest、lockfile、Metadata、平台文件、文档和Fixture仍可跟踪 |
| Markdown与Workflow检查 | README链接有效，CI可以被解析为YAML，未发现Merge-conflict Marker或Whitespace Error |
| `git fetch origin`后的Branch Base | `HEAD`与`origin/main`都位于`8b8d1a0`；差异为`0 / 0` |

这个表只记录本地证据，不能用于把GitHub Actions标记为通过。PR作者应当在Remote Check真实运行后，把最终Workflow结果和已有Web UI Screenshot加入Pull Request Evidence。

<a id="foundation-13"></a>

## 13. 已知限制与后续工作

Foundation为后续工作创建可靠边界，但有意让每个产品区域保持未完成状态。

建议后续工作继续拆分为聚焦的Issue和Pull Request：

- **Contracts：**商定并验证`LevelDocumentV1`、JSON Schema、Canonical Fixture、生成Type和跨语言Compatibility Test。
- **Web：**增加身份认证页面、Editor State、关卡工具、验证、Preview、Undo/Redo和之后的社区体验。
- **API：**增加PostgreSQL、Prisma Migration与Model、Better Auth、Authorisation、不可变Snapshot、Playtest Session和Result Endpoint。
- **Mobile：**增加Flame Runtime架构、离线官方关卡、触控操作、Gameplay规则、QR/PIN解析、验证和Exact-snapshot Play。
- **Integration与Delivery：**增加End-to-end Flow、安全与隐私控制、公网部署、监控、Accessibility工作和课程证据。

未来工作必须继续遵守MVP和Implementation Guide，不能用本文档替代产品Specification。工具链或依赖变化应遵守持续更新的[Foundation Maintenance Notes](./FOUNDATION_MAINTENANCE_NOTES.md)。
