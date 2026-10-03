# V2 mobile presentation evidence — 2026-09-08

Historical evidence: the bundled workshop sample was removed on 2026-10-04. Its original browser export remains at `../2026-09-08-editor/authored-map.v2.json` for regression checks.

Local iPhone 16e simulator, iOS 26.3, UDID `AD6D9C31-ED62-4BF8-AE35-FFCE7D839D49`. The Flutter iOS simulator debug build was installed and launched through `simctl`; UI actions and screenshots used the CUA Simulator app interface. No physical device or signed-device installation was used.

## Map identity and observed journey

- `apps/mobile/assets/levels/workshop-trial.v2.json` is byte-identical to the real browser export in `../2026-09-08-editor/authored-map.v2.json`.
- Canonical SHA-256: `552993f42d1f8c4a9c5375687911956dc178a2883eaab41f1786a407b2859645`.
- Home → Play local workshop map → Pause → enable Tap to hold controls → Continue → activate RIGHT through its actual accessibility action.
- The traveller visibly moved. A later observation showed **Light restored**, **1 attempt · 16.8 seconds**, and map prefix **552993f42d1f**. Time includes idle time in the room.
- Play again returned to Attempt 2 with LEFT/RIGHT/JUMP all released. Equivalent controls could be expanded and enabled; pausing and continuing returned the panel to **0 on**.
- `workshop-map.png`: corrected floor/traveller visibility above bottom controls.
- `completion.png` / `completion-ax.txt`: actual simulator completion and matching identity.
- `equivalent-panel.png`: explicit equivalent input enabled at value zero.

## Limits and findings

The first rendered version hid the traveller behind bottom controls. Camera padding now uses physical `canvasSize`, fixed-resolution scale and safe-area height; the corrected screenshot and a landscape regression test verify visibility.

Native accessibility initially exposed tap-toggle controls as disabled despite their callbacks. Explicit `enabled` semantics fixed this; the final native actions moved the traveller and completed the map.

CUA coordinate dragging still returns `noWindowsAvailable`, including after raising the Simulator window. The completion above uses the real optional tap-toggle input mode; it is **not** evidence of ordinary long-press touch, two-finger jumping or physical comfort. CUA setting the native slider value also left it unchanged. Actual slider gesture → mechanism movement and input isolation are covered by Flutter widget tests, not claimed as native simulator slider evidence.

This map has a traversable floor. Completing it proves the loaded map and application lifecycle, not every mechanism's challenge design. The map was bundled after export; API save/snapshot download/result submission, full campaign, native sensor readings, Android emulator startup and the formal production-art gate remain outstanding.

## Reproduction

Use the documented Flutter SDK from `apps/mobile`:

```sh
flutter analyze --no-pub
flutter test --no-pub --reporter expanded
flutter build ios --simulator --debug --no-pub
flutter build apk --debug --no-pub
```

The actual run used `/tmp/journalocracy-flutter-3.47.2/bin/flutter`; Android used the Android Studio bundled JDK and `/Users/LITC/Library/Android/sdk`. Mobile analysis passed, **102 tests passed**, iOS simulator build passed, and Android debug APK build passed. These are local verification results only.
