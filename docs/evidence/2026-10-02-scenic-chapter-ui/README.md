# Scenic Chapter 5 UI integration

Date: 2026-10-02 (Pacific/Auckland). Issue #91.

The official campaign already included scenic 5-3 between 5-2 and 5-4. This
change brings its player-facing UI and menu behaviour into the same shared
components as the neighbouring Chapter 5 stages. No new UI art or parallel
widget library is introduced.

| Surface | Implementation and evidence |
| --- | --- |
| Gameplay | Shared `LevelHud`, `SensorGameplayHint` and `ThumbControls`; [playing](scenic-campaign-playing.png). Interact replaces Jump, and no skip/exit-interaction action is added. |
| Pause | Shared paper panel, outlined actions and modal input/semantics barrier; [5-3 pause](scenic-campaign-pause.png), [5-4 comparison](round-door-campaign-pause.png). |
| Restart | Return to checkpoint and warning-styled Restart entire level; [restart menu](scenic-campaign-restart.png). The checkpoint action is disabled before a safe marker/region entry exists. |
| Guide | Shared numbered `LevelGuideStep` rows for all eleven scenes, with a fixed Back to pause footer; [guide](scenic-campaign-guide.png). |
| Exit | Shared Leave this level flow; [exit menu](scenic-campaign-leave.png). Failed saves keep the route open, and unsaved exit has its own confirmation. |
| Completion | Campaign save status, Play again and Next 5-4; [completion](scenic-campaign-complete.png). |

The captures use the actual `SwayboundApp` campaign route, paper theme and
production assets at 844 × 390. Widget rendering substitutes the SDK's Roboto
font for the device's Georgia title face, as in the existing campaign evidence.
Menu layout is also checked at 667 × 375 and 1194 × 834. Native typography and
physical-device playtesting are separate from these test-rendered captures.

## Behaviour checked

- Normal Home → Chapter 5 → 5-3 uses `ScenicPage` without diagnostics and the
  shared components. Saved 5-3 can be reopened through Continue stage.
- The actual scenic completion callback clears its continuation, records one
  clear, unlocks 5-4 and opens it through the normal Next button. The test places
  the traveller near the orchard exit to exercise this handoff; it does not
  claim a fresh uninterrupted physical-device playthrough of all eleven scenes.
- Pause/guide/restart replace one paper panel in place. Escape from a submenu
  returns to pause. Settings returns without resuming the world.
- A pending save cannot disable the in-game pause button. Duplicate menu writes
  are disabled while saving. A failed save retains the current route until the
  player explicitly confirms leaving without saving.
- Checkpoint recovery keeps time, completed interaction marks and safe position,
  adds one attempt, stays paused, and rejects an old in-flight scene decode.
  The last local marker is retained through the outgoing curtain even after the
  underlying ordinary world has crossed its goal.
- Performances retain the shared HUD and hint but hide movement controls; no
  Jump, Skip scene, Take a moment or exit-interaction button is introduced.
- Existing touch/keyboard lifecycle checks still clear held input on background
  and require explicit Continue after returning.

## Commands

Executed from the repository root with the installed Flutter SDK:

```bash
/Users/rione1/flutter/bin/dart format apps/mobile/lib/gameplay/scenic/scenic_page.dart apps/mobile/lib/gameplay/scenic/scenic_controller.dart apps/mobile/test/scenic/scenic_menu_test.dart apps/mobile/test/scenic/scenic_controller_test.dart apps/mobile/test/scenic/scenic_page_test.dart apps/mobile/test/campaign/campaign_widget_test.dart
SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter bash scripts/flutter-tool.sh test --no-pub test/scenic/scenic_page_test.dart test/scenic/scenic_menu_test.dart test/scenic/scenic_controller_test.dart
SWAYBOUND_SENSOR_CAPTURE="$PWD/.tmp/issue-91/chapter-ui/captures" SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter bash scripts/flutter-tool.sh test --no-pub test/campaign/campaign_widget_test.dart
SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter bash scripts/flutter-tool.sh analyze --no-pub
SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter bash scripts/flutter-tool.sh test --no-pub
git diff --check
```

Results: all 18 focused scenic controller/page/menu tests passed, all five
campaign widget tests passed, analysis reported no issues, and the full mobile
suite passed **991 tests with one existing Web-only skip**. `git diff --check`
passed. The test-rendered gameplay, pause, guide, restart and completion captures
were inspected alongside the 5-4 pause panel.

The initial checkpoint-recovery regression exposed the ordinary world's
completed-goal export boundary; retaining its last local marker fixed that case.
The campaign handoff fixture also needed to pump Flutter's test scheduler while
decoding the final scene instead of awaiting fake-scheduler audio futures inside
`runAsync`. The final checks above include those corrections.

## Integrated iOS build

```bash
SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter bash scripts/flutter-tool.sh build ios --profile --no-pub --target lib/main.dart
codesign --verify --deep --strict apps/mobile/build/ios/iphoneos/Runner.app
```

The integrated profile build and signature verification both passed. This pass
does not reinstall the app on the iPhone or read/write device campaign saves.
Its native menu appearance and physical playtest remain unverified on-device.

Art assets, stage/map hashes, existing campaign unlock/migration rules and save
formats are unchanged. The Rotorua steam overlay remains reverted. Orchard NPC
walking remains deferred. No push, pull request or merge is part of this change.
