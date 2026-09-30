"""Read-only pixel audit of painted edges, route support and exact streaming row crops."""
import json
from pathlib import Path

import numpy as np
from PIL import Image

root = Path(__file__).resolve().parents[2]
art = root / "art/alpine-ascent/painted-edges-v1/baked"
accepted = root / "art/alpine-ascent/painted-edges-v1/contours"
anchors = json.loads((root / "art/alpine-ascent/painted-edges-v1/route-layout.json").read_text())
report = {}
for zone, name in [("foothills", "rain"), ("snowline", "snow"), ("upper", "upper"), ("cliff", "cliff")]:
    pixels = np.asarray(Image.open(art / f"{name}-composite.png"))
    alpha = pixels[:, :, 3]
    prior_alpha = np.asarray(Image.open(accepted / f"{name}-registered.png"))[:, :, 3]
    changed = int(np.sum(alpha != prior_alpha))
    # Painted chips/cornices may differ from the old mask. Test actual route
    # constraints below instead of cutting new art back to every old pixel.
    old_solid = prior_alpha > 127
    new_solid = alpha > 127
    union = np.logical_or(old_solid, new_solid)
    overlap = float(np.logical_and(old_solid, new_solid).sum() / union.sum())
    assert overlap > .94, (zone, "macro silhouette", overlap)
    for row in range(17):
        start, end = max(0, row*384-1), min(6528, (row+1)*384+1)
        saved = np.asarray(Image.open(art / f"stage-painted-{name}-v1-row-{row:02}.png"))
        assert np.array_equal(saved, pixels[start:end]), (zone, "row pixels", row)
    result = {"changedAlphaPixels": changed, "macroSilhouetteIoU": overlap, "exactRowCrops": 17}
    def at(x, y):
        return int(alpha[int(y*3), int(x*3)])
    if zone == "cliff":
        for x in [0, 16, 290, 446, 704, 1023]:
            assert int(alpha[::12, x*3].min()) == 255, (zone, "hold root", x)
        assert int(alpha[::12, 376*3].max()) == 0, "climbing valley"
        result["holdColumnsSupported"] = True
    else:
        contacts = []
        for deck in anchors[zone]["decks"]:
            points = [at(x, deck["y"]+dy) == 255 for x in range(deck["left"], deck["right"], 4) for dy in [4, 16]]
            contacts.append(float(np.mean(points)))
        gaps = [float(np.mean(alpha[y*3:(y+72)*3:12, x*3:(x+192)*3:12] == 0))
                for x,y in [(320,1216),(448,448)]]
        assert min(contacts) >= .45, (zone, "deck contact", min(contacts))
        assert min(gaps) > .25, (zone, "bridge opening", gaps)
        assert int(alpha[:6144:24, :39:12].min()) == 255
        if zone == "upper":
            assert min(at(x, 576+(x-192)*256/384+4) for x in range(200,577,16)) == 255
        result.update(minDeckContact=min(contacts), bridgeOpeningFractions=gaps)
    report[zone] = result
    print(zone, result)
(art / "pixel-route-audit.json").write_text(json.dumps(report, indent=2)+"\n")
