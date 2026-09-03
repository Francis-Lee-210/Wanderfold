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
| Vite | `^8.2.2` | `8.2.2` |
| TypeScript | `6.0.2` | `6.0.2` |
| Fastify | `5.12.1` | `5.12.1` |
| ESLint | Web `^10.9.0`; API `10.9.1` | `10.9.1` |
| Vitest | `4.1.11` | `4.1.11` |

The manifests and lockfiles are the source of truth. A caret declaration such as `^19.2.8` permits compatible updates, so `npm install` can change the resolved lockfile version without changing that manifest line. Dart `^3.13.2` is also a compatibility constraint; `pubspec.lock` locks Dart packages but does not independently pin Flutter.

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
