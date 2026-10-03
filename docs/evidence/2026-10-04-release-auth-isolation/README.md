# Release check isolation — 4 October 2026

Related to #105. This follow-up starts from main `839bb57`, after #110 and #125
were merged. It changes the release workflow and its browser diagnostics only.
Application code, migrations, credentials, authentication limits and application
timeouts remain unchanged.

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

## Mobile worker contention

On `3ea4d60`, the self-hosted Mac repeated the 30-second Round Door scene-capture
timeout. After the other local Flutter run ended, a CI retry still timed out
there and also failed the real-clock balance recalibration assertion. The
independent GitHub release runner passed all 1,163 Mobile tests with three skips
on the same revision. This is not evidence that the Mac failures can be ignored.

Using the existing Flutter 3.47.2 SDK, the two affected files passed all six
tests when run alone with `--concurrency=1`; scene capture took about 18 seconds.
The unchanged full suite then passed with two workers in 5m27s (1,163 passed,
three skipped):

```sh
SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter bash scripts/flutter-tool.sh test --no-pub --concurrency=1 test/round_door/scene_capture_test.dart test/gameplay/motion_mechanisms_native_gameplay_test.dart --reporter expanded
SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter bash scripts/flutter-tool.sh test --no-pub --concurrency=2 --reporter expanded
```

CI and the manual release workflow now use `--concurrency=2`. No Mobile source,
assertions or per-test timeouts changed. The later self-hosted job-budget
adjustment is recorded below.

## Browser login diagnostics

[Release checks #3](https://github.com/UOA-CS734-S2-2026/project-implementation-journalocracy/actions/runs/37140908335)
on `3ea4d60` passed its independent image job and every application check,
including the full Mobile suite. Its Issue #50 journey passed Chromium but
timed out waiting for the stage collection after the WebKit moderator sign-in.
The captured page showed the sign-in form without an error; the old diagnostic
did not record the HTTP response, so its cause remains unconfirmed.

The local diagnostic journey passed in both browsers. The regular journey now
records the identity sign-in status, asserts HTTP 200 after entering the stage
collection, and reports the status (or the absence of a response) with the
existing page diagnostic. It retains the 10-second wait and all gameplay,
publication and access assertions. No response body, password or cookie is
logged. A later passing run must not be described as proof of a known root-cause
fix for this one unexplained failure.

The updated journey passed Chromium and WebKit against the isolated local
database. ESLint, both workflow YAML parses and `git diff --check` passed.
`PLAYWRIGHT_BROWSERS_PATH="$PWD/.cache/playwright" node --test .github/scripts/ci-scope.test.mjs apps/web/scripts/issue50-*.check.mjs`
passed all 68 CI-policy and browser-instrumentation checks. The first local
attempt omitted the browser-cache path and could not launch Chromium; no new
browser installation was needed. The scoped secret scan found no matches.

On `881e2b9`, [Issue #50 acceptance](https://github.com/UOA-CS734-S2-2026/project-implementation-journalocracy/actions/runs/37142915208)
passed Chromium but failed at WebKit's initial sign-in. The new diagnostic
recorded no identity sign-in response, and the page still showed the form with
no application error. This does not establish an HTTP 429 or a password error.
The diagnostic now also records request/navigation counts and form validity,
with input names and empty/nonempty flags only. It never records field values.
These observations distinguish a missing submission from a pending request or
a document reload without retrying or bypassing the sign-in.
The expanded diagnostic journey passed locally in Chromium and WebKit;
`node --check`, ESLint and `git diff --check` also passed.

[CI on the same revision](https://github.com/UOA-CS734-S2-2026/project-implementation-journalocracy/actions/runs/37142915165)
finished with 1,162 Mobile tests passed, three skipped and the same 30-second
Round Door capture timeout. Another local Flutter test suite overlapped this
run. At the user's request, other tasks are left running and CI retries wait
for their tests to finish; the failure remains recorded rather than counted
as a pass.

## Complete release pass and self-hosted cleanup budget

[Release checks #4](https://github.com/UOA-CS734-S2-2026/project-implementation-journalocracy/actions/runs/37142994283)
on `881e2b9` passed both jobs. The full suite passed all 1,163 Mobile tests with
three skips, every application and browser check, and the unchanged Docker
build/migration CLI. This passing run does not establish a root cause for the
intermittent WebKit sign-in failures recorded above.

After the other local test processes finished naturally, `dc4eaf3` was pushed.
Its Issue #50 and Community acceptance workflows passed. [CI #183](https://github.com/UOA-CS734-S2-2026/project-implementation-journalocracy/actions/runs/37144307399)
passed full Node checks, Mobile analysis and all 1,163 Mobile tests with three
skips. The last test result appeared at 18:38:14 UTC, followed by job cleanup;
GitHub nevertheless cancelled the job with `The job has exceeded the maximum
execution time of 10m0s`. Its total job duration was 10m5s. A cancelled job is
not a passing required check, even when its tests passed.

PR jobs selected through the existing temporary `CI_RUNNER` override now get
the same 15-minute budget as main/manual jobs. GitHub-hosted PRs keep 10 minutes.
The six event/runner combinations are checked against the actual workflow
expression. No tests are skipped, no per-test timeout is increased, and no
additional automatic jobs are created. This gives the sequential full checks
and cleanup headroom without changing application behavior or Render resources.
`node --test .github/scripts/ci-scope.test.mjs` passed all 55 policy checks;
Ruby parsing of both workflow YAML files and `git diff --check` also passed.

## Deployment boundary

Render already selects `main`, with Auto-Deploy Off, but still serves the older
`e414475` revision. No deployment was triggered by this investigation. Existing
signed-in administrator access, draft revisions 3 and 2, a fixed Saved Version
and the original phone snapshot/result were inspected before the intended
cutover. Fresh non-author review, merge and passing checks on the resulting main
revision are required before continuing the documented Render cutover.
