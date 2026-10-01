# Issue #87: novice authoring repairs

This change repairs the editor findings from the 2026-10-01 novice audit,
starting from `main` commit `464efb4` after PR #86 was merged. Its navigation,
pending-input recovery and authoring-check behavior are retained. Avalanche is
explicitly deferred. No engine physics, account schema, catalogue defaults or
application database migrations changed.

## Changes and observed results

| Audit finding | Result | Evidence |
| --- | --- | --- |
| Help text cropped at viewport/panel edges | Fixed portal, flip and clamp; hover/focus, nested scroll, resize, larger text and native modal checks passed in both engines | [Help geometry and contrast](help-visual/README.md) |
| Selected palette label blends into its background | Default, selected, hover, focus and disabled text pairs are readable; selected labels 9.02:1 and metadata at least 4.59:1 | [Computed colors and screenshots](help-visual/browser-results.json) |
| Map settings bury component behavior | Selected properties precede collapsed Map size and boundary controls; Left high / Right high edit the existing slope parameter | [Real first-level journey](first-level/README.md) |
| Checklist is self-reported and does not guide the next action | Blank stages open five actionable steps; document ingredients, rendered preview, route completion and current account acknowledgement are separate | [Browser acceptance](first-level/browser-results.json) |
| Theme choices and direction limits are unclear | Alpine explains its 9 horizontal-route choices; the standard palette explains its 43 choices. Three existing rightward limits are described | [Material and capability scope](materials/README.md) |
| Large component defaults cannot fit the initial map | Next width / Next height and explicit Fit size to map configure both click and drag placement without changing defaults | [Placement API and browser matrix](materials/README.md) |
| A pending dimension is ignored on immediate placement | Four real before cases used height 18 after typing 12; the same four after cases use 12, including drag ghost and commit | [Before](materials/placement-input-before/browser-results.json), [after](materials/placement-input-after/browser-results.json) |
| Mechanism setup lacks a small teaching example | Explicit Tilt rail practice map, one-edit Undo/Redo, adjustable speed/track, stationary gold shore and actual equivalent controls | [Engine and browser checks](first-level/README.md) |
| Title/actions are cramped at 1024 × 768 | Full-width title row, 87.19px header and 8px Export/Play gap; expanded blank-stage guidance retains about 270px canvas at 1024px; below 900px editing actions are hidden | [1024 layout](help-visual/chromium-editor-1024.png) |
| Five non-avalanche sprite lookups may crash | All five were independently reproduced before repair. Explicit vector marks fix their editor paths; 120 after cases and six Play here cases passed | [Before/after material evidence](materials/README.md) |

`rockfall`, `blizzard`, `climbWall`, `piton` and `fallZone` are the only added
authoring marks. No matching missing-sign error occurred in their existing
desktop runtime paths, so those renderers were left unchanged. This does not
establish reliability of all component kinds.

## Actual save and data preservation

The complete journey used production React, the compiled Dart runtime and real
Fastify/PostgreSQL in the existing dedicated loopback `swaybound_test` database.
Each browser created only a new random username-only QA owner and project.
Visible authoring and keyboard play completed the basic route and the edited
Tilt rail practice route with one attempt and zero deaths. Explicit saves,
direct database comparisons, collection reopening and refresh matched the
complete JSON, canonical hash and acknowledged revisions 2 and 3.

Both final QA owners and their projects were removed by exact identity. The
remaining targeted users, drafts and sessions are zero; the temporary API,
Vite listener and scratch directory were stopped/removed. Earlier harness
attempts have their own exact cleanup receipts. No existing service was
restarted or pointed at this branch.

A separate exact-ID read-only application database transaction confirmed that
the original audit Working Draft remains at revision 3 and its Saved Version
`625c5c90-5fa3-4c90-9742-8af32dea3646` retains the original canonical hash:
`4b9925cc74df2ccbe02c84cbc5d7910f06774772ad77ad2a06fc5b9e6665d599`.
See [the preservation result](preservation.json). The original audit directory
was not modified; [selected original screenshots](audit-before/provenance.json)
were copied with SHA-256 provenance for comparison.

## Validation and reproduction

The final `npm run check` passed with pinned Node 24.20.0 / npm 11.19.0 and the
prepared Flutter SDK. It includes 7 local-service tests, shared art/brand/alpine
consistency checks, workspace lint/typecheck, 402 Web tests in 56 files,
8 API unit tests, 58 contract tests, canonical fixtures and all npm workspace
builds. The desktop bundle was rebuilt from unchanged Dart source; its SHA-256
is recorded in the browser/engine reports.

The optional real-browser harness also passed 14 independent resource fault
checks: already-signalled exit, failed spawn, bounded forced termination,
browser setup/diagnostic failures, report I/O failures, and independent cleanup
of its database/process/listener/scratch resources. This later lifecycle patch
does not change the accepted editor journey; the original run fingerprints are
retained and described in [first-level evidence](first-level/README.md).

Chromium and WebKit also passed the existing responsive, project-navigation,
Learn/help lifecycle and resize-dialog checks. The latter fixtures validate UI
boundaries and use fictional HTTP responses; they are separate from the real
database journey above.

```sh
bash scripts/node-tool.sh npm run check
bash scripts/node-tool.sh node --test apps/web/scripts/novice-authoring-lifecycle.check.mjs
bash docs/evidence/2026-10-01-issue87/help-visual/reproduce.sh
bash scripts/node-tool.sh node apps/web/scripts/editor-material-browser-check.mjs after
bash scripts/node-tool.sh node apps/web/scripts/editor-material-playhere-check.mjs
bash scripts/node-tool.sh node apps/web/scripts/editor-placement-input-browser-check.mjs after
bash scripts/node-tool.sh node apps/web/scripts/tilt-rail-runtime-check.mjs
```

For the real database journey, use the explicit ignored environment/API entry
configuration in [first-level reproduction instructions](first-level/README.md).
The script rejects any database outside `127.0.0.1/swaybound_test`, runs no
migration, and never changes the environment file. Source fingerprints and
served runtime hashes record the code actually observed in each phase. Archived
map payloads and fixture request logs use compact JSON; their complete values
and canonical map identities are preserved.

## Deferred and unverified

Avalanche still reaches the missing `sign-avalanche` lookup in the editor and
can produce the previously observed white screen. It was intentionally not
fixed, expanded or isolated in this work. No screenshot of a successful
avalanche interaction is claimed.

Desktop equivalent controls do not establish phone sensor behavior. Native
Safari, physical phones, deployed services, screen-reader acceptance, and a
complete accessibility audit remain unverified. Registration for the QA
journey used the real API, not the registration form. PR approval and merge
remain separate team actions.
