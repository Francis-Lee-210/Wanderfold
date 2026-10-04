# Workshop controls on current Main

Date: 4 October 2026 (Pacific/Auckland). Main target:
`551ba9778dfb352d28863c204bc8d4cd6399f3e5` (mail templates, PR #139).
The full repository check and both browser matrices ran after the paper
presentation integration on `aeb7713a227f1dbbb710e10411abea949f40b8fd` (PR #136).
The later mail-only Main update leaves all 22 verified UI/browser source hashes
unchanged; its API checks were completed separately below.

The desktop player fits the viewport while Sensor controls scrolls separately.
Its heading stays visible; the stage, player actions, title and movement-key
footer retain their positions. **Action & reach** starts collapsed and groups
the required action, authored reach and shared-channel explanations without
hiding the controls or runtime feedback.

The editor's **Theme and scene** button has a border, paper surface, hover/focus
feedback and an expand/collapse indicator. Settings open immediately below it.
Their height follows the available palette space; the material list retains a
visible area. Short expanded control groups can scroll to search/categories.
Category labels and existing roving selection remain available in a horizontal
row. Main's PaperSelect controls and theme conversion callbacks are retained.

## Checks

All commands ran from the repository root with its pinned Node/Flutter wrappers.

| Command | Result |
| --- | --- |
| `VITEST_MAX_WORKERS=2 bash scripts/node-tool.sh npm run check` | Exit 0: 7 local-services checks, 1272 Web tests in 100 files, 55 API tests in 13 files and 81 contract tests. Resource/audio checks, lint, type checking and all builds passed with existing test timeouts. |
| `SENSOR_BROWSER_PORT=5293 SENSOR_EVIDENCE_DIRECTORY=/private/tmp/sensor-controls-latest-main-check bash scripts/node-tool.sh node apps/web/scripts/sensor-controls-browser-check.mjs` | Exit 0: eight input journeys and ten layout cases against the compiled Dart player. |
| `THEME_PANEL_EVIDENCE_DIRECTORY=/private/tmp/theme-panel-latest-main-check bash scripts/node-tool.sh node apps/web/scripts/theme-panel-browser-check.mjs` | Exit 0: six desktop layout/interaction cases and two narrow-screen guidance cases. |
| `bash scripts/node-tool.sh node --check apps/web/scripts/theme-panel-browser-check.mjs` | Exit 0 on the final checker. |
| `bash scripts/node-tool.sh npm exec --workspace @journalocracy/web -- eslint scripts/theme-panel-browser-check.mjs` | Exit 0 on the final checker, including Main's PaperSelect fixture adaptation. |
| `git diff --check` | Passed. |

After integrating `551ba977`, API lint, type checking, all **62 tests in 14 files**
and the build passed using `npm run lint/typecheck/test/build --workspace
@journalocracy/api` through `bash scripts/node-tool.sh`; the test command used
`VITEST_MAX_WORKERS=2`. [API check output](./api-main-check.txt) and
[API build output](./api-main-build.txt) retain the exact commands and results.

[Full paper-Main integration check log](./root-check.txt),
[Sensor journey results](./sensor-controls-results.json),
[Sensor scroll measurements](./sensor-scroll-measurements.json) and
[Theme panel results](./theme-panel/browser-results.json) contain the evidence.
[Source hashes](./verification-source.json) bind both browser runs to the final
implementation and actual compiled runtime. All recorded source hashes match
the final files; Theme hashes also match before and after its run. The checker
received only fixture/measurement corrections after the full repository check;
its final syntax and scoped lint were checked separately.
Archived console logs omit trailing whitespace only.

## Browser coverage and boundaries

Chromium **153.0.8010.12** and automated WebKit **26.6** ran both matrices.
Automated WebKit is not physical-device Safari acceptance. Both suites use
isolated loopback previews, fictional verified-owner account/draft transports
and actual application components. The Sensor suite uses the real compiled
Dart bridge. Physical phone sensors, production deployment and external account
or database services were not exercised.

Sensor cases cover 1280×720, 1024×768, 900×600, 1024×576 and 390×844. The
1024×576 case emulates available space at 125% zoom; native browser zoom was not
changed. Native wheel input, bottom overscroll and restoration retain fixed
player geometry and outer scroll positions. Panel restoration returns to zero,
disclosures have 14px interactive text, and Enter/Space generate zero jump
commands. Main's custom compass selector is also exercised without pausing the
player on Escape. Authored compass, held tilt, pulse/rhythm and transport
journeys retain their input, activation and stop assertions.

Theme cases cover 1280×720, 1024×576 and 900×600 in both browsers; at 899×600
the existing wider-screen guidance and inert editor are retained. Every desktop
panel starts **8px** below its button and retains **48px** of material-list space.
Native pointer and Enter/Space toggle the disclosure; settings and materials
scroll independently. All five categories are reached through native horizontal
wheel input and hit-tested pointer selection, then roving focus and Enter
activation. Keyboard measurements record the visible intersection and any
partial tab clipping separately from pointer hit-testing. Search and Theme/Scene
changes work with Main's PaperSelect. No page errors or outside-loopback requests
occurred.

The blank-map Theme fixture dismisses the visible first-level checklist before
measuring the ordinary editor. It still shows the expected missing-start/goal
authoring notices; no onboarding or saved-map behavior was changed. Failed
checker-development attempts remain in the temporary evidence directory and are
excluded from this passed acceptance record.

## Screenshots

| Sensor viewport | Chromium after wheel input | WebKit after wheel input |
| --- | --- | --- |
| 1280×720 | [Screenshot](./chromium-tilt-layout-scroll-1280x720.png) | [Screenshot](./webkit-tilt-layout-scroll-1280x720.png) |
| 1024×768 | [Screenshot](./chromium-tilt-layout-scroll-1024x768.png) | [Screenshot](./webkit-tilt-layout-scroll-1024x768.png) |
| 900×600 | [Screenshot](./chromium-tilt-layout-scroll-900x600.png) | [Screenshot](./webkit-tilt-layout-scroll-900x600.png) |
| 1024×576, 125% layout emulation | [Screenshot](./chromium-tilt-layout-scroll-1024x576-layout-125-percent.png) | [Screenshot](./webkit-tilt-layout-scroll-1024x576-layout-125-percent.png) |
| 390×844, stacked | [Screenshot](./chromium-tilt-layout-scroll-390x844-stacked.png) | [Screenshot](./webkit-tilt-layout-scroll-390x844-stacked.png) |

| Theme viewport | Chromium adjacent panel / scrolled controls | WebKit adjacent panel / scrolled controls |
| --- | --- | --- |
| 1280×720 | [Panel](./theme-panel/chromium-1280x720.png), [Scrolled](./theme-panel/chromium-1280x720-scrolled.png) | [Panel](./theme-panel/webkit-1280x720.png), [Scrolled](./theme-panel/webkit-1280x720-scrolled.png) |
| 1024×576 | [Panel](./theme-panel/chromium-1024x576.png), [Scrolled](./theme-panel/chromium-1024x576-scrolled.png) | [Panel](./theme-panel/webkit-1024x576.png), [Scrolled](./theme-panel/webkit-1024x576-scrolled.png) |
| 900×600 | [Panel](./theme-panel/chromium-900x600.png), [Scrolled](./theme-panel/chromium-900x600-scrolled.png) | [Panel](./theme-panel/webkit-900x600.png), [Scrolled](./theme-panel/webkit-900x600-scrolled.png) |
| 899×600 guidance | [Screenshot](./theme-panel/chromium-899x600-guidance.png) | [Screenshot](./theme-panel/webkit-899x600-guidance.png) |

## Integration choices for review

Main's paper dialog border, surface, shadow, header/footer and PaperSelect
behavior are preserved. Fixed flex sizing and overflow constraints are scoped
to the desktop playtest dialog because the updated common dialog stylesheet no
longer provides them. Its canvas resets the common narrow-screen minimum height
so the stage can fit its allotted row. The palette uses actual remaining height
instead of Main's additional 150px cap; its short-window spacing is retained.
These conflict-resolution choices need fresh independent team review before
merging. No gameplay, schema, lockfile or API behavior changed.

The records one directory above are explicitly historical Sensor-only evidence
on the earlier `11bf9199` base. They are not current-Main acceptance.
