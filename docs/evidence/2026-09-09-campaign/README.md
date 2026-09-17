# Complete campaign integration: local evidence

This working milestone starts from `3c91182` on
`feat/swaybound-complete-project`. It preserves the existing three maps and adds
thirteen story maps plus four independent laboratory maps. The complete Goal
remains active: audio, public mobile play/results and final local acceptance
are separate remaining work.

## Actual editor and simulator journey

All seventeen new maps were imported into the formal Paper Workshop, saved to
its real local PostgreSQL-backed drafts at revision 2, and exported using its
normal download action. `editor-roundtrips.json` records each draft and content
hash. The bundled bytes were replaced by those actual downloads after structural
equality was confirmed. All seventeen then passed TypeScript playable validation
and exact canonical-hash comparison. The original three maps retain their earlier
[authoring evidence](../2026-09-08-paper-art/README.md).

Representative editor captures show [quiet charging](quiet-gallery-editor.png),
[the five-input finale](homeward-light-editor.png), [pressure](pressure-lab-editor.png)
and [the region experiment](region-lab-editor.png). These are editor views,
not screenshots of runtime completion.

Prism Crossing was loaded into the installed iPhone 16e / iOS 26.3 simulator
through its real temporary PIN flow. The app verified revision 2 and hash
`ec733d39aa0b13e8cd640f7a357a39fe1d0c8361d87382d87c22b35b5269a350`.
The matching recorded-input example then ran through the ordinary 120 Hz game
loop for 925 ticks: one attempt, 7,708 ms, without changing world positions,
collision rules or completion state. The app showed
[Light restored and the received receipt](prism-simulator-receipt.png).

The real owner API returned one matching result; its response is preserved in
`prism-server-result.json`. It records both relative rotation and stability as
**replay**, movement as **replay**, and `clientClaimed: true`. It does not attest
physical sensor acquisition or competitive proof. The response was captured
before revocation; the exact temporary session was then revoked successfully.
The [actual workshop result view](prism-workshop-result.png) shows that revoked
session, its full snapshot identity and the same 7.7-second report. No usable
PIN, token, result grant, account password or cookie is retained here.

The normal API used the previously compiled community service with the rebuilt
shared catalogue. Its existing loopback listener was restarted to load the new
quietCrystal definition. The unfinished public-play source was not activated;
its database migration remains separate from these editor saves and temporary
playtest results.

## Paper runtime visual gate

The bounded B visual inspection passed after one presentation repair. An
empty-cell spike had a 16-pixel gap between its authoritative hazard envelope
and the ground, making it appear to float. The Flutter and Web renderers now
draw a narrow folded attachment only when solid terrain immediately backs the
spike. Its sprite, danger area, map parameters and collision rules stay unchanged;
the attachment does not draw a walkable platform edge.

`apps/mobile/tool/verify_paper_runtime.dart` drove the production `LevelGame` and
`LevelPaperScene` with the existing bundled normalized-input replays. Firstlight
Quay (531 ticks), Sway Channel (634 ticks) and Prism Crossing (925 ticks) all
reached their actual goals with zero deaths. A separate Firstlight attempt used
ordinary movement to hit the spike and recover at its visited checkpoint.
No player position or completion state was injected. This is local simulation
and renderer evidence, separate from the iOS simulator/API journey above.

Seven selected PNGs preserve the necessary visual coverage from the final
50-image run. They were actually opened and inspected; long platforms, single-cell
pillars, corners, decorations and mechanism silhouettes showed no blocking seam
or landing ambiguity after the repair. The full
[verification record](paper-runtime/verification.json) retains all 41 capture
records, route transitions, 18 animation-frame identities and six timing sample
sets; only the selected images below are archived here.

| Final image | Coverage |
| --- | --- |
| [Firstlight overview](paper-runtime/firstlight-quay-overview.png) | Ground joins, single-cell pillar, ledges, corner and repaired spike attachment. |
| [Sway moving rail](paper-runtime/sway-channel-railPlatform-active.png) | Actual displaced platform, landing top and normal left camera boundary. |
| [Prism overview](paper-runtime/prism-crossing-overview.png) | Third reused map, closed gate and decoration connections. |
| [Prism active bridge](paper-runtime/prism-crossing-stabilityBridge-active.png) | Open gate silhouette, extended bridge and lit checkpoint. |
| [Traveller frame contact sheet](paper-runtime/traveller-frames-contact.png) | All 18 actual frames; row-major order is the record's sorted `animationFrames` list. |
| [Firstlight recovery](paper-runtime/firstlight-checkpoint-recovery.png) | Restored traveller, lit checkpoint, retained spike shape and normal right camera boundary. |
| [Prism upper boundary probe](paper-runtime/prism-crossing-top-right-camera-probe.png) | Explicit presentation-only camera probe; not a player traversal or completion claim. |

The final artifact command, run from the repository root, was:

