# Publication and moderation API evidence — 9 September 2026

This folder retains the original API milestone and subsequent local integration
without treating earlier synthetic HTTP reports as gameplay. Current coverage is
in the [implementation ledger](../../SWAYBOUND_EXECUTION_LOG.md).

## Final mobile, Web and audio integration

The final local flow used the normal port-3000 API/PostgreSQL and two independent
fictional author/reviewer accounts. The previously editor-saved Prism revision 2
was approved as fixed public version 1. The installed iOS app opened its system
link, verified the immutable map, validated a 925-tick input replay, and ran the
normal game loop to completion. The owner API and actual Web result view both
showed the corresponding received report. No completion, player position or
progress flag was inserted to produce this result.

- Publication: `aaa39541-7bae-4fe8-8305-5be0c062bb48`, version **1**.
- Snapshot: `e1b846d0-0309-401d-a25a-b5fb1cf481f5`.
- Content hash: `ec733d39aa0b13e8cd640f7a357a39fe1d0c8361d87382d87c22b35b5269a350`.
- Receipt: `a81d05b7-d1cb-4ee4-9173-9af9e5c37181`, one attempt, **7,708 ms**.
  Movement, stability and relative rotation origins are `replay`;
  `clientClaimed: true` remains explicit. This is received client gameplay
  evidence, not authoritative anti-cheat verification or physical sensor input.
- Android also opened and verified that same fixed version through its system
  link. The earlier content milestone records Android pressure-station touch
  interaction. No Android public completion is claimed by this final check.
- Original music/effects are integrated through an injected player boundary and
  persisted settings. The iOS completion exited through the awaited native
  audio-stop route to details, Home and Settings without an observed stop error.
  Android Settings displayed volume 70 with music/effects enabled. These facts
  do not measure audible quality, gapless loops or microphone isolation; Android
  was launched with host audio disabled.

Evidence: [iOS received result](public-play-ios-received.png),
[actual owner Web result](public-play-web-received.png),
[normal owner API projection](public-play-prism-result.json),
[Android fixed-version load](public-play-android-fixed-version.png) and
[Android audio settings](android-audio-settings.png).

### Source and checks

[joint-verification.json](joint-verification.json) and the
[136-file production manifest](joint-source-sha256.json) bind these builds and
observations to the pre-handoff production fingerprint
`cfa00fe6237f9cb8f3307aead98012d1a331856f235d1c2de8afa22657ad6354`, after base commit
`e7bee56`. The source-only check directory was exported from the index with no
installed dependencies, build output or private configuration copied. Offline
locked dependency resolution, root checks and Flutter analysis/tests ran there;
**native builds ran in the main working tree**, with matching production bytes.
The personal Xcode identity file was preserved and excluded from commits; its
hash and the exact iOS/Android artifact hashes are in the verification record.

- [Fresh npm check](joint-node-check.txt): **80 Web, 6 API unit and 30 contract
  tests passed**, plus lint, type checks, generators and builds.
- [First fresh Flutter check](joint-mobile-first-check.txt): dependency resolution
  and analysis passed; two campaign widget fixtures failed while awaiting a
  native audio backend that the test environment does not register. Shared test
  preferences were corrected to disable music/effects, retaining actual route,
  completion, progression and restored-progress assertions.
- [Same-environment Flutter recheck](joint-mobile-test-recheck.txt): **396 passed**.
  Only the corrected fixture was copied into the existing source-only directory;
  no extra dependency install or native build was run for that test-only change.
- [Native builds and launches](joint-native-build-launch.txt): iOS simulator
  Xcode **19.6 s**, Android debug Gradle **75.9 s**, both passed. Both installed
  over existing simulator data and launched. Physical-device signing was not run.
- The real PostgreSQL **43-test** integration and **19-table** backup recovery
  below remain the relevant backend evidence; those tests were not repeated
  solely to describe the final client integration.

### Final cancellation correction

An independent review then found one P2: after tapping Play and immediately
returning, a grant arriving during the detail route's exit animation could open
the cancelled game. The only production change checks that the route is still
current after the asynchronous grant returns. A controlled delayed-grant test
[failed before](public-route-red.txt) and [passed after](public-route-green.txt);
[all 18 public tests](public-route-suite.txt) and [analysis](public-route-analyze.txt)
passed. No queue, world, audio, API, contract or dependency behavior changed.

