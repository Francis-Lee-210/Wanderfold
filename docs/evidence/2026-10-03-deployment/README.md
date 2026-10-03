# Deployment implementation checkpoint

Date: 3 October 2026, Pacific/Auckland. Branch: `feat/105-public-deployment`.
Base commit: `a49b8d2a9fb37037b7e9aa5de61d008a2a3d1475`.
This evidence concerns the local proposed working tree, not a published release.

macOS/Apple Silicon; Node 24.20.0, npm 11.19.0, Flutter 3.47.2, Dart 3.13.2.
The installed project skills were read from the primary checkout; no skill was
installed/copied into this worktree. A dedicated PostgreSQL 16 test cluster was
created under this worktree's ignored cache on port 55439, leaving the existing
55437 cluster alone. No production data or provider credentials were used.
The dedicated test cluster was stopped after verification.

## Commands and outcomes

| Command | Result |
| --- | --- |
| `npm ci` | Passed. An initial install warned about optional macOS `fsevents`; no blanket script approval was granted. |
| `npm audit --audit-level=high` | Passed: zero known vulnerabilities in the final dependency graph. |
| `npm install-scripts ls` | Final inspection reported no packages with unreviewed install scripts. |
| `flutter pub get --enforce-lockfile` in `apps/mobile` | Passed with the committed lockfile. |
| `SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter npm run check` | Passed: art checks, lint, typecheck, 356 Web tests, 16 API unit tests, 63 contract tests, 7 service-manager tests and full builds. |
| `npm run db:migrate:test --workspace @journalocracy/api` | Passed; all seven migrations applied to the isolated test DB, including encrypted mail outbox. |
| `npm run test:integration --workspace @journalocracy/api` | Passed: 98 tests across nine files. Includes existing accounts/drafts/versions/playtest/publishing/public-play cases and production-mail signup, email replacement, password recovery, replay rejection, neutral responses, interrupted delivery, concurrent leases, expiry/obsolete links and trusted-proxy boundaries. External send calls were replaced with a fake provider. |
| `SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter npm run test:desktop-playtest --workspace @journalocracy/web` | Passed: 38 Dart runtime checks and compiled JS bridge covering 20 V2 maps, 17 mechanisms, two live vehicles, completion/lifecycle/error boundaries, cavern, alpine and round-door fixtures. |
| `flutter analyze --no-pub` in `apps/mobile` | Passed, no issues. |
| `flutter test --no-pub` in `apps/mobile` | Passed: 983 tests; three skips (one Web-only case under the native runner, opt-in campus screenshot export and private-device diagnostic files). These are not three failed tests or physical-device proof. |
| `node apps/web/scripts/issue50-browser-journey.mjs` | Chromium and WebKit passed: authoring, component edit/resize/save, rendered runtime, fixed phone snapshot plus synthetic report, independent review and immutable public version. Blocked-runtime negative control passed. |
| `node apps/web/scripts/identity-browser-check.mjs` | Chromium and WebKit passed: all three registration methods, both login identifiers, first-email binding, username/password changes, stable draft ownership and captured-mail recovery. |
| `node apps/web/scripts/saved-versions-browser-check.mjs` | Chromium and WebKit passed: fixed versions, preview/runtime, cancel, restore, named backup, independent duplication and incomplete feedback. |
| `node apps/web/scripts/authorization-browser-check.mjs` | Chromium and WebKit passed: anonymous/author/admin roles, role changes and expired sessions. |
| `node apps/web/scripts/deployment-browser-check.mjs` | Chromium and WebKit passed against the actual production Web build served by Fastify: same-origin API, hosted account copy, editor import/save/direct-refresh and rendered content-hashed Dart runtime. Local HTTP and disposable username accounts were used. |
| `npm run test:responsive --workspace @journalocracy/web` | Chromium and WebKit passed. |
| `npm run test:project-navigation --workspace @journalocracy/web` | Chromium and WebKit passed: direct links, history, clipboard, recovery/leave guards, session retry, wrong-account denial and authoring validation. |
| Clean source export: `npm ci`, `flutter pub get --enforce-lockfile --directory apps/mobile`, `SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter npm run build` | Passed in a new temporary directory containing only proposed tracked/unignored source files. No `.env.local`, `node_modules`, generated Prisma client or compiled Dart output was copied. This is a clean proposed-source build, not a container/merged-commit test. |
| `git diff --check` | Passed at this checkpoint. |

`node --check` passed for `deployment-browser-check.mjs`,
`authorization-browser-check.mjs` and `project-navigation-browser-check.mjs`
under `apps/web/scripts/`. The attempted Node YAML check could not load the
uninstalled `yaml` module. The already installed Python PyYAML 6.0.3 parsed both
`render.yaml` and `.github/workflows/release-check.yml` successfully; checks also
confirmed manual-only workflow dispatch, disabled Render auto-deploy and an
empty database external-access allowlist. This is syntax/field inspection, not
Render schema validation or a successful GitHub Actions execution.

Browser binaries were installed into the ignored `.cache/playwright` directory;
commands used `PLAYWRIGHT_BROWSERS_PATH` pointing there. Tests used separate
loopback listeners: journey 3038/5198, identity 3034/5194, versions 3006/5190 and
production bundle 3039. Evidence paths were redirected into the worktree cache;
historical screenshots written by older harnesses were copied into the current
cache and their original tracked versions restored. New harness overrides allow
future release runs to avoid overwriting historical evidence.

## Observed production bundle

The Vite build emits `desktop-runtime-cdd1cb7091c3b898.js` (208.92 kB uncompressed).
The main JavaScript bundle is approximately 707 kB uncompressed; Vite reports its
existing large-chunk warning. These sizes are not network transfer, concurrency
or browser-memory measurements. No chunk-size warning was suppressed.

- [Hosted account entry](chromium-account.png): current account actions retained,
  no Local Inbox link, hosted inbox/recovery wording.
- [Chromium editor after save/reload](chromium-editor.png).
- [Shared Dart browser playtest](chromium-playtest.png).
- [WebKit editor](webkit-editor.png).
- [Production-bundle browser results](results.json).

Screenshots use disposable fixtures. No live mail links, passwords, PINs,
payment information or personal recipient addresses are included.

## Not established by this checkpoint

- Docker/container build, image inspection/runtime smoke and remote release CI.
- Actual Render account/billing, managed DB/TLS/proxy behavior or a public URL.
- Owned-domain DNS verification, real recipient delivery, bounce/suppression recovery.
- Real Android/iOS external-network QR/PIN gameplay, physical sensors, offline
  completion/reconnect receipt and mobile release signing/build acceptance.
- Cloud restart/redeploy persistence, backup/restore and rollback drills,
  compression/caching across redeploy and measured capacity/transfer budgets.

See [GUIDE.md](../../../GUIDE.md) for the owner account gate and remaining
all-feature release acceptance. The issue remains open.
