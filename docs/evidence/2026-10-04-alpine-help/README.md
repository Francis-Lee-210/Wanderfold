# Alpine help copy — Issue #123

The Web Learn catalogue previously described Alpine components as imported-only
and unavailable in a horizontal palette, and described Avalanche as a snow
front. The help and Web README now follow ADR 0004's snowball and October 3
ordinary-map editor amendments. Component identifiers, topic links, parameter
labels and runtime rules are unchanged.

## Source

- Branch created from `main` at `11bf9199dc576a0704541db372fa9bf223391fba`.
- `apps/web/src/learn/topics.ts` SHA-256:
  `5569a2428cd4b53b52f821e7becf60104909ceb9fef0bcc3b9ee0b3186ec3dbf`.
- Guidance checked against [ADR 0004](../../adr/0004-alpine-ascent-and-reusable-themes.md),
  [CONTEXT.md](../../../CONTEXT.md) and the current Contracts catalogue.

## Validation

Node 24.20.0 / npm 11.19.0 and Flutter 3.47.2 / Dart 3.13.2 were selected through
`SWAYBOUND_NODE_BIN` and `SWAYBOUND_FLUTTER_SDK`, using the existing pinned SDKs.
Commands ran from the isolated worktree root:

```sh
bash scripts/node-tool.sh npm ci --offline --no-audit --no-fund
bash scripts/flutter-tool.sh pub get --offline --enforce-lockfile
VITEST_MAX_WORKERS=2 bash scripts/node-tool.sh npm run test --workspace @journalocracy/web -- src/learn
VITEST_MAX_WORKERS=2 bash scripts/node-tool.sh npm run check
git diff --check
```

All passed. The focused Learn run passed 9 files / 44 tests. The full root check
passed local-service tests (7), art/Alpine/Round Door consistency checks, lint,
typechecking, Web tests (774), API tests (29), Contracts tests (76), generated
fixture checks and production builds, including the existing shared Dart desktop
runtime build. Dependency lockfiles stayed unchanged.

## Rendered browser checks

The changed working tree was served with:

```sh
bash scripts/node-tool.sh npm run dev --workspace @journalocracy/web -- --host 127.0.0.1 --port 5193 --strictPort
```

Playwright CLI drove Google Chrome at 1440 × 960 and a touch-enabled mobile
viewport resized to 390 × 844. It inspected `/learn#mechanism-avalanche`,
`/learn#mechanism-climbWall` and `/learn#tools`, and searched for `snowball`,
which returned the Avalanche chute chapter. The existing deep links rendered
their intended topics. The screenshots were inspected for readable text and
complete changed sections. Document widths were 1425 / 1440 on desktop and
390 / 390 on mobile; neither viewport had horizontal overflow. Both browser
sessions reported zero console errors and warnings.

WebKit was not checked: the CLI's required `webkit-2368` executable was absent.
These checks cover browser rendering; they do not establish physical phone
sensor behavior or deployed service acceptance.

| Screenshot | View |
| --- | --- |
| [Avalanche](avalanche-desktop.png) | Desktop article: snowball warning, crossing interval and unchanged parameter labels |
| [Climbable rock wall](climb-wall-desktop.png) | Desktop article: available Alpine placement and separate Climb Intent |
| [Tools and palette](tools-desktop.png) | Desktop article: Alpine climbing walls, pitons and hazards |
| [Avalanche on mobile](avalanche-mobile.png) | Complete chapter at 390 × 844 with collapsed chapter index |

## Merge unblock revalidation — 2026-10-04

PR #124's original head `12020eaa` failed Community acceptance twice on GitHub.
Both runs passed PostgreSQL and Chromium; WebKit recorded two private post
`/mine` page errors ending in “due to access control checks”. The unchanged
original source passed one local Chromium/WebKit run during this investigation,
so that pass alone was not treated as a repair.

