# Wanderfold PR #127: main integration

Issue: [#117](https://github.com/UOA-CS734-S2-2026/project-implementation-journalocracy/issues/117).
PR: [#127](https://github.com/UOA-CS734-S2-2026/project-implementation-journalocracy/pull/127).

The owner approved the previously reviewed resolution plan, a commit and a push
to the same PR. The PR remains open; this is a branch integration, not a PR merge.

## Source revisions and recovery

- Feature parent: `9eb54f48dda76411973fab090cb8424e75f1fd1b`.
- Main parent: `64cbb614960b7ed5970093965eae7821edb821ba`.
- Local recovery branch: `codex/117-before-main-integration-20261004`.
- All 19 published feature commits are retained. No rebase or force-push.

For investigation, check out the feature parent in a separate worktree. For a
shared-branch rollback, prefer a focused corrective commit or a reviewed revert
of this integration with first parent selected (`git revert -m 1 MERGE_COMMIT`),
never a force-push. A full revert also removes the newly integrated main changes;
prefer a targeted correction when only one behavior is wrong. App downgrades
remain subject to save-version compatibility; do not clear device saves.

## Conflict decisions

| Path | Resolution |
| --- | --- |
| `apps/mobile/lib/main.dart` | Preserve painted Home, nested menus and incoming-link notice; remove retired bundled workshop entry. |
| `apps/mobile/lib/campaign/campaign_page.dart` | Adopt experiment retirement and retain CG1 cue-art preparation and image ownership. |
| `apps/mobile/lib/gameplay/flame/level_game.dart` | Combine selective ordinary-map theme assets, deferred mountain modules and Chapter 5 cue sheets. |
| `apps/mobile/test/widget_test.dart` | Keep four-entry Home checks and verify the real nested Workshop route has only supported entries. |
| `apps/mobile/README.md` | Retain deployed API defaults and new theme documentation; describe the combined Home and retirement behavior. |
| `art/brand/README.md` | Distinguish Web/legacy exports from the independently generated Mobile icons. |
| `art/brand/manifest.json` | Regenerate from the final combined generator, preserving Web exports and Mobile icon ownership. |
| `docs/adr/0004-alpine-ascent-and-reusable-themes.md` | Retain both ordinary-theme and later audio/handover amendments. |
| `package.json` | Retain mountain-module checks plus Mobile art, cue, audio and loudness checks. |

Automatic merges were reviewed for campaign persistence, theme image ownership,
module-cache disposal, controls, input lifecycle and asset registration. Both
retired-experiment cleanup and exact Sheep Trail migration execute on cold load.
The new regression verifies one persisted write, preserved completion history
and the migrated Chapter 5 continuation. Ordinary Cave, Round Door and all four
Alpine module scenes render with the production combined asset options; deferred
module images remain lazy and official story-only assets remain excluded.

The first focused run passed 134 tests and exposed one obsolete cleanup
assertion: main required all Chapter 5 stage bytes to match its historical
baseline. Issue #117 intentionally changed Sheep Trail. The test now accepts
only the exact approved stage revision and hash, connected to the existing
four-spike delta/migration fixture. Other Chapter 5 bytes and metadata retain
strict historical comparisons. No production behavior was changed to satisfy
that obsolete expectation.

## Verification

Commands run from the repository root with
`SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter` and
`SWAYBOUND_NODE_BIN=/Users/rione1/.nvm/versions/node/v24.20.0/bin`.

```sh
bash scripts/node-tool.sh npm ci --prefer-offline --no-audit
bash scripts/flutter-tool.sh pub get --offline
bash scripts/node-tool.sh node scripts/generate-brand.mjs
bash scripts/flutter-tool.sh analyze --no-pub
bash scripts/flutter-tool.sh test --no-pub --concurrency=2 --timeout=2m --reporter expanded
VITEST_MAX_WORKERS=2 bash scripts/node-tool.sh npm run check
bash scripts/node-tool.sh bash scripts/build-desktop-playtest.sh --test
```

Node dependency installation uses main's existing lockfile unchanged; no new
dependencies or install-script permissions were introduced. The optional macOS
`fsevents` install-script notice was left unchanged. The combined brand generator
produces 21 Web/legacy exports; Mobile icons and current Chapter 5 audio/cue
assets are byte-identical to the feature parent. Web brand assets are identical
to main.

The full root check passed: **777 Web, 36 API, 76 Contracts and seven local-service
tests**, generated-art/audio checks, lint, typecheck and production builds. The
existing non-fatal Web chunk-size warning remains. **50 desktop runtime checks**
and compiled JavaScript bridge checks passed, including new moving-platform/wind
input plus existing cavern, Alpine and Round Door behavior.

Static analysis passed with no issues. The complete Mobile suite passed
**1,206 tests with four conditional skips**. After improving only the opt-in
widget capture to await decoded art and load the title font, the final **65
focused tests** and static analysis passed again. Capture uses production widgets
and pixels, not a substitute interface.

```sh
WANDERFOLD_CAPTURE=1 SWAYBOUND_SENSOR_CAPTURE=/tmp/wanderfold-integration-ui bash scripts/flutter-tool.sh test --no-pub --concurrency=2 --timeout=2m --reporter expanded test/widget_test.dart test/campaign/mobile_content_cleanup_test.dart test/glowworm/sheep_trail_migration_test.dart test/gameplay/themed_map_scene_test.dart
bash scripts/flutter-tool.sh analyze --no-pub
```

## UI evidence

Inspected software-rendered Flutter captures, not physical iPhone screenshots:

- [Home at 844 × 390](home-workshop-entries.png).
- [Home at 568 × 320 and text scale 1.8](home-workshop-entries-large-text.png).
- [Nested Workshop without the retired sample](workshop-without-bundled-sample.png).
- [Workshop at 568 × 320 and text scale 1.8](workshop-without-bundled-sample-large-text.png); the secondary page retains scrolling for long help text.

The initial opt-in capture used the older sensor test helper before asynchronous
Home images/title font finished loading. Those placeholder captures are not
committed; the final capture explicitly waits for the real traveller painter
and uses the established font loader.

## Native build and package verification

```sh
bash scripts/flutter-tool.sh build ios --profile --no-pub --target lib/main.dart
bash scripts/flutter-tool.sh build apk --debug --no-pub --target lib/main.dart
codesign --verify --deep --strict --verbose=2 apps/mobile/build/ios/iphoneos/Runner.app
python3 docs/evidence/2026-10-04-wanderfold-main-integration/audit-native-packages.py
git diff --check
git diff --cached --check
```

Signed iOS Profile and Android Debug builds passed. Strict iOS signature
verification passed. The [reproducible package audit](audit-native-packages.py)
and its [result](native-package-audit.json) verify both packages against all
69 current WAVs, three cue PNGs and manifest, two Home PNGs, all 21 mountain
module files, and three campaign/Sheep Trail documents. All 18 retired audio
exports and five retired experiment/demo maps are absent. Package/AOT hashes
identify these builds; bundle ID, Wanderfold display name and version are
unchanged. Both Git whitespace checks pass and the index has no unmerged entries.

## Acceptance boundary

This integration does not claim a new iPhone installation or physical gameplay,
listening, frame-pacing or motion-comfort acceptance. Prior device delivery is
recorded separately in the background-balance evidence. Hosted network journeys,
DB-backed API integration and community acceptance were not rerun here. Required
CI and independent review remain merge prerequisites.
