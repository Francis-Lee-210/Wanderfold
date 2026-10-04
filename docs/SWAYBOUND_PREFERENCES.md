# Player preferences

Home and the paused level expose **Settings**. Audio, camera and sensor changes apply immediately and are saved on this device. **Settings → Controls** opens a full-screen static preview with a local draft: **Save** awaits persistence, **Undo** restores the last saved controls, and **Back** offers Save/Discard/Keep editing for a dirty draft. Returning from Settings leaves the same level paused until **Continue**. **Tap to hold** is configured in Controls; the pause panel keeps only navigation and recovery actions. The debug Movement Test Room retains its original fixed control zones.

On Android, Settings uses three categories: **Controls**, **Audio and haptics**, and **Motion
and sensors**. Categories and controls use the available window width and text
scale, with readable scrolling at large accessibility sizes. On short landscape
windows, Controls opens size/opacity adjustments from the Joystick/Action buttons
so the preview and Save/Undo/Back remain usable. Android game feedback uses the
system touch-feedback setting; enabling only the in-game switch cannot override a
disabled system setting. iOS retains its existing single-page Settings layout and
inline Controls inspectors.

| Setting | Default | Effect |
|---|---|---|
| Joystick size | 96 | Independent diameter, 56–144 logical pixels; floating origin in the movement half. |
| Action size | 76 | Independent diameter, 56–128 logical pixels; fixed gameplay circle. |
| Joystick opacity | 55% | Adjustable from 25% to 100%; does not change hit testing. |
| Action opacity | 65% | Adjustable from 25% to 100%; dot for Jump, sparkle for 5-3 Interact. |
| Action position | x 0.8, y 0.86 | Drag in the editor. Normalized in its assigned half; the complete circle is constrained to that half and SafeArea. |
| Swap control sides | Off | Joystick on right, action on left; world directions stay unchanged. |
| Tap to hold | Off | Drag/release latches a direction; repeat it or tap neutral to stop. Tap Jump to latch/release; Interact stays momentary. Pause/interruption clears input. |
| Reduce camera and Home motion | Off | Removes Home parallax and speed-based camera look-ahead; enlarges camera dead zones. System Reduce Motion also enables this without changing the saved value. |
| Tilt and rotation sensitivity | 100% | 50–200%, steps of 25; changes tilt and relative-rotation feature extraction in native and synthetic sessions. |
| Haptic feedback | On | Requests light checkpoint, medium fall and heavy completion feedback when the foreground device supports it. |
| Game volume | 70% | Sets music and effect volume from 0–100%; zero silences both. |
| Music | On | Plays the original soft ambient loop during active play. |
| Sound effects | On | Plays original feedback for accepted jumps, landings, checkpoints, death, gate opening, kept station results and completion. Independent of haptics. |

The Controls preview reuses the gameplay renderer over 5-1 pasture scenery, terrain and a stationary traveller, with no simulation, mechanisms, capture or progression. Short screens/large text use compact size/opacity inspector dialogs while the preview and footer remain available. Default gameplay movement uses horizontal semicircles with a 12% circular dead zone; Alpine and custom climb-wall maps use four cardinal sectors, with exact diagonal ties selecting horizontal. One movement finger and one action finger retain their assigned roles across the midpoint. Default Jump remains held until its owning finger releases. See the [Wanderfold implementation guide](WANDERFOLD_MOBILE_UI_REDESIGN_GUIDE.md).

These settings do not change map identity, physics, world rules, playtest results or recorded normalized input. The previous station-input preference remains serialized for diagnostic compatibility, but is not offered in normal Settings; ordinary phone gameplay uses native input from the gold mark. Game audio stops before sensor stations and in-game Settings (which can open device calibration). Optional swipe-dash remains a separate prototype task. Physical touch comfort, sensor calibration, audio balance and haptic feel require device testing.

## Module ownership and storage

