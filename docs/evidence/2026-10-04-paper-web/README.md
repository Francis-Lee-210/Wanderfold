# Wanderfold paper Web review — 4 October 2026

Local, uncommitted UI review. No commit, push, PR, merge or deployment was performed.

Latest follow-up: [main #134 integration, community recovery and paper controls](main-134/README.md). The local branch base is now `9fc4672`; earlier baseline and validation sections below remain historical.

Earlier follow-up: [wardrobe proportions, generated login illustration and mobile names](artwork-and-mobile-labels.md).

Earlier follow-up: [hide editor actions on narrow screens and align the wardrobe caption](narrow-editor-follow-up.md), retaining guarded navigation and draft state. This intentionally replaces the previous export-visible fallback.

Earlier check: [function retention audit against main 44d3d2c](main-function-audit.md), including restore-confirmation focus.

Visual follow-up: [generated profile logo, 14-outfit wardrobe, slogans and Learn](revision-2.md). The original implementation/validation below records the first review pass.

## Baseline and scope

- Working branch: `feat/web-ui-ux-optimization`.
- Branch start: `839bb57e6d51c95a8d8fd1787f7fd5c0fb2d8e87`, after pulling `main` with fast-forward only.
- Visual baseline: `fda5841`, the first parent of the branding/compact integration `cffea2c`. This is the pre-Wanderfold paper layout, not a recolouring of the compact layout. The older recorded deployment `e414475` shares the checked core paper styles.
- During development the shared `origin/main` tracking ref advanced to `64cbb61` (PR #126, CI/auth-test isolation). Those eight CI/documentation/browser-harness files have no application-source differences. The branch was not merged or rebased during this review.
- Restored all eleven historical application CSS files, with narrowly scoped rules for current features and a structural dialog adapter. Restored the collection's large heading and illustrated stage cards, login split, Learn heading and editor project action bar/three-column layout.
- Preserved the Wanderfold name, existing data/session keys, API contracts, save/recovery rules, theme conversion, immutable versions and runtime behavior. No mobile source, original mobile art, dependency or lockfile was changed.

## Requested changes

1. Header: editable line traveller silhouette with folded diamond hood; old paper typography and spacing.
2. Browser/touch icons: existing shared mobile master exports. The generator uses the same `icon(selected, size)` for iOS, Android and these Web assets.
3. Main navigation and four community entries: paper hover background, partial hover underline, full selected underline, visible keyboard focus and semantic current-page state. Author/admin visibility remains role-aware.
4. Every native Web select replaced by the shared paper combobox, including editor, Learn, public filters, forum, feedback, publication and runtime sensor controls. No `<select>` remains in application TSX.
5. Login: native paper arch with mobile traveller, tilted bridge, mountain layers and cave lights.
6. Signed-in home: sticky valley/cavern/summit chapters, separate text/art/glow-light scroll motion, Web workshop and community sections. Actual links lead to My stages, Learn, community, forum, rankings and Author's desk. No invented download/store destination. Reduced-motion system preference and manual control render ordinary static sections.

The requested Apple Learn more references informed the use of sticky chapters,
large editorial typography and scroll-driven image/text transforms. No Apple
code or assets were copied. The illustrations come from this repository's mobile
masters; conversion details and source/output hashes are in
[`manifest.json`](../../../apps/web/public/journey/manifest.json).

## Validation

Node 24.20.0, npm 11.19.0; existing Flutter 3.47.2 at `/Users/rione1/flutter`.

| Command | Result |
| --- | --- |
| `npm run test:local-services` | Passed, 7 tests (via initial `npm run check`) |
| `npm run check:art` | Passed, shared paper art and mobile/Web icon exports |
| `npm run check:alpine` | Passed, artwork/modules/levels/audio |
| `npm run check:round-door` | Passed, artwork/levels/audio |
| `npm run lint` | Passed, all workspaces |
| `npm run typecheck` | Passed, all workspaces |
| `VITEST_MAX_WORKERS=2 npm run test` | Passed: Web 78 files / 786 tests; API 11 files / 36 tests; contracts 76 tests |
| `SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter npm run build` | Passed: production Web/API/contracts and existing shared Dart runtime compilation |
| `git diff --check` | Passed |

The first root check stopped on a TypeScript-only mistake in a new test's matcher
options. It was corrected; the complete lint/typecheck/test/build remainder was
rerun successfully. Existing select tests now choose options through the rendered
combobox rather than dispatching synthetic native-select changes. Account isolation,
creation retry, editor navigation/save races and version tests remain intact.

New focused regressions cover pointer and keyboard choices, hidden/disabled
options, fieldset disabling, modal portal/focus/Escape, outside/Tab dismissal,
signed-in home, functional destinations, scroll frame updates, system/manual
reduced motion and failed sign-out.

After the final CSS adapters and forum brand label, `SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter npm run build --workspace @journalocracy/web` also passed. After adapting the browser harnesses, `npm run lint --workspace @journalocracy/web` passed. Vite still reports its main-chunk size advisory (959.64 kB, 274.97 kB gzip); production build succeeds.

The standalone Chromium/WebKit browser harnesses have been adapted for paper
selects and restored layouts but were **not executed** in this run. Real API/database,
physical phone, deployment and external email acceptance were not rerun.

## Browser inspection

Codex in-app browser, fictional transport fixtures on loopback only. No real
accounts, publications or database were changed. Screenshots are review evidence,
not production data.

- Desktop: home, valley motion, cavern chapter, functional Learn jump, collection,
  three-column editor, save acknowledgement, publication popup, Saved Versions,
  community navigation.
- Paper combobox: Theme changes expose the matching Scene; publication Difficulty
  supports ArrowDown/Enter; Escape closes only the popup and keeps dialog focus.
- Phone layout: 390 × 844 login, home and community; no horizontal overflow.
- Additional viewport/reduced-motion observations are recorded in `browser-observations.json`.

| View | Screenshot |
| --- | --- |
| Signed-in home | [Desktop](home-desktop.jpg) · [Phone](home-mobile.jpg) |
| Mobile gameplay chapter | [Cavern](home-cavern-desktop.jpg) |
| Login arch | [Desktop](login-desktop.jpg) · [Phone](login-mobile.jpg) |
| Editor | [Desktop](editor-desktop.jpg) |
| Community | [Desktop](community-desktop.jpg) |
| Paper dropdown | [Dialog](paper-dropdown-dialog.jpg) · [Phone](paper-dropdown-mobile.jpg) |

## Local review

- Journey/account preview: `http://127.0.0.1:5198/` (fictional admin).
- Login preview: `http://127.0.0.1:5200/` (fictional guest).

Restart from the prepared repository root:

```sh
UI_PREVIEW_ROLE=admin UI_PREVIEW_PORT=5198 UI_PREVIEW_API_PORT=5199 node apps/web/scripts/ui-polish-preview.mjs
UI_PREVIEW_ROLE=guest UI_PREVIEW_PORT=5200 UI_PREVIEW_API_PORT=5201 node apps/web/scripts/ui-polish-preview.mjs
```

Run these in separate terminals. They use in-memory fixtures and never contact the
real API. Account operations and all community mutations are not a complete backend
simulation; use the real local stack for full application acceptance.
