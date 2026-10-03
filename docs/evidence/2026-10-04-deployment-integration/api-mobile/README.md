# Deployment API and Mobile integration checks

Four scoped source/test files are ready for a separate compatibility/security commit. Only API configuration production code changed: reject duplicate TLS sslmode parameters and .localhost public auth origins. The original endpoint, mail outbox and static-serving port was retained.

Focused results: 8 API unit tests; 27 Flutter endpoint/transport/protocol/runtime tests; 4 additional endpoint tests compiled with a fictional HTTPS build origin. All passed. The static test exercises every valid current Router branch for GET and HEAD and verifies that API/asset/path misses do not receive the SPA document.

`tls-before.json` and `tls-after.json` capture the same local reproducer before/after. It uses only the configuration reader and installed PostgreSQL connection parser; it opens no connection. `verification.json` records exact commands and source hashes. `closed-capability-audit.json` proves the runtime registries and immutable Mobile protocol tail equal core e3f6682. Source assertions and actual tests preserve new themes, component versions, mountain background versions and canonical hashes.

The mail adapter was read-reviewed: encrypted payloads, per-job idempotency, bounded retry, stale-lease guards, obsolete-link checks and purge behavior remain intact. Its fake-provider PostgreSQL integration test is assigned to Root's unified integration run, avoiding duplicate concurrent database work. The focused unit suite checks encryption and provider retry classification, not real delivery.

This is local software evidence. No external hosted endpoint, provider mail recipient, Docker execution, native-device journey or production rollout was verified here. Root owns final source/client generation and full suite results.
