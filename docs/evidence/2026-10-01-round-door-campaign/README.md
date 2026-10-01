# Round-door campaign entry and shared UI

## Finding and change

The campaign manifest, stage loader, 5-2 unlock and save/completion callbacks
already registered 5-3. Previous iPhone packages were built with
`--target lib/round_door_main.dart`; the local generated Xcode configuration
also selected that target. This explains the missing Home/journey navigation
in those installations. That inspection entry additionally used the default
Material theme instead of the official app's paper theme.

- Extract the main app's unchanged theme into `paperTheme()` and reuse it in the
  round-door inspection entry. No alternate control implementation is added.
- Keep the shared `LevelHud`, `ThumbControls` and `LevelMenuPanel`. Align the
  round-door HUD placement, menu icons, control insets and leave confirmation
  with the existing Chapter 5 presentation.
- Describe all 5-3 inputs in the campaign guide, including voice-only echo stones.
- Extend the real Home → Chapter 5 widget route through Alpine to the round-door
  stage. Verify its title, shared UI, settings, guide, restart options, return
  route and absence of inspection controls.
- Exercise normal and mirrored touch movement. Verify checkpoint identity,
  cloak/brush recovery with a new campaign owner, and completion only after
  entering the final round door.

The test history is held in memory. No real campaign is pre-cleared, and preview
saves are neither migrated nor substituted for journey saves. Stage/map/art hashes
and the current 5-3 numbering are unchanged.

## Verification

Commands ran from the repository root with the installed Flutter SDK:

| Command | Result |
| --- | --- |
| `SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter SWAYBOUND_SENSOR_CAPTURE=/tmp/round-door-campaign-integration bash scripts/flutter-tool.sh test --no-pub test/campaign/campaign_widget_test.dart test/campaign/round_door_campaign_test.dart test/round_door/page_test.dart --reporter expanded` | PASS: 10 tests. |
| `SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter bash scripts/flutter-tool.sh analyze --no-pub` | PASS: no issues. |
| `SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter bash scripts/flutter-tool.sh test --no-pub --reporter expanded` | PASS: 938 tests, 1 existing skip. |
| `SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter bash scripts/flutter-tool.sh build ios --profile --no-pub --target lib/main.dart` | PASS: signed 325.3 MB Profile application. |
| `git diff --check` | PASS. |

The generated Xcode configuration now records `FLUTTER_TARGET=lib/main.dart`.
The package identifier is `nz.ac.auckland.cs734.swaybound`; ten campaign,
round-door map/stage and art-manifest files match source bytes in the app bundle.
The resulting `apps/mobile/build/ios/iphoneos/Runner.app` has not been installed
or launched on a phone in this revision. Physical-device acceptance remains open.
Web/API/contracts and desktop-runtime checks were not rerun: their source and
shared simulation contracts are unchanged by this Flutter UI/entry revision.

The initial focused run exposed a missing native audio-event channel in the
widget fixture. The fixture now follows the existing checkpoint-resume test's
disabled-playback convention and supplies that event channel; the real audio
backend is still used by production. No production exception was suppressed.

## Widget rendering evidence

These images are captured from the real Flutter widget tree with test-owned
history and available production assets. They are not physical iPhone captures
or evidence of hardware sensor reliability.

- [Chapter 5 selection](chapter-five-round-door-selected.png)
- [Official pause menu](round-door-campaign-pause.png)
- [Stage guide](round-door-campaign-guide.png)
- [Shared movement controls at 844 × 390](round-door-controls-844.png)
- [Mirrored controls at 667 × 375](round-door-controls-667.png)

No main-branch conflict resolution, remote update or merge is part of this change.
