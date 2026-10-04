# Universal traversal components and directional slide V2

Implementation date: 4 October 2026. Branch: `feat/universal-traversal-components`.
The independent managed worktree started from the fetched `main`
`44d3d2cf3246f15b941a03441b3b69964577dc47`. It retains the earlier shared-six
mechanisms and Web usability work through cherry-picks `5a29a88`, `67f2538`,
`ff033a9` and `b88ed16`. The latest-main mobile controls, chapter feedback and
scene-entry fixes were retained when integrating those commits.
The final implementation and artwork are committed as `a685401`.
Remote `main` was rechecked during final validation and remained `44d3d2c`.
Before PR submission, the later `main` commit `9fc4672` was merged without
conflicts as `4b6a1ce`; the submission refresh below records the repeated checks.

The original `6849` checkout, its untracked product-audit materials, the existing
5173/5198 previews, unsaved user drafts and app database were preserved. All new
implementation and evidence live in the separate `universal-traversal-components`
worktree. No production release or merge was performed.

## Delivered behavior

| Theme | Scenes | Authoring components |
| --- | --- | --- |
| Paper Theatre | Paper | 42 |
| Glowworm | outdoor, cavern | 27 |
| Alpine | rain, snow, storm, fog | 28 |
| Round Door | pastoral, volcanic | 22 |

All nine entries are available across these scenes: Flame vent, Tilt slide reach,
Compass bridge, Dangerous fall reach, Tilt elevator and the four directional
Spikes. The independently reviewed TypeScript/API and Dart runtime manifests
accept the same scope. Slide, compass, elevator and spikes accept V1/V2; flame
vent and dangerous fall accept V1.

### Slide compatibility and movement

- New placement is V2 with `direction: both`. V1 still has only `{speed}` and
  its original rightward behavior. Parameter definitions/defaults, strict
  TypeScript/Dart validation, generated JSON Schema and Details resolve by the
  entity's component version.
- **Upgrade slide controls** affects only the selected V1 reach, starts at
  `right`, and is one undoable edit. Import, restore, theme switching and opening
  existing documents do not silently upgrade slides. Historical fixtures and
  official Glowworm generation explicitly retain V1.
- A valid neutral sample below 120 prepares the gesture. An allowed signed tilt
  above 420 held for 15 fixed physics ticks starts movement; continued signed
  input above 220 maintains it. Reversing requires neutral and another dwell.
- Crouch and drive are separate. Neutral stops drive and decelerates; a low
  ceiling retains the short body and foot position. Reverse movement can be
  prepared while crouched. Existing ground, slope, jump and collision rules
  supply terrain; a slide reach does not create a floor.
- Explicit input target wins an overlap, otherwise the current owner persists
  until leaving, then authored order is used. Owner changes re-prepare V2 input.
  Transport and selected mechanism input priority remains in effect. Pause,
  blur, global stop, retry and checkpoint restoration clear drive/preparation.
- Internal runtime views expose `slideDriveDirection` and `slideOwnerId`, used
  by both painters and control feedback. An available input marker does not
  claim that the neutral/dwell gesture has completed.

### Rendering and assets

Web and Flutter use shared traversal painters with one body entry per ordinary
map component. Alpine no longer draws these bodies through the Paper fallback.
Flame phases retain safety/warning/active/cooldown cues and one vent/flame draw.
Elevator visibility follows its live deck and swept track area. Compass cues
retain target, needle, charge, two latch marks, materialization and obstruction;
critical cave feedback is painted after the darkness layer. Spike rotation and
extent follow the existing V1/V2 collision geometry and support constraints.

Hand-painted transparent supplement masters, exact generation/edit prompts,
source/reference hashes, alpha measurements, crop coordinates and export
metadata are retained under each theme's existing production directory:

- [Glowworm](../../../art/glowworm-cavern/production/README.md)
- [Alpine](../../../art/alpine-ascent/production/README.md)
- [Round Door](../../../art/round-door-journey/production/README.md)

Bridge decks, rail fittings, existing Glowworm ring/hero art and the existing
Round Door flame frames are reused. Supplement roles load only when required
by the map. Web/Mobile export images are byte-identical. The first Alpine master
is retained as source history; its corrected V2 vent master is the shipped one.

The official Glowworm document identity remains
`17472142c94cc5717c87ff23cdbc7facce05a9e0472774ce1a82d2af786858d9`.
Its exported stage bytes also still match `main`, SHA-256
`c308ed9e99db66544949485d18b0f9ee20605789d5d4ae4c986ca0a9201b2166`.
Official story entrances and slide rules remain on their existing path.

## Checks and evidence

