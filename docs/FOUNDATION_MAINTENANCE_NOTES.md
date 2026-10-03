# Foundation Maintenance Notes

[Foundation PR Overview](./FOUNDATION_PR_OVERVIEW.md) · [Chinese overview reference](./FOUNDATION_PR_OVERVIEW_ZH.md) · [Contribution Guidelines](../CONTRIBUTING.md)

This is a concise, living reference for Foundation toolchain, dependency, workspace, lockfile, and generated-metadata changes. The [Contribution Guidelines](../CONTRIBUTING.md) remain authoritative for team governance, Git, pull requests, reviews, and merging.

- **MUST:** required to preserve reproducibility, security, or package boundaries.
- **SHOULD:** the normal safe practice; explain justified exceptions in the related issue or pull request.

## Version Baseline

| Tool | Foundation baseline | Canonical locations |
|---|---:|---|
| Node.js | `24.20.0` | [`.nvmrc`](../.nvmrc), root `engines`, README |
| npm | `11.19.0` | Root `packageManager`, `engines`, CI, README |
| Flutter | `3.47.2` stable | CI and README |
| Dart | `3.13.2` baseline | Flutter SDK and Mobile `environment.sdk` |

| Key package | Manifest declaration | Current resolution |
|---|---:|---:|
| React / React DOM | `^19.2.8` | `19.2.8` |
| React Router (Web) | `8.4.0` | `8.4.0` |
| Vite | `^8.2.2` | `8.2.2` |
| TypeScript | `6.0.2` | `6.0.2` |
| Fastify | `5.12.5` | `5.12.5` |
| ESLint | Web `^10.9.0`; API `10.9.1` | `10.9.1` |
| Vitest | `4.1.11` | `4.1.11` |

The manifests and lockfiles are the source of truth. A caret declaration such as `^19.2.8` permits compatible updates, so `npm install` can change the resolved lockfile version without changing that manifest line. Dart `^3.13.2` is also a compatibility constraint; `pubspec.lock` locks Dart packages but does not independently pin Flutter.

Issue #107 adds React Router only to the Web runtime dependencies. Version 8.4.0
requires Node >=22.22.0 and React/React DOM >=19.2.7, satisfied by this baseline.
Its two new transitive packages are `@remix-run/route-pattern` and `cookie-es`;
existing package resolutions and install-script policy are unchanged. See the
[migration evidence](evidence/2026-10-03-react-router/README.md) for clean-snapshot
validation and the separately identified pre-existing audit findings.

## Dependency security update (Issue #113)

Fastify is pinned to `5.12.5`. The npm-generated lockfile also updates all
`fast-uri` 3.x copies to `3.1.8`, its 4.x copy to `4.2.1`, `undici` to `8.11.2`
and `brace-expansion` to `5.0.12`. These are targeted compatible updates within
existing major-version constraints; no other package versions, overrides,
Node/npm pins or install-script approvals change.

Although Web declares jsdom for tests, Better Auth's optional Vitest/jsdom peer
chain also reaches undici in the production dependency graph. Verify both the
full and production-only audits instead of assuming `--omit=dev` removes it.
See the [security-fix evidence](evidence/2026-10-03-dependency-security/README.md)
for exact source baselines, clean-install/build results, real database/browser
regressions and compatibility with the separate React Router migration.
Both branches were subsequently synchronized with main `29b2f2e` and revalidated;
see the [main-sync evidence](evidence/2026-10-03-main-sync/README.md).

## Change Safeguards

### MUST

- Use Node `24.20.0` and npm `11.19.0` before changing npm dependencies or regenerating the root lockfile.
- Install a dependency into the workspace that actually uses it.
- Review and commit the affected `package.json` and root `package-lock.json` together.
- Let npm generate `package-lock.json`; never hand-edit, blindly delete, or casually regenerate it.
- Keep `apps/mobile` outside the npm workspace list.
- Review install scripts individually; never enable a dangerous global allow-all option.
- Review and commit `pubspec.yaml` and `pubspec.lock` together after Flutter dependency changes.
- Let Flutter tooling maintain `.metadata`; never edit it manually.
- Run the complete relevant validation before requesting review.

### SHOULD

- Keep dependency and toolchain upgrades in a focused pull request where practical.
- Avoid unrelated upgrades in a feature pull request.
- Explain why a dependency is needed and its compatibility or security impact.
- Review transitive lockfile changes, not only direct manifest changes.
- Prefer a targeted package update over a broad upgrade command.

## npm Workspaces and Lockfile

The root npm dependency graph covers only:

