# Issue #46 responsive Web evidence

The Workshop presentation changes below **900 CSS pixels**. At 900px the existing 178px palette and 208px inspector leave a 514px map column for the layer controls, map and zoom controls. At 768px that column falls to 382px, where the controls crowd the canvas. The fallback and editor DOM remain mounted in one `Workshop`; CSS switches visibility, and the same `BrowserDraft` and `EditorModel` remain in place.

## Browser checks

Checked in Playwright Chromium and WebKit at CSS viewport widths **360, 390, 768, 1280 and 1440px**. Also checked 640px and 384px CSS viewports as the effective widths of 1280px and 768px windows at 200% zoom. Headless Playwright did not expose actual browser UI zoom, so these are layout equivalents rather than a literal zoom run. The document scroll width matched the viewport width in the account sign in, registration, recovery and reset forms; account library; community browse, author, filtered controls and fixed-version detail; loading and API-error states; and Workshop. Mocked API responses supplied one long-title, long-description publication and one long-title account draft. Empty and failed API states were checked without a backend. No page errors occurred in the successful mocked flows.

At **900px**, Chromium showed the editor and a 514px map column; at **899px**, it showed the fallback and hid editor controls. In both engines, resizing 1280 → 390 → 1280 kept the same open document title. The fallback exported the current title as `Responsive-session-proof.v2.json`; “Play here” and editing controls were hidden. A separate blocked-storage check exercised the existing leave warning. Unit tests cover model identity, selection, undo/redo, recovery and the leave guard.

Screenshots:

- [Account sign in at 390px](chromium-account-390.png)
- [Account library at 360px](chromium-library-360.png)
- [Community browse at 360px](chromium-community-list-360.png)
- [Community API error at 360px](chromium-community-360.png)
- [Community desktop layout at 1440px](chromium-community-1440.png)
- [Fixed-version detail at 390px](chromium-community-detail-390.png)
- [Workshop fallback at 768px](chromium-workshop-768.png)
- [Workshop at the 900px boundary](chromium-workshop-900.png)
- [Workshop at 1280px](chromium-workshop-1280.png)

## Automated checks

- `npm run test:responsive --workspace @journalocracy/web` — Chromium and WebKit passed at the 899/900px Workshop boundary and seven widths for account/community horizontal overflow. This scripted regression was added after the initial manual captures.
- `npm run lint --workspace @journalocracy/web` — pass.
- `npm run typecheck --workspace @journalocracy/web` — pass.
- `npm run test --workspace @journalocracy/web` — 172 passed.
- `npm run build --workspace @journalocracy/web` — pass after `flutter pub get` supplied the existing desktop-playtest package configuration.
- Root `npm run lint`, `npm run typecheck` and `npm run build` — pass.
- Root `npm run check` stops on `art/paper-theatre/pack.json` byte drift; root `npm run test` reaches the pre-existing Windows mail permission test (438 versus 384) and `packages/contracts/fixtures/v2/canonical.json` byte drift. Each failure also occurs in the unmodified existing worktree. No unrelated files were changed to work around them.

The browser checks used mocked API data or a disconnected local API. They do not establish live database, email delivery or multiplayer behaviour.
