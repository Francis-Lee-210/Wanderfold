# Round-door integration with current main

## Scope and resolution

The user authorized integrating main into the existing feature branch and
updating PR #88 without merging the PR. The input commits were feature
`5dda6a7e6a04c2a0a87fcba7b66f3290528f45fb` and main
`464efb4efa8dba0e915fdb7d073aa7a803773869`. Use a merge commit so the original
22 feature milestones and 13 incoming main commits remain recoverable.

- Retain main's ordinary 16,384-cell / 524,288-byte V2 budget, dimension guards,
  bounded diagnostics and swept-terrain validation optimization.
- Keep both explicit official factories on the same validator. Their matching
  asset pack selects the bounded 512×48 / 128-entity / 786,432-byte profile only
  for trusted callers. All current round-door maps fit the ordinary budget too.
- Regenerate the Dart catalogue, JSON schema and fixtures from the resolved
  contract source, retaining the flame vent and new limits together.
- Preserve main's cached low-zoom overview, viewport/track culling and boundary
  editor. Round-door backgrounds, terrain, entities and slope ghosts remain in
  the detailed renderer. A canvas regression checks round art, visible bounds,
  entity culling and reuse of the overview while panning/zooming.
- Keep both local-service and round-door checks in the root check command.
- Fix the stale `officialGlowworm` diagnostic reference in both validators,
  replace obsolete 128-column test expectations in contracts, Flutter and the
  compiled desktop bridge, and add the flame-vent entry required by main's new
  exhaustive mechanism help catalogue.
- Update ADR 0005 and current round-door/future scenic guidance. ADR 0006 remains
  recorded as proposed; this integration does not claim a new architecture vote.

The four explicit conflict paths are resolved. Automatically merged Workshop,
MapCanvas, editor tests, generated schema/script and Mobile README changes were
also inspected. No campaign map, stage manifest, production artwork or asset
identity changed relative to the input feature commit. Existing 5-1/5-2/5-3
content and the official campaign/shared UI work remain intact.

## Verification

All commands ran from the repository root. Node commands used the installed
pinned toolchain via `SWAYBOUND_NODE_BIN=/Users/rione1/.nvm/versions/node/v24.20.0/bin`;
Flutter/Dart commands used `SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter`.

| Command | Result |
| --- | --- |
| `bash scripts/node-tool.sh npm run build --workspace @journalocracy/contracts` then `bash scripts/node-tool.sh node packages/contracts/scripts/generate-v2-fixtures.mjs` | PASS; generated from the combined source. |
| `bash scripts/node-tool.sh node --test packages/contracts/test/round-door-regions.test.mjs packages/contracts/test/glowworm-regions.test.mjs packages/contracts/test/large-maps.test.mjs` | PASS: 14 tests. |
| `bash scripts/node-tool.sh npm run test --workspace @journalocracy/web -- src/editor/view/paper-renderer.test.ts src/editor/view/paper-renderer-round-door.test.ts src/editor/view/map-overview.test.ts` | PASS: 8 tests, preserving the existing renderer regressions alongside the new round-door case. |
| `bash scripts/flutter-tool.sh test --no-pub test/levels/large_maps_test.dart test/round_door/spacing_test.dart --reporter expanded` | PASS: 17 tests. |
| `bash scripts/node-tool.sh npm run check` | PASS: local services 7, Web 353, API unit 8 and contracts 63 tests; asset/audio/map consistency, generated-file drift checks, lint, types and production builds. |
| `bash scripts/flutter-tool.sh analyze --no-pub` | PASS: no issues. |
| `bash scripts/flutter-tool.sh test --no-pub --reporter expanded` | PASS: 947 tests, 1 existing skip. |
| `bash scripts/node-tool.sh npm run db:migrate:test --workspace @journalocracy/api` then `bash scripts/node-tool.sh npm run test:integration --workspace @journalocracy/api` | PASS: 95 tests against the guarded loopback `swaybound_test` database; no production/development database migration. |
| `bash scripts/build-desktop-playtest.sh --test` | PASS: 38 runtime checks, compiled bridge with 21 V2 maps, 19 stations, 2 vehicles, cavern/Alpine coverage, all 7 round-door maps, flame phases, pause/retry and ordinary-budget rejection. |
| `bash scripts/node-tool.sh node apps/web/desktop-runtime/large-map-smoke.mjs` | PASS: 5 compiled-runtime cases, including wide/tall maps and 256 entities; far-edge movement to goal, restart, pause and disposal. See [local measurements](large-runtime.json). |
| `bash scripts/node-tool.sh npm run lint --workspace @journalocracy/web` | PASS after the desktop smoke-test correction. |
| `bash scripts/flutter-tool.sh build ios --profile --no-pub --target lib/main.dart` | PASS: signed 325.3 MB Profile app. |
| `git diff --check` and `git diff --cached --check` | PASS. |

The initial full check identified the missing flame-vent guide entry; the initial
desktop bridge check identified the obsolete width-rejection assertion. Both
were corrected and their applicable suites rerun successfully. No production
validation was weakened to satisfy an old test.

## Evidence limits and review

This is automated combined-source verification. The iOS app was not installed or
played on a physical phone in this revision. No fresh interactive browser or
Android acceptance is claimed; earlier denied browser access was not retried.
The existing [campaign widget captures](../2026-10-01-round-door-campaign/README.md)
remain the UI evidence for the unchanged main-entry integration. The canvas
regression verifies renderer dispatch/culling, not subjective art appearance.

The implementation intent in merged PRs #80 and #85 was inspected. Direct
discussion with their author and fresh non-author review are not claimed. Those
collaboration/review gates and required GitHub checks remain prerequisites to
eventual PR merging under CONTRIBUTING.md. No force push or push to main is
authorized by this integration.
