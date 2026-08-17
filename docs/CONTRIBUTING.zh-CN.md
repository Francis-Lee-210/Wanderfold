# 贡献指南

[English authoritative version](../CONTRIBUTING.md)

本指南规定 Team Journalocracy 的项目管理和版本控制工作流。英文版是权威版本；规则变化时必须同步更新两种语言。

下列规则分为两个强度：

- **MUST（必须遵守）**：强制规则；只要适用规则未满足，就不得合并。
- **SHOULD（建议遵守）**：默认做法；合理例外应在 Issue 或 Pull Request 中说明。

## 快速摘要

### MUST — 必须遵守

1. 任何成员（包括 administrator）都禁止直接 commit 或 push 到 `main`。所有修改必须经过 Pull Request。
2. 每项工作都应从最新 `main` 创建新的短期分支。已经合并的分支绝对不能重复使用。
3. 分支名称必须使用 `<type>/<issue-number>-<kebab-description>`；没有 Issue 时使用 `<type>/<kebab-description>`。
4. branch、commit、Issue、Pull Request 和正式 review comment 必须使用英文。
5. 每个 Pull Request title 必须使用轻量 Conventional Commits，例如 `feat(session): add session creation`。
6. 必须说明修改内容并提供实际测试证据。可见的 UI 修改必须附截图或录屏。
7. 必须获得至少一位非作者成员批准。作者不能批准自己的 Pull Request。
8. 必须解决所有阻塞性 review 和 review conversation。批准后出现新 commit 必须重新 review。
9. merge conflict 必须与受影响工作的负责人沟通解决，然后重新测试并再次请求 review。
10. 只有 required checks 全部通过，而且 `main` 保持可构建、可测试和可演示时才能合并。
11. 必须维护 `.gitignore`：不得提交 secret、依赖、构建产物或其他垃圾文件，也不能漏掉运行或评估项目所需的文件。
12. 正常协作中不得 force-push 远程分支。满足要求后，由 Pull Request 作者执行 squash merge。
13. 必须理解、review 并测试 AI 辅助内容，能够解释相关内容，并确保其他组员也能理解。应遵守课程或学校关于说明 AI 使用和外部来源的适用要求；第三方代码或资源必须确认来源和使用许可。

### SHOULD — 建议遵守

1. 在实际可行时，每个 branch 和 Pull Request 应聚焦一个清晰目的。不相关修改应拆开，以便组员 review，并帮助贡献者在期末 interview 中解释自己的工作。
2. 开始大型功能、bug 修复或具有验收条件的任务前，应先创建 Issue。
3. 每个重要 Issue 应包含目标、验收条件、主要负责人，以及适当的优先级或 milestone。
4. 使用 `Backlog → Ready → In progress → In review → Done` 跟踪工作。任务状态发生变化时应及时更新，并且团队应至少每周共同检查一次看板。
5. 如果尽早获得方向性反馈会有帮助，应提前创建 Draft Pull Request。
6. 普通 commit 在实际可行时应遵循 Conventional Commits；只有 Pull Request title 是强制要求。
7. 应在次日下午 5 点前回应 review request。如果无法进行 review，应通知作者或将请求转交给其他 reviewer。
8. 应在相关 Issue 中记录 blocker 和工作交接信息。
9. 应定期把工作 push 到远程功能分支，不要让唯一副本只存在于个人电脑上。
10. 重要的架构、技术、范围和数据决定应在相关 Issue 或 Pull Request 中记录。
11. 在验证相应的 `main` commit 后，应为重要 demo 和阶段提交创建统一命名的 tag。
12. 修改工具链、依赖、环境配置或项目结构时，应执行 clean-clone 检查。
13. 除非有明确的保留理由，否则应删除已经合并的功能分支，以保持仓库整洁。

## 项目管理

GitHub Issues 是重要工作的唯一事实来源，Project 看板用于展示状态。聊天中的重要决定必须总结到相关 Issue 或 Pull Request 中。