- `apps/mobile/lib/preferences/player_preferences.dart` defines immutable values and a strict, bounded JSON codec. Version 3 requires nineteen fields (including `schemaVersion`); version 2 retains its exact thirteen-field shape and version 1 its exact ten-field shape. Older size presets migrate to both diameters; inset/lift approximate normalized action placement. Mirroring, Tap to hold and unrelated settings survive. Version 1 supplies volume 70, music on and sound effects on. Legacy size/inset/lift fields remain serialized for compatibility but are no longer editor controls. Unknown fields, unsupported versions, invalid enums/ranges and payloads over 2,048 bytes are rejected.
- `preferences_storage.dart` implements the app-support file adapter behind `PreferencesStorage`. The file is `swaybound/preferences.v3.json` under the existing platform application-support directory. If absent, the adapter tries v2 then v1 and writes v3 while preserving original bytes. Writes flush a sibling temporary file before renaming it over the previous file. An unreadable/future current file does not silently fall back to an older file.
- `preferences_controller.dart` owns asynchronous loading, immediate non-control updates, transactional `saveControls` and one serialized writer. Control Save merges only editor-owned fields onto the latest settings and applies them after its snapshot write succeeds; a failed snapshot write retains the old active controls and the editor draft. Pending edits coalesce, and a late completed write cannot mark a newer edit saved. The app owns one controller; injected controllers remain caller-owned.
- `preferences_scope.dart` supplies controller identity; pages subscribe explicitly. There is no global mutable singleton. `preferences_page.dart` owns Settings and save/retry/reset messages; `controls_page.dart` owns the draft, preview, inspectors and Save/Undo/Back transaction.
- `main.dart` creates and loads the controller. `level_screen.dart` maps preferences to real input layout, clears input and pauses on changes, and requests haptics from actual level events. `level_game.dart` applies only presentation/camera preferences.

A missing file means defaults. A failed non-control write retains the current session values and offers **Retry saving settings**. An unreadable or future-version file is preserved: session edits are allowed but implicit writes are disabled. **Retry loading settings** explicitly reloads the saved file, replacing session values if successful. **Restore default settings** first preserves an unreadable original as a timestamped sibling, then writes defaults. Reset does not touch map or playtest storage. The UI reports saving and errors; abrupt process termination before a successful save can lose pending edits.

When adding persisted fields, add an explicit schema migration with fixtures for previous versions. Do not silently accept or overwrite unknown future versions. Calibration posture, sensor readings, raw audio/images, location and access grants are not settings and are never written here. No network service is involved.

## Motion and replay semantics

`StationPage` snapshots preferences on entry. `StationController` passes the selected sensitivity to each new native/synthetic `SensorSession`; `SensorFeatures` applies it before clamping tilt and relative rotation. The stationary Sensor Studio uses the same path.

The 3-degree neutral dead zone remains constant. For angle magnitude `a`, sensitivity `s` and original maximum `m`, the normalized magnitude is `clamp((a - 3) * s / (100 * (m - 3)), 0, 1) * 1000`, with negative values inside the dead zone clamped to zero. Tilt uses `m = 15` degrees, relative rotation `m = 25`. Low sensitivity therefore requires more motion while still reaching both full-scale endpoints. At 50%, full scale needs 27 degrees of tilt or 47 degrees of relative rotation; these are provisional mappings, not measured comfort recommendations.

Compass, pressure, proximity, stability, pulses, media and region features retain their existing scales. Equivalent sliders already produce normalized values. Replays record normalized values after extraction, so playback does not apply the current sensitivity again. Quality, timestamps, freshness and provenance remain unchanged. Recenter clears temporary calibration and pending input.

## Verification and modification checks

Run `flutter analyze`, `flutter test test/preferences --reporter expanded` and the full `flutter test --reporter expanded` from `apps/mobile`. Tests include real temporary-file reopen/preservation, serialized writes and failure recovery, mounted input and camera behavior, narrow safe areas, system Reduce Motion, haptic dispatch, gain endpoints and normalized replay stability. The original preferences milestone passed 259 Mobile tests and both platform builds; this is historical evidence, not acceptance of the new joystick UI.

Historical iOS verification changed all nine old settings, cold-restarted the app, observed all restored values, completed the starter level using the restored mirrored tap-to-hold layout, checked both landscape orientations, and restored defaults through the pause Settings route. Android verification currently covers installation and process startup for this build, not screen interaction. See [matching source/build identities and evidence](evidence/2026-09-08-preferences/README.md).

For the current v3 migration, editor transaction, joystick and Home verification,
see [Issue #117 implementation evidence](WANDERFOLD_MOBILE_UI_REDESIGN_GUIDE.md#14-implementation-record-and-review-handoff).
Physical touch and upgrade acceptance of this redesign remain pending.
