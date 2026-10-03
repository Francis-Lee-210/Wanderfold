# Theme authoring integration browser evidence

The final run passed **20/20 scenarios**: ten in Chromium and ten in WebKit. It ran from `2026-10-03T12:16:33.288Z` to `2026-10-03T12:16:56.968Z` against the current working tree based on `2759f1660a69baba5737d75468c0a563bd1aed6a`. [browser-results.json](browser-results.json) records the exact assertions and 21 source/compiled-contract SHA-256 values before and after the run; every value matched. [browser-check.txt](browser-check.txt) is the command output.

## Reproduce

```bash
SWAYBOUND_NODE_BIN='/Users/LITC/Documents/COMPSCI 734/3-Assignment/project-implementation-journalocracy/.cache/toolchains/node-v24.20.0-darwin-arm64/bin' THEME_AUTHORING_EVIDENCE_DIRECTORY='/Users/LITC/.codex/worktrees/99e2/project-implementation-journalocracy/docs/evidence/2026-10-04-worktree-integration/theme' bash scripts/node-tool.sh node apps/web/scripts/theme-authoring-browser-check.mjs
```

The harness also passed `bash scripts/node-tool.sh node --check apps/web/scripts/theme-authoring-browser-check.mjs`. Both generated source fixtures and both expected editable copies were independently parsed with the built contracts before the browser run.

## What the browser run proves

Each engine checks the eight scene choices, the three reviewed palette counts (15/14/11), excluded search results, explicit cave/outdoor behavior, Alpine fixed width and editable height, real mountain module draws, and Round Door painting. The two compatibility scenarios per engine use the actual Import JSON control, File → Export JSON downloads, Undo/Redo buttons and theme dialogs.

The earlier four failures were stale harness expectations: mutable import intentionally adds a separate moving-component upgrade after the raw import. The corrected assertions distinguish those two states and compare every field; no production code was changed for this correction.

| Step | Exact expected state |
|---|---|
| Import | Only `railPlatform`, `pressureLift`, `ferryPlatform`, and `tiltElevator` v1 become v2 with `activation:null`. |
| One Undo | The raw imported V2 document, including all four original activation regions. |
| One Redo | The exact editable copy produced immediately after import. |
| Theme Cancel | The exact current editable copy. |
| Theme Apply | Only the requested scene/background metadata changes; one Undo restores the editable copy. |
| Legacy Alpine before Adopt, after upgrade Undo/Redo, and after adoption Cancel | Exactly 64×18, `alpine-storm`, no `alpineBackground`. |
| Legacy Alpine explicit adoption | 32×18 with `mountain-modules-v1`; in-bounds layers, entities, parameters, channels and links preserved; one Undo restores the 64×18 no-background editable copy. |

Full equality assertions cover geometry, tracks, nondefault parameters, title, terrain, both decoration layers, channels and a nonempty signal link. A legacy v1 `windField` remains unchanged despite current support for its separate v2 upgrade. `stabilityBridge` also remains unchanged. Both engines produced identical canonical hashes for matching history states. The 24 actual DOM-exported documents are under [compatibility/](compatibility/); the report links each state with byte and canonical SHA-256 values.

## Source and fixture boundary

The original checked-in authored map is read without modification:

- Source: `docs/evidence/2026-09-08-editor/authored-map.v2.json`
- SHA-256 before and after: `4b02885afbf1dfa670d614f85d8b3729f976045c95bd6525a5a49003fc59ff06`

Two clearly synthetic [fixtures](fixtures/) are derived from that source. They retain its authored terrain and legacy rail, then add the other three moving kinds, legacy wind, a stability bridge, one signal link, and two decoration cells. The Alpine variant widens the same content to 64 columns, chooses `alpine-storm`, and omits background metadata. Both files contain eight entities and four channels. Source bytes remain unchanged after both browsers; full source documents and their hashes are retained alongside the exports.

The account transport is the repository's fictional, in-memory `account-browser-fixture.mjs`. Rendering, editor state, import/export, dialogs and history run in actual Chromium/WebKit with Vite. No real database, Saved Version, public snapshot, mobile device, QR/PIN service, publication or deployment is exercised here. Source-file immutability is verified; immutable API snapshot acceptance belongs to the separate API results. No compiled Dart runtime is loaded by these theme authoring scenarios.

## Interface evidence

Fourteen PNG screenshots are retained: seven per engine. They cover cave without a headlamp, outdoor with a headlamp, Alpine low/normal zoom, Round Door terrain, theme conversion preview and legacy adoption preview. The Chromium conversion and WebKit adoption previews were visually inspected: the dialogs fit the viewport, disclose all six retained out-of-palette components and both retained decoration cells, and show the expected conversion dimensions.

The original 16/20 report and its failure screenshots were preserved outside the repository in `/private/tmp/integration-worktree-recovery/theme-before-compatibility-harness-fix.zip`; they are superseded by this complete final run, not relabelled as passing evidence. The final directory and exact harness source are backed up in `theme-final-evidence.zip` in the same recovery directory, with a separate `.sha256` file.
