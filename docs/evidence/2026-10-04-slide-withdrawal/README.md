# Complete Slide V2 withdrawal

The owner's final decision replaces the earlier Workshop-only isolation plan:
remove bidirectional Slide everywhere while preserving the tested official
campaign. This is a follow-up to PR #142 and the reviewed main integration.

## Implementation and preservation

- Restore the four shared movement/input/collision files byte-for-byte from
  `90862d84a89fe317a963703707d841facd221231`; remove the Workshop V2 state machine,
  owner ordering and crouched Alpine collision changes.
- Keep only V1 `{speed}` slides in catalogue defaults, JSON Schema, both runtime
  manifests, editor Details, gameplay hints and documentation. Remove the
  upgrade action and left/both flow art. Other universal mechanisms and their
  artwork remain supported.
- Reject retired V2 snapshots without mutating saved/published bytes. Retain the
  old fixtures as negative-test inputs; do not silently migrate authored routes.
- Derive rightward rendering metadata from existing posture/reach without adding
  gameplay state, selecting input targets or changing saves.
- [Preservation manifest](preservation.json): all four core files and 49 shipped
  level/stage files are byte-identical to `90862d8`. The official Glowworm stage
  remains `00d77cef69b1757f721dbd786091b08520045b734e876920280d5acdae324305`.

The independent calibration change remains in commit `32a59aa`. Its lifecycle
fixtures now advance real sensor timestamps and the widget timer clock through
music restoration and quiet rearming (`e6e3ddc`). They continue to assert exact
pulse counts, frozen state, input release, restart and stale-session rejection.

## Verification before the last main refresh

Commands run from the repository root with
`SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter` and
`SWAYBOUND_NODE_BIN=/Users/rione1/.nvm/versions/node/v24.20.0/bin`.

| Command | Result |
| --- | --- |
| `bash scripts/flutter-tool.sh analyze --no-pub` | No issues. |
| `bash scripts/flutter-tool.sh test --no-pub --concurrency=1 --reporter expanded test/gameplay/rightward_slide_test.dart test/glowworm/official_slide_isolation_test.dart test/gameplay/universal_theme_traversal_test.dart` | 43 passed. |
| `bash scripts/flutter-tool.sh test --no-pub --concurrency=1 --reporter expanded test/prototypes/glowworm/prototype_lifecycle_test.dart` | Six passed after updating the playback-clock fixture. |
| `VITEST_MAX_WORKERS=1 bash scripts/node-tool.sh npm run check` | Passed assets, lint, typechecks, builds; 1,313 Web, 75 API, 86 Contracts and seven local-service tests. |
| `bash scripts/node-tool.sh bash scripts/build-desktop-playtest.sh --test` | 52 Dart engine checks and compiled JavaScript bridge checks passed. |
| `bash scripts/node-tool.sh node scripts/glowworm/build-level.mjs --check` | Four regions valid; unchanged installed hash. |
| `UNIVERSAL_COMPONENTS_SCENE=alpine-snow bash scripts/node-tool.sh node apps/web/scripts/universal-components-browser-check.mjs` | Chromium and WebKit passed: nine component edit/undo operations, theme preservation, rightward runtime slide, flame phases and absence of Slide direction/upgrade controls. |

The first complete Mobile run had 1,399 passes, four existing conditional skips
and three prototype lifecycle failures: those old tests emitted all microphone
samples without allowing music restoration timers/rearming to run. The six-case
lifecycle rerun passes; a final complete run is recorded below before delivery.
No assertion, production threshold or timeout was weakened for those failures.

## UI evidence

Real editor and compiled shared runtime, using fictional intercepted account
APIs. No production account, publication or database was changed. Browser
binaries match the existing Playwright dependency and were downloaded into
`/tmp`; no dependency or lockfile changed. The compact [browser report](browser-results.json)
records identical before/after source hashes. Its HEAD is `6d1be45`, with
main `4f992d4` merged but not yet committed during the final browser run.

![Chromium: rightward slide speed, no direction or upgrade](chromium-slide-details.png)

![WebKit: rightward slide speed, no direction or upgrade](webkit-slide-details.png)

Physical acoustic behavior, post-ferry haptics and repeated native stage handoff
remain owner acceptance. This work does not install a package or alter device
saves. The separate Android 2-3 unsolicited pause report remains unresolved.


## Final integrated delivery checks

Main advanced to `4f992d4aeb5e965189367c7315a85ec48cbfa644` (Web layout only)
during verification. It merged without conflicts. All checks below ran on the
combined source after the lifecycle fixture correction; later changes are this
evidence text and captures only.

| Command | Result |
| --- | --- |
| `bash scripts/flutter-tool.sh analyze --no-pub` | No issues; exit 0. |
| `bash scripts/flutter-tool.sh test --no-pub --concurrency=1 --timeout=2m --reporter expanded` | **1,402 passed, four existing conditional skips; exit 0.** Includes native-input tests of all six official Slides on iOS/Android in both landscape orientations and all six prototype lifecycle cases. |
| `VITEST_MAX_WORKERS=1 bash scripts/node-tool.sh npm run check` | **Exit 0**: assets/audio, lint, typechecks, builds; 1,313 Web, 75 API, 86 Contracts and seven local-service tests. |
| `PLAYWRIGHT_BROWSERS_PATH=/tmp/wanderfold-playwright UNIVERSAL_COMPONENTS_SCENE=alpine-snow UNIVERSAL_COMPONENTS_EVIDENCE_DIRECTORY=/tmp/wanderfold-delivery-browser bash scripts/node-tool.sh node apps/web/scripts/universal-components-browser-check.mjs` | **Chromium and WebKit passed, exit 0.** Final captures/report above replace the earlier pre-refresh captures. |
| `bash scripts/flutter-tool.sh build ios --profile --no-pub --target lib/main.dart` | Signed Profile app built; exit 0. |
| `bash scripts/flutter-tool.sh build apk --profile --target-platform android-arm64 --no-pub` | Profile APK built; exit 0. SHA-256 `cbd5cd385e93c85778643f801ba4f01656c5c2065392d060d784c4e1d6880d74`. |
| `git diff --check origin/main` and preservation manifest comparison | Passed; no unresolved files; 53 core/map files remain byte-identical to the pre-merge revision. |

The source changes are independently recoverable: `65bd3b3` integrates the first
main revision, `32a59aa` adds music-aware calibration, `e6e3ddc` adjusts lifecycle
test clocks, and `6d1be45` completely withdraws Slide V2. The final merge retains
the newer Web layout and this verification record. Recovery branch
`codex/backup-pr142-before-main-20261004` still points to `90862d8`. No remote
history was rewritten, PR merged, native package installed, or device save edited.
