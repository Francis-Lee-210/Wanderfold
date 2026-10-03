# Theme map editor implementation and verification

Implementation branch: `codex/theme-map-editor`, based on React Router main
`0910d013986c38a8c148d33bd8bea3f93ca92785`.
The existing Pixel retirement changes are retained. Paper Theatre keeps its
current entry. The attached asset-usage checklist informs theme unions; its
deletion suggestions are not execution instructions.

**Current acceptance state:** client implementation is ready for review. The
user approved the existing database CHECK expansion; it is applied to the
dedicated test and local app databases; all 98 API integration tests pass in the
dedicated test database. The selected
`wanderfold.app` host already responds from an existing Render candidate.
The new theme implementation is not deployed there; the user will supply
platform access after the remaining modifications. Physical phone QR/PIN
completion and publication acceptance have not been performed. Browser fixtures
and synthetic protocol reports remain separate from those acceptance checks.
The user clarified that another team member is already implementing phone
QR/network connectivity and has not pushed it. This branch retains the existing
transport and does not duplicate that work. Its document/runtime handoff is in
the [playtest protocol](../../SWAYBOUND_PLAYTEST_PROTOCOL.md#theme-integration-handoff).

## Implemented behavior

| Theme | Scenes | New entity kinds, including the three markers | New dimensions |
| --- | --- | --- | --- |
| Cave | Outdoors, Cavern | 15 | 32×18, adjustable width/height |
| Alpine | Rain, Snowline, Storm, Cliff | 14 | 32×64, fixed width 32, height 12–512 |
| Round Door | Pastoral, Volcanic | 11 | 32×18, adjustable width/height |

Terrain and erasure remain common. Palette categories, search, click, drag and
model commands share the theme policy. Mixed unsupported pastes fail atomically.
Old components and decoration layers remain editable/removable and survive
import, recovery and undo. Theme conversion previews retained components and
cropped paint, blocks structural loss, and applies as one undo operation.
Legacy Alpine maps retain dimensions/rendering until explicit module adoption.
Explicit Cave scene IDs override headlamp inference; absent legacy IDs retain
that inference and their original canonical identity.

Twenty separate generated Alpine frames use the same frozen grid layout in
TypeScript and Dart. Top/bottom caps are four rows, A/B middles eight rows,
connectors one row. Consumers draw visible modules and neighbours, reuse decoded
frames, and account for in-flight decodes within the 24 MiB cache. No runtime
allocates a full-height mountain bitmap or generates geometry from scenery.
See [sources, prompts and export provenance](../../../art/alpine-ascent/mountain-modules-v1/README.md).

Round Door ordinary painting uses existing campaign artwork through an
independent map painter. Web now exports/acquires the pastoral background,
ordinary traveller and whitelisted mechanism assets already used by Mobile.
Official story controllers and assets remain separate. Cave and Round Door
retain old decorations; ordinary Cave exits and physical Round Door rockfall
bodies remain visible. The corresponding pixel/drawing regressions are retained
in the Mobile/Web tests.

Mobile world headlamp, slide, swarm, storm and piton inputs reuse permission,
calibration and foreground ownership. Station ground eligibility remains
separate. Pack-specific runtime manifests validate components/backgrounds in
API snapshot creation, submission, review, public grants and Mobile entry;
camera retirement and the existing Paper support boundary remain.

## Verification boundaries and evidence

The [browser report](browser-results.json) records real Vite source and actual
Chromium/WebKit canvas/DOM interactions. Its account and draft HTTP transport
is intercepted by the existing fictional account fixture. It does not prove
database persistence, native gameplay, remote deployment or a phone completion.
Each screenshot is linked from the report. The rain proof below uses current
runtime frames and the shared layout at 12, 17, 31, 64, 65 and 512 rows; the
512-row case contains three bounded windows, not a full-height allocation.

![Rain module height proof](rain-prototype-heights.png)

Reproduce the static proof after the contracts build:

```sh
python3 scripts/alpine/render-module-proof.py
```

The required command results and HTTP summaries are recorded in
[verification-results.json](verification-results.json). Logs use the pinned
Node 24.20.0 and Flutter 3.47.2/Dart 3.13.2 through their repository wrappers.
In this managed worktree, `SWAYBOUND_NODE_BIN` and `SWAYBOUND_FLUTTER_SDK` point
to the already installed primary-checkout toolchains; no dependency versions or
lockfiles were changed. Flutter's writable config directory was under `/private/tmp`.

The initial integration suite had 95 passes and three new-theme failures at
snapshot insertion. The pre-existing `playtest_snapshot_versions` CHECK admitted
only Paper and historical Pixel. After explicit user approval, the
[constraint migration](../../../apps/api/prisma/migrations/20261003000000_theme_snapshot_capabilities/migration.sql)
was applied to `swaybound_test` with `db:migrate:test`. It adds Cave, Alpine and
Round Door within one transaction, without tables/columns or document/hash
rewrites. The full integration rerun passed all 98 cases, including saved
versions, QR/PIN, independent fictional review and fixed public versions for all
three themes. Those reports are synthetic protocol fixtures, not phone gameplay.
After that validation, the same migration was successfully applied to the local
`swaybound` app database. The [test migration log](database-migration.txt),
[local app migration log](local-app-migration.txt) and
[integration log](api-integration.txt) record the commands and outcomes. No
production database was contacted or migrated by this task.

Existing actual HTTP checks pass for Paper: author draft save/conflict,
playtest PIN/token resolution and result persistence, independent publication
review, fixed public versions and version-correlated reports. Reports submitted
by those scripts are explicitly synthetic. Publication uses isolated port 3011
because another listener occupies its default 3001; the existing listener was
left running. An initial authentication 429 expired normally before the rerun;
rate limits were not disabled or reset.

The new [three-theme HTTP report](theme-http-results.json) records 74 requests
against an isolated loopback listener on port 3012 and `swaybound_test`. Cave,
64-row Alpine with its versioned background, and Round Door each pass Saved
Version capture, independent PIN/QR-token grants, synthetic temporary receipts,
self-review denial, approval by a different fictional moderator, fixed public
grants/results and ownership checks. Editing the draft scene/title, including
removing the draft's Alpine background field, leaves the earlier Saved Version,
playtest document/hash/background and public version unchanged. Three disposable
accounts and local mail captures are cleaned up. No real phone or human review
is represented by these receipts.

Run it after building contracts/API and loading the documented local environment:

```sh
bash scripts/node-tool.sh node apps/api/scripts/theme-chain-http-smoke.mjs
```

The script requires `TEST_DATABASE_URL` to name the dedicated loopback
`swaybound_test` database. It rejects a different target and does not use the
production host. The new script's syntax check and focused API lint also pass.

Independent read-only probes checked 11 existing/new fixtures for identical
canonical JSON/SHA-256 through recovery, import and undo; legacy Alpine remains
freely sized until explicit adoption. Actual compiled Dart produced a lethal
Round Door rockfall, whose removal changed production draw commands after the
rendering fix. Flutter pixel probes confirmed that moving both ordinary Cave
exits and adding retained decorations changes output. These are local runtime
checks, without a physical-device claim.

## Remaining acceptance

1. After the other team member pushes the phone connection work, integrate it
   with the existing deployment stack and this branch. Preserve the current
   React Router, theme parsing, reviewed runtime profiles and native art; verify
   the combined builds and protocols.
2. Release the verified source and CHECK migration to the existing
   `wanderfold.app` service after platform access is supplied. The responding
   previous candidate does not prove the new themes are deployed.
3. For each theme on a real phone: save a draft, resolve QR and PIN, complete the
   map, observe its correlated author receipt, submit and have a different
   reviewer approve, then play its fixed public version and observe that receipt.
4. Exercise microphone/motion/compass permission refusal, unavailable hardware,
   calibration, pause, background/focus loss, death and retry. Inputs must stop
   on release and resume only for an eligible foreground mechanism. Old station
   mechanisms must still require their original ground/deck conditions.
5. Change the draft scene/title/route while an old playtest and public grant
   exist. Their document, background, hash and result ownership must continue to
   refer to the original version. Regress Paper, old Alpine and official scenic
   sequences, including teaching hints and menu behavior.

An available/paired phone is not an acceptance receipt. No install, real phone
playthrough, independent human review, deployment, push or merge is claimed here.
