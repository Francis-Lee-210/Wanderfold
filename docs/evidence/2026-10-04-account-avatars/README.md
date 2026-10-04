# Account avatars — local implementation evidence

Issue: [#128](https://github.com/UOA-CS734-S2-2026/project-implementation-journalocracy/issues/128).
Implementation base: latest fetched `main` at `aeb7713`; continued the unmerged
`feat/128-web-scene-avatars` branch. The original artwork phase was created from
`44d3d2c`; its provenance remains in `art/wanderfold-avatars/`.

## Result

Account Settings offers all 31 chapter portraits and the current Mobile App icon
(default), grouped by chapter, with a preview, explicit Save, Cancel and return
to default. Portraits are circular beside account names and community/publication
bylines. The server persists the selection; reload and fresh login retrieve it.
Other tabs refresh through the existing session channel. Author-profile text
being edited survives an avatar update.

Existing `User.image` stores an allowlisted relative path, with null representing
the App icon. Missing or legacy values fall back to that icon. The API does not
accept uploaded files, remote URLs or client-selected account IDs. Public views
project the current image without private account IDs/email. Ranking cursors keep
their captured order while reading current portraits. Public publication browse
and version reads use `?avatars=1` for Web; the exact Mobile/public-play author
shape and play grants remain unchanged without that option.

The Web uses 32 opaque 256 × 256 WebP files (556 KiB total). Original 1254 × 1254
PNGs, prompts and reference hashes remain available in the artwork directory.
`web-exports.json` records the source/output hashes and encoder invocation.

## Validation

All final commands completed successfully. Repository and database suites ran sequentially.

- `npm run check` — passed: artwork/audio checks, lint, typechecks, 7 local-service
  tests, 1,279 Web tests, 55 API unit tests, 83 contract tests, shared Dart desktop
  runtime compilation and production Web/API/contracts builds.
- `BETTER_AUTH_URL=http://127.0.0.1:3000 WEB_ORIGIN=http://127.0.0.1:5173 PORT=3000 npm run test:integration --workspace @journalocracy/api`
  — passed: all 116 tests in 10 files. Avatar checks cover all allowlisted
  selections, persistence, default/legacy values, origin/session/ownership checks,
  public bylines, old ranking cursors and unchanged Mobile protocol responses.
- `git diff --check` and per-file `git diff --no-index --check /dev/null <new-text-file>`
  — passed, including 53 new text files.
- `python3 art/wanderfold-avatars/verify.py` — passed: 31 unique opaque square
  images, all provenance hashes, all 28 stage areas and matching preview metadata.
- `node scripts/build-account-avatars.mjs --check` — passed: all 32 runtime exports
  match the recorded sources and checksums.
- `npm run db:migrate:test --workspace @journalocracy/api` — passed: latest main's
  migrations applied only to the dedicated loopback `swaybound_test` database.
- `SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter bash scripts/flutter-tool.sh pub get --offline --enforce-lockfile`
  — passed: restored this worktree's existing locked dependencies for the Web
  desktop runtime build, without a lockfile change.
- `node apps/web/scripts/account-avatar-browser-check.mjs` — passed against the
  real local API/PostgreSQL in installed Chrome 154.0.8037.93. See
  [browser-results.json](browser-results.json). The script removed its fictional
  user and post after checking all scenarios.

The first browser pass exposed a fieldset overflow that covered the Save control.
The final picker has a separate scrolling container and a fixed header/footer;
mobile action buttons occupy their own row. Final screenshots were inspected.
An early parallel test run raced Prisma source generation; final repository and
integration commands run sequentially. The standard database fixtures also
require the standard API Host/Origin (3000/5173), independently of the preview's
3013/5183 listeners.

## Browser scenarios

1. Load all 32 images, filter Chapter 5-4 (10 scenes plus default), preview and
   cancel without a server change; restore focus to Change avatar.
2. Save Tekapo Stars and observe the header, existing forum post and author
   portrait in three tabs; retain an unsaved biography.
3. Reload, reopen with the saved choice selected, dismiss with Escape, then sign
   out/in with a fresh cookie session and read the same persisted choice.
4. At 390 × 844, verify no horizontal overflow, circular crops, reachable Save
   controls, and restore the App icon with null stored in the database.

Screenshots use a disposable fictional identity, not a real user account:

- [Desktop selector](desktop-picker.png)
- [Chapter 5-4 selector](desktop-chapter54.png)
- [Saved account and navbar](desktop-account.png)
- [Existing forum byline](desktop-community.png)
- [Mobile account](mobile-account.png)
- [Mobile selector](mobile-picker.png)

## Boundaries

These are local implementation and Chrome desktop/responsive checks. Deployment,
Safari/Firefox and physical-device acceptance are unverified. No Mobile source,
database schema, gameplay behaviour or dependency version changed. Original art
is AI-generated with repository-owned style/costume references; the user selected
these 31 images for this implementation.


## PR preparation: latest-main integration

Feature commit: `5fff712`. Main `551ba97` (the Wanderfold email-template update,
PR #139) was merged without conflicts as `6a06658`. The PR diff remains the
avatar feature; no mail-template changes are attributed to this branch.

After the merge, the exact commands below completed successfully:

- `npm run check` — passed: artwork/audio checks, lint, typechecks, 7 local-service
  tests, 1,279 Web tests, 62 API unit tests, 83 contract tests, compiled desktop
  runtime and all production builds.
- `BETTER_AUTH_URL=http://127.0.0.1:3000 WEB_ORIGIN=http://127.0.0.1:5173 PORT=3000 npm run test:integration --workspace @journalocracy/api`
  — passed: 117 tests. This rerun includes current main's email-template
  integration as well as avatar persistence, permissions and public projections.
- `git diff --check origin/main...HEAD` and `git diff --cached --check` — passed.

The retained Chrome screenshots and browser results cover the feature before
this conflict-free integration. Avatar source and runtime exports were unchanged
by the merge. This follow-up is documentation only. Required hosted checks and
independent team review are separate from these local results.
