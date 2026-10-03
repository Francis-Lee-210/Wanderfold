# Pixel Ruins theme retirement

Verified on 2026-10-03 against `origin/main` base `5cec476387bb2d82d06af98530287a8ca7af8a65`.

The Workshop no longer offers Pixel Ruins as an authoring theme. A historical
`pixel-ruins-v1` draft keeps its original document and shows **Retired · choose
a theme** as its current selection. That hidden, disabled placeholder prevents
the selector from incorrectly displaying Paper theatre before an explicit edit.
Choosing a current theme uses normal undo/redo. Contract identities, immutable
documents, runtime rules and historical art exploration remain unchanged.

## Automated checks

The prepared local Node 24.20.0/npm 11.19.0 and Flutter 3.47.2/Dart 3.13.2
toolchains were selected with `SWAYBOUND_NODE_BIN` and `SWAYBOUND_FLUTTER_SDK`.
No dependency manifest or lockfile changed.

| Command from repository root | Actual result |
| --- | --- |
| `bash scripts/node-tool.sh npm run test --workspace @journalocracy/web -- src/editor/Workshop.test.tsx` | 51 tests passed. |
| `bash scripts/node-tool.sh npm run check` | Passed after the final UI wording change: 7 local-service tests, art/alpine/round-door consistency checks, lint, typecheck, 356 Web tests, 11 API tests, 63 Contracts tests, and all workspace production builds. The Web build compiled the shared Dart runtime. |
| `git diff --check` | Passed. |

## Real browser checks

Playwright CLI drove an isolated Chromium browser at a dedicated Vite loopback
origin. The owner and draft responses were fictional request fixtures based on
the existing account-browser fixture and authored-map fixture. No real account,
database, publication, or physical sensor was involved.

The one-off CLI verification used
`playwright-cli --session=pixel-ruins run-code --filename /private/tmp/pixel-ruins-browser/verify.js`.
Scratch scripts and downloaded JSON stayed in `/private/tmp`; the screenshots
and [comparison results](browser-results.json) are retained here.

- A current Paper theatre draft offered Paper theatre, Glowworm gouache,
  Round door pastoral/volcanic and Alpine wet rock/snow, with no Pixel Ruins.
- Importing legacy JSON selected the hidden, disabled retired-theme label.
  Export preserved every document field and its canonical SHA-256.
- Selecting Paper theatre removed the legacy placeholder and changed only
  `assetPackId`; all geometry, entities and channels were preserved.
- Undo restored the entire legacy document and hash. Redo restored the selected
  Paper theatre document and hash. Each document was checked through real JSON
  downloads and the shared parser/canonicaliser.

![Current authoring themes](current-themes.png)

![Legacy imported draft with accurate retired-theme selection](legacy-import.png)

This evidence covers local editor behavior and the documented automated suite.
Separate PostgreSQL integration tests, native Mobile tests and physical-device
acceptance were not run for this Web-only change.
