# Map boundary acceptance

Issue #72 / W07 adds origin-aware map boundaries after the W06 capacity limits.
Exact size, eight snapped edge/corner handles, Fit to content with margin and
four-direction Add space all use Preview → Apply/Cancel and one Undo/Redo step.
The proposed origin is editor state; persisted V2 maps still begin at (0, 0).

## Original-checkout checks

Pinned Node 24.20.0/npm 11.19.0 and the existing Flutter 3.47.2 Dart runtime:

- `npm run check`: Web 298, API 8, Contracts 58 passed. Generated catalogue/art
  checks, lint/typecheck and production builds passed, including compilation of
  the actual shared Dart desktop runtime. No native build was run.
- `node apps/web/scripts/issue50-browser-utils.check.mjs` and
  `node apps/web/scripts/issue50-performance-summary.check.mjs`: 13 passed.
- `node apps/web/scripts/issue50-performance.mjs`: six fresh-page samples,
  three each for representative and 256-object maps. The proposed-boundary
  locator supports both historical origin-zero and current origin-aware UI.
  [Raw performance observations](performance.json) include automation overhead;
  no numerical latency threshold is asserted.
- `node apps/web/scripts/map-boundary-browser-check.mjs`: all nine cases passed
  in Chromium and WebKit. [Raw browser results](browser-results.json) record
  source/runtime hashes and every case's scope and observations.
- `node apps/web/scripts/issue50-browser-journey.mjs`: Chromium and WebKit
  passed real fictional signup/local verification, authoring/save, rendered
  desktop play, fixed phone snapshot with a synthetic client report, separate
  fictional moderator review and unchanged public version after later edits.
  Blocking the runtime request failed closed in both browsers. This automated
  review is distinct from a human teammate's PR approval.
- `apps/api/test/integration/map-boundaries.test.ts`: one focused real
  PostgreSQL/API test passed, with API TypeScript and file ESLint checks clean.
  Independently enumerated portable fixtures match the browser source/rebase
  canonical hashes exactly. A supported initial revision creates fixed phone
  and approved public content; the full vehicle source is saved/captured at
  revision 2, rebased map at revision 3 and source restored at revision 4.
  Both Saved Versions, phone/public HTTP content and database snapshot/version
  rows remain unchanged. The full vehicle map's phone capture returns
  `RUNTIME_UNSUPPORTED` without creating a snapshot or changing the old session;
  the current API phone manifest deliberately omits those vehicle definitions.

The root checks use `bash scripts/node-tool.sh`; the existing pinned SDK is
selected with `SWAYBOUND_FLUTTER_SDK`. Actual browser launch/loopback access
requires the desktop shell's normal macOS permissions.

## Browser observations

The 18-case matrix verifies:

- Left/top expansion from 64 × 48 to 68 × 51 at (-4, -3). Every dense layer,
  object anchor, track point and activation rectangle shifts by (+4, +3).
  IDs, bindings, parameters and link order stay exact; preview retains camera
  and selection. The complete operation is one Undo/Redo step.
- Fit includes all painted layers, full object bodies, folding swing, complete
  swept rail/ferry/elevator footprints and travelling boarding rectangles.
- Equal-size origin translation still changes content; eight pointer handles
  and eight keyboard handles snap by one tile, or ten with Shift.
- Structural cropping is blocked. Paint-only loss requires confirmation.
  Invalid/no-op/cancel proposals preserve document, history, recovery and dirty
  state. Stale revisions require re-analysis and a second explicit Apply.
- A cell-valid 524,406-byte proposal fails the independent 512 KiB budget before
  dense array allocation. Stale byte-budget proposals fail safely too.
- Export and owner-fixture save/reload preserve exact rebased data. Actual
  keyboard movement in the production compiled Dart run reaches the goal with
  zero deaths in both engines; [WebKit runtime trace](rebased-runtime.json).

The browser save transport is explicitly intercepted in memory with a fictional
verified owner. It establishes UI integration, not PostgreSQL/auth acceptance.
The separate real API test above establishes exact authoring persistence and
fixed-history preservation without widening that phone runtime manifest.
No runtime state, physics, clock, command argument or output is replaced by the
observation hooks. OS hardware pointer cancellation/focus loss remains separate
from these desktop pointer/keyboard and source regression checks.

![Left/top expansion preview](chromium-left-top-preview.png)
![Eight snapped handles](webkit-eight-handles.png)
![Complete structural crop blockers](webkit-structural-blockers.png)
![Paint loss confirmation](chromium-paint-loss-confirmation.png)
![Independent byte rejection](webkit-byte-preflight-rejection.png)
![Rebased compiled player completed](webkit-rebased-runtime-completed.png)

External email is deferred as W02. Physical phone sensors, deployment,
independent nonauthor review and merge remain separate acceptance gates.
