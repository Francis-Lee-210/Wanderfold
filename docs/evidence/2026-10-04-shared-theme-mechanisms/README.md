# Shared theme mechanisms — 4 October 2026

Implementation branch: `codex/shared-theme-mechanisms`, based on latest `main`
`839bb57e6d51c95a8d8fd1787f7fd5c0fb2d8e87`. A subsequent fetch confirmed that
the same remote head included the teammate's fixes. This is local implementation
and verification; no production rollout or physical completion is recorded.
Implementation commit: `3025b28485ba6f81b7535101caa879215c970d2f`.

## Delivered scope

All eight Glowworm, Alpine and Round Door scenes offer gate, railPlatform,
windField, stabilityBridge, resonanceSwitch and rhythmLock. Their authoring
unions are 21, 20 and 16; Round Door reuses its existing gate. Rail/wind accept
V1/V2 and the other four V1; current placement defaults remain unchanged.
TypeScript/API and Flutter explicitly review the same execution combinations.

Web and Flutter each share a six-kind themed painter, using authoritative
mechanism state and the current rail position. Editor placement/selection,
desktop play and transactional phone station previews use the same theme roles.
Alpine ordinary paths avoid the six Paper fallbacks. Official story entry points
retain their own painters. Cave functional feedback paints after its darkness;
detached activation marks cull independently of device bodies. V1 held wind
continues displaying its actual force after capture ends. Desktop play remains
visible when scrolling through the four sensor channels.

Existing formats, HTTP routes, pack IDs, parameters, sensor families and
historical fixture hashes are unchanged. Resonance uses gentle motion;
rhythm uses microphone onsets. Clients without these combinations fail closed.

## Art provenance and export

Three original native RGBA atlases were generated with built-in
`image_gen.imagegen`. Source images were exported without pixel editing.
Each pack includes an exact prompt, source hashes, references and named crops:

- [Glowworm production](../../../art/glowworm-cavern/production/README.md)
- [Alpine production](../../../art/alpine-ascent/production/README.md)
- [Round Door production](../../../art/round-door-journey/production/README.md)

Each new master is 1536×1024 (6 MiB decoded), marked `deferred: true` and loaded
only for required raster roles. Wind is procedural; Round Door gate uses its
old atlas. All existing source file metadata and sprite rectangles remain
identical, including all 45 prior Round Door measurements. Its measurement
script now resolves relocated reference files by their recorded hashes.
All 26 new crop boundaries and pixels outside named crops have maximum alpha
1/255; blurred RGB in transparent image previews cannot form opaque rectangles.
Web/Mobile exports byte-match their native masters.

## Shared playable fixture

The additive [eight-scene fixture](../../../packages/contracts/fixtures/v2/theme-shared-mechanisms.json)
contains all six mechanisms and the original four input families. Its flat
route places the shake stone at x4, rail at x6, timed bridge at x12, gate at x16,
rhythm lock at x19 and wind at x20. Shake toggles the gate; rhythm enables wind.
The two signals have independently observable results. A held false `gate.open`
would otherwise overwrite a shake toggle on the next fixed tick. The editor
browser checks separately exercise both supported gate connection ports.

The API checks save this document as a fixed version, resolve independent PIN
and QR-token capabilities, accept protocol-fixture receipts, submit/review a
public version, create a separate public result grant, modify the subsequent
draft, and verify the saved/public hashes and owner-only receipts remain fixed.
The HTTP test uses disposable fictional accounts in `127.0.0.1/swaybound_test`
and cleans them up. Its completion receipts and moderator decisions are
synthetic protocol checks, not human gameplay or review.

## Automated verification

Commands run from the repository root unless noted:

| Command | Recorded result |
| --- | --- |
| `bash scripts/node-tool.sh npm run check` | Passed: Web 924, API unit 44, contracts 77, local services 7; art, lint, typecheck and builds also passed |
| `bash scripts/node-tool.sh node --env-file=.env.local docs/evidence/2026-10-04-deployment-integration/checks/db-runner.mjs run test:integration --workspace @journalocracy/api` | 105 integration tests; dedicated test DB |
| `bash scripts/node-tool.sh npm run test:desktop-playtest --workspace @journalocracy/web` | 51 Dart checks plus compiled JavaScript bridge: 15 bundled V2 maps, 4 retained fixtures, stations, live platforms and lifecycle |
| `bash scripts/flutter-tool.sh analyze --no-pub` | No issues; final tool output reported 2.0 seconds |
| `bash scripts/flutter-tool.sh test --no-pub` | 1200 passed, 3 skipped, 2m06s on final production source |
| `bash scripts/flutter-tool.sh test --no-pub test/playtests/theme_runtime_test.dart test/playtests/wind_runtime_test.dart test/playtests/moving_runtime_test.dart` | 6 passed after final fixture refinement |
| `bash scripts/flutter-tool.sh test --no-pub test/gameplay/shared_theme_mechanisms_test.dart` | 21 rendered-state and station widget checks passed |
| `.cache/toolchains/flutter/bin/cache/dart-sdk/bin/dart --packages=apps/mobile/.dart_tool/package_config.json apps/web/desktop-runtime/engine_test.dart` | 51 passed after final fixture refinement; same production engine used by the compiled desktop bridge |
| Three `scripts/*/build-art.mjs --check` commands and Round Door `measure-art.py --check` | Passed; prior crops/file metadata/measurements unchanged |
| `bash scripts/flutter-tool.sh build ios --profile --no-codesign --no-pub --dart-define=SWAYBOUND_API_ORIGIN=https://wanderfold.app` | Full iOS candidate built, including matching assets; signing/install/playthrough not performed |

