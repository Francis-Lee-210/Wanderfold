# Campaign milestone evidence — 2026-09-08

Base commit: `191c8ac`. This milestone adds the official journey/progress modules
and the first two editor-authored story maps. It is not completion of the full
sixteen-stage/four-experiment Goal. Exact source and artifact hashes are in
`verification.json`.

## Reproducible checks

Flutter commands used `/tmp/journalocracy-flutter-3.47.2/bin/flutter` (Flutter
3.47.2 / Dart 3.13.2), from `apps/mobile`. The source-only check used
`/tmp/swaybound-campaign-clean.ncmyyny8/apps/mobile` with tracked baseline Xcode
identity, rather than the personal signing edit. Android used
`JAVA_HOME='/Applications/Android Studio.app/Contents/jbr/Contents/Home'` and
`ANDROID_HOME='/Users/LITC/Library/Android/sdk'`.

| Check | Main checkout | Source-only copy |
| --- | --- | --- |
| `flutter pub get --offline` | Existing locked dependencies | Passed |
| `flutter analyze --no-pub` | Passed, 2.8 s | Passed, 3.5 s |
| `flutter test --no-pub --reporter expanded` | 271 passed | 271 passed |
| `flutter build ios --simulator --debug` | Passed, Xcode 9.7 s | Passed, Xcode 33.6 s |
| `flutter build apk --debug` | Passed, Gradle 12.0 s | Passed, Gradle 41.6 s |

The 12 new tests exercise actual bundled maps, progression and input-origin
equality, checksum/file corruption and future-schema preservation, save races,
failed reads/writes, restored best statistics and actual widget keyboard input
through completion/Next/guide navigation. One widget case runs at 568×320.
The map routes use normal simulation steps, without teleporting the traveller or
setting a completed flag. They exercise all four normalized world-input origins;
they do not acquire four kinds of real hardware input.

Focused testing exposed a ListTile background hiding Material ink; the card now
owns its shaped Material. Invalid UTF-8 recovery was added using byte reading
and explicit decoding. The initial traversal fixtures were corrected to stop at
the real goal overlap and to use the existing tilt-to-velocity rail rule. Route
tests wait for observed navigation animations, independently of the game ticker.
These fixture corrections did not change physics or mechanism rules.

Final logs are `/tmp/swaybound-campaign-{analyze,full-test,ios,android}.log` and
`/tmp/swaybound-campaign-clean-{pub,analyze,tests,ios,android}.log`. Web/API source
did not change; their full suites were not rerun for this milestone. A Node
24.20 execution through `bash scripts/node-tool.sh node --input-type=module`
used the contracts package's `parseLevelV2(..., 'playable')` and `canonicalHash`
to validate both bundled exports against the manifest, matching Dart's hashes.
No dependency or lockfile changed.

## Actual workshop authoring

The signed-in local Paper Workshop at `http://127.0.0.1:5173` created, painted,
saved and exported both maps. No direct database/API fixture injection created
these maps. Export-to-asset copying preserved their exact bytes.

| Map | Saved revision | Export filename | Bytes |
| --- | --- | --- | --- |
| Firstlight Quay, final | 3 | `1-1-Firstlight-Quay.v2 (1).json` | 25175 |
| Sway Channel | 2 | `1-2-Sway-Channel.v2.json` | 25553 |

- `firstlight-workshop-final.jpg/.txt`: final revision 3, ledges at row 14.
- `firstlight-workshop.jpg/.txt`: intermediate revision 2, ledges at row 13;
  retained as authoring history, not evidence of the final bundled geometry.
- `sway-channel-workshop.jpg/.txt`: saved revision 2, the shore-side activation
  area and editable rail platform.

See [campaign notes](../../SWAYBOUND_CAMPAIGN.md) for identities, geometry,
teaching intent and modification entry points.

## Actual iOS simulator observations

Device: iPhone 16e, iOS 26.3, UDID
`AD6D9C31-ED62-4BF8-AE35-FFCE7D839D49`.
Installed the final main-checkout simulator app and launched
`nz.ac.auckland.cs734.swaybound` as PID **40086**.

1. Home → Play official levels displayed **0 / 2**, first stage available and
   second locked. The short landscape page scrolls to both stage cards.
2. Continue → briefing → Start stage loaded Firstlight Quay with the matching
   `1fe3df7a6606` map identity. No irrelevant sensor-station/equivalent panel was
   offered on this no-channel map.
3. Enabled Tap to hold through Pause and used visible touch controls. The first
   block was crossed; later attempts triggered the spike/checkpoint recovery,
   reaching **Attempt 4** beside the authored lantern. This interactive session
   did **not** complete the map. A stale AX element during a multi-click sequence
   was refreshed; it is not treated as an app crash or successful action.
4. Pause → Stage guide → Back to pause left the same level paused. Restored Tap
   to hold to its original off value, then returned to the journey.
5. Actual on-device `campaign-v1/progress-1.json` contained schema 1, generation
   1, lastStage `firstlight-quay`, and an empty cleared list. No progress was
   seeded. After terminate/launch, PID **41795** showed the restored saved state,
   **0 / 2**, first stage Continue and second still locked. This verifies entered
   stage persistence, not a completed-stage cold restart.

Unmodified JPEG screenshots:
`journey-initial`, `journey-cards`, `firstlight-briefing`, `firstlight-running`,
`firstlight-pause-guide`, `firstlight-returned-paused`, and
`journey-after-cold-restart`. Full AX text accompanies the workshop captures and
the post-restart journey. Trailing whitespace in AX lines is trimmed; no-change
incremental responses are not retained as full snapshots. The screenshot API
returned JPEG bytes; no image editing or reconstruction was applied.

Completion, unlock, Next and restored cleared progress passed automated widget
and file/controller checks. Interactive simulator completion of both official
maps and a completed-progress cold restart remain outstanding under the active
Goal; the observations above do not replace those checks.

## Android and remaining scope

Installed the final APK on the confirmed AOSP API 36 `emulator-5554`. A cold
`am start -S -W` resolved `nz.ac.auckland.cs734.journalocracy_mobile/.MainActivity`
with status ok, **6558 ms**, process **2605**. This is installation/process-launch
evidence. Android journey interaction remains unverified.

The user's iOS signing/identity file remains unchanged and excluded from the
milestone, SHA-256
`2fe6b2c25344c660c1f229837775097e2cb6ca9e04bacbdf7661f15028b061c7`.
No remote state, deployment, physical device, external recipient or cloud
resource was changed. Formal paper art/audio, the three-map asset reuse gate,
remaining fourteen story maps/four labs, Android UI, community/moderation and
other full-Goal requirements remain active work.
