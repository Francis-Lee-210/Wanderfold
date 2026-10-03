# Deployment branch integration with main

Date: 4 October 2026, Pacific/Auckland. Branch: `feat/105-public-deployment`.
Deployment parent: `90741e34f1ac76eb9df5cf7b2081ba2e2106c52b`.
Fetched main: `fda5841c9d594a67e5b2ad4a265d5dbdeeca4bbd`.

The owner authorized the reviewed conflict-resolution choices. Main was merged
into the existing deployment branch without rewriting its published history.
This record validates the combined local source, not a Render rollout or a
physical-device acceptance run. PR #110 remains related to #105.

## Resolution choices

| File | Retained behavior |
| --- | --- |
| `apps/api/package.json` | Fastify 5.12.5, static hosting and Prisma 7.10.0 as production dependencies. Render's pre-deploy migration must survive a production-only install. |
| `apps/web/src/App.tsx` | Main's React Router navigation, recovery blocker/cancellation, account lifetimes and password-reset completion retention; deployment's hosted loading copy. |
| `apps/web/src/account/AuthGate.tsx` | Router `Link` plus production email guidance and local-only capture-inbox links. All registration/sign-in/recovery entrances remain. |
| Authorization, identity and project-navigation browser scripts | Existing suite-specific evidence variable, then `EVIDENCE_DIR`, then the existing default directory. `join()` prevents missing path separators. Keep main's blocked-navigation cancellation assertions. |
| `package-lock.json` | Pinned npm generated the combined graph from the existing deployment lock and merged manifests. Only React Router 8.4.0, route-pattern 0.22.1 and cookie-es 3.1.1 were added relative to the deployment parent; existing security updates and production dependency flags remain. |

Automatically merged account settings and project-library changes were also
reviewed: main's navigation/session lifetimes and hosted email copy are retained.
No test timeout, assertion, install-script policy or security boundary was relaxed.

## Toolchain and isolation

macOS/Apple Silicon; Node 24.20.0, npm 11.19.0, Flutter 3.47.2 and Dart 3.13.2.
Flutter commands use `SWAYBOUND_FLUTTER_SDK` pointing to the pinned SDK.
Database commands use only the existing loopback `swaybound_test` database on
port 55439. Browser fixtures use local capture mail or intercepted responses;
no real recipient, production account, provider setting or paid resource was
changed. Runtime logs and disposable fixture data remain in ignored `.cache/`.

## Fresh validation

All commands run from the repository root unless stated otherwise.

| Command | Result |
| --- | --- |
| `npm install --package-lock-only --ignore-scripts` | Passed; generated the combined lockfile. An initial offline attempt lacked cached React Router metadata and made no resolution; the normal registry-backed command succeeded. |
| `npm ci` | Passed. Optional macOS `fsevents@2.3.3` remains unapproved; its script warning did not fail installation. |
| `npm install-scripts ls` | Reviewed the same optional `fsevents` notice; no extra permission granted. |
| `npm audit --audit-level=high` and `npm audit --omit=dev --audit-level=high` | Both passed, zero known vulnerabilities. |
| `SWAYBOUND_FLUTTER_SDK=<pinned-sdk> npm run check` | Passed with default test concurrency: 376 Web tests, 16 API unit tests, 63 contract tests, seven local-service tests, art checks, lint, typecheck and all production builds. Includes reset-token completion and new router regressions. |
| `node --test .github/scripts/ci-scope.test.mjs` | 54 passed. |
| `npm run db:migrate:test --workspace @journalocracy/api` | Seven migrations present, none pending. |
| `npm run test:integration --workspace @journalocracy/api` | 98 passed across nine files, including durable-mail failure/retry fixtures and existing ownership/publication/playtest boundaries. |
| `bash scripts/flutter-tool.sh pub get --enforce-lockfile` | Passed without lockfile changes. |
| `bash scripts/flutter-tool.sh analyze --no-pub` | Passed, no issues. |
| `bash scripts/flutter-tool.sh test --no-pub --reporter expanded` | 1,070 passed, three existing skips. Not physical-device evidence. |
| `npm run test:desktop-playtest --workspace @journalocracy/web` | Passed pure Dart runtime checks and the compiled JavaScript bridge: 16 bundled V2 maps, four retained experiment fixtures, 17 mechanisms, two vehicles, cavern, alpine and round-door cases. |
| Clean tracked-source export: `npm ci`, locked Flutter Pub resolution, `npm run build` | Passed from source tree `cc333ad9528d3ac90147dbd94741a5b2aaca8413`, before adding this evidence document. No environment file, dependencies, generated Prisma client or compiled runtime was copied. |
| Clean export: `npm ci --omit=dev --workspace @journalocracy/api --workspace @journalocracy/contracts`; `node node_modules/prisma/build/index.js --version`; `node --input-type=module -e "await import('@fastify/static')"` | Passed. Prisma 7.10.0 and static hosting are available in the production dependency graph. This is a macOS runtime-dependency check, not a fresh Linux container build. |

