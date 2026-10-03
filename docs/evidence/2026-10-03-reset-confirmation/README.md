# Password-reset confirmation regression — PR #116

## Failure and cause

[Local auth flow #61](https://github.com/UOA-CS734-S2-2026/project-implementation-journalocracy/actions/runs/37109749085)
failed on PR head `38cfd0d972a647a85d7a13b163e3d9acde5e0823` in the
WebKit password-reset journey. `auth-browser-check.mjs:76` timed out waiting
for `Existing sessions were revoked`. Chromium had completed the same journey;
the 95 real-database integration tests and separate full CI #153 passed.

The reset POST returned HTTP 200. The subsequent session request returned 401
as expected after revocation. The frontend then cleared the consumed reset
token, changing `AuthGate`'s React key and remounting the form. This discarded
the success notice. A browser could observe the brief notice before remounting,
so a passing one-time visibility check did not prove that it persisted.

## Repair

- Key the form by its router visit, so consuming the token preserves the
  completion notice and sign-in form. A new route visit still starts fresh.
- Add parent/router integration tests for initially signed-out and signed-in
  users. Await reset completion and session refresh; assert the same panel,
  persistent notice, enabled sign-in form, empty password and stripped URL.
  A second callback on the same path must show a fresh form and submit its
  own token, without the old completion notice.
- Strengthen the real-browser check to require the notice after filling the
  new-password sign-in form. Allow `EVIDENCE_DIR` to preserve older screenshots;
  the default CI artifact directory is unchanged.

No API, dependency, workflow, password-policy or session-revocation changes.
No timeouts, retries or skipped tests were added to make the failure pass.

## Verification

Run on 2026-10-03 with Node 24.20.0, npm 11.19.0 and Playwright 1.63.0 on macOS
ARM64. Source is `38cfd0d` plus this focused repair, still based on main
`d127063`. The database/browser checks used a newly initialized PostgreSQL 16
cluster on loopback port 55449 and database `swaybound_test`, fresh temporary
secrets, fictional accounts and local mail capture. That cluster was stopped
after verification; the existing app database was not used or changed.

Browser commands used `PLAYWRIGHT_BROWSERS_PATH="$PWD/.cache/playwright"` and
`EVIDENCE_DIR=/private/tmp/issue107-reset-verification/browser`.

| Exact command | Observed result |
| --- | --- |
| `npm run test --workspace @journalocracy/web -- src/App.test.tsx -t 'retains reset completion' --retry=0` | Before the repair: both new cases failed because the panel was remounted and lost its notice. |
| `npm run test --workspace @journalocracy/web -- src/App.test.tsx src/router.test.tsx src/account/AuthGate.test.tsx --retry=0` | After the repair: 59 tests passed in 3 files, including both new cases. |
| `npm run db:migrate:test --workspace @journalocracy/api` | All migrations applied to the disposable database. |
| `npm run test:integration --workspace @journalocracy/api` | 95 tests passed in 8 files. |
| `node apps/web/scripts/auth-browser-check.mjs` | Chromium and WebKit passed real registration, mail, verification, sign-in, sign-out, reset, persistent confirmation and new-password sign-in. |
| `npm run test:project-navigation --workspace @journalocracy/web` | Chromium and WebKit passed, including editor recovery, cancellation and explicit leave. |
| `npm run test:routing --workspace @journalocracy/web` | Chromium and WebKit passed, including Profile/navigation and delayed sign-out scenarios. |
| `VITEST_MAX_WORKERS=2 SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter npm run check` | Passed: 375 Web, 11 API unit, 63 Contracts and 7 local-services tests, lint, types, asset/fixture checks and all workspace builds. Existing bundle-size warning remains. |
| `git diff --check` | Passed. |

These results are local checks. The new GitHub runs must be checked on the
repair commit; rerunning historical #61 would still test the old implementation.
Independent review and the author's personal acknowledgement remain separate
merge requirements. No merge or deployment was performed.

## UI evidence

The restored completion notice is visible in both real-browser captures:

![WebKit reset confirmation](webkit-password-reset.png)

![Chromium reset confirmation](chromium-password-reset.png)

## Manual check

1. Register a fictional email account and verify it in the local inbox.
2. Sign in, sign out, then request a password recovery link.
3. Open the link and submit a valid new password with matching confirmation.
4. Confirm the token disappears from the URL, the sign-in form appears, and
   the successful reset/session-revocation notice remains while filling it.
5. Sign in with the new password. A newly requested recovery link must open
   a fresh reset form without the previous success notice.
