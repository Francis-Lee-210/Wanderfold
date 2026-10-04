# Community recovery, discovery and report evidence

Issue [#129](https://github.com/UOA-CS734-S2-2026/project-implementation-journalocracy/issues/129)
implements the approved Community follow-up on main `44d3d2cf3246f15b941a03441b3b69964577dc47`.
The interface retains the paper theme, existing account permissions and fixed
Publication Version semantics. Community drafts remain in mounted memory; no
browser-persisted draft store is added.

## Reproducible checks

Use Node **24.20.0**, npm **11.19.0** and the repository's fixed toolchain wrapper.
API database commands require `TEST_DATABASE_URL` naming the dedicated loopback
`swaybound_test` database. The final database run used a fresh, task-only
PostgreSQL **16.13** instance, rather than the shared local test service.
The complete check uses Vitest's supported `VITEST_MAX_WORKERS=2` environment
setting on this shared Mac; every original assertion and timeout stays in place.

| Command | Observed result |
|---|---|
| `VITEST_MAX_WORKERS=2 bash scripts/node-tool.sh npm run check` | **Passed**: service lifecycle 7/7, Web 813/813, API units 38/38, contracts 76/76; art/audio consistency, lint, types, shared Dart runtime and all workspace builds passed. |
| `bash scripts/node-tool.sh npm run db:migrate:test --workspace @journalocracy/api` | All 10 migrations applied to the empty dedicated test database, including `20261004160000_community_report_evidence`. |
| `bash scripts/node-tool.sh npm run test:integration --workspace @journalocracy/api` | 10 files, **113/113** tests passed. |
| `bash scripts/node-tool.sh npm run test:community-recovery --workspace @journalocracy/web` | **14/14** journeys passed: seven in Chromium and seven in WebKit, without uncaught page errors. |
| `bash scripts/node-tool.sh npm run test:community-browser --workspace @journalocracy/web` | **Passed in Chromium and WebKit** against real Fastify/authentication and PostgreSQL: posts/floors, failed edit retry, account switches/expiry, reports/moderation, votes, fixed-version reviews and ranking thresholds; zero uncaught page errors. |
| `bash scripts/node-tool.sh npm run test:routing --workspace @journalocracy/web` | Chromium/WebKit passed: two Community sign-in returns, eight delayed sign-out scenarios, 12 direct entries and 12 reloads, plus in-document filter/hash/history and invalid-link checks. |
| `bash scripts/node-tool.sh npm run test:responsive --workspace @journalocracy/web` | Chromium/WebKit passed 80 account/Community layout checks across eight widths (360–1440px), plus six Workshop breakpoint checks with retained input/canvas. |

The recovery harness uses controlled loopback HTTP fixtures in independent browser
contexts. It checks actual browser navigation, input, focus and dialogs while
injecting session loss, delayed replies, conflicts and read failures deterministically.
It never connects to the application database. The PostgreSQL suite separately
checks persistence, visibility, concurrency, immutable evidence and API authorization.

The authenticated browser command ran with `ISSUE106_EVIDENCE_DIRECTORY` set to
the absolute path of this directory's `postgresql/` subdirectory, so historical
Issue #106 evidence was preserved. Its [machine-readable acceptance receipt](postgresql/acceptance.json)
records both engines and zero browser errors. All disposable identities, stages,
posts and captured mail were cleaned up by the harness.

## Regression coverage

| Scenario | Evidence |
|---|---|
| Review body and stars survive public refresh and same-account recovery; unconfirmed writes stay hidden; confirmed account switches clear input. | `CommunityFeedback.recovery.test.tsx`, `CommunityRegression.test.tsx`, recovery browser journeys. |
| Suspended replies reset busy state, retain the original request ID/body/target and reject obsolete completions. | `async-state.test.tsx`, `CommunityDiscussionRecovery.test.tsx`, PostgreSQL idempotency and recovery browser journeys. |
| Save/delete receipts advance revisions before follow-up reads; read retries do not resend writes; conflict reload preserves edits. | `CommunityProtocol.test.ts`, `CommunityFeedback.recovery.test.tsx`, recovery browser journeys. |
| Map search follows the next page beyond 20 records and keeps the explicitly selected fixed version. | `CommunityDiscovery.test.tsx`, recovery browser journeys. |
| Report pagination retains decision notes on failure, refills after resolving a batch and shows empty only after exhausting the cursor. | `CommunityModeration.test.tsx`, PostgreSQL queue-boundary checks, recovery browser journeys. |
| Discussion, floor deletion and pagination errors retain loaded content and expose the actual cause with retry. | `CommunityDiscussionRecovery.test.tsx`, recovery browser journeys. |
| Overlapping reply/delete acknowledgements cannot deduct an already-refreshed reply count twice. A new refresh isolates any older read and fetches authoritative totals; deletion of a post cannot be undone on screen by a late pre-delete read. | `CommunityDiscussionRecovery.test.tsx`, both response orders and a delayed pre-delete read. |
| Links, Back/Forward, query changes, floor replacement and sign-out protect unsaved forms; native refresh/close warnings preserve a dismissed draft. Successful submission releases the form's warning. | `CommunityNavigation.test.tsx`, review/reply regressions, Chromium/WebKit native dialog and keyboard journeys. |
| Confirmed sign-in returns to the exact supported Community path, query and floor hash, including session-broadcast delivery. Untrusted return addresses and obsolete callbacks cannot redirect. | `CommunityNavigation.test.tsx`, Chromium/WebKit sign-in journeys. |
| Keyword, displayed-author and Publication filters combine; literal wildcard characters stay literal; associated approved versions match; hidden maps do not. Edited/hidden/deleted post boundaries and resolved report boundaries continue pagination. | `test/integration/community.test.ts`, `community-input.test.ts`, discovery browser/unit checks. |
| Concurrent reports/retries keep one open report and its accepted snapshot. Later edits, deletion and hiding cannot rewrite evidence. Snapshot shape/mutation constraints, null historical evidence and administrator-only access are enforced. | `test/integration/community.test.ts`, `CommunityProtocol.test.ts`, readable moderation previews. |

The review-report/linked-post regression holds an external Publication lock until
both real HTTP requests are queued. Both operations now finish (`200`, `201`):
`FOR NO KEY UPDATE` protects report-time visibility while permitting the linked
post's foreign-key `KEY SHARE` check. This avoids a same-account user/Publication
lock cycle without weakening evidence serialization.

## Screenshots

All identities, maps and report text in these screenshots are fictional fixtures.
Desktop screenshots use 1440px width; narrow screenshots use 390px. Both engines
checked that Community content has no horizontal overflow at 390px.

| View | Chromium | WebKit |
|---|---|---|
| Searchable map picker with a retained fixed version, narrow layout | [Screenshot](chromium-map-selection-390.png) | [Screenshot](webkit-map-selection-390.png) |
| Leave confirmation with both choices | [Screenshot](chromium-leave-confirmation.png) | [Screenshot](webkit-leave-confirmation.png) |
| Acknowledged review with a failed read and read-only refresh | [Screenshot](chromium-review-confirmed-refresh-failure.png) | [Screenshot](webkit-review-confirmed-refresh-failure.png) |
| Discussion error with loaded content and retry | [Screenshot](chromium-discussion-readable-error.png) | [Screenshot](webkit-discussion-readable-error.png) |
| Report-time text beside edited current content | [Screenshot](chromium-moderation-snapshot-current.png) | [Screenshot](webkit-moderation-snapshot-current.png) |
| Historical report's explicit evidence gap, narrow layout | [Screenshot](chromium-moderation-legacy-390.png) | [Screenshot](webkit-moderation-legacy-390.png) |

Additional [routing screenshots](routing/) show Community, account return and
Workshop navigation in both engines.

The real PostgreSQL journeys include paired [forum](postgresql/webkit-forum.png),
[floor/reply](postgresql/webkit-forum-floors-390.png),
[fixed-version feedback](postgresql/webkit-map-feedback.png),
[guest feedback](postgresql/webkit-guest-feedback.png) and
[ranking](postgresql/webkit-map-rankings.png) screenshots in [postgresql/](postgresql/).

## Verification environment observations

An earlier full API run against the shared local test database encountered two
Publication count failures from seven pre-existing public maps. The final **113/113**
run used a new empty instance; no shared fixtures were deleted. An earlier root
check encountered the existing Workshop clipboard/history test's 5-second timeout
while browser checks were running. Another default-concurrency run exceeded
unchanged timeout budgets in several independent Community/router/Workshop/Learn
tests. Final verification separates browser workloads and limits Vitest to two
workers rather than increasing timeouts or weakening assertions.
One initial responsive run aborted a document navigation; two later runs passed
unchanged assertions. Its cause remains unconfirmed, so the script now records
bounded navigation/Vite diagnostics on failure and still fails on the original error.

## Deployment and review boundary

The migration was applied only to disposable local test databases. Existing reports
retain `reported_content = NULL`; their historical text is never reconstructed from
the current target. The new API captures evidence when it accepts a report and only
returns it through administrator reads. Apply the tracked migration with the normal
release procedure before serving the new API.

Local checks and screenshots establish the behavior described here. The pull
request's remote CI result, team approval, merge and deployment are separate states;
this evidence does not claim that any of them has occurred.
