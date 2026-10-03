# Swaybound Team Playtest Guide

For the deployed Wanderfold service and Android/iOS builds from `main`, use the
[public API mobile guide](DEPLOYED_MOBILE_TESTING.md). The prototype instructions
below describe the earlier local setup. In the deployment branch, loopback
testing now requires an explicit
`--dart-define=SWAYBOUND_API_ORIGIN=http://127.0.0.1:3000` build/run argument;
omitting it selects `https://wanderfold.app`.

This guide is for trying Francis's prototype from
[Francis-Lee-210/Swaybound](https://github.com/Francis-Lee-210/Swaybound) on your
own computer and phone. You can start with the offline App, try the Web editor,
or connect the complete local workshop. The group has not yet decided to adopt
this prototype.

## Before you start

The author reports manually checking App levels **1-1 through 2-2**. Other
levels still need polishing, and **the author has not manually tested the Web
side**. The current campaign has 15 story stages and 4 separate device labs;
its menu skips number 2-2. Record the displayed stage title as well as its number
when reporting a problem.

Earlier development used a Mac with iOS and Android simulators. Those checks,
and the checks actually performed for this release, are recorded separately in
the [release verification record](SWAYBOUND_RELEASE_VERIFICATION.md). They do
not establish that all stages work on every phone. Windows/WSL setup and
physical-device sensor, camera, audio, performance and comfort checks remain
platform-specific trial work unless that record explicitly says otherwise.

### Pick the shortest useful route

| Your setup | App trial | Web/full workshop |
|---|---|---|
| Mac + iPhone | Build with Flutter/Xcode using your own signing team; start offline | Web/backend on the Mac; use an iOS Simulator for the documented linked flow |
| Mac + Android | Flutter + Android Studio; physical device or emulator | Web/backend on the Mac; Android can use a USB/ADB reverse connection |
| Windows + Android | Use native Windows Flutter + Android Studio for the offline App | Use a separate Linux checkout in WSL for Web/backend; this combination is not yet verified |
| Windows + iPhone | Building the native iOS App requires access to a Mac with Xcode | The WSL Web route remains available; there is no Windows-only native iPhone build route |

The app is an Android/iOS project. `flutter run -d chrome` and Windows/macOS
desktop App targets are not provided. **Play here** is the browser player inside
the separate React editor.

Initial toolchain and package installation needs internet access. Once built,
the bundled App campaign and labs need neither an account nor the API. Local
workshop data belongs to your own database; cloning the same code does not
create a shared group server or shared accounts.

### Clone the whole project

Run in Terminal on macOS or PowerShell on Windows:

```text
git clone https://github.com/Francis-Lee-210/Swaybound.git
cd Swaybound
git rev-parse --short HEAD
```

Keep the printed commit ID for feedback. Do not copy only `apps/mobile`:
it needs `packages/swaybound_sensors` from the same checkout. Use an ordinary
local development folder rather than a cloud-synchronised build folder.

| Tool | Required baseline | Needed for |
|---|---|---|
| Git | An installed Git client | Cloning and recording the revision |
| Flutter / Dart | Flutter `3.47.2` stable / Dart `3.13.2` | App, and compiling the Web player's shared game core |
| Node.js / npm | Node `24.20.0` / npm `11.19.0` | Web/API; not needed for an App-only trial |
| Android Studio and SDK tools | Use `flutter doctor -v` to check your local setup | Android builds, emulator or USB device |
| Xcode with an iOS runtime | macOS only; project iOS deployment target is 15.0 | iOS Simulator or an iPhone build |
| Bash, Python 3 and PostgreSQL 16 tools | macOS/Linux; WSL uses Linux tools | Local database helper and backend |

Get the matching Flutter SDK for your operating system/CPU from the
[official archive](https://docs.flutter.dev/install/archive), and put its `bin`
directory on your shell's `PATH`. Keep the pinned version: do not resolve setup
errors by changing SDK constraints, deleting lockfiles or running a broad
dependency upgrade.

## 1. Play the offline App

From the repository root, these commands work in macOS Terminal and Windows
PowerShell when that platform's Flutter is on `PATH`:

```text
flutter --version
flutter doctor -v
cd apps/mobile
flutter pub get
flutter devices
```

The version output should show Flutter `3.47.2` and Dart `3.13.2`. Resolve the
`flutter doctor` requirements for the platform you intend to use. You do not
need to configure the other platform to play offline.

### Android on Windows or macOS

Follow Flutter's [official Android setup](https://docs.flutter.dev/platform-integration/android/setup)
for Android Studio, SDK tools, device drivers where applicable, and device
authorisation. Use SDK Manager to prepare the requested SDK platform/build tools
and command-line tools; this project has been developed with an API 36 emulator.
Use Android Studio's bundled JDK; the project compiles Android code for Java 17.

For an emulator, create and start a phone in Android Studio's **Device Manager**.
For a physical phone, enable Developer options and USB debugging, connect it by
USB, unlock it and approve the computer's debugging request. If Flutter reports
unaccepted Android SDK licences, review them with:

```text
flutter doctor --android-licenses
flutter devices
flutter run -d DEVICE_ID
```

Replace `DEVICE_ID` with the intended Android device ID printed by
`flutter devices`; do not type the placeholder literally. These commands run
from `apps/mobile`. Keep the terminal attached while testing this debug build.
Press `q` in that terminal when finished.

The Windows command path here is native Flutter, not the repository's Bash
wrappers. An emulator's synthetic sensors are useful for debugging but cannot
establish how a real phone feels or whether its hardware is available.

### iOS Simulator on a Mac

Follow Flutter's [official iOS setup](https://docs.flutter.dev/platform-integration/ios/setup)
to prepare Xcode, its selected command-line tools and an installed iOS Simulator
runtime. This project uses Flutter's Swift Package Manager integration. Run
`flutter doctor -v` and resolve any native-tool requirements it reports.

From `apps/mobile`:

```bash
open -a Simulator
flutter devices
flutter run -d SIMULATOR_ID
```

Choose the simulator ID from the list. No personal signing team is needed for
the simulator. The simulator is useful for navigation, ordinary movement and
local API connections; real motion, compass, microphone/camera and other device
input still need separate hardware checks.

### Physical iPhone on a Mac

1. Prepare Xcode and your Apple account using the official iOS setup above.
   Connect and unlock your iPhone, trust the Mac, and enable Developer Mode if
   the device requests it.
2. Resolve `flutter pub get` first. From `apps/mobile`, run
   `open ios/Runner.xcworkspace`. Open the workspace rather than the `.xcodeproj`.
3. In `ios/Flutter/Signing.xcconfig.local`, create a local text file containing
   your own team ID:

   ```text
   DEVELOPMENT_TEAM = YOUR_APPLE_TEAM_ID
   ```

   The Debug/Release configurations optionally include this ignored file.
   Replace the placeholder; do not use another person's team, certificate or
   provisioning profile. You can also select your own team in Xcode's
   **Runner → Signing & Capabilities**, keeping any personal project edits local.
4. If Xcode cannot register `nz.ac.auckland.cs734.swaybound` for your team, set a
   unique Bundle Identifier in that same Xcode panel for your local build. The
   target's identifier is explicitly set in the project, so adding it to the
   optional signing file alone does not override it. Do not commit your personal
   bundle-ID change or signing material.
5. Select your iPhone as the Runner destination and use Xcode **Run**, or return
   to `apps/mobile`, run `flutter devices`, then `flutter run -d IPHONE_ID`.
   Keep the phone unlocked for the initial build/launch and keep the debug
   session attached while playing.

Use **Play official levels** for the offline trial. A physical iPhone cannot
reach the Mac's `127.0.0.1` API merely by joining the same Wi-Fi network. Use the
iOS Simulator for the local walkthrough, or the
[deployed mobile guide](DEPLOYED_MOBILE_TESTING.md) for public phone playtests.

### First App session

1. Open **Play official levels**, select **1-1 · Firstlight Quay**, read its
   briefing and choose **Start stage**. Story progress unlocks later stages and
   is saved on that device. Device labs are separate from the story sequence.
2. Move with the left/right touch controls and jump with the jump button. Holding
   jump goes higher than tapping. On a simulator with a keyboard, use A/D or
   Left/Right and Space; W/Up are not jump controls. R retries and Escape pauses.
3. Reach the rest lantern before trying a hazard. Death returns you to the
   checkpoint; Retry restarts the stage. Check that the exit and completion
   screen are clear, and that returning to the journey retains progress.
4. Try **Settings** from Home or Pause: control size/position, jump side,
   tap-to-hold, reduced camera motion, tilt sensitivity, music/effects and
   haptics. Settings preserve a paused run; choose **Continue** to resume it.
5. Try the next available stage. Stand on a gold activation mark or board the
   ferry/elevator, then follow the compact yellow hint. When access is needed,
   tap that hint for the device permission request. Keep the normal playing
   grip still during calibration.

The debug-only **Begin · The first fold**, movement test room and Sensor Studio
are diagnostic entries. They are optional; the normal campaign is the useful
starting point for player feedback.

### Permissions and device puzzles

| Input | What to try | Expected limitation or signal |
|---|---|---|
| Tilt/rotation | Calibrate at your comfortable playing grip, then tilt gently | A ferry/elevator starts input while boarded; neutral is required before departure |
| Compass | Follow the target bearing and hold steadily | Absolute heading varies with the physical device; a simulator does not validate it |
| Microphone | Stay quiet for the two-second calibration, then make the requested comfortable sound | Game audio pauses during microphone acquisition; denial or missing readings must not count as success |
| Camera | Use the rear camera's central area; show a clear colour or establish a lit reference before shading | Permission and useful light are required; camera scanning has a PIN fallback |
| Proximity/light/pressure | Use the named lab or mechanism on supported hardware | Availability varies; native ambient-light input is unavailable on iPhone |
| Coarse region | Request one foreground reading while stationary | No travel is required; denied/unavailable input should be reported |

Leaving the marked area/deck, pausing, backgrounding or finishing the mechanism
stops capture. The app processes microphone/camera samples in memory rather
than saving or uploading recordings; the region adapter passes a coarse seed
instead of coordinates. Ordinary phone gameplay does not provide the Web
editor's equivalent sliders as an automatic bypass. If the required hardware
is unavailable or permission is denied, record the hint and choose another
stage/lab that you can access. See [sensor interaction](SWAYBOUND_SENSOR_INTERACTION.md)
for the detailed mechanism behaviour.

<a id="2-try-the-web-sketchbook"></a>

## 2. Prepare the Web editor

Current team authoring requires a verified local account and the backend in
section 3. Public Community browsing and previous-draft export remain available
while signed out. Web still needs Node/npm, Bash and Flutter's Dart compiler
during startup/build, because it uses the same game simulation as the App.

### macOS Terminal, or a Linux shell inside WSL

From the repository root:

```bash
bash scripts/setup-node.sh
bash scripts/node-tool.sh npm ci
export SWAYBOUND_FLUTTER_SDK="/absolute/path/to/flutter-3.47.2"
bash scripts/flutter-tool.sh pub get
bash scripts/node-tool.sh npm run dev --workspace @journalocracy/web -- --host 127.0.0.1 --port 5173 --strictPort
```

Replace the Flutter path with your installed SDK. `setup-node.sh` prepares the
pinned Node/npm under this checkout's ignored `.cache/toolchains`; it does not
replace your system Node. If your shell already has the pinned Node/npm, you
may use `npm ci` and `npm run ...` directly. The Flutter wrapper always works in
`apps/mobile`; it does not install Flutter for you. Re-export the SDK variable
in each new terminal that starts or builds Web unless you configured its Dart
on `PATH`.

Open **[http://127.0.0.1:5173/](http://127.0.0.1:5173/)** in a desktop browser.
Use that exact address: `localhost` or a fallback port has different storage,
cookies and Origin. Start the local services in section 3, create and verify
an account, then choose **Create stage**. With the API stopped, the account
connection warning remains visible; previous browser drafts can still be exported.
The earlier anonymous sketchbook entrance has been removed from team authoring.

### Windows: separate WSL route for Web/backend

The Web start/build hooks invoke Bash, and the database helper imports the Unix
`fcntl` module. The repository's Node wrapper recognises macOS/Linux, not native
Windows. Do not paste the shell commands above into PowerShell or assume that
installing Git Bash makes the complete backend a native Windows application.

Use Microsoft's [WSL installation guide](https://learn.microsoft.com/en-us/windows/wsl/install)
if you want to try this route. Inside the Linux distribution, use a separate
clone under your Linux home directory, Linux Flutter `3.47.2`, and Linux
Node/Python/PostgreSQL tools. Run the Bash commands above there; do not reuse
Windows `node_modules`, `.dart_tool` or Flutter SDK files. Keep native Windows
Flutter and the Windows clone for Android builds.

Try the exact Web address from the Windows browser. Access from Windows to the
WSL listeners depends on the local WSL networking setup; this project's
Windows/WSL route has not been validated. If it fails, record which listener
is reachable from inside WSL and from Windows. Do not change the application's
loopback/Origin restrictions to make a connection error disappear. Linked
Windows/WSL-to-phone testing is also unverified; start with the native offline
Android route if you need a straightforward first trial.

### A useful 10-minute Web tour

1. In an account stage choose **Import** and select
   `apps/mobile/assets/levels/firstlight-quay.v2.json` from your clone. This
   gives you a complete map to inspect without building one from scratch.
2. Choose **Play here**. Move with A/D or Left/Right and jump with Space.
   Return to the editor, make a small terrain change, undo it, then play again.
   The player uses a copy of the current draft, including unsaved edits.
3. Try Brush, Select, the inspector, zoom/pan, Undo and Redo. Use the **?** help
   button for shortcuts. **New sheet** clears the current map as one undoable
   edit; it does not create another database project.
4. Import `north-garden.v2.json` for a sensor example. In **Play here**, move to
   the gold mark and use **Author sensor controls** for an equivalent compass
   input. These controls exercise authored behaviour, not your phone hardware.
   Ferries/elevators expose live hold-to-tilt buttons while you are on their deck.
5. Choose **Export JSON** and check that a file actually downloaded. Reimport
   that file and inspect your map. Browser recovery and database saving are
   different states; exporting keeps a portable copy even if storage is blocked.

Avoid opening the same account stage in multiple tabs during the first tour;
the editor deliberately reports cross-tab recovery conflicts. For detailed
authoring operations, use the [Workshop Guide](SWAYBOUND_WORKSHOP_GUIDE.md).

## 3. Run the full local workshop

Complete the Web setup first. The commands below use macOS/Linux tools; WSL has
the unverified limits above. Install PostgreSQL 16's command-line tools and
Python 3, then set `SWAYBOUND_PG_BIN` if `initdb`, `pg_ctl`, `psql` and `createdb`
are not on `PATH`. On Apple Silicon the helper also checks
`/opt/homebrew/opt/postgresql@16/bin`. It does not install PostgreSQL for you.

Use an absolute directory for your installation, for example
`export SWAYBOUND_PG_BIN="/path/to/postgresql-16/bin"`; this must contain the
tools, not a database data folder. Run as your ordinary user, not with `sudo`.
On Linux installations where versioned binaries are outside `PATH`, point the
variable at that installed version's `bin` directory.

From the repository root:

```bash
python3 scripts/local-db.py start
bash scripts/node-tool.sh npm run db:migrate --workspace @journalocracy/api
bash scripts/node-tool.sh npm run build --workspace @journalocracy/api
```

The helper creates only this checkout's ignored cluster on `127.0.0.1:55437`,
its `swaybound` and `swaybound_test` databases, and private `.env.local` values
when absent. It preserves existing settings. Do not copy `.env.example` over
the generated file: that example contains placeholders, not working secrets.
Migrations are an explicit step and must finish before starting the API.

Start all three application services from the repository root:

```bash
bash scripts/node-tool.sh npm run local:start
bash scripts/node-tool.sh npm run local:status
```

The launcher starts API, Web and Local Inbox together, with protected local logs
and a readiness check for each. Repeating `local:start` reuses an already running
managed set. It refuses occupied ports; stop any identified manually started
service terminal first. It never creates, migrates or deletes a database. Use
the addresses printed by `local:status`: existing private configurations may
choose an API port other than the fresh-clone default of 3000.

Web needs the Flutter SDK environment described above. The launcher uses the API
development watcher; restart managed services after configuration or migrations
change. If running the compiled API manually instead, rebuild and restart after
an API source edit.

Check the listeners:

```bash
curl -i http://127.0.0.1:3000/api/v1/health
curl -i http://127.0.0.1:3000/api/v1/ready
```

Both should return HTTP 200. Health returns `{"status":"ok"}`; readiness
returns `{"status":"ready"}` for database and mail-capture availability.
Separately open the [mail viewer](http://127.0.0.1:8025/) to check its UI.

### Account, saved map, phone run and returned result

1. At the [Web workshop](http://127.0.0.1:5173/), choose **Username**, **Email**,
   or **Username + email** and use a unique local password of 8–128 characters
   containing uppercase, lowercase and a digit, then repeat it in Confirm password.
   A username-only account can sign in immediately. For email registration, use a
   fictional address such as `playtester@example.test`, open Local Inbox and follow
   the verification link first. Sign in with either linked username or email and
   your password. **Account settings** lets you add/change login information with
   your current password. Email recovery becomes available after a real email is
   verified; a changed email requires confirmation and a fresh sign-in. No external
   mail is sent.
2. Choose **Create stage** in **My stages**. Import the bundled
   `firstlight-quay.v2.json`, then choose **Save draft** and wait for the
   acknowledged revision. Previous browser content is not assigned on sign-in. Use its preservation
   card in the signed-in collection to export it or explicitly import it into the account; both
   original recovery copies are retained.
3. Open **Phone playtest & results** and create a playtest. It fixes the saved
   revision for 24 hours. New unsaved edits do not change that snapshot. Keep
   this panel open so you can inspect the returned result.
4. Connect a supported App runtime as described below. On the App choose
   **Enter workshop playtest**, enter the six-digit PIN or paste its Swaybound
   link, then **Load playtest**. Review the title, revision and map identity
   before choosing **Play verified snapshot**. QR scanning is another input
   method where a real camera and the local connection are both available.
5. Finish the level through normal gameplay. Check **Light restored**, then
   **Saved on this device**, then **Received by the local workshop**. In Web,
   refresh the phone result panel and confirm the same snapshot/revision and
   result. A displayed PIN or downloaded map alone does not prove this whole flow.

Completed results are saved before sending and can retry after a connection
failure. Keep the original completion; do not create a new playtest just to
resend it. Expiry/revocation can stop delivery. Unfinished runs are not restored
after killing the app. The [mobile result guide](SWAYBOUND_MOBILE_PLAYTESTS.md)
explains the queue and recovery states.

### Connect the App to the local API

For this local procedure, explicitly build the app with
`--dart-define=SWAYBOUND_API_ORIGIN=http://127.0.0.1:3000`. The API remains on
loopback. A GitHub URL, LAN IP, Wi-Fi connection or QR code does not change the
compiled address. Ordinary builds now use the public Wanderfold service.

| App target | How it reaches the API |
|---|---|
| iOS Simulator on the backend Mac | Rebuild with `--dart-define=SWAYBOUND_API_ORIGIN=http://127.0.0.1:3000` |
| Android emulator or USB Android on the backend computer | Rebuild with the explicit loopback argument and map port 3000 with ADB reverse |
| Physical iPhone | Use the deployed public API guide, or play the bundled campaign offline; the Mac's loopback API is not reachable through shared Wi-Fi |
| Android attached to Windows with API inside WSL | Requires additional host/WSL connectivity; not validated here |

For Android, use the `adb` from your Android SDK's `platform-tools` directory.
With the API running on the same computer, run:

```text
adb devices -l
adb -s ANDROID_SERIAL reverse tcp:3000 tcp:3000
adb -s ANDROID_SERIAL reverse --list
```

Replace `ANDROID_SERIAL` with the intended emulator/USB-device serial. Recreate
the mapping after device restarts, and verify a real map download and returned
result. The previously recorded Android connection is an emulator case;
physical USB Android sensor and end-to-end trial results still need checking.
After testing, remove just this mapping with:

```text
adb -s ANDROID_SERIAL reverse --remove tcp:3000
```

Use a debug build for these linked tests. Internet access is declared in the
Android debug/profile manifests; this guide does not claim the current release
APK can perform online workshop flows. Do not expose the API or mail viewer on
`0.0.0.0`, change source validation to accept arbitrary hosts, or open a public
tunnel as part of this local trial.

### Optional community and moderation tour

The community is inside your local database, so a new checkout starts empty.
This feature's **Publish** action does not upload code to GitHub or create an
internet service.

1. Save an account-owned stage and choose **Publish**. Set a public byline,
   description and difficulty, then submit the saved revision.
2. To exercise review, create and verify a second fictional local account.
   While signed in as that account, open
   `http://127.0.0.1:3000/api/v1/me` in the same browser profile and copy only
   its public user `id`. Put that ID in `ADMIN_USER_IDS` in your private root
   `.env.local` (comma-separated if you already have local reviewers), then
   restart the API and refresh the Web account view.
3. As the second account, open **Review table**, inspect the fixed map and
   approve it or reject with feedback. Authors cannot approve their own stage.
4. Browse **Community**, inspect an approved version and copy its fixed-version
   link. Use App **Published stages** to browse it or open that exact link, then
   choose **Play this public version** through a supported local connection.
5. Check App **Public results** and the author's **Manage versions → Version N
   results**. This uses separate seven-day public result grants; temporary
   phone-test PINs and their result history are a different flow.

The [Community Guide](SWAYBOUND_COMMUNITY_GUIDE.md) covers hiding, reports,
moderator blocks and version history. Keep `.env.local`, inbox messages,
passwords, PIN/token links and raw result-queue files out of public feedback.

### Stop and retain your work

Export any browser map you want a portable copy of. From the repository root run:

```bash
bash scripts/node-tool.sh npm run local:stop
python3 scripts/local-db.py stop
```

These stop the managed application services and dedicated cluster without deleting
accounts, drafts or captured messages. Manually started service terminals still
require Ctrl+C. Next time, start the cluster and run `local:start` again. Browser recovery belongs to that
browser profile and exact origin; App progress belongs to its installed app.
Clearing site data, deleting the app, resetting an emulator or deleting `.cache`
can remove trial data. Use the [backend backup procedure](SWAYBOUND_LOCAL_BACKEND.md#private-backup-and-restore-verification)
before an intentional database reset or migration/recovery experiment.

## 4. Troubleshooting

| Symptom | Check or next action |
|---|---|
| Flutter packages will not resolve | Confirm Flutter `3.47.2` / Dart `3.13.2`, run Pub inside `apps/mobile`, and keep the full sibling package tree |
| Web says Dart or package configuration is missing | Resolve Mobile packages first and set `SWAYBOUND_FLUTTER_SDK` in the Web terminal; Node alone cannot build the player |
| `Unsupported platform`, Bash missing, or Python `fcntl` missing on Windows | Use native Flutter only for Android; use Linux tools and a separate WSL checkout for the documented Web/backend attempt |
| Native build has no device or is unauthorised | Recheck `flutter devices`, unlock/trust the phone, check USB debugging/Developer Mode and select the intended device ID |
| Xcode signing or bundle registration fails | Use your own team and, if needed, a unique local bundle ID; open `Runner.xcworkspace` and keep personal settings out of commits |
| Xcode cannot find the `Flutter` module after an interrupted launch | From `apps/mobile`, regenerate with `flutter build ios --debug --config-only --no-codesign --no-pub`, then build again in Xcode; see the [recorded recovery](../apps/mobile/README.md#xcode-after-an-interrupted-phone-launch) |
| Database tools are missing or port 55437 is occupied | Check `SWAYBOUND_PG_BIN` and `python3 scripts/local-db.py status`; find the existing process before stopping anything, and avoid running two checkout clusters on the same port |
| API reports missing tables or is not ready | Start the project database, run `db:migrate`, rebuild/restart the API and check `/api/v1/ready` plus the local inbox |
| Local Inbox does not open | Run `local:status` and `local:start` through the Node wrapper; the mail viewer is a separate service on 8025 and must be running |
| Verification mail never arrives externally | Refresh the local viewer at `127.0.0.1:8025`; this trial captures mail and sends none to external inboxes |
| Login/save receives an Origin error | Use exactly `http://127.0.0.1:5173/`, with the documented API ports; `localhost` or Vite's fallback port is different |
| Web port is occupied | Keep an existing correct server or stop that identified process; `--strictPort` deliberately refuses a silent change to 5174 |
| App cannot load a PIN or published stage | Check API readiness and the connection table; Wi-Fi alone is insufficient, Android needs its reverse mapping, and a physical iPhone has only the offline route here |
| Permission or hardware is unavailable | Read the yellow hint; grant only the feature you want to test in system settings, or use another accessible stage/lab and report the limitation |
| Map saves conflict or recovery is blocked | Export your visible version first, close duplicate editor tabs, then use explicit reload or save-a-copy options; no automatic merge occurs |
| A completion is saved but not received | Restore the original local connection and retry; check whether its session/grant expired or was revoked |
| A shared Dart change does not appear in Web | Rebuild with `npm run build:desktop-playtest --workspace @journalocracy/web`, then reload; Vite does not recompile Dart continuously |

## 5. Send useful feedback

Please focus on what happened while playing or editing: unclear goals,
uncomfortable controls, an unreachable exit, lost edits, confusing recovery,
sensor behaviour, performance, or setup steps that did not work. An issue is
useful even if you cannot suggest a fix.

Copy this into a GitHub issue or the group discussion:

```text
Title:
Commit (git rev-parse --short HEAD):
Route: offline App / Web sketchbook / linked workshop / community
Computer OS and browser (if Web):
Phone/emulator model and OS:
Stage number + title / imported map filename:
Input: touch / keyboard / native sensor / Web equivalent control
Steps to reproduce:
Expected result:
Actual result and exact visible error:
How often: once / sometimes / every time
Screenshot or short recording, if useful:
Suggested improvement, if any:
```

For an editor bug, attach the exported map when possible. For a linked result
bug, include the displayed revision/version and delivery state. Crop out local
email links, PINs/tokens, secrets, personal paths and unrelated screen content.
Report physical sensor input separately from simulator or equivalent controls.

## 6. Find the code or detailed guide

| Area | Start here |
|---|---|
| App home, campaign and levels | `apps/mobile/lib/main.dart`, `lib/campaign/`, `assets/levels/campaign.json`; [campaign guide](SWAYBOUND_CAMPAIGN.md) |
| Movement, collision and mechanisms | `apps/mobile/lib/gameplay/world/`, `lib/gameplay/movement/`; [runtime guide](SWAYBOUND_V2_RUNTIME.md) |
| Phone input and device bridge | `apps/mobile/lib/sensors/`, `lib/gameplay/input/`, `packages/swaybound_sensors/`; [sensor interaction](SWAYBOUND_SENSOR_INTERACTION.md) |
| Settings, progress and result recovery | `apps/mobile/lib/preferences/`, `lib/campaign/`, `lib/playtests/`, `lib/public_play/` |
| Editor model, canvas and browser recovery | `apps/web/src/editor/`; [Workshop Guide](SWAYBOUND_WORKSHOP_GUIDE.md) |
| Browser player | `apps/web/src/desktop-playtest/`, `apps/web/desktop-runtime/`; [Web README](../apps/web/README.md) |
| Accounts, database and HTTP | `apps/api/src/`, `apps/api/prisma/`; [API README](../apps/api/README.md), [local backend guide](SWAYBOUND_LOCAL_BACKEND.md) |
| Sharing, approval and reports | `apps/web/src/community/`, API `publishing/` and `public-play/`; [Community Guide](SWAYBOUND_COMMUNITY_GUIDE.md) |
| Shared JSON definitions and fixtures | `packages/contracts/`; [contracts README](../packages/contracts/README.md) |
| Art and sound | [Paper Theatre artwork](../art/paper-theatre/README.md), [audio sources](../art/audio/README.md) |
| Checks performed for this trial | [Release verification](SWAYBOUND_RELEASE_VERIFICATION.md) |

Paths beginning `lib/` or `assets/` in an App row are relative to `apps/mobile`.
The older design and evidence documents describe their dated milestones;
prefer this guide for present-day onboarding and the release record for what
was actually checked.
