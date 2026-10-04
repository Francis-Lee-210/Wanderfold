# Swaybound local implementation ledger

This ledger tracks actual implementation and evidence for the complete local Goal. The scope remains the [master plan](SWAYBOUND_MASTER_PLAN_ZH.md) and [local execution boundary](SWAYBOUND_GOAL_READINESS_ZH.md). A milestone is not a claim that the whole product is complete.

## Latest follow-up — 2026-09-09 Windridge pit recovery

The user reported being stranded in the two enclosed pits and requested spikes
on their floors. Four existing definition-2 spike tiles now fill those floors;
the map hash and briefing are updated. Tests reproduce the original stranding
and verify both falls now restore the upper checkpoint. The user had already
manually verified normal jumping. See the [pit recovery evidence](evidence/2026-09-09-windridge-pits/README.md).

## Previous follow-up — 2026-09-09 continuous tall spikes

After `39ed368`, the user requested continuous tall spikes through the former
cream base. All 19 official spikes and new editor placement now use component
definition 2; version 1 and historical snapshots retain their original behavior.
The cell and tip height stay fixed, and the lower half is now dangerous. Shared
art, editor preview, collision, replay compatibility and validation are recorded
in the [bounded follow-up evidence](evidence/2026-09-09-tall-spikes/README.md).

## Previous follow-up — 2026-09-09 user playtest

After the original local handoff at `64d35fa`, the user exposed a missed live
input path: all three campaign wind fields stopped accepting tilt above a narrow
ground activation strip. The fields now accept live equivalent input throughout
their visible bounds. The shared spike also uses folded teeth and a neutral base,
and station instructions clarify paused native acquisition. The focused failures,
402-test mobile suite, shared Web/art checks and updated iOS simulator are in
[the feedback evidence](evidence/2026-09-09-windridge-feedback/README.md).
The handoff matrix and fingerprints below describe their dated baseline; this
follow-up preserves that history instead of attributing old observations to the
new source. Physical sensor acceptance remains deferred.

## Operating boundary

- Work only in `feat/swaybound-complete-project`; local commits only.
- Preserve the user's uncommitted iOS project identity/Team edits; do not stage that file wholesale.
- Product services and test data stay local. No push, remote issues/PRs, merge, deployment, public tunnels, cloud resources, external email or purchases.
- Simulators overnight; physical sensor and device testing are explicitly deferred to the user.
- B Paper Theatre first; the documented production gate controls fallback to E.

## Requirement coverage

Updated after the final local integration on 2026-09-09. The production source
fingerprint is `11c93314fc9ec47d9dfda3d1a64c00ac86d0bee22c657a3774bc84a80f78a9f7`;
[joint evidence](evidence/2026-09-09-publication-api/README.md) binds the working
source, builds and real received result, with the final route-only correction
identified separately from the earlier actual Prism run. Content, API and recovery are committed
as `98fe709`, `138425e` and `e7bee56`; the final audio/public-client integration
is identified by this fingerprint and its local Git commit. Earlier sections
retain historical checkpoints and test counts, not outstanding work.

| Requirement | Observed local evidence | Status |
| --- | --- | --- |
| Reproducible toolchain and clean setup | One final source-only install with pinned tools; npm check passed (80 Web, 6 API unit, 30 contract tests); Flutter analyze clean and 397 tests passed | Local gate passed |
| V1 compatibility, V2 schema, catalogue and hashes | Shared TS/Dart fixtures, V1 progress preservation, versioned public/private envelopes, support rejection and exact snapshot checks | Local gate passed |
| Platform gameplay, camera, hazards, checkpoints and moving mechanisms | Pure Dart simulation, touch controls, campaign progression and tested routes; actual simulator replay and Android station interaction | Local gate passed; physical comfort deferred |
| Grid editor, properties, signals, history and recovery | Real browser authoring and account saves; all 17 new maps imported/saved/exported with matching hashes | Local gate passed |
| Native sensor families, calibration, replay and equivalent input | Native adapters plus media/region acquisition, permission/failure software paths, safe stations and replay; no physical acquisition claim | Implementation/software gate passed; physical checks deferred |
| Four chapters / sixteen levels plus four device rooms | All 20 bundled; ordinary simulation routes and representative native pressure interaction recorded in campaign evidence | Local content gate passed |
| Paper tiles, animation, icon, audio and provenance | Shared 70-sprite B pack passed three-map editor/runtime gate; installed branding; original eight-cue audio wired with lifecycle/settings tests and native builds | Local production gate passed; hearing/device performance deferred |
| PostgreSQL, identity, local mail and recovery | Real transactions/auth/mail checks; current private backup restored 19 tables in a disposable DB; corruption/missing-config refusal; normal API readiness | Local gate passed |
| Drafts, immutable private playtests and results | Three actual iOS journeys with exact saved snapshot identity, received reports and revoked private sessions | Local gate passed |
| Sharing, review, moderation and fixed public versions | Real DB/HTTP identity/review checks; mobile public entry and durable results; actual owner browser report for approved Prism version 1 | Local gate passed |
| iOS and Android build/install/launch | Final audio/public batch built and installed over existing simulator data on both platforms; fixed public links opened | Local gate passed; physical signing deferred |
| Editor → simulator → actual completion → matching received result | Prism saved revision 2 → approved fixed snapshot → iOS normal game-loop replay → real 7,708 ms receipt → matching author Web view | Local gate passed; replay explicitly recorded |
| Startup, recovery, maintenance, sources and handoff | Root README and existing module guides consolidated; exact validation artifacts and morning checklist linked below | Local handoff prepared |

### Final local handoff

- Start services using [local setup and recovery](SWAYBOUND_LOCAL_BACKEND.md).
  The Web workshop is `http://127.0.0.1:5173/`; captured local mail uses port 8025.
  [Workshop guide](SWAYBOUND_WORKSHOP_GUIDE.md) and [repeatable demo](SWAYBOUND_RUN_REPLAYS.md)
  explain save → PIN → matching replay → received result without private credentials
  in source control. Public results are under Author's desk → Manage versions.
