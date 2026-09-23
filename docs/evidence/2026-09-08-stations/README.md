# Safe-station and replay evidence

This is a local implementation milestone. It is not the complete campaign, production asset pack, physical-device validation or completion of the full Swaybound Goal.

## Actual cross-device flow

The existing local Paper Workshop was used through CUA to save a new copy named **Safe station · replay trial**, place a Region constellation at (3, 15), place a three-tile Paper gate at (10, 14), and connect the constellation's held active output to the gate's open input. The activation area includes the spawn's static floor. No map was fabricated behind the editor UI.

- Saved draft revision: **2**.
- Fixed snapshot: `585d083d-9602-4d4c-8008-06790edcae02`.
- Canonical map SHA-256: `29a17fabc4754a7667c5b720dd52d26ae638ce77dee17a5d01aa1f26691fc9d3`.
- Browser Export JSON produced `authored-map.v2.json`; the raw file SHA-256 differs from the canonical hash because the portable export is formatted JSON.
- The final iPhone 16e / iOS 26.3 simulator build loaded that exact snapshot, imported the previously captured **2,874-tick / 23.95-second** input clip, selected Replay and reached **904**. The complete clip naturally finished before Keep result.
- Keep result opened the paper gate. Actual tap-to-hold movement traversed the room to **Light restored: 1 attempt, 26.3 seconds**. Station time is paused and is excluded from game duration.
- The workshop received the report for revision 2 at **2026-09-08 19:02:33 Pacific/Auckland**, showing **Tap to hold / Coarse region sample: replay / Client-reported pass**. This is stored local client-reported evidence, not server-authoritative movement verification.
- The local playtest was then revoked; its snapshot and report remain reviewable. No active PIN, bearer link or result credential is included in this evidence folder.

## Capture stages

`editor.png` shows the actual saved brick composition and signal connection. `ios-verified-snapshot` and `ios-access-required` are early captures before the foreground/import fixes; they are not presented as final-source UI verification.

The `ios-intermediate-*` captures correspond to runtime hashes in `intermediate-runtime.json`, process **4649**. Explicit Allow Once returned to idle; Start restored a usable button and produced native API seed **904 / quality 1000** from a **system-simulated** 45.5,45.5 fixture. Home reached SpringBoard and foregrounding retained process 4649 with capture stopped and confirmation disabled. The cancelled preview could still be inspected, but its state had not been applied to the room. The native capture was copied and pasted into the app's import field; its actual full text is `native-simulated-region.input-replay.json`.

That file contains only normalized input and recorded origin metadata. Native describes the original acquisition API; it does not claim physical GPS. Replay always emits origin replay. The map/clip pair also passes the pure-Dart integration test through gate opening and the exit.

Final-source evidence is `ios-final-imported`, `ios-final-replay-finished`, `ios-final-completed`, and `editor-final-report`. The successful final simulator process is **11067**, using the source hashes in `verification.json`. `ios-final-verified-snapshot` was captured in earlier process 9597 of the same final source, before the UI-tool recovery below.

All images are unmodified CUA screenshots. AX/report text has only trailing-whitespace and final-newline normalization. The extracted replay was read from the real editable field, parsed and serialized without changing its data.

## Fixes found during validation

- Permission UI initially returned to a disabled Start button because the resumed foreground flag did not rebuild the page. A lifecycle widget regression now covers inactive → resumed → explicit Start.
- Import initially disposed TextEditingController as soon as showDialog returned, before the exit animation unmounted the field. The real simulator showed a framework assertion; a new copy/import widget regression reproduced use-after-dispose. The dialog now owns the controller through its own disposal, and the same regression plus the final real import pass.
- Back now stops capture before Navigator returns to the room; it does not rely on delayed route disposal. Import/confirm/exit actions are serialized by the page. A live-preview Back regression verifies no mechanism state or input leaks into the room.
- Review restored ward protection and wind forces during the three-second grip interval and made an upstream disable cancel that hold immediately.
- A bulk **typeText** automation attempt made Runner and the Simulator host busy. Targeted test-app termination, device shutdown and normal termination/reopening of the confirmed Simulator host restored CUA. No device was erased. The successful final import used a single system paste, including the actual iOS Allow Paste action. Bulk fixtures should be pasted, not injected as individual keystrokes; this tool incident is not counted as a successful import.

## Reproducible checks

Toolchain: `/tmp/journalocracy-flutter-3.47.2/bin/flutter`, selected local Flutter 3.47.2 / Dart 3.13.2. The repository's broader SDK provenance handoff remains separate.

From `apps/mobile`, both the main working copy and source-only checkout `/tmp/swaybound-station-clean.263yoipq/apps/mobile` passed:

```sh
flutter analyze --no-pub
flutter test --no-pub
flutter build ios --simulator --debug --no-pub
flutter build apk --debug --no-pub
```

Each checkout passed **214 tests**. The source-only checkout first passed `flutter pub get --offline`; it contains no copied build/dependency directories and uses the tracked iOS identity file rather than personal signing settings. All nine changed source/test files match it byte-for-byte. Main final builds took **10.3 s / 7.9 s**; source-only final builds took **10.9 s / 8.0 s**. Initial fresh source-only builds took 46.8 s / 33.3 s before subsequent UI corrections.

The focused import regression failed before the controller-lifetime fix and passed afterward. Final checks and per-file hashes are in `verification.json`. Logs are `/tmp/swaybound-station-{analyze,tests,ios,android}.log`, corresponding `clean-*` files, and `swaybound-station-import-regression-{before,after}.log`. No dependencies or lock versions changed. Web/backend source suites from earlier milestones are not counted as new runs; the actual local save/snapshot/report UI flow above was run anew.

The user's personal iOS project file remains unstaged, SHA-256 `2fe6b2c25344c660c1f229837775097e2cb6ca9e04bacbdf7661f15028b061c7`. No physical install, remote push/PR/merge, deployment, external mail or purchase occurred.

Still pending for the full Goal: Android simulator execution, final campaign/device labs and art/audio, broader native-family gameplay/device QA, QR capture/decoding, persistent product progression and the remaining publication/moderation/product requirements. This milestone does not claim those passes.
