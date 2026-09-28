# PR #52 workshop review evidence

Captured on 29 September 2026 from the real Web application at `/` in a
1440 × 900 browser viewport. The script opened the browser-only sketchbook
through the home page. Chromium used Ctrl+Z/Ctrl+Y; WebKit used
Command+Z/Command+Shift+Z. Both engines passed category and search-result
drag placement, immediate keyboard undo and redo without clicking the canvas,
and map resize preview, Apply, undo and redo. Both reported zero page errors.

| Flow | Chromium | WebKit |
| --- | --- | --- |
| Selected Journey category and visible shortcut hints | [Screenshot](chromium-categories.png) | [Screenshot](webkit-categories.png) |
| Category component drag preview | [Screenshot](chromium-category-drag.png) | [Screenshot](webkit-category-drag.png) |
| Cross-category search results | [Screenshot](chromium-search.png) | [Screenshot](webkit-search.png) |
| Sway ferry search-result drag preview | [Screenshot](chromium-search-drag.png) | [Screenshot](webkit-search-drag.png) |
| Proposed 16 × 12 resize | [Screenshot](chromium-resize-preview.png) | [Screenshot](webkit-resize-preview.png) |

The local API was not running. Its connection warning is visible in the
captures, while the browser-only sketchbook and all tested editor interactions
remained available. Screenshots show the transient previews; undo and redo
outcomes were asserted in both browser runs.
