# Journalocracy

Journalocracy is the COMPSCI 734 project for Team Journalocracy. The first-release product will connect a desktop Web experience, a mobile Flutter game, an authoritative API, and shared language-neutral data contracts.

The repository provides the runnable Foundation and a first playable Mobile movement slice. Debug builds include a Player Movement test room with keyboard and touch controls, solid collision, and replaceable placeholder artwork. Official levels and the complete Web-to-Mobile product loop remain follow-up work.

## Current implementation status

- A desktop-first React and TypeScript Web shell built with Vite.
- A Fastify and TypeScript API with `GET /api/v1/health` and a real injection test.
- An Android/iOS Flutter Mobile shell locked to landscape orientation, with a pure-Dart movement controller, Flame integration, keyboard/multi-touch input, and a debug-only test room.
- A data-only TypeScript contracts package that compiles and can be imported.
- Root npm workspace commands for linting, type-checking, testing, and production builds.
- Safe environment-variable and repository-hygiene foundations.

## Repository structure

| Path | Responsibility |
|---|---|
| `apps/web` | React desktop Web application and future editor |
| `apps/api` | Fastify API and future authentication/data authority |
| `apps/mobile` | Flutter Android/iOS application, Flame movement runtime, and debug test room |
| `packages/contracts` | Data-only shared JSON-compatible types, schemas, and fixtures |
| `docs` | First-release scope, implementation guidance, and project documentation |

Web, API, and contracts are npm workspaces. Mobile is a separate Flutter package and must not be added to the npm workspace list.

## Prerequisites

The Foundation is configured and validated with:

- Node.js `24.20.0`
- npm `11.19.0`
- Flutter `3.47.2` on the stable channel
- Dart `3.13.2`
- Xcode and CocoaPods for iOS development
- Android Studio or an Android SDK for Android development

Use the committed `.nvmrc`, root `package-lock.json`, and `apps/mobile/pubspec.lock` to keep local environments reproducible.

## Setup

From the repository root, select the configured Node.js version and install the npm workspaces:

```bash
nvm install
nvm use
npm install
```

Install the Flutter package dependencies separately:

```bash
cd apps/mobile
flutter pub get
flutter doctor -v
cd ../..
```

Do not commit `node_modules`, `.dart_tool`, build output, local environment files, IDE metadata, signing configuration, or platform-local settings.

## Environment

The root `.env.example` documents the current non-sensitive API configuration:

| Variable | Default | Purpose |
|---|---|---|
| `HOST` | `127.0.0.1` | Address used by the API listener |
| `PORT` | `3000` | Port used by the API listener |

Supply overrides through the shell or deployment environment. Local `.env` files and real secrets are ignored and must never be committed.

Example:

```bash
HOST=127.0.0.1 PORT=3000 npm run dev:api
```

## Development

Start the Web development server from the repository root:

```bash
npm run dev:web
```

Start the API development server in another terminal:

```bash
npm run dev:api
```

With the API running, verify its health endpoint:

```bash
curl -i http://127.0.0.1:3000/api/v1/health
```

Expected response body:

```json
{
  "status": "ok"
}
```

Run the Mobile application separately:

```bash
cd apps/mobile
flutter run
```

## Validation

Run all JavaScript and TypeScript workspace checks from the repository root:

```bash
npm run check
```

This runs the available lint, type-check, test, and build scripts across Web, API, and contracts. Mobile is intentionally separate from npm and must be checked with Flutter:

```bash
cd apps/mobile
flutter analyze
flutter test
cd ../..
```

Individual root commands are also available:

```bash
npm run lint
npm run typecheck
npm run test
npm run build
```

Package-specific commands are documented in the Web, API, and Mobile README files.

## Continuous integration

[CI](./.github/workflows/ci.yml) uses one Ubuntu job named **CI checks**, with
conditional steps to avoid installing or checking unrelated application groups.

| Event or change | Automatic checks |
|---|---|
| Push to a feature branch without a PR | None |
| Open or update a Draft PR | Job skipped without starting a runner |
| Mark a PR ready for review, open/reopen a ready PR, or push to it | Check the entire PR's affected groups |
| Documentation-only PR or push to `main` | Scope detection and small CI-policy tests only; no application dependencies, builds, or tests |
| Ready PR changing Web/API/Contracts source, tests, or assets | JS/TS lint, typecheck, and tests; no Flutter setup |
| Ready PR changing Mobile source, tests, or assets | Flutter analyze and tests; no npm dependency installation |
| Ready PR changing both application groups | Both groups' checks, sequentially |
| Ready PR changing only Web/API/Contracts local configuration or manifests | Full JS/TS checks; no Flutter setup |
| Ready PR changing only Mobile local configuration, manifests, or native files | Flutter analyze and tests; no npm dependency installation |
| CI, root/shared configuration or lockfiles, or files outside known workspaces/documentation | Full checks for both groups |
| Code/configuration pushed to `main` | Full checks for both groups |
| Manual run | Full checks regardless of paths |

