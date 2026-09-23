# Shared Paper Theatre artwork: local evidence

This milestone starts from `29512ab` on `feat/swaybound-complete-project`.
It adds the common artwork master, generator and client adapters, and the third
editor-authored story map. The [verification record](verification.json) identifies
the exact production files and pack hash. It does not mark the full Goal or the
production art gate complete.

## Checks actually run

From the repository root:

```sh
bash scripts/node-tool.sh node scripts/generate-paper-art.mjs
bash scripts/node-tool.sh npm run check
git diff --check
```

The root check passed: 69 shared resources / 73 generated files match, 58 Web
tests, 6 API unit tests, 23 contract tests, type checks and workspace builds.
See [root output](root-check.txt). No API integration suite was rerun because
this change does not alter API or database behaviour; real local saves/loads
below are separate UI observations.

From `apps/mobile`, with `/tmp/journalocracy-flutter-3.47.2/bin` (Flutter 3.47.2,
Dart 3.13.2):

```sh
dart format lib/gameplay lib/presentation test/campaign test/presentation
flutter analyze --no-pub
flutter test --no-pub
flutter build ios --simulator --debug --no-pub
JAVA_HOME='/Applications/Android Studio.app/Contents/jbr/Contents/Home' ANDROID_HOME='/Users/LITC/Library/Android/sdk' flutter build apk --debug --no-pub
```

Formatting made no changes after the final lint corrections. Analysis passed;
all **274 mobile tests** passed. The two new artwork tests rasterize every
resource to actual pixels, check nonempty output and opaque solid cells, and
cover catalogue signs and the seven animation states. The third new test
traverses Windridge with all four normalized input origins, checks positive and
negative applied wind, ground braking, actual ledge support and completion with
no deaths. Normalized origin labels in a simulation do not measure hardware.
Main iOS / Android builds passed in **10.1 / 9.6 seconds**.

A source-only copy at `/tmp/swaybound-art-clean.760klqg2` excluded dependencies,
builds, local settings and personal signing. It resolved Pub offline, passed
analysis and **274 tests**, and built iOS / Android in **35.2 / 41.7 seconds**.
All **400 non-documentation production files** match the working source exactly.
Its generated-art check also passed using the main checkout's prepared Node
runtime. The temporary checkout's wrapper initially reported that its own Node
runtime was not prepared; no new runtime was downloaded. See the `clean-*.txt`
files for results. This is a source-only mobile/art check, not a new npm clean
installation. An initial main Flutter check was prevented from writing its tool
state by the filesystem sandbox, then passed with authorized cache access.

## Authoring and actual iOS observations

All three maps were saved in the actual local workshop, then loaded by PIN into
the iPhone 16e simulator running iOS 26.3. Each mobile review page displayed the
same full canonical hash as the bundled campaign asset before play began:

| Map | Saved revision | Canonical hash |
| --- | --- | --- |
| Firstlight Quay | 3 | `1fe3df7a6606daa8cd5f2e61064762c23f8996864b769ded40a47516d631c05f` |
| Sway Channel | 2 | `f25b370edab9a112d5af5b43ead63a0388ef2bdbe7c5450cb9ca0b8d2883b97f` |
| Windridge Walk | 2 | `408e62b54c7a82893d43207d1a7135179b5fe7ec57fcbe960d02c5b9738b4591` |

Windridge was newly painted, saved and exported through the editor. Its bundled
bytes match `/Users/LITC/Downloads/1-3-Windridge-Walk.v2.json`. The first two map
documents remain unchanged. There are no per-map artwork files or gameplay
exceptions. Native launch succeeded as PID **51527**. The six original JPEG
captures below show actual app/browser windows; they are not concept renders.
Text evidence removes terminal ANSI escapes and trailing whitespace only.

| Layout | Editor | iOS runtime start |
| --- | --- | --- |
| Small block, ledges, spike and gap | [Firstlight editor](firstlight-editor.jpg) | [Firstlight iOS](firstlight-ios-start.jpg) |
| Channel with moving platform | [Sway editor](sway-editor.jpg) | [Sway iOS](sway-ios-start.jpg) |
| Vertical wind and ascending columns | [Windridge editor](windridge-editor.jpg) | [Windridge iOS](windridge-ios-start.jpg) |

The visible top edges, ledges, narrow columns, shared traveller and backdrop
appeared in all three layouts. Windridge's editor arrows follow the vertical
axis. The inactive runtime wind field has no active arrows. Entering its sensor
station away from the marked area correctly refused; moving onto its safe ground
allowed entry and paused the world. Equivalent input started, but this native UI
session did **not** obtain a confirmed nonzero slider result or complete the map.
The preview was stopped/cancelled. Tap-to-hold was temporarily used for simulator
movement and restored to **off**, verified in the final pause tree.

None of these three new playtest sessions produced a completion report. All were
revoked through the workshop after inspection. No grant/token is retained in the
committed evidence. The existing simulation traversal checks remain the route
evidence for these maps; screenshots of their starts do not establish native
completion. The separate earlier campaign evidence is preserved as history.

Android's new APK installed successfully and cold-started in **3823 ms**, PID
**2727**. Its actual visual interaction remains unverified here. The user's iOS
identity/signing file retained its previous SHA-256 and is excluded from staging.

## Findings and remaining art gate

The first candidate's backdrop edge heights were aligned, wind signs were made
axis-aware (and signed at runtime), and front decorations moved below interactive
silhouettes. These changes preserve the world geometry. Solid tiles remain
opaque; hazard art fits the existing half-cell envelopes. Spikes placed in an
empty cell therefore visibly float in its outward half. Review this mounting
appearance before calling the hazard presentation final; changing the art must
not silently move its hit region.

The three-layout **reuse and loading** checks pass. Full B acceptance remains
open for dynamic mechanism states, all animation transitions, camera-extreme
readability, decoration joins and measured rendering cost. Initial screens alone
do not close those checks. The outdated editor sentence saying mobile V2
playtesting is still being connected also needs removal in the subsequent UI
polish. No evidence here warrants switching to pixel art; the agreed two-round
targeted repair rule still applies. The full sixteen-stage/four-experiment
campaign, brand icon rounds, audio, other product modules and physical-device
acceptance retain their original scope.
