# Issue #91 — numbering preparation and first concepts

2026-10-02, Pacific/Auckland. Baseline `f9633a8e37c7782a4d1088ea09a8ef485c78dcdd`.
Branch: `feat/91-nz-scenic-stage-5-3-round-door-5-4`.

## Delivered scope

- The current campaign displays **5-4 · Beyond the Round Door**. The generator
  uses number 4 too, so regeneration cannot restore the old display number.
- `round-door-journey` and content hash
  `06bc3db71ea3d8376f62b0a2f2925996d2d819f104489893ffb124fea2fdc1f0`
  are unchanged. Existing map bytes, runtime art, gameplay and save schema are
  unchanged. JSON comparison against HEAD confirms that only the round-door
  `number` changed in the entire campaign manifest.
- There are **18 playable story stages and four labs**. New scenic 5-3 remains
  at concept selection, with no empty playable entry. Until its integration,
  completing 5-2 still unlocks 5-4. The 19-stage chain and versioned legacy-access
  migration remain future work; this record does not claim that migration.
- The current round-door guide moved to
  [the 5-4 path](../../SWAYBOUND_CHAPTER_5_LEVEL_4_GUIDE.md), with a routing note at
  the historical generic 5-3 path. Historical evidence/art filenames remain.
- [Seven current concept candidates](../../../art/nz-scenic-journey/p1/index.html)
  and one retained revision use the built-in image tool. All choices are pending.
  Generated originals, prompts, references and hashes are recorded in their pack.

## Executed checks

Environment: Flutter 3.47.2, Dart 3.13.2, Node 24.20.0 and npm 11.19.0.
Commands were run from the repository root with:

```bash
export SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter
export SWAYBOUND_NODE_BIN=/Users/rione1/.nvm/versions/node/v24.20.0/bin
```

| Command | Actual result |
| --- | --- |
| `bash scripts/flutter-tool.sh --version` | Confirmed Flutter/Dart versions above. |
| `bash scripts/flutter-tool.sh pub get --enforce-lockfile` | Passed; lockfile unchanged. |
| `bash scripts/node-tool.sh npm ci --offline` | Passed using cached dependencies; lockfile unchanged. No new install-script approvals. |
| `/Users/rione1/flutter/bin/dart format apps/mobile/test/campaign/round_door_campaign_test.dart` | Formatted the changed test file. |
| `bash scripts/flutter-tool.sh analyze --no-pub` | Passed; no issues. |
| `bash scripts/flutter-tool.sh test --no-pub test/campaign --reporter expanded` | Passed: 155 tests, including pre-renumbering progress/continuation compatibility and actual journey widgets. |
| `bash scripts/flutter-tool.sh test --no-pub --reporter expanded` | Passed: 948 tests; one existing `skip: !kIsWeb` browser-entry test skipped on the native test runner. |
| `bash scripts/node-tool.sh npm run check` | Passed: art/generator checks, lint, type checks, tests and production builds. Round-door generator reports Chapter 5-4. |
| `bash scripts/build-desktop-playtest.sh --test` | Passed: 38 runtime checks, compiled bridge parity/lifecycle checks, cavern, alpine and seven round-door maps. |
| `git diff --check` | Passed. |

The campaign test command additionally used
`SWAYBOUND_SENSOR_CAPTURE=/Users/rione1/.codex/worktrees/a01e/project-implementation-journalocracy/.tmp/issue-91/campaign-captures`
to capture the real widget tree. Test-owned progress unlocks the earlier stages;
no personal save was read or changed. Local command logs are under the ignored
`.tmp/issue-91/` directory.

The new regression fixture loads a copy of the actual manifest with the old
number 3, creates old-format progress and a post-cloak checkpoint, serializes it,
then loads it through the current library/controller. It verifies access,
suggested/last stage, checkpoint bytes, paused restoration, cloak state and
completed results without scenic completion. Existing tests retain final-door
completion coverage. This verifies number-only compatibility, not future
insertion migration or a new scenic runtime.

## Rendered evidence and limits

![Actual Chapter 5 selector with 5-4](chapter-five-round-door-selected.png)

Visually inspected: both the card and selected stage title show 5-4; 5-1/5-2
remain visible, and the story total is 18. This is Flutter widget-rendered
evidence, not a phone screenshot. The P1 gallery was also reviewed separately.

No iOS/Android build, device installation, new physical-device playtest, scenic
movement, memory/frame measurement or full scenic acceptance is claimed here.
The new stage, all-region art, transport animation, transitions and save/access
migration still require the guide's later phases. The three standalone CGs,
Chapters 1–4 remake and Web editor work are outside this delivery.