The logs below record actual runs, including earlier failures. Browser reports
include the pre-commit HEAD and their working-tree input hashes. A later commit
does not make that earlier HEAD the complete implementation identity.
Log message content is retained; trailing horizontal whitespace and terminal
blank lines were normalized for Git.
The [final source comparison](checks/source-integrity.json) confirms 86 tracked
browser inputs match `a685401` exactly, its generated desktop runtime matches the
tested hash, six Web/Mobile texture pairs are identical, and the official
Glowworm bytes retain their `main` identity.

| Check | Actual command | Result |
| --- | --- | --- |
| Full repository | `PATH="<bundled Python directory>:$PATH" SWAYBOUND_TEST_ENV_FILE='<private local env file>' bash scripts/node-tool.sh node docs/evidence/2026-10-04-universal-components/checks/db-runner.mjs npm run check` | Final pass after the storm fixes: Web 90 files / 1222 tests, API 13 files / 53 tests, Contracts 81 tests; local-services 7 checks, lint, typecheck, deterministic artwork/audio and production builds passed. [Final log](checks/root-check-final.log) |
| API database integration | `bash scripts/node-tool.sh node /private/tmp/universal-check-runner.mjs npm run test:integration --workspace @journalocracy/api` | 10 files / 105 passed. [Final log](checks/api-integration-retry.log) |
| Compiled desktop runtime | `bash scripts/node-tool.sh npm run test:desktop-playtest --workspace @journalocracy/web` | 52 Dart checks and compiled JavaScript bridge/world/transport checks passed. [Log](checks/desktop-runtime.log) |
| Focused Flutter | Capture-enabled seven-file invocation below | 79 passed at this checkpoint; later painter fixes are covered by the final run. [Log](checks/mobile-test-focused.log) |
| Crouch/blizzard regression | `bash scripts/flutter-tool.sh test --no-pub test/gameplay/directional_slide_test.dart test/gameplay/live_world_mechanisms_test.dart --reporter expanded` | 25 passed, including both signed crouched storm-contact and sound-ownership regressions. [Log](checks/slide-blizzard-regression.log) |
| Flutter analysis | `SWAYBOUND_FLUTTER_SDK='<repository Flutter SDK>' bash scripts/flutter-tool.sh analyze --no-pub` | No issues. [Log](checks/flutter-analyze.log) |
| Full Flutter | `SWAYBOUND_FLUTTER_SDK='<repository Flutter SDK>' bash scripts/flutter-tool.sh test --no-pub --concurrency=2 --reporter expanded` | 1289 passed, 4 skipped, 0 failures. [Log](checks/mobile-test-final.log) |
| Chromium and WebKit | `bash scripts/node-tool.sh node apps/web/scripts/universal-components-browser-check.mjs` | 18/18 cases, 162 component flows, 36 signed slide observations, 72 flame phases, 8 compass and 8 elevator probes; 160 final screenshots, zero errors/layout warnings and 87 unchanged inputs. [Receipt](browser/README.md) |
| Actual HTTP chain | Universal-scene invocation below | 9 scenes, 209 requests, 3 fictional accounts, all passed; per-scene disposable sessions revoked and own data cleaned up. [Final JSON](checks/http-chain-final-results.json), [log](checks/http-chain-retry.log) |

### PR submission refresh

