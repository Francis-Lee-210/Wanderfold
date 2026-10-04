# Contextual desktop controls acceptance

Final result: **6/6 journeys passed**, Chromium and WebKit, at 1440 × 1000.
The [machine report](browser-results.json) records executed source/runtime hashes,
28 screenshots with hashes, and 10 computed text-contrast samples.

## Isolation and evidence boundary

- The harness starts a temporary Vite frontend on `127.0.0.1:5197` and closes it.
- Every `127.0.0.1:3008` API request is intercepted by an in-memory, verified-owner
  transport fixture. No API server or database is started or contacted.
- Requests outside that frontend and fixture API fail the suite. The run only
  makes GET/OPTIONS API requests; it never saves a draft and never opens `5173`.
- The runtime observer forwards the original compiled Dart factory and invocation
  bytes. It records replies without replacing commands, physics, state, or clocks.
- Input uses real browser pointer/keyboard actions. The specifically recorded
  lifecycle exceptions are a Stop all DOM click preserving a pointer hold, a Pause
  DOM click preserving a keyboard hold, and a synthetic window-blur event.
- These are desktop equivalent-control checks. Native phone sensors, window
  switching, QR/PIN, account-service integration, and production release are
  outside this fixture suite.

## Fixtures and coverage

[Fixture source](../../../../apps/web/scripts/desktop-controls-fixture.mjs) produces
three independently validated playable documents with the same seven sources:
tiltX, tiltY, stability, heading, motionPulse, relativeRotation, and audioLevel.
The [authored documents](authored-fixtures.json) preserve exact map content.

| Journey | Verified behavior |
| --- | --- |
| overview | Editor selection seeds focus; Nearby opens only nearby groups; distant groups remain mounted; Pin/unpin, focus switching, and Show all are presentation only; six sources run together; source identity/order survives pointer hold and keyboard focus across a shore boundary; pulse click sends exactly one command; Enter and Space each send one; Pin survives pending reprioritization; Stop all survives late release; pause/blur/resume stay neutral; close returns focus to closed Play summary. |
| moving | Real player boards a V2 rail, moves with its deck, and remains eligible within its authoritative moving Marked shore; the shore moves; track feedback and receiving count follow runtime replies; stop resets receiving count. |
| wind | Player starts inside a V2 wind; selected ownership, upward 70% feedback, neutral feedback, parallel heading input, and global targeted stop follow runtime replies. Maximum physical force is deliberately zero so directional-feedback checks keep the player in the field. |

All three journeys reject runtime errors and invalid pulse `value` fields. Each
closes the player and verifies there are no subsequent frame commands.

## Layout and readability

For the seven-source overview fixture, the measured channel area is **1759 px**
with Nearby first, versus **4507 px** in Chromium and **4503 px** in WebKit with
Show all. This reduces channel scroll height by about **61%**. The complete
sidebar also includes the focus chooser, wind ownership, and global status area.

Pinned text has **9.79:1** contrast, including hover. Held tilt, moving-platform,
and wind buttons have **6.33:1** contrast in both engines. The harness requires
at least 4.5:1 for each sample. Representative screenshots were visually inspected.

- [Nearby groups, Chromium](chromium-overview-nearby-collapsed-groups.png)
- [Pinned control, Chromium](chromium-overview-pinned.png)
- [Initial editor focus, WebKit](webkit-overview-initial-editor-focus.png)
- [Held moving platform, WebKit](webkit-moving-carried-and-receiving.png)
- [Track feedback, WebKit](webkit-moving-track-feedback.png)
- [Wind feedback, WebKit](webkit-wind-wind-feedback.png)

## Browser-discovered fixes

WebKit's compatibility `mousedown` moved focus from a button to the controls
aside. Clearing the ordering lock at `pointerup` then reprioritized sources before
`click`, losing a motion pulse. Source buttons now cancel the primary pointerdown
default action and take focus without scrolling. Pulse input remains a click
action. The same protection covers Pin/expand headers without prematurely opening
collapsed bodies. Pointer cancellation and secondary pointer actions have focused
component regressions.

Screenshot inspection also found global pressed-button styles overriding Pinned
text and held-button hover colors. Explicit sensor pressed/hover colors fix both.

Earlier diagnostic runs included the reproduced WebKit failure and a resource
contention attempt where navigation/worker startup timed out. The final report and
raw captures represent the successful rerun after these fixes.

## Commands and checks

Prerequisites: contracts and the desktop runtime were built by the coordinating
task before this script ran. The new independent package entry has no rebuild hook.

Actual browser command from repository root:

```sh
bash scripts/node-tool.sh node apps/web/scripts/desktop-controls-browser-check.mjs
```

Equivalent package entry:

```sh
bash scripts/node-tool.sh npm run test:desktop-controls-browser --workspace @journalocracy/web
```

Focused checks from `apps/web`:

```sh
bash ../../scripts/node-tool.sh ../../node_modules/.bin/vitest run src/desktop-playtest/SensorControls.test.tsx src/desktop-playtest/sensor-feedback.test.ts src/desktop-playtest/DesktopPlaytest.test.tsx src/desktop-playtest/TransportControls.test.tsx src/desktop-playtest/session.test.ts --reporter=dot --maxWorkers=1
bash ../../scripts/node-tool.sh ../../node_modules/.bin/eslint scripts/desktop-controls-browser-check.mjs scripts/desktop-controls-fixture.mjs src/desktop-playtest/SensorControls.tsx src/desktop-playtest/SensorControls.test.tsx
bash ../../scripts/node-tool.sh ../../node_modules/.bin/tsc -b --pretty false
bash ../../scripts/node-tool.sh node --check scripts/desktop-controls-browser-check.mjs
```

Results: **81/81** focused tests passed; ESLint, typecheck, and syntax check passed.
Earlier launcher/learner integration checks passed **27/27**. The full repository
matrix is recorded by the coordinating task, separately from this focused suite.

`*-raw.json` contains exact authored input, account fixture requests, runtime
commands/replies, DOM event order, and marked milestones. `commands.txt` and
`browser-results.json` identify the final browser invocation and run boundary.