```text
@journalocracy/web       → apps/web
@journalocracy/api       → apps/api
@journalocracy/contracts → packages/contracts
```

Run dependency commands from the repository root and target the owner:

```bash
# Runtime dependencies
npm install --workspace @journalocracy/web <package-name>
npm install --workspace @journalocracy/api <package-name>

# Development dependencies
npm install --workspace @journalocracy/web --save-dev <package-name>
npm install --workspace @journalocracy/api --save-dev <package-name>
npm install --workspace @journalocracy/contracts --save-dev <package-name>
```

Only add a root dependency when root-level tooling directly uses it. Use `--save-exact` only when an exact declaration is intentional; do not silently switch between exact versions and ranges.

`package.json` records human-maintained dependency intent, scripts, engines, and workspace membership. The npm-generated `package-lock.json` records the complete resolved graph for all three workspaces.

- Do not delete and regenerate the lockfile merely to hide a conflict.
- Resolve a conflict by understanding both manifest changes, using the required npm version, regenerating only when necessary, and rerunning all checks.
- Use `npm ci` to verify the committed graph; it does not update the lockfile and fails when the manifest and lockfile disagree.
- Use targeted `npm install --workspace ...` only for an intentional graph change.

Review both files together:

```bash
git diff -- package.json package-lock.json
git diff -- apps/web/package.json package-lock.json
git diff -- apps/api/package.json package-lock.json
git diff -- packages/contracts/package.json package-lock.json
```

## Install-script Safety

The root `allowScripts` currently approves only `esbuild@0.28.2`. Approval grants code-execution permission; a warning alone is not a reason to approve a package.

```bash
npm install-scripts ls
```

For any new request, confirm which direct dependency introduced it, inspect the expected package/version and official install-script purpose, approve only the reviewed package if necessary, review the manifest/lockfile diff, and rerun `npm ci` plus `npm run check`. Optional platform packages such as `fsevents` may produce macOS notices; never use an allow-all option just to remove a notice.

## Flutter and Dart

Flutter Mobile is separate from npm. Run Pub commands in `apps/mobile`:

```bash
cd apps/mobile
flutter pub add <package-name>
flutter pub add --dev <package-name>
```

After a change, review `pubspec.yaml` with `pubspec.lock`, keep the application lockfile committed, and run `flutter pub get`, `flutter analyze`, and `flutter test`. Avoid `flutter pub upgrade` unless a broad upgrade is the explicit task. Do not hand-edit `.metadata`.

## Coordinated Version Updates

| Change | Locations that MUST be checked together |
|---|---|
| Node/npm | `.nvmrc`, root `engines`, `packageManager`, CI, README, Foundation docs, and the lockfile only when legitimately rewritten |
| Flutter/Dart | CI Flutter version, `environment.sdk`, `pubspec.lock`, README, Foundation docs, generated metadata through Flutter, and native-project compatibility |
| npm package | Owning workspace manifest, root `package-lock.json`, install-script policy, tests, and PR explanation |
| Flutter package | `pubspec.yaml`, `pubspec.lock`, Mobile analysis/tests, and native compatibility when applicable |

Verify updated versions in a fresh environment rather than relying on existing `node_modules`, `.dart_tool`, or build caches.

## Repository Hygiene

Maintain [`.gitignore`](../.gitignore) when tools introduce new output:

- exclude dependencies, caches, build output, reports, local databases, logs, local environment files, secrets, signing material, and machine settings;
- retain source, tests, docs, assets, manifests, lockfiles, migrations, deliberate fixtures, Flutter metadata, and required Android/iOS files.

Do not add a broad rule merely to shorten `git status`. Identify a questionable match with:

```bash
git check-ignore -v <path>
```

The project-local universal Skills CLI output is local-only. Ignore only
`/.agents/skills/` and the root `/skills-lock.json`; keep the rest of
`.agents/` available for deliberately shared project instructions and
configuration. The verified installer output consists of regular files below
`.agents/skills/` plus the root lockfile, with no generated symlinks or
`.config/dart_skills/` directory. Reinspect the actual output before extending
these rules for a different installer.

## CI Resource Policy

