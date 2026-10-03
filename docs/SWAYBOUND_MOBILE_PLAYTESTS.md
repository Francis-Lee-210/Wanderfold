# Mobile playtests and result recovery

This local milestone connects the workshop's immutable playtest API to the actual Flutter/Flame level page. It is a debug-build entry, tested on the iOS simulator. The campaign and community publication flow remain upcoming work. Later milestones added native sensor safe stations, in-app [QR entry](SWAYBOUND_MOBILE_QR.md) and [system-link entry](SWAYBOUND_SYSTEM_LINKS.md).

## Run locally

For public testing, use [Wanderfold](https://wanderfold.app) and the
[deployed mobile guide](DEPLOYED_MOBILE_TESTING.md). For isolated local testing,
start the loopback API, database and workshop using the
[local backend instructions](SWAYBOUND_LOCAL_BACKEND.md). Build the Flutter app
with the pinned SDK and explicitly supply
`--dart-define=SWAYBOUND_API_ORIGIN=http://127.0.0.1:3000` (or the actual port).
On the iOS simulator, choose **Enter workshop playtest**, enter the six-digit
PIN or paste the Swaybound link shown by the editor, then choose **Load playtest**.
Check the title, revision and SHA-256 before **Play verified snapshot**.

The app accepts only the restricted `swaybound://play/session?token=...`
credential format or exactly six PIN digits. It cannot choose an API host from
a link. `LocalPlaytestTransport` uses the build's configured endpoint, defaulting
to `https://wanderfold.app`; it bypasses proxies, refuses redirects and limits
each complete request to 15 seconds and each response to 1 MiB. Hosted requests
use the configured HTTPS Origin. Explicit loopback development uses
`http://127.0.0.1:5173` as its browser Origin. Android local testing uses the
emulator-to-host port mapping in [Android local operation](SWAYBOUND_ANDROID_LOCAL.md).
The owner's iPhone Phone playtest report is recorded in
[deployment issues and feedback](../DEPLOYMENT_ISSUES.md); Android public
gameplay still needs its own evidence.

No broad insecure HTTP exception was added to Android or iOS configuration.
The encapsulated `dart:io` client owns these sockets. Public requests retain TLS
certificate validation. Earlier local simulator checks and current physical
public testing are separate evidence; successful builds do not establish every
device or gameplay scenario.

A download is playable only after strict V1/V2 parsing, canonical SHA-256 verification, snapshot metadata agreement, supported rules/art/component checks and credential-expiry validation. The downloaded document is immutable. Loading a credential grants result access but does not prove solvability. No author login cookie is copied to the phone.

Verified V2 snapshots also provide **Replay this snapshot**. See [fixed-tick run replays](SWAYBOUND_RUN_REPLAYS.md) for import, validation, limits and reproducible route fixtures. This entry replays intentions through normal physics; it does not replay paused station transactions.

## Completion and delivery

`RunInputUsage` observes non-idle movement frames and usable processed world samples during play. Reports name touch, keyboard, tap-to-hold or run-replay movement actually used, and each observed world's actual native/equivalent/replay/synthetic origin. Idle, denied, zero-quality, stale, future and pre-clear world samples cannot fabricate an origin. A gravity-only completion legitimately has an empty movement array. Native sensor and media adapters are available through paused safe stations. Equivalent controls never label themselves native, and input replay always reports replay even when its original normalized samples came from a native adapter.

A completion event produces one immutable report and cryptographic UUID. Rendering or rebuilding a receipt does not complete a run again or replace its simulation. Attempts and active simulation time accumulate across retries in the same level page, including **Play again**; pause/background time is excluded. Opening the snapshot as a new page starts a new run. Each subsequent actual completion gets a new UUID; retrying transmission keeps the original UUID and every report field.

The report is written to application-support storage before any HTTP submission. An exact matching server acknowledgement is required before the pending entry becomes an accepted history record. A lost response or failed acknowledgement write retains the same report for an idempotent retry. The UI separates **Light restored**, **Saved on this device** and **Received by the local workshop**. If initial persistence fails, the completed page disables normal exit/restart until retry succeeds or the player explicitly chooses **Leave without saving result**.

`PlaytestServices` owns one queue per app isolate and restores it on app startup.
Failed sends retry after 5, 15, 30 and at most 60 seconds while foregrounded.
Backgrounding cancels scheduled retries and stops a batch before its next entry.
The queue checks foreground/disposal state at send entry and again before each
result, including after waiting for local writes. Direct Retry calls obey the
same gate. Queue initialization receives the latest foreground state before
being exposed to callers.

Already in-flight bounded requests may finish and persist their acceptance or
rejection. Lost replies or failed receipt writes retain the original result ID
and payload for an idempotent retry. Remaining results stay saved locally;
returning to foreground resumes them without starting a second sender while
one is active. Navigation does not create another writer. A failed queue open
preserves files and leaves bundled gameplay available; the workshop offers a
retry. See [foreground queue regression evidence](evidence/2026-09-27-playtest-foreground/README.md).

Expired results and permanent server rejection become local history records, retaining the completion without its result grant. They are never submitted through a new session. The API has no post-expiry grace period. The local history is bounded to the latest 32 completed delivery records, with eight shown in the entry page; the pending queue holds at most 32. These remain client-reported passes, not trusted ranking or anti-cheat proof.

## Storage and maintenance

Files live in `getApplicationSupportDirectory()/swaybound-results-v1/`. Two alternating `queue.0.json` / `queue.1.json` copies each contain schema version, generation, pending reports, delivery history and a canonical SHA-256 checksum. The combined JSON per copy is bounded to 512 KiB. A flushed temporary file replaces the older slot by rename under a file lock and an in-process lock shared by resolved directory path. Expected-generation checks reject concurrent stale writers. The app must keep queue ownership on its main isolate; do not introduce an independent same-process background-isolate writer.

The newest valid copy wins. If one copy is torn, recovery can replay an older pending entry; server idempotency prevents duplication. If neither copy is readable, both are preserved and writes fail rather than starting an empty queue. The checksum detects corruption, not hostile tampering or encryption. The app container protects local files. A previous backup slot may still contain an older pending grant until overwritten; grant expiry/revocation remains enforced by the API. Do not export or commit either raw queue copy. History records themselves contain no grant tokens, audio, camera frames or coordinates.

Module boundaries:

| Module | Responsibility |
| --- | --- |
| `lib/gameplay/run_completion.dart` | Device-independent input provenance and immutable run summary |
| `lib/gameplay/flame/level_game.dart` | One completion callback per actual simulation transition |
| `lib/playtests/protocol.dart` | Strict credential, snapshot and result protocol validation |
| `lib/playtests/api.dart` | Bounded loopback transport and exact server acknowledgement |
| `lib/playtests/result_storage.dart` | Checksummed files, generation checks and write serialization |
| `lib/playtests/result_queue.dart` | Store-before-send, idempotent retry and durable delivery history |
| `lib/playtests/services.dart` | App lifetime, startup restore and foreground retry schedule |
| `lib/playtests/playtest_page.dart` | PIN/link entry, snapshot review and completion delivery UI |

## Dependency provenance

The only new direct dependency is exactly `path_provider: 2.1.6`, the [Flutter-maintained application directory plugin](https://pub.dev/packages/path_provider). Flutter tooling generated the lockfile; no existing locked package version changed. It introduces 17 new locked packages, including platform implementations and their JNI/Objective-C/native-build helpers. Their BSD license texts from the resolved packages are preserved in [dependency licenses](licenses/mobile-path-provider-dependencies.txt). Native builds may obtain required Android SDK/CMake components through the existing official SDK tooling; the local build installed Android platform 35 revision 2 and CMake 3.22.1 using already accepted SDK licenses. No new global install-script permission or service was configured.

## Verification boundaries

[Actual local evidence](evidence/2026-09-08-playtest-mobile/README.md) includes the editor's revision/hash, actual iOS gameplay, matching Web results and PostgreSQL corroboration. A second real completion was made while the API was stopped, persisted on the simulator, and delivered automatically after terminating/relaunching the app and restoring the API. Its report matched exactly once.

Shared V1/V2 envelope/report fixtures run through both TypeScript and Dart parsers. Mobile tests cover bounded real loopback HTTP, exact acknowledgements, torn files, concurrent/stale writers, expired/revoked grants, initial persistence failure, lost replies, retry scheduling, actual mounted-game completion and unsaved-result navigation. They do not substitute for physical sensor, camera, multitouch or comfort tests. Campaign/community/art/product goals remain to implement. Mobile QR image decoding, sensor adapters and OS URI entry have separate milestone evidence; Android startup is recorded without claiming Android UI playthrough or physical camera scanning.
