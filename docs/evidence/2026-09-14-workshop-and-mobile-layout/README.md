# Workshop and mobile layout verification — 14 September 2026

Local work on `feat/swaybound-complete-project`. No remote push, pull request,
publication, or deployment was performed. The user's existing Xcode signing
configuration was preserved.

## Changes and scope

- Desktop author input has one primary panel. E focuses **Author sensor
  controls** without pausing. The optional **Pause & inspect one mechanism**
  disclosure retains a separate, explicitly described cancel/keep transaction.
- The editor exposes a **Marked shores** overlay, numeric properties, direct
  click placement, arrow nudging, undo, and an explicit standard-size reset.
  Export also flushes an edited title before producing the document/filename.
  The wider feature audit is in [the workshop guide](../../SWAYBOUND_WORKSHOP_GUIDE.md).
- Mobile camera rendering fills its canvas with uniform scale and an expanded
  field of view. Three compact square buttons form two thumb clusters with an
  inert centre. Mirroring, tap-to-hold, safe areas, size and offset settings
  remain supported; Settings reuses the same preview component.
- The current campaign's 24 fixed activation areas are 3 × 2 tiles. Their
  standing floors are unchanged; five moving vehicle areas are unchanged.
  Historical documents and replays remain independently verifiable.
- Both renderers suppress grass/fan without terrain support or within one tile
  of a gameplay subject, activation area, or a moving device's swept route.
  The editor marks suppressed cells with a crossed leaf when the grid is on.
  This presentation policy does not rewrite immutable decoration data.

## Automated verification

Commands ran from the repository root using the pinned Node and Flutter tools.
Flutter used `XDG_CONFIG_HOME=/tmp/swaybound-flutter-config`,
`FLUTTER_SUPPRESS_ANALYTICS=true`, `DART_SUPPRESS_ANALYTICS=true`, and `CI=true`.

| Check | Command | Result |
| --- | --- | --- |
| Initial symptom | `arch -arm64 bash scripts/flutter-tool.sh test test/gameplay/fullscreen_thumb_controls_test.dart --reporter expanded` | Failed as expected: the 844-pixel canvas rendered a 693.33-pixel viewport; the second screen retained a vertical gap. |
| Integrated mobile suite | `arch -arm64 bash scripts/flutter-tool.sh test --no-pub --reporter expanded` | Final run: 612 passed, 1 browser-only skip. |
| Narrow mirrored controls and settings | `arch -arm64 bash scripts/flutter-tool.sh test --no-pub test/gameplay/fullscreen_thumb_controls_test.dart test/preferences --reporter expanded` | 21 passed, including a 224-pixel-wide mirrored control host. |
| Mobile analysis | `arch -arm64 bash scripts/flutter-tool.sh analyze --no-pub` | No issues. |
| Web suite | `arch -arm64 bash scripts/node-tool.sh npm run test --workspace @journalocracy/web` | 136 passed across 21 files. |
| Web static checks | `arch -arm64 bash scripts/node-tool.sh npm run typecheck --workspace @journalocracy/web` and corresponding `lint` command | Passed. |
| Shared desktop runtime | `arch -arm64 bash scripts/node-tool.sh bash scripts/build-desktop-playtest.sh --test` | 34 Dart checks; compiled-JavaScript checks passed for 21 bundled V2 documents, 19 stations and 2 vehicle kinds. |
| Web production build | `arch -arm64 bash scripts/node-tool.sh npm run build --workspace @journalocracy/web` | Passed; Vite retains its bundle-size advisory for a chunk over 500 kB. |
| Campaign generation | `arch -arm64 bash scripts/node-tool.sh node scripts/generate-campaign-levels.mjs --check` | All 8 generated stages current. |
| Current folding replay | `.cache/toolchains/flutter/bin/cache/dart-sdk/bin/dart --packages=apps/mobile/.dart_tool/package_config.json apps/mobile/tool/record_prism_replay.dart --check` | 723 ticks, 7 input steps, 0 deaths. |
| iOS profile build | `arch -arm64 bash scripts/flutter-tool.sh build ios --profile --no-pub` | Signed local build passed in 54.5 seconds; Runner.app 33.6 MB. |

The full mobile suite also checks the 19 current campaign documents and their
hashes, supported standing space, hazard clearance and approved grounded routes.
No camera, control or decoration change alters movement/collision rules.
A final parallel-suite run exposed an existing real-clock timing assumption in
`motion_mechanisms_native_gameplay_test`: it inspected a 500 ms temporary bridge
on an arbitrary final frame after recharge. The regression now observes the
first reactivation within the same bounded input window, before its next decay
cycle. The final complete suite passed after that test correction.

The signed profile app was installed successfully on the user's paired iPhone
16 Pro with `xcrun devicectl device install app`. Normal Xcode Debug configuration
was regenerated with `build ios --debug --config-only --no-codesign --no-pub`;
no temporary `CONFIGURATION_BUILD_DIR` override remains. The personal
`project.pbxproj` SHA-256 stayed
`2fe6b2c25344c660c1f229837775097e2cb6ca9e04bacbdf7661f15028b061c7`.
Installation is verified; physical gameplay and thumb comfort are not.

## Real browser checks

Used the app's browser automation against
`http://127.0.0.1:5173/desktop-runtime/browser-check.html` with the freshly
compiled Dart runtime. The Playwright CLI was unavailable locally and its
package lookup failed with DNS resolution; the browser automation fallback
completed the actual checks. This development-only page uses an in-memory draft
and does not access account data or persistent user drafts.

All 8 built-in checks passed: focused-title flush; dialog-cancel pause and frozen
timer; keyboard restart; held movement/jump through a hazard and checkpoint to
completion; unchanged draft and working undo/redo after returning; latest draft
on reopening; optional compass preview and confirmation; locked bridge crossing
to a grounded exit with zero deaths. The dialog-cancel check dispatches its DOM
event; it is not proof of an operating-system Escape keypress.

Additional direct browser interactions selected the Compass bridge through
Scene contents, entered **Place Marked shore on map**, nudged Area x from 5 to 4,
clicked the canvas to place it at x=16, then undid both edits back to x=5.
The mechanism's position stayed at (8, 9). Opening **Play here** and enabling
Magnetic heading locked the bridge directly in the running world; the optional
preview disclosure stayed collapsed. Editor and player screenshots were
visually inspected in the browser tool.

During verification, contract rebuilds exposed an existing development-fixture
Fast Refresh/root-ownership problem. The bootstrap now lives in a separate
entry module; the successful browser run used that corrected entry.

## Mobile visual captures and acceptance limits

These PNGs are mounted Flutter/Flame captures of the actual 1-4 campaign map,
using stubbed native capabilities. They are not physical-phone screenshots:

- [844 × 390](bridge-native-hint-844x390.png)
- [568 × 320](bridge-native-hint-568x320.png)
- [568 × 320, larger controls and 1.8× text](bridge-native-hint-large-text.png)

[Decoration clearance fixture](decoration-clearance-fixture.png) is an isolated
rendering fixture showing a surviving grounded plant and clear checkpoint,
activation area, mechanism and goal. The suite checks back/front layers and
moving corridors separately.

For physical acceptance, open 1-1 through 1-4 with a normal landscape grip:
the paper scene should reach both side edges, Left/Right should sit under one
thumb and Jump under the other, simultaneous movement/jump should work, and
the central blank space should produce no input. Check large and mirrored
settings if used. Confirm the fixed gold marks feel equally sized and remain
easy to stand in. Sensor precision and hand comfort require the user's device
feedback; neither this build nor the fixture screenshots establish it.
