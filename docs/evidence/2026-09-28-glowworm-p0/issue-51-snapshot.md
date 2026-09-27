# Issue #51 — P0 read-only snapshot

Observed on 2026-09-28 (Pacific/Auckland), using authenticated Chrome because `gh` was unavailable and the in-app browser was signed out. Source: [Issue #51](https://github.com/UOA-CS734-S2-2026/project-implementation-journalocracy/issues/51). This snapshot records the visible body and metadata; it does not update GitHub.

Title: **Add a complex mobile level combining mechanics and a new visual theme**

- State: Open; type: Feature; label: `area: mobile`.
- Assignee: `RIOne1`; Priority: High; Effort: Medium.
- Project: Journalocracy; project status: Todo; no milestone.
- Relationships: None yet. No user comments were displayed; activity contained assignment, label, type and field-change events, followed by the comment composer.
- Body still says `Primary owner: @YOUR_GITHUB_USERNAME` and `Priority or milestone: To be agreed with the team`; these placeholders disagree with the populated metadata above.

## Body transcription

### Goal

Design and add a new complex mobile level that combines existing gameplay mechanics into connected challenges and explores a new visual theme. The level should offer greater depth through sequencing, timing and spatial design while keeping player objectives and interactions understandable.

### Acceptance criteria

All eight checkboxes were unchecked on GitHub:

- [ ] Document the level concept, intended difficulty, selected mechanics and proposed visual direction.
- [ ] Add one complete level with a clear start, progression and reachable goal.
- [ ] Combine at least three existing mechanics, including a challenge where players must use them together or in sequence.
- [ ] Introduce the required interactions before presenting harder combinations.
- [ ] Provide suitable checkpoints and verify that death, checkpoint recovery and full restart do not leave the level blocked.
- [ ] Apply the selected visual theme while keeping platforms, hazards, interactive objects and activation feedback clearly distinguishable.
- [ ] Integrate the level into the mobile campaign and verify offline loading, progression and completion.
- [ ] Record playtest findings, resulting adjustments, and screenshots or a gameplay recording.

### Notes

- Initial scope: one level, its campaign entry, guidance and required artwork.
- Reuse the current level format and gameplay runtime.
- Track entirely new mechanics or substantial engine changes in linked issues.
- A redesign of the entire campaign or application is outside this issue.
- This is a content expansion beyond the initial MVP scope.

Testing:

- Run relevant level/runtime tests, `flutter analyze` and `flutter test` from `apps/mobile`.
- Verify the playable route and recovery flows on Android and iOS.
- For sensor-based challenges, record physical-device results and behaviour when permissions or required hardware are unavailable.
- Record asset sources, permissions and required attribution.

Primary owner: `@YOUR_GITHUB_USERNAME`

Priority or milestone: To be agreed with the team

## Local interpretation / 本地解读

**中文：** P1 已为第 1 项提供本地设计与美术证据，但 GitHub 未同步；不能把整个 Issue 当作已完成。折叠桥、罗盘桥与倾斜渡船提供至少三类已有机制，声音光群则是新能力，不能把 HTML 中的纸鸟概念当作已有运行时。新增能力拆分见本目录的英文任务草稿；没有创建、分配、评论或关闭任何远程任务。

**English:** P1 supplies local concept/art evidence for criterion 1; GitHub remains unchanged and the whole issue is not complete. Folding bridge, compass bridge and tilt ferry provide three existing mechanics. The guiding swarm is new capability; the HTML paper-bird concept is not an implemented runtime component. See the local English dependency drafts; no remote issues were created, assigned, commented on or closed.
