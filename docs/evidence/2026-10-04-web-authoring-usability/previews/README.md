# Authoring appearance previews — 4 October 2026

**Passed: 6/6 journeys in Chromium and WebKit.** The final run includes eight
creation Scenes per engine, 13 saved-card fixtures per engine, control-overlap
and fallback bounds checks, extreme-size overviews, newer-revision metadata,
download/hash retries, artwork retry and stable completed Alpine snapshots.

The [machine report](browser-results.json) records HEAD `1d70d242`, the actual
ephemeral Vite origin, all fixture identities, canvas pixel hashes, source
SHA-256 values, geometry and 52 screenshots. At capture time the tested changes
were uncommitted on `feat/web-authoring-usability`; the application, tests and
browser harness were subsequently saved in local commit **`81ae0be`**. The
original report HEAD is preserved. Its before/after source hashes are equal
and identify the tested file contents, including the separately built outputs.

## Commands and scope

From the repository root, after Contracts and the runtime were built:

```sh
THEME_AUTHORING_PREVIEWS_ONLY=1 bash scripts/node-tool.sh node apps/web/scripts/theme-authoring-browser-check.mjs
```

Exit **0**. The script serves the actual Web working tree on an ephemeral
loopback Vite port. Fictional verified authors and owner-bound draft GETs are
intercepted by `preview-browser-fixture.mjs`. The gallery files are archived
under [fixtures/](fixtures/). It does not use the user's port-5173 editor,
browser recovery draft, running account service or database. Other network
origins are blocked; no draft is written. Canvas/image instrumentation observes
the existing renderer without changing its arguments or results.

The retained regular theme harness now explicitly opens **Theme and scene**
and Inspector **Advanced**, and launches **Play → On this computer**. Those
legacy/import/shared-mechanism journeys are outside this previews-only run.
This report does not claim physical phone sensors, real save/publication/QR/PIN
service acceptance or deployment. The combined repository and authoring checks
are recorded in the [parent evidence](../README.md).

## Scene matrix

Each creation illustration uses the existing scene art. Each saved picture and
label comes from the same hash-checked server document. Representative cavern/
outdoor, rain/snow and pastoral/volcanic pairs have different canvas pixel
hashes. Every creation illustration fits its form without covering Name,
Theme, Scene or Create.

| Scene | Chromium | WebKit |
| --- | --- | --- |
| Glowworm · cavern | [Create](chromium-create-preview-glowworm-cave.png) / [Saved](chromium-saved-preview-glowworm-cave-0.png) | [Create](webkit-create-preview-glowworm-cave.png) / [Saved](webkit-saved-preview-glowworm-cave-0.png) |
| Glowworm · outdoors | [Create](chromium-create-preview-glowworm-outdoor.png) / [Saved](chromium-saved-preview-glowworm-outdoor-1.png) | [Create](webkit-create-preview-glowworm-outdoor.png) / [Saved](webkit-saved-preview-glowworm-outdoor-1.png) |
| Alpine · rainy foothills | [Create](chromium-create-preview-alpine-rain.png) / [Saved](chromium-saved-preview-alpine-rain-2.png) | [Create](webkit-create-preview-alpine-rain.png) / [Saved](webkit-saved-preview-alpine-rain-2.png) |
| Alpine · snowline | [Create](chromium-create-preview-alpine-snow.png) / [Saved](chromium-saved-preview-alpine-snow-3.png) | [Create](webkit-create-preview-alpine-snow.png) / [Saved](webkit-saved-preview-alpine-snow-3.png) |
| Alpine · upper mountain | [Create](chromium-create-preview-alpine-storm.png) / [Saved](chromium-saved-preview-alpine-storm-4.png) | [Create](webkit-create-preview-alpine-storm.png) / [Saved](webkit-saved-preview-alpine-storm-4.png) |
| Alpine · climbing wall | [Create](chromium-create-preview-alpine-cliff.png) / [Saved](chromium-saved-preview-alpine-cliff-5.png) | [Create](webkit-create-preview-alpine-cliff.png) / [Saved](webkit-saved-preview-alpine-cliff-5.png) |
| Round door · pastoral | [Create](chromium-create-preview-round-door-pastoral.png) / [Saved](chromium-saved-preview-round-door-pastoral-6.png) | [Create](webkit-create-preview-round-door-pastoral.png) / [Saved](webkit-saved-preview-round-door-pastoral-6.png) |
| Round door · volcanic | [Create](chromium-create-preview-round-door-volcanic.png) / [Saved](chromium-saved-preview-round-door-volcanic-7.png) | [Create](webkit-create-preview-round-door-volcanic.png) / [Saved](webkit-saved-preview-round-door-volcanic-7.png) |

