# API Paper list-filter checks

## Scope

The optional query `excludeAssetPack=paper-theatre-v1` filters Web lists before pagination/counts. Schema V1 is implicit Paper. Calls without the query retain Paper access and existing document identity. No schema, migration, contract, or stored document changes were made.

Routes covered:

- Drafts, Saved Versions, and draft playtest-session lists.
- Public browse (including author/picker queries), public version history, own publications, submission history, publication events, and rankings.
- Moderator submission, blocked-publication, and map-report queues; reporter map-report history.
- Owner public play-result and version-specific player-review lists.
- Forum post lists and direct post/mine reads redact only fixed Paper attachments; discussion text and comments remain. Community content-report queues exclude Paper player-review targets and retain forum reports.

Filters use each saved document/snapshot. Browse/rankings use the current approved version; own/blocked cards use the latest submission; reports/history use their fixed version. Ranking cursors are bound to the optional filter and require refreshing after a filter change. Unsupported or repeated query values return `INVALID_QUERY`.

## Commands and results

Working directory: repository root, `feat/137-retire-web-paper-theatre` worktree.

```sh
bash scripts/node-tool.sh npm run test --workspace @journalocracy/api -- test/web-paper-list-filter.test.ts test/community-input.test.ts
```

Passed: 2 files, 25 tests. The new pure tests cover strict query validation, default compatibility, immutable selection, pre-page filtering, ranking cursor binding, and attachment redaction.

```sh
bash scripts/node-tool.sh npm run lint --workspace @journalocracy/api
bash scripts/node-tool.sh npm run typecheck --workspace @journalocracy/api
git diff --check -- apps/api
```

All exited 0. An initial typecheck caught a test-only assertion on an inferred indexed DTO property; the assertion was changed to an object matcher and the typecheck rerun passed. No source diagnostic remained.

```sh
SWAYBOUND_TEST_ENV_FILE='/Users/LITC/Documents/COMPSCI 734/3-Assignment/project-implementation-journalocracy/.env.local' bash scripts/node-tool.sh node docs/evidence/2026-10-04-universal-components/checks/db-runner.mjs npm run test:integration --workspace @journalocracy/api -- test/integration/web-paper-retirement.test.ts > docs/evidence/2026-10-04-web-paper-retirement/checks/api-integration-first.log 2>&1
```

Passed: 1 file, 5 tests, 2.27 seconds; exit 0. The parent coordinated exclusive use of the dedicated loopback test database. Fixture cleanup is scoped to the synthetic users and captured ranking snapshots. No local environment values or authentication credentials are included in the log.

Integration coverage includes mixed V1/V2 draft pagination; Saved Versions and playtest snapshots after theme switches; unchanged V1 restore hash and Paper PIN resolution; latest-submission versus current-approved selection; moderator visibility without a Paper exception; actual latest-submission SQL pagination (20 + 1 supported rows); fixed review/report filtering; forum text and reply preservation; invalid query values.

The PostgreSQL driver emitted an existing-style concurrent-query deprecation warning; tests completed successfully. This record proves API behavior in the local test database. Parent-owned full checks, Web acceptance, deployment, and physical-device acceptance are separate evidence.
