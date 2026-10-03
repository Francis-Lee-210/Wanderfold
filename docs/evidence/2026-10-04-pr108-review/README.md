# PR #108 review and regression evidence

This record covers [PR #108](https://github.com/UOA-CS734-S2-2026/project-implementation-journalocracy/pull/108) against [Issue #106](https://github.com/UOA-CS734-S2-2026/project-implementation-journalocracy/issues/106). The original review compared main `0910d013986c38a8c148d33bd8bea3f93ca92785` with PR head `ab97057912df5ba3019d732dd3e896d18676345e`. Compatibility work incorporates main `cffea2c89dab03588b964160f6c76ce04ec78368`, including the React Router and Wanderfold authoring changes merged in PR #120. The final baseline is main `6435e4bf8298f6e75b0575b973269fbb55e65714`, which adds only the CI worker-limit configuration and its notes from PR #121.

The reviewed source revision is `aeb058a9f94fea96bc0f458a76fc75200d28bbbd`; its file hashes are recorded in [source-manifest.json](source-manifest.json). Application and database source is unchanged since the full checks on `69516d9`; browser harness changes were subsequently verified by their complete journeys and final ESLint/syntax checks. Evidence is committed separately from the implementation. The earlier 3 October gallery remains representative fixture evidence; the screenshots below come from actual local Fastify and PostgreSQL journeys with disposable identities.

## Standards

The independent standards review found three blockers on the original head:

- **P1:** Anonymous player-review responses included private-only fields and failed the client's strict public parser. Guest reads now use the exact public shape; authenticated own-review reads retain their private fields.
- **P2:** The floor endpoint returned decimal cursors but validated them as UUIDs. A dedicated bounded floor parser now accepts its own returned cursor while other endpoints retain UUID validation.
- **P2:** The acceptance workflow's path filters, timeout and event handling diverged from the documented CI policy. It now runs for the complete PR scope, handles draft transitions, cancels obsolete PR runs and keeps the 10-minute PR / 15-minute manual budgets.

All three findings are addressed. The earlier suggestion about independent resolution of text reports was checked against this separate content-moderation domain: Issue #106 requires configured administrator authorization and audit records, while independent map approval remains in its existing workflow. No moderation policy was changed without a requirement.

## Spec

The independent specification review found four blockers on the original head:

- **P1:** Account changes could retain the previous account's post, reply or edit drafts. Forms and pending completions are now scoped to account, resource and floor-query identity. Cookie loss removes the private post editor; restoration starts an empty composer.
- **P2:** Visitors could not read fixed-version reviews because the public response failed validation. Both strict parser and real HTTP/browser checks cover the corrected payload.
- **P2:** Editing a floor through a browser prompt lost entered text after a failed save. The inline editor retains text for explicit retry and can reload a conflicting saved revision without replacing the unsaved edit.
- **P2:** Returned floor cursors were not reusable. Real HTTP pagination now checks continuation after deleting the boundary floor, preserving reply targets and placeholder numbering.

All four findings are addressed. No gameplay or map-document changes were required by this feature.

## Further verification and compatibility fixes

- Captured ranking positions remain stable for five minutes, while current votes, review counts, averages and scores are refreshed for each page. Maps that lose the five-visible-review threshold are omitted without backfilling or repeating surviving positions. A real PostgreSQL test covers 42 maps and three cursor pages. The update behavior is documented in [the community design](../../SWAYBOUND_COMMUNITY_FEATURES.md).
- Changing a recommendation now updates only the vote state, preserving an unsaved player review.
- The latest main conflict resolution keeps `SiteHeader`, Wanderfold wording, sign-out busy state and existing focus markers, and adds public forum/ranking navigation plus administrator-only content-report navigation. Both package scripts and the complete compact-page/forum CSS sections are retained.
- Hosted community acceptance also runs the new PostgreSQL regression tests before the browser journey. Its supplementary database/browser runner is an intentional resource exception, documented in the community design; the ordinary `CI checks` job remains intact. Existing request protections and authentication throttles remain enabled.

## Verification

| Command / scenario | Result | Evidence |
| --- | --- | --- |
| `VITEST_MAX_WORKERS=1 bash scripts/node-tool.sh npm run check` | Passed: Web 774, API unit 29, Contracts 76; local-service checks, art/audio/generated fixtures, ESLint, TypeScript and all workspace builds passed. | [Full check](checks/node-check.txt) |
| `bash scripts/node-tool.sh npm run db:migrate:test --workspace @journalocracy/api` | Eight tracked migrations; no pending migration in the existing dedicated test database. This is an incremental migration check. | [Migration](checks/db-migration.txt) |
| `bash scripts/node-tool.sh npm run test:integration --workspace @journalocracy/api` | 102 tests / 9 files passed against real PostgreSQL, including four community HTTP/pagination/ranking/moderation regression cases. | [API integration](checks/api-integration.txt) |
| `bash scripts/node-tool.sh npm run test:routing --workspace @journalocracy/web` | Chromium and WebKit passed: client navigation, URL/history, direct entry, private-surface guards and delayed sign-out success/failure/recovery. | [Router](checks/routing.txt) |
| `bash scripts/node-tool.sh node apps/web/scripts/responsive-browser-check.mjs` | Chromium and WebKit passed at 360, 390, 768, 899, 900, 1024, 1280 and 1440 px. Run after the full prerequisite build. | [Responsive](checks/responsive.txt) |
| `bash scripts/node-tool.sh node --env-file=<private-local-env> apps/web/scripts/community-browser-check.mjs` | Chromium and WebKit passed against real PostgreSQL, including recommendation withdrawal/restoration, review update/removal/republishing, ranking eligibility, keyboard entry, account switching, session loss and retained floor-edit retry. Both reported zero pageerrors. | [Results](browser/acceptance.json), [Output](checks/community-browser.txt) |
| `bash scripts/node-tool.sh node --test .github/scripts/ci-scope.test.mjs` | 54 passed; workflow YAML/lifecycle/full-path triggering/cancellation and PostgreSQL test-step validation also passed. | [CI policy](checks/ci-policy.txt) |
| Fresh-worktree installs | `npm ci --offline` and locked offline Flutter `pub get` passed; no dependency or install-script approval was added. | [npm](checks/clean-install.txt), [Pub](checks/clean-pub-get.txt) |

The local database commands used a private environment file and an isolated child-process configuration: only `127.0.0.1/swaybound_test`, loopback Host/Auth port 3000, captured mail and random test secrets. The browser harness used separate API/Web ports 3036/5196 and disposable accounts, retaining the normal 61-second authentication window between engines. No production endpoint or real email recipient was used.

The pinned Node/npm and Flutter SDKs were supplied through the existing tool wrappers. Saved logs remove terminal control characters, trailing whitespace and local checkout/toolchain paths; their original output remains in private temporary files. This PR has no Flutter source changes relative to the final main baseline; local desktop-Dart compilation is covered by the full build, and hosted CI determines and verifies the Mobile scope.

## Failure investigation

The first local community WebKit attempt reached every business step but failed the zero-pageerror assertion on map-picker requests during account switching. A minimal private diagnostic reproduced ten errors across five account-switch/hard-navigation repetitions. All 22 observed server responses were successful 200/204 responses with matching Origin/Allow-Origin and credential headers; errors occurred immediately after hard navigation began. Settling the map picker removed those errors, but a later run found the same message on private post reads; that second failure did not capture its response headers. Explicit document navigation and reload now wait for the old and new page's reads, including account-triggered work. SPA clicks and the deliberately failed floor-edit request remain unchanged. The exact WebKit cancellation mechanism remains an inference; security policy and the zero-error assertion are unchanged.

After the main update, an initial Router attempt timed out entering the author desk. Its precise cause was not reproduced. The new shared header was confirmed to show Sign in before sign-out finishes, so the harness now waits for the successful sign-out response and the busy state to end before resetting its fixture account. All existing scenarios, assertions and timeouts remain.

The expanded community run also exposed a selector problem when editing a nonempty review. A DOM-only probe in both engines confirmed that an implicit textarea label's inner text changes after filling it, while its accessible textbox name remains Review. Review entry now uses that accessible role/name; product source was unchanged for this correction.

## Screenshots

Each engine captures the forum list, numbered floors, signed-in map feedback, rankings and visitor feedback at 1440 px, plus the numbered-floor page at 390 px. The narrow page is also checked for overflow at 360/390/768/1280 px. Fixture publication IDs and public names are disposable; accounts and mail are removed after the run.

| View | Chromium | WebKit |
| --- | --- | --- |
| Forum | [Desktop](browser/chromium-forum.png) | [Desktop](browser/webkit-forum.png) |
| Floors and retained edit | [Desktop](browser/chromium-forum-floors.png) / [390 px](browser/chromium-forum-floors-390.png) | [Desktop](browser/webkit-forum-floors.png) / [390 px](browser/webkit-forum-floors-390.png) |
| Signed-in fixed-version feedback | [Desktop](browser/chromium-map-feedback.png) | [Desktop](browser/webkit-map-feedback.png) |
| Rating rankings | [Desktop](browser/chromium-map-rankings.png) | [Desktop](browser/webkit-map-rankings.png) |
| Visitor reviews | [Desktop](browser/chromium-guest-feedback.png) | [Desktop](browser/webkit-guest-feedback.png) |

## Attribution

The review, regression fixes, conflict integration and verification were assisted by Codex. Existing team source and artwork attribution are retained; no third-party code or assets were introduced by these corrections.

Initial findings: Standards 3, worst P1 visitor parsing; Spec 4, worst P1 account draft isolation. All are resolved; neither axis has a remaining blocker.
