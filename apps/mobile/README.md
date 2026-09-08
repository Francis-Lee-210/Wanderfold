# Journalocracy Mobile

This package contains the Android and iOS Flutter application and the first Player Movement slice. It uses Flutter 3.47.2 / Dart 3.13.2, Flame for presentation, and a pure Dart controller for fixed-step movement and solid collision.

Run a debug build and select **Open Movement Test Room**. Use A/D or Left/Right to move and **Space** to jump; W/Up/S/Down have no movement meaning. R resets the test room. On a phone, the left 40% of the SafeArea contains left/right movement zones; press the right 60% to jump. Holding jump produces a higher jump than tapping. Movement and jump support simultaneous pointers.

The test room contains a height ruler, a short-hop block, a coyote gap with a safe lower floor, a raised landing platform, a low ceiling, and a wall. Its debug controls are excluded from release entry points. This slice does not implement official levels, hazards, death/respawn, QR/PIN resolution, remote snapshots, or final art.

The full-room view is retained for testing. Five rows of ground leave space beneath the playable surface for thumbs, and the canvas extends behind system safe insets while the controls stay inside them. Partial-world viewing with a following camera is documented as a later mobile improvement, not implemented here.

## Structure

- `lib/main.dart` configures landscape orientation and renders the Mobile Foundation shell.
- `test/widget_test.dart` verifies that the project-specific shell renders.
- `lib/gameplay/movement/` contains device-independent movement rules and solid collision.
- `lib/gameplay/input/` contains sibling touch/keyboard adapters and intent aggregation.
- `lib/gameplay/flame/` composes the fixed-step test game, rendering, and the traversable room.
- `test/gameplay/` covers controller behaviour, input, widget lifecycle, and mounted Flame integration.
- `assets/gameplay/` contains three replaceable static PNG placeholders.
- `android` and `ios` contain the required platform projects.

## Commands

Run Flutter commands from this package:

```bash
cd apps/mobile
flutter pub get
flutter run
flutter analyze
flutter test
```

Check `flutter --version` first: older SDKs cannot resolve the declared Dart constraint. Select an installed Flutter 3.47.2 SDK without changing the project's SDK constraints to accommodate a different global installation.

See [movement design](../../docs/PLAYER_MOVEMENT_DESIGN.md), [asset provenance and replacement](../../docs/assets/PLACEHOLDER_ASSETS.md), and [local verification](../../docs/PLAYER_MOVEMENT_VERIFICATION.md).

Generated dependencies, build output, local platform settings, IDE metadata, and signing configuration must not be committed. Keep `pubspec.yaml`, `pubspec.lock`, source code, tests, assets, and required Android/iOS project files tracked.
