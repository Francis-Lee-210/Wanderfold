"""Measure atlas alpha and export original PNG bytes; never repaint pixels."""
from pathlib import Path
import hashlib
import json
import sys
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
PACK = ROOT / "art/nz-scenic-journey/production"
TARGET = ROOT / "apps/mobile/assets/art/scenic"
CHECK = "--check" in sys.argv
sources = json.loads((PACK / "sources.json").read_text())
files, sprites, anchors, measurements = {}, {}, {}, {}

def digest(p):
    return hashlib.sha256(p.read_bytes()).hexdigest()

def output(path, data):
    if isinstance(data, str):
        data = data.encode()
    if CHECK:
        assert path.read_bytes() == data, f"Stale asset: {path}"
    else:
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_bytes(data)

for row in sources:
    asset = row["id"]
    master = PACK / "masters" / row["file"]
    assert digest(master) == row["sha256"], asset
    for ref, expected in row["references"].items():
        assert digest(ROOT / ref) == expected, ref
    assert digest(PACK / row["prompt"]) == row["promptSha256"], asset
    im = Image.open(master)
    im.load()
    if row["transparent_background"]:
        assert im.mode == "RGBA" and im.getchannel("A").getextrema()[0] == 0, asset
    files[asset] = dict(file=row["file"], width=im.width, height=im.height, sha256=row["sha256"])
    if asset.startswith("transition-"):
        assert row["grid"] == [2, 2] and not row["transparent_background"], asset
        assert im.mode == "RGB" or im.getchannel("A").getextrema() == (255, 255), asset
    cols, rows = row["grid"]
    cells = row.get("cells", [
        [i % cols * im.width // cols, i // cols * im.height // rows, im.width // cols, im.height // rows]
        for i in range(cols * rows)
    ])
    bounds = []
    for x, y, w, h in cells:
        assert x >= 0 and y >= 0 and x + w <= im.width and y + h <= im.height
        if row["transparent_background"]:
            ink = im.getchannel("A").crop((x, y, x+w, y+h)).point(lambda a: 255 if a > 100 else 0).getbbox()
        else:
            ink = (0, 0, w, h)
        assert ink, asset
        bounds.append(ink)
    names = row.get("names", [asset] if cols * rows == 1 else [f"{asset}-{i}" for i in range(len(cells))])
    for i, (name, cell, ink) in enumerate(zip(names, cells, bounds)):
        x, y, w, h = cell
        if asset in ["nature", "town"] or row.get("cropInk", False):
            sprites[name] = dict(asset=asset, rect=[x+ink[0], y+ink[1], ink[2]-ink[0], ink[3]-ink[1]])
        else:
            sprites[name] = dict(asset=asset, rect=cell)
            # All poses use the same scale as standing/riding, including crouches
            # and empty vehicles. Alpha measures baseline and horizontal pivot.
            reference_index = row.get("anchorReferences", [1 if asset.startswith("ride-") else 0] * len(cells))[i]
            reference = bounds[reference_index]
            anchors[name] = dict(feet=ink[3], height=reference[3]-reference[1], pivot=(ink[0]+ink[2])/2)
    if asset == "ride-row":
        # The waterline follows the hull, never the moving oar's alpha bounds.
        for i, feet in enumerate([456, 456, 440, 440]):
            anchors[f"ride-row-{i}"].update(feet=feet, height=400)
    measurements[asset] = dict(width=im.width, height=im.height, inkBounds=bounds)
    output(TARGET / row["file"], master.read_bytes())

# Reuse the exact 5-4 orchard walking terrain, including measured baselines.
round_root = ROOT / "apps/mobile/assets/art/round-door"
round_manifest = json.loads((round_root / "manifest.json").read_text())
terrain = round_manifest["terrainThemes"]["grass-earth"]
for name in {terrain["fill"], *[s["sprite"] for s in terrain["surfaces"].values()]}:
    sprite = round_manifest["sprites"][name]
    original = round_manifest["files"][sprite["asset"]]
    key = "orchard-" + sprite["asset"]
    file = "orchard-" + original["file"]
    data = (round_root / original["file"]).read_bytes()
    files[key] = {**original, "file": file, "sha256": hashlib.sha256(data).hexdigest()}
    sprites["orchard-" + name] = {**sprite, "asset": key}
    output(TARGET / file, data)
terrain["fill"] = "orchard-" + terrain["fill"]
for row in terrain["surfaces"].values():
    row["sprite"] = "orchard-" + row["sprite"]
manifest = dict(schemaVersion=1, id="nz-scenic-gouache-v1", files=files,
    sprites=sprites, anchors=anchors, terrainThemes={"orchard": terrain})
text = json.dumps(manifest, indent=2) + "\n"
output(PACK / "manifest.json", text)
output(TARGET / "manifest.json", text)
output(PACK / "measurements.json", json.dumps(measurements, indent=2) + "\n")
print(f"Verified {len(files)} unchanged masters, {len(sprites)} sprites, prompts, references and transparent atlases.")
