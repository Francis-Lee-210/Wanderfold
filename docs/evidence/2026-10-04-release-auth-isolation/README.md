# Release check isolation — 4 October 2026

Related to #105. This follow-up starts from main `839bb57`, after #110 and #125
were merged. It changes the release workflow and its browser diagnostics only.
Application code, migrations, credentials, authentication limits and timeouts
remain unchanged.

## Failure and diagnosis

[Main CI passed](https://github.com/UOA-CS734-S2-2026/project-implementation-journalocracy/actions/runs/37135921816).
The first [manual Release checks run](https://github.com/UOA-CS734-S2-2026/project-implementation-journalocracy/actions/runs/37136809458)
passed Web/API checks, nine test migrations, API integration, Flutter analysis,
1,163 Flutter tests (three skips), and the identity, Saved Versions, Issue #50
and authorization browser journeys. The hosted-build browser check then timed
out at its post-login `My stages` heading. Later steps did not run.

The heading still exists. Repeating those five browser suites in the same order
against an isolated local PostgreSQL database reproduced the failure. A private
diagnostic copy recorded Chromium's first identity sign-in response as HTTP 429
with `Too many requests. Please try again later.` It did not print credentials.
The Web/API application source matches the tested main revision.

The real-account suites share database-backed authentication counters. The
preceding journey can exhaust the existing five-login, 60-second allowance;
changing the test account or server port does not isolate that counter.

## Correction

The workflow waits 61 seconds immediately before the hosted-build suite so the
normal authentication window expires. It does not clear counters, bypass the
limiter or retry application failures. The suite now asserts the actual sign-in
HTTP status before waiting for the authenticated UI, and includes Retry-After
when supplied. A later HTTP failure therefore has a direct diagnostic.

## Local verification

Node 24.20.0, npm 11.19.0, Flutter 3.47.2 and Dart 3.13.2; dedicated loopback
`swaybound_test` database, fictional accounts and captured mail only.

- `VITEST_MAX_WORKERS=2 npm run check`: passed; 777 Web tests, 36 API unit
  tests, 76 contract tests and seven local-service tests, plus lint, typechecks,
  artwork checks and production builds.
- `node node_modules/eslint/bin/eslint.js apps/web/scripts/deployment-browser-check.mjs`:
  passed.
- `node --test .github/scripts/ci-scope.test.mjs`: 54 passed.
- Ruby YAML parsing and `git diff --check`: passed.
- The sequence below failed at hosted sign-in without the gap, then passed
  completely with it. Chromium and WebKit both verified production same-origin
  requests, editor save/reload and the hashed Dart runtime with zero pageerrors.

From the prepared repository root and the documented isolated test environment:

```sh
node apps/web/scripts/identity-browser-check.mjs
node apps/web/scripts/saved-versions-browser-check.mjs
node apps/web/scripts/issue50-browser-journey.mjs
node apps/web/scripts/authorization-browser-check.mjs
sleep 61
node apps/web/scripts/deployment-browser-check.mjs
```

Private diagnostic logs and fictional test artifacts stay in ignored cache.
The changed-branch GitHub checks must establish their own result; the failed
main release run is not passing release evidence.

## Hosted verification and image disk isolation

[Release checks #2](https://github.com/UOA-CS734-S2-2026/project-implementation-journalocracy/actions/runs/37139131025)
on `d3454fe` passed every application and browser step, including the corrected
hosted-build login, responsive checks and project navigation. The Docker step
then failed with `TAR_ENTRY_ERROR ENOSPC: no space left on device` while installing
production npm dependencies. It was not a complete release pass.

The image build and unchanged migration-CLI command now run in a separate job
on a fresh GitHub-hosted runner. This avoids retaining the host Flutter SDK,
browser binaries and generated test assets alongside Docker's own SDK and
layers. Both jobs record the same workflow source revision; both remain required
release evidence. The application job keeps its 30-minute limit and the image
job has a 15-minute limit. Render resources and the Dockerfile are unchanged.

The automatic PR CI on `d3454fe` exceeded its existing 10-minute limit during
Mobile tests, after full Node checks and Flutter analysis passed. A manual full
CI run uses the repository's existing 15-minute allowance; that result must be
reported separately from the cancelled automatic run. Final commit checks are
recorded in the pull request rather than treating earlier revisions as current.

## Deployment boundary

Render already selects `main`, with Auto-Deploy Off, but still serves the older
`e414475` revision. No deployment was triggered by this investigation. Existing
signed-in administrator access, draft revisions 3 and 2, a fixed Saved Version
and the original phone snapshot/result were inspected before the intended
cutover. Fresh non-author review, merge and passing checks on the resulting main
revision are required before continuing the documented Render cutover.
