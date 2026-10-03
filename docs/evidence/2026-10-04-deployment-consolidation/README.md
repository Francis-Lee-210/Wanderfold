# Deployment PR consolidation — 4 October 2026

PR #110 remains the candidate for issue #105. Source `6bd719c` incorporates main
`11bf919`, including the themed workshop (#120), CI worker limit (#121), and
community forum, feedback and rankings (#108). It also migrates all changes from
PR #122 head `f1c892a`. Later verification-harness, workflow and documentation follow-ups do not change
the tested application runtime source. This record supersedes earlier integration counts, not their historical
live acceptance boundaries.

## Source and contribution preservation

| Source | Integration result |
| --- | --- |
| Main `6435e4b` | Normal merge `a1c1f8a`; no published history rewritten. |
| Later main `11bf919` | Normal merge `986b4b1`. Resolve the service-construction conflict by retaining both Resend/captured-mail selection and `CommunityStore`. Preserve the original main commits and authors. |
| PR #122 original six deployment commits, ending `cac8e3b` | Original counterparts already belong to #110. Retain current theme/router UI, hosted account copy and updated browser selectors from the port. |
| Francis's `04b7b24` | Cherry-picked with `-x` as `b350632`, preserving original author/date and source reference. Retain every new boundary assertion alongside #110's public-default matrix. |
| Francis's merge `f28626f` | All 12 first-parent changed files were already byte-identical after the main merge, including the configurable loopback mail viewer and expanded auth flow. No duplicate commit required. |
| Francis's `f1c892a` | Cherry-picked with `-x` as `037ef24`, preserving original author/date and all evidence files. GUIDE conflict retains both histories. |
| Current conflict resolution and remaining browser ports | Use the compatible PR #122 UI integration; `a1c1f8a` and `fe153ab` include Francis's verified `Co-authored-by` trailer. |

Keep `Co-authored-by: Francis <tianchunli@outlook.com>` in the eventual squash
commit so GitHub attribution survives the repository's squash workflow.
No PR is merged by this consolidation. The original PR #122 history remains
available for review. Independent non-author review is still required.

## Completeness check

Every path changed by `c4458ca..f1c892a` was inspected, rather than only its final
three commits. All 121 paths exist: 108 are byte-identical to PR #122, with 13
reviewed differences. The [path-by-path audit](migration-audit.json) records the
source hashes and outcomes. No #122 change was silently dropped.

| Intentional difference | Reason |
| --- | --- |
| `GUIDE.md` | Retain later live acceptance/main-cutover instructions and describe this candidate. |
| API schema, app startup, HTTP route registration and service construction (four files) | Add latest main's community tables, readiness checks, routes, DELETE support and store while retaining production mail/static configuration. |
| `apps/mobile/README.md` | Combine theme support with the public API default; remove the obsolete loopback-only description. |
| `apps/mobile/lib/workshop_endpoint.dart` | Default to Wanderfold; explicitly configured loopback/alternate HTTPS still work. |
| `apps/mobile/test/workshop_endpoint_test.dart` | Combine invalid-port/foreign-link/transport checks with public-default and explicit-local tests. |
| `apps/web/README.md` | Retain evidence-directory override documentation. |
| `apps/web/scripts/project-navigation-browser-check.mjs` | Retain portable paths and evidence overrides alongside the new inspector selectors. |
| `docs/FOUNDATION_MAINTENANCE_NOTES.md` | Retain main's CI worker-limit and runner disk-space guidance. |
| `docs/evidence/2026-10-03-deployment/README.md` | Retain #110's later live account/moderation and public-mobile evidence alongside #122's historical-source clarifications. |
| `render.yaml` | Preserve `branch: main`; Auto-Deploy stays off. |

The #122 configuration validation and API unit tests remain byte-identical. Its
imported evidence remains historical, not a claim that its Draft/dependency state
or old test totals describe this head. New integration fixes below affect files
outside its 121-path deployment delta.

## Regressions found and corrected

- WebKit could Tab out of Saved Versions after the final help link because native
  keyboard preferences skip buttons. The shared modal hook now owns every Tab
  step, excludes hidden/collapsed/disabled controls, and still leaves nested
  portal dialogs to their own handler. Two focused tests cover skipped buttons
  and hidden/disclosed actions; existing Escape, busy and focus-return checks stay.
- Theme selection had pushed the first stage action below a 1280×720 viewport.
  The create-stage form uses adjacent fields on desktop and stacked fields on
  narrow screens. Both browsers retain the original first-screen stage assertion.
- Two new editor labels were 11px. They now satisfy the existing 12px minimum;
  contrast and text-size assertions were retained.
- Learn/Issue #50/Saved Versions harnesses now use current disclosures and
  evidence-derived first-level progress. Legacy Saved Version fixtures undo only
  the explicitly labelled moving-mechanism upgrade, keeping immutable content
  assertions byte-exact. UI layout checks separately bound the new guidance row
  to 56px while retaining the original 144px editor-chrome budget.

## Current verification

Pinned tools: Node 24.20.0, npm 11.19.0, Flutter 3.47.2, Dart 3.13.2.
`SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter` selects the pinned SDK locally;
`VITEST_MAX_WORKERS=2` follows main's documented bounded-worker policy. Database
and mail acceptance use a dedicated loopback `swaybound_test` database and
fictional accounts; no production accounts or provider credentials are used.

| Exact command / scenario | Result |
| --- | --- |
| `npm ci`; `npm install-scripts ls` | Passed; install-script permissions inspected; tracked lockfile unchanged. |
| `VITEST_MAX_WORKERS=2 npm run check` | Passed: 777 Web, 36 API unit, 76 contract and seven local-service tests; art checks, lint, types and all production builds. |
| `node --test .github/scripts/ci-scope.test.mjs` | 54 passed. |
| `npm audit --audit-level=high`; `npm audit --omit=dev --audit-level=high` | Both passed, zero reported vulnerabilities. |
| `npm run db:migrate:test --workspace @journalocracy/api`; `npm run test:integration --workspace @journalocracy/api` | Nine migrations applied; 105 integration tests passed, including mail, fixed versions and community persistence/concurrency/privacy boundaries. |
| `bash scripts/flutter-tool.sh pub get --enforce-lockfile`; `bash scripts/flutter-tool.sh analyze --no-pub` | Passed; no lockfile change or analyzer issue. |
| `bash scripts/flutter-tool.sh test --no-pub --reporter expanded` | 1,163 passed, three existing skips. The later community merge and Web fixes do not change any mobile, sensor-package or shared-contract source. |
| `npm run test:desktop-playtest --workspace @journalocracy/web` | 50 Dart runtime checks and the compiled JavaScript bridge passed, including 16 bundled maps and four retained fixtures. |
| Mobile endpoint/protocol matrix below | Default public covered by the full suite; explicit loopback and alternate HTTPS each passed ten focused tests. |

From the repository root, the additional mobile configuration cases used:

```sh
bash scripts/flutter-tool.sh test --no-pub --reporter expanded \
  --dart-define=SWAYBOUND_API_ORIGIN=http://127.0.0.1:3000 \
  --dart-define=EXPECTED_WORKSHOP_API_ORIGIN=http://127.0.0.1:3000 \
  --dart-define=EXPECTED_WORKSHOP_WEB_ORIGIN=http://127.0.0.1:5173 \
  test/workshop_endpoint_test.dart test/public_play/protocol_test.dart
bash scripts/flutter-tool.sh test --no-pub --reporter expanded \
  --dart-define=SWAYBOUND_API_ORIGIN=https://alternate.example \
  --dart-define=EXPECTED_WORKSHOP_API_ORIGIN=https://alternate.example \
  --dart-define=EXPECTED_WORKSHOP_WEB_ORIGIN=https://alternate.example \
  test/workshop_endpoint_test.dart test/public_play/protocol_test.dart
```

The wrapper sets the mobile working directory; invoke it from the repository
root. The alternate host is a parsing/transport-construction fixture, not a live
network destination.

### Browser acceptance

Run `node apps/web/scripts/<name>-browser-check.mjs` for `auth`, `router`,
`authorization`, `project-navigation`, `identity`, `password`, `deployment`,
`learn`, `saved-versions`, `theme-authoring`, `community`, `responsive` and
`ui-polish`; run `node apps/web/scripts/issue50-browser-journey.mjs` for the
end-to-end editor/publication journey. Each uses its documented evidence-directory
override to keep raw local output out of tracked source. All 14 suites passed in both engines. Results are summarized
in [browser-results.json](browser-results.json).

These checks cover both Chromium and WebKit, production same-origin saves and
hosted account copy, auth/session handling, route guards and recovery,
byte-exact fixed versions and restores, shared compiled runtime, 20 themed
creation/edit cases, eight responsive widths, keyboard containment and contrast.
Community acceptance uses actual local PostgreSQL, not mocked transport.

### Clean Linux production image

A tracked-source archive of the Dockerfile's inputs was piped to
`docker build --platform linux/amd64 --tag wanderfold:pr110-consolidation --file Dockerfile -`.
It contains no `.env`, existing dependencies, generated runtime or local mail.
The pinned Dockerfile rebuilt dependencies, API, Web and shared Dart runtime.

Final-image Prisma 7.10.0 applied all nine migrations to disposable PostgreSQL 16.
Direct `pg_stat_ssl` inspection confirmed TLS. The final image passed readiness,
static/deep-link/JSON-404 and Host checks, secure-session attributes, account and
draft operations, conflict handling, Saved Versions, fixed PIN/QR snapshots and
synthetic idempotent result acknowledgement. A container restart retained the
account, session, draft, version and phone result. See
[container results](container-results.json).

Only the short-lived migration job had egress for Prisma's official engine
download. The application used an internal Docker network with fake provider
credentials; no real mail was sent. Test containers, anonymous volumes and their
two networks were removed after verification. The image remains local.

### Visual review

The following final-source captures were inspected. They use disposable local
fixtures, and do not claim physical-device or production-account acceptance.

- [Production editor in Chromium](chromium-editor.png)
- [Hosted account entry in WebKit](webkit-account.png)
- [First-screen stage action in WebKit](webkit-library.png)

### HTTP acceptance

`node apps/api/scripts/publication-http-smoke.mjs`,
`node apps/api/scripts/public-play-http-smoke.mjs` and
`node apps/api/scripts/theme-chain-http-smoke.mjs` all passed on the final source,
with the normal auth window allowed between suites. These use actual loopback
HTTP and the dedicated PostgreSQL test database. They verify fixed publication
versions, visibility/report boundaries, public grants and idempotent synthetic
receipts, and all three themed Saved Version/PIN/QR/publication chains. See
[HTTP results](http-results.json); these are protocol checks, not device gameplay.

## Supplementary performance workflow correction

On `6a21c3a`, CI, Local auth flow and Community acceptance passed. Issue #50's
real Chromium/WebKit journey also passed, but its historical comparison stopped
before measurement because the workflow required `package-lock.json` to match
baseline `21adead`. Legitimate deployment dependencies invalidate that old shared-
dependencies assumption.

The workflow now installs each checkout with its own `npm ci`, retaining the same
Node/Flutter compatibility guards, browser, corrected harness, historical baseline,
two runs per revision and job budget. Each revision builds its own contracts and
runtime. Current resize disclosures are prepared before timing; the explicit
mechanism-upgrade undo preserves the historical fixture. Both accepted Return
labels and palette labels are selected without changing measured actions.

Each measurement records its dependency-lock hash. Summary validation rejects
source/lock drift within repeats and explicitly labels differing locks as a
whole-revision comparison. Application/runtime behavior is unchanged by this fix.

- `PLAYWRIGHT_BROWSERS_PATH=... node --test apps/web/scripts/issue50-*.check.mjs`:
  14 passed, including the new missing/mismatched-lock regression.
- ESLint for the three changed measurement scripts: passed.
- `node --test .github/scripts/ci-scope.test.mjs`: 54 passed again.
- Ruby YAML parsing and `git diff --check`: passed; actionlint was unavailable.
- Baseline's own `npm ci`, contracts build, locked Pub resolution and desktop
  runtime build: passed with no tracked baseline changes.
- `ISSUE50_WEB_ROOT=<baseline>/apps/web ISSUE50_PERFORMANCE_OUTPUT=<output> node
  apps/web/scripts/issue50-performance.mjs` twice, and the same command without
  `ISSUE50_WEB_ROOT` twice for the branch: passed all 24 fixture samples.
- `node apps/web/scripts/issue50-performance-summary.mjs <evidence-directory>`:
  strict four-run comparison passed. See [generated observations](performance-summary.md).

The local measurements identify application revision `6a21c3a` and the exact
working harness hash; this follow-up commits that harness. They are observations,
not a numeric performance-budget or device acceptance claim. The temporary
historical worktree and its independent dependencies are removed after use.

## Community account-switch synchronization follow-up

Community acceptance on `d7c0277` reached its business assertions but twice failed
its final zero-pageerror assertion on two WebKit private-post reads. The prior
`6a21c3a` hosted run and local runs passed. The inherited #108 investigation had
already observed similar errors around hard navigation; the exact WebKit
cancellation mechanism for these private-post reads remains an inference.

The harness previously awaited `/me` headers and then `networkidle`. That does not
explicitly establish that React has remounted the new account's page and finished
its chained reads. Account switching now waits for the actual final comments or
map-picker response carrying the new account's `X-Swaybound-Account`, including
response completion, before another cookie change or document navigation. Old
reads settle before cookie replacement. Error diagnostics also include the page
path; the zero-error assertion, real HTTP, CORS/auth protections and rate limits
remain unchanged. This is a test synchronization change, not a production-policy
exception.

The full Chromium/WebKit community journey passed locally again with zero
pageerrors (91.5 seconds, including the normal 61-second inter-browser auth
window). The changed script passed ESLint and whitespace checks. Hosted validation
must verify this follow-up; earlier successful heads do not establish it.

## Repository hygiene

The changed Markdown links and exact PR template headings/checklist were checked.
Tracked text and the new evidence were compared, without printing values, against
known private local configuration values, and scanned for provider-token/private-
key patterns. Neither check found a match. `.env.local`, local runtime env files,
caches, generated Prisma/runtime output and dependencies remain ignored. This is
a scoped repository hygiene check, not a claim about every historical GitHub
object or provider account. [Verification totals](verification.json) identify the
tested runtime and source boundaries.

## Failed attempts and evidence limits

Initial simultaneous full Flutter/Node runs hit existing timeout boundaries;
the affected tests passed unchanged in isolation and then in full sequential
runs. Some browser attempts overlapped generated-contract rebuilds and lost
their page state during Vite reload; final browser runs are serialized after the
build. A back-to-back HTTP fixture run received the real registration throttle's
429 response; retry only after the normal window expires. No production limit,
assertion or test timeout was weakened.

The first Docker attempt lacked the desktop credential helper on PATH. Disposable
container harness attempts also established that migration-engine downloads need
an egress network, while the application stays on an internal test network. The
final procedure never gives the application real mail credentials. These setup
failures are not passed runtime checks.

## Deferred release acceptance

Owner-paused live moderation/mail edge cases, physical Android/iOS completion,
backup/restore, rollback, alert delivery and measured capacity remain open in
[GUIDE.md](../../../GUIDE.md) under issue #105. Synthetic reports and browser
fixtures do not establish physical phone gameplay or real inbox delivery. The
historical cloud candidate is still a different revision; this consolidation
neither deploys nor changes Render resources, keys or Auto-Deploy.
