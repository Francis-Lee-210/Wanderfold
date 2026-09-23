# Native input inside mobile gameplay

Date: 2026-09-14. Local branch: `feat/swaybound-complete-project`.

## Result and scope

Ordinary phone gameplay has one yellow upper-right sensor hint. It identifies
where to stand, what action to perform, calibration, and any permission or
availability problem. Gold paper bounds, folded edges and shoe marks identify
the real activation area; the mark moves with the ferry/elevator. The same hint
is used for rides, earlier motion mechanisms, and later media/environment
mechanisms. Movement, restart and pause remain available.

Entering an eligible area starts an already-authorized source. The same hint
requests first access; there is no additional Start step or paused-control route.
The `Equivalent controls`, `Touch controls` and `Open… controls` surfaces no
longer appear in ordinary phone play. Web author playtesting keeps its equivalent
input tools. Existing diagnostic station/replay tests still mount that separate
harness directly.

`GameplaySensorInput` owns native acquisition, capabilities and release.
`LevelScreen` decides eligible targets and foreground lifecycle; the small
`SensorGameplayHint` only presents the action. `paper_activation_area.dart`
draws authoritative mechanism bounds without adding collision geometry.
All 19 campaign IDs, order, asset references and content hashes remain unchanged;
18 sensor-stage briefings were rewritten for the new interaction.

## Reproductions and regressions

Before the screen change, the new mounted camera test failed because entering
its area left native capture inactive. The first-access test also failed because
no in-game permission hint existed. Seven newly covered input families initially
failed the owner's unsupported-channel guard. They now pass through the existing
sensor feature processors and fixed-step world input, including target scoping.

The final tests exercise raw motion vectors/quaternions, raw PCM via the media
adapter, processed camera readings, proximity transitions, real-unit hPa
readings and coarse-region results. They verify actual mechanism responses while
the gameplay clock continues, not merely the presence of a new button.

Lifecycle regressions cover pending camera authorization, returning from the
system alert, real background transitions with late focus events, a delayed
Core Motion pressure authorization alert, pause/resume, departure from a mark,
permanent locking, and complete microphone release before sound resumes.
Sensor readiness changes refresh the hint on the next frame. A two-prism test
also catches a popup callback being lost if its own hint is unmounted when the
menu covers the route; the picker now stays mounted until selection completes.

## Completed local checks

Commands run from the repository root using the pinned project helpers. Flutter
commands additionally set `XDG_CONFIG_HOME=/tmp/swaybound-flutter-config`,
`FLUTTER_SUPPRESS_ANALYTICS=true`, `DART_SUPPRESS_ANALYTICS=true`, and `CI=true`.

| Check | Command | Result |
| --- | --- | --- |
| Full mobile suite | `arch -arm64 /bin/bash scripts/flutter-tool.sh test --no-pub --reporter expanded` | 603 passed, 1 browser-only test skipped |
| Mobile static analysis | `arch -arm64 /bin/bash scripts/flutter-tool.sh analyze --no-pub` | No issues |
| Web author playtest | `arch -arm64 /bin/bash scripts/node-tool.sh npm run test --workspace @journalocracy/web -- src/desktop-playtest` | 34 passed across 4 files |
| Generated campaign | `arch -arm64 /bin/bash scripts/node-tool.sh node scripts/generate-campaign-levels.mjs --check` | 8 generated stage documents current; briefing-only manifest changes verified |
| Signed iOS build | `arch -arm64 /bin/bash scripts/flutter-tool.sh build ios --profile --no-pub` | Passed; Runner.app built for the paired phone |
| Whitespace | `git diff --check` | Passed |

## Rendered evidence

These are mounted Flutter/Flame captures with controlled input and fonts, not
photographs or screenshots from the physical phone. The bridge uses the actual
1-4 document. Camera captures use an isolated authored fixture with a large
activation region to verify the permission and locked states.

- [1-4 on a normal phone](bridge-native-hint-844x390.png)
- [1-4 on a short landscape screen](bridge-native-hint-568x320.png)
- [1-4 with 1.8× text and raised controls](bridge-native-hint-large-text.png)
- [Gold area before entry](marked-shore-approach.png)
- [Gold area while occupied](marked-shore-inside.png)
- [First camera permission in the hint](camera-first-permission.png)
- [Camera mechanism locked in ordinary play](camera-native-locked.png)

The hint stays clear of movement controls in all three bridge layouts. Gold
borders do not conceal real ledges or imply a solid surface across a pit.

## Physical acceptance and limits

The signed profile build was installed successfully on the paired iPhone 16 Pro
with `xcrun devicectl device install app`. Profile mode allows ordinary launch
without keeping a Flutter debug session attached. The subsequent remote launch
command timed out; a device-state check returned `passcodeRequired: true`. Launch
and sensor operation on the physical phone are therefore not claimed as verified.
Unlock the phone and open Swaybound to perform the checks below. The app's existing
stored progress was not intentionally reset.

After producing the phone package, `flutter-tool.sh build ios --debug
--config-only --no-codesign --no-pub` restored the normal local Xcode configuration.
No transient `CONFIGURATION_BUILD_DIR` override remains. The personal Xcode
project file has the same SHA-256 as before this task and is excluded from commits.

Automated fixtures do not establish actual sensor accuracy, motion comfort or
physical permission-dialog behavior. On iPhone 16 Pro, check 1-2/1-3 boarding,
1-4 tilt, 3-3 rear-camera colour, and 3-4 camera shade followed by microphone
rhythm. Existing grants should start in the marked area without leaving play;
a first grant uses only the yellow hint. Confirm that pause/background ends
camera/microphone capture, and Continue re-enters calibration. Cover/uncover
behavior and any device-specific proximity screen dimming still need that phone.

The ambient-light lab remains unavailable on iPhone because no supported native
lux API is provided. The pressure lab uses actual environmental pressure against
fixed authored ballast; standing on the mark drives it, leaving stops it, and
some real pressure values cannot raise that authored island. No hand-height
tracking or fake pressure is implied. Region access is one coarse local result;
denied/unavailable location does not generate a substitute success.

All changes and validation stay local. No push, PR or deployment. Personal iOS
signing changes are preserved and excluded from the commits.
