# HTTP retirement acceptance

This harness uses actual loopback HTTP and the dedicated `127.0.0.1:55438/swaybound_test` database. It creates three synthetic accounts, captures mail locally, and cleans up only those accounts and their owned data. It must run alone: integration tests with future clocks can expire another test's PIN allocations.

## Reproduce

From the repository root after the parent releases the database slot:

```sh
bash scripts/node-tool.sh npm run build --workspace @journalocracy/api
SWAYBOUND_TEST_ENV_FILE='/Users/LITC/Documents/COMPSCI 734/3-Assignment/project-implementation-journalocracy/.env.local' bash scripts/node-tool.sh node docs/evidence/2026-10-04-universal-components/checks/db-runner.mjs node docs/evidence/2026-10-04-web-paper-retirement/http/acceptance.mjs > docs/evidence/2026-10-04-web-paper-retirement/http/run.log 2>&1
```

The private environment file supplies `TEST_DATABASE_URL`; its values are never printed. The harness repeats the guard, including the exact test port. It opens its own loopback API listener on port 3019 (override with `SWAYBOUND_RETIREMENT_HTTP_PORT` if needed), not the application database or an existing API process. `results.json` records only scene names, synthetic fixed-document hashes, booleans, counts and HTTP statuses. No account IDs, email addresses, PINs, tokens, cookies or result grants are recorded. The real API throttles remain enabled; bounded waits are recorded.

## Coverage

- All eight supported scenes reuse `packages/contracts/fixtures/v2/theme-universal-components.json`, including the nine universal components.
- Every scene saves a named version, creates a temporary session, resolves independent QR-link/PIN grants, posts synthetic completion reports, and reads owner receipts.
- Each fixed version is submitted and approved by a synthetic moderator, opened publicly, and receives an idempotent synthetic public completion receipt.
- Later draft edits must leave the named version, PIN snapshot, public version and original hashes unchanged.
- Default APIs also execute the complete flow for Paper V1 and Paper V2.
- Mixed supported/Paper V2/Paper V1/supported histories verify filtering against each concrete saved version/session/publication. Draft pages must contain 3/3/2 supported rows; a named-version page size of one must skip the intervening Paper versions. Default lists and direct Paper hashes remain readable.

## Recorded result

Passed on 2026-10-04, 06:23:47–06:25:02 UTC, against the guarded test instance. API build and the HTTP command above both exited 0. The completed run is recorded in [results.json](./results.json), with the redacted console transcript in [run.log](./run.log) and build output in [build.log](./build.log).

- Eight supported Scenes and Paper V1/V2 completed every per-document check.
- Thirty synthetic completion receipts were created (twenty temporary, ten public); exact retries returned the existing receipts.
- Named versions, QR/PIN snapshots and fixed public versions retained their canonical hashes after later draft edits.
- The mixed history retained all four versions by default and returned only its two supported versions with the optional Web filter. Supported draft pages contained 3/3/2 rows. Direct Paper versions remained readable with matching hashes.
- The run made 295 requests: 181 HTTP 200, 89 HTTP 201, three verification redirects, twenty expected cross-owner HTTP 404 responses, and two HTTP 429 responses followed by successful bounded retries. The real throttle required 67 seconds of waiting.
- All three synthetic accounts and their owned data were removed by the scoped cleanup; the post-cleanup account count was zero. The listener and temporary mail directory were closed/removed.

The initial guard refused the stale port 55437 from earlier task context before any connection or mutation. After the parent independently verified the dedicated test instance at port 55438, the exact-port guard and this command were updated. [guard-refused-stale-port.log](./guard-refused-stale-port.log) preserves that refusal.

An earlier guarded run passed six Scenes, then hit a 15-second fetch timeout during Alpine Storm; its cleanup succeeded. Its route was not captured, so the cause remains unconfirmed. [first-run-results.json](./first-run-results.json) and [first-run.log](./first-run.log) preserve the failure. The final harness adds redacted failure-route diagnostics and a 30-second request budget. No API behavior was changed for the retry.

`preflight.json` records the earlier syntax/fixture-only preparation and deliberately still states that it did not connect to the database. It is not the HTTP result.

## Limits

Completion reports and moderator decisions are protocol fixtures. These checks do not demonstrate a physical QR-camera scan, native-device rendering/gameplay, physical sensor input, human moderation, deployment, or external database behavior. Browser acceptance and the parent-owned full test suites are separate evidence.
