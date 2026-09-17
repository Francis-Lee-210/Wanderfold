# Local run replay and workshop results

This milestone follows `f09c454` on `feat/swaybound-complete-project`.
It implements fixed-tick movement/world replay, repairs held equivalent input
when collapsing its panel, and completes two actual iOS-to-workshop result
journeys. It does not finish the full project Goal.

## Actual iOS and browser observations

The final app launched on iPhone 16e / iOS 26.3 as PID **63615**. Both maps were
loaded from the real loopback API by PIN, showing the saved revision and exact
content hash. Their documents were previously authored/saved in the actual
editor; this milestone did not edit either map or weaken any collision rule.

| Map | Saved revision | Native completion | Workshop receipt (NZ local time) |
| --- | --- | --- | --- |
| Firstlight Quay | 3 | 1 attempt, 531 simulation ticks / 4.425 s | 2026-09-09 00:35:27, Run replay |
| Sway Channel | 2 | 1 attempt, 634 simulation ticks / 5.283 s | 2026-09-09 00:39:16, Run replay and Left/right tilt: replay |

Mobile and Web round duration to one decimal place. The [verification manifest](verification.json)
records full map hashes and snapshot IDs. The native page displayed **Light
restored** and **Received by the local workshop** in both cases; the editor
displayed the corresponding revision's actual client report. Both temporary
sessions were then revoked through the workshop. Reports remained visible, and
the committed browser captures contain no QR, PIN, token or result grant.

- Firstlight: [snapshot identity](firstlight-ios-snapshot.txt),
  [validated clip](firstlight-ios-validation.txt), [native completion](firstlight-ios-completed.jpg),
  [workshop version and report](firstlight-workshop-report.jpg).
- Sway: [snapshot identity](sway-ios-snapshot.txt),
  [validated clip](sway-ios-validation.txt), [running route](sway-ios-running.jpg),
  [native completion](sway-ios-completed.jpg), [workshop report](sway-workshop-report.jpg).

These runs used **Load matching example**, followed by **Play replay from start**.
The example fills the import field and passes through the same strict codec as
pasted JSON; it contains intentions only. Sway's derived tilt positions the rail
while the traveller is on the shore, then both jumps use the regular collision
world. This is not a native accelerometer measurement or a paused station replay.

Direct CUA typing initially changed quotes/field names and omitted JSON brackets
and colons. The parser rejected that input. The field now disables autocorrect,
suggestions and smart punctuation. A subsequent typing attempt preserved quotes
and names but still omitted structural punctuation; CUA clipboard calls timed
out, including after explicitly raising the Simulator window. Therefore **manual
JSON paste in the native app remains unverified**. Widget tests do cover correct
and invalid pasted text, edit-after-validation and import-to-result delivery.
The matching example path above has actual native validation evidence.

The browser initially retained the older report contract and rejected the new
movement label. Restarting the project's compiled local API and Vite development
server (`--force`), then reloading the browser, loaded the current contract.
The already-stored report then appeared; no report was seeded or rewritten.
Restart both clients after changing this shared contract during development.

Tap-to-hold was temporarily enabled for earlier manual attempts. It was restored
to **off** through the native pause UI before these final builds. Those manual
Firstlight attempts reached a checkpoint and died/retried; they did not produce
a completion. The new runs start fresh and are explicitly replay input.

## Checks actually run

From the root:

```sh
bash scripts/node-tool.sh npm run check
git diff --check
```

The root suite passed **58 Web tests, 6 API unit tests and 24 contract tests**,
workspace analysis/builds and generated-art drift checking. See [root output](root-check.txt).
The replay report contract test preserves distinct movement and world provenance.
No database migration or dependency version change was introduced; the complete
API integration suite was not rerun. The two real local save-snapshot/result
journeys above exercise the current API and PostgreSQL separately.

From `apps/mobile`, using `/tmp/journalocracy-flutter-3.47.2/bin`:

```sh
dart run tool/record_route_replays.dart
dart run tool/record_route_replays.dart --check
flutter analyze --no-pub
flutter test --no-pub
flutter build ios --simulator --debug --no-pub
JAVA_HOME='/Applications/Android Studio.app/Contents/jbr/Contents/Home' ANDROID_HOME='/Users/LITC/Library/Android/sdk' flutter build apk --debug --no-pub
```

Analysis passed and **285 mobile tests passed**. Tests mount each route at
30/60/144 render FPS, inject opposing live keyboard movement/jump, and require
the exact completion tick, zero deaths and replay provenance. Other new checks
cover strict identity/limits/pulses, single completion delivery, input exhaustion
without a fabricated pass, matching-example review and stale validation clearing.
The held-input regression first failed on the old collapse behavior, then passed
after collapse stopped clearing values; the visible Stop action still clears them.

Final main iOS / Android builds passed in **9.4 / 13.4 seconds**. A source-only
copy at `/tmp/swaybound-replay-clean.winj4fo_` excluded dependencies, build outputs
and personal signing. Offline Pub resolution, analysis and **285 tests** passed;
iOS / Android builds passed in **38.3 / 34.7 seconds**. All **405 non-documentation
production files** match the working source exactly. See `clean-*.txt` and the
manifest. The clean iOS bundle uses the tracked default identifier; that app was
not installed over the user's personal simulator identity.

The final main APK installed successfully to the existing `emulator-5554` and
cold-started `nz.ac.auckland.cs734.journalocracy_mobile/.MainActivity` in **4458 ms**.
See [install/launch output](android-launch.txt). This launch check does not establish
Android visual interaction, sensors or performance under play.

Initial sandboxed Flutter execution could not write its existing tool-state file;
the authorized cache-access run passed. Logs remove ANSI sequences and trailing
whitespace only. JPEGs are original CUA captures. The user's signing file retained
SHA-256 `2fe6b2c25344c660c1f229837775097e2cb6ca9e04bacbdf7661f15028b061c7`
and remains outside staging.

## Remaining scope

See [operation, format and modification entry points](../../SWAYBOUND_RUN_REPLAYS.md).
This milestone does not claim Windridge's station-confirmed wind transaction,
native clipboard entry, physical sensors or comfortable touch controls are
accepted. Android's full visual UI journey also remains separate from its build,
installation and launch checks.

The full Goal still includes the sixteen story maps and four labs (three story
maps currently exist), remaining B art production gates, brand/audio, optional
dash and progression refinements, local community/publication/moderation/admin,
performance/security/recovery checks and complete delivery documentation. All
work remains local; nothing was pushed, published, deployed or merged.
