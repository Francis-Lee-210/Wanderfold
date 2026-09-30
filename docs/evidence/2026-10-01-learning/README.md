# Contextual learning verification — 1 October 2026

W04 / [Issue #69](https://github.com/UOA-CS734-S2-2026/project-implementation-journalocracy/issues/69).
This branch integrates the reviewed W01/W03 account route before adding guides.
All UI copy is English. Learn is public and makes no account/API request.

## Automated checks

Pinned Node 24.20.0/npm 11.19.0 and Flutter 3.47.2:
- `npm run check`: passed, Web 257, API 8 and Contracts 47 tests, lint/typecheck,
  shared Dart runtime generation and production builds. This ran before the
  additional Safari body-focus regression was added.
- `npm run test --workspace @journalocracy/web -- src/learn`: 13 passed after
  the Escape/opener fixes; Web lint passed.
- `node --test apps/web/scripts/issue50-*.check.mjs`: 13 passed.
- `node apps/web/scripts/issue50-performance.mjs`: all six Chromium samples
  completed. Response observations include automation overhead; no numerical
  performance threshold is asserted.
- `node apps/web/scripts/issue50-browser-journey.mjs`: both Chromium and WebKit
  passed against the isolated local test database, including runtime-blocked
  failure checks, real account draft persistence, compiled desktop play, synthetic
  phone protocol results, independent moderator review and fixed public identity.
  This is protocol evidence, not physical-phone sensor acceptance.

## Actual guide journeys

`node apps/web/scripts/learn-browser-check.mjs` runs Chromium and WebKit at
1440 px and touch-enabled 390 px. See [raw results](browser-results.json) for
browser versions, source hashes, exact retention comparisons and bridge commands.
Its owner transport is a fictional verified-account fixture. It does not claim
real authentication or persistence; those are covered by the separate account
and Issue 50 journeys. The play session executes the compiled Dart runtime.

The check exercises all three categories, search, stable chapter links/reload,
shared sprite illustrations, hover/focus hints, keyboard/touch help and an optional
checklist. It compares exported map bytes, pending size fields, selection, canvas
identity, camera and both Undo/Redo branches before/after help. Opening runtime
help cancels isolated inspection, pauses, disables equivalent inputs and releases
held keys. Closing help leaves the run paused until explicit Resume.

Browser verification exposed and fixed Safari pointer-focus/Escape behavior.
Capture handles Escape even when Safari focuses BODY, while closing restores the
opener. Tooltip text now wraps instead of inheriting the header's nowrap rule.
Both editor pages fit 1440 px without horizontal overflow.

![Contextual editor guide](chromium-editor-guide.png)
![Help pauses the actual run](webkit-paused-playtest-guide.png)
![Touch Learn page](webkit-learn-mobile.png)

## Jump measurements

`node apps/web/scripts/measure-jump.mjs` records the actual shared Dart runtime
in [jump-measurements.json](jump-measurements.json). Flat ground, 32 px tiles,
1/120 s steps, no mechanisms, no initial horizontal velocity, rightward movement
from takeoff to a same-height landing:
- Held jump: 94.08 px rise / 115.92 px travel (2.94 / 3.62 tiles).
- Released after one step: 22.04 px / 45.52 px (0.69 / 1.42 tiles).

These are reproducible examples without run-up, not maximum running reach.
Guide copy states the conditions and the need for headroom/landing margins.

## Scope

W05–W08 update their chapters when those controls are integrated. External mail
(W02) is deferred by the owner. Deployment, physical sensors, nonauthor review
and merge are separate acceptance gates. The runtime asset and existing
third-party art retain their established repository provenance.
