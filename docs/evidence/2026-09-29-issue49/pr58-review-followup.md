# PR #58 review follow-up

The private community page remains mounted by account identity while session confirmation is temporarily unavailable. Its private fieldset is hidden and disabled until confirmation returns. A confirmed account change still changes the account keyed subtree, preventing old-account state from appearing under the new account. The workshop editor likewise remains mounted while the same account's session check is pending or unavailable.

PR #57's local verification/recovery flow and account-neutral signup response are integrated in this branch. Merge conflicts in shared account and API files were resolved with both changes retained. Mail-send results are scoped to the originating request, including concurrent sends, and readiness recovers after a successful retry. The account-keyed project library now stays mounted but hidden and inert during a temporary session check, preserving its uncertain create request until the same account is confirmed.

## Late create response repair

A successful create response could previously open the private editor after session confirmation failed and discard its retry identity. `App` now checks the current session confirmation and account identity when opening a project, and reports whether opening succeeded. `ProjectLibrary` clears its pending payload and request ID only after a successful open. Same-account recovery retries the identical payload and request ID; a confirmed account switch isolates the new account's state.

Regression tests cover a successful create resolving during an unconfirmed session, retry after recovery, and an old-account response resolving after an account switch. The focused race regression failed on `671a95d` and passes with this repair. PR #57's account-neutral mail-failure fix and its regression coverage are also incorporated.

## Verification

- Before integrating the shared auth fix, full `npm run check` passed: Web 196, API 8 and contracts 45 tests, plus art validation, lint, typecheck and production builds.
- The independent Sol reviewer cleared the repaired source and focused session regressions.
- Earlier authorization browser checks passed in Chromium and WebKit. The new deferred-response race is verified by React component tests, not a new full-browser race check.
- The shared auth repair passed real registration, local mail, verification, session and recovery in Chromium and WebKit on PR #57 using an isolated PostgreSQL database. See [auth evidence](../2026-09-29-pr57-review-followup.md).

- After integrating the shared auth fix, full `npm run check` passed again: Web 197, API 8 and contracts 45 tests, lint, typecheck, art validation and builds. The full PostgreSQL integration suite passed 46/46 against the isolated test database.
