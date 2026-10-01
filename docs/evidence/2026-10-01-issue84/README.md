# Issue #84 browser evidence

Current review integration merges `main` at `9bcafa6813e0aa6258ad2f3b1d55124d4d385786` into original PR head `8cdce06d6b5a981b1ca7c0013966e51e6b6cb7ca`, without rewriting history. The two App/ProjectEditor conflicts preserve account settings, identity/session checks, Saved Versions and the current editor/recovery behavior. Screenshots and browser checks were refreshed locally on 2026-10-01 using pinned Node 24.20.0, npm 11.19.0, Flutter 3.47.2 / Dart 3.13.2, and Playwright 1.63.0 Chromium/WebKit at 1440 × 900 CSS pixels.

`npm run test:project-navigation --workspace @journalocracy/web` passed in both engines. It checks direct links/reload, copied URLs, Back/Forward, a delayed actual recovery Web Lock during rapid Back→Forward, immediate session retry after initial connection failure, signed-out and wrong-account denial, failed recovery retaining the editor, explicit leave, a later leave still being guarded, and authoring checks remaining visible with a component selected. API fixtures supply fictional accounts and drafts; session failure, storage failure and delayed locks are controlled only by the test harness.

The original navigation bugs were reproduced after semantic-only main integration: seven regressions failed and nineteen tests passed, twice. Fixes then passed all 26 focused tests (`App.test.tsx`, `ProjectEditor.navigation.test.tsx`, `ProjectEditor.test.tsx`). These retain the actual App, ProjectEditor, RemoteDraft and BrowserDraft lifecycle, replacing presentation/network/lock boundaries. They cover stale successful/failed recovery, repeated traversal, explicit discard, subsequent guard enforcement, account-route history, session retry and same-project reload history. The Inspector fixture now uses the current boundary interface and asserts keyboard focus as well as selected entity identity.

All documented Web checks passed: lint, typecheck, **349 tests across 48 files**, production build, and `test:responsive` in both engines across 360–1440px. The production build used the repository-pinned SDK and emitted its existing chunk-size advisory (700.89 kB main JS before gzip). Commands used the prepared pinned `scripts/node-tool.sh` wrapper. `verification-source.json` records the commands, result counts and SHA-256 values of tested source files.

Browser navigation uses isolated Playwright contexts and loopback API route fixtures, without touching the running team's API, database or accounts. It does not claim live server, PostgreSQL, real-account, physical-device or deployment acceptance. The separate auth-flow workflow runs the real API integration suite and this project-navigation journey on the final PR head; its CI results are recorded in the PR description. The running team checkout remains on `main` throughout review.

Screenshots:

- `project-link-chromium.png` — project editor opened from its URL with the copied-link confirmation.
- `authoring-checks-with-selection-chromium.png` — unresolved authoring checks remain visible while a component is selected.
- `guarded-navigation-chromium.png` — failed recovery preserves the open editor and offers the explicit leave choice.
