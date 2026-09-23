# Local Paper Workshop evidence — 2026-09-08

These are actual screenshots and a downloaded map from the local Vite editor, operated through computer-use browser tools. They are not design mockups. The browser used its current viewport (1280 × 720 initially; the later app window was 1009 × 1066); no screenshot-specific size override was applied.

## Verified browser journey

1. Opened the initial floor/start/exit sheet at `http://127.0.0.1:5173/`.
2. Dragged a seven-cell solid platform, visually verified it, undid the whole stroke, visually verified its removal and redid it.
3. Drew a second six-cell platform and a four-cell one-way ledge.
4. Searched the catalogue for Tilt rail, placed its 3 × 1 footprint at (11,9), edited speed from 96 to 128 and moved it as a whole to (14,8). The inspector showed activation origin moving from (9,7) to (12,6), and track columns moving from [11,17] to [14,20].
5. Reloaded the page and observed the restored map and local-recovery status.
6. Opened a second real tab. A title change in the first tab caused a conflict in the second. Its further title edit remained in memory without overwriting the first tab's saved draft. Reloading the first tab preserved `Paper workshop · local QA`.
7. Clicked Export JSON. The browser's download-event waiter timed out, but the actual file was independently found at `/Users/LITC/Downloads/Paper-workshop-local-QA.v2.json`, copied here as `authored-map.v2.json`, parsed and checked using the contracts package. This separates a successful disk artifact from the failed event waiter.
8. Opened a New sheet, confirmed zero components, then imported that exact exported artifact through the real file chooser. The restored map had three components, the rail at (14,8), and speed 128. The browser console showed no captured warnings/errors at the final check.

The native file-chooser tool call took unusually long to return. The import's eventual result was observed; no claim is made that this measured normal application import latency.

## Artifacts

- `workshop-map.png`: restored map after the real export/new/import cycle.
- `rail-inspector.png`: restored multi-cell rail, activation area, dimensions and speed in the actual inspector.
- `cross-tab-conflict.png`: second-tab conflict with its local unsaved title intact.
- `authored-map.v2.json`: real exported map, containing 45 solid cells, 4 one-way cells and 3 components. Canonical UTF-8 length: 13,711 bytes. Canonical SHA-256: `552993f42d1f8c4a9c5375687911956dc178a2883eaab41f1786a407b2859645`.

## Limits

This is editor authoring/recovery evidence. The map passes V2 playable-document prerequisites, but is not a verified campaign level and has not run in a mobile V2 runtime. The renderer uses procedural paper symbols; this is not the three-map production-art gate. Backend account saves, immutable snapshot sessions, publication and result submission remain to implement. The 29 Web tests include model/persistence tests plus DOM input tests with a mocked Canvas; those mocks are not visual or native hardware evidence.
