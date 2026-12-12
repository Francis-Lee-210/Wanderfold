# Wanderfold

Wanderfold is Team Journalocracy's COMPSCI 734 project: a mobile adventure where
phone movement and sound become part of the puzzles, paired with a Web workshop
for creating and sharing stages. Play the story on your phone, build a stage on
your computer, then send it to the phone to try it with real sensors.

This is Francis Lee’s personal archive of the original [University of Auckland
COMPSCI 734 team repository](https://github.com/UOA-CS734-S2-2026/project-implementation-journalocracy).
It preserves the team’s development history. The [collaboration archive](docs/collaboration/)
contains the original issue, pull request and review records.

![Wanderfold mobile home screen](art/wanderfold-mobile-ui/verification/home-844-2x.png)

This guide is for assessors and people trying the project for the first time.
**Swaybound** is the earlier project name still used in some folders and documents.

The instructions target the combined changes from **#142 and #145**. Use the
submission's final `main` revision containing both changes; see the
[version baseline](docs/WEB_MOBILE_TEST_GUIDE.md#version-and-source-baseline)
before starting. An older installed app or website may behave differently.

## Install and try the recommended deployed route

**Recommended: use [wanderfold.app](https://wanderfold.app) on your computer with
the native Mobile app on your phone.** Normal Mobile builds already connect to
the deployed service. You only need to install the app; no local server or
database is needed for this route. The computer and phone can use different
networks. Opening the website on a phone does not install the mobile game.

| What you want to do | Where to start |
| --- | --- |
| Install the Android or iPhone app | [Mobile installation guide](docs/DEPLOYED_MOBILE_TESTING.md) |
| Try the deployed website and connect your phone | [Deployed-service walkthrough](docs/DEPLOYMENT_RUNBOOK.md) |
| Build your first playable Web stage | [Exact beginner map recipe](docs/WEB_MOBILE_TEST_GUIDE.md#build-your-first-playable-stage) |
| Assess features with clear expected results | [Web + Mobile test guide](docs/WEB_MOBILE_TEST_GUIDE.md) |
| Finish the story or find a puzzle solution | [Complete Mobile walkthrough and Easter eggs](docs/MOBILE_WALKTHROUGH.md) — contains spoilers |
| Run your downloaded copy entirely on your computer | [Optional local setup](docs/SWAYBOUND_TEAM_PLAYTEST_GUIDE.md) |

### 1. Prepare the app and your device

You need Git, **Flutter 3.47.2 / Dart 3.13.2**, and Android tooling or a Mac with
Xcode for iOS. A physical phone is needed to try the real sensor interactions.
The [installation guide](docs/DEPLOYED_MOBILE_TESTING.md) covers prerequisites,
Android USB/APK installation, iPhone signing, emulator/simulator use and install
failures. Install the pinned Flutter SDK and the tools for your chosen platform
first; resolve the relevant issues reported by `flutter doctor -v`.

If you have not downloaded the repository yet:

```sh
git clone --branch main https://github.com/Francis-Lee-210/Wanderfold.git
cd Wanderfold
```

From the root of your downloaded repository:

```sh
cd apps/mobile
flutter --version
flutter doctor -v
flutter pub get --enforce-lockfile
flutter devices
flutter run --profile --target lib/main.dart -d DEVICE_ID
```

Replace `DEVICE_ID` with your phone's ID from `flutter devices`. Android phones
need USB debugging and computer authorization; iPhones need trust, Developer
Mode and a valid local Xcode signing team. For an emulator or simulator, omit
`--profile`. Keep the complete repository when downloading: the app also needs
files under `packages/`. Initial dependency downloads need Internet access.

**Expected:** installation finishes, Wanderfold opens in landscape, and Home
shows **Play Official Levels**, **Workshop**, **Settings** and **More**. The
bundled campaign can then be played offline without signing in. The default
build connects online Workshop features to the existing website; an older app
built for a local server must be rebuilt without that local override.

### 2. Play, create and test across devices

1. On Mobile, choose **Play Official Levels**. Wait for the two-second sound/
   headphones notice; on a fresh journey, watch or explicitly skip the opening
   story. Select **1-1 · Firstlight Quay → Start stage**.
   Try movement, short and held jumps, a checkpoint and the exit. Continue to
   **1-2 · Sway Channel** to try tilting the phone to move the ferry.
2. On your computer, open [Wanderfold](https://wanderfold.app), create/sign in to
   an account, open **My stages**, name your stage and keep **Glowworm gouache →
   outdoors**. Choose **Create stage**. The map starts empty: follow the
   [beginner recipe](docs/WEB_MOBILE_TEST_GUIDE.md#build-your-first-playable-stage)
   to paint Earth and place **Traveller start** and **Exit light**. Wait for
   **Authoring checks: Ready**, then **Save draft** and its revision acknowledgement.
3. Choose **Play → On this computer** to finish your map in the browser, then
   return to the editor. Choose **Play → On phone → Create playtest**, review
   the saved revision, and confirm **Create phone playtest** to display a QR
   code and six-digit PIN.
4. On Mobile, open **Workshop → Enter workshop playtest**. Scan the QR code or
   enter the PIN and choose **Load playtest**. Confirm the stage/revision, choose
   **Play verified snapshot**, and reach its goal. Check the matching
   result using **Refresh results** on the computer. A completion should appear
   as **Client-reported pass** for that exact snapshot.

The [step-by-step test guide](docs/WEB_MOBILE_TEST_GUIDE.md#web-to-mobile-round-trip)
explains what should happen at each step, including saving, reconnecting and
checking that the phone played the intended version.

## Local development and automated checks

If the deployed website is unavailable, you can still test your downloaded copy.
Start with the offline campaign, then use the local workshop for Web and
cross-device testing. A local setup has its own accounts, stages and PINs; create
a local test account instead of reusing a public-service playtest.
Use the same final source revision for local Web/API and Mobile. If the website
still presents the old theme choices, this local route also lets you assess the
updated source while recording the hosted-version mismatch.

| Test | How to proceed | Expected result |
| --- | --- | --- |
| Mobile by itself | Run the app with the installation commands above and choose Play Official Levels | Bundled stages, checkpoints and saved progress work without the website |
| Web on your computer | Complete [local prerequisites](docs/SWAYBOUND_TEAM_PLAYTEST_GUIDE.md#2-prepare-the-web-editor), then [start the local workshop](docs/SWAYBOUND_TEAM_PLAYTEST_GUIDE.md#3-run-the-full-local-workshop) | Local Web, API and Local Inbox start; you can register, save a stage and play it in the browser |
| Local Web + Android | Use a USB phone/emulator with ADB reverse, then rebuild Mobile for the local API using the [connection instructions](docs/SWAYBOUND_TEAM_PLAYTEST_GUIDE.md#connect-the-app-to-the-local-api) | A local QR/PIN loads its stage and the completion result returns to local Web |
| Local Web + iOS Simulator | Run the simulator on the backend Mac and build Mobile for the local API using the same connection instructions | The simulator can exercise loading and result delivery; it does not validate physical sensors |
| Physical iPhone during a website outage | Test its offline campaign and test Web locally on the computer | These two parts remain testable; the documented loopback setup does not provide a physical-iPhone round trip |

The [complete local guide](docs/SWAYBOUND_TEAM_PLAYTEST_GUIDE.md) supplies the
required Node/npm/Flutter versions, PostgreSQL preparation, commands in order,
local addresses, account/email verification, phone connection, troubleshooting
and shutdown. The usual local addresses are Web `http://127.0.0.1:5173`, API
`http://127.0.0.1:3000` and Local Inbox `http://127.0.0.1:8025`; follow the
addresses printed by the launcher if your checkout differs.

Starting local Web does not redirect an already installed phone app. The guide
includes the explicit local build command and how to return to the hosted
service afterward. Do not replace loopback with a Wi-Fi IP: the current app
accepts the documented local destination, not arbitrary HTTP network addresses.

<a id="continuous-integration"></a>

For automated verification, follow the
[commands and prerequisites](docs/WEB_MOBILE_TEST_GUIDE.md#automated-verification):
Web/API checks, the shared browser-game checks, Flutter analysis/tests, and the
separate database/browser suites. Record results against the version you ran.
When finished, use the [shutdown commands](docs/SWAYBOUND_TEAM_PLAYTEST_GUIDE.md#stop-and-retain-your-work)
to stop local services while keeping your test data.

## What you can explore

| Experience | What to try |
| --- | --- |
| Story campaign | Eighteen official stages across five chapters, with checkpoints, local progress and six connecting story sequences |
| Phone interactions | Tilt a ferry or bridge, turn toward a compass target, align a reflected beam, or use sound at listening stations |
| Personal controls | Adjust controls, sound, haptics and reduced motion in Settings |
| Web workshop | Create with Glowworm, Alpine or Round Door across eight scenes; place/connect mechanisms, resize, undo/redo, save and import/export |
| Saved Versions | Keep a named version while continuing to edit the working draft |
| Cross-device playtesting | Send a fixed stage snapshot to Mobile by QR/PIN and inspect its returned result |
| Community | Browse approved stages, author profiles, discussions, feedback and rankings; publication follows independent review |

Use a desktop browser at least **900 CSS pixels wide** for full editing.
The browser player provides equivalent controls for sensor puzzles; use a
physical phone to assess the actual motion and microphone experience.
In Web, open **Theme and scene** at the top of the palette for theme settings.
During browser sensor play, expand **Action & reach** for a mechanism's detailed
instructions; see the [browser sensor guide](docs/WEB_MOBILE_TEST_GUIDE.md#use-the-browsers-sensor-panel).
Paper Theatre content remains supported on Mobile but is intentionally unavailable
in Web authoring and computer play. Legacy Pixel maps remain supported for existing
content; Pixel is not a fourth new-stage theme. See
[content compatibility](docs/WEB_MOBILE_TEST_GUIDE.md#content-compatibility).

### Story and design

The journey follows a student learning to notice the world and find the colours
for a story of their own. Fourteen short campus tutorials use a comic print
style. Chapter 5 opens into a softer gouache world: glowworm caves, an alpine
ascent, a calm New Zealand scenic journey and **Beyond the Round Door**.

Touch controls move the traveller; marked mechanisms invite deliberate phone
movement or sound. Checkpoints and short retries encourage experimentation.
The desktop workshop gives creators room to build, while the phone lets them
experience their creations through physical interaction. Read the
[design overview](docs/DESIGN_OVERVIEW.md) for the story, visual choices and
supporting design records.

## If you need help

- **Sound puzzle has not started:** allow microphone access when prompted, then
  stay as quiet as possible during **Keep quiet 2s / Stay quiet for 2 s** until
  calibration finishes, including **Stay quiet while music returns.** when shown.
  Some Chapter 5 regions wait before allowing movement. The
  [quiet-calibration table](docs/MOBILE_WALKTHROUGH.md#exactly-when-to-stay-quiet)
  lists the affected places and what to do next.
- **A sensor reports an error:** follow the on-screen hint, check permission and
  retry. If requested, restart the game and allow calibration to finish again.
  Report a recurring problem with the stage, device and error message; keep your
  saved progress. See [permissions and recovery](docs/WEB_MOBILE_TEST_GUIDE.md#sensor-permissions-and-recovery).
- **QR scanning is unavailable:** enter the six-digit PIN instead. Both methods
  need a valid playtest and an Internet connection when loading it.
- **The map or returned result looks wrong:** use the
  [cross-device troubleshooting guide](docs/WEB_MOBILE_TEST_GUIDE.md#troubleshooting-across-components)
  to check the saved version, session and result status.
- **You are stuck in a stage:** the [full walkthrough](docs/MOBILE_WALKTHROUGH.md)
  explains every official stage, mechanism, story handoff and Easter egg.

The [version notes](docs/WEB_MOBILE_TEST_GUIDE.md#version-and-source-baseline)
identify the inspected changes and remaining device limitations. A source merge
does not update an installed phone app or confirm that matching Web/API versions
have been deployed. Include the tested versions when reporting a discrepancy.

## Technology and project structure

The Web interface uses **React and TypeScript**; the native Mobile app uses
**Flutter and Dart**. Both connect to the shared backend for online features.
Mobile also keeps its bundled campaign and progress on the device for offline play.

| Part | Main technologies |
| --- | --- |
| Mobile adventure | Flutter, Dart and Flame; Swift/Kotlin sensor integration |
| Web workshop | React, TypeScript, React Router and Vite |
| Shared game rules | Pure Dart simulation, also compiled for browser playtesting |
| Backend and accounts | Node.js, Fastify, TypeScript and Better Auth |
| Persistent data | PostgreSQL and Prisma |
| Verification | Flutter tests/analyzer, Vitest, Playwright and GitHub Actions |

JavaScript also appears in supporting scripts, documentation previews and the
compiled browser game runtime. Web/API application source uses TypeScript.

```text
apps/mobile/              Native game, campaign, platform projects and tests
apps/web/                 Browser workshop and community
apps/api/                 Shared backend and database migrations
packages/contracts/       Shared level formats and validation
packages/swaybound_sensors/ Native sensor integration
art/                      Artwork, production sources and attribution
docs/                     Guides, design records and test evidence
scripts/                  Build, local setup and verification tools
.github/workflows/        Automated checks
```

## My contributions

I worked on the Web workshop and its connection to Mobile. My work included
authoring guidance, named stage versions, support for larger maps and clearer
map boundaries, and more direct sensor controls during playtesting. I also
worked on the shared transport mechanisms and helped retain Mobile support for
Paper Theatre while retiring it from the Web workshop.

- Authoring guidance and version history ([#77](https://github.com/UOA-CS734-S2-2026/project-implementation-journalocracy/pull/77),
  [#79](https://github.com/UOA-CS734-S2-2026/project-implementation-journalocracy/pull/79))
- Larger maps, map boundaries and sensor controls ([#80](https://github.com/UOA-CS734-S2-2026/project-implementation-journalocracy/pull/80),
  [#81](https://github.com/UOA-CS734-S2-2026/project-implementation-journalocracy/pull/81),
  [#82](https://github.com/UOA-CS734-S2-2026/project-implementation-journalocracy/pull/82))
- Shared transport and Paper Theatre compatibility ([#141](https://github.com/UOA-CS734-S2-2026/project-implementation-journalocracy/pull/141),
  [#145](https://github.com/UOA-CS734-S2-2026/project-implementation-journalocracy/pull/145))

## Team and acknowledgements

Wanderfold was built by Team Journalocracy. The [development history](https://github.com/Francis-Lee-210/Wanderfold/commits/main/)
preserves contributors’ original commits. The [collaboration
archive](docs/collaboration/) records reviews and discussions, including work
that does not appear in the default branch’s commit log. See the art and audio
attribution links below for external sources.

## Assessment and further reading

The [Web + Mobile test guide](docs/WEB_MOBILE_TEST_GUIDE.md) provides actions,
expected results and a place to record Pass, Fail, Blocked or Not run. Its
walkthroughs can be followed using the deployed website and an installed app.
For actual completed checks, see the [dated evidence records](docs/evidence/);
each record identifies its revision, tested scenarios and remaining limits.

- [Project Wiki (in progress): research, user stories, decisions and meetings](https://github.com/UOA-CS734-S2-2026/project-implementation-journalocracy/wiki)
- [Project board](https://github.com/orgs/UOA-CS734-S2-2026/projects/10)
- [Architecture decisions](docs/adr/) and [domain glossary](CONTEXT.md)
- [Art attribution](art/paper-theatre/README.md) and [audio sources](art/audio/README.md)
- [Contribution guidelines](CONTRIBUTING.md) for people extending the project
- [Documentation language notes](docs/DOCUMENTATION_LANGUAGE.md) for retained bilingual and historical records

## Future plans

These are future directions, not features included in the current release.

1. **Expand the New Zealand journey.** Develop each scene in stage 5-3 into a
   complete standalone level, with a dedicated story and artwork inspired by
   its New Zealand setting.
2. **Refine animation and detail.** Improve character animations and polish
   visual and interaction details throughout the game.
3. **Offer more creative freedom in the Web map editor.** Expand editing
   flexibility and creator permissions so players can create and upload their
   own mods. Assess the feasibility of mod previews before committing to
   preview support.
4. **Explore anti-cheat features.** Investigate ways to detect cheating and
   improve the trustworthiness of gameplay results and community rankings.