- Mobile opens the campaign, device experiments, Settings and Published stages.
  Follow the [mobile guide](../apps/mobile/README.md) for simulator commands and
  [morning device checklist](SWAYBOUND_GOAL_READINESS_ZH.md#historical-morning-checklist--all-not-run).
  All physical checks remain Not run; this handoff is not release approval.
- Modification entry points: [module responsibilities](SWAYBOUND_IMPLEMENTATION_PLAN.md#module-responsibilities),
  [catalogue/schema](SWAYBOUND_LEVEL_V2.md), [runtime](SWAYBOUND_V2_RUNTIME.md),
  [station/replay](SWAYBOUND_STATIONS_AND_REPLAY.md), [paper art](../art/paper-theatre/README.md)
  and [editable audio score](../art/audio/README.md).
- Final fresh-source validation initially exposed two campaign widget fixtures
  awaiting an unregistered native audio platform. Test preferences were corrected
  without changing production behavior or removing progression assertions; the
  same source-only environment then passed all 396 tests. No extra reinstall or
  native rebuild was performed for that test-only correction. A subsequent
  independent review found one public-entry cancellation race: a grant arriving
  during the detail route exit animation could reopen gameplay. A route-current
  guard fixed it; the regression failed before and passed after the change. The
  same source environment passed 397 tests, and cached final iOS/Android builds
  passed in 20.6/8.1 seconds. The production delta and refreshed native launch
  evidence are recorded separately, preserving the original journey identity.
- Local acceptance is closed by the requirement matrix and dated evidence, not by
  elapsed time or test totals. Physical sensor sampling, real camera scanning,
  performance, audible balance and microphone isolation remain the user-assisted
  next stage. No remote publication, PR or deployment has been performed.

## 2026-09-09 — Execution audit and corrected order

The user requested an audit because elapsed Goal time exceeded expectations.
New feature work was stopped during this read-only code/history audit. At that audit checkpoint, only this
ledger was corrected; existing code, databases and personal iOS signing were
preserved. The complete local Goal was not reduced to an MVP. Subsequent delivery
is recorded in the current matrix above.

Findings:

- The Goal reported 88,790 seconds (24.66 hours) at the initial status read.
  Local call/return timestamps show a browser file-import call spanning
  2026-09-08 04:11:01–11:01:15 NZST (24,614 seconds), and an Android Studio
  acquisition call spanning 19:16:05–19:56:03 (2,398 seconds). These two spans
  alone equal about 30% of that Goal time. They are elapsed call spans, not
  measured CPU/development time; the transcript alone does not distinguish
  tool blocking, host suspension or another runtime interruption.
- There are 26 implementation commits after the planning commit `0a02557`.
  Runtime, authoring, sensors and local services represent real progress.
  At audit start, only three of sixteen story maps and none of four experiment
  maps were bundled. The current count is updated above; neither count is a
  whole-project completion percentage.
- Work advanced to the public-product milestone while the earlier content/art
  milestone remained substantially unfinished. The public flow is required,
  but its priority displaced the playable content the user needs to assess.
- Source-only installation/check/build cycles recur even in several milestones
  explicitly recording no dependency/lock changes. CONTRIBUTING requires fresh
  checks for toolchain/dependency/environment/structure changes; it does not
  require duplicating all platform builds for every ordinary feature. Relevant
  full checks and genuine cross-platform behavior coverage remain necessary.
- The coverage table still described the initial implementation state despite
  later evidence. Appending milestones without updating the remaining-work view
  hid the lack of content progress. Optional dash exploration was also repeatedly
  listed beside mandatory gaps even though the master plan makes it conditional.

Execution order after this audit:

1. Resume with playable campaign content: finish chapter 1 and chapter 2,
   bringing the ordinary V2 story bundle from three to eight maps. Exercise the
   required sensor mechanisms through equivalent/synthetic inputs and real
   simulation. Import representative authored maps into the actual editor and
   verify save/export compatibility; avoid repeating UI paint gestures solely
   to manufacture evidence. Do not change world rules just to pass a route.
2. Complete the remaining eight story maps and four separate experiment maps,
   then finish the shared B art gate, icon/audio and player-facing presentation.
   Reuse the existing tile model and renderers. Apply the documented B-to-E gate
   only on actual art failure, not on general schedule delay.
3. Finish the required public mobile loading/result flow from the preserved
   uncommitted work. Do not grow its architecture or add optional community
   capabilities before the content checkpoints. The existing work is not a
   validated milestone: public-play migration was previously applied to the
   test database only; new API/protocol work still needs checks and integration.
4. Close Android interaction, relevant recovery/operations checks and the final
   local demonstration/handoff. Keep physical-device and public deployment
   acceptance explicitly deferred under the existing user boundary.

Work in small runnable increments with a 60–90 minute planning checkpoint:
record which playable gaps closed and change approach if no runnable progress
emerged. This is a progress checkpoint, not a completion-time promise. Prefer
bounded CLI/API/automated behavioral checks; reserve GUI work for behavior or
appearance that needs it. Use explicit short UI timeouts and change methods
after failure; tool-level timeout enforcement is not assumed to be guaranteed.
Run focused checks while editing and applicable full checks at integration;
repeat clean setup for the documented triggers or final handoff. Preserve real
snapshot identity, isolation, persistence, sensor-failure and collision tests.
Update this coverage table at milestones and keep evidence concise. No new
framework, expanded acceptance requirement or additional documentation series
is needed for this correction.

Historical checkpoint immediately after the audit:

- The refreshed Goal read reports 93,021 seconds (25.84 hours) elapsed. This is not
  a measurement of uninterrupted development time or a revised completion ETA.
- All seventeen new maps passed actual editor import/save/export and match the
  mobile bundle hashes. The manifest now exposes 16 story stages and four
  independent labs. The pressure sample/ballast interaction is implemented;
  10/20/50 Hz regressions cover the corrected time window. These remain software
  and equivalent-input findings, not physical sensor acceptance.
- The installed iOS Prism replay completed through the normal game loop and
  received its matching local result. The receipt, owner response and revoked
  Web session are preserved in [campaign evidence](evidence/2026-09-09-campaign/README.md).
  That installed build predates the final pressure/brand/art batch.
- Existing log files were inspected for this status refresh; tests were not
  rerun solely to audit elapsed time. The current integrated Flutter suite
  passed 365 tests with a clean analyzer; the final Web suite passed 75 tests
  and its build. Root npm checks passed. The isolated real-PostgreSQL API suite
  passed 43 tests, including eight new public-play tests. These counts do not
  establish full product completion.
- The coverage table had already become stale again after the earlier audit.
  It is corrected here instead of appending another competing status document.
  Current content, brand and public-play edits remain uncommitted after HEAD
  `3c91182`; integration and small local milestone commits must take priority
  over starting another feature stream.
- Storage inspection found seven old Goal clean-snapshot mobile build folders
  consuming about 16.9 GiB in total, while the volume had about 7.2 GiB free.
  This is evidence of avoidable retained build output, not proof of the cause of
  earlier tool delays. Reclaim only verified disposable Goal-generated caches
  before another native build; preserve source, evidence, current toolchains,
  databases and personal files.

The following queue was recorded at that checkpoint. All three items are now
closed by the final integration evidence above:

1. Wire the existing audio assets and preferences, including stopping playback
   before microphone acquisition. Keep one implementation owner; validate the
   actual platform lifecycle and add only the dependency needed for playback.
2. Complete the already-required public mobile fixed-version load/result flow
   and author result view using the existing tested API. Verify one real local
   cross-client journey and affected failure paths. Do not add community features.
3. Consolidate final relevant checks, startup/backup/restore instructions, missing
   player support assets, and the morning physical-device checklist. Mark each
   local requirement with its source version and observed result; physical and
   public deployment checks stay in the explicitly deferred stage.

Parallel work should own independent product deliverables. Shared contracts,
lockfiles and native builds have one integration owner. A GUI action that exceeds
its bounded timeout or cannot operate the target surface should trigger a method
change, not repeated blind waits. Do not introduce a new testing layer by default
when existing device screenshot/input tools can satisfy the required smoke check.
The proposed Flutter integration_test smoke harness is removed from the current
critical path: its draft stayed in /tmp and no dependency or platform edit was
made. Existing adb screenshot/input operations can check the Android interface;
they must not be described as Flutter frame-timing or physical-device evidence.
After each runnable milestone, update this table and form the local commit before
opening another workstream. No new completion-time promise is made from elapsed
time or test counts alone.

Content integration follow-through:

- Removed only seven verified old Goal-snapshot mobile build directories; their
  source trees and evidence remain. Available disk space rose to about 24 GiB.
- The current iOS simulator build passed (Xcode 15.3 seconds), as did Android
  debug (Gradle 23.6 seconds). Both were installed over existing simulator data
  and launched. Source/artifact hashes and actual interaction scope are in
  [native-smoke.json](evidence/2026-09-09-campaign/native-smoke.json).
- Actual iOS navigation opened all chapter filters and an independent pressure
  lab. Android real taps/swipes moved into its pressure station, captured an
  equivalent sample, raised and balanced the island at a displayed 1.7 tiles,
  and retained it in gameplay. The normal Sample again action recovered from
  the first inspection reaching its input-clip limit. Both launcher icons were
  visually inspected; an initial iOS placeholder cleared without code changes.
- No new test framework, changed physics, progress injection, data reset or
  physical sensor claim was needed. The content milestone is committed as
  `98fe709`; audio and public-play implementation remain separate work.
- The preserved public-play API passed independent review without a blocking
  finding. After a private backup, its migration was applied to normal local
  PostgreSQL and the compiled API restarted successfully. The 43-test real-DB
  suite and 33-request isolated HTTP run are documented in the existing
  [publication evidence](evidence/2026-09-09-publication-api/README.md). Mobile
  public play and its actual owner result remain open; API tests do not close them.
- Public-play API/contracts are committed separately as `138425e`. Existing
  root README limitations were corrected against these actual milestones;
  obsolete foundation claims are not the current product status.
- The existing local DB helper now provides private backup and disposable
  restore verification. A current 86,199-byte archive restored all 19 tables;
  corruption and missing private configuration were rejected, its temporary
  database was removed and normal readiness stayed 200. Evidence is in
  [local-backup-restore.json](evidence/2026-09-09-publication-api/local-backup-restore.json).
  The application/test databases and personal iOS signing were preserved.
- A later auxiliary card-print check again entered a long CUA application
  acquisition: the agent reported 837.5 seconds in `getApp('Google Chrome')`
  before interruption. Existing feature-extraction checks, SVG image inspection
  and browser layout evidence were retained. Printing-preview/physical-print
  acceptance is not claimed and this optional native-UI step was removed from
  the critical path. This reinforces the need to interrupt unproductive tool
  spans; a requested/default timeout is not proof that it is enforced.

## 2026-09-08: environment and baseline

The previous Goal turn established a paused Goal rather than implementing features. This run continues with concrete toolchain preparation and checks; there is no whole-project blocking condition.

- Installed the official Node 24.20.0 Darwin arm64 archive in ignored `.cache/toolchains`, without changing system Node. Its SHA-256 matched the official checksum `40e5607e5ecb3db9192723776da2d75d966260fc74a7a9e731c1bd67dda96bc8`. Executed binaries report Node `v24.20.0`, npm `11.19.0`.
- Reused the clean, locally tagged Flutter checkout `/tmp/journalocracy-flutter-3.47.2`, commit `d3b14c876900e553bc736ca19295fc09e3853e8e`, tag `3.47.2`. Actual execution reports Flutter `3.47.2`, Dart `3.13.2`; its origin is the user's Flutter checkout and its channel is `[user-branch]`. This is not evidence of a separately downloaded official stable archive. Official release-index retrieval returned HTTP 404 in this run; SDK provenance should be rechecked during clean-environment handoff.
- `flutter pub get --offline` succeeded using the existing cache. The initial sandbox attempt could not write Flutter user tool state; the authorised retry succeeded, without changing ownership or disabling security.
- `flutter analyze --no-pub`: passed, no issues.
- `flutter test --no-pub --reporter expanded`: passed, **59 tests**, including the Space-only keyboard contract, movement, collision and input lifecycle.
- `npm ci --no-audit --no-fund`: passed, **295 packages**. Optional `fsevents@2.3.3` install scripts remain unapproved; no broad script approval was added.
- `npm install-scripts ls`: reviewed the optional fsevents notice. Existing esbuild approval remains unchanged.
- `npm run check`: passed lint, typecheck, all three workspace tests and all builds. These are foundation tests, not coverage of the unimplemented full product.
- `npm audit --audit-level=high`: passed, zero reported vulnerabilities for this baseline graph.
- `flutter build ios --simulator --debug --no-pub`: passed, Xcode build 22.4 seconds. Installed and launched the application on iPhone 16e simulator `AD6D9C31-ED62-4BF8-AE35-FFCE7D839D49` (iOS 26.3 runtime). Computer-use inspection opened the actual movement room and showed the grounded player and updating simulation steps. The simulator initially had an inverted orientation; rotating the simulated device restored a readable landscape view. This is baseline visual evidence, not finished-game acceptance.
- `flutter build apk --debug --no-pub`, with Android Studio JDK 21 and the existing Android SDK: passed in 28.3 seconds. Android emulator installation/launch remains pending.
- `python3 scripts/local-db.py start`: initialized a separate PostgreSQL cluster under ignored `.cache/postgres`, bound only to `127.0.0.1:55437`, with generated private local credentials. Created `swaybound` and `swaybound_test`; a real temporary-table write/read/rollback returned 42 and succeeded. Existing system PostgreSQL data was not used. This is database readiness, not application transaction coverage.
- Added `scripts/node-tool.sh` to select and verify the required Node/npm without modifying the shell globally; `scripts/setup-node.sh` downloads official platform archives and verifies their published checksum before extraction.
- Added `scripts/flutter-tool.sh`; use `SWAYBOUND_FLUTTER_SDK` to select a matching SDK explicitly. It runs commands from the mobile package and does not silently substitute the global SDK.
- Clean staged-source snapshot `/tmp/swaybound-clean-baseline.ggEdAd`: offline npm installation, complete npm check, offline Flutter resolution and Flutter analysis all passed. It used the documented SDK override and `SWAYBOUND_NODE_BIN` rather than copying this checkout's dependencies or local secrets. The database status command correctly reported no initialized cluster in that independent checkout.

Remaining immediate checks: finish Android simulator image installation and launch. Next implementation work is the shared level contract and runtime/editor integration. Running tool handles are transient and must be polled or revalidated before restarting work.

## Local commands

From the repository root:

```bash
bash scripts/setup-node.sh
bash scripts/node-tool.sh npm ci
bash scripts/node-tool.sh npm run check
SWAYBOUND_FLUTTER_SDK=/path/to/flutter-3.47.2 bash scripts/flutter-tool.sh pub get
SWAYBOUND_FLUTTER_SDK=/path/to/flutter-3.47.2 bash scripts/flutter-tool.sh analyze --no-pub
SWAYBOUND_FLUTTER_SDK=/path/to/flutter-3.47.2 bash scripts/flutter-tool.sh test --no-pub
python3 scripts/local-db.py start
python3 scripts/local-db.py check
python3 scripts/local-db.py status
python3 scripts/local-db.py stop
```

No secrets, SDK archives, dependency folders or generated app output belong in commits.

## 2026-09-08: shared V1 contract

- Local baseline milestone committed as `3423317`; user iOS identity/Team modifications remain unstaged.
- Added historical V1 types and located validation errors, fixed dimensions/terrain count, strict field/kind checks, integer bounds, required spawn/goal, cell occupancy and 65,536-byte canonical input limit.
- Added browser/Node Web Crypto SHA-256 over canonical JSON. The serializer follows RFC 8785 ECMAScript number/string formatting and UTF-16 key sorting, and rejects invalid Unicode, nonfinite numbers, cycles and non-JSON values.
- Contract tests passed: 7 including import smoke, valid room/copy semantics, invalid documents, size/JSON boundaries, key/array ordering, Unicode/number edges and property-order-independent hashes.
- Full npm workspace check passed after this addition. No dependencies or lockfiles changed. This does not yet prove TypeScript/Dart equivalence or a functioning editor/mobile/API journey.
- Android Google API image requested an additional unaccepted `android-sdk-arm-dbt-license`; no acceptance was sent. The official standard AOSP API 36 ARM64 image installed using existing SDK licence acceptance. The game does not require Google Play services for its declared local verification scope. AVD creation initially looked in the Homebrew tool's default root; retry uses explicit `ANDROID_HOME`/`ANDROID_SDK_ROOT`.

Next: publish versioned fixtures/schema, add V2 component/channel catalogue and Dart parsing/runtime loading; then connect the first editable room to the phone runtime and local persistence. Retain all remaining product requirements above.

## 2026-09-08: mobile contract and base level simulation

- Published a structural V1 JSON Schema and shared valid/invalid fixtures. Both TS and Dart tests read the same files and agree on the starter's canonical bytes/SHA-256 and six invalid-case reason codes. Schema validation itself is not a substitute for runtime occupancy checks or solvability evidence.
- Added an immutable pure Dart V1 parser and geometry adapter. V1 canonical serialization uses its fixed, integer-only structure; general Dart floating-point JCS and V2 equivalence remain unimplemented.
- Promoted the already-locked `crypto` 3.0.7 package to an explicit mobile dependency using `flutter pub add crypto:3.0.7 --offline`. The generated lockfile only changes direct/transitive ownership, without changing resolved versions.
- Added `LevelSimulation` with fixed-step completion, death priority, timed respawn, attempt/death counters, checkpoint geometry, restart and pause. Extended the existing collision boundary for one-way landing/support and swept solid-axis movement, retaining the movement controller and input contracts.
- `flutter test --no-pub --reporter expanded`: **69 passed**, including all existing input/Flame/movement regressions, new shared-contract checks and deterministic starter-room completion. This is a pure simulation playthrough, not simulator UI acceptance or editor-to-API integration.
- `flutter analyze --no-pub`: initially reported 13 style diagnostics in the new parser; focused fixes applied, then passed with no issues.
- `bash scripts/node-tool.sh npm run check`: passed lint, typecheck, 8 contract tests plus Web/API foundation tests, and all builds.
- Clean staged-source checkout `/tmp/swaybound-runtime-clean.0dg57aa4`: offline Flutter dependency resolution, analysis and all 69 tests passed using only staged sources and the documented SDK. No generated `.dart_tool` or app build output was copied.
- User iOS project file SHA-256 remains `2fe6b2c25344c660c1f229837775097e2cb6ca9e04bacbdf7661f15028b061c7`; it is unchanged and excluded from staging.
- Android AVD creation still fails to locate the installed AOSP image even with explicit SDK environment variables and the attempted JVM tools-directory override. No emulator is claimed running; this issue does not prevent continued product implementation.

Next: integrate the level simulation into the playable application and implement V2 catalogue-driven authoring/runtime data. The full local backend, editor, sensors, campaign and art requirements remain active.

## 2026-09-08: playable V1 page and paper presentation trial

- Previous runtime milestone is commit `6d70604`. This turn connects the bundled V1 starter to `LevelScreen` → `LevelGame` → `LevelSimulation`, retains the original debug room, and replaces the foundation entrance with Swaybound branding.
- Added bottom SafeArea touch controls, actual pause/retry/completion UI, native-focus/background input clearing and explicit resume. Space-only jump remains intact. UI completion is driven by the simulation event, not a preview shortcut.
- Added an independent procedural paper renderer and semantic palette. This is a visual trial; the required final asset pack, three editor-authored maps, full campaign, audio and art fallback gate remain incomplete.
- Implemented bounded look-ahead camera with dead zones and smoothing. Simulator inspection caught a real integration error: Flame returns a copy from `Viewfinder.position`. Replaced mutation of that copy with the setter and strengthened tests to assert actual camera displacement; the corrected simulator view clears the control region.
- `flutter analyze --no-pub` passed after focused style fixes. Full `flutter test --no-pub --reporter expanded`: **73 passed**. The four new page/adapter tests cover movement-driven completion/retry, pause/touch lifecycle, keyboard/HUD separation and actual camera/frame/input behaviour.
- Final `flutter build ios --simulator --debug --no-pub`: passed, 8.5 seconds; installed/launched on the existing iPhone 16e. `flutter build apk --debug --no-pub`: passed, 9.0 seconds. No dependency versions changed.
- Computer-use inspection verified entrance → bundled room → pause → resume → exit. Three actual simulator screenshots and precise limits are in `docs/evidence/2026-09-08-level-page/`.
- Simulator touch movement is **not verified**: the computer-use drag operation reports `noWindowsAvailable`, and individual key events produced no visible movement. The passing widget playthrough does not replace this missing emulator-input check. Continue independent V2/editor/backend implementation while retaining the check.
- User iOS identity/Team file retains its original SHA-256 and remains unstaged. No remote actions occurred.

Next implementation focus: V2 component/channel catalogue and authoring contracts, followed by the local editor/backend snapshot flow. This is progress toward the complete Goal, not a reduced completion scope.

## 2026-09-08: V2 authoring contract and sensor catalogue

- Previous playable-page milestone is `b17a647`. Added a separate V2 document format without weakening or rewriting V1. Editable-copy migration preserves terrain/object semantics, detaches source data and leaves the original V1 hash unchanged.
- Added 23 component definitions and 15 processed-channel definitions covering all nine declared hardware families. Definitions include dimensions, parameters/defaults/ranges, source compatibility, equivalent controls, activation areas, track constraints, ports and stable visual IDs. Frozen definitions prevent accidental editing of shared metadata. This is contract implementation, not native sensor or component-runtime completion.
- Added bounded 16–128 × 12–64 maps with fixed 32-pixel cells, two non-colliding decoration layers, multi-cell occupancy, horizontal/vertical track bounds and terrain checks, typed links, single-source input ports, fan-out limits, cycle rejection and deterministic topological evaluation order.
- Draft validation permits absent start/goal and an empty title while rejecting malformed data. Playable validation adds completion prerequisites; snapshot validation additionally checks an explicitly supplied runtime manifest. The mobile V2 registry does not exist yet; callers must not infer support from catalogue keys.
- Published generated V2 JSON Schema, catalogue JSON, canonical/hash vector, every-component valid/invalid examples and additional invalid mutations. The all-component fixture is a contract fixture, not a solvable campaign map. Tests require generated artifacts to match their declarations.
- Added contracts-only dev dependency `ajv` 8.20.0, verified against the npm registry. Official Ajv documentation confirms its distinct 2020-12 class; both V1 and V2 schemas compile in strict mode and their structural fixtures pass. Production validators remain dependency-free.
- `npm ci --no-audit --no-fund`: passed, 298 packages. `npm install-scripts ls`: only the pre-existing optional `fsevents@2.3.3` notice; no broad approval added. `npm audit --audit-level=high`: zero reported vulnerabilities. Reviewed the targeted package manifest/lockfile additions.
- Final contract suite: **19 passed**, including migration, all component fixtures, invalid references/data, 256-component/8192-cell bounds, channel/track/fan-out limits, signal order, snapshot support rejection and strict schema compilation.
- Clean staged-source checkout `/tmp/swaybound-v2-clean.cofwtvem`: offline npm installation and complete `npm run check` passed using the pinned Node runtime through `SWAYBOUND_NODE_BIN`. This included the final 19 contract tests, generated-artifact check, Web/API foundation tests and all builds.
- No mobile source changed this turn. Personal iOS project hash remains `2fe6b2c25344c660c1f229837775097e2cb6ca9e04bacbdf7661f15028b061c7`, and the file is unstaged. No remote operations occurred.

Next: consume this contract in the desktop authoring engine and Dart V2 loader, then implement component behaviour and the local persistence/snapshot flow. The complete editor, backend/auth, native sensor adapters, campaign, production art and final local acceptance remain active requirements.

## 2026-09-08: transactional editor engine and persistence-state modules

- Previous V2 contract milestone is `46cd7d7`. Web now explicitly depends on the local contracts workspace; pre-development/typecheck/test/watch/build hooks compile contracts, avoiding a dependency on untracked existing `dist` output.
- Added `EditorModel` with immutable external-store snapshots, validated atomic commands, bounded history, interpolated strokes, rectangles, connected fill, multi-cell erasure, catalogue placement/properties/binding, compound geometry movement, typed signal connections, group/regional copy-paste and map resize.
- Copy allocates new entity/link IDs and remaps internal links, excluding external links. Component movement preserves track/activation offsets. Erasing a footprint removes the complete component and affected links in one command. Failed validation leaves document/history unchanged; successful no-ops do not discard redo history.
- Added injected-storage `RecoveryStore` with owner/project namespaces and alternating validated copies. A corrupt newest record falls back to the previous valid copy; quota errors remain visible failures. This is a local codec, not integrated browser recovery UI, cross-tab merging or an API save.
- Added immutable request tickets and `SaveTracker` acknowledgement correlation. Older saves cannot mark newer content clean, stale acknowledgements cannot roll back known revision, and failed saves stay dirty. Real optimistic locking/ownership remain backend work.
- Web tests: **19 passed**, consisting of 18 editor/persistence module tests plus the existing shell test. These cover atomic rollback, brush/fill, geometry/link copy/delete, invalid properties, unique starts, resize, history bounds, recovery corruption/quota and save-response races. No rendered editor journey is claimed; the Web screen remains the foundation shell.
- `npm ci --offline --no-audit --no-fund`: passed, 298 packages; only the pre-existing optional fsevents notice. `npm install-scripts ls` reviewed with no new approvals. `npm audit --audit-level=high`: zero reported vulnerabilities. No external package versions changed.
- Clean staged-source checkout `/tmp/swaybound-editor-clean.bytibq87`: offline installation and complete `npm run check` passed with the final source, including 19 Web tests, 19 contract tests/generated-artifact check, API foundation test, lint/typecheck and builds.
- Personal iOS configuration remains unchanged and unstaged, matching its recorded SHA-256. No push, PR, deployment or other remote mutation occurred.

Next: connect this engine to the actual desktop Canvas, palette, property panels and local recovery UI, then continue Dart V2/component behaviour and real local API/database/auth/snapshot integration. All full-product acceptance requirements remain active.

## 2026-09-08: interactive Paper Workshop and browser recovery

- Previous editor-engine milestone is `1d063cd`. Replaced the Web foundation shell with the actual Paper Workshop: tile/component palette, viewport-sized Canvas, inspector, authoring checks, history tools, local JSON transfer and recovery status.
- Added pointer brush/line/rectangle/fill/erase, region/group selection, compound movement, clipboard placement, pan/zoom, layer visibility and keyboard shortcuts. Gestures commit once; cancellation/focus loss discard them. A final release cell is included even when the final pointer-move event is absent. Text inputs keep their normal shortcuts.
- The catalogue drives all 23 component choices, dimensions, numeric/boolean/enum controls, compatible sensor channels, activation areas, tracks and typed signal inputs. The drawing layer is independent of document validation; procedural paper shapes are still an authoring trial, not the production-art gate.
- Integrated alternating browser recovery records with exclusive Web Locks and generation comparison. Other-tab changes stop writes and retain the local in-memory version. Delayed callbacks cannot overwrite newer edits or write after disposal; failed/unavailable storage reports failure. The current UI has one local draft, not a server project library.
- Added V1/V2 file import with bounded input and validation, plus real JSON download. Invalid imports preserve the current map; import/New sheet remain undoable during the current session.
- Focused tests caught a starter-construction error: the existing V1-derived creator already includes terrain up to row 13. Added an explicitly blank authoring sheet before constructing the new floor. Typecheck caught unsupported test-query options; corrected them. Browser inspection caught selected-button hover contrast and it was fixed.
- Final Web suite: **29 passed** (18 existing model/persistence tests, 8 DOM/viewport/import tests and 3 browser-draft lifecycle tests). DOM tests intentionally mock the Canvas; actual visual/pointer/file evidence is separate.
- Actual browser verification covered continuous drawing, whole-stroke undo/redo, one-way ledges, multi-cell rail placement, speed editing, compound rail/activation movement, reload recovery, two-tab conflict protection and export → empty sheet → import of the same downloaded artifact. Screenshots, the real map and exact limits are in `docs/evidence/2026-09-08-editor/`.
- The browser download-event waiter timed out, but the downloaded file was found on disk and independently parsed/hashed before re-import. The native file-chooser call took unusually long; its eventual successful result was verified without treating that delay as normal app import performance.
- Clean staged-source checkout `/tmp/swaybound-workshop-clean.wbchazsw`: offline `npm ci --no-audit --no-fund` installed 298 packages; complete `npm run check` passed lint, typecheck, 29 Web tests, API health test, 19 contract tests/generated checks and all builds. No dependencies or lockfile versions changed. The pre-existing optional fsevents script notice remains, with no new approval.
- User iOS project SHA-256 still matches `2fe6b2c25344c660c1f229837775097e2cb6ca9e04bacbdf7661f15028b061c7` and remains unstaged. Mobile source/builds were not changed or rerun this turn. No remote mutation or physical-device installation occurred.

Next: implement the Dart V2 loader/component simulation and the real local API/PostgreSQL/auth/draft/snapshot flow, then connect editor playtesting. Full native adapters, campaign, production art/audio and end-to-end local acceptance remain active; this milestone does not complete the Goal.

## 2026-09-08: V2 Dart parsing and deterministic mechanism simulation

- Previous Workshop milestone is `4e10846`. Added an independent immutable Dart V2 validator/model, typed catalogue adapter, bounded processed-world-input frames, mechanism simulation and V2 static/dynamic collision composition through `LevelSimulation.fromV2`.
- Extended the existing contracts generator to produce a compiled Dart catalogue and integer/Unicode canonical vectors. Generator checks compare tracked output; no runtime support manifest is inferred from catalogue presence. No package or lockfile dependency changes were needed.
- Dart accepts the shared full catalogue and every per-component valid fixture, rejects documented invalid variants/mutations, and matches TypeScript canonical bytes/hash. The actual browser-authored export retains hash `552993f42d1f8c4a9c5375687911956dc178a2883eaab41f1786a407b2859645` and its rail geometry/speed in Dart.
- Implemented stable same-step signal propagation, per-consumer pulse broadcast/deduplication/cooldown, threshold/charge/dwell/latch behaviours, heading/pitch/colour quality gates, rhythm timing, brightness hysteresis, timed shielding and derived region seeds. World input remains separate from movement intent; native media and physical coordinates are excluded.
- Implemented continuous horizontal/vertical platform travel and rider carry with swept stop-before-crush behaviour, deferred gate closing/bridge materialization, temporary one-way bridges and bounded wind acceleration. Checkpoints capture/restore mechanism state; manual retry resets it. V1 input and movement regression tests remain intact.
- Manual code review identified a respawn clock edge: mechanism time freezes during death while room ticks advance. A focused test with expired cooldown reproduced an old pulse firing after respawn. Raised the sample barrier through the end of the transition and made the barrier monotonic across restore/reset. The strengthened regression now passes.
- Final mobile suite: **95 tests passed**, including 6 shared V2 parsing/identity tests and 16 new input/mechanism/V2 integration tests. `flutter analyze --no-pub` passed. Initial brace-style diagnostics were corrected without suppressing lint rules.
- Clean staged-source checkout `/tmp/swaybound-v2-runtime-clean.y4wowrt_`: offline npm installation and full `npm run check` passed (29 Web tests, API health test, 19 contract tests/generated checks, lint/typecheck/builds). Offline Flutter dependency resolution, analysis and all 95 mobile tests also passed using only the staged source/fixtures.
- Final local `flutter build ios --simulator --debug --no-pub` passed (Xcode 12.3 seconds); Android debug APK build with the documented Android Studio JDK/SDK passed (Gradle 14.2 seconds). These were builds only; this turn did not install a new simulator app or claim a V2 UI playthrough.
- The browser-exported map completes deterministically in the pure Dart simulation. It has a traversable floor and is not an all-mechanism campaign proof. Dedicated synthetic fixtures cover mechanism behaviours; actual native hardware, replay-file tooling, UI equivalent controls, production assets and the full snapshot/result journey remain unverified/unimplemented as documented.
- Preserved the user's unstaged iOS identity/Team file. No push, remote issue/PR, deployment, public service or physical-device installation occurred.

Next: connect V2 state to Flame rendering and mobile equivalent-control UI with the same authored map, then integrate the real local database/auth/draft/snapshot/result flow. Continue the full Goal; do not treat this core milestone as finished sensor hardware, campaign, artwork or end-to-end delivery.


## 2026-09-08: V2 mobile presentation and simulator workshop completion

- Previous runtime milestone is `32c91e1`. Added the **Play local workshop map** mobile entrance, loading the real browser export byte-for-byte. Canonical identity remains `552993f42d1f8c4a9c5375687911956dc178a2883eaab41f1786a407b2859645`; pause/completion shows its short identity. V1 remains a separate working entrance.
- `LevelGame.v2` now samples independent world input per fixed step and renders V2 terrain/decorations, mechanism positions, tracks, activation corners and state/progress. Viewport culling bounds tile/decorative work. The procedural trial is not the formal production-art gate; final shared assets and distinctive station sprites remain work.
- Added `EquivalentWorldInput` and a dedicated source selector/enable/slider/pulse panel. Only authored sources are available; values are explicit held virtual state and tagged equivalent. Pulse heartbeat/sequences and interruption clearing have dedicated tests. Native permissions, calibration, sensor streams and replay-file transport remain separate upcoming adapters.
- Added optional **Tap to hold controls** in Pause: tap a direction/jump to hold, tap again to release; switching direction releases the other direction. Default controls remain ordinary pointer-held input. Native accessibility exposed toggles as disabled until explicit enabled semantics were added; final simulator actions are confirmed working.
- Actual simulator rendering caught traveller occlusion by bottom controls. Camera padding now uses physical `canvasSize`, fixed-resolution scaling/letterboxing and safe-area height. Collision geometry is unchanged. A landscape test and corrected screenshot verify traveller/floor visibility above the controls.
- iPhone 16e / iOS 26.3: installed and launched the local simulator build. Through actual CUA accessibility actions, opened the workshop map, enabled tap-to-hold and activated RIGHT. The traveller visibly moved and completed: **Light restored**, **1 attempt · 16.8 seconds**, map prefix **552993f42d1f**. Retry showed Attempt 2 with all movement/jump toggles released. Equivalent input enable → pause → continue returned to 0 on. Evidence: `docs/evidence/2026-09-08-v2-mobile/`.
- Ordinary native coordinate dragging still fails with CUA `noWindowsAvailable`; setting the slider through native AX did not change its value. These are not counted as successful long-press/multitouch or native slider tests. Flutter widget gestures independently verify slider → rail movement, movement/jump isolation and pause clearing. The simulator completion used the real optional tap mode, not injected simulation state.
- Final mobile analysis: clean. **102 mobile tests passed**, including same-bundle bytes/hash/completion, equivalent pulse and bounds semantics, pause release, tap-to-hold movement and physical camera occlusion. Clean staged-source checkout `/tmp/swaybound-v2-presentation-clean.ekl0q7gt` passed offline Flutter dependency resolution, analysis and all 102 tests. No dependencies or locks changed; no Web/API/contract implementation changed this milestone.
- Final source builds passed: iOS simulator debug (Xcode 10.6 seconds), Android debug APK (Gradle 6.1 seconds). Android emulator startup remains unverified; an APK build does not satisfy that gate.
- User iOS identity/Team file remains unstaged and retains SHA-256 `2fe6b2c25344c660c1f229837775097e2cb6ca9e04bacbdf7661f15028b061c7`. No remote operations, physical installation or deployment occurred.

Next: implement the real local PostgreSQL/auth/draft/snapshot/result flow and connect editor/mobile to it. This bundled-map UI milestone is not API save/download/results, full campaign, native sensor hardware, Android emulator startup or final artwork acceptance. All full Goal requirements remain active.


## 2026-09-08: real local authentication and multi-map authoring backend

- Previous mobile milestone is `754dc3b`. This turn implemented the API's real Better Auth/Prisma/PostgreSQL composition, verified email/password identity, local captured recovery mail, owner-filtered multi-map drafts, atomic revision saves and reversible archive/restore. It follows the expanded master plan's multiple working maps; the old MVP singleton specification remains historical.
- Selected and registry-verified Better Auth/auth CLI 1.7.3 with stable Prisma/client/pg adapter 7.10.0, pg 8.23.0 and CORS 11.3.0. The registry's Prisma latest was an 8.0 release candidate and was not adopted. Added exact API dependencies and its existing contracts workspace dependency; no previously locked package version changed.
- The initial Prisma CLI dependency tree contained high advisories in deepmerge-ts 7.1.5 and mysql2 3.15.3. Narrow root overrides plus targeted `npm update deepmerge-ts mysql2` resolved 8.0.2 and 3.24.3; actual `npm ls`, generation, migration and runtime tests confirmed the applied tree. Final `npm audit --audit-level=high` reported zero vulnerabilities. Reviewed/approved only exact Prisma 7.10.0 preinstall and engines 7.10.0 postinstall, preserving the existing esbuild approval. Clean installation still emits the existing optional fsevents notice; it was not broadly approved.
- Generated auth models with the official `auth generate --config ./auth-schema.ts --adapter prisma --dialect postgresql --output prisma/auth.generated.prisma --yes` CLI. Reviewed SQL naming maps and Draft relation in the runtime schema. Prisma Migrate created then applied `20260908001650_auth_and_drafts` to local `swaybound` and `swaybound_test`; foreign keys, unique create requests, pagination indexes and database checks are included. Generated clients are ignored and regenerated by API preparation hooks.
- Draft persistence derives the owner from a verified Better Auth session. Duplicate identical create races return one ID; save transactions compare revision and archive state, increment once and read while holding the update lock. Conflicts preserve saved content and return only the owner's current metadata. V1 validation remains playable; V2 authoring accepts structurally valid incomplete maps. Stored canonical hash agrees with the real browser export.
- Added local-only configuration, trusted Origin/Host checks, limited CORS/body sizes, explicit credential-safe error/log handling and database-backed login/signup/recovery rate limits. Forwarded/client-supplied IP headers cannot bypass auth limiting. Cookies are forwarded separately, HTTP-only and SameSite=Lax for local HTTP. Production HTTPS/cookie/network acceptance remains deferred.
- Local mail writes private files without contacting an external provider, reports capture failure through readiness, and has a separate loopback viewer. Tests verify local-link restrictions, durable capture/file permissions and failed-write reporting. Password recovery invalidates existing sessions. A review found password-reset secrets in URL paths as well as verification query strings; both are now redacted, with unit and live-log evidence.
- API lint/typecheck and all monorepo checks passed. Final counts: **Web 29**, **API 4 unit/health**, **contracts 19** plus generated checks; all builds passed. The separate mandatory real PostgreSQL integration suite passed **9 tests** covering verification, identity isolation, create races, exact map hash, CAS races, invalid/incomplete/V1 inputs, archive/restore, origins/size/IP-spoof limits, recovery/session expiry/logout and database constraints.
- Clean staged-source checkout `/tmp/swaybound-auth-clean.fl6nivf4`: offline `npm ci --no-audit --no-fund` passed, complete `npm run check` passed, and `npm run test:integration --workspace @journalocracy/api` passed all 9 tests. Private environment values were passed in process environment without printing them; no untracked generated source or local env file was copied into the clean checkout.
- Started the final compiled API at `127.0.0.1:3000` and the local capture viewer at `127.0.0.1:8025`. The committed HTTP smoke script exercised real TCP signup, captured verification, login, create with hash `552993f42d1f8c4a9c5375687911956dc178a2883eaab41f1786a407b2859645`, save revision 2 and stale-save 409, then removed only its disposable fixture records/mail. CUA verified the capture viewer's rendered empty state after cleanup. Evidence is in `docs/evidence/2026-09-08-backend/`.
- Preserved the user's only pre-existing unstaged iOS identity/Team edit, with hash `2fe6b2c25344c660c1f229837775097e2cb6ca9e04bacbdf7661f15028b061c7`. No mobile code changed this milestone; previous simulator/movement evidence is not being relabelled as backend integration. No push, remote issue/PR, deployment, external email or physical-device installation occurred.

Next: connect the Web account/project/save interface to this backend, then implement immutable snapshots, QR/PIN access and correlated mobile results. The existing browser recovery and bundled mobile map remain disconnected from API saves for now. Native sensor adapters, campaign, production artwork, Android emulator startup and the other full-product gates remain active; this backend milestone does not complete the Goal.


## 2026-09-08: account UI and transactional workshop saves

- Previous backend milestone is `589bddf`. Connected real registration, local verification/recovery mail, sign-in/session refresh, multi-project listing/creation, archive/restore and explicit database saves to the paper workshop. Browser-only sketchbook remains under its original anonymous key; account maps use owner/project namespaces and base database revision.
- Added a typed HTTP boundary that validates downloaded V1/V2 documents and canonical hashes, and a separate RemoteDraft coordinator using SaveTracker. Saves serialize, correlate the actual submitted content, retain subsequent edits as dirty and preserve conflicts. New-copy retries reuse their original key/document; a late reply cannot update a different account's editor. Explicit reload is guarded by a discard decision; navigation awaits browser recovery and exposes storage conflicts/failure.
- Added server-side optional `X-Swaybound-Account` precondition, checked against the real verified session rather than accepted as identity. This prevents shared-cookie account switches from creating an old tab's map under a new account. Added matching CORS header support and a real database case covering create/list/read/save rejection before writes. No schema, dependency or lockfile changed.
- Actual browser QA registered a fictional author, followed a captured verification link, signed in and created a project. Pointer actions painted 32 floor bricks and placed spawn/exit, then saved revision 2. Two tabs produced a real revision conflict, preserved both editors' content and saved the conflict as a separate project. Archive and restore each advanced revision. Unsaved title edits survived leaving/reopening the editor, then saved as revision 4.
- Actual password recovery: requested local mail, opened its link, changed the test password; old-password login failed and new-password login showed both maps intact. Original anonymous map title `Paper workshop · local QA` was still present. Captured screenshots and a read-only PostgreSQL/hash corroboration are in `docs/evidence/2026-09-08-account-workshop/`. The revision-4 map is `a88424df3e9e345d939df59d988685c84c7664143c1b28b152a081bf90f7b844`.
- Browser QA caught a title-field save usability issue: a disabled save button prevented its own click from committing a focused title. The final button permits blur → commit → save while RemoteDraft suppresses unchanged requests. A final review also added focused-input commits before session/navigation flush and before-unload checking; a DOM regression verifies recovery and close prompting without dropping a still-focused title. Screenshots were visually checked. No production-art completion is claimed.
- Full root check passed: **44 Web tests, 4 API unit/health tests, 19 contracts tests/generated checks**, lint/types and production builds. **10 real PostgreSQL integration tests passed**. The first sandboxed DB attempt was denied loopback access with EPERM; authorized rerun passed, and skipped cases were not counted. The compiled API was deliberately restarted after confirming its old PID; final tested listener is loopback only.
- Preserved the user’s unstaged iOS identity/Team file. No mobile source change, physical install, push, PR, remote issue, deployment or external email occurred.

- Source-only staged checkout `/private/var/folders/l7/pqp6snh538xfwnhgzf0900d40000gn/T/swaybound-account-workshop-clean.kz35po33`: offline npm ci installed 510 packages with zero audit findings; final full root check passed with 44 Web tests, 4 API unit tests and 19 contracts tests, lint/types and builds. The first check could not update the existing Prisma cache timestamp under sandbox permissions; the authorized rerun passed. No private environment file, generated client, dependency directory or user signing change was copied as source.

Next: immutable snapshot creation and QR/PIN session resolution, followed by mobile download/hash checks and correlated results. Native sensor adapters, campaign, final artwork/audio, Android emulator startup, publication/moderation and remaining full-product gates continue under the active Goal. This is a local account/editor/database milestone, not full-project completion.


## 2026-09-08: immutable playtest API and exact-version reports

- Previous account/workshop milestone is `05377be`. An interrupted turn made concrete progress on the protocol/schema/config; resumed from the actual worktree, verified the listener and completed those changes rather than restarting or discarding them.
- Added strict shared TypeScript playtest report/download/QR-link validation, explicit runtime support, saved-revision snapshots, map-specific 24-hour sessions, independent result grants, owner session history/revocation and idempotent client reports. Snapshot creation locks the owner/draft; session resolution, revocation and report acceptance serialize on the session. API-clock expiry is rechecked after locking.
- Applied additive migration `20260908011036_playtests` to the app and test PostgreSQL databases. It adds snapshot/session/grant/result/throttle tables, nullable unique PIN lookup, one non-revoked session per map, unique creation/result keys, lifetime/hash/JSON checks and immutable snapshot/result UPDATE triggers. Existing migrations were not modified.
- Added a dedicated PIN HMAC secret, generated with cryptographic randomness only when absent from private local configuration. Existing auth/DB/signing values were preserved. QR/result tokens use 32 random bytes and SHA-256 storage; raw capabilities are never stored in DB or reconstructed by owner reads/retries. Public rate counters are persisted and ignore spoofed forwarding headers.
- Finite semantics are documented: 8 active owner sessions, 1 per map, 32 independent resolution grants, 128 client reports per session; same-grant/same-completion retries return the original report. Result credentials expire with the 24-hour session, without a post-expiry grace period. A changed saved draft does not alter the snapshot or revoke its session; explicit replacement affects only that map.
- Full root check passed: **44 Web tests, 6 API unit/health tests, 22 contract tests/generated checks**, lint/types and builds. **21 real PostgreSQL integration tests passed**: 10 auth/draft and 11 new playtest cases. Tests prove save/snapshot races, immutable content, owner isolation, PIN collision rollback, repeated/multiple resolution, report idempotency, expiry/revocation, source/hash matching, restart-persistent limits, longer guess windows and concurrent capacity bounds.
- Restarted only the confirmed old compiled API listener to load the built endpoint changes. Actual loopback HTTP smoke created a disposable verified author/map/snapshot, saved a newer draft, resolved through PIN/QR token into two grants, accepted one synthetic protocol report, returned the same report on retry, rejected mismatches and rejected revoked access. Snapshot hash stayed `552993f42d1f8c4a9c5375687911956dc178a2883eaab41f1786a407b2859645` at revision 1 while draft revision became 2. It removed only its own account/map/mail. Evidence: `docs/evidence/2026-09-08-playtest-api/`.
- The HTTP result is explicitly a synthetic protocol fixture, not a new simulator completion. QR URL validation is not image decoding or deep-link registration. The support manifest reflects the implemented procedural paper/equivalent-input runtime, not final art or native hardware acceptance. No mobile source/signing edit, dependency/lock update, push, PR, remote issue, deployment, external email or physical install occurred.


- Clean staged-source checkout `/tmp/swaybound-playtests-clean.2layb00d`: offline npm ci installed 510 packages; full `npm run check` passed (44 Web, 6 API unit/health, 22 contracts tests plus generated checks, lint/types/builds). The same clean source passed all 21 real PostgreSQL integration tests using private environment values only in the test process. No private file, generated client or signing edit was copied as source. The existing optional fsevents install-script notice remained unapproved.

Next: Web playtest panel with ephemeral owner-scoped QR/PIN grants and exact-version results, mobile snapshot download/hash validation and durable result retry, then prove a real editor → API → simulator completion → Web result journey. All campaign, native sensor, art/audio, Android emulator, publication/moderation and final local acceptance gates remain active.


## 2026-09-08: Web playtest tickets, credential lifetime and exact-version results

- Previous API milestone is `67eecfd`. Added the actual account editor’s Playtest & results panel, with immutable saved-revision creation, explicit replacement, local QR/PIN presentation, owner-confirmed tab recovery, session history, revocation and client-result display. Unsaved/conflicting edits cannot silently enter a new snapshot.
- Split owner response validation, request/lifecycle coordination, temporary credential storage and QR geometry into separate modules. Uncertain creation retries retain their original revision/key across remount. A lost raw creation response is never reconstructed; the UI requires an explicit replacement to obtain fresh access. API errors preserve map editing state and hide unverified access.
- Credentials remain in sessionStorage, separate from all map/localStorage recovery. Logout/account change invalidates live vaults synchronously before React disposal, preventing a late response from reintroducing credentials. Expiry clears visible access between polls; unavailable storage reports a volatile-only limitation. The panel contains keyboard focus and restores body scrolling on close.
- Added pinned Web `qrcode@1.5.4`, dev-only `@types/qrcode@1.5.6` and `jsqr@1.4.0`. npm changed no pre-existing locked package version and removed none; 29 dependency paths were added. No new install script was approved. Sources and license texts are in `SWAYBOUND_QR_DEPENDENCIES.md` / `docs/licenses/`.
- Actual browser QA created revision 4’s session, reloaded the full page and recovered exactly the same QR/PIN after owner reads. A focused title edit saved draft revision 5, while the playtest retained revision 4’s original hash/title and displayed a newer-draft warning. A synthetic HTTP fixture report returned 201 then idempotent 200 and appeared once under revision 4. This is explicitly not a simulator completion.
- Confirmed replacement created revision 5 with zero inherited results, revoked only its map’s earlier session and retained the old report. Explicit revocation removed the new QR/PIN. Read-only PostgreSQL corroboration found both PIN lookups released, report counts 0/1 and distinct snapshot hashes; the old token resolved as HTTP 404. The fictional QA map remains at revision 5, hash `dbccdb317cbec0cc5673f9044ffcdc07e69f6f9db71cd7defc693d116072221f`. No active QA session remains.
- Independent jsQR decoded three generated pixel fixtures and the actual browser screenshot back to exact restricted links. The screenshot API returned JPEG bytes; after recognizing the signature, the unedited JPEG was decoded to raw pixels for verification. Active QR screenshots/capabilities stay in ignored private QA; committed screenshots show credential-free revoked history. This proves image decoding only, not physical camera scanning.
- Browser screenshots were inspected at the normal desktop viewport and the 640px responsive breakpoint. Narrow-window QA found background editor scrolling; added modal scroll locking and verified the reopened panel has width 620px inside a 640px viewport with body overflow hidden. Restored the normal viewport afterward.
- Initial full root check passed 56 Web, 6 API unit/health and 22 contract tests, generated checks, lint/types and builds; npm audit reported zero vulnerabilities. Subsequent focused checks passed 13 playtest tests after adding pre-disposal identity invalidation. Final staged-source validation follows below.
- User iOS identity/signing SHA-256 remains `2fe6b2c25344c660c1f229837775097e2cb6ca9e04bacbdf7661f15028b061c7` and is unstaged. No mobile changes, remote operations, deployment, external messages or physical installs occurred.

- Final staged-source checkout `/tmp/swaybound-playtest-web-clean.6c8hb3zk`: offline npm ci installed 539 packages; full `npm run check` passed **58 Web tests, 6 API unit/health tests, 22 contract tests and generated checks**, lint/typechecks and all builds. This includes the final identity-generation, expiry and scroll-lock tests. No private environment, dependency/generated directory or user signing edit was copied as source. Dependency audit completed with zero vulnerabilities; no previously locked package version changed.

Next: mobile network snapshot entry, strict envelope/hash validation, persistent result retry and actual simulator completion correlated back to this panel. Full native sensor, campaign, production art/audio, Android emulator and community/moderation work remain under the active Goal.


## 2026-09-08: mobile playtest download, actual completion and durable retry

- Previous Web milestone is `63af9bb`. Added the debug mobile PIN/link entry, verified snapshot review and actual V1/V2 runtime launch. Credential parsing cannot select a destination; the encapsulated Dart HTTP client is loopback-only, refuses proxies/redirects and bounds complete request time and response bytes. Download parsing checks exact canonical hash, version, metadata, expiry and explicit component/art support before opening a map.
- Separated pure run-input provenance, protocol parsing, transport, durable files, queue policy, app retry lifetime and UI. Movement modes come from actual non-idle adapter frames; usable processed world samples retain their real origins. Added shared TypeScript/Dart envelopes and report fixtures. Empty movement usage is valid for gravity-only completions; updated Web display and API regression tests accordingly, without inventing a control mode.
- Added one completion callback per actual game transition and immutable per-completion IDs. The game persists before sending and only marks delivery after an exact correlated acknowledgement and durable queue update. Two bounded checksummed file copies, path/file locks, expected generations and immutable retries preserve reports across torn writes, competing writers, missing replies and process restart. Expired/rejected reports remain in bounded local history without their grants. Failed initial saving blocks exit/retry until saved or deliberately discarded. Foreground retries back off from 5 to 60 seconds; app startup restores pending work.
- Added exact `path_provider` 2.1.6 through Flutter tooling: 17 newly locked packages, no changes to existing locked versions. Preserved resolved license texts and maintenance notes. Both native builds passed without adding broad insecure-network exceptions. Android's existing SDK tooling installed platform 35 revision 2 and CMake 3.22.1 under already accepted SDK licenses.
- Actual browser created a new session for QA draft revision 5, snapshot `4c16e425-cf01-4f9a-8300-a8f1b3f5fbbf`, SHA-256 `dbccdb317cbec0cc5673f9044ffcdc07e69f6f9db71cd7defc693d116072221f`. The iPhone 16e iOS 26.3 simulator downloaded it through the PIN entry and completed it through Tap to hold controls: one attempt, 22108 ms, world input empty. The actual Web panel and PostgreSQL showed the matching report, separately from earlier synthetic HTTP fixtures.
- Stopped only the confirmed local API, then completed a second attempt through the simulator. Generation 3 on-device queue retained the pending report (two cumulative attempts, 32883 ms). Terminated the simulator app, restored the API and relaunched; startup retried the original payload. Generation 4 showed zero pending and two accepted history records. The second report matched exactly once in PostgreSQL and Web. Revoked only this QA session afterward; the saved map and reports remain available. Credential-free evidence is in `docs/evidence/2026-09-08-playtest-mobile/`.
- Main full mobile suite passed 124 tests and analyzer passed; iOS simulator and Android debug builds passed. Clean staged-source checkout `/tmp/swaybound-playtest-mobile-clean.jpxejlbk` passed offline Flutter resolution, analyzer and 124 tests; offline npm ci installed 539 packages with zero audit findings, and root check passed 58 Web / 6 API unit / 23 contracts tests, generated checks, lint/types/builds. The final API suite passed 22 real PostgreSQL integration tests. The former empty-movement rejection assertion was updated to the deliberate contract; a guarded widget assertion inside the retry API fixture was replaced by a plain payload invariant. No production failure was hidden by those test updates.
- User iOS identity/Team file remains unstaged and byte-identical to the initial user edit, SHA-256 `2fe6b2c25344c660c1f229837775097e2cb6ca9e04bacbdf7661f15028b061c7`. No physical install, remote operation, deployment or external message occurred.

Next: mobile URI/QR-image entry, native sensor capability/permission/calibration adapters, campaign and sensor labs, formal paper asset reuse gate/audio, Android emulator startup, and publication/moderation/community functions. The first actual editor → API → simulator → Web completion and offline recovery gate is now evidenced; the complete Goal remains active with substantial required product work outstanding.

- The final source-only checkout additionally passed a fresh unsigned iOS simulator build (21.6 seconds) without the user’s personal signing/identity edit. All 26 changed application/contracts files matched the staged files byte-for-byte.
- The same clean checkout passed a fresh Android debug APK build in 20.0 seconds. Final API lint/typechecks passed after the added no-movement integration case.


## 2026-09-08: six-family native acquisition and stationary Sensor Studio

- Previous mobile playtest milestone is `0b3ef17`. Added the private `swaybound_sensors` Flutter path plugin with public Swift/Kotlin acquisition for accelerometer, gyro, magnetometer, barometer, proximity and Android ambient light. iOS independent light is unavailable/restricted; microphone/camera/location are explicitly unimplemented. No hosted Dart version changed. The effective Flutter minimum matches the existing 3.47.2 toolchain.
- Added passive capability/permission probing, foreground stream ownership and shutdown, native acquisition timestamps, fused attitude and magnetic quality. Proximity is only enabled on explicit Start in a stationary page. Added pure feature extraction, calibration, bounded quality/freshness, serialized asynchronous operations, pending pulses, orientation reset and old-session/death/respawn input barriers. Native and synthetic provenance remain distinct.
- Final review added a capability-refresh regression: permission revocation rejects an already queued pulse before conversion to a world frame. All simulator evidence was refreshed using that final source.
- Sensor Studio is a real debug entrance with nine-family status and synthetic scenarios using the same feature processor. Its native/synthetic WorldInputFrame output boundary is tested; gameplay still uses equivalent controls. Native safe-station selection, replay and remaining sensor families are upcoming rather than silently omitted.
- Actual iPhone 16e iOS 26.3 simulator: unavailable native tilt stayed unavailable; synthetic tilt calibrated to 750; synthetic magnetic interference became degraded at quality 0; Home followed by foreground return in the same process left capture stopped. Final unmodified screenshots, AX text and source hashes are in `docs/evidence/2026-09-08-sensor-studio/`.
- Visual QA corrected a false available fallback message and moved the primary readout beside the controls on landscape phones. Two widget cases cover 844×390 and 600×320. The existing movement debug-route test now scrolls to its below-fold entry before tapping; no hit-test miss is suppressed.
- Main and final source-only checkout `/tmp/swaybound-sensors-clean.wr81i6s1` passed analyzer and **151 mobile tests**, including **27 new sensor/diagnostic tests**. Plugin library analyzer passed. Clean offline Pub resolution, unsigned iOS simulator build and Android debug APK build passed; final 22 changed mobile/plugin source files matched staging. Initial fresh builds: 27.0 s / 21.8 s; final UI-adjusted builds: 17.8 s / 7.5 s. Main iOS final build: 8.6 s. No backend or Web behavior changed; their previous checks are not counted as new runs.
- Personal iOS identity/Team file remains unstaged and byte-identical (SHA-256 `2fe6b2c25344c660c1f229837775097e2cb6ca9e04bacbdf7661f15028b061c7`). No physical installation, remote operation, deployment or external message occurred.

Next: finish microphone/camera/coarse-location adapters, normalized replay and safe-station game integration; then campaign/lab content, formal art/audio, Android simulator launch and the remaining publication/moderation/product gates. Full Goal remains active and incomplete.

## 2026-09-08: foreground media capture, calibration and simulator diagnostics

- Previous sensor milestone is `638814e`. Added pinned `record: 7.1.1` and `camera: 0.12.1` for memory-only PCM/frame streams, with 17 new lock entries and no existing locked-version upgrade. Reviewed hosted package license files and native manifests; sources, versions and handling limits are in `SWAYBOUND_MEDIA_DEPENDENCIES.md`.
- Separated short clock handshakes from potentially slow capture initialization. Stop now invalidates an in-flight start immediately; cleanup and ownership changes remain serialized. Added passive native media capability/permission checks and permission-only actions. Requesting access cannot start capture, and Start does not silently request missing media access. Native starts are foreground-gated.
- Added bounded pure PCM/ROI extraction, noise and pitch calibration, sound-onset rearm/cooldown, circular colour confidence, brightness baseline and invalid-data gates. Confidence and saturation remain measured metadata in `WorldInputFrame`. Synthetic audio/pixel fixtures use the actual processors, not pre-normalized substitute values. Raw audio/pixels are neither persisted nor uploaded. Media timestamps represent callback receipt, not hardware acquisition; future gameplay must stop/restart media at station and respawn boundaries.
- `MediaSensorDevice` owns recorder, camera, shared preview, plugin callbacks and foreground shutdown. Tests cover explicit permissions, no resource creation on probe/request, pending initialization cancellation, state/stream failure, stale input and quality. Studio exposes the media controls while location remains visibly unimplemented. Replay, native gameplay selection and audio ducking are still upcoming.
- Actual iOS 26.3 iPhone 16e simulator, final PID 86006: starting an ungranted microphone stayed stopped; synthetic hum calibrated to 750; clipped audio became degraded at quality 0; synthetic red hue produced 995; opposing colours degraded at quality 0; covered-camera brightness produced 63 after a lit baseline. Home was observed, then foregrounding the same process left capture stopped. Final screenshots, AX text and source hashes are in `docs/evidence/2026-09-08-media-studio/`. No actual microphone/camera capture or system permission dialog was exercised.
- Simulator QA found the missing-permission explanation aging into a stale-data message. Corrected it to persistent permissionRequired with no capture startup. Terminal media faults now leave the session stopped/interrupted. Main and clean-source analyzers and **180 mobile tests** passed after those fixes; the plugin analyzer passed separately. Installed main iOS build: 8.9 s. Source-only checkout `/tmp/swaybound-media-clean.9r20y92s` passed offline Pub resolution, tests and unsigned iOS build (32.6 s), plus initial Android APK build (27.1 s).
- Final dependency-manifest audit discovered inherited READ/WRITE_EXTERNAL_STORAGE and camera.any required=true. Removed storage permissions, explicitly replaced the inherited camera requirement and declared camera/autofocus/microphone optional. The clean Android build was repeated (4.8 s); merged output assertions check both permission removal and all four optional feature values. Final main Android output is also rebuilt and inspected. Dart/iOS source did not change in this Android-only correction.
- All 19 changed mobile/plugin source/dependency files match the staged index, main working copy and clean checkout. Personal iOS identity/Team file remains unstaged and byte-identical with SHA-256 `2fe6b2c25344c660c1f229837775097e2cb6ca9e04bacbdf7661f15028b061c7`. Backend and Web checks from earlier milestones are not counted as new runs. No push, PR, deployment, physical install, external message or purchase occurred.

Next: coarse location and normalized replay, followed by safe-station integration, official campaign/device labs, final art/audio, Android simulator execution and remaining community/moderation requirements. The complete local Goal remains active; this milestone is not whole-project completion.

## Milestone: optional coarse region acquisition (2026-09-08)

- Added a ninth-family foreground path with portable Swift/Kotlin region conversion and separate one-shot native collectors. Location access is requested explicitly; Start never grants it implicitly. iOS uses When In Use and a 3 km desired accuracy; Android declares only coarse access, with cancellable API 30+ single-fix collection and bounded API 24–29 updates. Permission changes, failure, stop and backgrounding release collection; a 15-second deadline provides a manual-seed explanation.
- Validates coordinate/accuracy/age bounds inside the native layer and emits only a decorative region seed in 0–1000. Source fix age is independently limited to 30 seconds; the output timestamp identifies seed derivation. No coordinates cross the app boundary or enter maps/reports/replay. The derived seed has a five-minute hold, invalidated by stop/recenter/clear. Public synthetic fixtures never count as physical positioning.
- Added typed payload bounds, location capability/access UI, one-shot synthetic seeds and tests for permission-only access, missing data, faults, invalid seed payloads, hold expiry and generation/clear barriers. Review caught a combined-start edge: slow media initialization could discard the only location event. Seed delivery now permits at most 15 seconds while retaining its original derivation timestamp, with a dedicated regression. Main and clean final analysis and **185 mobile tests** passed; plugin analysis passed.
- Swift and Kotlin use the same **21 public boundary fixtures** (the Kotlin runner is one JUnit test method). Final clean Kotlin tests passed offline. JUnit 4.13.2 and its Hamcrest Core 1.3 dependency are test-only, with provenance in the plugin README. No hosted Dart or existing lock versions changed.
- Source-only checkout `/tmp/swaybound-location-clean.c9xwaeey` passed offline Pub resolution, analysis, tests, unsigned iOS and Android APK builds. Initial native builds took 33.8 s / 32.4 s; final Dart-correction rebuilds took 9.4 s / 7.2 s. Main final builds took 10.9 s / 7.2 s. Final 18 changed source/fixture files match the staged index, main and clean copies. Both merged Android outputs confirm coarse-only location and optional location/media features with storage permissions absent.
- CUA exercised the actual iOS simulator system permission dialog: denied remains stopped, Allow Once alone remains idle, and explicit Start returns a derived value. The public simulated fixture 45.5,45.5 produced **904 / 1000 quality**. A changed simulated position did not update the held result until explicit restart. Returning from SpringBoard retained the earlier process 91995 and stopped state. Final-source process 96289 repeated the native 904 result and Stop; initial/final source manifests distinguish their evidence. Synthetic input separately produced 734. An earlier 0,0 injection was not corroborated and is not counted as a successful fixture check. See `docs/evidence/2026-09-08-location-studio/`.
- The personal iOS identity/Team file remains unstaged and byte-identical with SHA-256 `2fe6b2c25344c660c1f229837775097e2cb6ca9e04bacbdf7661f15028b061c7`. No push, PR, deployment, physical install or external message occurred. Web/backend behavior was unchanged, and their earlier checks are not presented as new runs.
- Full Goal remains active. Normalized input replay, native/synthetic/replay safe-station gameplay, Android simulator delivery, complete campaign/device labs, formal art/audio and the remaining local product features still require implementation and evidence. Physical location accuracy and native provider timeout behavior are not claimed by these simulator observations.


## Milestone: playable safe stations and normalized replay (2026-09-08)

- Added paused station transactions for all 15 catalogue input mechanisms. Static support and activation overlap gate entry; pure mechanism forks preserve player/time/unrelated state. Confirm commits only the selected mechanism and direct gate recipients. Cancel, background, input change and exit stop acquisition, including pending startup. Three-second grip holds preserve wind/ward effects and yield immediately to fresh input or upstream disable; pulses cannot repeatedly toggle gates.
- `StationController` owns native/equivalent/synthetic/replay selection, recorder/player and SensorSession cleanup. The UI exposes explicit access/start/stop/confirm actions, preview state and local clip copy/import. The immutable bounded input-only replay format preserves gaps, freshness age, sequence and quality; every played sample is labelled replay. It is bound to map hash, entity and station rules, carries no raw media/coordinates, and is not a full saved-game trajectory or automatic persistent library.
- Actual simulator QA found and fixed foreground button refresh and import TextEditingController disposal before its exit animation. The import widget regression reproduced the failure before passing the fix. Exit now awaits capture stop before returning to gameplay. Static analysis and **214 mobile tests** pass in main and a source-only checkout; no lock/dependency changes.
- Built both platforms in both checkouts. Main final iOS/Android builds: **10.3 s / 7.9 s**. Source-only `/tmp/swaybound-station-clean.263yoipq` passed offline Pub, analysis, 214 tests and final builds **10.9 s / 8.0 s**. Its personal signing file is replaced by the tracked baseline; all nine changed source/test files match. Detailed commands/hashes are in `docs/evidence/2026-09-08-stations/`.
- Authored **Safe station · replay trial** in the real local workshop UI: revision 2, a reachable Region constellation, and its connected paper gate. Exported map canonical hash **29a17fabc4754a7667c5b720dd52d26ae638ce77dee17a5d01aa1f26691fc9d3** matches fixed snapshot **585d083d-9602-4d4c-8008-06790edcae02** and the actual mobile run.
- Intermediate native acquisition process 4649 produced seed **904** from system-simulated Core Location, stopped on Home, and exported 2,874 normalized frames. Final-source process **11067** pasted/imported that clip, completed its replay, confirmed the gate opening, then used actual tap-to-hold movement to finish in **1 attempt / 26.3 s**. The local workshop received the same revision/hash with **Coarse region sample: replay**, not native. Playtest credentials were revoked afterward, with reports retained. Intermediate/final evidence is explicitly distinguished.
- Bulk keystroke injection of the long clip caused a UI-tool/Simulator busy state; targeted shutdown and normal Simulator-host restart recovered it without erasing data. A single system paste succeeded on the final build. The failed tool attempt is not counted as an import pass.
- Personal iOS identity/Team SHA-256 remains **2fe6b2c25344c660c1f229837775097e2cb6ca9e04bacbdf7661f15028b061c7**, unstaged. No physical install or remote operation occurred. Web/API source suites from earlier milestones are not claimed as rerun; local editor save/snapshot/result UI was exercised anew.

The full Goal remains active. Next work includes Android emulator execution, campaign/device-lab content, production art/audio and controls/progression, QR support and remaining local publication/moderation features. Physical sensor accuracy/comfort and public deployment remain explicitly deferred, not passed.

## 2026-09-08 — Mobile QR entry and Android cold launch

- Previous milestone is `4949b20`. Added an explicit rear-camera QR route with PIN fallback, bounded luminance conversion, independent Dart QR decoding, one decoder in flight and generation-based camera/decode cancellation. Recognized links return only after capture cleanup and still require the existing server/snapshot validation. Added no native permissions or network exceptions. OS URI registration remains separate.
- Flutter tooling added exactly `zxing2 0.2.4`, `charcode 1.4.0`, `fixnum 1.1.1`; no existing locked version changed. Resolved licenses are retained. Web's existing encoder generates committed public PNG fixtures; the mobile tests decode actual image pixels, including rotation/contrast/padding cases and a real isolate-decoder flow. No npm dependency changed.
- Main and source-only `/tmp/swaybound-qr-clean.oui7icm_` passed analysis and **228 tests**. Both built iOS/Android: main **12.6 s / 10.0 s**, source-only **36.1 s / 32.4 s**. Fresh Pub resolution was offline. Final production source/lock/fixtures match; the clean checkout uses tracked baseline signing and the user's personal signing file remains unchanged.
- Actual iOS simulator UI verifies the QR entry, explicit idle state, camera-unavailable message and return to PIN with prior results retained. Image fixture decoding is not a physical camera scan. Screenshots and source/build identities are in [mobile QR evidence](evidence/2026-09-08-mobile-qr/README.md).
- Resolved Android AVD creation: the Homebrew tools symlink caused the installed `avdmanager` to derive the wrong SDK root; a real versioned tools directory fixed it. The Qt NEON error occurred only under the execution sandbox, not in the authorized host environment. Created `Swaybound_API_36` using the already installed/licensed AOSP image, without changing the original symlink.
- Installed and cold-launched the final QR APK on that verified emulator (boot 29.241 s, app cold launch 3.001 s, PID 2213 retained on subsequent check). Final startup was headless with simulated camera and no host audio. Local port forwarding is configured; Android UI gameplay/download/report delivery are not claimed. CUA could not select standalone QEMU, and attempted IDE embedding encountered a changed user surface. The IDE's incidental generated JVM settings were preserved outside the repo. See [Android local operation](SWAYBOUND_ANDROID_LOCAL.md).

The full Goal stays active. Continue OS URI entry, Android UI validation, official levels/device labs, production artwork/audio, controls/settings/progression and remaining local community/moderation features. No remote operation or physical-device install was performed.

## 2026-09-08 — System playtest links without interrupting play

- Previous milestone is `edebb43`. Added iOS URL-scheme registration and an exact Android playtest intent filter using Flutter's built-in delivery. The app validates full initial/warm URIs before navigation. A separate bounded inbox keeps one pending valid link, coalesces duplicates, and waits for foreground Home without popping gameplay, scanner or sensor routes. Prefilled credentials still require explicit Load and verified-snapshot confirmation.
- Invalid links retain no raw error payload and show a dismissible Home notice. Initial navigation always creates the safe root instead of letting arbitrary URLs enter named-route fallback. The local flow remains debug-only; no public-domain association, new plugin, dependency, permission or network exception was added. The existing iOS camera usage explanation now includes QR scanning.
- Added **15** tests covering both platform route variants, cold and warm platform delivery, duplicates, pending replacement, background deferral, scanner/PIN retention, mounted-game preservation and explicit snapshot mismatch rejection. Main and source-only `/tmp/swaybound-links-clean.rk47kw5s` passed analysis and **243 mobile tests**. Both platform builds passed in both locations: main iOS/Android **10.7 s / 13.4 s**, source-only **33.7 s / 52.7 s**. Clean Pub resolution was offline; the source copy used baseline signing.
- Actual iOS UI confirmed OS cold-open prefill, a second link waiting while The first fold remained visible, opening it only after Exit level, duplicate suppression and dismissal of an invalid-link notice. All native checks used public non-issued fixture tokens. No new snapshot completion is claimed. Screenshots, commands and source/build hashes are in [system-link evidence](evidence/2026-09-08-mobile-links/README.md).
- The final Android APK installed on the verified AOSP API 36 emulator. Package-scoped VIEW/BROWSABLE cold launch resolved MainActivity in **3.516 s**; the next intent reached the existing instance with PID **2339** retained. Android UI interaction remains a separate outstanding check. Inspected app-only error logs contained only the platform ashmem deprecation message.
- Personal iOS identity/signing SHA-256 remains `2fe6b2c25344c660c1f229837775097e2cb6ca9e04bacbdf7661f15028b061c7`, unchanged and unstaged. No lockfile, Web/API source, remote state, deployment or physical device changed.

The full Goal remains active. Continue Android UI validation, gesture controls/settings/progression, sixteen official editor-authored levels and four device labs, formal Paper Theatre artwork/audio and reuse validation, and the remaining local public-level/moderation flows. Simulator and source tests do not constitute physical-sensor, comfort or public-deployment acceptance.

## 2026-09-08 — Persisted player preferences connected to actual play

- Previous milestone is `e2295d7`. Added app-owned immutable preferences, strict versioned file storage, serialized/coalesced saving, explicit failure retry and preservation of unreadable originals before reset. Home and Pause expose the same settings. Layout, tap-to-hold, system-aware reduced camera motion, tilt/rotation sensitivity, initial station input and haptics affect their actual runtime consumers. Levels pause and clear input when preferences change; settings do not alter physics, map hashes or normalized replay values.
- Motion gain now applies before clamping, retaining full positive/negative scale at low sensitivity. Native and synthetic sessions share it; other feature scales remain unchanged. Initial native selection probes only. Calibration stays temporary. Actual level events request supported foreground haptics, with a working disable switch; no physical feedback claim is made.
- Reproduced and fixed a camera occlusion regression introduced by combining large raised controls and reduced following: feet at 201.4167 px exceeded the 166 px visible limit. Necessary vertical tracking now keeps the traveller above the touch surface. New tests cover that interaction, mirrored simultaneous input, real file preservation/reopen, write races/failure, system preferences, haptics and motion/replay boundaries.
- Main and source-only `/tmp/swaybound-preferences-clean.btoe3qwn` passed analysis and **259 mobile tests**, including **16** new focused tests. Both platforms built in both locations: main iOS/Android **10.2 s / 11.0 s**, source-only **31.3 s / 40.9 s**. Clean resolution was offline. All 16 source/test files plus Pub manifest/lock match; formatting reports no changes. Removed only old QR/station temporary build caches to recover disk space, retaining source and evidence.
- Actual iOS changed all nine preferences, then cold-restarted from PID **34021** to **34682**. All values were restored in UI and corroborated by the local file. The restored large, raised, mirrored tap-to-hold controls completed The first fold in **1 attempt / 38.4 s** (including inspection time). Both landscape orientations were inspected. Explicit reset restored defaults and returned to the same paused game. Later reset AX omitted Flutter descendants, so that step is supported by screenshot/file evidence rather than an AX assertion. See [preferences evidence](evidence/2026-09-08-preferences/README.md).
- Installed the final Android APK on the verified AOSP API 36 emulator: cold launch **3.512 s**, PID **2481**. App-only error logs contained only the platform ashmem deprecation message. Android UI settings/persistence remain unverified. Personal iOS signing SHA-256 remains `2fe6b2c25344c660c1f229837775097e2cb6ca9e04bacbdf7661f15028b061c7`, unchanged and unstaged. No remote state, deployment, physical device, dependency or lockfile changed.

The full Goal remains active. Continue optional swipe-dash prototyping, campaign persistence and sixteen editor-authored levels/four device labs, formal Paper Theatre art/audio and reuse validation, Android UI journeys, and local public-level/moderation flows. Music controls await real game audio. [Preferences maintenance notes](SWAYBOUND_PREFERENCES.md) document storage, recovery, mapping and modification entry points.

## 2026-09-08 — Official journey, recoverable progress and two workshop maps

- Previous milestone is `191c8ac`. Added the app-owned official journey with a
  validated bundled manifest, chapter/stage selection, briefing, paused guide,
  actual completion unlocks, Next route replacement and independent local
  progression. Optional laboratories never gate story progress; all input
  origins earn the same progress. The currently authored bundle contains two
  story stages, with remaining content explicitly in progress.
- Separated curated map loading, pure progression/codec, file recovery,
  asynchronous save lifetime and UI. Stable IDs preserve unlocks when map content
  changes; best statistics are scoped to exact hashes. Alternating checksummed
  files, bounded parsing, coalesced writes, explicit retry and preservation before
  reset cover corruption and failed I/O. A successful read retry merges session
  completions while retaining the better saved results. Newer save schemas are
  preserved rather than implicitly overwritten.
- Authored Firstlight Quay revision 3 and Sway Channel revision 2 through actual
  local workshop tools, saves and exports. Bundled bytes match the downloads;
  TypeScript playable validation/canonical hashes match Dart. The first map
  teaches movement, ledges, checkpoints and hazards without sensor input. The
  second uses a fully shore-side station and the existing velocity-controlled
  rail for two jumps. No physics or mechanism rule changed to make the maps pass.
- Main and source-only `/tmp/swaybound-campaign-clean.ncmyyny8` passed analysis
  and **271 mobile tests**, including **12** new campaign tests. Both platforms
  built in both locations: main iOS/Android **9.7 s / 12.0 s**, source-only
  **33.6 s / 41.6 s**. Offline resolution passed; all 15 source/asset/manifest
  files match the clean copy and formatting reports zero changes. No dependency
  or lockfile changed. Fixed Material ink visibility on stage cards and malformed
  UTF-8 recovery during validation; test fixtures were corrected for actual goal
  overlap, existing rail semantics and observed route-animation completion.
- Actual iOS opened the journey/briefing/Firstlight, crossed the first block,
  triggered checkpoint recovery through Attempt 4, and reopened the stage guide
  while preserving pause. Tap to hold was restored to its initial off state.
  Cold restart **40086 → 41795** restored generation 1 / lastStage Firstlight /
  zero cleared stages from the real on-device file. No completion was seeded.
  Interactive completion, Next and a completed-save cold restart remain
  outstanding; their automated widget/file checks passed and are recorded
  separately. [Campaign evidence](evidence/2026-09-08-campaign/README.md) includes
  unchanged screenshots, AX text and source/artifact hashes.
- Final APK installed on the verified AOSP API 36 emulator and cold-started in
  **6.558 s**, PID **2605**. Android journey UI remains unverified. Personal iOS
  signing SHA-256 remains
  `2fe6b2c25344c660c1f229837775097e2cb6ca9e04bacbdf7661f15028b061c7`,
  unchanged and excluded. No remote operation, deployment, physical-device
  installation or external message occurred. Updated the readiness document to
  distinguish its historical pre-start table from the currently active Goal.

Continue the interactive campaign checks and remaining fourteen story maps/four
labs, formal Paper Theatre art/audio with the three-map reuse gate, Android UI,
optional dash prototype, local community/moderation and full delivery gates. This
is a local progress milestone, not completion of the full Goal. [Campaign
maintenance notes](SWAYBOUND_CAMPAIGN.md) describe persistence, recovery,
authoring and modification boundaries.


## 2026-09-08 — Shared Paper Theatre resources and Windridge Walk

- Added an original code-authored vector master and deterministic generator for
  **69 shared sprites**: connected solid tiles, thin ledges/platforms, directional
  spikes, seven traveller animation states, checkpoint/exit/gate, unique device
  signs, wind arrows, decorations and a repeating folded backdrop. Web caches
  canvas sprites; mobile caches scene-owned pictures. No hosted dependency or
  lockfile change. The root check verifies all generated bytes. The pack hash is
  `ab3b21cabf1545e6e548cba5aac20db72ca6ccbb54f1af412ecf5af02008dd7a`.
- Integrated both real renderers. The existing world/hazard geometry is retained;
  only checkpoint-visited and signed applied wind are newly exposed as read-only
  presentation state. Front decorations stay below active devices/hazards/player.
  Aligned backdrop seams and corrected axis/signed wind arrows during development.
- Authored **1-3 · Windridge Walk**, revision 2, using the local workshop. Its
  export matches the bundled V2 map and canonical identity
  `408e62b54c7a82893d43207d1a7135179b5fe7ec57fcbe960d02c5b9738b4591`.
  The story bundle now contains **3 of 16** maps. A normal-rule traversal test
  passes all four normalized origins, positive/negative wind and actual support
  checks with no deaths. Corrected the test/guide assumption: releasing direction
  brakes on ground, while air movement retains inertia. No movement rule changed.
- Main and source-only `/tmp/swaybound-art-clean.760klqg2` passed analysis and
  **274 mobile tests**. Two new tests actually rasterize the entire pack and cover
  component/animation resources; the third tests the new map. Main iOS/Android
  builds: **10.1 / 9.6 s**; source-only: **35.2 / 41.7 s**. Offline Pub succeeded;
  **400 production files** match byte-for-byte. Root checks passed **58 Web / 6
  API unit / 23 contract tests**, types, generated artifacts and builds.
- iPhone 16e / iOS 26.3 launched the new app as **PID 51527**. The editor saved
  versions and mobile full-hash review pages matched for all three maps; their
  actual start scenes are captured. Windridge's safe-area entry rule worked and
  the station paused the world. Native UI manipulation did not establish a
  confirmed nonzero wind result or completion; the preview was cancelled and
  tap-to-hold restored off. All three inspection playtests were revoked with zero
  reports. No new simulator completion is claimed.
- Android install/cold launch passed in **3.823 s**, **PID 2727**; Android visual
  interaction remains open. Personal signing hash remains
  `2fe6b2c25344c660c1f229837775097e2cb6ca9e04bacbdf7661f15028b061c7`
  and is excluded from the commit. Only old generated temporary build caches
  were removed to recover disk space; source/evidence were retained.

The three-layout reuse/start check passes, while **formal B art acceptance stays
open**: dynamic states/transitions, camera extremes, decoration joins and measured
rendering cost still need evidence. Review the floating half-cell spike mounting
appearance without changing its hit region. Remove the stale editor copy saying
mobile V2 playtesting is still being connected during the next UI pass. Continue
remaining thirteen story maps/four labs, branding/audio, local community and
moderation, Android UI, optional dash and delivery gates; keep the full Goal
active. See [art source guide](../art/paper-theatre/README.md) and
[exact local evidence](evidence/2026-09-08-paper-art/README.md).

## 2026-09-09 — Fixed-tick run replay and real workshop reports

- Fixed equivalent input disappearing when its panel is collapsed. Enabled held
  values now persist, with a visible Stop action; pause/death/retry cleanup stays
  in place. The regression failed before the fix and passed afterward. Removed
  the editor's obsolete message that mobile V2 playtesting is still being connected.
- Added an immutable, bounded 120 Hz movement/world-input replay adapter. It
  supplies intentions inside the ordinary fixed-step loop and never changes map
  geometry or player/world positions. Review precedes playback. Exhausted input
  stops without a pass; result codecs and Web presentation retain `replay` mode.
- Added reproducible Firstlight/Sway route examples and an exact-hash matching
  example button in the debug import page. Actual native JSON typing lost
  punctuation, and CUA paste timed out; the field disables smart punctuation and
  autocorrect, but native manual-paste success is not claimed. Matching examples
  use the same codec and explicit review. Station preview/confirmation replay
  remains a separate format; Windridge's wind-grace transaction is not covered.
- iPhone 16e / iOS 26.3, PID **63615**, loaded the real saved Firstlight revision 3
  and Sway revision 2 snapshots. Both completed in one attempt: **531 / 634 ticks**
  (**4.425 / 5.283 s**). Mobile showed the real local receipt, and the editor
  displayed the same version's report with Run replay; Sway also displayed
  Left/right tilt: replay. Both sessions were revoked afterward; captures contain
  no usable credentials. The cached Web contract required a Vite restart/reload.
- Main analysis and **285 mobile tests** passed, including 30/60/144 FPS replay
  comparison, conflicting live input, invalid/exhausted clips and import/result
  lifecycle. Root checks passed **58 Web / 6 API unit / 24 contract tests**, types,
  artifacts and builds. Main iOS/Android builds took **9.4 / 13.4 s**. Source-only
  offline resolution, analysis, 285 tests and both builds passed (**38.3 / 34.7 s**),
  with **405 production files** matching. Android installed and cold-launched in
  **4458 ms**; visual interaction remains unverified. Personal signing is unchanged
  and excluded. No dependency version or database schema changed.

Continue the full Goal: thirteen remaining story maps, four labs, the dynamic B
art/performance gate, branding/audio, Android UI, optional dash, local community
and moderation, security/recovery and delivery. These two native replay journeys
close their local result-loop checks, not physical sensors/comfort or the complete
project. See [run replay operation](SWAYBOUND_RUN_REPLAYS.md) and
[exact checks and screenshots](evidence/2026-09-09-run-replay/README.md).

## 2026-09-09 — Fixed publication versions and local moderation API

- Added separate public Author Profiles and permanent Publications with numbered,
  immutable submissions. Approved versions retain their original snapshot/hash
  and link after draft edits or later approvals. Shared saved-snapshot capture
  preserves the existing temporary playtest behavior and V1 support.
- Implemented independent moderator review, reason-required rejection,
  withdrawal/resubmission, author hiding, moderator blocking, public
  browse/search/filter/version history and private Community Reports with final
  resolutions. Public projections omit account contacts/private IDs and review
  metadata. User and Publication locks, composite foreign keys, partial indexes
  and immutable-state triggers protect races and status transitions.
- Applied migration `20260909010500_publications` to the local test and normal
  databases. Prisma reported no test-database schema difference. Final real
  database integration passed **34 tests** (12 new publication tests and 22
  existing regressions). Root checks passed **58 Web / 6 API unit / 24 contracts**,
  lint/types/generated artifacts and production builds; final API lint/typecheck
  also passed after the last verification additions.
- The compiled API's actual HTTP smoke used a separate loopback listener on
  **port 3001**, the test database and three verified fictional accounts. It
  approved two versions, retained version 1's exact hash, rejected unauthorized
  review, completed report retry/resolution and preserved independent hidden and
  blocked states. Its own accounts/mail were cleaned and listener stopped.
  Normal administrator settings were not modified.
- Restarted the normal port-3000 API after migration. Actual reads returned
  health/ready/public list **200** and anonymous moderator queue **401**. The
  normal public collection is empty. Personal signing SHA-256 remains
  `2fe6b2c25344c660c1f229837775097e2cb6ca9e04bacbdf7661f15028b061c7`
  and is excluded. No mobile source, external service or remote operation changed.

This is the API/persistence milestone, not a completed community client flow.
Continue with the Web author/public/moderator interfaces, fixed-map inspection,
mobile publication loading and correlated play results. The complete Goal remains
active, with **3/16 story maps**, four labs and all previously recorded remaining
art/audio/device/delivery work in scope. See [publication operation and contracts](SWAYBOUND_PUBLICATIONS.md)
and [the exact local evidence](evidence/2026-09-09-publication-api/README.md).


## 2026-09-09 — Community author, reader and moderator Web flows

- Connected the real Web Publish panel, public Author Profile, owner histories,
  anonymous community search/filter/detail, fixed map preview/version links and
  private reader reports. The shared Paper Theatre renderer draws immutable maps;
  the transport checks full document hashes before displaying them.
- Kept requests bound to the account and mounted page lifetime. Uncertain
  submission attempts retain the original request ID, revision and text in
  separate tab storage. Pending versions disable new submissions, and withdrawal
  clears stale pending feedback. Final report acknowledgements check the exact
  reported version UUID. Author cards separate latest Submission from public state.
- Added independent reviewer decisions and report handling. Actual browser testing
  exposed the need to manage a block after a report closes, so the API/UI now
  include a bounded blocked-Publication list and reason-required restoration.
  `latestSubmission`, `canResolve` and `canModerate` are explicit private-list
  metadata; all write authorization remains in the server store.
- Browser QA used three new verified fictional local accounts. It approved
  Firstlight v1, withdrew/rejected/resubmitted Sway through v3, saved and approved
  a distinct Firstlight v2 title, retained v1's original hash, exercised combined
  source/difficulty filters and public author pages, and copied an anonymous fixed
  version link. A reader reported the exact old Firstlight v1. The reviewer
  blocked and resolved it; author hiding survived later unblock and kept public
  access unavailable until the author explicitly restored the Publication. The
  reader's original resolution remained visible afterward.
- Only the fictional reviewer was appended to normal local `ADMIN_USER_IDS`,
  preserving prior entries. The compiled API was rebuilt/restarted; all accounts,
  mail and data stayed local. Browser QA ended signed out. Nineteen original
  screenshots/accessibility captures and independently hashed public documents
  are recorded in the evidence directory. Temporary API verification sessions
  were signed out; no credentials are committed.
- Final root checks passed **72 Web / 6 API unit / 24 contract tests**, generated
  art/fixtures, lint/types and production builds. The real dedicated test database
  passed **35 integration tests**, including blocked-stage recovery and independent
  capability/privacy cases. The saved normal-API evidence verifier passed. No
  dependency, migration or mobile source changed. Personal iOS signing remains
  `2fe6b2c25344c660c1f229837775097e2cb6ca9e04bacbdf7661f15028b061c7`
  and is excluded from this milestone.

Continue with public-level mobile loading and version-correlated completion
results. This Web milestone does not complete the full Goal: **3/16 story maps**,
four labs, dynamic B art/performance, branding/audio, Android visual interaction,
optional dash, security/recovery and delivery work remain in scope. Browser file
download completion and narrow-screen visual acceptance were not observed in
this desktop pass. See [community operation](SWAYBOUND_COMMUNITY_GUIDE.md),
[protocol changes](SWAYBOUND_PUBLICATIONS.md) and
[exact local evidence](evidence/2026-09-09-community-web/README.md).
