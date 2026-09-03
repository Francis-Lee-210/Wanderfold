# Journalocracy Mobile

This package contains the Android and iOS Flutter application. The Mobile app will eventually own the Flame gameplay runtime, bundled levels, touch controls, QR/PIN entry, downloaded snapshot validation, and playtest result submission.

The Foundation currently includes a landscape Flutter application shell, static analysis, a project-specific widget smoke test, required Android and iOS platform projects, and a committed dependency lockfile.

Flame gameplay, official levels, movement, collision, hazards, QR/PIN resolution, remote snapshots, and final visual design are intentionally outside this Foundation PR.

## Structure

- `lib/main.dart` configures landscape orientation and renders the Mobile Foundation shell.
- `test/widget_test.dart` verifies that the project-specific shell renders.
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

Generated dependencies, build output, local platform settings, IDE metadata, and signing configuration must not be committed. Keep `pubspec.yaml`, `pubspec.lock`, source code, tests, assets, and required Android/iOS project files tracked.
