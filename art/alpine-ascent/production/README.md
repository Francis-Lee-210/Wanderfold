# Alpine gouache production pack

Issue #55. Production follows the P1 selection recorded in `../p1/SELECTION.md` and the user's 2026-09-29 approval of every current direction. The short ochre parka (B), diamond hood, professional Sherpa equipment and opaque gouache treatment remain the visual baseline.

`masters/` contains original AI-generated PNGs. `sources.json` records the image tool, source output, exact prompt and approved references for each image. The originals are copied without raster modification; named frames and terrain anchors live in the generated manifest. Original synthesized ambience is produced by `scripts/alpine/build-audio.py`. No third-party photograph, recording or asset-store artwork is included.

From the repository root, after the documented toolchain preparation:

```sh
bash scripts/node-tool.sh node scripts/alpine/build-art.mjs
bash scripts/node-tool.sh node scripts/alpine/build-art.mjs --check
python3 scripts/alpine/build-audio.py --check
```

Both clients receive byte-identical artwork and manifest hashes. Rain props remove the snow carried by the snow variant. Camp movement supplies independent NPC poses and separate four-phase NPC/hero walk cycles. The official scene plates and paired hospitality poses are not editor components. Web loading excludes those scene files.

The current second playtest revision contains **23 masters and 80 named frames**. The first revision's 17 masters remain intact. Six new originals made with the built-in `image_gen` tool provide independent four-phase hero/NPC strides, three different mountain crags, a cliff pocket/loose chunk/natural climbing holds sheet, braced uphill/sliding hero poses and three bird wing phases, plus a painted sky extension for the higher summit framing.

Exact prompts are in `prompts/` and recorded in `sources.json`. `sceneFeet` and `scenePivots` store individually measured foot/seat and hip anchors. Runtime code composites and blends these original sources; there is no raster post-editing of the saved masters. Different returned image sizes are handled by measured source rectangles. Earlier scene masters remain for provenance. Cinematic sky, actor and camp files are excluded from the Web editor asset loader; reusable terrain/hazards/storm poses use the same files on both clients.

Concept approval is not runtime acceptance. Runtime screenshots, traversal results and outstanding physical-device checks belong to `docs/ALPINE_PRODUCTION_WORKLOG.md` and the implementation evidence, not to the generation record.