```sh
XDG_CONFIG_HOME=/tmp/swaybound-render-qa-config \
FLUTTER_SUPPRESS_ANALYTICS=true DART_SUPPRESS_ANALYTICS=true \
SWAYBOUND_PAPER_QA_OUTPUT=../../output/paper-runtime-qa/round-2 \
SWAYBOUND_FLUTTER_SDK=/tmp/journalocracy-flutter-3.47.2 \
bash scripts/flutter-tool.sh test --no-pub tool/verify_paper_runtime.dart
```

That final tool run passed its one bounded test. The preceding scoped run also
included `test/presentation/paper_hazards_test.dart` and
`test/presentation/paper_atlas_test.dart` (5/5 total). The corresponding Web
`vitest run src/art/paper-atlas.test.ts` passed 2/2; targeted Dart analysis,
Web ESLint and TypeScript checks passed. These scoped results are not added to
the separate milestone's aggregate Flutter/Web/API test counts.

The archived verification JSON is byte-identical to the final output, SHA-256
`67456670a14d0236cc823b5dfe9889d81f8f01bad93b5db0a3f2d6ce6307cd1a`.
Its tool source SHA-256 is
`58520cefe48359eda9f633aa47eed45650c869bf24d2f0b9b92d2e1f524b14b5`;
the record includes all renderer/generated-pack source hashes and map hashes.
The seven PNGs were copied byte-for-byte from the same round-2 directory.

On macOS 15.7.5 / arm64, each timing set used 20 warm-up draws, 120 recorded
picture draws and 30 raster/readback calls at 768 × 432. Picture-recording
medians ranged from 0.165 to 0.374 ms and p95 from 0.619 to 8.081 ms.
Raster/readback medians ranged from 3.410 to 5.181 ms, p95 from 8.442 to
32.885 ms, with a 113.393 ms maximum. The large final-run tails are retained;
they do not establish their cause or an isolated performance regression. This
measures the host Flutter test process, not actual engine `FrameTiming`, frame
rate or physical-phone performance. PNG encoding, disk I/O, UI composition and
native sensor acquisition are excluded. The local visual gate is passed;
device-performance acceptance remains open, with no visual evidence requiring
the B-to-E fallback.

## Current native builds and interaction

The final content/pressure/brand source batch built successfully for iOS simulator
(Xcode phase 15.3 seconds) and Android debug (Gradle phase 23.6 seconds).
`native-smoke.json` records commands, artifact hashes, a mobile source fingerprint,
the preserved personal iOS project hash and the actual scope of each check.
Both apps were installed over their existing simulator data and launched.

On iPhone 16e / iOS 26.3, actual UI inspection showed 0/16 story progress, all four
chapter filters, independent laboratory entry, and
[Pressure Lighthouse running](ios-pressure-start.png). The
[iOS launcher](ios-launcher.png) displays Swaybound's selected icon and name.

On the existing API 36 Android emulator, actual taps and swipes opened the journey
and independent pressure lab, moved the traveller into its station, started
equivalent input and confirmed environment value 0. Lowering ballast raised the
island; Balance stopped it at the displayed
[1.7-tile height](android-pressure-balanced.png). Keep result returned to the game
with [that raised island retained](android-pressure-kept.png) and equivalent
collection disabled. The [app drawer](android-launcher.png) shows the brand icon.
This verifies installed touch/station behavior, not a complete Android playthrough
or a physical barometer. The first slow inspection reached the 60-second clip
limit; normal Sample again recovered and the second run completed these steps.

The Android emulator initially displayed a System UI not responding prompt.
Choosing Wait restored its UI and the recorded interactions then completed.
Neither that recovery nor these debug builds establish physical-phone performance.
No uninstall, data reset, signing change or physical-device installation was used.

## Checks and interpretation

- The campaign manifest contains 16 story stages and four laboratories. Its
  focused library/progression/widget checks passed 14 tests, including preserved
  older saves, the full story unlock chain and real independent lab starts.
- Directed simulation tests cover the authored routes and wrong/absent input,
  checkpoint and retry behavior. Input-origin variants test normalized software
  paths; they do not become physical-device evidence by using a native label.
- The iOS build used for the Prism journey succeeded with an Xcode phase of
  15.2 seconds; its result remains evidence for that earlier installed snapshot.
  The subsequent integrated builds and their separate interaction scope are above.
- The integrated Flutter suite passed 365 tests and analysis was clean. The
  final Web suite passed 75 tests and its build; root npm checks also passed.
  Existing logs were inspected, rather than repeating those suites solely for
  this documentation update. Public-play API's 43 isolated database tests belong
  to the separate uncommitted public-play work, not this content milestone.
- Browser warnings were checked after the result workflow: zero warnings and
  zero errors were returned for the current console collection.

No remote branch, PR, deployment, external email, physical-device installation
or signing change was performed. Physical sensor quality/comfort and device
rendering performance remain later user acceptance, not a reason to skip the
remaining local product work.
