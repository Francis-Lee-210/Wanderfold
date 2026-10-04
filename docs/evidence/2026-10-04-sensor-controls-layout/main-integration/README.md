# Workshop controls on current Main

Date: 4 October 2026 (Pacific/Auckland). Main target:
`1bd0071be54d57c771dd854560b4ee4c3cc9950e` (universal ferry/reach presentation, PR #141).
The final full repository check and both fresh browser matrices ran on the
implementation checkpoint `f11320d597d9e547374b7c0873ad7641c93ce29a`, after
integrating Main's paper presentation (PR #136), mail templates (PR #139) and
universal ferry/reach presentation (PR #141).
All 22 recorded UI/browser source hashes match the final implementation.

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
row. Keyboard navigation scrolls the focused tab completely into view before
manual activation. Main's PaperSelect controls and theme conversion callbacks
are retained.

## Checks

All commands ran from the repository root with its pinned Node/Flutter wrappers.

| Command | Result |
| --- | --- |
| `VITEST_MAX_WORKERS=2 bash scripts/node-tool.sh npm run check` | Final run exit 0: 7 local-services checks, 1310 Web tests in 101 files, 75 API tests in 15 files and 84 contract tests. Resource/audio checks, lint, type checking and all builds passed with existing test timeouts. |
| `VITEST_MAX_WORKERS=1 bash scripts/node-tool.sh npm run test --workspace @journalocracy/web -- src/editor/Workshop.test.tsx src/editor/WorkshopConnection.test.tsx src/learn/WorkshopGuide.test.tsx` | Exit 0: all 67 tests in three files passed with default timeouts after the initial loaded-host run described below. |
| `SENSOR_BROWSER_PORT=5293 SENSOR_EVIDENCE_DIRECTORY=/private/tmp/sensor-controls-transport-main-check bash scripts/node-tool.sh node apps/web/scripts/sensor-controls-browser-check.mjs` | Exit 0: eight input journeys and ten layout cases against the compiled Dart player. |
| `THEME_PANEL_EVIDENCE_DIRECTORY=/private/tmp/theme-panel-transport-main-check bash scripts/node-tool.sh node apps/web/scripts/theme-panel-browser-check.mjs` | Exit 0: six desktop layout/interaction cases and two narrow-screen guidance cases. |
| `bash scripts/node-tool.sh node --check apps/web/scripts/theme-panel-browser-check.mjs` | Exit 0 on the final checker. |
| `bash scripts/node-tool.sh npm exec --workspace @journalocracy/web -- eslint scripts/theme-panel-browser-check.mjs` | Exit 0 on the final checker, including Main's PaperSelect fixture adaptation. |
| `git diff --check` | Passed. |

On the earlier `551ba977` integration checkpoint, an initial check attempt ended
with six 5000ms Web test timeouts across
the three files above while the observed host load average was 108.62; the other
1266 Web tests, all API tests and contracts passed. The affected 67 tests then
passed separately with default timeouts, and the full repository command was
rerun successfully. The later `1bd0071` integration full check also passed with
default timeouts. No test assertions, timeouts or project configuration changed.
The [initial run](./root-check-load-timeouts.txt) and
[focused retry](./editor-tests-retry.txt) retain the results.

The earlier mail-Main API-only supplement also passed lint, type checking,
62 tests in 14 files and the build. Its [check output](./api-main-check.txt) and
[build output](./api-main-build.txt) are retained; the final full check now
includes its expanded 75-test API suite.

[Final full repository check log](./root-check.txt),
[Sensor journey results](./sensor-controls-results.json),
[Sensor scroll measurements](./sensor-scroll-measurements.json) and
[Theme panel results](./theme-panel/browser-results.json) contain the evidence.
[Source hashes](./verification-source.json) bind both browser runs to the final
implementation and actual compiled runtime. All recorded source hashes match
the final files; Theme hashes also match before and after its run. Both browser
runs followed the successful full check and build with production sources frozen.
All 24 screenshots referenced recursively by the passed reports are archived.
The additional [Main inputs before](./upstream-inputs-before.json) and
[after](./upstream-inputs-after.json) snapshots match exactly: 12 capability/render
sources, three compiled contracts/runtime files and seven Web art manifests or
ferry atlases. They bind the UI runs to the latest Main rendering inputs.
Archived console logs omit trailing whitespace only.

[Independent Standards and Spec review](./code-review.md) found no actionable
issues on the fixed latest-Main-to-evidence range, including the fresh reports
and extended input hashes. Codex review does not replace teammate approval.

## Browser coverage and boundaries

Chromium **153.0.8010.12** and automated WebKit **26.6** ran both matrices.
Automated WebKit is not physical-device Safari acceptance. Both suites use
isolated loopback previews, fictional verified-owner account/draft transports
and actual application components. The Sensor suite uses the real compiled
Dart bridge. Physical phone sensors, production deployment and external account
or database services were not exercised.

The dedicated Sensor fixtures are Paper Theatre version 1. These UI regressions
do not establish every theme's Ferry V2 or reach-art acceptance. That upstream
scope is documented in the [ferry/reach verification](../../2026-10-04-universal-transports-reach-art/README.md).
An independent read-only audit matched that record's 21 Flutter source hashes
and eight art hashes to the current bytes; the native captures are reused,
not newly performed by this UI integration. No mobile source change is introduced
relative to the current Main baseline.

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
activation. All **30** focused-tab measurements assert full containment in the
category row and controls viewport, a visible keyboard focus style and precise
Enter selection. No partial-label diagnostic screenshots were generated.
Search and Theme/Scene changes work with Main's PaperSelect. No page errors or
outside-loopback requests occurred.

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
