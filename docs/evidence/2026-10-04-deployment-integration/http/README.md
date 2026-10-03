# Deployment integration HTTP verification

These checks exercise the compiled API from `f28626fd3cd78dc3749aad1007cf008981237e5f` with the dedicated `127.0.0.1:55438/swaybound_test` database. Mail remains in temporary local capture directories. All actors are fictional, each script removes its own accounts, and no existing API listener is restarted.

The saved results distinguish real HTTP requests and database persistence from synthetic completion receipts. They do not establish phone gameplay, human moderation, a deployed service, domain configuration, or delivery through an external mail provider.

## Reproduction and output handling

The invocation used Node 24.20.0 through the repository wrapper, privately loading the primary checkout's `.env.local` with Node's `--env-file` option. The private file and its values are not copied into this evidence directory. The orchestrator ran these existing scripts in order:

1. `docs/evidence/2026-10-04-worktree-integration/http/isolated-author-http-runner.mjs`, copied byte-for-byte to `/private/tmp/deployment-http-verification/isolated-author-http-runner.mjs`, on port 3013. Its two children are `http-smoke.mjs` and `playtest-http-smoke.mjs`.
2. `apps/api/scripts/publication-http-smoke.mjs` with `SWAYBOUND_PUBLICATION_SMOKE_PORT=3011`.
3. After a deliberate 61-second authentication window, `apps/api/scripts/public-play-http-smoke.mjs` on its existing fixed port 3002.
4. After another deliberate 61-second authentication window, `apps/api/scripts/theme-chain-http-smoke.mjs` with `SWAYBOUND_THEME_CHAIN_HTTP_PORT=3012` and `SWAYBOUND_THEME_CHAIN_EVIDENCE_PATH` pointing to `../theme-http-results.json` in this deployment evidence directory.

Every process inherited explicit `NODE_ENV=development`, `HOST=127.0.0.1`, `MAIL_TRANSPORT=capture`, and empty `TRUST_PROXY_CIDRS`. The orchestrator validates the dedicated database host, port, and name. No rate limit or persistent rate counter was changed. Raw stdout and stderr stayed in `/private/tmp/deployment-http-verification`; the committed JSON contains the scripts' structured results. Request-path UUIDs are replaced with `:id`; request bodies, verification query strings, cookies, PIN values, and bearer tokens are excluded.

The author runner, publication script, and public-play script write stdout only, so none needed an output-path edit. Theme-chain uses its existing supported evidence-path override. Historical evidence was backed up and hashed before execution.

`commands-and-results.json` records the exact executed child commands, timestamps, exit codes, output hashes, and waits. `source-fingerprints.json` identifies all 257 API/shared-contract source and compiled inputs and the fixture/wrapper scripts. `preservation-and-summary.json` records the final comparison with those inputs and six protected historical evidence files. `public-evidence-scan.json` records checks for private environment values and credential-shaped output.

## Result

All five structured reports passed. Publication, public-play, and theme-chain recorded 30, 33, and 74 requests respectively (137 total); the author and temporary-playtest summaries retain their existing assertion results without adding a request tracer. The expected access and conflict rejections are part of those passing checks. No HTTP 429 occurred. Both explicit 61-second waits completed, and theme-chain needed no additional authentication or resolve wait. All 257 source/compiled fingerprints and all six historical evidence hashes matched after execution. All four disposable listeners were closed.

## Assertions retained

- Draft creation, revision-2 save and reload, and stale-save rejection.
- Independent PIN/QR grants, fixed snapshot hashes after draft edits, result idempotency, hash-mismatch rejection, and revocation.
- Separate fictional author and reviewer roles, self-review rejection, two published versions, old-version equality, independent author hiding and moderator blocking, and report resolution.
- Public grant authorization, concurrent result retries, receipt ownership, closed access after hiding/blocking, and already-issued receipt behavior.
- Cave, alpine storm with `mountain-modules-v1`, and volcanic round-door maps each complete Saved Version, QR/PIN, approval, public version, draft-edit immutability, and owner-result checks. Temporary and public completion reports remain explicitly synthetic.
