# Glowworm production work log / 萤火虫洞正式制作记录

2026-09-28: The user authorized production art and the complete level on
`feat/51-complex-mobile-level`, with no commit or push. Remaining device checks
are deferred until implementation and automated verification are complete.
用户授权在当前分支完成正式美术和整个关卡，不执行 commit/push。剩余真机验证移至实现和自动检查之后。

Source of truth / 设计依据: `SWAYBOUND_CHAPTER_5_LEVEL_1_GUIDE.md`, approved P1
`STYLE_BIBLE_v1.md` and `SELECTION.md`. The P0 issue snapshot remains the local
issue reference; an attempted live refresh was unavailable in the browser.

## Implementation status / 实现状态

- [x] Production gouache assets, anchors, provenance and runtime exports / 正式水粉资产、锚点、来源与运行时导出
- [x] Shared component contracts, deterministic mechanics and authoring preview / 共享组件契约、确定性机制与编辑器预览
- [x] Versioned section manifest and whole-level identity / 分区清单与全关卡身份
- [x] S1–S8 authored route, six checkpoints, scenic ferry and ending / 完整路线、检查点、渡船与终点
- [x] Campaign integration, atomic resume, native input and settings / 章节集成、恢复、原生输入与设置
- [x] Automated regressions, browser visual inspection and legacy baseline / 回归、浏览器视觉检查与旧内容基线
- [ ] User device acceptance after delivery / 交付后用户真机验收

P2 device observations remain scoped to the tested prototype and the specific
water-continuity fix. They do not establish production-level performance or
complete acceptance. / P2 的测试结论不等同于正式关卡性能或完整验收。

Authorization update / 授权更新: The user subsequently allowed local commits
at verified development milestones on the current branch. Do not push to main,
open a PR, or merge. No push is needed for this implementation.
用户后续允许在关键开发节点通过检查后进行本地 commit；禁止推送 main、创建 PR 或合并。


## Local rollback points / 本地回退点

1. `8c59e6d` — checked gouache pack, matching client exports and image loader.
   / 正式美术包、两端导出和加载器，资源校验与解码测试通过。
2. The commit containing this completed work log — complete offline Chapter 5-1,
   recovery, native capture, authoring support and verified evidence.
   / 本记录所在的完整关卡提交：关卡、恢复、输入、作者工具及测试证据。

The first commit preserves the art independently of gameplay implementation.
Only meaningful checked milestones are committed; no remote operation was run.
See [production verification](evidence/2026-09-28-glowworm-production/README.md)
for exact commands, results, images and the pending device checklist.
