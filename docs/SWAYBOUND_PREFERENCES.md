# Player preferences

Home and the paused level expose **Settings**. Changes apply immediately and are saved on this device. Returning from Settings leaves the same level paused until **Continue**. **Tap to hold controls** is configured in Settings; the pause panel keeps only navigation and recovery actions. The debug Movement Test Room retains its original fixed control zones.

| Setting | Default | Effect |
|---|---|---|
| Tap to hold | Off | Tap movement/jump once to hold and again to release. Opposite movement switches direction. Pause/interruption clears held input. |
| Control size | Standard | Compact/Standard/Large square buttons are 64/76/88 Flutter logical pixels. Left/Right form one thumb cluster; Jump sits at the opposite edge, with an inert centre. |
| Space from sides | 0 | Adds 0–32 logical pixels to the 12-pixel margin inside the safe area, in steps of 8. |
| Raise controls | 0 | Adds 0–24 logical pixels to the 8-pixel margin above the bottom safe area, in steps of 8. |
| Jump on the left | Off | Places the jump zone on the left and movement on the right; Left/Right retain their direction and ordering. |
| Reduce camera motion | Off | Removes speed-based look-ahead and enlarges camera dead zones. System Reduce Motion also enables this without changing the saved value. Necessary tracking keeps the traveller above the controls. |
| Tilt and rotation sensitivity | 100% | 50–200%, steps of 25; changes tilt and relative-rotation feature extraction in native and synthetic sessions. |
| Haptic feedback | On | Requests light checkpoint, medium fall and heavy completion feedback when the foreground device supports it. |
| Game volume | 70% | Sets music and effect volume from 0–100%; zero silences both. |
| Music | On | Plays the original soft ambient loop during active play. |
| Sound effects | On | Plays original feedback for accepted jumps, landings, checkpoints, death, gate opening, kept station results and completion. Independent of haptics. |

Settings previews reuse the same thumb-control widget as gameplay. Movement fingers can slide between Left and Right; entering the clear middle releases direction without becoming Jump. Jump remains held until its owning finger releases.

These settings do not change map identity, physics, world rules, playtest results or recorded normalized input. The previous station-input preference remains serialized for diagnostic compatibility, but is not offered in normal Settings; ordinary phone gameplay uses native input from the gold mark. Game audio stops before sensor stations and in-game Settings (which can open device calibration). Optional swipe-dash remains a separate prototype task. Physical touch comfort, sensor calibration, audio balance and haptic feel require device testing.

## Module ownership and storage

- `apps/mobile/lib/preferences/player_preferences.dart` defines immutable values and a strict, bounded JSON codec. Version 2 requires all thirteen fields (including `schemaVersion`); version 1 retains its exact ten-field shape and migrates to volume 70, music on and sound effects on. Unknown fields, unsupported versions, invalid enums/ranges and payloads over 2,048 bytes are rejected.
- `preferences_storage.dart` implements the app-support file adapter behind `PreferencesStorage`. The file is `swaybound/preferences.v2.json` under the platform application-support directory. If it is absent, a valid `preferences.v1.json` is migrated to the new path, preserving the original bytes. Writes flush a sibling temporary file before renaming it over the previous file. An unreadable v2 file does not silently fall back to v1.
- `preferences_controller.dart` owns asynchronous loading, immediate in-memory updates and one serialized writer. Pending edits coalesce, and a late completed write cannot mark a newer edit saved. The app owns one controller; injected controllers remain caller-owned.
- `preferences_scope.dart` supplies controller identity; pages subscribe explicitly. There is no global mutable singleton. `preferences_page.dart` owns controls, preview and save/retry/reset messages.
- `main.dart` creates and loads the controller. `level_screen.dart` maps preferences to real input layout, clears input and pauses on changes, and requests haptics from actual level events. `level_game.dart` applies only presentation/camera preferences.

A missing file means defaults. A failed write retains the current session values and offers **Retry saving settings**. An unreadable or future-version file is preserved: session edits are allowed but implicit writes are disabled. **Retry loading settings** explicitly reloads the saved file, replacing session values if successful. **Restore default settings** first preserves an unreadable original as a timestamped sibling, then writes defaults. Reset does not touch map or playtest storage. The UI reports saving and errors; abrupt process termination before a successful save can lose pending edits.

When adding persisted fields, add an explicit schema migration with fixtures for previous versions. Do not silently accept or overwrite unknown future versions. Calibration posture, sensor readings, raw audio/images, location and access grants are not settings and are never written here. No network service is involved.

## Motion and replay semantics

`StationPage` snapshots preferences on entry. `StationController` passes the selected sensitivity to each new native/synthetic `SensorSession`; `SensorFeatures` applies it before clamping tilt and relative rotation. The stationary Sensor Studio uses the same path.

The 3-degree neutral dead zone remains constant. For angle magnitude `a`, sensitivity `s` and original maximum `m`, the normalized magnitude is `clamp((a - 3) * s / (100 * (m - 3)), 0, 1) * 1000`, with negative values inside the dead zone clamped to zero. Tilt uses `m = 15` degrees, relative rotation `m = 25`. Low sensitivity therefore requires more motion while still reaching both full-scale endpoints. At 50%, full scale needs 27 degrees of tilt or 47 degrees of relative rotation; these are provisional mappings, not measured comfort recommendations.

Compass, pressure, proximity, stability, pulses, media and region features retain their existing scales. Equivalent sliders already produce normalized values. Replays record normalized values after extraction, so playback does not apply the current sensitivity again. Quality, timestamps, freshness and provenance remain unchanged. Recenter clears temporary calibration and pending input.

## Verification and modification checks

Run `flutter analyze`, `flutter test test/preferences --reporter expanded` and the full `flutter test --reporter expanded` from `apps/mobile`. Tests include real temporary-file reopen/preservation, serialized writes and failure recovery, mounted input and camera behavior, narrow safe areas, system Reduce Motion, haptic dispatch, gain endpoints and normalized replay stability. The main and source-only copies passed 259 mobile tests and both platform builds.

Actual iOS verification changed all nine settings, cold-restarted the app, observed all restored values, completed the starter level using the restored mirrored tap-to-hold layout, checked both landscape orientations, and restored defaults through the pause Settings route. Android verification currently covers installation and process startup for this build, not screen interaction. See [matching source/build identities and evidence](evidence/2026-09-08-preferences/README.md).
