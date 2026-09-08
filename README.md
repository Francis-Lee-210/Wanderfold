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
