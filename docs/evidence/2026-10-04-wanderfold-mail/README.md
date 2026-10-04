# Wanderfold account email templates — 4 October 2026

Branch: `feat/wanderfold-email-templates`, created from current `origin/main`
`a4adbad4e895f4e5a02213f3724e7ef2756a727f`.

## Design and artwork provenance

The user requested the Web style and existing assets from
[draft PR #136](https://github.com/UOA-CS734-S2-2026/project-implementation-journalocracy/pull/136).
Its fetched head was `21478a478c688393411e60f5faa5f41dc4f42646`,
`feat(web): restore paper UI and add Wanderfold journey`.
Reference files inspected at that commit: `apps/web/src/index.css`,
`apps/web/src/ui/paper-integration.css`, `apps/web/src/ui/brand.css`,
`apps/web/src/ui/Brand.tsx`, `apps/web/art-source/README.md`,
`apps/web/art-source/login-arch-generation.json` and the generated-login desktop
screenshot. The branch does not include the unrelated Web UI changes from that PR.

The email reuses the paper `#f0e6d2`, cream `#fff9ed`, ink `#223c42`, muted
`#526864`, serif headings, traveller logo, login illustration and brand slogans.
Table layout and inline styles keep the email independent of website CSS or JS.
The brand, heading, instructions and actions remain text when images are blocked.

Two PNG masters were copied **byte for byte**, without repainting, conversion or
resizing, from that commit's `apps/web/art-source/` to `apps/web/public/mail/`:

| File | Dimensions | Bytes | SHA-256 |
| --- | --- | ---: | --- |
| `login-arch-v1.png` | 1355 × 1161 | 1,358,506 | `de12adc7297aa401ff06122039ac972c8a279b7480dba82d945ba37f42a43e0a` |
| `traveller-logo-v1.png` | 1254 × 1254 | 328,847 | `30c756938cb1a187af5a2f487f3ae371aea640604b1cf232a48c92c9e0b934d4` |

Upstream provenance identifies these as built-in ImageGen artwork derived from
repository-owned Mobile assets on 4 October 2026; the arch prompt/reference
hashes live in the upstream generation record. No new artwork or third-party
asset was introduced. PNG masters are used directly instead of the WebP Web
renditions. They load as public image resources, not inline base64 attachments.
They total about 1.69 MB; no artwork-download or inbox-performance measurement
is claimed.

## Behavior

- `src/mail/template.ts` generates HTML and the existing plain-text body.
- Verification, email change and password recovery use Wanderfold subjects and
  the appropriate distinct action labels. Button and backup link contain the
  original URL, escaped for HTML only; tokens, callbacks and expiry are unchanged.
- Production delivery seals HTML and text in the existing encrypted outbox.
  Text still contains the URL in its second paragraph, preserving validity
  checks. Pending pre-template text-only jobs retain their body and retry key.
- The local captured-mail viewer offers the same HTML renderer at
  `/messages/:id`, with no-referrer/no-store headers and an image source limited
  to the configured local Web origin. Missing messages return 404. Production
  still disables the viewer.
- The standalone preview uses fictional links and no account/provider/DB
  configuration. Its action destination explicitly says that no account changed.
- Ship the Web public images and API changes together. Updating only the API
  would leave the new image URLs unavailable. Existing received emails do not
  change. No database migration, dependency or provider setting was added.

## Validation

Node 24.20.0, npm 11.19.0. API integration tests use this worktree's new local
PostgreSQL 16 cluster on port **55446**, database `swaybound_test`. The normal
55437 port was already occupied; its listener and databases were not changed.
Private generated configuration remains ignored. Resend requests are intercepted
by the repository integration fixture; no real recipient received an email.

| Command | Result |
| --- | --- |
| `npm ci --cache .cache/npm --prefer-offline` | Passed, 561 packages; unchanged lockfile. Initial sandbox attempt lacked DNS; rerun with network access passed. |
| `npm run test --workspace @journalocracy/api -- mail-template.test.ts resend.test.ts mail.test.ts` | Initial focused run passed, 9 tests; HTML encryption coverage was subsequently expanded and included in the root test run. |
| `npm run lint --workspace @journalocracy/api` | Passed. |
| `npm run typecheck --workspace @journalocracy/api` | Passed. |
| `npm run db:migrate:test --workspace @journalocracy/api` | Passed, all 10 existing migrations applied to the new dedicated test database. |
| `npm run test:integration --workspace @journalocracy/api` | Passed, 10 files / 113 tests before the additional legacy-queue regression. |
| `npm run test:integration --workspace @journalocracy/api -- deployment-mail.test.ts` | Passed, all 4 tests including the added legacy-queue regression. One concurrent attempt collided with root-check Prisma generation; the successful final run was serialized. |
| `node apps/api/scripts/mail-browser-check.mjs` | Passed, 10 fictional browser scenarios; screenshots and `browser-observations.json` are alongside this record. |
| `node --check apps/api/scripts/preview-mail.mjs` and `node --check apps/api/scripts/mail-browser-check.mjs` | Passed. |
| `node .cache/check-mail-viewer.mjs` | Passed a disposable actual-viewer smoke: preview route, original action URL, Web image origin, 404 and foreign-Origin rejection. The temporary helper is not a repository dependency. |
| `SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter VITEST_MAX_WORKERS=2 npm run check` | Artwork checks, lint, type-check and unit tests passed: 7 local-services, 1,258 Web, 62 API and 81 Contracts tests. Overall command initially exited 1 because the Web production build hit the sandbox's Dart telemetry-file write restriction. |
| `SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter npm run build` | Passed outside that restriction: Web/shared Dart runtime, API and Contracts production builds. The existing Vite large-chunk advisory remains. |
| `git diff --check` | Passed. |

The successful production Web build contains both `/mail/*.png` files with the
same SHA-256 hashes as their tracked source files. API lint and type-check were
also rerun after adding the final legacy-queue regression.

The existing Dart package configuration was reused from the primary checkout
after confirming identical `apps/mobile/pubspec.lock` SHA-256
`7758bd0dd500422c4b642af15a09c11a0f5aacdad67bebed957c820f487155fb`.
Its relative workspace package paths resolve in this worktree; external package
paths use the installed cache. No Flutter source or tracked dependency metadata
was modified, and this is not a fresh Flutter dependency-install claim.

The database suite exercises the HTML button URL through real local signup,
verification, email change and password reset handlers and checks the outgoing
HTML/text payload. Existing malformed/expired/reused-link, request isolation,
obsolete queue and retry checks remain included. Encryption tests cover both
HTML-bearing and old text-only envelopes; asset hashes pin the requested art.

## Visual checks and limits

Chromium with installed Google Chrome: verification, email change and password
reset at 900, 390 and 320 px; verification with images blocked at 390 px.
All have no horizontal overflow, a visible primary action at least 44 px high,
and equal button/fallback URLs. Actual image decoding succeeds in normal cases.
The three variants, narrow layout and image-blocked screenshots were visually
inspected. Clicking preview buttons only verifies the fictional destination;
actual account behavior is established separately by the database tests.

These are browser HTML previews, not screenshots from Gmail, Outlook or Apple
Mail. Actual inbox rendering (including dark mode), external provider delivery
and post-deployment public-image availability remain unverified. This record
describes pre-publication validation; deployment and external delivery were not
performed.

## Local auth flow #79 follow-up

At PR #139's first head `a4f5632`, hosted CI #199 and Community acceptance #29
passed. [Local auth flow #79](https://github.com/UOA-CS734-S2-2026/project-implementation-journalocracy/actions/runs/37183002678)
passed its API integration step but failed in `auth-browser-check.mjs`: the
inbox locator still required `Verify your Swaybound email`, so it timed out
before clicking the renamed message. Project navigation was consequently skipped.

The follow-up changes five subject expectations in the auth and identity browser
scripts to match Wanderfold verification, email-change and recovery messages.
Assertions, wait conditions, authentication code and workflow configuration are
unchanged. The intentionally old subject in the legacy-outbox regression stays
unchanged so that it continues to exercise pre-template jobs.

Local verification used the same dedicated database and captured fictional mail:

```sh
PLAYWRIGHT_BROWSERS_PATH="$PWD/.cache/mail-browsers" \
AUTH_TEST_API_PORT=3136 AUTH_TEST_WEB_PORT=5236 AUTH_TEST_MAIL_PORT=8136 \
AUTH_EVIDENCE_DIRECTORY="$PWD/docs/evidence/2026-10-04-wanderfold-mail/ci-auth" \
node --env-file=.env.local apps/web/scripts/auth-browser-check.mjs

PLAYWRIGHT_BROWSERS_PATH="$PWD/.cache/mail-browsers" \
PROJECT_NAVIGATION_EVIDENCE_DIRECTORY="$PWD/.cache/mail-ci-navigation" \
npm run test:project-navigation --workspace @journalocracy/web
```

- Auth flow passed in Chromium and WebKit: registration, pre-verification denial,
  captured-mail verification, verified session, password recovery, old-session
  revocation, consumed reset token and retained confirmation; no browser errors.
  The generated observations are preserved in `ci-auth-results.json`.
- Project navigation passed in Chromium and WebKit. This suite uses its existing
  mocked transport; it does not establish live authentication.
- `node --check apps/web/scripts/auth-browser-check.mjs`,
  `node --check apps/web/scripts/identity-browser-check.mjs`, and
  `npm run lint --workspace @journalocracy/web` passed.
- Additional identity acceptance, invoked with
  `PLAYWRIGHT_BROWSERS_PATH="$PWD/.cache/mail-browsers" IDENTITY_EVIDENCE_DIRECTORY="$PWD/docs/evidence/2026-10-04-wanderfold-mail/ci-identity" node --env-file=.env.local apps/web/scripts/identity-browser-check.mjs`,
  initially timed out waiting for a sign-in response at journey line 163, after
  email-change verification had passed. A temporary diagnostic copy added
  request/status logging and failure-only form diagnostics without changing
  waits or assertions; both Chromium and WebKit completed every identity journey
  (`ci-identity-diagnostic-results.json`). The initial timeout did not reproduce,
  so its cause remains unconfirmed; this is not a claim that an intermittent
  identity-test issue was fixed. The diagnostic helper and extra screenshots
  remain ignored local artifacts.

The old failed run remains evidence for its original SHA; validation of the
follow-up requires the new commit's workflow run, not a rerun of #79.
