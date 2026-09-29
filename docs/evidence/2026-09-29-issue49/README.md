# Issue #49: author and administrator access

## Scope and authority

The UI now explains anonymous, unverified, author and administrator actions. `/api/v1/me` remains the source of the displayed role, while every protected API request uses the existing Better Auth session and server-side guards. Moderator IDs still come only from `ADMIN_USER_IDS`; maintainers change that trusted API setting and restart the API. An administrator's own drafts and results remain owner-scoped. Fixed submissions and the review queues remain available for permitted moderation, subject to independent review and report conflicts.

## Verification on Windows, 29 September 2026

The feature branch was created from `origin/main` commit `11a330c`. Node 24.21.0, npm 11.19.0, Flutter 3.47.5 and PostgreSQL 17.11 were used locally. PostgreSQL was started only on `127.0.0.1:55449` with a separate `swaybound_test` database. Test secrets were generated for the process and were not stored in the repository.

| Check | Result |
| --- | --- |
| `npm exec --workspace @journalocracy/api -- prisma migrate deploy`, with `DATABASE_URL` set to the dedicated test database | Four migrations applied |
| `npm exec -- vitest run --config vitest.integration.config.ts` from `apps/api`, with `DATABASE_URL`, `TEST_DATABASE_URL` and process-only secrets set | 4 files, 44 tests passed against real PostgreSQL |
| `npm run check`, with Git Bash on `PATH` and generated art/fixture files normalized to LF for the Windows checkout | Passed: art, lint, typecheck, Web 184 tests, API 8 tests, contracts 45 tests and production builds |
| `npm run test:responsive --workspace @journalocracy/web` | Chromium and WebKit passed |
| `npm run test:authorization --workspace @journalocracy/web` | Chromium and WebKit passed |

The repository's `db:migrate:test` and `test:integration` wrappers call Unix-style executable names from `node:child_process.spawn`, so Windows could not launch those subcommands. The same Prisma migration and Vitest integration configuration were run directly with the required dedicated loopback test database. The root art/fixture checks compare bytes and required LF-normalized generated files in this Windows checkout. The mail unit test's POSIX mode assertion was limited to non-Windows platforms; all remaining mail behavior was tested on Windows.

## What was checked

Real Better Auth/PostgreSQL integration tests use distinct anonymous, unverified, author, other-author and server-configured administrator identities. Direct requests cover public browsing; private draft, playtest session, submission, report and result reads; cross-user identifiers and writes; ordinary-author moderation denial; administrator review; prohibited approval or blocking of one's own publication; report conflicts; and reuse of a signed-out session cookie. The browser script uses mocked API responses to check navigation, visible role labels, removal of stale administrator controls after a 403, and recovery after a 401. Mocked browser checks are UI evidence, not live API authorization evidence.

## Screenshots

- [Chromium author](chromium-author.png) and [Chromium administrator](chromium-admin.png)
- [WebKit author](webkit-author.png) and [WebKit administrator](webkit-admin.png)

The browser run was automated. It does not claim manual user testing, external email delivery or public deployment.
