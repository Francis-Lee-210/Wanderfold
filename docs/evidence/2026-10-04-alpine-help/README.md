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
