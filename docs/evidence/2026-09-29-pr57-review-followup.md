# PR #57 review follow-up

## Account-neutral mail replies

Better Auth answers a known, an unknown and an already-registered address with the same accepted reply, and it writes mail only for the address that needs a message. Confirming the local capture inside that reply therefore reported account existence: `request-password-reset` returned `503 MAIL_CAPTURE_UNAVAILABLE` for a known address while an unknown address returned `200`, and a first registration returned `503` while a repeat registration returned the neutral `200`.

Sign-up, verification resend and password-reset now keep the accepted reply that Better Auth already returns for that address, whatever the capture outcome was. The request still awaits and verifies only its own capture operations inside its own async context, and a verified failure is reported where it is not account-specific: a structured `MAIL_CAPTURE_UNAVAILABLE` request log entry and `GET /api/v1/ready`, which answers `503 {"status":"mail_unavailable"}` while capture is broken and returns to `ready` after the next successful send.

Mail capture responses await and inspect only operations created inside that request's async context, so a concurrent send failure cannot make an unrelated successful send return an error. Health follows the newest completed send outcome, so a successful retry clears the failed state without hiding a failure from its own request. The signup confirmation uses account-neutral conditional wording, retains sign-in and resend actions, and no longer promises that a verification message is available, because an accepted request may have captured none.

## Verification

Run by this implementation on the pinned Node 24.20.0 / npm 11.19.0 toolchain against the isolated `swaybound_test` database on `127.0.0.1:55439`:

- Before the fix, the new regression reproduced the report for `request-password-reset`: `AssertionError: expected { known: 503, unknown: 200 } to deeply equal { known: 200, unknown: 200 }`.
- `npm run db:migrate:test --workspace @journalocracy/api`: no pending migrations.
- `npm run test:integration --workspace @journalocracy/api -- test/integration/auth-drafts.test.ts`: passed, 12 tests. The new cases assert, while capture writes fail and again after the directory is repaired, that recovery and resend return the same status and the same body for a known and an unknown address, that a first and a repeat registration both return the accepted `200` with no `MAIL_CAPTURE_UNAVAILABLE` error, that the failed write leaves `mail.healthy` false with `/api/v1/ready` answering `503 {"status":"mail_unavailable"}`, and that a repaired directory captures the message and returns readiness to `ready`.
- `npm run test --workspace @journalocracy/api -- --run test/mail.test.ts`: passed, including concurrent independent sends and an unavailable-directory failure followed by a repaired-directory retry.
- `npm run test --workspace @journalocracy/web -- --run src/account/AuthGate.test.tsx`: passed, 8 tests, including a duplicate-registration-shaped generic response that no longer claims a message is available.

Run by the reviewer's session over this same tree (`/private/tmp/pr57-full-check.log`, `/private/tmp/pr57-fixed-integration.log`):

- Full `npm run check`: Web 187, API 8, contracts 45, lint, typecheck and production builds passed.
- Full real PostgreSQL integration suite: 45/45 passed.

The real auth browser script passed in Chromium and WebKit against an isolated PostgreSQL database: registration, local mail, verification, session and password recovery. Screenshots are in [the issue 48 evidence directory](2026-09-29-issue48/). These use synthetic test accounts.