The current [CI workflow](../.github/workflows/ci.yml) implements
[Issue #9](https://github.com/UOA-CS734-S2-2026/project-implementation-journalocracy/issues/9).
See the [README event table](../README.md#continuous-integration) for day-to-day use.

- Use one `CI checks` Ubuntu job with conditional steps, not separate routing,
  application, and status-aggregation jobs. Full checks run sequentially; this
  trades some wall-clock speed for fewer runner starts and separately rounded
  job minutes. Failures stop later steps rather than continuing to spend minutes.
- Do not add ordinary feature-branch push triggers, schedules, native builds,
  deployment, or large matrices without a separate need and resource review.
- Draft PR jobs are skipped before runner allocation. `ready_for_review` starts
  checks; `converted_to_draft` cancels the old automatic run and skips its job.
- Keep a stable check name and avoid workflow-level path filters: those filters
  can leave required checks pending. Docs-only changes still run scope detection
  and dependency-free CI-policy tests, so their cost is small, not zero.
- All PR jobs have a 10-minute timeout, including configuration PRs that select
  full validation. Main/manual jobs have 15 minutes. These are per-run limits,
  not a repository or class monthly spending cap.
- Preserve `contents: read`, dependency caches, pinned SDKs, `npm ci`, and
  `flutter pub get --enforce-lockfile`. The Pub cache key includes the Flutter
  version and `pubspec.lock` hash. Analyze/test use `--no-pub` after installation.
- GitHub-hosted runners restore the remote npm and Flutter caches. When
  `CI_RUNNER` selects the temporary persistent runner, reuse its local caches
  instead of transferring them again. For `actions/setup-node@v6`, both the
  explicit `cache` input and automatic `package-manager-cache` must be disabled
  on that runner; otherwise the root `packageManager` field re-enables npm
  caching. Node still comes from `.nvmrc`, and `npm ci` still installs and
  verifies the locked dependency graph. This avoids the observed 789 MiB,
  four-minute npm cache restore without increasing the PR timeout or omitting
  any checks.
- Keep cancellation for successive runs of the same PR, and for successive
  manual full runs on the same ref. Manual runs remain separate from automatic
  runs; do not start both unnecessarily.
- Give every main push a unique concurrency group using `github.run_id`, with
  cancellation disabled. A docs-only push must not discard earlier full
  validation, either running or pending. Disabling cancellation alone in a
  shared group is insufficient: GitHub can still replace its pending run.
  Independent main runs may overlap and use more minutes during rapid merges;
  preserve the timeout and avoid unnecessary merges/reruns.

### Path rules and safety

[`.github/scripts/ci-scope.mjs`](../.github/scripts/ci-scope.mjs) is a small,
dependency-free Node helper. It uses the Ubuntu runner's preinstalled Node and
Git before any project dependencies or pinned application SDKs are installed.

- PR scope uses the merge-base diff of the event's base/head commits, covering
  the entire PR, even when the latest commit only changes a README. Application
  checks still run on the default checkout: GitHub's PR test merge commit.
- Main scope uses the event's before/after commits. Any code/configuration change
  runs both groups in full; a docs-only or empty diff skips application checks.
  This relies on preserving every earlier main run with its own concurrency
  group. A docs-only success is not a replacement for the preceding code run's
  result; investigate any earlier full-check failure. Manual runs always check
  both groups in full, without a path filter.
- Only root Markdown, the three applications'/Contracts' root README files,
  Markdown issue/PR templates, `team-image.png`, and Markdown/images/PDFs inside
  `docs/` count as documentation. Do not put runtime assets or test fixtures in
  those documentation locations without updating the policy.
- Ordinary JS scope covers Web `src/` and `public/`, API `src/` and `test/`, and
  Contracts `src/`, `test/`, `schemas/`, and `fixtures/`. The three npm workspaces
  are checked together because they share a dependency graph.
- Ordinary Mobile scope covers `lib/`, `test/`, `assets/`, and `integration_test/`.
  These select the existing analyze/unit/widget tests, not device integration
  testing. New integration-test execution needs its own explicit workflow policy.
- Other files inside a known application/workspace select full checks for its
  owning group, not an unrelated group. For example, Mobile `pubspec.yaml`,
  `pubspec.lock`, `analysis_options.yaml`, and native files select only Flutter;
  Web `vite.config.ts` or API/Contracts configuration selects full JS/TS checks.
  Changes spanning both groups accumulate both; local configuration makes the
  selected checks full. This narrowing applies to PRs, not main or manual runs.
- Root/shared files (including `package-lock.json`), CI scripts, and paths outside
  known workspaces/documentation still trigger full validation of both groups.
  If Mobile starts consuming shared Contracts fixtures, expand the affected
  group rules and their tests in the same PR.
- Full Git history is fetched for reliable comparisons. Rename detection is
  disabled so both old and new paths are considered; NUL-separated output
  preserves unusual filenames. Invalid events or failed Git comparisons fail
  the job, rather than returning a successful skip.

Ordinary ready PRs omit Web/API production builds, but retain lint, explicit
type-checking, and tests, including the Contracts test's prerequisite build.
Run full relevant checks locally before requesting review. Use the manual full
option when production-build evidence is needed before merge. Do not describe
a lightweight PR pass as proof that a production build passed.

### Maintaining and validating the policy

Run from the repository root after changing CI or path rules:

```bash
node --test .github/scripts/ci-scope.test.mjs
git diff --check
```

The policy tests cover documentation, each application group, mixed/root/config
changes, Draft/manual/main events, whole-PR diffs, advancing base branches,
deletions, renames, and invalid input. Regression tests also read the real
workflow's concurrency expressions and combine them with real Git diffs to
check a code push followed by a docs-only push while the first run is running
or pending. They model the documented replacement rule, not the hosted scheduler.
They use temporary Git repositories and
do not commit to the real project. They run separately from `npm run check` and
also run in CI before application setup. Validate workflow syntax with
`actionlint .github/workflows/ci.yml` when actionlint is available, and run the
full relevant application checks below. These local checks do not prove GitHub
event delivery, cache performance, or live required-check behaviour; inspect
the first normal PR run after pushing, without creating repeated test pushes.

If branch protection requires status checks, use `CI checks`; remove obsolete
requirements for `JavaScript and TypeScript` and `Flutter Mobile` during the
coordinated switch. A workflow edit does not change GitHub settings. Draft skips
are not review evidence: the ready-for-review run should finish successfully
before merge. The existing Contribution Guidelines remain authoritative.

### Pre-optimisation baseline and limits

Observed on 2026-09-09, before this change: the old workflow ran both jobs for
ready and Draft PR updates, including docs-only changes, and again on `main`.
It already used Ubuntu, dependency caches, and cancellation; it did not run on
ordinary feature pushes without a PR and had no native builds or deployment.

| Example | Workflow wall time | Individual job durations, where inspected |
|---|---:|---|
| [Main after PR #13](https://github.com/UOA-CS734-S2-2026/project-implementation-journalocracy/actions/runs/34192533758) | 1m 28s | JS/TS 31s; Flutter 1m 24s |
| [PR #13 update](https://github.com/UOA-CS734-S2-2026/project-implementation-journalocracy/actions/runs/34105461719) | 1m 11s | Not individually recorded |
| [PR #11 opened](https://github.com/UOA-CS734-S2-2026/project-implementation-journalocracy/actions/runs/33869759067) | 5m 33s | Not individually recorded |

These are observed durations, not billable-minute totals or proof of quota
abuse. The optimisation primarily removes irrelevant/Draft work; actual savings
depend on push frequency, cache state, and runner timing. GitHub rounds partial
minutes per job; see [runner pricing](https://docs.github.com/en/billing/reference/actions-runner-pricing).
Separate workflows such as Copilot and other teams' repositories are outside
this file's control. Organisation budget enforcement requires the appropriate
owner; this workflow cannot guarantee the shared allowance will never run out.

## Required Validation

For npm dependency or tooling changes, run from the repository root:

```bash
npm ci
npm install-scripts ls
npm run check
npm audit --audit-level=high
```

For Flutter dependency or tooling changes:

```bash
cd apps/mobile
flutter pub get
flutter analyze
flutter test
```

For toolchain, workspace, lockfile, project-structure, environment, or `.gitignore` changes, also perform a clean-clone or clean-snapshot check using only files Git will commit. Record actual local results separately from GitHub Actions results.

Before committing, finish with:

```bash
git status --short
git diff --check
git diff --stat
```

Update this document whenever the Foundation toolchain, package boundaries, dependency workflow, install-script policy, or required validation changes.

## Wanderfold Mobile artwork boundary

Issue #117 splits Mobile raster exports from the existing Web brand generator.
`scripts/generate-wanderfold-mobile-art.py` exports tracked Home art and current
iOS/Android icon targets from three hashed PNG masters. Generation requires
Pillow 12.2.0; `--check` validates the recorded generator/source/output hashes,
dimensions and opaque icon format using only standard-library Python 3. The root
`check:art` command includes that check, with no new Node/Flutter dependency,
lockfile, CI job or install-script permission. See
[export provenance and reproduction](../art/wanderfold-mobile-ui/production/README.md).

`generate-brand.mjs` continues to own Web/legacy reference exports and cannot
overwrite Mobile icons. Current Android resources remain density PNGs rather
than a new adaptive-icon configuration. Platform identifiers and storage roots
are unaffected. The implementation's tracked-source snapshot verification is
recorded in [the Mobile redesign guide](WANDERFOLD_MOBILE_UI_REDESIGN_GUIDE.md#14-implementation-record-and-review-handoff).