Captured command logs, source identity and exact commands are in
[checks/verification.json](checks/verification.json). Shared Web painter,
loader, editor and desktop tests are included in the full Web suite; the
focused run also passed 202 checks in eight files. The Mobile full suite
includes all 33 native station routing/lifecycle checks. It ran on the final
production code; subsequent fixture refinement changed only the additive
test document and its assertions, then the six Mobile fixture tests and all
51 direct desktop Dart checks were rerun.
Log formatting converts progress carriage returns to lines, removes trailing
whitespace and retains one final newline. Original command-output digests
are retained alongside the normalized log hashes; command content and results
are unchanged.
The three Flutter skips are the web-only touch alternative, opt-in campus
evidence export, and opt-in private progress diagnostics. None is a failed
shared-mechanism test. Analyzer output was recorded from its tool result;
it was not redirected to a raw log.

Browser reproduction:

```sh
THEME_AUTHORING_EVIDENCE_DIRECTORY="$PWD/docs/evidence/2026-10-04-shared-theme-mechanisms/browser" \
  bash scripts/node-tool.sh node apps/web/scripts/theme-authoring-browser-check.mjs
```

Final result: **36/36 scenarios passed**, with 62 screenshots retained. All
39 monitored source hashes matched before and after the run. The served
source corresponds to implementation commit `3025b28485ba6f81b7535101caa879215c970d2f`.

Run after builds finish: rebuilding the linked contracts while Vite is serving
can trigger a full reload and reset the observation-only browser probe.
The [browser report](browser/browser-results.json) records source hashes before
and after, exported document hashes, per-component UI operations and actual
compiled Dart state. Account/API transport is an isolated in-memory fixture;
only loopback Vite and intercepted fixture API traffic is allowed. All eight
scenes cover searching, placing, dragging, parameter edits, copying/pasting,
undo, typed wiring, exact import/export, loaded raster draws and a real
equivalent gentle-motion response. Historical import/conversion/adoption checks
remain part of the same suite. Chromium and WebKit screenshots are retained.

Representative reviewed screenshots:

- [Cavern desktop play](browser/chromium-shared-glowworm-cave-desktop.png)
- [Snowline desktop play](browser/chromium-shared-alpine-snow-desktop.png)
- [Upper-mountain desktop play](browser/webkit-shared-alpine-storm-desktop.png)
- [Volcanic desktop play](browser/webkit-shared-round-door-volcanic-desktop.png)

HTTP reproduction (dedicated test DB only):

```sh
SWAYBOUND_THEME_CHAIN_EVIDENCE_PATH=docs/evidence/2026-10-04-shared-theme-mechanisms/theme-http-results.json \
  MAIL_TRANSPORT=capture bash scripts/node-tool.sh node --env-file=.env.local \
  apps/api/scripts/theme-chain-http-smoke.mjs
```

The [HTTP report](theme-http-results.json) passed all three representative
themes through 74 actual HTTP requests. Each HTTP input is a title-specific
copy of the additive fixture; fixed snapshots match its canonical hash.
Mechanisms, parameters and links remain unchanged. The original fixture
hashes and HTTP input hashes are recorded in
[http-source-identity.json](checks/http-source-identity.json).
All disposable accounts and capabilities were cleaned up.

Behavior coverage in the passing production-engine suite includes gate closing
protection, rider carry and crushing prevention, bridge charging/expiry,
motion-pulse cooldown, distinct rhythm beats/early input/timeout, and real wind
acceleration with missing or denied input. Render tests exercise neutral and
held V1 wind, blocked gates/rails, bridge charging/solid/expiring states, pulse
cooldown, rhythm progress/feedback and culling at the current platform location.
See the shared themed render tests and
`apps/mobile/test/gameplay/world/mechanism_simulation_test.dart` for assertions.

## Physical acceptance and release ordering

A supported physical iPhone was detected. The matching unsigned iOS candidate
compiled; no QR scan, PIN playthrough, sensor action or human completion was
performed. A local loopback API is not reachable from that phone. Native
acceptance requires matching signed client/assets and an accessible approved
API carrying this feature. Production has not been updated by this task.

For each theme, import the corresponding fixture through Web, save a fixed
version and create its phone playtest. Record the version/snapshot/hash and
test QR and PIN separately. On the phone:

1. Gently shake at the stone; verify gate toggles and repeated shakes respect
   cooldown. Check closing protection in a dedicated gate setup.
2. Board the rail, apply both tilt directions, release to neutral, jump and
   confirm the carriage and its input area stay visible while carrying.
3. Hold steady at the bridge; observe charge, solid deck, remaining interval,
   imminent disappearance and disappearance. Pause/resume must rearm input.
4. At the rhythm lock, allow quiet microphone calibration, then make the
   authored beats. Test early/late input and timeout, then complete the rhythm.
5. Enter its now-enabled wind field, test both directions and neutral input.
6. Reach the checkpoint and exit. Refresh author results; require a receipt for
   the same fixed version/hash. Modify the draft and re-open the original
   capability to confirm the old snapshot still loads.

Record native and equivalent-control results separately, with device/OS,
input availability, observations and pass/fail. Automated equivalent inputs,
render tests and synthetic HTTP receipts do not establish physical completion.
Deliver matching clients/assets before enabling production API capability;
retain the current official story routes and old-client update messages.
