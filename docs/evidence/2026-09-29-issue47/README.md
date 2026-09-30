# Issue #47 local evidence

Base: `origin/main` at `11a330c` (fetched 2026-09-29). Branch: `fix/47-dialog-draft-recovery`.

The browser dialog check ran against the real local sketchbook in headless Chromium and WebKit at 1440 × 960. It opened the painted-cell resize confirmation and verified initial focus, Tab and Shift+Tab wrapping, inert background, keyboard shortcut isolation, Escape cancellation, and focus return to Apply resize. Both browsers passed. The screenshots show the dialog state: [Chromium](chromium-resize-dialog.png) and [WebKit](webkit-resize-dialog.png). Run it with `node apps/web/scripts/dialog-browser-check.mjs` after installing npm dependencies.

Web unit tests cover browser recovery failure and cross-tab clearing, failed-recovery warnings while saved history stays visible, dirty-state capture guards, fixed-revision retries and modal busy behavior. These are automated checks; a live account switch, PostgreSQL-backed save, phone test and publication review were not manually exercised in this record.

## Check results

| Command | Result |
| --- | --- |
| `npm run lint` | Passed for Web and API. |
| `npm run typecheck` | Passed for Web, API and contracts. |
| `npm run test --workspace @journalocracy/web` | Passed: 26 files, 187 tests. |
| `npm run test:responsive --workspace @journalocracy/web` | Passed in Chromium and WebKit. |
| `node apps/web/scripts/dialog-browser-check.mjs` | Passed in Chromium and WebKit; screenshots above. |
| `npm --ignore-scripts run build --workspace @journalocracy/web` | Passed TypeScript and Vite production bundle; skips the Dart bridge prebuild. |
| `npm run build --workspace @journalocracy/web` | Blocked on this Windows shell because the documented Dart bridge prebuild calls `bash`, which is absent. |
| `npm run check` | Blocked by `check:art`: `art/paper-theatre/pack.json` differs byte-for-byte due to Windows checkout line endings. |
| `npm run test` | Web passed; API mail file-mode assertion failed on Windows (`438` vs `384`), and contracts fixture check reported a line-ending difference in `glowworm.json`. |

The root failures are outside the Web change. The full integrated suite and Dart-backed production build remain unverified in this Windows environment.
