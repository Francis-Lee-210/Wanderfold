# Workshop controls on current Main

Date: 4 October 2026 (Pacific/Auckland). Main target:
`9e450a3b9f9f095913c1b291a4d2d18e25ae2a48` (account avatars, PR #143).
The successful full repository check and both browser matrices ran on the
implementation checkpoint `f11320d597d9e547374b7c0873ad7641c93ce29a`, after
integrating Main's paper presentation (PR #136), mail templates (PR #139) and
universal ferry/reach presentation (PR #141), on the `1bd0071` base.
The final avatar-Main update is integrated at `8dfe2c940c04fc81c8663a008bd9fd2511570cb1`.
All 17 Sensor report sources and nine of ten Theme report sources still match.
Only Theme's recorded `App.tsx` changed, in the upstream account callback;
the button, panel, category navigation and styles are unchanged. The supplement
below records this compatibility audit, rather than claiming fresh whole-head
browser acceptance.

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
| `VITEST_MAX_WORKERS=2 bash scripts/node-tool.sh npm run check` | On the `1bd0071` UI-verification base, exit 0: 7 local-services checks, 1310 Web tests in 101 files, 75 API tests in 15 files and 84 contract tests. Resource/audio checks, lint, type checking and all builds passed with existing test timeouts. |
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

[Successful `1bd0071` repository check log](./root-check.txt),
[Sensor journey results](./sensor-controls-results.json),
[Sensor scroll measurements](./sensor-scroll-measurements.json) and
[Theme panel results](./theme-panel/browser-results.json) contain the evidence.
[Source hashes](./verification-source.json) bind both browser runs to their
recorded implementation and actual compiled runtime. Theme hashes match before
and after its run; the final App callback difference is recorded separately. Both browser
runs followed the successful full check and build with production sources frozen
on the `1bd0071` verification base.
All 24 screenshots referenced recursively by the passed reports are archived.
The additional [Main inputs before](./upstream-inputs-before.json) and
[after](./upstream-inputs-after.json) snapshots match exactly: 12 capability/render
sources, three compiled contracts/runtime files and seven Web art manifests or
ferry atlases. Their recorded bytes also match the final avatar-Main integration.
Archived console logs omit trailing whitespace only.

[Independent Standards and Spec review](./code-review.md) found no actionable
issues on the final pinned Main-to-evidence range, including the compatibility
supplement and its explicit verification gaps. Codex review does not replace
teammate approval.

## Final account-Main supplement

The final `9e450a3` local full-check attempt passed assets, audio, lint, types,
seven local-service checks, 75 API tests and 86 contract tests. Web passed 1312
tests and exceeded the unchanged 5000ms limit in five tests across four files;
there were no assertion failures. Host load averaged 45.04/41.96/34.85 when
inspected. The full command exited 1 and did not reach its build step. See the
[complete attempt](./avatar-main-check.txt).

Only the relevant WorkshopConnection and WorkshopGuide files were retried with
one worker and default timeouts: all five tests passed in two files. The remaining
LearnPage and CommunityDiscovery timeout cases were not repeated. The affected
Web app was then built successfully, including the actual Dart runtime, whose
hash remains unchanged. No tests or timeout settings were edited.

| Focused command | Result |
| --- | --- |
| `VITEST_MAX_WORKERS=1 bash scripts/node-tool.sh npm run test --workspace @journalocracy/web -- src/editor/WorkshopConnection.test.tsx src/learn/WorkshopGuide.test.tsx` | Exit 0; [five tests, two files](./avatar-editor-retry.txt). |
| `bash scripts/node-tool.sh npm run build --workspace @journalocracy/web` | Exit 0; [Web and compiled runtime build](./avatar-web-build.txt). |

The [final Main input snapshot](./avatar-main-inputs.json) records 19 render,
capability, account and header sources, four compiled files and seven art files.
The [verification manifest](./verification-source.json) keeps the original
browser hashes and separately records the current App hash and compatibility
audit. App changes only the session broadcast reason and avatar callback;
account ID still determines identity. ProjectEditor only passes the avatar into
PublicationPanel, and missing fixture avatar IDs default to `app-icon`. Avatar
styles do not affect the palette, canvas or dialog. No additional whole browser
matrix was run after these unchanged UI paths were established. The fixtures
do not establish avatar saving or cross-tab real-account acceptance.

Final exact-head PR CI remains a separate requirement before merging.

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
These integration choices need fresh independent team review before merging.
The final avatar-Main update conflicted only in `apps/web/README.md`; both the
Sensor/Theme checker instructions and upstream Account avatars section were
retained. The responsible teammate must confirm this resolution during review.
No gameplay, schema, lockfile or API behavior changed relative to current Main.

The records one directory above are explicitly historical Sensor-only evidence
on the earlier `11bf9199` base. They are not current-Main acceptance.
