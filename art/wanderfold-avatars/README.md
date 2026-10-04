# Wanderfold scene avatar studies

Review candidates for [Issue #128](https://github.com/UOA-CS734-S2-2026/project-implementation-journalocracy/issues/128). Created from latest `main` at `44d3d2cf3246f15b941a03441b3b69964577dc47` on branch `feat/128-web-scene-avatars`.

## Review scope

31 original square portraits covering all 28 stage areas in Chapters 5-1 through 5-4, with three additional story states in 5-4. The user selected these 31 portraits for Web account avatars. The Web uses 256 × 256 WebP exports under `apps/web/public/avatars/v1/`, plus the mobile App icon as the default; the PNG originals remain here for review and provenance. Account Settings supports selection and persistence. See [implementation evidence](../../docs/evidence/2026-10-04-account-avatars/README.md).

Open [index.html](index.html) in a browser, directly from disk or using a local server launched from the repository root:

```sh
python3 -m http.server 8193 --bind 127.0.0.1 --directory .
```

Then visit `http://127.0.0.1:8193/art/wanderfold-avatars/`. The gallery supports chapter filters, square/circular presentation, light/dark surrounds, enlarged portraits, original costume links, and actual 32/48/96 CSS-pixel previews. Arrow keys browse the enlarged portraits; Escape closes the viewer. Gallery controls only change the preview; they do not save an account preference.

## Collection

| Chapter | Stage areas | Portraits | Outfit reference |
| --- | ---: | ---: | --- |
| 5-1 Glowworm Cavern | 4 | 4 | New Mobile icon's cave traveller |
| 5-2 Alpine Ascent | 6 | 6 | Selected C01-B mountain outfit |
| 5-3 New Zealand Journey | 11 | 11 | Original scene-specific production masters or selected costume sheets |
| 5-4 Round Door Journey | 7 | 10 | Original bare, cloak, and brush traveller masters |

The new [Mobile launcher icon](../wanderfold-mobile-ui/production/images/launcher-icon-v1.png) supplies the folded cream hood, faceless dark interior, portrait scale, and painted gouache texture. The cave entrance, depths, and river retain the lamp and cyan guiding orb. All other portraits omit both.

Scene outfits follow the existing art rather than introducing a new wardrobe. The 5-3 orchard retains the forest outfit, matching `ScenicScene`'s orchard-to-forest skin mapping. In 5-4 the village and pre-gift threshold have no cloak; the sage cloak appears after the gift. The artist's brush appears only after the feast. The volcanic return portal is square, and the final cottage door is round. The torso crop shows the 5-4 satchel's diagonal strap, with its hip bag and blanket outside the crop.

| ID | Portrait | Chapter / area |
| --- | --- | --- |
| `51-outside` | [洞外牧场 / Pasture Trail](images/51-outside.png) | 5-1 / outside |
| `51-entrance` | [石灰岩洞口 / Cave Entrance](images/51-entrance.png) | 5-1 / entrance |
| `51-depths` | [萤火虫洞深处 / Glowworm Depths](images/51-depths.png) | 5-1 / depths |
| `51-river` | [地下河泛舟 / Underground River](images/51-river.png) | 5-1 / river |
| `52-foothills` | [雨中山麓 / Rainy Foothills](images/52-foothills.png) | 5-2 / foothills |
| `52-snowline` | [初雪 / First Snow](images/52-snowline.png) | 5-2 / snowline |
| `52-camp` | [温暖营地 / Mountain Shelter](images/52-camp.png) | 5-2 / camp |
| `52-upper` | [高山风雪 / Upper Blizzard](images/52-upper.png) | 5-2 / upper |
| `52-cliff` | [峭壁与安全绳 / Cliff Traverse](images/52-cliff.png) | 5-2 / cliff |
| `52-summit` | [山巅日出 / Summit Dawn](images/52-summit.png) | 5-2 / summit |
| `53-forest` | [Waipoua 森林 / Waipoua Forest](images/53-forest.png) | 5-3 / forest |
| `53-dunes` | [Te Paki 沙丘 / Te Paki Dunes](images/53-dunes.png) | 5-3 / dunes |
| `53-beach` | [Abel Tasman 海岸 / Abel Tasman Coast](images/53-beach.png) | 5-3 / beach |
| `53-geothermal` | [Rotorua 地热 / Rotorua Steam](images/53-geothermal.png) | 5-3 / geothermal |
| `53-napier` | [Napier 黄昏 / Napier at Dusk](images/53-napier.png) | 5-3 / napier |
| `53-queenstown` | [Queenstown 湖畔 / Queenstown Lakeside](images/53-queenstown.png) | 5-3 / queenstown |
| `53-milford` | [Milford 峡湾 / Milford Sound](images/53-milford.png) | 5-3 / milford |
| `53-tekapo` | [Tekapo 星空 / Tekapo Stars](images/53-tekapo.png) | 5-3 / tekapo |
| `53-street` | [Auckland 烟火 / Auckland Fireworks](images/53-street.png) | 5-3 / street |
| `53-tower` | [Sky Tower 观景台 / Sky Tower Lookout](images/53-tower.png) | 5-3 / tower |
| `53-orchard` | [归途果园 / Orchard Arrival](images/53-orchard.png) | 5-3 / orchard |
| `54-village` | [水车果园 / Watermill Orchard](images/54-village.png) | 5-4 / village |
| `54-threshold-before` | [圆门前 · 赠礼之前 / Before the Gift](images/54-threshold-before.png) | 5-4 / threshold |
| `54-threshold-cloak` | [圆门前 · 披风赠礼 / The Sage Cloak](images/54-threshold-cloak.png) | 5-4 / threshold |
| `54-ash` | [灰烬之路 / The Ash Road](images/54-ash.png) | 5-4 / ash |
| `54-causeway` | [熔岩断桥 / Broken Causeway](images/54-causeway.png) | 5-4 / causeway |
| `54-companions` | [援助之桥 / A Passage for Friends](images/54-companions.png) | 5-4 / companions |
| `54-return` | [黑曜石归途 / Obsidian Return](images/54-return.png) | 5-4 / return |
| `54-feast` | [灯下晚宴 / Lantern Feast](images/54-feast.png) | 5-4 / feast |
| `54-brush` | [晚宴后 · 画笔赠礼 / The Artist's Gift](images/54-brush.png) | 5-4 / feast |
| `54-home` | [最后一扇圆门 / The Final Door](images/54-home.png) | 5-4 / feast |

## Files and provenance

- `images/`: the 31 selected **1254 × 1254**, fully opaque PNG masters, approximately 77 MiB total. These preserve the tool's original pixels. Web delivery formats and optimized derivatives can be decided after visual approval.
- `manifest.json`: stable review IDs, stage coverage, dimensions, file hashes, authoritative costume references, exact prompt paths, ordered image-reference records, and generation chains.
- `prompts/`: exact prompts used by the built-in **`image_gen.imagegen`** tool, including the earlier scene draft prompts needed to explain subsequent edits. The underlying model/version was not exposed by the tool; no CLI or alternative model was used.
- `index.html`: an offline-capable review gallery, with a snapshot of the manifest embedded so it works through `file://` without a server. If the manifest changes, update the embedded `avatar-data` JSON to match; the verifier checks this.
- `verify.py`: checks the deliverable files, provenance hashes, PNG decoding/opacity/dimensions, unique images, current stage coverage, and embedded preview metadata.

All style and costume inputs are existing art in this repository. No external image search or stock imagery was used. This collection is AI-generated and was inspected by the assistant; the user authorized this collection for Web account selection. A prompt is a generation instruction, not proof that every painted detail exactly reproduces the source. The gallery exposes the original references for that visual review.

The manifest's generation chains record unselected intermediate images by their original tool filename and SHA-256. Those intermediates remain in the tool's original output archive and are not avatar options. References renamed to canonical collection IDs retain the original supplied alias and identical checksum. No runtime consumer depends on an external tool-output path.

## Validation

- `python3 art/wanderfold-avatars/verify.py` — passed: 31 distinct square opaque PNGs, all image/prompt/reference hashes, complete 28-area stage coverage, and matching gallery metadata.
- `npm run check:art` — passed: 78 shared sprites / 82 files, 21 brand files, 22 Mobile exports / 3 source masters, and 3 chapter-cue masters / 32 sprite frames.
- `node .tmp/check-avatar-gallery.mjs` (one-time local Playwright smoke script, using installed Chrome with an isolated temporary profile) — passed: all 31 image/detail views; all 93 original/prompt/costume links; chapter filters; square/circular crop geometry; light/dark surrounds; exact 32/48/96 CSS-pixel samples; arrow/Escape navigation; 390px layout without horizontal overflow; direct `file://` loading; no browser errors.
- `git diff --check` and per-file `git diff --no-index --check /dev/null <new-text-file>` — passed (42 new text files).
- Rendered screenshots inspected: [complete square gallery](review/gallery-square.png), [5-4 circular crop on dark background](review/round-door-circle-dark.png), and [enlarged avatar with small-size samples](review/detail-circle.png). The preview card height was corrected after the first screenshot inspection; final card bounds are square on desktop and mobile.

The checks above describe the original artwork phase. Current Web/API implementation, full checks and live browser evidence are recorded in the [account-avatar evidence](../../docs/evidence/2026-10-04-account-avatars/README.md). Flutter source is unchanged.

## Web exports

Run `node scripts/build-account-avatars.mjs` with `cwebp` available to rebuild the 32 runtime images. Run `node scripts/build-account-avatars.mjs --check` to verify source/export hashes without requiring the encoder. `web-exports.json` records encoder version, flags, source hashes and output hashes. The shared contracts catalogue defines the only selectable IDs.
