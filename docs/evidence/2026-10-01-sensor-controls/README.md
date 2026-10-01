# Direct sensor controls and combined authoring acceptance

Issue #73 / W08 completes the approved authoring plan's browser controls.
**Sensor controls** is the ordinary live panel; the first slider, compass
direction, held tilt or pulse starts input. Each same-source responder shows
its authored location, required action and actual runtime feedback. Optional
isolated inspection is under **Advanced tools → Inspect mechanism**.

## Verified implementation

- Compass angle 0–359°, correctly arranged dial and named cardinal directions.
  Tilt X/Y supports pointer, Enter and Space holds, precise values and neutral
  release. Pulse controls start in one action and Stop omits unsupported values.
- Shared source/binding targets remain visible with individual reach/feedback.
  Track position, signed wind strength, hold progress and actual bridge
  materialization are distinct. A linked enabled flag is never calibration;
  a prism can be calibrated while unfolding, or a charged bridge still need
  body clearance before it becomes available.
- Stop all centres the aboard transport owner before disabling its input.
  Keeping that owner prevents automatic re-enabling on the next Dart tick.
  Late keyup, blur, pause and unmount cannot restart a stopped held input.
  Aboard feedback distinguishes neutral, stopped input and departure readiness.
- Help cancels unconfirmed inspection, pauses and releases keys/input. Closing
  returns focus and keeps the run paused until explicit Resume. Stable status
  heights prevent a pointer Help target moving when blur stops held tilt;
  this fixes the reproduced 16.5 px displacement before mouseup.

## Commands and results

The existing pinned Node 24.20.0/npm 11.19.0 and Flutter 3.47.2/Dart 3.13.2 were
used in the original team checkout. Select those existing runtimes with
`SWAYBOUND_NODE_BIN` and `SWAYBOUND_FLUTTER_SDK`; setup follows the Web README.
The ignored local environment supplies isolated PostgreSQL on 55438.

| Command from the repository root | Actual result |
| --- | --- |
| `bash scripts/node-tool.sh npm run check` | Web **316**, API **8**, Contracts **58** passed; generated assets/catalogue, lint/typecheck, production builds and actual shared Dart desktop compilation passed. |
| `PORT=3000 BETTER_AUTH_URL=http://127.0.0.1:3000 bash scripts/node-tool.sh npm run test:integration --workspace @journalocracy/api` | **72/72** real PostgreSQL/API tests passed, including ownership, named versions/concurrency/restore, larger maps and fixed phone/public history after boundary rebase. This injects requests without binding port 3000. |
| `bash scripts/node-tool.sh node apps/web/scripts/sensor-controls-browser-check.mjs` | All **8/8** cases passed: compass, tilt, pulse and transport in Chromium and WebKit. |
| `bash scripts/node-tool.sh node apps/web/desktop-runtime/bridge-smoke.mjs` | **21 maps**, **19 mechanism stations**, **2 live vehicles**, movement, lifecycle/error boundaries, compiled cavern and four bounded alpine snapshots passed. |
| `bash scripts/node-tool.sh node apps/web/scripts/learn-browser-check.mjs` | Both engines passed public desktop/390 px touch Learn, search/deep links, no API requests, editor state retention and compiled-runtime Help lifecycle. |
| `bash scripts/node-tool.sh node apps/web/scripts/saved-versions-browser-check.mjs` | Both engines passed real account/API/database V1/V2 captures, fixed preview/play, cancel/restore, named unsaved backup, independent duplicate and incomplete-map feedback. |
| `bash scripts/node-tool.sh node apps/web/scripts/issue50-browser-journey.mjs` | Both engines passed blocked-runtime rejection, real fictional signup/local verification, author/save, rendered play, fixed snapshot with synthetic client report, separate fictional moderator review and unchanged public version. |

The four changed browser scripts also passed the recommended JavaScript ESLint
configuration with zero errors/warnings; all four authored sensor fixtures are
playable-schema valid. [Check logs](root-check.log), [database tests](api-integration.log),
[bridge observations](compiled-bridge.log) and [script validation](script-validation.log)
retain the actual results.
Published logs only trim trailing whitespace; screenshots and compressed JSON
traces preserve the original bytes.

For combined reruns, `LEARN_EVIDENCE_DIRECTORY`,
`SAVED_VERSIONS_EVIDENCE_DIRECTORY` and `ISSUE50_EVIDENCE_DIRECTORY` selected
temporary evidence directories, preserving the earlier package records.
Learn, Saved Versions and Issue 50 passed before the final sensor status
layout/text corrections; the final full checks and eight-case matrix verify
those corrections. Contracts, API and shared Dart runtime source stayed exact.
[Learn results](combined-learn-results.json), [saved-version results](combined-saved-versions-results.json)
and the corresponding `combined-*.log` files identify these separate runs.

## Browser evidence and boundaries

[Browser results](browser-results.json) record source hashes, runtime SHA-256,
commands and milestones for all eight cases. [Verification source](verification-source.json)
identifies the tested working-tree bytes before committing documentation.
[Runtime observations](runtime-observations.json) show key runtime fields at
every milestone and explicit command; `*-raw.json.gz` preserve the full unmodified JSON
traces, with uncompressed hashes in that index. For example, from this evidence
directory: `gzip -dc webkit-transport-raw.json.gz`.

The sensor harness starts strict loopback Vite on 5193 and intercepts a
fictional verified-owner API transport at 3008 without an API listener. Its
wrapper forwards the original compiled Dart factory and command/response
bytes; no physics, clock, readiness or state is replaced. The separate real
API and saved-version/Issue 50 runs provide persistence/auth evidence.

Observed cases include:

- E focuses the existing live panel without pausing; compass dial/angle and
  four directions start input, show hold progress and complete the bridge.
- Tilt starts from a hold, releases to neutral, cancels/blur-stops, leaves
  held movement intact and consumes its own Space without jumping. Help opens
  by an actual pointer click while tilt/movement keys are held, releases them
  and prevents restart/resume shortcuts until explicit Resume.
- Rhythm receives two real beats; a fresh motion pulse resets both shared
  targets' real cooldowns. Restart stops input; all pulse Stop commands are
  accepted by the production bridge without an unsupported `value` field.
- Actual boarding is held outside its real 180 ms neutral gate by a DOM Enter
  event on the rendered aboard button. Releasing permits departure; pointer
  hold moves the ferry and release centres it. After Stop all, **68 Chromium**
  and **77 WebKit** real advance responses keep input disabled across held-key
  release; no new enable command is sent.

Pointer cancellation, window blur and the short boarding capture use explicitly
recorded synthetic DOM lifecycle events. Actual keyboard/pointer/browser
rendering and compiled responses are verified; OS hardware event delivery and
physical phone sensing remain separate acceptance. External inbox receipt is
deferred as W02. Independent nonauthor team PR approval and merge remain open.

![Direct compass](chromium-compass-direct-compass-outside-reach.png)
![Held tilt](webkit-tilt-first-hold-starts-input.png)
![Rhythm feedback](chromium-pulse-pulse-and-rhythm-feedback.png)
![Help pauses the held run](webkit-tilt-help-paused-and-released.png)
![Actual aboard neutral gate](webkit-transport-actual-neutral-wait.png)
![Aboard input stays stopped](webkit-transport-actual-transport-stopped.png)
![Fixed saved version uses the integrated player](combined-webkit-fixed-v1-play-here.png)