## Saved consistency, extremes and recovery

Each gallery contains eight explicit Scenes, a 16 × 1024 map, a 1024 × 16 map,
a listed revision 1 whose GET returns revision 2, one first-read HTTP failure
and one first-read content-hash mismatch. Both engines observed exactly **two
preview GETs at most in flight** and **15 reads** including the two retries.
Revisiting the first card reused its account cache with one total GET.

The newer GET advances the title, Scene, revision and picture together. The
saved wide/tall maps fit completely and say **Whole map overview**. Download
and hash failures keep Open stage enabled; retry restores the validated
picture. Artwork failure keeps Create enabled, fits the reserved form height,
retains reachable Retry, and recovers to actual rendered artwork.

| Case | Chromium | WebKit |
| --- | --- | --- |
| Tall whole-map overview | [Image](chromium-saved-preview-glowworm-cave-8.png) | [Image](webkit-saved-preview-glowworm-cave-8.png) |
| Wide whole-map overview | [Image](chromium-saved-preview-round-door-pastoral-9.png) | [Image](webkit-saved-preview-round-door-pastoral-9.png) |
| Newer server revision | [Image](chromium-saved-preview-round-door-volcanic-10.png) | [Image](webkit-saved-preview-round-door-volcanic-10.png) |
| Download failure | [Failure](chromium-saved-preview-failure-11.png) / [Recovered](chromium-saved-preview-glowworm-cave-11.png) | [Failure](webkit-saved-preview-failure-11.png) / [Recovered](webkit-saved-preview-glowworm-cave-11.png) |
| Hash mismatch | [Failure](chromium-saved-preview-failure-12.png) / [Recovered](chromium-saved-preview-round-door-volcanic-12.png) | [Failure](webkit-saved-preview-failure-12.png) / [Recovered](webkit-saved-preview-round-door-volcanic-12.png) |
| Artwork failure | [Failure](chromium-artwork-preview-failure.png) / [Recovered](chromium-artwork-preview-recovered.png) | [Failure](webkit-artwork-preview-failure.png) / [Recovered](webkit-artwork-preview-recovered.png) |

## Alpine cache feedback regression

The first gallery investigation found that several static Alpine canvases
could remain subscribed to the shared 24MB mountain cache, repaint on each
decode and repeatedly evict the other Scenes' modules. That run was stopped;
its [interrupted report](attempts/alpine-cache-loop.json) and
[gallery](attempts/alpine-cache-loop-gallery.json) are retained as incomplete
evidence.

The fix serializes unfinished static Alpine paintings, waits for decoded
modules through a read-only readiness query, then unsubscribes the completed
canvas. A completed picture survives later image eviction. Explicit geometry
changes can queue another snapshot; offscreen/unmounted work is cancelled.
Gameplay rendering and the 24MB budget remain unchanged.

The final browser run mounts four completed Alpine Scenes after cycling the
cache. All four paint counts remain unchanged across 12 idle animation frames,
in both engines. [Chromium](chromium-saved-alpine-snapshots-idle.png) and
[WebKit](webkit-saved-alpine-snapshots-idle.png) show the actual gallery.

Focused checks from `apps/web` passed:

```sh
bash ../../scripts/node-tool.sh ../../node_modules/.bin/vitest run src/editor/view/MapThumbnail.test.tsx src/editor/view/static-alpine-preview.test.ts src/art/alpine-modules.test.ts
bash ../../scripts/node-tool.sh ../../node_modules/.bin/vitest run src/editor/view/MapThumbnail.test.tsx src/projects/ProjectLibrary.creation.test.tsx
```

Results: **3 suites / 11 tests**, then **2 suites / 9 tests** after the final
compact layout/retry change. These include four actual MapThumbnail components,
cache eviction without redraw, queue cancellation, retry and unchanged LRU
ordering. Scoped lint, TypeScript and `git diff --check` passed; the parent
subsequently ran the complete repository check against the final source.
The final UI-polish matrix also passed in Chromium and WebKit against this
same source, including the unchanged requirement that recovery plus at least
160px of the first card remains visible at 1280 × 720.

The previous successful scripted run missed a visual overlap caused by
inherited grid placement, and a tall compact failure placeholder. Its report,
fixtures and screenshots are retained under
[before-preview-layout-fix/](attempts/before-preview-layout-fix/). The final
run adds actual rectangle assertions for those failures; it does not relax
the desktop first-card visibility checks.
