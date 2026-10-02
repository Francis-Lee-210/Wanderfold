"""Measure atlas alpha and export original PNG bytes; never repaint pixels."""
from pathlib import Path
import hashlib
import io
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
    if crop := row.get("referenceCrop"):
        # Reproduce the exact approved quadrant used as an outpainting input.
        # Cropping only; never synthesize or repaint any production pixels.
        x, y, w, h = crop["rect"]
        with Image.open(ROOT / crop["path"]) as original:
            buffer = io.BytesIO()
            original.crop((x, y, x+w, y+h)).save(buffer, format="PNG")
        assert hashlib.sha256(buffer.getvalue()).hexdigest() == crop["sha256"], asset
    assert digest(PACK / row["prompt"]) == row["promptSha256"], asset
    im = Image.open(master)
    im.load()
    if row["transparent_background"]:
        assert im.mode == "RGBA" and im.getchannel("A").getextrema()[0] == 0, asset
    files[asset] = dict(file=row["file"], width=im.width, height=im.height, sha256=row["sha256"])
    if asset.startswith("transition-"):
        assert row["grid"] in ([2, 2], [1, 1]) and not row["transparent_background"], asset
        assert im.mode == "RGB" or im.getchannel("A").getextrema() == (255, 255), asset
        if row["grid"] == [1, 1]:
            assert 2.15 <= im.width / im.height <= 2.19, asset
            assert im.width >= 1024 and row.get("referenceCrop"), asset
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
        assert name not in sprites, f"Duplicate sprite: {name}"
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
for name in sorted({terrain["fill"], *[s["sprite"] for s in terrain["surfaces"].values()]}):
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

themes = ["kiwi", "sand", "wave", "steam", "confetti", "mist", "waterfall", "stars", "light", "leaves"]
gallery = ['''<!doctype html>
<html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Scenic widescreen transition comparisons</title>
<style>
body{margin:0 auto;padding:32px;max-width:1280px;background:#f6f0e4;color:#263b3e;font:16px/1.5 system-ui}
a{color:#176773}nav{display:flex;flex-wrap:wrap;gap:18px}section{padding:28px 0;border-bottom:1px solid #c9c0ac}
.comparison{display:grid;grid-template-columns:1fr 1.6fr;gap:24px}.frames{display:grid;grid-template-columns:1fr 1fr;gap:16px}
figure{margin:0}img{width:100%;height:auto;display:block}figcaption{padding:6px 0}p{max-width:850px}
@media(max-width:760px){.comparison,.frames{grid-template-columns:1fr}body{padding:18px}}
</style><h1>The same paintings, room to breathe</h1>
<p>The approved four-cell atlases are preserved on the left. Each original cell was precisely cropped and supplied to the built-in image generator for left/right outpainting. The four independent derivatives appear on the right, at their actual proportions. Click any image for the full-resolution PNG.</p>
<p>Runtime: approximately 1.1 seconds cover, 2.6 seconds of four complete holds and short crossfades, then 1.1 seconds reveal. All four frames load independently at 1024 pixels wide. This is an art comparison gallery, not a recording of game playback.</p><nav>''']
gallery += [f'<a href="#{theme}">{theme.title()}</a>' for theme in themes]
gallery.append('</nav>')
for theme in themes:
    original = f'masters/transition-{theme}-v1.png'
    gallery.append(f'<section id="{theme}"><h2>{theme.title()}</h2><div class="comparison"><figure><a href="{original}"><img loading="lazy" src="{original}" alt="Original {theme} atlas"></a><figcaption>Original atlas — unchanged</figcaption></figure><div class="frames">')
    for i in range(4):
        row = files.get(f'transition-{theme}-frame-{i}')
        assert row is not None, f'Missing widescreen frame: {theme}-{i}'
        path = 'masters/' + row['file']
        gallery.append(f'<figure><a href="{path}"><img loading="lazy" src="{path}" alt="{theme} widescreen frame {i+1}"></a><figcaption>Frame {i+1} · {row["width"]} × {row["height"]}</figcaption></figure>')
    gallery.append('</div></div></section>')
gallery.append('</html>\n')
output(PACK / 'widescreen.html', '\n'.join(gallery))
print(f"Verified {len(files)} unchanged masters, {len(sprites)} sprites, prompts, references and transparent atlases.")
