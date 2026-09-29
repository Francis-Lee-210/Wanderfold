# Alpine gouache production pack

Issue #55. Production follows the P1 selection recorded in `../p1/SELECTION.md` and the user's 2026-09-29 approval of every current direction. The short ochre parka (B), diamond hood, professional Sherpa equipment and opaque gouache treatment remain the visual baseline.

`masters/` contains original AI-generated PNGs. `sources.json` records the image tool, source output, exact prompt and approved references for each image. The originals are copied without raster modification; named frames and terrain anchors live in the generated manifest. Original synthesized ambience is produced by `scripts/alpine/build-audio.py`. No third-party photograph, recording or asset-store artwork is included.

From the repository root, after the documented toolchain preparation:

```sh
bash scripts/node-tool.sh node scripts/alpine/build-art.mjs
bash scripts/node-tool.sh node scripts/alpine/build-art.mjs --check
python3 scripts/alpine/build-audio.py --check
```

Both clients receive byte-identical artwork and manifest hashes. Rain props remove the snow carried by the snow variant. Camp movement supplies independent NPC poses and a three-pose walk cycle. The official scene plates and paired hospitality poses are not editor components. Web loading excludes those scene files.

The first playtest revision contains **17 masters and 58 named frames**. Four new originals, generated with the built-in `image_gen` tool, supply the corrected rightward camp walk and greeting, six right-facing summit poses, the fully risen sun plate and one continuous avalanche plume. Exact prompts are in `prompts/` and recorded in `sources.json`. `sceneFeet` stores individually measured foot/seat baselines; the summit sheet uses measured row boundaries instead of cutting boots at an assumed square grid. Earlier masters remain as provenance, while the active manifest selects the corrected frames.

Concept approval is not runtime acceptance. Runtime screenshots, traversal results and outstanding physical-device checks belong to `docs/ALPINE_PRODUCTION_WORKLOG.md` and the implementation evidence, not to the generation record.