Full checks mean `npm run check` plus Flutter analysis/tests, not APK/iOS builds,
deployment, or end-to-end tests. Lightweight JS/TS checks still build Contracts
as a prerequisite of its import test. They do not run the Web/API production
builds: run the complete relevant local validation above before requesting
review, or intentionally request a manual full run when needed.

Keep work-in-progress PRs as Draft while pushing normally. Mark them ready when
the current changes are ready for review. New pushes to a ready PR rerun its
relevant checks and cancel the previous automatic run. Converting it back to
Draft cancels its obsolete run and skips new checks. All PR jobs have a
10-minute limit; `main` and manual jobs have a 15-minute limit.

Each push to `main` has its own concurrency group. A later documentation-only
push does not cancel or replace earlier full validation, including runs still
waiting for a runner. Multiple main runs may overlap, so avoid unnecessary
merges/reruns and check the preceding code run's result too: a docs-only pass is
not evidence that those application checks passed.

Once the workflow is on the default branch, use **Actions → CI → Run workflow**,
select the intended branch, and run it for an intentional full check. A manual
run checks that branch's selected commit; normal PR runs check GitHub's test
merge commit. Manual and automatic runs have separate cancellation groups.
Do not repeatedly rerun an unchanged commit without investigating the failure.

The stable status name is `CI checks`. If required status checks are configured
in branch protection, select this name rather than the previous two job names.
This workflow does not itself enable or change branch protection. See
[Foundation Maintenance Notes](./docs/FOUNDATION_MAINTENANCE_NOTES.md#ci-resource-policy)
for path rules, local policy tests, and resource-usage limitations.

## Current limitations

This version does not yet implement:

- complete gameplay beyond the movement slice, including official levels, hazards, death/respawn, and goals;
- Web authentication, editor tools, Undo/Redo, or community features;
- PostgreSQL, Prisma, Better Auth, or application data models;
- complete `LevelDocumentV1` schemas, validation rules, or cross-language fixtures;
- QR/PIN playtesting or the complete Web-to-Mobile flow;
- production Cloud deployment or final visual design.

These belong in focused follow-up issues and pull requests.

## Project documentation

- [First Release MVP Specification — authoritative English](./docs/FIRST_RELEASE_MVP_SPEC.md)
- [First Release MVP Specification — Chinese reference](./docs/FIRST_RELEASE_MVP_SPEC_ZH.md)
- [Swaybound Mechanism Design Preview — English artwork and issue planning](./docs/SWAYBOUND_MECHANISM_DESIGN_PREVIEW.md)
- [Player Movement Design](./docs/PLAYER_MOVEMENT_DESIGN.md)
- [Player Movement Verification](./docs/PLAYER_MOVEMENT_VERIFICATION.md)
- [Placeholder Asset Provenance and Replacement](./docs/assets/PLACEHOLDER_ASSETS.md)
- [Development Ideas and Notes — shared ideas and deferred improvements](./docs/DEVELOPMENT_IDEAS_AND_NOTES.md)
- [Foundation PR Overview](./docs/FOUNDATION_PR_OVERVIEW.md)
- [Foundation PR Overview — Simplified Chinese Reference](./docs/FOUNDATION_PR_OVERVIEW_ZH.md)
- [Foundation Maintenance Notes](./docs/FOUNDATION_MAINTENANCE_NOTES.md)
- [First Release MVP Scope](./docs/FIRST_RELEASE_MVP.md)
- [First Release Implementation Guide](./docs/FIRST_RELEASE_IMPLEMENTATION_GUIDE.md)
- [Contribution Guidelines](./CONTRIBUTING.md)
- [Simplified Chinese Contribution Reference](./docs/CONTRIBUTING.zh-CN.md)

All changes to `main` must be made through a pull request and reviewed by at least one team member other than the author.

## Team

- Jaqlin van Schalkwyk (`jvan809`)
- Francis Lee (`tli174`)
- Ryan Li (`ali409`)
- Mingjie Jiang (`mjia237`)

![Team Journalocracy](./team-image.png)
