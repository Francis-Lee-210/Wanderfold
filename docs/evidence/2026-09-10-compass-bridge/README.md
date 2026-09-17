# Compass bridge and North Garden

Local implementation of the selected B concept: a cardinal compass disc whose
central board becomes the crossing. Stage 2-1 uses this component directly,
with no separate beacon or blocking gate. No remote changes, PR or deployment.

## Implemented behavior

- N/E/S/W are fixed on the disc. A gold arc marks the authored cardinal target.
  The board responds continuously to heading error at up to 120 degrees/second.
- North Garden accepts ±30 degrees. Once the board is horizontal, one second of
  continuous usable input fills the ring and closes both end clasps. Missing,
  stale, weak or off-target input resets an unfinished hold.
- The latch survives changed/stopped input and checkpoint restoration. Keep
  installs the previewed state; Cancel discards it; Retry resets the room.
- The full 8 × 8 disc is an authoring footprint. Only the locked 256 × 12 deck
  supplies collision. The ring, needle and turning plank cannot be walked on.
  Materialization waits if the traveller intersects the future deck.
- Authors can choose any cardinal, 15–45 degrees of tolerance, 500–3000 ms of
  hold time, minimum quality, and a reachable activation area. Existing maps
  retain their prior component definitions; the additive fixture also checks
  explicit runtime support and Dart/TypeScript canonical agreement.

The stable stage ID remains `north-garden`. Its current canonical identity is
`32ebec743bf6eb2526ada491df9a36332ca16143cd177edad9e9c20d69ed0470`.
The eight-cell pit has a continuous spike floor, checkpoints on both banks and
one low block before the exit. Source file hashes are in [source-sha256.txt](source-sha256.txt);
file hashes and canonical map identities are different values.

## Automated checks

All commands run from the repository root. The prepared local Flutter 3.47.2 /
Dart 3.13.2 SDK is at `.cache/toolchains/flutter`, which is ignored by Git. The
partially removed temporary SDK was restored using its existing framework
revision `d3b14c876900e553bc736ca19295fc09e3853e8e` and matching engine cache.
This did not change the global Flutter SDK, package constraints or lockfiles.

```sh
bash scripts/node-tool.sh npm run check

SWAYBOUND_FLUTTER_SDK="$PWD/.cache/toolchains/flutter" \
  arch -arm64 /bin/bash scripts/flutter-tool.sh analyze --no-pub

SWAYBOUND_FLUTTER_SDK="$PWD/.cache/toolchains/flutter" \
  arch -arm64 /bin/bash scripts/flutter-tool.sh test --no-pub

SWAYBOUND_COMPASS_EVIDENCE="$PWD/docs/evidence/2026-09-10-compass-bridge" \
SWAYBOUND_FLUTTER_SDK="$PWD/.cache/toolchains/flutter" \
  arch -arm64 /bin/bash scripts/flutter-tool.sh test --no-pub \
  test/gameplay/compass_station_widget_test.dart

SWAYBOUND_FLUTTER_SDK="$PWD/.cache/toolchains/flutter" \
  arch -arm64 /bin/bash scripts/flutter-tool.sh build ios --simulator --debug --no-pub
```

| Check | Observed result |
| --- | --- |
| Root check | Passed: generated-art drift, contracts, Web/API tests, type/lint/build checks; Web 84 tests and API 6 tests |
| Flutter analysis | No issues found |
| Full mobile suite | 466 tests passed |
| Final responsive visual check | 4 tests passed; captures regenerated after moving E/W labels above the deck |
| iOS Simulator build | Built `Runner.app`; Xcode build 43.8 seconds |

Logs: [root check](node-check.txt), [analysis](flutter-analyze.txt),
[mobile suite](mobile-tests.txt), [responsive check](responsive-visual-tests.txt),
[simulator build](ios-build.txt). Repeated carriage-return progress lines in
Flutter test logs were normalized and deduplicated for readability.

The new checks exercise all four cardinal targets and normalized input origins,
the tolerance boundary, partial/interrupted holds, stale/weak input, collision
deferral, latch recovery/reset, station cancellation/confirmation and replay.
Directed routes complete the real new map and check that an ordinary jump without
heading cannot bypass the gap. The touch widget checks wrong direction, partial
hold and lock at 844, 640 and 568 logical pixels, including the smallest layout
with 2× text and safe-area insets. These are normalized-input tests, including
samples labelled native; they do not establish physical heading acquisition.

![Equivalent touch while holding north](844-holding-north.png)

![Small layout with large text after locking](568-bridge-locked.png)

## Browser editor verification

Started a temporary Vite server on `127.0.0.1:5184`, using a separate browser
origin so existing workshop drafts were not replaced. The API was offline; all
actions used the browser-only sketchbook. Imported the bundled North Garden
through the real file picker, selected the compass in Scene contents, and
observed its 8 × 8 footprint, shore activation, north target, 30-degree tolerance
and 1000-ms hold in the inspector. Changing the target to east moved the gold
arc; Undo restored north.

Clicked Export JSON. The actual downloaded `2-1-North-Garden.v2.json` passes
playable validation and is canonically identical to the bundled map. See
[editor-export-check.json](editor-export-check.json). Separate editor model
tests cover placement, parameter validation, moving the activation area, undo,
terrain rejection and import/export/reopen identity. No database save or
published revision is claimed for this browser-only check.

## Actual iPhone 16e Simulator verification

Installed the new app over the existing iOS 26.3 Simulator installation without
uninstalling or resetting data. All eleven existing cleared-stage records and
both preference files were preserved. The journey correctly labels North
Garden as previously cleared but updated. The personal Xcode signing-file hash
is unchanged and that file is excluded from the feature commit.

1. Entered the updated 2-1 through its stage guide. The disc, target arc,
   diagonal board, banks and continuous spike floor were visible.
2. Temporarily enabled the existing Tap to hold accessibility control, walked
   onto the near shore, and opened the station.
3. Started Equivalent touch. Its default south reading turned the board but
   did not unlock it; Keep remained disabled. [Observed state](simulator-wrong-direction.png).
4. Native automation could not deliver coordinate/keyboard/clipboard input to
   this Simulator session. A replay text-entry attempt was rejected by the app
   and is not counted as a successful replay test. Switched through the normal
   Input source menu to **Synthetic fixture / steady**, which is visibly
   labelled and opens no hardware capture.
5. Started that test source. The board became horizontal, both gold clasps
   closed and the station showed “Bridge locked — safe to cross”. Stopped
   input; the bridge stayed locked with the source idle.
6. Chose Keep result & play, walked onto the board and across to the far bank.
   Screenshots show the traveller supported by the deck with zero active
   equivalent inputs, then standing beyond the far lantern. The simulator
   inspection stopped before the exit; full completion is covered by directed
   runtime tests, not claimed as a new simulator clear.
7. Restored Tap to hold to its previous false value and restarted the level,
   leaving the new bridge unlatched for the user's own try. Final saved clear
   records and preferences still match the pre-install values exactly. See
   [preservation check](install-preservation.json).

![Locked bridge after input is stopped](simulator-locked-input-stopped.png)

![Traveller standing on the actual bridge](simulator-standing-on-bridge.png)

![Traveller reached the far shore](simulator-far-shore.png)

Physical magnetometer behavior, phone comfort, magnetic interference and device
performance remain for the user's real-phone test. No simulator observation or
test-origin label above is a substitute for that check.
