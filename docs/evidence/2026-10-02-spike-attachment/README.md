# Directional spike surface attachment

Issue: [#92](https://github.com/UOA-CS734-S2-2026/project-implementation-journalocracy/issues/92).
Captured on 2 October 2026 (Auckland), with Node 24.20.0/npm 11.19.0.
The local `fix/92-spike-surface-snapping` working tree is based on main commit
`f9633a8e37c7782a4d1088ea09a8ef485c78dcdd`. Exact source hashes and the six
browser outcomes are recorded in [browser-results.json](browser-results.json).
This evidence does not establish a commit, pull request, approval or merge.

## Result

All four spike directions require a clear cell with the complete base against
the physical face opposite the tip. Clicking a backing cell or placing within
one cardinal cell can snap to that face; preview and commit agree. Moving,
inspector edits and paste enforce the same rule. Removing or changing backing
is rejected atomically unless the attached spikes are removed or moved with it.
Rejected operations preserve the document, selection, undo/redo and recovery.

Solid terrain supports every direction; one-way terrain supports upward spikes
on its top face. Fixed limestone arches use their exact twelve collision columns,
including the extension to the map ceiling and fractional bottoms. The detailed
canvas, ghosts, culling and cached overview display those same solids. Visible
rock cells can select or erase the arch; invalid ghosts show a red silhouette
even when the authored anchor is outside the viewport. Moving or disappearing
platforms, conditional bridges, diagonal slopes and decorative bounds do not
provide fixed collision faces.

V1/V2 imports, immutable versions and existing floating or embedded spikes retain
their original content. Deliberately repositioning or pasting them uses the new
rule. An embedded spike's old backing cannot be cleared while leaving it floating.
There is no schema, database or Dart collision change.

## Verification

```bash
bash scripts/node-tool.sh npm run check
bash scripts/node-tool.sh npm run test:desktop-playtest --workspace @journalocracy/web
bash scripts/node-tool.sh node apps/web/scripts/spike-attachment-browser-check.mjs
git diff --check
```

All commands passed. The complete project check covered **405 Web tests in 50
files**, **8 API tests**, **63 contracts tests**, **7 local-service tests**, lint,
typechecks, generated-art checks and builds. The existing Vite bundle-size
warning remains. The separate desktop runtime check passed its **38 engine
checks** and compiled production bridge checks.

Both Chromium and WebKit passed all three editor scenarios: four directions
through click/drag and save/reload; attachment to true fixed-rock faces with
visible-mass selection and protected move/erase; resolved selection movement,
paste, protected backing removal, joint deletion and undo/redo. Source hashes
were checked against the final working tree. Independent review found no
blocking issues and verified literal fractional faces and 3,780 combinations
of the rock silhouette.

Browser transport uses an intercepted fictional verified owner and in-memory
revisions. These editor fixtures intentionally omit a start and goal and do not
claim gameplay completion. Their save/reload verifies the UI transport, not a
real API or database write. The compiled runtime hash in the browser report is
file metadata; the editor scenarios do not invoke that runtime. Real accounts,
maps, email and publication were not modified by the acceptance harness.

## Visual evidence

- [Four attached terrain faces](four-attached-faces.png)
- [Left/right spikes on visible fixed-rock faces](fixed-rock-side-attachment.png)
- [Backing erasure rejected with the map retained](unsupported-erasure-blocked.png)
- [Atlas ceiling and side-wall samples](atlas-attached-cards.png)

The parent visually inspected the final terrain, rock and atlas screenshots.
The standalone companion atlas remains at `Swaybound-Material-Atlas/index.html`
next to this repository. Its 18 left/right samples cover nine theme views and
were captured from pinned main `f9633a8`; the nine corrected downward samples,
other original material snapshots and usage classification are retained. Each
spike detail distinguishes the locally implemented rule from the pinned artwork.

[Atlas browser results](atlas-browser-results.json) record Chromium/WebKit checks
for exact sample matching, all four details, desktop/390px layouts, image decoding,
zero external requests and zero page errors. The atlas still contains 53 items,
nine views, 90 parameters and 27 preserved warm samples. These checks do not
refresh the original whole-catalogue usage snapshot. The delivered HTML SHA-256
is `6593f919352e92e8c3fa65f9e261a02eaa58a3c56daf373f4cedf46b36ec456a`.
