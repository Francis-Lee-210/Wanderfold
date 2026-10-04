# Local Web and Mobile testing when the website is unavailable

For ordinary testing, use [the deployed service with Mobile](DEPLOYED_MOBILE_TESTING.md).
Use this guide to test a downloaded copy when the website is unavailable, or
when you need an independent local environment. Local accounts, stages, PINs
and results are separate from the hosted service. Initial tool and dependency
downloads still need Internet access; a site outage does not prevent them if
the package services remain reachable.

[README](../README.md) · [Web/Mobile test cases](WEB_MOBILE_TEST_GUIDE.md)
· [Deployed-service walkthrough](DEPLOYMENT_RUNBOOK.md)

## Choose the fallback you need

Use a complete final `main` checkout containing **#142 and #145**, following the
[source baseline](WEB_MOBILE_TEST_GUIDE.md#version-and-source-baseline). Build local
Web/API and Mobile from that same revision. This route is also useful when the
public service runs an older version: record the hosted mismatch, then assess
the integrated source locally. For an explicit pre-merge review, #145 at the
revision in the shared baseline already includes #142; record that exact PR
build separately from the final submission build.

| Available setup | What you can verify |
| --- | --- |
| An installed Android/iPhone app | Offline official stages, controls, sensors, checkpoints and local saves |
| macOS/Linux computer with the required tools | Local Web registration, stage editing/saving and browser playtesting |
| The local backend plus a USB Android phone/emulator | QR/PIN loading and completion/result delivery using ADB reverse |
| The local backend plus iOS Simulator on the same Mac | Simulated-device loading and result delivery |
| A physical iPhone and the local backend | Test offline Mobile and local Web separately; this loopback recipe does not connect the physical iPhone |

For a complete local round trip during a website outage, use the documented
Android USB/emulator route or the Mac's iOS Simulator. Do not claim a physical
sensor check from the simulator. If your only phone is an iPhone, record the
online cross-device scenario as Blocked until a reachable service is available.

## 1. Play the offline app

Install the normal app using the [Mobile installation guide](DEPLOYED_MOBILE_TESTING.md).
The bundled campaign and local settings/progress do not need an account or API.
Package installation needs Internet first. Use the ordinary `lib/main.dart`
entry point; development inspection targets are not the assessed campaign.

Open **Play Official Levels**, wait for the sound/headphones notice, and watch or
explicitly skip the opening story on a fresh journey. Choose **1-1 · Firstlight
Quay → Start stage**. Exercise
movement, jumping, a rest lantern, an intended failure and the final exit. Try
**1-2 · Sway Channel** for tilt input, then use the [walkthrough](MOBILE_WALKTHROUGH.md)
for microphone stages and quiet calibration. Close/reopen only after progress
has saved. Expected: official progress and settings remain on the device while
the website is unavailable. Workshop network failures during this offline test
do not by themselves indicate a campaign failure.

The campaign contains eighteen story stages in five chapters. The four bundled
device experiments and camera colour/brightness gameplay are retired. Older
records describing those experiences are historical, not current test routes.

<a id="2-try-the-web-sketchbook"></a>

## 2. Prepare the web editor

### Prerequisites and platform boundary

| Requirement | Purpose |
| --- | --- |
| Git | Whole-repository clone and revision recording |
| Node 24.20.0 / npm 11.19.0 | Web/API/contract workspaces |
| Flutter 3.47.2 / Dart 3.13.2 | Mobile and shared browser-game compilation |
| Bash | Repository wrappers and desktop-runtime build |
| Python 3 | Local PostgreSQL helper and asset/audio checks |
| PostgreSQL 16 command-line tools | `initdb`, `pg_ctl`, `psql`, `createdb` and backup tools |
| `lsof` | Local launcher ownership and readiness checks |
| Android SDK, or macOS/Xcode | Native Mobile build and device connection |

Use macOS or Linux for the shell commands below. On Windows, use a separate
clone inside the WSL Linux filesystem with Linux Flutter/Node/PostgreSQL tools
for Web/API; use a native Windows clone/toolchain for Android. Do not share
`node_modules`, `.dart_tool` or SDK binaries between them. Windows-to-WSL and
phone networking require separate validation; these instructions do not claim
that combined route has passed. Native PowerShell is not the full-backend route.

If you have not downloaded the project yet, clone the complete repository:

```sh
git clone --branch main https://github.com/UOA-CS734-S2-2026/project-implementation-journalocracy.git
cd project-implementation-journalocracy
```

If you already have a downloaded copy, open a terminal in that repository root.
For a Git clone, record `git rev-parse HEAD` there. For a ZIP, record its source
commit from GitHub and download date instead; it has no Git history. Continue
from the repository root:

```sh
bash scripts/setup-node.sh
bash scripts/node-tool.sh npm ci
export SWAYBOUND_FLUTTER_SDK="/absolute/path/to/flutter-3.47.2"
bash scripts/flutter-tool.sh --version
bash scripts/flutter-tool.sh pub get --enforce-lockfile
```

Replace the SDK path with your installed SDK. `setup-node.sh` prepares the pinned
Node/npm in ignored `.cache/toolchains`; it does not replace your system Node.
The Flutter wrapper runs inside `apps/mobile` but does not install Flutter.
Re-export the SDK variable in each terminal that builds/starts Web. If using an
existing pinned Node installation, the wrapper can use its `bin` directory via
`SWAYBOUND_NODE_BIN`; confirm both versions first.

Web is React/TypeScript. Flutter is required only to compile its shared Dart game
core. Stop here for dependency preparation; use the combined launcher below
instead of starting a second foreground Vite server.

## 3. Run the full local workshop

Install PostgreSQL 16 using the [official platform downloads](https://www.postgresql.org/download/)
or your OS package manager, and ensure `lsof` is available. If the
PostgreSQL executables are not on PATH, point the helper at their directory:

```sh
export SWAYBOUND_PG_BIN="/absolute/path/to/postgresql-16/bin"
python3 scripts/local-db.py start
bash scripts/node-tool.sh npm run db:migrate --workspace @journalocracy/api
bash scripts/node-tool.sh npm run build --workspace @journalocracy/api
bash scripts/node-tool.sh npm run local:start
bash scripts/node-tool.sh npm run local:status
```

Examples of PostgreSQL directories are `/opt/homebrew/opt/postgresql@16/bin` on
Apple Silicon or `/usr/lib/postgresql/16/bin` on some Linux installations. Use
the directory actually installed on your machine. Run as your ordinary user,
not root. Do not point this helper at another project's database cluster.

The database helper creates this checkout's ignored cluster at
`127.0.0.1:55437`, separate `swaybound` and `swaybound_test` databases, and private
root `.env.local` values if absent. It preserves existing settings and generates
local secrets. Do not overwrite the generated file with `.env.example`:
that template contains placeholders. Prisma loads the root local configuration;
migrations must succeed before starting the API.

`local:start` starts **API, Web and Local Inbox**, checks readiness and records
protected logs under `.cache/local-services/`. It does not initialize/migrate
or stop PostgreSQL. Repeating it reuses a running managed set; it refuses occupied
ports rather than killing another process. Stop a previously launched manual
Vite/API terminal with Ctrl+C before using it.

### Expected startup result

Use the URLs printed by `local:status`; an existing configuration may use a
different API port. Fresh defaults are:

| Service | Address | Expected result |
| --- | --- | --- |
| Web | `http://127.0.0.1:5173/` | Account/journey UI loads; API is reachable |
| API liveness | `http://127.0.0.1:3000/api/v1/health` | HTTP 200, `status: ok` |
| API readiness | `http://127.0.0.1:3000/api/v1/ready` | HTTP 200, `status: ready`; database/mail dependencies available |
| Local Inbox | `http://127.0.0.1:8025/` | Local captured account messages can be inspected |

Use `127.0.0.1`, not `localhost` or an automatically selected fallback port:
origins, cookies and recovery storage must match. Restart managed services after
configuration or migration changes. A readiness response does not prove a full
user journey.

### Account, saved map, phone run and returned result

1. Register at the local Web address. A username-only account can sign in without
   email verification. For email registration, use fictional local data such as
   `playtester@example.test`, open Local Inbox directly and follow its verification
   link. Local capture does not send external mail. New passwords need 8–128
   characters with an ASCII uppercase letter, lowercase letter and digit.
2. Follow the [beginner map recipe](WEB_MOBILE_TEST_GUIDE.md#build-your-first-playable-stage)
   at this local Web address: **My stages → Glowworm gouache / outdoors → Create
   stage**, paint the floor, and place **Traveller start** and **Exit light**.
   The starting map is empty. Wait for **Authoring checks: Ready**, then save
   and record **Saved · revision N**. Do not import an old Paper fixture.
3. Use **Play → On this computer** for a browser run. Then select the phone
   destination with **Play → On phone → Create playtest**, review the saved
   revision and confirm **Create phone playtest**. Keep its panel open.
4. Connect the app to this local API using the next section. In Mobile's Workshop
   menu choose **Enter workshop playtest**. Use **Scan workshop QR**, or enter the
   PIN and tap **Load playtest**. Confirm title/revision, select **Play verified
   snapshot**, then finish the level normally.
5. Confirm both saved-on-device status and server receipt for the same snapshot.
   Select **Refresh results** on local Web; expect **Client-reported pass** under
   the recorded revision after completing the stage.
   Use the [detailed test matrix](WEB_MOBILE_TEST_GUIDE.md#web-to-mobile-round-trip)
   for version isolation, retries and expected failures.

### Connect the app to the local API

Normal Mobile builds use the **public** service. Rebuild specifically for local
work; a QR code, Git pull or shared Wi-Fi does not change the compiled endpoint.
Start the local services first. For Android, establish the ADB mapping below
before launching the local app. For iOS Simulator, start the simulator on the
backend Mac. Use the real local API port. The API remains on loopback; do not
open it to a LAN or replace it with a Wi-Fi address for this recipe.

| Target | Connection |
| --- | --- |
| iOS Simulator on the backend Mac | The explicit loopback build can reach the Mac's local API |
| Android emulator or USB phone attached to the backend computer | Use the loopback build and ADB reverse below |
| Physical iPhone | This local recipe does not connect it: the phone's loopback is not the Mac's loopback. During a site outage, test offline Mobile and local Web separately |
| Android on Windows with API inside WSL | Additional host/WSL networking is required and remains separately unverified |

For Android, select the serial from `adb devices` and use the SDK's `adb`:

```sh
adb devices
adb -s ANDROID_SERIAL reverse tcp:3000 tcp:3000
adb -s ANDROID_SERIAL reverse --list
```

Use the configured port on both sides. Recreate mapping after a device restart.

Then, from the repository root with the prepared Flutter SDK:

```sh
bash scripts/flutter-tool.sh devices
bash scripts/flutter-tool.sh run --dart-define=SWAYBOUND_API_ORIGIN=http://127.0.0.1:3000 --target lib/main.dart -d DEVICE_ID
```

Replace `DEVICE_ID` with the intended device ID. These commands use debug mode,
which also works on emulators/simulators. The equivalent plain `flutter run`
command must be run from `apps/mobile`, not the repository root.

After mapping and building, register at local Web, save a new local stage and
create its phone playtest. Enter that local PIN on the phone (or scan its QR),
confirm the stage and complete it. The matching local Web panel must show the
returned result. A PIN created on the public site cannot substitute for this
local session.

Actual map loading and result receipt establish connectivity; an installed app
or visible QR alone does not. Remove the mapping when finished:

```sh
adb -s ANDROID_SERIAL reverse --remove tcp:3000
```

When the public service is available again, stop the local Flutter run, remove
the ADB mapping and rebuild without the local define. From the repository root:

```sh
bash scripts/flutter-tool.sh run --profile --target lib/main.dart -d DEVICE_ID
```

Omit `--profile` for an emulator/simulator. Make sure an IDE launch configuration
does not add the old local define back. Create a new public playtest on the
website; local accounts and PINs are not transferred. For physical-phone
performance checks use profile mode; debug/emulator runs are a different
evidence category.

### Optional community and moderation tour

Follow the [community test cases](WEB_MOBILE_TEST_GUIDE.md#community-and-fixed-versions)
with fictional local accounts. Review scenarios require a separately authorized
moderator and another author's submission. If those accounts are not available,
record moderation as Blocked and continue with ordinary editing and playtesting.
Self-review must be rejected; routine assessment does not require changing
production account roles.

### Stop and retain your work

From the repository root:

```sh
bash scripts/node-tool.sh npm run local:stop
python3 scripts/local-db.py stop
```

This stops services and the isolated cluster without deleting data. Manually
started terminals still need Ctrl+C. Start the database and managed services
again to continue. Browser recovery belongs to the original browser profile,
origin and account; server saves belong to the database.

For isolated backup/restore verification, consult the
[backend guide](SWAYBOUND_LOCAL_BACKEND.md). Never reset or delete an existing
cluster as an installation shortcut.

## 4. Troubleshooting

| Symptom | Check and recovery |
| --- | --- |
| Missing Flutter SDK | Set the absolute Linux/macOS SDK path for this shell and confirm `bin/flutter` exists; the wrapper does not install it |
| Node version mismatch | Use the prepared wrapper or the exact pinned Node/npm; do not change manifests/lockfiles to bypass the check |
| `Expected to find project root` | Plain Flutter commands run from `apps/mobile`; wrapper commands run from the repository root |
| `pipefail` or CRLF error | Run with Bash, then inspect the named file's line endings; convert only confirmed affected files, not every script blindly |
| Port already in use | Identify your existing manual listener, stop its terminal, then run `local:start`; do not kill unrelated services |
| `lsof` not found | Install it for your macOS/Linux/WSL environment before launching local services |
| PostgreSQL executable missing | Set `SWAYBOUND_PG_BIN` to the installed PostgreSQL 16 tools; it is not a data-directory setting |
| Missing tables/migration failure | Confirm the intended local config/DB, apply the committed migrations, then restart; do not erase the database |
| Web/API behavior differs from the guide after a source update | Stop the managed services, rebuild the API and restart from the same integrated checkout used for Mobile; pulling source does not replace running processes |
| Registration waits for mail | Open Local Inbox directly at 8025; local mail never reaches a real inbox |
| Phone PIN works nowhere | Confirm local/public destination and session expiry first; local and public servers have different sessions |
| Android cannot reach API | Confirm USB authorization, exact serial, explicit local build and reverse mapping |
| Permission/sensor error | Follow the [sensor recovery sequence](WEB_MOBILE_TEST_GUIDE.md#sensor-permissions-and-recovery) |
| Old Paper fixture cannot open in Web | This is intentional after #145. Use the retained-theme beginner map; Mobile compatibility is a separate check |
| API/browser test returns 429 | Respect the rate-limit window and isolate fixtures; do not disable protection or classify it as a server crash |

## 5. Verification

Run the [automated verification sequence](WEB_MOBILE_TEST_GUIDE.md#automated-verification)
only after local setup. Record source SHA, command, result and limitations.
The steps above are instructions and expected outcomes, not a claim that your
machine or every supported platform has already passed them.