## Browser regression evidence

Each command below passed in Chromium and WebKit using the prepared local
Playwright browsers. `PLAYWRIGHT_BROWSERS_PATH` points to the ignored browser
cache. Evidence output was redirected to fresh ignored directories with the
variable shown; historical screenshots were not overwritten. The authorization
and project-navigation runs also set a different `EVIDENCE_DIR` and confirmed
that their suite-specific variable took precedence, without a trailing slash.

| Command | Output variable and covered behavior |
| --- | --- |
| `node apps/web/scripts/router-browser-check.mjs` | `EVIDENCE_DIR`: client navigation, Back/Forward, sign-out races, session cleanup, direct entry and refresh. |
| `node apps/web/scripts/authorization-browser-check.mjs` | `AUTHORIZATION_EVIDENCE_DIRECTORY`: anonymous/author/admin navigation, changed roles and expired sessions. |
| `node apps/web/scripts/project-navigation-browser-check.mjs` | `PROJECT_NAVIGATION_EVIDENCE_DIRECTORY`: project URLs, clipboard, delayed/failed recovery, Keep editing cancellation and account denial. |
| `node apps/web/scripts/identity-browser-check.mjs` | `EVIDENCE_DIR`: three registration methods, both login identifiers, first-email binding, username/password changes, stable draft ownership and captured-mail recovery. |
| `node apps/web/scripts/password-browser-check.mjs` | `EVIDENCE_DIR`: confirmation, visibility, login compatibility and responsive reset form. |
| `node apps/web/scripts/deployment-browser-check.mjs` | `DEPLOYMENT_EVIDENCE_DIRECTORY`: actual production bundle served by Fastify, same-origin API, hosted account guidance, editor import/save/deep refresh and rendered content-hashed runtime. |
| `node apps/web/scripts/learn-browser-check.mjs` | `LEARN_EVIDENCE_DIRECTORY`: public guide and editor/contextual-help/runtime lifetimes. |
| `node apps/web/scripts/saved-versions-browser-check.mjs` | `SAVED_VERSIONS_EVIDENCE_DIRECTORY`: fixed preview/runtime, cancellation, restore, named backup and duplication. |
| `node apps/web/scripts/issue50-browser-journey.mjs` | `ISSUE50_EVIDENCE_DIRECTORY`: authoring/edit/resize/save, rendered playtest, fixed phone snapshot with synthetic report, independent review and immutable public version. |

Selected fresh production-bundle captures were visually checked. They contain
only disposable local fixtures:

- [Chromium editor after save and direct refresh](chromium-editor.png).
- [WebKit hosted account entry](webkit-account.png).

## Remaining gates

The seven source conflicts are resolved. Fresh GitHub required checks and
independent review still govern merge; local results do not substitute for CI.
No main-branch merge, Render deployment/cutover or live acceptance was performed.

The [previously deferred acceptance](../2026-10-03-deployment/README.md) remains
deferred, including Android/physical-device runs, final main-built Android/iOS
acceptance, remaining live mail/moderation/network cases, backup restore,
rollback, alerts and measured capacity. A production build and synthetic phone
report do not establish real phone gameplay or email delivery.
