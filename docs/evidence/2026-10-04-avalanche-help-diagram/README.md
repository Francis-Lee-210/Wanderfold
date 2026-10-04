# Avalanche help diagram

The Avalanche chute chapter described a compact falling snowball, source warning,
clear crossing interval and safe waiting position, but its illustration still
used the generic **Marked shore / component** schematic. The updated shared
`GuideArt` shows a traveller waiting outside the vertical fall path, one round
snowball, its source warning and a marked landing area.

The existing 384 × 192 paper frame, 32 px grid, ground and traveller are retained.
The waiting position uses a green ground mark rather than a sensor activation
rectangle. The landing ellipse indicates the illustrated path; it does not
represent an explosion or extra damage radius. Inline SVG annotations require
no new image assets. Labels use 16 logical pixels to remain readable at the
checked phone widths. An accessible description explains the complete scene.

The chapter link, prose, catalogue parameters, contracts and gameplay are
unchanged. Learn and the contextual sidebar share the updated illustration,
including help inside desktop playtest.

## Baseline and environment

- Fresh branch `fix/avalanche-help-diagram` from latest `origin/main` at
  `44e6fdc18fbde2fc6b0aea5ffa2171d19349a7b0`.
- Existing pinned Node 24.20.0 / npm 11.19.0 and Flutter 3.47.2 / Dart 3.13.2.
- Locked dependencies resolved offline with `npm ci --offline --no-audit --no-fund`
  and `flutter pub get --offline --enforce-lockfile`; lockfiles remain unchanged.
- Existing installed Chromium revision 1243 and WebKit revision 2359 match the
  locked Playwright package. No browser or dependency upgrade is needed.

## Acceptance

The browser harness uses its own ephemeral loopback Vite server and intercepted
fictional author/account responses. It does not connect to an application API or
database. Narrow editor and playtest help are opened at the supported desktop
width before resizing, following the editor's existing narrow-screen fallback.
Browser rendering and equivalent desktop input do not establish physical phone
sensor behavior or deployment acceptance.

The script checks Learn, the selected Avalanche component's editor guide, and
help inside the real compiled desktop player in Chromium 153.0.8010.12 and
WebKit 26.6 at 1440 × 960, 390 × 844 and 360 × 800. Each phase passed all 18
figure measurements. The before phase was run while the diagram source still
matched the baseline commit; the after phase validates the changed source and
compares its unrelated Folding bridge figure and return-focus observation with
that recorded baseline.

```sh
AVALANCHE_HELP_PHASE=before bash scripts/node-tool.sh node apps/web/scripts/avalanche-help-browser-check.mjs
bash scripts/node-tool.sh node apps/web/scripts/avalanche-help-browser-check.mjs
VITEST_MAX_WORKERS=2 bash scripts/node-tool.sh npm run test --workspace @journalocracy/web -- src/learn
bash scripts/node-tool.sh npm run test:desktop-playtest --workspace @journalocracy/web
VITEST_MAX_WORKERS=2 bash scripts/node-tool.sh npm run check
node --check apps/web/scripts/avalanche-help-browser-check.mjs
git diff --check
```

`SWAYBOUND_NODE_BIN` and `SWAYBOUND_FLUTTER_SDK` selected the existing pinned
SDKs in the primary checkout's `.cache/toolchains`. The browser commands require
the existing prepared contracts build and compiled desktop runtime. The default
phase is `after`; `AVALANCHE_HELP_EVIDENCE_DIRECTORY` redirects browser output.
The before phase is only for the original baseline source and intentionally
rejects the updated diagram. Normal reruns use the default after phase and the
committed before report.

| Check | Result |
| --- | --- |
| Before / after browser matrix | 18 / 18 figure cells per phase; both browsers passed |
| Changed labels | Exactly Wait here, Source warning, Fall path, Landing area; none clipped or overlapping |
| Minimum rendered SVG font | 12.625 CSS px after, compared with 9.46875 before |
| Description and caption | Linked SVG description, exact crossing guidance and retained Inspector note |
| Layout | No horizontal overflow or figure extending outside the viewport |
| Learn navigation | Guest deep link/reload, snowball search, stable chapter hash and article focus passed |
| Editor help | Selected Avalanche topic, Enter opening, Escape/Close focus restoration; no draft writes |
| Desktop player help | Opening pauses the production bridge; Escape/Close retain pause; explicit Resume advances ticks |
| Unexpected browser errors | Zero console errors and zero page errors in both engines |
| Other diagram regression | Normalized Folding bridge markup SHA-256 identical before/after in both engines |
| Learn tests | 9 files / 44 tests passed |
| Desktop runtime | 50 checks passed, followed by compiled JavaScript bridge checks |
| Full root check | Passed: Web 813, API unit 38, Contracts 76, local services 7 tests; art/audio and fixture consistency, lint, typechecking and production builds |
| Source hygiene | Script syntax and `git diff --check` passed; dependency lockfiles unchanged |

The harness additionally observed an existing player-dialog issue: returning to
the editor leaves focus on `BODY` rather than Play here in both browsers. That
observation is identical before/after and is recorded separately from the
passing guide Escape/Close focus checks. This illustration change does not
repair or claim a pass for the existing dialog-return focus behavior.

[Before measurements](before-browser-results.json) and
[after measurements](after-browser-results.json) include source hashes, runtime
hash, font/geometry measurements, lifecycle observations and screenshot paths.
The parent verified the before diagram hash against the baseline Git source
and the after hashes against the final working files. The compiled runtime hash
is identical in both phases. An independent visual review of desktop and
360 px captures found no readability or scene-meaning defect.

## Screenshots

All matrix cells have a figure crop; full Chromium contexts at 1440 and 360 px
also show the surrounding page or guide. There are 48 before/after PNGs.

| Surface | Before | After |
| --- | --- | --- |
| Learn, desktop | [Figure](before-chromium-learn-1440-figure.png) | [Figure](after-chromium-learn-1440-figure.png) |
| Learn, 360 px | [Page](before-chromium-learn-360-context.png) | [Page](after-chromium-learn-360-context.png) |
| Editor guide, 360 px | [Figure](before-chromium-editor-guide-360-figure.png) | [Figure](after-chromium-editor-guide-360-figure.png) |
| Playtest guide, 360 px | [Figure](before-chromium-playtest-guide-360-figure.png) | [Figure](after-chromium-playtest-guide-360-figure.png) |
| WebKit, 390 px | [Figure](before-webkit-learn-390-figure.png) | [Figure](after-webkit-learn-390-figure.png) |
