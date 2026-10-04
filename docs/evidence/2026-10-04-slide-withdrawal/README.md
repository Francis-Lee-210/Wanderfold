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
records identical before/after source hashes; its HEAD field precedes the
uncommitted withdrawal shown in those source hashes.

![Chromium: rightward slide speed, no direction or upgrade](chromium-slide-details.png)

![WebKit: rightward slide speed, no direction or upgrade](webkit-slide-details.png)

Physical acoustic behavior, post-ferry haptics and repeated native stage handoff
remain owner acceptance. This work does not install a package or alter device
saves. The separate Android 2-3 unsolicited pause report remains unresolved.
