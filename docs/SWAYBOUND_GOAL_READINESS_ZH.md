# Swaybound: historical goal readiness

Initial audit: 2026-09-08. Local handover update: 2026-09-09. This English
translation retains the legacy `_ZH` filename so existing links remain valid.
It preserves a historical pre-start audit and goal template, **not current
instructions or present-day acceptance evidence**. Statements such as “no active
goal” and “dependencies not installed” refer to that audit. Current setup is in
[the local guide](SWAYBOUND_TEAM_PLAYTEST_GUIDE.md); implementation evidence is
in the [execution log](SWAYBOUND_EXECUTION_LOG.md) and its linked records.

Scope followed the [master plan](SWAYBOUND_MASTER_PLAN_ZH.md). The user had
authorised implementation on an independent branch, choosing B, Paper Theatre,
first and E, Refined Pixel Ruins, as a prompt fallback if production proved
unworkable.

**The authorised run was local implementation and verification only:** simulator
work overnight, physical-device testing with the user in the morning. Local
commits were allowed; pushing, creating/editing remote Issues or PRs, merging,
deploying, public tunnels and cloud resources were excluded. External release
required an explicit subsequent instruction after testing. Physical-device and
public-service acceptance were follow-up stages, not overnight completion gates.

## 1. Historical pre-start readiness

| Item | Observed at the time | Action before starting |
| --- | --- | --- |
| Branch / directory | `feat/swaybound-complete-project`, `3-Assignment/swaybound`; uncommitted docs and iOS configuration changes | Preserve them, commit only owned work, exclude personal signing changes from milestones and leave other worktrees alone. |
| Node / npm | Default `26.0.0` / `11.12.1`, instead of repository `24.20.0` / `11.19.0`; the Homebrew `node@24` link also ran 26 | Prepare matching runtimes and verify actual version output; do not lower project constraints. |
| Flutter / Dart | Default `3.44.8` / `3.12.2`; metadata in `/tmp/journalocracy-flutter-3.47.2` reported `3.47.2` / `3.13.2` | Verify SDK provenance, actual execution and dependency resolution; use a durable location if needed instead of trusting a version file or temporary directory. |
| Dependencies | Fresh checkout lacked `node_modules`, `.dart_tool`, Pods and other generated output | Install/generate from lockfiles; check caches, downloads, scripts and write permissions. |
| iOS | Xcode 26.3, CocoaPods 1.17.0; first-launch check passed; iOS 26.3.1 Simulator runtime was enumerable but not running | Build/launch on Simulator overnight; defer physical signing, installation and launch until morning. |
| iOS identity | Runner Debug/Profile/Release already had a Team and `nz.ac.auckland.cs734.swaybound`; display name remained `Journalocracy Mobile` | Preserve existing edits and personal Team; identity fields do not prove certificate/signing success. Unify the display name during branding. |
| Android | SDK 36, Build Tools 36, NDK 28.2 and JDK 21 available; no system image or AVD installed | Select explicit SDK/JDK paths, obtain needed images and handle any actual licence prompts. |
| Database | PostgreSQL 16.13 tools and an existing stopped cluster; Docker absent | Use an isolated project development/test database or cluster and port; protect existing data and do not require Docker first. |
| API / configuration | Health-endpoint foundation only; example environment had HOST/PORT without full Prisma/auth/database implementation | Implement templates, random local secrets, migrations, seed, transactions and real database tests. |
| Storage / power | About 47 GiB available; plugged-in sleep setting was `sleep=0` | Limit parallel simulators/build copies, monitor space and keep power/network available with runtime sleep prevention. |
| Goal / usage | No active goal; the queried ordinary weekly window was 16% used, 84% remaining | Refresh before starting. This was neither reserved capacity nor a guarantee of overnight availability; do not buy/reset usage automatically. |

A simulator query failed in the sandbox but succeeded as a read-only external
query. This called for an execution-permission check, not a diagnosis of broken
Xcode. None of the observations proved the checkout's full checks had passed.

## 2. Technical preflight before the overnight run

The agent was to perform these checks; the user would handle actual local system
authentication. Physical phones and cloud accounts were outside this preflight.

1. Verify target path, branch, uncommitted changes and actual Git metadata
   location; establish that local commits on the intended branch are possible.
2. Print Node/npm/Flutter/Dart/Java versions using explicit paths and compare
   with the [Foundation baseline](FOUNDATION_MAINTENANCE_NOTES.md).
