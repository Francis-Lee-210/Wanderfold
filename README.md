# Swaybound · 倾光之境

Swaybound is Francis Lee's personal prototype for the group to try locally and
discuss before deciding whether to adopt it. It combines a paper-style mobile
platform game with a desktop level editor and a local account/sharing backend.

**Start with the [Team Playtest Guide](docs/SWAYBOUND_TEAM_PLAYTEST_GUIDE.md).**
It covers cloning, Windows/macOS setup, Android/iPhone testing, the Web editor,
local service connections, known limits and a feedback template.

Source repository: [Francis-Lee-210/Swaybound](https://github.com/Francis-Lee-210/Swaybound).
This is a source-based trial: each person builds and runs their own copy. The
repository does not provide a hosted game, shared online service or installer.
GitHub publication does not change the application's local-only API transport.

## What you can try

| Route | Experience | Requirements |
|---|---|---|
| [Offline App](docs/SWAYBOUND_TEAM_PLAYTEST_GUIDE.md#1-play-the-offline-app) | Story stages, touch movement, device puzzles, settings and local progress | Flutter plus Android tooling, or a Mac with Xcode for iOS |
| [Web editor](docs/SWAYBOUND_TEAM_PLAYTEST_GUIDE.md#2-prepare-the-web-editor) | Create/import an account stage, edit it, export JSON and use **Play here** | Node/npm, Flutter's Dart compiler and Bash; verified local account and backend |
| [Full local workshop](docs/SWAYBOUND_TEAM_PLAYTEST_GUIDE.md#3-run-the-full-local-workshop) | Accounts, saved revisions, phone playtest snapshots/results and reviewed community stages | Web tools plus Python 3 and PostgreSQL 16; supported local device connection |

The bundled campaign currently contains **15 story stages and 4 device labs**.
The author reports manually checking App levels **1-1 through 2-2**; other
levels still need polishing. The current menu skips number 2-2, so include the
stage title and Git commit when reporting results. **The author has not manually
tested the Web side.** Automated checks and earlier simulator/browser evidence
are separate from that statement and from physical-device acceptance.

The [release verification record](docs/SWAYBOUND_RELEASE_VERIFICATION.md) records
checks actually performed for this trial. Windows, WSL and physical sensor
behaviour must not be inferred from a successful Mac build or simulator run.

## Clone and choose a route

```text
git clone https://github.com/Francis-Lee-210/Swaybound.git
cd Swaybound
git rev-parse --short HEAD
```

Clone the whole repository. Mobile uses the sibling `packages/swaybound_sensors`
plugin, and Web compiles the shared game simulation from Mobile source.

Use the project toolchain baseline:

| Tool | Version |
|---|---|
| Node.js | `24.20.0` |
| npm | `11.19.0` |
| Flutter | `3.47.2` stable |
| Dart | `3.13.2`, supplied by that Flutter SDK |
| PostgreSQL | `16`, needed only for the full local workshop |

Install npm dependencies with `npm ci` from the repository root and Flutter
dependencies with `flutter pub get` from `apps/mobile`. For an App-only trial,
Node, npm and PostgreSQL are unnecessary. Follow the guide's platform-specific
steps before running either application: Web's build/start hooks require Bash
and resolved Mobile packages, so Node alone is insufficient.

## Code navigation

| Path | Responsibility |
|---|---|
| [apps/mobile](apps/mobile/README.md) | Flutter/Flame Android and iOS app, campaign, controls and local progress |
| `apps/mobile/lib/gameplay/world` | Pure Dart level/mechanism simulation used by both players |
| [apps/web](apps/web/README.md) | React/TypeScript Paper Workshop, local account views and author tools |
| `apps/web/src/desktop-playtest` | Browser player presentation/input; `desktop-runtime` bridges to the Dart core |
| [apps/api](apps/api/README.md) | Fastify, Better Auth, Prisma/PostgreSQL, snapshots, results and moderation |
| [packages/contracts](packages/contracts/README.md) | Shared JSON schemas, catalogue, validators and fixtures |
| [packages/swaybound_sensors](packages/swaybound_sensors/README.md) | Native iOS/Android sensor bridge |
| [art/paper-theatre](art/paper-theatre/README.md) / [art/audio](art/audio/README.md) | Shared editable artwork and original game audio |
| `docs` | Playtest instructions, design references, reviews and dated evidence |

Web, API and contracts are npm workspaces. Mobile and its sensor plugin are
separate Flutter packages. Internal `@journalocracy/*` package names and some
platform identifiers retain the project's earlier foundation naming.

## Development checks

After completing the relevant setup in the playtest guide, run the JavaScript
and TypeScript suite from the repository root:

```bash
bash scripts/node-tool.sh npm run check
bash scripts/node-tool.sh npm run test:desktop-playtest --workspace @journalocracy/web
```

The wrapper commands above use the prepared macOS/Linux Node toolchain. In a
shell already using the pinned Node/npm, the corresponding `npm run ...`
commands work directly. Mobile checks run separately from `apps/mobile`:

```text
flutter analyze
flutter test
```

The API also has a separate PostgreSQL integration suite; the [backend
README](apps/api/README.md#verify) documents migration and test commands.
Passing these checks does not establish phone sensor behaviour, touch comfort,
all-level playability or online deployment.

Keep local environment files, credentials, databases, signing settings,
dependencies and generated build output out of commits. iPhone testers use
their own signing team; see the guide before changing Xcode settings.

## Further reading

- [Swaybound Mechanism Design Preview — English artwork and issue planning](docs/SWAYBOUND_MECHANISM_DESIGN_PREVIEW.md)

- [Team Playtest Guide](docs/SWAYBOUND_TEAM_PLAYTEST_GUIDE.md)
- [Release verification](docs/SWAYBOUND_RELEASE_VERIFICATION.md)
- [Codex Security scan and coverage note](docs/evidence/2026-09-15-release-security/README.md)
- [Player review](docs/SWAYBOUND_PLAYER_REVIEW.md), [code review](docs/SWAYBOUND_CODE_REVIEW.md) and [course functionality review](docs/SWAYBOUND_COURSE_FUNCTION_REVIEW.md)
- [Campaign guide](docs/SWAYBOUND_CAMPAIGN.md)
- [Workshop editing guide](docs/SWAYBOUND_WORKSHOP_GUIDE.md)
- [Local backend setup and recovery](docs/SWAYBOUND_LOCAL_BACKEND.md)
- [Community/version/result flows](docs/SWAYBOUND_COMMUNITY_GUIDE.md)
- [Sensor interaction](docs/SWAYBOUND_SENSOR_INTERACTION.md)
- [Chinese master plan](docs/SWAYBOUND_MASTER_PLAN_ZH.md) and [English implementation companion](docs/SWAYBOUND_IMPLEMENTATION_PLAN.md)
- [Implementation history and dated evidence](docs/SWAYBOUND_EXECUTION_LOG.md)
- [Foundation maintenance](docs/FOUNDATION_MAINTENANCE_NOTES.md) and [contribution guidelines](CONTRIBUTING.md)

The planning and foundation documents retain their historical context. This
README and the Team Playtest Guide describe the current personal-repository
trial; adopting the prototype as the group's project remains a group decision.
