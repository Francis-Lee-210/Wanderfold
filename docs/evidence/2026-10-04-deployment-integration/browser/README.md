# Production-bundle browser check

Both Chromium and WebKit passed the unchanged `apps/web/scripts/deployment-browser-check.mjs` against the current compiled Web/API/Dart artifacts. The run completed from `2026-10-03T12:38:11.427Z` to `2026-10-03T12:38:17.599Z`. [results.json](results.json) contains the original harness results; [browser-check.txt](browser-check.txt) records its successful output.

## Verified behavior

- Production account screens omit the Local inbox link and show the normal mail-expiry guidance. Account settings and My stages remain navigable.
- Each synthetic author creates a real test-database draft, imports the historical V2 fixture, explicitly saves revision 2, reloads `/projects/<id>` through Fastify's SPA route, and opens the playable Dart runtime.
- All recorded browser API requests use `http://127.0.0.1:3039`. The observer blocks external requests; neither engine attempted any. No page errors occurred.
- Both engines fetched `/assets/desktop-runtime-019e217dc9b2f5eb.js` with HTTP 200 and `Cache-Control: public, max-age=31536000, immutable`. Each 219,270-byte response has SHA-256 `019e217dc9b2f5eb8e4863b163ba9cab213d216f4e6fe32379770f2341befdb1`, matching both the content-hashed filename and the compiled source runtime.
- The existing runtime-ready assertion requires a live attempt status, nontransparent rendered canvas pixels and no runtime error. A modal shell alone does not pass.
- The 26 source/build fingerprints recorded before and after the run are identical and were checked again while archiving. No production source or repository harness correction was needed.

## Screenshots and private trace retention

Six formal screenshots were visually inspected: account, editor and playtest for each engine. Account fields and production guidance are readable; the editor visibly shows revision 2 and the imported terrain; both playtest images contain the actual traveller, terrain, rail and visible controls. The extra `*-last-state.png` captures the final editor state before browser closure. The raw traces were moved outside the repository to `/private/tmp/deployment-api-mobile-integration/browser-run/private-auth-traces/`; they contain synthetic credentials and session headers and must not be committed. Their network audit found 21 HTTP 200 responses, one 201 creation response and one expected signed-out 401 per engine, with no 429 responses.

[observations.json](observations.json) records the safe request paths, exact source and response hashes, errors, network boundary and database host/port/name. It omits database credentials and browser request bodies/headers. All six formal screenshots were checked directly for readable layout; the sign-in images were captured before credentials were filled. Public evidence contains no request headers, bodies or raw auth traces.

## Reproduce and boundary

[commands.txt](commands.txt) contains the exact executed command. The private environment is loaded with Node `--env-file`; the harness overrides it with `NODE_ENV=test`, captured mail, random test auth/PIN keys and the dedicated `127.0.0.1:55438/swaybound_test` database. Existing installed browsers came from `/Users/LITC/Library/Caches/ms-playwright`; the suggested primary `.cache/playwright` directory did not exist, and nothing was installed.

The exact observation wrapper is retained with the private traces as `observe-deployment.executed.mjs`. It imported the unchanged repository harness, recorded traces, blocked external browser requests and hashed the actually fetched runtime; it did not intercept API responses or modify application state. To repeat the public application check without recording credentials, use the same environment options from commands.txt and run `apps/web/scripts/deployment-browser-check.mjs` directly instead of the temporary observer path.

The initial observer bootstrap failed before starting the API or browsers because its source-hash list named a nonexistent `DesktopPlaytest.tsx`; the wrapper was corrected to the actual `index.tsx`. That original setup error is retained in [observer-setup-failure.txt](observer-setup-failure.txt). It was not an application or selector failure. The full browser run then passed once, without any 429 response or retry and without changing auth rate limits.

This proves a real production Web bundle served locally by Fastify, database persistence, routing and compiled desktop rendering. The harness uses captured mail and deletes only its two synthetic authors before closing the local server. It does not verify public HTTPS hosting, real mail delivery, phone gameplay, QR/PIN network access, or a Docker image.
