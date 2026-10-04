# Acceptance harness repair and email UI cleanup

4 October 2026. Follow-up to PR #136 at `d263514`.

## Failure evidence and scope

[Issue 50 acceptance #42](https://github.com/UOA-CS734-S2-2026/project-implementation-journalocracy/actions/runs/37183452459)
failed while its browser script waited for the removed **Play here** button.
The current editor uses **Play → On this computer / On phone**. The same script
also retained the older saved-revision message. The fix updates those locators
and keeps the server revision, snapshot identity, negative blocked-runtime,
independent moderator and immutable publication assertions.

The shared performance helper opens the current Play disclosure before timing
and returns its launch button without activating it. The fixed historical
baseline retains its direct buttons. Both use the same measurement helper;
rendered canvas/session readiness and failure detection remain required.
No assertion, retry count, test timeout or performance budget was relaxed.

The separate [CI #201](https://github.com/UOA-CS734-S2-2026/project-implementation-journalocracy/actions/runs/37183452490)
passed full JavaScript/TypeScript checks and Mobile analysis, then failed while
running Mobile tests with `No space left on device` in the self-hosted runner's
log directory. Only re-downloadable npm cache was cleaned. No source, artwork,
user data, database, test evidence or other task process was removed.

## User-facing mail cleanup

Production already required Resend and disabled the local inbox server. Remove
the remaining development-only Web links from account access, account settings
and My stages; remove their unused style and the local/no-external-email copy.
All Web modes now use the existing email verification/recovery guidance.

The API capture mail transport and standalone local viewer remain necessary
for isolated development and CI. Resend and the local capture share mail
validation/formatting code. This change does not remove those services, alter
account API requests, change tokens/session rules or send real email.

Browser harnesses use the new verification heading. The auth harness waits for
the confirmed signed-in journey before opening My stages; after a password
reset it retains the existing direct collection behavior on that route.

## Validation

Environment: Node 24.20.0, npm 11.19.0; existing Flutter SDK for the Web build.
Browser checks use `PLAYWRIGHT_BROWSERS_PATH=/tmp/wanderfold-paper-browsers`.
A fresh task-only PostgreSQL database named `swaybound_test` ran on
`127.0.0.1:55449`; no application/production database or inbox was used.

| Command | Result |
| --- | --- |
| `node --test apps/web/scripts/issue50-*.check.mjs` | 16 passed, including menu preparation, direct baseline controls and unchanged sampler/runtime failure checks. |
| `npm run test --workspace @journalocracy/web -- --maxWorkers=2 src/account/AuthGate.test.tsx src/account/AccountSettings.test.tsx src/projects/ProjectLibrary.creation.test.tsx` | 3 files / 38 tests passed. |
| `npm run db:migrate:test --workspace @journalocracy/api` | All 10 migrations applied to the fresh dedicated test database. |
| `node apps/web/scripts/issue50-browser-journey.mjs` | Chromium and WebKit passed blocked-runtime rejection, real local authoring, saved revision, rendered play, fixed phone snapshot with synthetic client report, independent review and immutable publication. |
| `node apps/web/scripts/auth-browser-check.mjs` | Chromium and WebKit passed registration, verification, pre-verification denial, password recovery, old-session revocation and reset-token handling; no local inbox links or uncaught browser errors. |
| `node apps/web/scripts/issue50-performance.mjs` | All 6 current-source samples completed. This local run is a smoke check, not a new paired baseline/branch performance conclusion. |
| `npm run test --workspace @journalocracy/web -- --maxWorkers=1` | Full suite passed: 100 files / 1272 tests. |
| `npm run lint --workspace @journalocracy/web` | Passed. |
| `npm run typecheck --workspace @journalocracy/web` | Passed. |
| `SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter npm run build --workspace @journalocracy/web` | Passed; existing large-chunk advisory remains. |

The first full two-worker Web test attempt hit timeouts while the host was
running other Flutter suites and using roughly 14 GiB of swap; that attempt
was stopped. Its assertions and thresholds remain unchanged. The complete single-worker rerun passed all 1272 tests in 100 files; no test
was skipped and no timeout or assertion was weakened.

Reproduction overrides for the browser commands above:

```sh
export TEST_DATABASE_URL=postgresql://paper_ci@127.0.0.1:55449/swaybound_test
export PLAYWRIGHT_BROWSERS_PATH=/tmp/wanderfold-paper-browsers
ISSUE50_API_PORT=3099 WEB_ORIGIN=http://127.0.0.1:5290 \
  ISSUE50_EVIDENCE_DIRECTORY=/tmp/pr136-issue50-evidence \
  node apps/web/scripts/issue50-browser-journey.mjs
AUTH_TEST_API_PORT=3100 AUTH_TEST_WEB_PORT=5291 AUTH_TEST_MAIL_PORT=8126 \
  AUTH_EVIDENCE_DIRECTORY=/tmp/pr136-auth-evidence \
  node apps/web/scripts/auth-browser-check.mjs
ISSUE50_PERFORMANCE_OUTPUT=/tmp/pr136-issue50-evidence/performance.json \
  node apps/web/scripts/issue50-performance.mjs
```

The database role above exists only in this disposable local cluster. The
harnesses generate their own ephemeral secrets and capture verification mail.
Current-source performance metadata retains the pre-commit HEAD; its harness
hash covers the modified scripts. Hosted checks must validate the published
follow-up commit, not rerun the obsolete source to claim a code fix.

## Retained evidence

- [Account results](auth-results.json)
- [Chromium verification page](chromium-verification-pending.png)
- [WebKit verification page](webkit-verification-pending.png)
- [Issue 50 journey receipt](issue50-journey.txt)
- [Instrumentation checks](instrumentation.txt)
- [Full Web test output](web-tests.txt)
- [Rendered computer playtest](chromium-browser-playtest.png)
- [Current-source performance smoke](performance-current.json)

All accounts/content are fictional. Real Resend delivery, production deployment
and physical-phone gameplay are outside these checks.
