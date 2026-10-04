# Sensor controls simplification and independent scrolling

Date: 2026-10-04 (Pacific/Auckland).

The combined Sensor controls and Theme/Scene changes are integrated with Main
`1bd0071be54d57c771dd854560b4ee4c3cc9950e`. See the
[current integration evidence](./main-integration/README.md) for source hashes,
browser acceptance, responsive screenshots and check results for that base.

The records below preserve the earlier Sensor-only verification on base
`11bf9199dc576a0704541db372fa9bf223391fba`; their test counts and screenshots
are historical and do not establish the combined PR's current acceptance.

The desktop player previously grew with the controls, allowing the dialog and
stage to move when a long panel was scrolled. The dialog now fits the viewport;
only the Sensor controls panel scrolls. Its heading stays visible while the
stage, player actions, dialog title and movement-key footer keep their positions.
At narrow widths, the panel occupies a separate scrollable row below the stage.

Object names, live feedback, progress and controls remain visible. Required
actions, authored reach and shared-channel explanations are grouped in a
collapsed **Action & reach** disclosure. Enter and Space operate that disclosure
without sending jump input to the player. Repeated introductory text was removed.

## Historical Sensor verification

All commands ran from the repository root using its Node wrapper.

| Command | Result |
| --- | --- |
| `bash scripts/node-tool.sh npm run test --workspace @journalocracy/web -- src/desktop-playtest/SensorControls.test.tsx src/desktop-playtest/DesktopPlaytest.test.tsx --maxWorkers=4` | 34 tests passed in two files. |
| `bash scripts/node-tool.sh npm run lint --workspace @journalocracy/web` | Passed. |
| `VITEST_MAX_WORKERS=2 bash scripts/node-tool.sh npm run check` | Passed: 7 local-services checks, 774 web tests, 29 API tests and 76 contract tests; asset checks, lint, type checking and all builds passed. |
| `HELP_BUTTON_EVIDENCE_DIRECTORY=/private/tmp/sensor-controls-help-check bash scripts/node-tool.sh node apps/web/scripts/help-buttons-browser-check.mjs` | Chromium and WebKit passed 213 geometry checks and 46 interactions each. |
| `SENSOR_BROWSER_PORT=5293 SENSOR_EVIDENCE_DIRECTORY=/private/tmp/sensor-controls-layout-check bash scripts/node-tool.sh node apps/web/scripts/sensor-controls-browser-check.mjs` | All eight Chromium/WebKit input journeys and ten layout cases passed against the compiled Dart player. |
| `bash scripts/node-tool.sh node --check apps/web/scripts/sensor-controls-browser-check.mjs` | Passed. |
| `bash scripts/node-tool.sh node --check apps/web/scripts/sensor-fixtures.mjs` | Passed. |
| `git diff --check` | Passed. |

[Full repository check log](./root-check.txt) and
[help-button browser measurements](./help-button-results.json) preserve the
verification output. The browser journeys use an isolated loopback preview and
fictional account/API fixtures with the actual compiled Dart player.

The [sensor browser report](./sensor-controls-results.json) records panel scroll
positions and fixed element geometry before scrolling, after real wheel input,
at the bottom, after overscroll and after restoration. Both browsers passed at
1280 × 720, 1024 × 768, 900 × 600, 1024 × 576 and 390 × 844. The 1024 × 576 case
emulates the available layout area at 125% zoom; it does not change native
browser zoom. Enter and Space opened and closed the details with zero jump
commands, and the panel introduced no horizontal overflow.

[Source hashes](./verification-source.json) identify the verified working-tree
implementation, browser scripts and compiled runtime. The saved report is the
original run output; its temporary screenshot paths correspond to the archived
copies linked below.

The historical authored-shore and aboard fixtures explicitly retain definition
version 1. Their setup uses the rendered editor's Undo action to reverse its
automatic moving-mechanism upgrade before opening the player. Pointer targets
are scrolled below the sticky heading and checked for occlusion. Disclosure
inspection occurs after the deliberate boarding hold is released, preserving
the real blur-to-stop behavior. Scroll restoration waits for native `scrollend`
so Chromium's bottom overscroll gesture cannot move the restored panel.

## Historical Sensor screenshots

| Viewport | Chromium after scrolling | WebKit after scrolling |
| --- | --- | --- |
| 1280 × 720 | [Screenshot](./chromium-tilt-layout-scroll-1280x720.png) | [Screenshot](./webkit-tilt-layout-scroll-1280x720.png) |
| 1024 × 768 | [Screenshot](./chromium-tilt-layout-scroll-1024x768.png) | [Screenshot](./webkit-tilt-layout-scroll-1024x768.png) |
| 900 × 600 | [Screenshot](./chromium-tilt-layout-scroll-900x600.png) | [Screenshot](./webkit-tilt-layout-scroll-900x600.png) |
| 1024 × 576, 125% layout emulation | [Screenshot](./chromium-tilt-layout-scroll-1024x576-layout-125-percent.png) | [Screenshot](./webkit-tilt-layout-scroll-1024x576-layout-125-percent.png) |
| 390 × 844, stacked | [Screenshot](./chromium-tilt-layout-scroll-390x844-stacked.png) | [Screenshot](./webkit-tilt-layout-scroll-390x844-stacked.png) |

Additional help checks: [Chromium, 1280 × 720](./chromium-sensor-controls-1280x720.png)
and [WebKit, 900 × 600](./webkit-sensor-controls-900x600.png).