3. Install dependencies, then run `npm ci`, `npm install-scripts ls` and
   `npm run check`; in `apps/mobile`, run `flutter pub get`,
   `flutter analyze --no-pub` and `flutter test --no-pub`. These were not run by
   the historical documentation edit itself.
4. Start Web/API and actually visit the page and health endpoint. Verify browser
   control, screenshots and local ports. Check source/SDK cache writes, package
   downloads and necessary service operations separately.
5. Build and launch once on iOS Simulator and build Android debug once. Record
   Android emulator launch separately. A build is not a launch; do not target a
   physical phone overnight.
6. Exercise mechanisms and permission failures using synthetic input, replay and
   equivalent touch input. Missing simulator hardware is not product failure,
   and simulated input is not proof of a real sensor test.
7. After starting isolated PostgreSQL, verify connectivity, writes and rollback.
   Add migration, authentication and API integration evidence as implemented;
   never mark them passed in advance.

Passing this preflight only resolves known overnight tooling obstacles. New
native plugins still require simulator build regression checks. Physical
permissions and signing remain morning work.

## 3. Xcode identity and morning device testing

This was not an overnight prerequisite. Select a specific iOS Simulator, not a
generic physical iOS target or archive. Do not create development certificates
or change Keychain permissions for a simulator run.
[Apple: simulated or physical devices](https://developer.apple.com/documentation/xcode/running-your-app-on-simulated-or-physical-devices).

In Xcode, select **TARGETS → Runner → Signing & Capabilities** and inspect Team,
Bundle Identifier and Automatically manage signing for Debug/Profile/Release.
The recorded project already had a Team and `nz.ac.auckland.cs734.swaybound`.
Bundle Identifier is application identity, Team is signing identity and Display
Name is the Home-screen label. Changing the bundle identifier does not solve a
Keychain password prompt.
[Apple: bundle identifiers](https://developer.apple.com/documentation/xcode/changing-the-bundle-identifier).

RunnerTests retained its original test identifier; later cleanup should preserve
its derivation from the app identity. The historical read-only check established
project/Info.plist syntax only, not build-setting resolution, certificate
validity or physical installation.

| Prompt | Stage | Preparation |
| --- | --- | --- |
| Administrator authentication | Installing/updating development tools or components | Finish required installation; Xcode first launch had already passed. |
| Apple Account login/verification | Account, Team, certificate and provisioning | Confirm the account and usable Team in Xcode for this project. |
| `codesign` access to a development private key | Physical-device development signing | The user handles the local system dialog; after checking the requesting program and project key, they may select Always Allow for that access. |
| Trust computer, Developer Mode, device unlock | Connection, installation and debugging | Connect the selected phone in the morning and complete prompts before testing install/launch. |
| Camera, microphone and other app permissions | First use of each feature | Trigger and test as implemented; an old test room cannot pre-authorise every new permission. |

Apple distinguishes Allow Once from remembered Always Allow access. Repeated
one-time approval may cause repeated prompts, but no single choice guarantees
all future signing cases will work.
[Apple: Keychain access](https://support.apple.com/en-gb/guide/keychain-access/kyca1243/mac).

Use the actual Flutter/command-line route and signing setup to verify **sign →
install → launch**; repeat if needed to check remembered authorisation. A GUI-only
Xcode build does not prove the command-line path. Keep the local Team and signing
configuration stable instead of repeatedly creating certificates.
[Apple: Developer Mode](https://developer.apple.com/documentation/xcode/enabling-developer-mode-on-a-device).

The user enters passwords in system UI, never in chat, scripts, logs or the
repository. Authorise only required signing access, not unrestricted access to
the whole Keychain. If an unexpected signing prompt occurs overnight, check for
an accidentally selected physical target and return to Simulator instead of
repeatedly reopening the same prompt.

### Historical morning checklist — all Not run

These commands were prepared for the user-assisted physical test; the document
edit itself performed no device operations. After trust, Developer Mode and
signing checks, select a verified SDK from the repository root:

```bash
export SWAYBOUND_FLUTTER_SDK=/tmp/journalocracy-flutter-3.47.2
bash scripts/flutter-tool.sh --version
bash scripts/flutter-tool.sh devices
bash scripts/flutter-tool.sh run --debug -d '<verified-device-id>'
```

Replace the placeholder with the selected physical device's full ID from
`devices`, never `all` or a simulator ID. `run --debug` builds, installs and
launches; physical iOS needs working signing. Options had been checked against
local Flutter 3.47.2 source, which did not establish installation success. If
the temporary SDK no longer exists, select an installed SDK at the required
version. Preserve Team, identity and saves; do not uninstall/reset progress to
prepare a test.

Record device, OS, source revision, action and result before changing Not run to
Pass/Fail. Keep unavailable tests Not run with a reason. At that time Sensor
Studio used **Start selected source** and **Recenter / restart**; safe stations
used **Start input**. Stop one source before switching to another.

**Historical feature scope:** the table below predates retirement of device labs
and camera colour/brightness gameplay. Use [the current test guide](WEB_MOBILE_TEST_GUIDE.md)
for present-day acceptance rather than expecting these retired entries.

| Item | Historical action and observation | Status |
| --- | --- | --- |
| Install / offline entry | Launch the explicit device ID, open Play official levels, inspect four chapters and four independent device labs. Fresh saves unlock the main story sequentially; labs did not require completion. Do not fabricate progress. | Not run |
| Touch / recovery | In 1-1, compare short/held jump and simultaneous movement/jump; touch a lantern, verify death restores it, and confirm pause/background return clears held input. Record accidental touches, occlusion and grip discomfort. | Not run |
| Tilt | In debug Home's Sensor Studio, select Left/right tilt → Native API, explicitly Start, calibrate neutral grip and tilt both ways. Recentring must not reuse the old neutral point. Then solve the unlocked 1-2 crossing in gameplay. | Not run |
| Relative rotation / heading | Start each source separately. Check relative turning from neutral versus magnetic heading/quality. Record unavailable or unreliable hardware without substituting synthetic evidence. | Not run |
| Sound | Authorise and start Relative sound level; stay quiet about two seconds, then use a comfortable soft voice. Separately test Sound rhythm with distinct gentle taps. Values are relative to the background; no shouting or continuous voice is required. | Not run |
| Camera | Start Camera colour and fill the central sample area with the [RGB reference cards](../apps/web/public/reference-cards/index.html); separately test Camera brightness with Light for about a second, then Dark. Record lighting, reflection and auto-exposure. Numeric colour tests do not prove live recognition. | Not run |
| Denied access / capture stop | Deny a media permission and verify no automatic capture. Test the historical equivalent-input route for an unlocked mechanism. Background capture must stop and require explicit Start after return; ordinary movement must not silently continue capture. | Not run |
| Independent labs | Follow the historical proximity, ambient light, pressure and region guides. Record capabilities and equivalent routes. Pressure used a sample then Ballast adjustment; iOS lacked standalone ambient light and camera brightness was not a substitute. No squeezing the phone, climbing stairs or travelling was required. | Not run |

Official stages, labs and their guides were bundled for offline testing. At the
time, the online workshop used a fixed local address that required separately
verified phone-to-Mac connectivity: `127.0.0.1` on a phone means the phone.
Same Wi-Fi, QR scanning and successful installation did not prove connectivity.
This checklist did not cover public deployment or establish device downloads
and result uploads. The current recommended hosted workflow is documented
separately.

## 4. Conditions and explicit deferrals for that run

- **Continuously available computer:** keep power, network and work directory
  available, enable Prevent sleep while running, and verify any required GUI
  automation remains usable when unattended. A dark screen or awake computer
  is not itself proof of automation access.
  [Recorded OpenAI settings reference](https://learn.chatgpt.com/docs/reference/settings).
- **Devices:** simulators overnight; deliver morning installation, tilt, turn,
  camera-cover, sound and grip-comfort checks. No pre-bed phone trust/signing
  requirement was imposed.
- **Deployment:** no cloud account, production database or paid mail service
  required. Web/API/PostgreSQL and development mail capture ran locally.
  Deployment materials could be written, but no release, cloud creation or mail
  to external recipients was authorised.
- **Git / external writes:** local implementation, checks and commits on the
  independent branch; local issue notes. No push, remote Issue/PR, merge,
  deployment or public tunnel until testing and explicit further instruction.
- **Usage budget:** the user must state any goal budget; do not invent a token
  count. A goal is neither a scheduled dawn stop nor an overnight guarantee.

A goal retained the existing sandbox and approval boundaries; it did not grant
extra permissions. Actually exercising dependency downloads, tool caches, Git
metadata, services and simulators was more useful than merely changing modes.
Local verification did not prohibit necessary dependency downloads, reading
references or previously authorised asset generation; product services/data
remained local.
[Recorded OpenAI long-task reference](https://learn.chatgpt.com/docs/long-running-work).

## 5. Decisions delegated within the historical scope

Keep the chosen module boundaries and stack, with Swaybound as the working name.
The agent could unify characters, icons, fonts, palette, animation and mechanism
appearance. After B's first production trial plus two targeted revisions, retain
it or switch to E using the same maps and acceptance requirements. Lack of
physical evidence alone did not invalidate an art style.

Follow the full master plan: mobile platform game, tile workshop, five main
sensor categories and separate labs, the original four-chapter/sixteen-stage
target, real database/identity, sharing/publication, assets and maintenance docs.
Implement and verify sharing, review, accounts and mail locally rather than
removing them because deployment was deferred. Complete a local cross-device
slice before expansion; unattended execution was no reason to reduce the scope
to a static demo or tilt-only game.

The plan divided work by game, editor, API and integration, with one maintainer
coordinating shared contracts, lockfiles and core asset lists. Every reviewable
milestone needed commits, command results, screenshots/runtime evidence, next
steps and actual blockers. Continue independent work; report overall blocking
only when remaining work truly depended on external conditions.

## 6. Historical goal template

The following is an English translation of the original launch template,
including its local-only constraints. **It must not be replayed to create another
goal.** No deployment accounts or physical-device prerequisites were required
for that local work. A goal should state outcomes, constraints and evidence.
[Recorded OpenAI goal reference](https://learn.chatgpt.com/docs/long-running-work).

> On `feat/swaybound-complete-project` in
> `/Users/LITC/Documents/COMPSCI 734/3-Assignment/swaybound`, implement and verify
> Swaybound locally according to `docs/SWAYBOUND_MASTER_PLAN_ZH.md` and
> `docs/SWAYBOUND_GOAL_READINESS_ZH.md`. Preserve the mobile foundation,
> uncommitted plan and existing iOS identity edits. Deliver the mobile platform
> game, tile workshop, multiple sensor mechanisms, chapters, real backend and
> database, sharing/publication, branding/art and maintenance documentation.
> Keep modular boundaries, versioned contracts, a 32-logical-pixel grid, V1
> compatibility and Space as the only keyboard jump key.
>
> Try B Paper Theatre first: build three editor maps with a small production kit
> and verify them in the runtime. If the recorded production gates still fail
> after two targeted revisions, switch to E pixel art without rebuilding gameplay
> or level data. Decide routine creative/engineering details without requesting
> authorisation already given.
>
> Verify the environment and baseline, then develop modules with explicit
> interfaces while continuously integrating, reviewing, testing, fixing and
> recording milestones. Local code, necessary dependencies, asset creation,
> services, tests and commits are allowed on the independent branch. Protect
> other directories and personal signing. Use simulators overnight; physical
> sensors, device installation and comfort testing wait for my participation in
> the morning. Keep product services and test data local. Do not push, create or
> edit remote Issues/PRs, merge, deploy, open public tunnels, create cloud
> resources or send external mail. Wait for my explicit instruction after tests
> before entering the PR/deployment phase.
>
> Completion requires source-revision-linked local evidence: create/save a map
> in the editor, load the same snapshot in Simulator, play it to completion and
> return a result; runnable official levels/mechanisms; synthetic/replay/equivalent
> input and permission-failure checks; iOS/Android builds and simulator launch;
> real local PostgreSQL transactions, identity isolation, save/recovery and
> sharing/review flows; reproducible setup/maintenance docs. QR decoding may use
> image fixtures, while real-camera scanning remains a morning check. Native
> adapters still need implementation; synthetic input is not native evidence.
>
> Goal completion means this local scope passed. Physical-device/public-service
> acceptance stays explicitly deferred, neither blocking the overnight run nor
> marked passed. Do not finish early because dawn arrives, docs exist or one
> module is done. Deliver runnable output, exact verification, limitations, a
> morning device checklist and places to continue changes. Complete missing
> local checks or report their actual blockers.

The template set no token budget, start time or automation. Tool permission
prompts could still occur. Local success did not establish physical/public
acceptance; later release had to follow the user's test-then-explicitly-continue
sequence.
