# Issue #84 browser evidence

The implementation branch is based on current `main` commit `e91e03ed0c7b3ab292da425d87878738fddb6693`. Screenshots and automated browser checks were produced locally on 2026-10-01 with Node 24.21.0 and Playwright Chromium/WebKit at a 1440 × 900 CSS-pixel viewport.

`npm run test:project-navigation --workspace @journalocracy/web` passed in Chromium and WebKit. The journey checks direct project links and reload, copying a project URL, browser back/forward navigation, denial of a private draft to another account, and authoring checks remaining visible with a component selected.

`npm run test:responsive --workspace @journalocracy/web` also passed in Chromium and WebKit. Web lint, TypeScript checks, the Web suite, and the production build passed. The production build used the available Flutter 3.47.5 SDK (the repository CI pin is 3.47.2) and emitted the Vite chunk-size advisory.

The project API in `project-navigation-browser-check.mjs` uses Playwright route fixtures. This exercises the real Web application in real browsers, but does not claim server, PostgreSQL, real-account, or production-session acceptance. The repository's separate auth-flow CI covers its server-backed auth and database tests.

Screenshots:

- `project-link-chromium.png` — project editor opened from its URL with the copied-link confirmation.
- `authoring-checks-with-selection-chromium.png` — unresolved authoring checks remain visible while a component is selected.
