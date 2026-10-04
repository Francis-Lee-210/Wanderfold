# Alpine Ascent — P1 concept review

[Open the gallery](index.html) · [Selection record](SELECTION.md) · [Selected style baseline](STYLE_BIBLE.md) · [Visual QA](QA_REPORT.md) · [Stage guide](../../../docs/SWAYBOUND_CHAPTER_5_LEVEL_2_GUIDE.md)

This batch contains **13 current concept boards and 4 retained earlier revisions**. **All 12 direction references are selected:** C01-B plus the 11 other current groups. The user confirmed, in English translation, “Adopt all current directions”; step 2 is complete and the style baseline is frozen. C01-A remains the unselected comparison.

All images were generated with the **built-in image_gen tool**, using existing 5-1 art and the new selected outfit as references. The tool did not report a model identifier. Original PNGs were copied into this workspace without image post-processing; tool originals remain in place. No remote publication, game-runtime change or production export is included.

## Current boards and exact prompts

| ID | Image | Full prompt |
| --- | --- | --- |
| C01-A | [c01-a-alpine-traveller-v1](images/c01-a-alpine-traveller-v1.png) | [Prompt](prompts/c01-a-alpine-traveller-v1.txt) |
| C01-B | [c01-b-alpine-traveller-v1](images/c01-b-alpine-traveller-v1.png) | [Prompt](prompts/c01-b-alpine-traveller-v1.txt) |
| K01 | [k01-rainy-foothills-v2](images/k01-rainy-foothills-v2.png) | [Prompt](prompts/k01-rainy-foothills-v2.txt) |
| K02 | [k02-snowline-torch-v1](images/k02-snowline-torch-v1.png) | [Prompt](prompts/k02-snowline-torch-v1.txt) |
| N01 | [n01-sherpa-mountaineer-v1](images/n01-sherpa-mountaineer-v1.png) | [Prompt](prompts/n01-sherpa-mountaineer-v1.txt) |
| K03 | [k03-warm-camp-v1](images/k03-warm-camp-v1.png) | [Prompt](prompts/k03-warm-camp-v1.txt) |
| S01 | [s01-camp-hospitality-v1](images/s01-camp-hospitality-v1.png) | [Prompt](prompts/s01-camp-hospitality-v1.txt) |
| K04 | [k04-avalanche-blizzard-v1](images/k04-avalanche-blizzard-v1.png) | [Prompt](prompts/k04-avalanche-blizzard-v1.txt) |
| K05 | [k05-protected-cliff-v2](images/k05-protected-cliff-v2.png) | [Prompt](prompts/k05-protected-cliff-v2.txt) |
| K06/S02 | [k06-s02-summit-sunrise-v2](images/k06-s02-summit-sunrise-v2.png) | [Prompt](prompts/k06-s02-summit-sunrise-v2.txt) |
| T01 | [t01-terrain-materials-v1](images/t01-terrain-materials-v1.png) | [Prompt](prompts/t01-terrain-materials-v1.txt) |
| H01 | [h01-reused-mechanisms-v1](images/h01-reused-mechanisms-v1.png) | [Prompt](prompts/h01-reused-mechanisms-v1.txt) |
| H02 | [h02-hazards-protection-v2](images/h02-hazards-protection-v2.png) | [Prompt](prompts/h02-hazards-protection-v2.txt) |

The [manifest](manifest.json) records every version, reference role, tool source path, status, pixel dimensions and checksum. Generated concepts are not proof of collision feasibility, animation correctness or working voice mechanics.

## Local viewing

Open `index.html` directly in a browser, or from the repository root run:

```sh
python3 -m http.server 8768 --bind 127.0.0.1 --directory .
```

Then open `http://127.0.0.1:8768/art/alpine-ascent/p1/index.html`. The gallery has no external dependencies, tracking, uploads or server-side writes. Clicking a board opens its full-resolution PNG. The gallery records the explicit user selection dated 2026-09-29. Production and runtime acceptance remain separate.
