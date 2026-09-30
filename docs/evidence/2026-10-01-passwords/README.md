# Password confirmation and policy evidence

Issue [#67](https://github.com/UOA-CS734-S2-2026/project-implementation-journalocracy/issues/67),
W01 in the [follow-up plan](../../WEB_AUTHORING_PLAN.md). Source branch:
`feat/67-password-validation`, based on `11fad8704dd3e5e54dcaf90151f094e5f2753599`.
Recorded 1 October 2026 on macOS with Node 24.20.0/npm 11.19.0 and the installed
Flutter 3.47.2/Dart 3.13.2 SDK for the shared browser build.

## Results

- `npm run check`: passed art checks, lint, all workspace typechecks, 222 Web,
  8 API and 47 Contracts tests, shared Dart bridge compilation and Web/API builds.
- `PORT=3000 BETTER_AUTH_URL=http://127.0.0.1:3000 npm run test:integration
  --workspace @journalocracy/api`: 57/57 tests passed in four files, against
  the separate loopback PostgreSQL `swaybound_test` database on port 55438.
  Fastify injection uses the team source, not the prototype API listener.
- Auth integration covers invalid requirements including non-ASCII substitutes,
  valid eight-character passwords, allowed special characters, an existing
  seven-character password login, and reset failures preserving the token,
  password hash and sessions. A valid reset revokes prior sessions.
- `node apps/web/scripts/password-browser-check.mjs`: Chromium and automated
  WebKit pass confirmation, four live rules, independent visibility, existing
  login attributes and 390-pixel recovery layout. UI responses are isolated
  signed-out/accepted fixtures; these images do not prove email receipt or
  database account creation. Those server behaviors have separate integration
  evidence above.
- `git diff --check`: passed. The production Web bundle retains the existing
  chunk-size advisory.

All npm commands used `bash scripts/node-tool.sh` with `SWAYBOUND_NODE_BIN`
pointing to the already installed pinned runtime. Full build also supplied
`SWAYBOUND_FLUTTER_SDK`; no dependency, schema or native build was introduced.
The first parent lint attempt found an unused test fixture label, fixed before
the complete passing run. An initial browser script expected obsolete checkbox
controls; it was corrected to the final buttons and rerun.

## UI images

Only synthetic, disposable `swaybound.test` data appears in these screenshots.

![Chromium confirmation feedback](chromium-confirmation.png)
![WebKit confirmation feedback](webkit-confirmation.png)
![WebKit recovery on a narrow viewport](webkit-reset-mobile.png)

W02 external mail is explicitly deferred by the owner. Automated WebKit is not
physical-device Safari. Non-author team approval, required GitHub checks and
merge remain separate from these local results.
