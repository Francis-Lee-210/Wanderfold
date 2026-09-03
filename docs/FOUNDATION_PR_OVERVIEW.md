# Foundation PR Overview

[简体中文参考译文](./FOUNDATION_PR_OVERVIEW_ZH.md) · [Foundation Maintenance Notes](./FOUNDATION_MAINTENANCE_NOTES.md)

> **Document status:** This is a fixed record of the Foundation work prepared for [Issue #6 — Create the runnable and testable project foundation](https://github.com/UOA-CS734-S2-2026/project-implementation-journalocracy/issues/6). The work is on branch `chore/6-create-project-foundation` and had not been merged when this document was written. The English version is authoritative; the Chinese version is a reference translation with the same scope and section structure.

## At a Glance

- Establishes four clear package boundaries: Web, API, Mobile, and shared contracts.
- Uses one root npm workspace and lockfile for Web, API, and contracts; Flutter Mobile remains a separate package with its own lockfile.
- Provides minimal project-specific React/Vite, Fastify, and Flutter shells that can be started and extended.
- Adds real smoke tests for the Web UI, API health route, compiled contracts import, and Mobile UI.
- Pins the required Node, npm, Flutter, and Dart baseline and documents safe local setup.
- Adds CI jobs for the JavaScript/TypeScript workspaces and Flutter Mobile checks.
- Expands repository hygiene rules while keeping source, tests, manifests, lockfiles, assets, and platform projects trackable.
- Deliberately excludes complete gameplay, editor, authentication, database, QR/PIN, deployment, and final-design work.

## Table of Contents

- [1. Purpose and Document Status](#foundation-1)
- [2. Foundation Scope](#foundation-2)
- [3. Explicit Non-goals](#foundation-3)
- [4. Architecture and Package Boundaries](#foundation-4)
- [5. Root Tooling and Environment](#foundation-5)
- [6. Web Foundation](#foundation-6)
- [7. API Foundation](#foundation-7)
- [8. Mobile Foundation](#foundation-8)
- [9. Contracts Foundation](#foundation-9)
- [10. Testing and CI](#foundation-10)
- [11. Repository Hygiene and Reproducibility](#foundation-11)
- [12. Local Validation Evidence](#foundation-12)
- [13. Known Limitations and Follow-up Work](#foundation-13)

<a id="foundation-1"></a>

## 1. Purpose and Document Status

This document explains what the Foundation PR introduces, why its boundaries were chosen, how each package can be validated, and what remains intentionally outside this change. It is written for both pull-request reviewers and developers who will extend the repository afterwards.

The Foundation is an implementation skeleton, not the first-release product. Its job is to make the repository runnable, testable, reproducible, and safe to extend before feature teams add gameplay, editing, authentication, persistence, and cross-device flows.

The following sources remain authoritative beyond this fixed PR record:

- [First Release MVP Scope](./FIRST_RELEASE_MVP.md) defines the agreed product outcome.
- [First Release Implementation Guide](./FIRST_RELEASE_IMPLEMENTATION_GUIDE.md) defines the detailed technical constraints and boundaries.
- [Contribution Guidelines](../CONTRIBUTING.md) define the authoritative Git, review, testing, and repository-hygiene workflow.
- [Foundation Maintenance Notes](./FOUNDATION_MAINTENANCE_NOTES.md) provide the living operational safeguards for toolchain and dependency changes.

At the time of writing, all Foundation changes are local candidates on `chore/6-create-project-foundation`. The CI workflow is configured, but it cannot be described as passing until GitHub Actions runs it on a pushed commit or pull request.

<a id="foundation-2"></a>

## 2. Foundation Scope

The Foundation addresses one narrow outcome: a teammate must be able to install the documented dependencies, start the basic applications, run meaningful automated checks, and understand where later work belongs.

| Area | Foundation outcome | Evidence in this branch |
|---|---|---|
| Repository root | Reproducible tooling, workspace commands, safe environment example, and repository hygiene | [`.nvmrc`](../.nvmrc), [`package.json`](../package.json), [`package-lock.json`](../package-lock.json), [`.env.example`](../.env.example), and [`.gitignore`](../.gitignore) |
| Web | Minimal desktop React application that starts, builds, type-checks, lints, and renders under test | [`apps/web`](../apps/web) |
| API | Minimal Fastify application with a real versioned health route and injection test | [`apps/api`](../apps/api) |
| Mobile | Minimal Android/iOS Flutter application with landscape setup, analysis, and a project-specific widget test | [`apps/mobile`](../apps/mobile) |
| Contracts | Data-only JSON-compatible TypeScript boundary that compiles and can be imported | [`packages/contracts`](../packages/contracts) |
| Automation | Separate JavaScript/TypeScript and Flutter validation jobs | [`.github/workflows/ci.yml`](../.github/workflows/ci.yml) |
| Documentation | Setup, development, validation, boundaries, and maintenance guidance | [Root README](../README.md) and this document set |

The visible Web and Mobile shells are intentionally simple. They demonstrate that project-specific code is mounted and testable without presenting placeholder screens as completed product features.

<a id="foundation-3"></a>

## 3. Explicit Non-goals

The following work is not implemented by this PR:

- complete Flame gameplay, physics, movement, collision, hazards, goals, official levels, or progression;
- Web registration, sign-in, editor tools, Undo/Redo, map validation, community browsing, ranking, likes, comments, or publishing;
- PostgreSQL, Prisma, Better Auth, migrations, application data models, or production persistence;
- complete `LevelDocumentV1` JSON Schema, generated cross-language models, validation rules, or canonical fixtures;
- immutable playtest snapshots, sessions, QR tokens, six-digit PINs, content hashes, or result reporting;
- public Cloud deployment, production monitoring, final security hardening, or release configuration;
- final product art direction, responsive product UI, accessibility completion, or visual polish.

These are not omissions to hide. They are deliberate scope boundaries that keep Issue #6 reviewable and prevent early infrastructure work from claiming the later MVP is complete.

<a id="foundation-4"></a>

## 4. Architecture and Package Boundaries

```text
project-implementation-journalocracy/
├── apps/
│   ├── web/          React and TypeScript desktop application
│   ├── api/          Fastify and TypeScript server
│   └── mobile/       Flutter Android/iOS application
├── packages/
│   └── contracts/    Data-only shared JSON-compatible TypeScript contracts
├── docs/             Scope, implementation, contribution, and PR documentation
├── package.json      npm workspace definition and root commands
└── package-lock.json Shared npm dependency lock for Web, API, and contracts
```

| Boundary | Responsibility now | Future responsibility | Important constraint |
|---|---|---|---|
| `apps/web` | Render and test the Web Foundation shell | Authentication UI, desktop editor, playtest and community views | Must consume contracts rather than inventing incompatible payloads |
| `apps/api` | Construct and start Fastify; expose and test `/api/v1/health` | Authoritative validation, authentication, persistence, snapshots, sessions, and results | Application construction stays separate from network startup so routes can be injected in tests |
| `apps/mobile` | Render and test the Flutter Foundation shell on Android/iOS | Offline official levels and downloaded snapshot gameplay | Remains outside npm workspaces and cannot import TypeScript implementation code |
| `packages/contracts` | Export minimal JSON-compatible data types | Schema, fixtures, and generated types for agreed cross-application documents | Remains data-only and has no runtime dependencies |

Web, API, and contracts share the root npm installation and `package-lock.json`. Mobile uses Dart Pub and `apps/mobile/pubspec.lock`. Combining these dependency systems would make installs and CI less predictable, so `apps/mobile` must not be added to the npm workspace list.

The contracts package is intentionally small. It proves that a shared data-only package can compile and be imported, but it does not pre-empt the later design and review of `LevelDocumentV1`.

<a id="foundation-5"></a>

## 5. Root Tooling and Environment

### 5.1 Required baseline

| Tool | Foundation baseline | Repository source |
|---|---:|---|
| Node.js | `24.20.0` | [`.nvmrc`](../.nvmrc) and root `engines` |
| npm | `11.19.0` | Root `packageManager`, `engines`, and CI |
| Flutter | `3.47.2` stable | CI and the [root README](../README.md) |
| Dart | `3.13.2` | Flutter toolchain and Mobile SDK constraint |

The root npm workspace contains only:

- `apps/web`
- `apps/api`
- `packages/contracts`

### 5.2 Root commands

| Command | Purpose |
|---|---|
| `npm run dev:web` | Start the Vite development server |
| `npm run dev:api` | Start the Fastify server through `tsx watch` |
| `npm run lint` | Run every available workspace lint script |
| `npm run typecheck` | Run every available workspace type-check script |
| `npm run test` | Run every available workspace test script |
| `npm run build` | Run every available workspace production build |
| `npm run check` | Run lint, type-check, tests, and builds in sequence |

Developers should select the configured Node version before installation:

```bash
nvm install
nvm use
npm install
```

CI and clean reproducibility checks use `npm ci`, which installs the exact dependency graph from the lockfile without rewriting it.

### 5.3 Safe environment example

The root [`.env.example`](../.env.example) contains only non-sensitive listener defaults:

```dotenv
HOST=127.0.0.1
PORT=3000
```

Real `.env` files, secrets, credentials, signing keys, and machine-specific overrides remain ignored. The example documents variable names and safe defaults; it is not a place for working credentials.

<a id="foundation-6"></a>

## 6. Web Foundation

The Web package uses React, React DOM, TypeScript, Vite, ESLint, Vitest, React Testing Library, jest-dom matchers, and jsdom. The current dependency graph resolves React `19.2.8`, Vite `8.2.2`, TypeScript `6.0.2`, ESLint `10.9.1`, and Vitest `4.1.11`.

Key files include:

| File | Responsibility |
|---|---|
| [`src/App.tsx`](../apps/web/src/App.tsx) | Project-specific Foundation UI |
| [`src/App.test.tsx`](../apps/web/src/App.test.tsx) | Smoke test that checks visible Journalocracy content |
| [`src/test/setup.ts`](../apps/web/src/test/setup.ts) | Shared browser-test matchers |
| [`vite.config.ts`](../apps/web/vite.config.ts) | Vite and React build configuration |
| [`vitest.config.ts`](../apps/web/vitest.config.ts) | jsdom test environment and setup configuration |
| [`eslint.config.js`](../apps/web/eslint.config.js) | Web lint rules |
| [`tsconfig.json`](../apps/web/tsconfig.json) | TypeScript project references |

Common commands are:

```bash
npm run dev --workspace @journalocracy/web
npm run lint --workspace @journalocracy/web
npm run typecheck --workspace @journalocracy/web
npm run test --workspace @journalocracy/web
npm run build --workspace @journalocracy/web
```

The smoke test confirms that the Journalocracy heading and Foundation message render. It does not claim that authentication, the editor, maps, ranking, likes, comments, or publishing exist.

<a id="foundation-7"></a>

## 7. API Foundation

The API package uses Fastify `5.12.1`, TypeScript `6.0.2`, `tsx` `4.23.13`, ESLint, and Vitest.

The source is deliberately split into two responsibilities:

| File | Responsibility |
|---|---|
| [`src/app.ts`](../apps/api/src/app.ts) | Builds and configures a Fastify application without opening a network port |
| [`src/server.ts`](../apps/api/src/server.ts) | Reads `HOST`/`PORT`, enables logging, and starts the listener |
| [`test/health.test.ts`](../apps/api/test/health.test.ts) | Sends a real in-process request with `fastify.inject()` and checks the response |

Separating construction from startup keeps route tests fast and deterministic. A test can exercise Fastify routing, response serialisation, and the response schema without competing for a real port or leaving a server process running.

The current endpoint is:

```http
GET /api/v1/health
```

Expected response:

```json
{
  "status": "ok"
}
```

The response has a Fastify schema that requires `status` and limits the serialised output to declared properties. This establishes a real API-testing pattern without pretending that database or authentication routes exist.

Common commands are:

```bash
npm run dev --workspace @journalocracy/api
npm run lint --workspace @journalocracy/api
npm run typecheck --workspace @journalocracy/api
npm run test --workspace @journalocracy/api
npm run build --workspace @journalocracy/api
```

With the development server running, the route can also be checked manually:

```bash
curl -i http://127.0.0.1:3000/api/v1/health
```

<a id="foundation-8"></a>

## 8. Mobile Foundation

Mobile is a separate Flutter package targeting Android and iOS. The Foundation uses Flutter `3.47.2` stable with Dart `3.13.2` and the `flutter_lints` rule set.

Key files include:

| File | Responsibility |
|---|---|
| [`lib/main.dart`](../apps/mobile/lib/main.dart) | Locks the supported orientations to landscape and renders the project-specific shell |
| [`test/widget_test.dart`](../apps/mobile/test/widget_test.dart) | Verifies visible Journalocracy content and rejects the default Flutter demo text |
| [`pubspec.yaml`](../apps/mobile/pubspec.yaml) | Declares the Dart constraint and Mobile dependencies |
| [`pubspec.lock`](../apps/mobile/pubspec.lock) | Records the resolved Dart package graph |
| [`.metadata`](../apps/mobile/.metadata) | Flutter-generated project migration metadata that must remain version-controlled |
| [`android`](../apps/mobile/android) and [`ios`](../apps/mobile/ios) | Required native platform projects |

Mobile setup and checks run from its own directory:

```bash
cd apps/mobile
flutter pub get
flutter analyze
flutter test
flutter run
```

The current UI demonstrates that the project launches with custom code and a testable landscape shell. It is not a Flame game and does not yet contain levels, physics, touch controls, offline content, or playtest downloads.

Flutter-generated caches, intermediate build products, CocoaPods output, local Android properties, Xcode user data, and signing material are ignored. Source, tests, the lockfile, Flutter metadata, assets, and required Android/iOS project files remain trackable.

<a id="foundation-9"></a>

## 9. Contracts Foundation

The contracts package establishes a shared, data-only TypeScript boundary. It currently exports:

- `JsonPrimitive`: JSON-compatible primitive values;
- `JsonValue`: recursively JSON-compatible values, arrays, and objects.

The package has no runtime dependencies. TypeScript builds declarations and JavaScript into ignored `dist` output, while the test first builds the package and then verifies that Node can import the compiled entry point.

Key files include:

| File | Responsibility |
|---|---|
| [`src/index.ts`](../packages/contracts/src/index.ts) | Minimal JSON-compatible shared types |
| [`tsconfig.json`](../packages/contracts/tsconfig.json) | Strict NodeNext compilation and declaration output |
| [`test/import.test.mjs`](../packages/contracts/test/import.test.mjs) | Compiled-package import smoke test |
| [`package.json`](../packages/contracts/package.json) | Export map, build command, and data-only package metadata |

This package is the future home for agreed schemas, fixtures, and generated types. It deliberately does not yet define the complete `LevelDocumentV1`; that contract requires focused design and cross-language validation work.

<a id="foundation-10"></a>

## 10. Testing and CI

### 10.1 Real smoke tests

| Package | Test | What it proves |
|---|---|---|
| Web | React Testing Library renders `App` | The project-specific Web shell mounts in a browser-like environment |
| API | Vitest calls `fastify.inject()` | The actual versioned health route returns HTTP 200 and `{ "status": "ok" }` |
| Contracts | Node's test runner imports compiled output | The declared package export can be built and consumed |
| Mobile | Flutter widget test renders `JournalocracyApp` | The project-specific Mobile shell renders and the default counter demo is gone |

The root `npm run check` sequence is:

```text
lint → typecheck → test → build
```

These are real package commands. No check is replaced with `echo`, seeded success, or a hard-coded passing script.

### 10.2 GitHub Actions configuration

The [CI workflow](../.github/workflows/ci.yml) runs on pull requests and pushes to `main`.

| Job | Environment | Main steps |
|---|---|---|
| JavaScript and TypeScript | Ubuntu, Node from `.nvmrc`, npm `11.19.0` | `npm ci` followed by `npm run check` |
| Flutter Mobile | Ubuntu, Flutter `3.47.2` stable | `flutter pub get`, `flutter analyze`, and `flutter test` |

The workflow uses read-only repository contents permission and cancels obsolete runs for the same branch or pull request. At the time of writing it has been syntax-checked locally but has not run on GitHub, because the candidate commit and PR do not yet exist.

<a id="foundation-11"></a>

## 11. Repository Hygiene and Reproducibility

The root [`.gitignore`](../.gitignore), together with framework-level ignore files, excludes:

- npm dependencies and JavaScript/TypeScript build output;
- test coverage, browser-runner reports, caches, logs, and temporary files;
- Flutter/Dart caches and build output;
- Android Gradle/CMake output and machine-local properties;
- CocoaPods output, Xcode derived data and user state;
- application archives and install packages;
- local environment files, credentials, signing keys, and certificates;
- local database files and their journals;
- common operating-system and IDE artifacts.

The rules intentionally keep the following available to Git:

- application source and automated tests;
- documentation and project assets;
- package manifests and configuration;
- root `package-lock.json` and Mobile `pubspec.lock`;
- safe `.env.example` files;
- Flutter `.metadata`;
- Android/iOS source and required native project configuration;
- deliberate database fixtures placed under a `fixtures` directory.

This two-sided rule is important: committing generated junk is harmful, but ignoring a required manifest, lockfile, migration, fixture, platform file, or asset can also make the project impossible to run or assess.

For the pre-commit audit, all files visible to Git were copied into a temporary clean snapshot without ignored caches or build output. Dependencies and checks succeeded using only that candidate set. This provides stronger evidence than testing only in a developer's existing working directory.

<a id="foundation-12"></a>

## 12. Local Validation Evidence

The following checks were completed locally on **2026-09-02 (Pacific/Auckland)** before the PR was created:

| Check | Result |
|---|---|
| `node --version` | `v24.20.0` |
| `npm --version` | `11.19.0` |
| Temporary clean candidate snapshot | Contained the required trackable files and no dependency, build, Flutter cache, coverage, Pods, or Gradle cache directories |
| `npm ci` in the clean snapshot | Passed; the optional platform-specific install-script notice did not block installation |
| `npm run check` in the clean snapshot | Passed all workspace lint, type-check, test, and build commands |
| Web smoke test | 1 passed |
| API health test | 1 passed |
| Contracts compiled-import test | 1 passed |
| `flutter pub get` in the clean snapshot | Passed using `pubspec.lock` |
| `flutter analyze` in the clean snapshot | No issues found |
| Mobile widget test | 1 passed |
| `npm audit --audit-level=high` | 0 vulnerabilities reported |
| Secret and personal-path scan | No high-confidence credentials, private keys, personal absolute paths, or Apple development-team identifiers found in candidate content |
| `.gitignore` representative-path checks | Generated output was ignored; required source, tests, manifests, lockfiles, metadata, platform files, docs, and fixtures remained trackable |
| Markdown and workflow checks | README links resolved, CI parsed as YAML, no merge-conflict markers or whitespace errors were found |
| Branch base after `git fetch origin` | `HEAD` and `origin/main` were both at `8b8d1a0`; divergence was `0 / 0` |

This table records local evidence only. It must not be used to mark GitHub Actions as passed. The PR author should add the eventual workflow result and the existing Web UI screenshot to the pull-request evidence after the remote checks actually run.

<a id="foundation-13"></a>

## 13. Known Limitations and Follow-up Work

The Foundation creates reliable seams for later work but intentionally leaves each product area incomplete.

Suggested follow-up work should remain in focused issues and pull requests:

- **Contracts:** agree and validate `LevelDocumentV1`, JSON Schema, canonical fixtures, generated types, and cross-language compatibility tests.
- **Web:** add authentication screens, editor state, level tools, validation, preview, Undo/Redo, and later community experiences.
- **API:** add PostgreSQL, Prisma migrations and models, Better Auth, authorisation, immutable snapshots, playtest sessions, and result endpoints.
- **Mobile:** add Flame runtime architecture, offline official levels, touch controls, gameplay rules, QR/PIN resolution, validation, and exact-snapshot play.
- **Integration and delivery:** add end-to-end flows, security and privacy controls, public deployment, monitoring, accessibility work, and course evidence.

Future work must follow the MVP and Implementation Guide rather than treating this overview as a replacement product specification. Toolchain or dependency changes should follow the living [Foundation Maintenance Notes](./FOUNDATION_MAINTENANCE_NOTES.md).
