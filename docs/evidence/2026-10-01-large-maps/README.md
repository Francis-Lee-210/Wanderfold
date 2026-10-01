# Large map capacity evidence

Issue #71 / W06 replaces ordinary per-axis map limits with a 16,384-cell budget,
while preserving the independent 512 KiB canonical document ceiling. See
[ADR 0006](../../adr/0006-bound-authoring-by-resource-budget.md).

The source-only implementation overlay was measured on macOS arm64 with pinned
Node 24.20.0. [Raw measurements](contract-measurements.json) contain five warm-ups
and twenty samples per document. `node packages/contracts/scripts/measure-large-maps.mjs`
reproduces the validator measurement after contracts have been built.

| Document | Cells | Canonical bytes | Validation p95 |
| --- | ---: | ---: | ---: |
| 512 × 32 | 16,384 | 361,019 | 5.37 ms |
| 1024 × 16 | 16,384 | 361,020 | 4.70 ms |
| 16 × 1024 | 16,384 | 361,020 | 4.51 ms |
| 1365 × 12 | 16,380 | 360,932 | 4.65 ms |
| 254 rails with eight long points each | 16,380 | 448,694 | 6.95 ms |

Focused source checks cover extreme dimensions, exact dense counts, canonical
byte overflow, interior/edge rail collisions, invalid folding footprints,
bounded diagnostics, unchanged historical hashes, derived UI limits, transactional
resize/undo, complete viewport fitting, cached overview reuse and trusted
Glowworm parsing. The real HTTP/PostgreSQL test file and compiled Dart smoke
harness are included for integration acceptance in the original checkout.

These validator timings are not browser interaction, database latency, whole
simulation frame-time or physical-device evidence. Record those runs and their
exact commands separately when completed. No native build, deployment or
external account was used for this capacity measurement.

## Integrated parent acceptance

The original team checkout integrated W01/W03/W04/W05 before applying W06.
Pinned Node/npm and Flutter 3.47.2 were used; no native build was run.

- `npm run check`: passed, Web 284, API 8, Contracts 58; generated catalogue/
  fixture drift, lint/typecheck, actual shared-runtime and production builds passed.
- `flutter analyze --no-pub`: no issues. `flutter test --no-pub`: 886 passed,
  one pre-existing skipped test. No iOS build or Android CI was invoked.
- Full isolated PostgreSQL/API suite: 71 passed. Five focused capacity tests
  then passed with additional maximum-size Saved Version capture/restore, exact
  fixed content and unchanged original phone snapshot assertions.
- `node apps/web/desktop-runtime/large-map-smoke.mjs`: all four aspect ratios
  and the 254-long-rail map reached the far-edge goal with zero deaths; restart,
  pause and dispose checks passed. See [compiled-runtime.json](compiled-runtime.json).
- `node packages/contracts/scripts/measure-large-maps.mjs`: completed on the
  integrated checkout; [raw repeat](integrated-contract-measurements.json). These
  observations are capacity measurements, not enforced latency thresholds.
- `node apps/web/scripts/large-map-browser-check.mjs`: both Chromium and WebKit
  passed four large dimensions and invalid resource guards. Whole-map Fit draws
  the cached structural overview; actual wheel/pan/paint edits terrain and both
  decoration layers at the far edge. Export and fixture save/reload compare all
  cells exactly; actual browser keyboard input completes the compiled Dart run.
  Invalid area/byte input preserves document, history, recovery and dirty state.

[Browser results](browser-results.json) include source/runtime hashes and action
observations. Its owner-bound save transport is intercepted in memory; real API
/PostgreSQL acceptance is the separate 71-test suite and focused capacity test.
Browser interaction timings include automation and are not frame benchmarks.
The parent inspected long/tall overview and far-edge images. WebKit wheel input
rounds deltas; the harness uses observed camera coordinates after checking the
requested detail zoom within 2%, keeping document/runtime assertions exact.

![Long map overview](chromium-1024x16-whole-map-overview.png)
![Tall map overview](webkit-16x1024-whole-map-overview.png)
![Far-edge detailed editing](webkit-1365x12-far-edge-detail.png)

New enlarged maps require the updated Web/API/Dart parser. The shared dense
format and hashes remain unchanged. Native device frame time, physical sensors,
external email (W02 deferred), deployment, independent team review and merge
remain separate gates.
