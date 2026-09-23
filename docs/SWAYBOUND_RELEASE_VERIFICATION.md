# Swaybound local-trial verification

Review date: 15 September 2026 (Pacific/Auckland).
Runtime source baseline: `fc512b0957cc92b2db9c4d9fd074c9e3886b2d7a`.

This record supports the personal public source trial at
[Francis-Lee-210/Swaybound](https://github.com/Francis-Lee-210/Swaybound).
Teammates clone the repository and run their own copy using the
[Team Playtest Guide](SWAYBOUND_TEAM_PLAYTEST_GUIDE.md).
The source trial uses branch `chore/prepare-team-playtest`; the existing course
remote is retained separately. No hosted Web/API service or binary installer
is part of this release.

## Changes made for the trial

The pre-existing Xcode project changes were reviewed and committed as
`fc512b0` (`chore(ios): separate local signing from shared app identity`).
The shared project retains the Swaybound bundle identifier and Xcode project
format. A personal development team is supplied through an optional ignored
`Signing.xcconfig.local` file. A teammate can build the simulator without that
file and must choose their own signing configuration for a physical iPhone.
Xcode project syntax, ignored-file handling and effective local build settings
were checked after the split.

The subsequent release changes are documentation: setup instructions and
player, engineering, course-function and verification reports. The agreed
publication condition is completion of the existing-change commit and the
security audit with fixes for confirmed security findings. Non-security
recommendations remain advisory.

## Security result

The Codex Security Standard scan completed with **0 reportable findings**;
there was no confirmed security finding requiring a repair commit. Its
[generated report and canonical artifacts](evidence/2026-09-15-release-security/README.md)
are retained unchanged. The sealed report marks coverage partial because an
earlier pending coverage checkpoint was retained; the accompanying coverage
note reconciles that entry with the completed review packets. The task covered
all 265 inventoried main code-extension files and relevant supporting source,
without claiming exhaustive review of every tracked binary, test or old document.

## Current automated checks

These checks were run against the source baseline above on an Apple Silicon
Mac. Node `24.20.0`, npm `11.19.0`, Flutter `3.47.2` and Dart `3.13.2` were used.
The tested Flutter checkout reports channel `[user-branch]`; its version and
framework revision were `3.47.2` and `d3b14c8769`. SDK installation on other
operating systems was not performed during this review.

Commands below are repository-root commands. On this Mac, native execution
used `arch -arm64 /bin/bash` for the shell wrappers where needed. Local database
commands used this checkout's ignored configuration and dedicated test database.

| Check | Command / result |
|---|---|
| JavaScript/TypeScript workspace checks | `bash scripts/node-tool.sh npm run check` passed: generated-art consistency, lint, type checking, tests and builds. Web: 136 tests in 21 files; API unit tests: 8 in 6 files; contract tests also passed. |
| Flutter static analysis | `bash scripts/flutter-tool.sh analyze` passed. |
| Flutter tests | `bash scripts/flutter-tool.sh test`: **620 passed, 1 skipped**. The skip is the explicitly browser-only case in `test/gameplay/mechanism_station_entry_test.dart`, excluded on the VM. |
| Database integration | `db:migrate:test` followed by `test:integration` in `@journalocracy/api`: **43 tests passed in 4 files**, using the isolated PostgreSQL test database. |
| Shared desktop runtime | `bash scripts/node-tool.sh npm run test:desktop-playtest --workspace @journalocracy/web`: **34 Dart runtime checks passed**, followed by compiled JavaScript bridge checks across 21 V2 maps, 19 stations and the live vehicle controls. |
| npm advisories | `bash scripts/node-tool.sh npm audit --json`: **0 reported vulnerabilities** at the time of the query, including development dependencies. This is a point-in-time registry result, not a dependency-code audit. |

The repository CI workflow currently runs on pull requests and pushes to
`main`. Local check results here must not be presented as a GitHub Actions run
for the trial branch.

## Clean-clone check

A separate temporary clone of `chore/prepare-team-playtest` at the runtime
baseline was used with no copied environment file, database, dependencies,
generated source or private signing override. It reused only the installed
pinned Node and Flutter SDKs through the documented wrapper environment variables.

| Fresh-clone operation | Result |
|---|---|
| `npm ci` | Passed. No registry vulnerabilities reported. npm warned about an unapproved optional `fsevents` install script; the builds below still succeeded. |
| `flutter pub get` | Passed with Flutter 3.47.2 / Dart 3.13.2; lockfile remained unchanged. An initial attempt selected an older global SDK and correctly failed the Dart constraint, then succeeded with the pinned SDK. |
| `npm run build` | All workspaces passed, including generated Prisma source, contracts, Web and the compiled Dart browser runtime. |
| `flutter build ios --simulator --debug --no-codesign` | Passed without `Signing.xcconfig.local`; produced `Runner.app` for the simulator. No physical-device signing or launch was claimed. |
| `flutter build apk --debug` | Passed with the installed Android toolchain; produced `app-debug.apk`. It was not installed or played on a physical Android phone in this review. |

The clean clone remained free of tracked changes after these operations.
This establishes a fresh source/dependency build on the tested Mac; it does
not establish Windows/WSL or physical-device behavior.

## Browser observations

Release QA used Chrome on macOS with Web at `http://127.0.0.1:5173`, the local
API at port 3000 and the local mail viewer at port 8025. It used a separate
fictional account and disposable trial stage, without changing existing maps.

- The anonymous sketchbook opened, and **Play here** displayed the shared
  Dart/JavaScript world and player. Pause, Resume and Return to editor worked.
- Account registration, local verification-mail delivery, verification-link
  handling and login succeeded. No external email was sent.
- A blank database stage was created. Painting a floor, placing a traveller
  start and exit, and saving produced an acknowledged **database revision 2**.
- The saved stage opened in **Play here**. Creating a phone playtest produced
  an active fixed revision 2, QR image, PIN, link and 24-hour expiry. The results
  panel correctly showed that no completion report had arrived.

Keyboard completion was not established: the available automation did not
provide a verified held-key playthrough. Native file selection could not be
completed in the browser automation environment; import/export was not accepted
as verified through that attempt, and this is not classified as an application
defect. A physical phone scan, native sensor run and returned receipt were not
performed in this release QA.

The author's statement that App levels 1-1 through 2-2 were manually checked,
and Web was not manually tested, remains the author's historical self-report.
The agent-assisted browser checks above are separate evidence. The current
campaign's visible numbering skips 2-2; use the stage title and commit in feedback.

## Publication hygiene and review scope

The source tree and 87 reachable pre-documentation commits were inspected for
publication hygiene. A targeted token/private-key pattern pass covered 1,828
unique text blobs. Its matches were reviewed as example placeholders or local
secret-generation code; no matching live credential was found. This is not a
guarantee against every possible secret format. Ignored environment files,
local databases, SDKs, dependencies, build output and private signing overrides
are outside the source publication. Tracked assets, native projects, migrations,
lockfiles, generators and tests remain included.

The [player review](SWAYBOUND_PLAYER_REVIEW.md) deliberately ignores project
requirements and focuses on learning, control, recovery and authoring.
The [code review](SWAYBOUND_CODE_REVIEW.md) identifies four static engineering
edge cases with proposed focused reproductions. Those cases were not silently
treated as failures of the passing suites or changed during this release.
The [course-function review](SWAYBOUND_COURSE_FUNCTION_REVIEW.md) evaluates only
functional expectations, using the current course wording; it excludes
submission and project-management arrangements.

## Remaining acceptance work

Windows/WSL setup, physical Android behavior, full keyboard playthroughs,
later-stage comfort and physical sensor interactions remain unverified here.
The local-only API is a concrete connection limit: a physical iPhone cannot
reach a Mac service through its own `127.0.0.1`; Android USB reverse mapping is
a development route. Device compatibility and the mobile copy that promises
touch alternatives also need attention. See the guide and reviews for the
specific observations teammates should collect.

Passing a build or software suite does not establish all-level playability,
physical-device acceptance, online deployment or a group's decision to adopt
the prototype.