The old account-switch helper returned after `/me` response headers and a
`networkidle` check. React subsequently remounts the discussion and chains
`/posts/:id/mine` into `/comments/mine`. Another cookie replacement or document
navigation could occur before that chain completed. A temporary deterministic
probe delayed only the new account's `/posts/:id/mine` request by 800 ms and
asserted that its `/comments/mine` response had finished when the helper returned.
The old helper failed that assertion.

Latest main `9fc46724aaf5ecf353a83d7fc0ff6de0ecf3d949` already includes the
account-bound response barrier from `56e2a76`. It was merged normally into this
PR as `ab9caf0e497890fd274061465db88ee05b0d00cc`. The same delayed-read probe
passed, followed by the complete WebKit journey with zero page errors. The helper
waits for the new account's terminal read and response completion before the
next transition. The historical error text does not establish missing CORS
headers; classifying it as cancellation remains an inference. CORS policy and
the strict zero-pageerror assertion were preserved. Temporary instrumentation
was removed. No additional runtime change is introduced relative to main.

The synchronized source still has the `topics.ts` SHA-256 recorded above.
The existing 44 Learn tests passed. A temporary Playwright render check also
passed in Chromium and WebKit at 1440 × 960 and 390 × 844: all three changed
chapter links, `snowball` search, keyboard input and article focus, collapsed
mobile chapter navigation, no horizontal overflow and zero console/page errors.
It used the existing fictional guest-account transport fixture, independently
of the real database journey. [Machine-readable result](recheck.json).

| Additional WebKit evidence | View |
| --- | --- |
| [Avalanche](webkit-mechanism-avalanche-1440.png) | Desktop snowball guidance and preserved parameter labels |
| [Climbable rock wall](webkit-mechanism-climbWall-1440.png) | Desktop Alpine placement and separate Climb Intent |
| [Tools and palette](webkit-tools-1440.png) | Desktop reviewed Alpine palette guidance |
| [Avalanche on mobile](webkit-avalanche-390.png) | Complete chapter at 390 × 844 |

Required checks on the synchronized application source used pinned Node 24.20.0 /
npm 11.19.0 and the existing Flutter 3.47.2 / Dart 3.13.2 SDKs:

```sh
VITEST_MAX_WORKERS=2 bash scripts/node-tool.sh npm run check
VITEST_MAX_WORKERS=1 bash scripts/node-tool.sh npm run test:integration --workspace @journalocracy/api
EVIDENCE_DIR=/private/tmp/pr124-recovery-evidence bash scripts/node-tool.sh npm run test:community-recovery --workspace @journalocracy/web
```

All passed: root check included Web 813, API unit 38, Contracts 76 and local
service 7 tests, art/audio and generated-fixture checks, lint, typechecking and
production builds. The dedicated migrated PostgreSQL 16.13 instance on loopback
port 55440 passed all 113 integration tests. Community recovery passed seven
scenarios in each browser (14 total), covering account recovery/isolation, delayed
replies, read-after-write reconciliation, login return, leave reminders, keyboard
operation, map/report pagination and evidence previews.

The first integration invocation used the root check's `VITEST_MAX_WORKERS=2`;
Vitest applies that environment setting after `fileParallelism:false`, permitting
cross-file fake-clock cleanup to interfere with two playtest tests. The failing
file passed independently in both the original timezone and UTC. Restoring one
worker preserved the repository's intended serial database tests and all 113
passed. No test timeout or assertion changed.

Independent source reviews found no Standards or Spec content blocker. The
updated guidance matches Issue #123 and the accepted ADR; identifiers, labels
and input rules remain unchanged. GitHub checks and non-author approval remain
separate merge conditions, to be verified on the pushed head.

The unchanged real Community acceptance script also passed in both Chromium
and WebKit after the complete checks:

```sh
ISSUE106_API_PORT=3040 ISSUE106_WEB_PORT=5194 ISSUE106_EVIDENCE_DIRECTORY=/private/tmp/pr124-final-community bash scripts/node-tool.sh npm run test:community-browser --workspace @journalocracy/web
```

[Authenticated PostgreSQL browser result](community-recheck.json) records zero
page errors for each browser. The temporary instance and its private local
configuration are stopped/removed after validation; other local databases and
listeners are preserved.
