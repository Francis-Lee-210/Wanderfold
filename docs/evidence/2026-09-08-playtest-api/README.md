# Local playtest API evidence

This milestone follows account/workshop commit `05377be`. Source, additive migration and evidence are committed together. Only local services were used; no remote operation, public endpoint, deployment, external email or physical-device install occurred.

## Verified state

- Applied `20260908011036_playtests` to both the local `swaybound` and dedicated `swaybound_test` PostgreSQL databases. The migration wraps its additive schema and constraints in a transaction.
- Full root `npm run check` passed: **44 Web tests, 6 API unit/health tests and 22 contract tests**, generated V2 artifact checks, lint/types and production builds.
- Dedicated real database integration suite: **21 passed** (10 existing auth/draft cases and 11 playtest cases). Playtest cases cover immutable content after later saves, expected-revision races, incomplete/unsupported/archive rejection, idempotent/concurrent creation, map-specific replacement, owner isolation, PIN collision rollback/reuse, independent grants, duplicate reports, report mutation/hash/source mismatch, expiry/revocation, persistent IP limits, longer guess windows and concurrent capacity bounds.
- Direct PostgreSQL UPDATE attempts on an immutable snapshot and accepted result were rejected; their data remained unchanged. Failed PIN reallocation preserved the old valid session. Concurrent capacities admitted exactly 8 owner sessions, 32 grants per session and 128 reports, rejecting the excess request.
- The final compiled API was deliberately restarted after confirming its existing listener, then exercised over real loopback HTTP. `http-smoke.json` is its sanitized result; no raw token, PIN, cookie or database secret is included.

## Actual HTTP journey

`apps/api/scripts/playtest-http-smoke.mjs` created its own disposable fictional author, followed the captured local verification link, signed in, saved the real browser-authored map, and created an immutable snapshot. It then saved a newer draft, resolved the original snapshot via PIN and QR token into two independent grants, submitted a **synthetic protocol fixture**, retried it, checked a mismatched report, inspected the owner's exact-version result, revoked the session and verified later resolve/result access failed. It deleted only its own account/maps/mail afterward.

Observed snapshot hash: `552993f42d1f8c4a9c5375687911956dc178a2883eaab41f1786a407b2859645`. The snapshot stayed at revision 1 while the draft reached revision 2. Two grants resolved the same content. Exactly one accepted report remained after 201 creation and 200 idempotent retry; mismatch returned 409, and revoked access returned 404.

## Limits of this evidence

These are API/protocol and database observations, not a new simulator gameplay run. The smoke report is explicitly tagged synthetic. QR URL validation is tested, but QR image encoding/decoding and native deep-link handling are not yet connected. Web playtest UI and mobile download/result queues remain to implement. No native sensor, production artwork, full campaign, Android emulator or end-to-end networked completion gate is claimed satisfied by these checks.

- Clean staged-source checkout `/tmp/swaybound-playtests-clean.2layb00d`: offline npm ci installed 510 packages; full `npm run check` passed (44 Web, 6 API unit/health, 22 contracts tests plus generated checks, lint/types/builds). The same clean source passed all 21 real PostgreSQL integration tests using private environment values only in the test process. No private file, generated client or signing edit was copied as source. The existing optional fsevents install-script notice remained unapproved.
