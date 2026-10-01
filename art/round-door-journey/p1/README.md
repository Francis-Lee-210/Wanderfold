# Beyond the Round Door — P1 concept review

[Open the gallery](index.html) · [Selection](SELECTION.md) · [Draft style baseline](STYLE_BIBLE.md) · [Visual QA](QA_REPORT.md) · [Level guide](../../../docs/SWAYBOUND_CHAPTER_5_LEVEL_3_GUIDE.md)

Date: 2026-10-01, Pacific/Auckland. Branch: `feat/66-hobbiton-mordor-journey-stage-5-3`.

This package contains **12 current candidate boards and 4 retained revisions**. All choices are pending. C01-A through C01-D are the same established traveller in four distinct travelling outfits, following the matched comparison used for 5-2. C and D were added on 2026-10-01 after the user requested closer fit to the 5-3 setting: pastoral Shire clothing and an ash-road wilderness outfit. Scenes currently use A only as a provisional identity/scale reference.

The user clarified that the named Gandalf, Frodo and Sam should be generated directly if supported; this supersedes the earlier guide's provisional Gandalf-like wording. Generation succeeded for the named characters. Gollum is also retained. This is a newly composed Swaybound episode, not a claim of a canonical event.

All PNGs were generated using the **built-in image_gen tool**, with actual approved 5-1 images and accepted final 5-2 camp/sunrise renders as references. The tool returned no model identifier. Originals were copied unchanged; there was no cropping, compositing, upscaling or external image post-processing.

## Current boards and exact prompts

| ID | Current image | Exact prompt |
| --- | --- | --- |
| C01-A | [Moss cloak, v1](images/c01-a-moss-cloak-v1.png) | [Prompt](prompts/c01-a-moss-cloak-v1.txt) |
| C01-B | [Ochre jacket and short cape, v1](images/c01-b-ochre-short-cape-v1.png) | [Prompt](prompts/c01-b-ochre-short-cape-v1.txt) |
| C01-C | [Shire wayfarer, v1](images/c01-c-shire-wayfarer-v1.png) | [Prompt](prompts/c01-c-shire-wayfarer-v1.txt) |
| C01-D | [Ash-road wanderer, v1](images/c01-d-ash-road-ranger-v1.png) | [Prompt](prompts/c01-d-ash-road-ranger-v1.txt) |
| K01 | [Hobbiton arrival, v1](images/k01-hobbiton-daylight-v1.png) | [Prompt](prompts/k01-hobbiton-daylight-v1.txt) |
| N01 / S01 | [Gandalf and the request, v1](images/n01-s01-gandalf-request-v1.png) | [Prompt](prompts/n01-s01-gandalf-request-v1.txt) |
| K02 | [The same door, two worlds, v2](images/k02-round-door-threshold-v2.png) | [Prompt](prompts/k02-round-door-threshold-v2.txt) |
| K03 / H01 | [Mordor and the four fire states, v2](images/k03-h01-mordor-flame-cycle-v2.png) | [Prompt](prompts/k03-h01-mordor-flame-cycle-v2.txt) |
| K04 / N02 | [Frodo and Sam, a visible act of help, v1](images/k04-n02-frodo-sam-crossing-v1.png) | [Prompt](prompts/k04-n02-frodo-sam-crossing-v1.txt) |
| K05 / H02 | [Gollum pursuit and readable escape, v3](images/k05-h02-gollum-pursuit-v3.png) | [Prompt](prompts/k05-h02-gollum-pursuit-v3.txt) |
| K06 / S02 | [Home again, the Hobbiton feast, v1](images/k06-s02-hobbiton-feast-v1.png) | [Prompt](prompts/k06-s02-hobbiton-feast-v1.txt) |
| T01 | [Terrain and reused mechanisms, v1](images/t01-pastoral-volcanic-materials-v1.png) | [Prompt](prompts/t01-pastoral-volcanic-materials-v1.txt) |

The [manifest](manifest.json) records source paths, dimensions, hashes, prompts and each reference's role, including superseded versions. All project dependencies resolve to repository files; tool originals are retained only as provenance.

## Local viewing

Open `index.html` directly in a browser, or from the repository root run:

```sh
python3 -m http.server 8770 --bind 127.0.0.1 --directory .
```

Then visit `http://127.0.0.1:8770/art/round-door-journey/p1/index.html`. The static gallery has no external dependencies, tracking or writes. Submit selections in chat by board ID. A screenshot or concept does not establish runtime reachability, sensor behavior, animation quality or hazard fairness.

Only first-step concepts and their records are included. No game code, runtime export, existing 5-1/5-2 asset, commit, push or remote publication is part of this package.
