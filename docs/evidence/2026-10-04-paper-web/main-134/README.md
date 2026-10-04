# Paper Web integration with main #134

4 October 2026. Local review on `feat/web-ui-ux-optimization`.

## Base and preservation

Fetched `origin/main` at `9fc46724aaf5ecf353a83d7fc0ff6de0ecf3d949`:
`fix(community): recover drafts and preserve report evidence (#134)`.
The original branch HEAD was an ancestor. After backing up all local modified
and untracked files, upstream file changes were reconciled and the local branch
reference advanced to that existing commit with `git reset --mixed`. No new
commit, Git merge, PR, push or deployment was performed. UI changes remain
unstaged for review.

The backup archive and binary patch are retained outside the repository under
the task's `wanderfold-main-integration-qczdvkq2` temporary directory. The
164 existing local files outside the upstream overlap were checked against
their pre-integration SHA-256 hashes. Main's tracked API, contracts, Mobile and
tooling files have no local diff; only Web implementation changes remain.

Wanderfold's current paper typography, spacing, navigation, generated logo,
login illustration, parallax home, wardrobe, Learn page and narrow-screen editor
policy are retained. No artwork was regenerated. The signed-in home stays at
`/`, with the collection at `/projects` and editor recovery returning there.

## Adaptation

- Retained #134's forum keyword/author/public-map filters and URL state, public-map
  search and pagination, fixed-version attachment identity, and report pagination.
- The new public-map picker uses `PaperSelect`, including explicit disabled
  state. Existing rating and report-reason controls keep the same combobox.
- Retained main's session/request isolation, unsaved-change guards, same-account
  recovery and verified write receipts. The leave dialog uses a primary
  **Keep editing** action, a quieter red discard action and inherited typography.
  Refresh/close warnings remain browser-native; drafts are not persisted across
  arbitrary browser restarts by this change.
- Retained safe sign-in return paths, query strings and floor hashes through
  authentication and account callbacks, while keeping the illustrated login.
- Report-time and current content are readable side-by-side paper panels on
  desktop and stacked on narrow screens. Missing historical evidence is explicit.
- Opening a floor edit reveals and focuses its retained textarea once. Subsequent
  recovery or saved-floor reload does not repeatedly move the user's focus.
- Browser scripts now target actual paper comboboxes, retain empty-valued options
  in option enumeration, and wait for confirmed login before opening My stages.
  Assertions were updated for the current home/collection headings and routes.

## Validation

Node 24.20.0, npm 11.19.0, existing Flutter SDK at `/Users/rione1/flutter`.

| Exact command | Result |
| --- | --- |
| `SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter VITEST_MAX_WORKERS=2 npm run check` | Passed: resource checks, lint, typecheck, 7 local-service checks, Web 86 files / 826 tests, API units 11 files / 38 tests, contracts 76 tests, shared Dart runtime and production builds |
| `npm run lint --workspace @journalocracy/web` | Passed after final browser-script adapters |
| `VITEST_MAX_WORKERS=2 npm run test --workspace @journalocracy/web -- src/community/CommunityNavigation.test.tsx src/community/CommunityDiscovery.test.tsx` | Passed: 2 files / 19 tests, including floor-edit focus |
| `TEST_DATABASE_URL=postgresql://paper_test@127.0.0.1:55438/swaybound_test npm run db:migrate:test --workspace @journalocracy/api` | Passed: all 10 migrations, including report evidence, on a new task-only PostgreSQL 16 cluster |
| `VITEST_MAX_WORKERS=2 TEST_DATABASE_URL=postgresql://paper_test@127.0.0.1:55438/swaybound_test npm run test:integration --workspace @journalocracy/api` | Passed: 10 files / 113 tests; separate ephemeral `BETTER_AUTH_SECRET` and `PLAYTEST_PIN_HMAC_SECRET` supplied by the launcher |
| `PLAYWRIGHT_BROWSERS_PATH=/tmp/wanderfold-paper-browsers COMMUNITY_RECOVERY_EVIDENCE_DIR="$PWD/docs/evidence/2026-10-04-paper-web/main-134/recovery" npm run test:community-recovery --workspace @journalocracy/web` | Passed: all 14 scenarios across Chromium and WebKit |
| `PLAYWRIGHT_BROWSERS_PATH=/tmp/wanderfold-paper-browsers TEST_DATABASE_URL=postgresql://paper_test@127.0.0.1:55438/swaybound_test ISSUE106_EVIDENCE_DIRECTORY="$PWD/docs/evidence/2026-10-04-paper-web/main-134/postgresql" npm run test:community-browser --workspace @journalocracy/web` | Passed: real local API/authentication/PostgreSQL journeys in Chromium and WebKit; zero uncaught browser errors |
| `git diff --check` | Passed |

The recovery harness covers review acknowledgement/reconciliation, account
isolation, delayed replies and idempotent retry, links/history/sign-out guards,
keyboard behavior, exact sign-in returns, native refresh/close warnings, map 21
pagination and retained selection, 390px layouts, immutable/current report text,
historical evidence gaps, failed later pages and queue refill.

The separate [PostgreSQL acceptance record](postgresql/acceptance.json) verifies
authenticated forum posts and floors, fixed-version links, retry/concurrency,
moderation privacy, account switches and expiry, votes, review changes and
ranking thresholds. Opening a floor edit also asserts immediate textarea focus
in both engines. Its synthetic users and publications were cleaned up by the
harness; the task-only database server was stopped after validation.

Initial setup attempts exposed an unprepared optional Node wrapper, absent
browser binaries, disk-space exhaustion during extraction, and missing test-only
secrets. The verified system Node binary, downloaded headless Chromium/WebKit
and ephemeral configuration resolved these prerequisites. Initial browser runs
then found stale harness assumptions (native-select labels and immediate
post-login navigation); the adapters above resolved them. No test was skipped or
assertion weakened. Build retains its existing large-chunk advisory, and the
PostgreSQL driver reports a concurrent-query deprecation warning.

## Visual review and boundaries

The Codex browser at `http://127.0.0.1:5212/` uses fictional preview transport.
Manual 390 × 844 inspection confirmed no horizontal overflow in the forum,
initial focus on **Keep editing**, and preserved post title after cancelling the
leave. Viewport overrides and the temporary inspection tab were cleaned up;
the user's homepage preview remains open.

| View | Evidence |
| --- | --- |
| Forum filters | [Desktop](forum-desktop.png) · [390px](forum-mobile.png) |
| Leave protection | [Desktop](recovery/chromium-leave-confirmation.png) · [390px](leave-dialog-mobile.png) |
| Public-map pagination and selection | [Chromium](recovery/chromium-map-selection-390.png) · [WebKit](recovery/webkit-map-selection-390.png) |
| Report-time versus current content | [Chromium](recovery/chromium-moderation-snapshot-current.png) · [WebKit](recovery/webkit-moderation-snapshot-current.png) |
| Historical evidence gap | [Chromium](recovery/chromium-moderation-legacy-390.png) · [WebKit](recovery/webkit-moderation-legacy-390.png) |
| Confirmed review with failed refresh | [Screenshot](recovery/chromium-review-confirmed-refresh-failure.png) |
| Real API forum and floors | [Forum](postgresql/chromium-forum.png) · [Floors](postgresql/chromium-forum-floors.png) · [390px](postgresql/webkit-forum-floors-390.png) |

Recovery screenshots are deterministic fixtures, not real community data.
Database migration and API integration used only this task's loopback database.
Production, external email delivery, physical Mobile and deployment were not
changed or accepted by these checks.