[Final correction record](final-route-verification.json) derives fingerprint
`11c93314fc9ec47d9dfda3d1a64c00ac86d0bee22c657a3774bc84a80f78a9f7` from the original
136-file manifest plus that single path's new hash. Only the production file and
its test were copied into the same source-only environment. The
[final full suite](final-route-mobile-tests.txt) passed **397 tests**; cached
[native builds](final-route-native-builds.txt) passed in **20.6 s / 8.1 s** for
iOS/Android. This ordinary correction did not trigger another fresh installation.
The refreshed apps were installed over existing simulator data and opened the
same fixed public link: [iOS](final-route-ios-fixed-version.png),
[Android warm](final-route-android-warm.png) and [Android cold](final-route-android-cold.png),
with [launch records](final-route-native-launch.json) and [cold-start output](final-route-android-cold-launch.json).
The initial Android URI sent about two seconds into an ordinary launch remained
on Home; it is not counted as a passed load. The settled warm-link retry and
direct URI cold start both displayed the verified version. The cause of that
startup-window observation was not established; automation should observe a
ready Home screen before exercising warm delivery.
The 7,708 ms receipt above remains the actual earlier integrated run, not a claim
that the final navigation-only patch generated another completion.

The five [reference cards](reference-cards-web.png) were rendered and inspected as
one full Web page. Their [actual shared Dart colour/luminance extraction](reference-card-features.txt)
places red/green/blue and dark/light samples within the supported thresholds.
Print preview, physical print and camera capture remain unverified.

All product services/data stayed local. No real camera/microphone acquisition,
physical installation, remote PR, push, deployment, tunnel or external email was
used for this integration. Follow the [morning checklist](../../SWAYBOUND_GOAL_READINESS_ZH.md)
for the separate user-assisted acceptance stage.

## Public-play API follow-up

This historical API follow-up implemented the separate result capability and
applied it to the normal local database. Its checks alone did not establish the
mobile journey; the later actual journey is recorded above.

- Real PostgreSQL integration: **43 tests passed**, including eight public-play
  tests, in 9.24 seconds. The five shared public contract tests and API lint and
  typecheck also passed during development.
- The compiled HTTP smoke recorded **33 actual requests**, using three fictional
  accounts and two approved versions. It checked fixed-version binding,
  concurrent identical retries (201/200), conflicting retries, author isolation,
  hidden/blocked start rejection and delivery with an already-issued grant.
  Reports were synthetic protocol inputs, not completed gameplay. The fixture
  removed its accounts/mail and stopped port 3002.
- A private custom-format database backup was created before applying
  `20260909031500_public_play_results` to normal `swaybound`. Restore verification
  of that historical pre-migration archive was not claimed. A subsequent current
  database backup has now passed the recovery check below; dumps and credentials
  are not committed.
- The API was rebuilt and its existing port-3000 process was gracefully replaced.
  Normal readiness/public list returned 200; an unavailable public start returned
  404 `PUBLIC_PLAY_UNAVAILABLE`; anonymous owner results returned 401. No gameplay
  report was inserted into the normal database by this readiness check.

Evidence: [integration output](public-play-integration.log),
[HTTP request outcomes](public-play-http.json),
[normal migration](public-play-local-migration.log),
[API build](public-play-api-build.log),
[normal readiness](public-play-normal-readiness.json) and
[source hashes](public-play-source-sha256.json).

These records reuse the actual completed checks, rather than claiming new test
runs for documentation changes. At that API checkpoint, mobile public
loading/completion and an actual owner Web result were still pending; both are
now recorded above.

The subsequent [backup/restore check](local-backup-restore.json) created an
86,199-byte private current-database archive, restored all 19 tables and their
constraints into a new random database, read each restored table and removed
that database. A deliberately corrupted copy was refused before restoration.
A source-only copy of the helper refused backup without this checkout's private
configuration instead of creating new credentials. No temporary restore database
remained and normal API readiness still returned 200. The live application/test
databases were not replaced. This is recovery verification, not an in-place
production cutover; see the [commands and retained private state](../../SWAYBOUND_LOCAL_BACKEND.md).

## Original API milestone checks (historical)