Remote `main` advanced to `9fc46724aaf5ecf353a83d7fc0ff6de0ecf3d949`
(Community draft recovery and report evidence, PR #134). Merge `4b6a1ce`
retains it in this feature branch; only Web README/package changes needed
automatic merging, and no conflict resolution or remote history rewrite occurred.

The complete repository check was repeated successfully against the combined
source: **Web 96 files / 1258 tests, API 13 files / 55 tests, Contracts 81 tests**,
plus local services, deterministic art/audio, lint, typecheck and production
builds. The dedicated-database integration suite then passed **10 files / 113
tests**, including the newly merged Community cases and evidence migration.

Both runs used the same guarded `checks/db-runner.mjs` with the private local env
file. The exact command forms are the full-check row above and the portable API
integration command below. Their fresh logs are
[repository check](checks/pr-main-check.log) and
[API integration](checks/pr-main-api-integration.log).

All **87 browser source/runtime input hashes** still match the final browser
matrix after rebuilding. This main update changes no Mobile, mechanism runtime,
Workshop renderer or theme artwork files; existing Flutter/runtime/browser
results retain their recorded boundary rather than being presented as new runs.
The [submission comparison](checks/pr-main-refresh.json) records the combined
source identity, successful exit codes and matching input hashes. Hosted CI and
independent teammate review remain separate from these local checks.
The inherited authoring `api-integration.txt` and `full-check.txt` logs also had
trailing whitespace/terminal blank lines normalized for the full PR diff check;
their messages and earlier run identities are unchanged.

The additive fixture
[`theme-universal-components.json`](../../../packages/contracts/fixtures/v2/theme-universal-components.json)
contains all nine components, support terrain, three sensor channels and a typed
compass-to-elevator link for each scene. Contracts/API tests verify canonical
hashes, playable documents, capability coverage and old-client rejection of
Slide V2 while permitting the unchanged V1 parameters.

Focused runtime checks cover left/right/both, forbidden direction, neutral
reversal, low ceilings, mirrored slopes, jumping, owner/target changes, transport
priority and lifecycle resets. Existing fire, fall, spike, bridge and elevator
tests run as part of the full suites. A crouched fall-region check guards the
actual short hitbox rather than a standing-height phantom overlap.

The four skipped Flutter checks are existing opt-in/platform guards:
`WANDERFOLD_PAINT_PROFILE`, `SWAYBOUND_CAMPUS_CAPTURE`, private local diagnostic
files, and a Web-only region device check when running the native Flutter test
runner. They were not disabled to make this feature pass. The interrupted full
run is retained separately and is not presented as a completed suite.

The recorded 79-pass focused invocation used the existing original-resolution
capture option; normal full-suite tests use the bounded test texture decoder:

```sh
UNIVERSAL_SCENE_CAPTURE_DIR=/private/tmp/universal-flutter-captures \
SWAYBOUND_FLUTTER_SDK='<repository Flutter SDK>' \
bash scripts/flutter-tool.sh test --no-pub --reporter expanded \
  test/gameplay/universal_theme_traversal_test.dart \
  test/gameplay/shared_theme_mechanisms_test.dart \
  test/presentation/paper_mechanisms_test.dart \
  test/presentation/paper_hazards_test.dart \
  test/gameplay/themed_map_scene_test.dart \
  test/gameplay/directional_slide_test.dart \
  test/playtests/theme_runtime_test.dart
```

### Real HTTP and database boundary

The actual HTTP runner uses the dedicated loopback `swaybound_test` database;
its guard rejects the real application database. Secrets are generated in
memory and not included in logs. Integration and smoke runners were completed
serially. No database reset or real-map edit was performed.

The initial runner existed in `/private/tmp` and loaded the private local env
file without printing it. The equivalent portable
[`checks/db-runner.mjs`](checks/db-runner.mjs) takes `TEST_DATABASE_URL` or an
optional `SWAYBOUND_TEST_ENV_FILE`. With the normal repository toolchain and a
configured dedicated test database, reproduce from the repository root:

```sh
bash scripts/node-tool.sh node docs/evidence/2026-10-04-universal-components/checks/db-runner.mjs npm run test:integration --workspace @journalocracy/api

SWAYBOUND_THEME_CHAIN_UNIVERSAL=1 \
SWAYBOUND_THEME_CHAIN_HTTP_PORT=3018 \
SWAYBOUND_THEME_CHAIN_WEB_ORIGIN=http://127.0.0.1:5208 \
SWAYBOUND_THEME_CHAIN_EVIDENCE_PATH="$PWD/docs/evidence/2026-10-04-universal-components/checks/http-chain-final-results.json" \
bash scripts/node-tool.sh node docs/evidence/2026-10-04-universal-components/checks/db-runner.mjs node apps/api/scripts/theme-chain-http-smoke.mjs
```

The HTTP test creates a named fixed version, resolves independent QR/PIN grants,
posts a **synthetic client completion**, checks author receipts for the exact
revision/hash, edits the later draft, re-enters the old snapshot, submits and
publishes the fixed version, opens the public version and checks its receipt.
It also exercises owner-only access and credential revocation. The waits in
the final run respect the real resolve throttle (102 seconds total).

These are protocol checks with synthetic reports, not proof of a human phone
completion, actual hardware input or a trusted anti-cheat result.

The portable runner itself was syntax-checked and exercised with three
non-connecting subprocess probes: application database rejected, external
hostname rejected, and a permitted test environment with random secrets/capture
mail confirmed. Those probes opened no database connection.

### Flutter images

The 43 [Flutter captures](flutter/) contain each scene's all-nine view, left
crouch, stopped-low posture and active flame, cave compass and all four flame
phases outside the lamp, and an actual blizzard/slope with both slide directions.
They are 1024 × 576 painter fixtures using original-resolution exported
textures and Roboto, including Paper. They demonstrate appearance and layering;
the deliberately isolated spike painter fixtures do not alone demonstrate
attached terrain. Geometry tests and the supported browser fixture cover that.
Capture runtime states are synthetic and do not claim physical phone gameplay.

### Application browser journey

The in-app browser used the independent fictional preview at
`http://127.0.0.1:5208/projects/36be5fda-02eb-4d76-a8c3-77c938bb10cd`.
Details showed V2 `both` and the neutral/reversal explanation. **Play → On this
computer** focused the selected reach, expanded nearby tiltX, left distant
heading/tiltY collapsed, and reported **Sliding right · keep holding the
direction** after a neutral preparation and a 600 tilt value. Global stop and
Return to editor restored the Play focus.

A fictional title edit was saved inside Saved Versions with **Save draft and
create version**. It confirmed **Nine mechanisms · IAB preview**, revision **4**,
and the old revision-3 version remained listed. **Play → On phone** created a
fictional QR/PIN snapshot of revision **4** and showed its matching results
section; closing again returned focus to Play. The preview tab is retained.
Its API data is in memory; displayed example results and QR credentials are
fixtures, not phone or production evidence.

After the final build and implementation commit, the retained tab was reloaded
from saved revision 4. Scene contents listed all nine mechanisms. Compass help
showed the off-target preparation step and its typed elevator connection; slide
Details retained `both`. The computer journey was repeated against the final
compiled runtime, including neutral preparation, observed rightward sliding,
global stop and return to the saved editor. The tab is left at that editor.

Reproduce the persistent preview without using the app API/database:

```sh
UI_PREVIEW_PORT=5208 UI_PREVIEW_API_PORT=5209 UI_PREVIEW_SCENE=glowworm-cave \
bash scripts/node-tool.sh node apps/web/scripts/ui-polish-preview.mjs
```

## Acceptance fixes and retained failed attempts

- Root check first found seven old scope assertions (six Web, one API). They
  were updated to the accepted nine-component counts/support; existing legacy
  spike geometry and undo assertions remain.
- Initial API integration used a wrapper origin/port inconsistent with its
  fixed virtual Host 3000 and failed 403. Correcting the test wrapper restored
  all 105 checks; no auth policy was weakened.
- The first full Flutter run had four failures: stale capability expectations,
  a fake low-ceiling collision query with an insufficient broadphase, capture
  helper compilation and an old art fixture missing deferred roles. The runtime
  crouched fall check exposed a real standing-hitbox bug, which was fixed with
  effective movement tuning and a permanent regression.
- Image inspection found a duplicate cave elevator deck and unreadable test
  font glyphs. The body now has one painter entry and direction feedback uses
  the explicit production font. Original-resolution capture of one storm
  fixture exceeded the default 30-second timeout; its bounded capture timeout
  was increased and that capture passed on retry.
- Flame bodies and phase feedback are separate passes through the same painter:
  the vent body draws once before cave darkness, while warning, active fire and
  cooldown cues draw once after it. An authored short headlamp cannot conceal
  the dangerous phase. The beyond-lamp regression and phase captures cover it.
- Combined slope/blizzard/Slide V2 checks exposed a standing-height query that
  dropped storm contact, eligibility and sound ownership while crouched. Alpine
  contact now uses the effective body tuning; independent wall-jump/rope speeds
  retain their existing tuning. Both directional regressions preserve storm
  priority, and Web/Flutter painters prioritize the actual crouch direction
  over the storm's visual pose. Final suites follow these fixes.
- The first HTTP run stopped after six scenes on a seventh-scene PIN 404. The
  completed final retry passed all nine. A read-only, in-memory store probe
  reproduced how a future-clock create can remove another runner's PIN
  allocation while token lookup remains available, but the original run lacks
  evidence identifying that as its cause. No production API change was made.
  Future-clock integration runs must not overlap runners sharing the test DB.
  Per-scene revocation also respects the separate eight-active-session limit.
- Browser harness development corrected invalid imported geometry, compass
  arming (off-target before alignment), and a positional Neutral locator that
  hit another input after controls reordered. These were harness errors, with
  actual runtime behavior checked using semantic input identities. Browser
  baselines disable the Vite watcher and compare source/runtime hashes to avoid
  HMR resetting an in-progress input while other checks rebuild contracts.
- The first complete browser matrix finished all 18 editing/runtime cases, but
  its strict WebKit Paper error assertion captured the exact browser warning
  `ResizeObserver loop completed with undelivered notifications`. The final
  harness records that warning separately and still rejects other page errors.
  The storm fix and expanded renderer/loader/manifest/texture source hashes are
  covered by a fresh final full matrix; earlier evidence remains identified as
  [first attempt](browser/first-attempt-results.json).
  Scene screenshots were refreshed by the final run; only the historical
  `webkit-paper-theatre-failure.png` is a retained first-attempt image.

## PR #135 conflict repair after #124

The repair checkout started from freshly fetched `main`
`44e6fdc18fbde2fc6b0aea5ffa2171d19349a7b0` and merged the existing PR head
`ee9ce405cc69ce785d421fd93a9cab8dbf9494db`. The only textual conflict was
`apps/web/src/learn/topics.ts`. The resolution retains #124's compact snowball,
explicit Alpine placement and climbing guidance, alongside #135's universal
fall-region semantics and versioned slide guidance. Topic IDs, catalogue
parameters and runtime behavior are unchanged.

The automatically combined Web README retains the four Alpine scenes, extending
background and horizontal examples. Its two stale palette counts now describe
the current Glowworm/Alpine/Round Door unions of **27/28/22** and the Alpine
**28-component** palette.

Validation used Node **24.20.0** and npm **11.19.0** through the pinned wrapper.
Root checks used the bundled Python/Pillow runtime. The guarded DB runner
received `TEST_DATABASE_URL` for the dedicated loopback `swaybound_test`
database; no application database, accounts or unsaved drafts were used.

| Command | Result and receipt |
| --- | --- |
| `VITEST_MAX_WORKERS=2 bash scripts/node-tool.sh npm run test --workspace @journalocracy/web -- src/learn` | **9 files / 44 tests passed**; [log](checks/pr135-learn-tests.txt). |
| `VITEST_MAX_WORKERS=1 bash scripts/node-tool.sh node docs/evidence/2026-10-04-universal-components/checks/db-runner.mjs npm run check` | Passed: **96 Web files / 1258 tests**, **13 API files / 55 unit tests**, **81 Contracts tests**, art/audio, local services, lint, typecheck and production builds; [log](checks/pr135-full-check-serial.txt). |
| `VITEST_MAX_WORKERS=1 bash scripts/node-tool.sh node docs/evidence/2026-10-04-universal-components/checks/db-runner.mjs npm run test:integration --workspace @journalocracy/api` | **10 files / 113 tests passed**; [log](checks/pr135-api-integration.txt). |
| `bash scripts/node-tool.sh node docs/evidence/2026-10-04-universal-components/checks/learn-merge-check.mjs` | Chromium and WebKit passed all five affected deep links, snowball search, keyboard chapter activation/focus, and 390px chapter navigation/overflow checks with zero page errors; [receipt and six screenshots](merge-learn/results.json). Guest APIs were intercepted fixtures. |

The initial full check with two workers timed out in the existing 5000ms palette
test while the other 1257 Web tests passed. The unchanged test file then passed
all **8 tests** in isolation and the complete serial run passed. The
[first attempt](checks/pr135-full-check-first.txt) and
[isolated result](checks/pr135-novice-isolated.txt) are retained. No timeout or
assertion was changed. Terminal trailing whitespace was normalized in the
saved logs without changing their messages.

After rebuilding, **86 of the original 87 input hashes match** the final
universal-component browser matrix; only `apps/web/src/learn/topics.ts` changed.
The [comparison](checks/pr135-main-refresh.json) records every current hash and
command exit code. No Mobile, gameplay runtime, Workshop renderer or theme art
source differs from the previous PR head. The earlier full Flutter and mechanism
browser receipts remain earlier runs, with their original acceptance boundaries.

Hosted checks must validate the pushed merge head. The previous teammate
approval applies to `ee9ce40`; the new commit requires another review under
[CONTRIBUTING rules 8–10](../../../CONTRIBUTING.md#quick-reference) before merge.

## Physical-device acceptance pending

Record device/OS/client build, scene, fixed revision and content hash, then:

1. Scan its QR or enter the matching PIN and confirm the exact snapshot opens.
2. With native tilt, prepare neutral and demonstrate left/right/both, wrong
   direction, neutral reversal, low-ceiling stop/restart and overlap selection.
3. Exercise native heading quality/off-target arming, compass charge/lock,
   elevator boarding/floors/pinch protection, flame warning/cooldown, fall
   threshold and all four supported spikes. Pause/blur/global-stop/retry should
   clear slide preparation and drive.
4. Repeat with equivalent controls and record those modes separately.
5. Finish a reachable acceptance map and verify the author receives the same
   version/hash and declared input modes. Edit the draft and confirm the old
   QR/PIN/public snapshot still refers to the fixed version.

No connected physical phone was available for this run. Production rollout
requires the matching clients and deferred textures before enabling the API
capability; older clients continue to reject unsupported Slide V2 explicitly.