重要 Issue 应说明目标、验收条件、负责人，以及优先级或 milestone。工作推进时更新状态、blocker 和交接信息。

通过 commit、assignment 和 `Co-authored-by` trailer 如实体现贡献，绝不共享账号。记录重要决定的理由。为已验证的 `main` 检查点创建 `milestone-1` 或 `final-submission` 等统一 tag；已发布的 tag 不得移动。

## 分支与 commit 工作流

创建分支前先更新 `main`：

```bash
git switch main
git pull --ff-only origin main
git switch -c feat/23-create-journal-session
```

使用能够说明目的的类型：`feat` 表示功能，`fix` 表示 bug 修复，`docs` 表示文档，`test` 表示测试，`refactor` 表示不改变行为的重构，`chore` 表示维护、工具或依赖修改。

斜杠后使用小写 kebab-case，例如 `fix/41-prevent-duplicate-votes` 和 `docs/update-contribution-guidelines`。存在 Issue 时应包含 Issue 编号。

一个活跃分支应代表一项清晰任务。如果 `main` 发生变化，应在不重写共享远程历史的情况下更新分支：

```bash
git fetch origin
git merge origin/main
```

正常协作中不得 force-push。已经合并的分支不得复用；必须从最新 `main` 创建新分支。建议删除已合并分支，因为相关 Pull Request 和历史仍会保留。

普通 commit message 应简洁且有意义。Pull Request title 必须使用 `type(optional-scope): short summary`，例如：

```text
feat(session): add journal session creation
fix(voting): prevent duplicate submissions
docs: update contribution guidelines
```

## Pull Request

Pull Request 应便于理解，并在实际可行时聚焦一个目的。相关修改可以放在一起；大型 Pull Request 无法拆分时应解释原因。

可以创建 Draft Pull Request。请求 review 前，应完整填写模板，包括：

- 摘要和原因；
- 相关 Issue（如适用）；
- 实际测试结果；
- UI 截图或录屏；
- 风险和文档修改。

不能只写“tested”，应给出命令或手动验证场景及结果。确实不适用的字段可以填写 `N/A`。

### Review 与批准

reviewer 应检查正确性、范围、可读性、测试证据、文档、仓库卫生和相关风险。高风险修改鼓励本地测试。

Review 结论如下：

- **Comment**：需要回应但不阻止合并的问题或建议。
- **Request changes**：阻塞项，必须由 reviewer 确认已经处理后才能合并。
- **Approve**：从该 reviewer 角度可以合并。

不得在未达成一致时忽略实质性意见。所有 conversation 必须解决；出现新 commit 后必须重新 review。

### 冲突与合并

必须理解冲突双方的修改，并与受影响工作的负责人共同解决；需要时邀请第三位成员。然后重新测试、记录解决方式并再次请求 review。

approval、conversation 和 required checks 完成后，由作者使用合规 title 执行 squash merge。建议删除原分支；如果保留，必须保持只读。

## 仓库卫生

课程既处罚提交垃圾文件，也可能因漏掉项目运行所需文件而扣分。Pull Request 引入框架、依赖、工具、生成目录或本地产物时，必须检查 `.gitignore`。

严禁提交 credential、token、真实用户数据、私人证书或本地 `.env` 文件。`.env.example` 只能包含安全占位值。如果误交 secret，必须立即通知团队并撤销或轮换；在后续 commit 中删除并不能将它移出 Git 历史。不得盲目忽略源码、迁移、依赖清单、lockfile、测试、文档、平台文件或必要配置。应遵守框架惯例并记录例外。

修改工具链、依赖、环境或项目结构时，应确认全新 clone 只依赖已跟踪文件和文档即可工作。依赖升级应说明原因和影响。

提交者仍需理解、review 并测试 AI 辅助内容，必须能够解释相关内容，并帮助其他组员理解。应遵守课程或学校关于说明 AI 使用和外部来源的适用要求。第三方代码和资源必须来源与使用许可清晰，并按要求注明出处。

## 维护本指南

修改协作规则必须通知团队，并获得两位非作者成员批准。