| Check | Actual result |
|---|---|
| Root `npm run check` through the pinned Node wrapper | Passed lint/types, generated-artifact checks and Web/API/contracts builds; 58 Web, 6 API unit and 24 contract tests |
| Real PostgreSQL `test:integration` | **34 passed** in 6.38 s: 12 publication tests plus 22 existing authentication/draft/playtest regressions |
| Final API lint/typecheck | Passed after the HTTP fixture and final permission/input/limiting test were added |
| `20260909010500_publications` migration | Applied successfully to both local `swaybound_test` and normal `swaybound` |
| Prisma test-database/schema comparison | `No difference detected`, exit 0 |
| Compiled API HTTP smoke on isolated port 3001 | Passed with three independent fictional identities and two approved versions |
| Restarted normal API on port 3000 | Health 200; ready 200; empty public list 200; anonymous moderator queue 401 |
| Personal iOS signing | SHA-256 unchanged; not part of this commit |

The first migration attempt under the restricted process sandbox returned an
empty Prisma schema-engine error. The database was listening; rerunning the
same operation with authorized local-network access applied it successfully.
No schema reset, database deletion or editing of previously applied migrations
was needed. Initial TypeScript/lint findings (constructor syntax, control-code
regex and an unused test assignment) were repaired before the passing checks.

## What was exercised

The PostgreSQL suite uses actual verified local accounts and covers:

- Explicit public profile creation with concurrent revision conflicts and no
  public email/account-ID exposure.
- Fixed snapshots and old version identity across later saves and approvals.
- Concurrent idempotent submissions, conflicting request-ID reuse, draft-save
  races and bounded pending capacity across different maps.
- Cross-owner isolation, stale account headers, server-owned moderator roles
  and rejection of an administrator reviewing their own content.
- Final decisions, reason-required rejection, withdrawal/resubmission,
  independently hidden/blocked states and archive behavior.
- Database-level rejection of payload/decision/audit rewrites, unsupported
  snapshot/foreign ownership relationships and unapproved selected versions.
- Shared playtest snapshots without revoking temporary access, plus legacy V1.
- Literal search, author/difficulty/channel filtering and 20-item pagination.
- Private report retries, independent review, final resolution, no cross-origin
  writes, bounded/invalid bodies and persistent socket-IP limits despite spoofed
  forwarding headers.

The separate HTTP smoke runs the compiled Fastify server on
`127.0.0.1:3001`, backed by the dedicated test database. Registration, captured
email verification and sign-in precede author/profile/map submission. An
independent reviewer inspects the same hash and approves two versions; an
anonymous reader downloads version 1 unchanged after version 2 becomes current.
The fixture also exercises unauthorized review (403), duplicate reporting
(201/200), author hide plus moderator block, forbidden author restoration (409),
resolution, unblock preserving author hide (404), and explicit author restoration
(200). The fixture cleans up its own accounts and mail and stops that listener.

Its snapshot hash was
`552993f42d1f8c4a9c5375687911956dc178a2883eaab41f1786a407b2859645`,
the ordinary editor-exported protocol fixture. This run did not play that map;
the report in this check is a **Community Report**, not a gameplay result.
Normal local account data and administrator configuration were not changed.

## Artifacts and reproduction

- [Verification summary](verification.json) and [40-file source hash manifest](source-sha256.json).
- [Root check output](root-check.log), [database integration run](integration.log),
  [API lint](api-lint.log), [API typecheck](api-typecheck.log) and
  [normal-database migration](local-migration.log).
- [Actual HTTP outcomes](http-smoke.json); fixture IDs no longer resolve because
  the disposable accounts and their Publications were cleaned up. No cookies,
  passwords, verification URLs or usable temporary credentials are retained.
- [Operation, route contracts and commands](../../SWAYBOUND_PUBLICATIONS.md).

The source manifest includes implementation, migrations, shared contracts and
the publication verification programs; it excludes generated Prisma client
files. It is tied to the source in this local milestone rather than asserting a
new clean-clone or mobile-build result. Mobile source and user signing were not
changed, so those builds were not repeated for this API-only change.

## Remaining integration and full-project scope

Implement the author desk, fixed-version map preview, public browse/detail and
moderator/report screens. Then connect permanent publication entry and
version-correlated public play results on mobile. Preserve the distinction
between public links and temporary author playtest credentials. These interfaces
were not present or interacted with in this milestone, so there are no UI
screenshots attached as proof of them.

The story bundle remains **3/16**, with four labs, remaining art/audio/dynamic
rendering gates, Android visual interaction, optional dash and delivery checks
still open. Physical sensor/comfort and later public deployment remain the
explicitly deferred stages. No remote push, PR, deployment, public tunnel or
physical-device installation occurred.
