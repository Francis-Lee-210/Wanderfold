# Actual simulator playtest and offline recovery

This evidence was produced by the mobile playtest changes following local commit `63af9bb`. It uses the real local API and PostgreSQL database, the existing browser-authored QA map, and the compiled iOS simulator app. No remote service, physical installation, push, PR or deployment was involved.

## Exact version

- Draft: `c6fdd552-7150-4a35-bea2-663e513e095b`, revision **5**.
- Snapshot: `4c16e425-cf01-4f9a-8300-a8f1b3f5fbbf`.
- SHA-256: `dbccdb317cbec0cc5673f9044ffcdc07e69f6f9db71cd7defc693d116072221f`.
- Session: `52281af6-c9ee-48d9-a53a-97f4a5cdef8c`; created in the actual Web panel. It was revoked after both results were verified, removing active QR/PIN access while preserving history.
- iPhone 16e simulator, iOS 26.3. The input mode was the app's explicit **Tap to hold controls**, operated through CUA accessibility actions. World-input usage is empty on this flat QA map. This is actual game simulation driven by the UI, not an injected completion or synthetic HTTP report.

## Observed journey

1. Created a playtest of the saved map in the Web editor. Entered its six-digit PIN in the simulator with real text input. An AX `setValue` attempt did not update Flutter's controller and was rejected as empty; typing then succeeded. The app displayed the exact verified revision/hash.
2. Started the downloaded map, enabled Tap to hold in Pause, resumed and moved right to the exit. The game displayed **Light restored**, **1 attempt · 22.1 seconds**, and **Received by the local workshop**. The Web panel showed one matching result. The database's exact active simulation duration is **22108 ms**.
3. Stopped only the confirmed loopback API process. Chose Play again and completed again through the game controls. The UI displayed **2 attempts · 32.9 seconds** and **Saved on this device** with the unavailable-server message. Attempts/time are cumulative within the same level page. Exact cumulative duration is **32883 ms**.
4. Read the simulator's application-support queue without exporting tokens. Generation 3 contained the second report as pending and the first as accepted history. Terminated the simulator app, restored the API and relaunched the app. Startup recovery sent the existing pending payload automatically.
5. Reopened the mobile workshop: zero pending, two accepted local history entries. Generation 4 contained the same second report in history. Web and database contained exactly two distinct completions; the second report matched the pre-termination payload exactly once. Revoked the QA session after verification.

## Artifacts

- `ios-completion.jpg` / `.txt`: actual online completion and receipt.
- `ios-offline-completion.jpg` / `.txt`: actual offline completion, preserved locally.
- `offline-queue-state.json`: credential-free pending report before termination.
- `ios-restarted.txt`: app UI after restart, zero pending and two receipts.
- `restarted-queue-state.json`: credential-free accepted history after automatic retry.
- `database-results.json`: read-only PostgreSQL join across session/snapshot/grant/result; timestamps explicitly treated as UTC, matching Prisma/API semantics.
- `web-received-results.jpg` / `.txt`: exact snapshot identity and both real simulator results after revocation. Earlier synthetic Web fixture results belong to another session and are not counted here.

Native screenshots are unedited JPEGs from CUA. The native CUA scroll operation returned `noWindowsAvailable`; off-screen buttons were reachable through their exposed accessibility actions. This is not evidence that physical scrolling, pointer holding, camera capture or multisensor handling has been tested. The paper presentation remains the procedural trial, not the production-art gate.

## Local validation

- Main worktree: `flutter analyze --no-pub` passed. Final full `flutter test --no-pub --reporter compact` passed **124 tests**.
- Main worktree: full root `bash scripts/node-tool.sh npm run check` passed **58 Web**, **6 API unit/health**, **23 contract tests**, generated-artifact checks, lint/types and builds.
- `flutter build ios --simulator --debug --no-codesign --no-pub` passed; final incremental build took 8.1 seconds. Installed and launched only on the named simulator.
- `flutter build apk --debug --no-pub` passed in 43.7 seconds, including the new storage dependency. Android launch remains unverified.
- A widget-test timer initially called a guarded Flutter assertion from the API fixture; this was replaced with a plain immutable-payload check. The isolated scheduler tests and final full suite passed. A real navigation defect was also fixed: failed local persistence now disables explicit exit/restart buttons as well as system-back handling until retry or deliberate discard.
- Source-only staged checkout `/tmp/swaybound-playtest-mobile-clean.jpxejlbk`: offline Flutter resolution, analyzer and all **124 mobile tests** passed; offline npm ci installed 539 packages with zero audit findings; full root check passed **58 Web / 6 API unit / 23 contracts** tests, generated checks, lint/types and builds. No private environment, generated dependency directory or user signing edit was copied into source. The existing optional fsevents install-script notice remained unapproved.
- The same clean source passed **22 real PostgreSQL integration tests**, with private test configuration supplied only to the test process and no mutation of the app database. An old empty-movement rejection expectation was replaced with unknown-mode rejection, and an explicit no-movement idempotency case was added.

The same source-only checkout also built an unsigned iOS simulator app in 21.6 seconds using the tracked project identity, without the user’s personal Team/Bundle Identifier edits. Its staged application/contracts source files matched the clean-verified files byte-for-byte.
The clean source also built the Android debug APK in 20.0 seconds; no pre-existing application build output was copied.
