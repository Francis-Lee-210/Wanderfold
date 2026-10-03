"""Export unchanged cameo PNGs and measured animation rectangles/anchors.

Requires Pillow. No repainting, alpha removal, resampling, or synthesized frames.
"""
from pathlib import Path
import hashlib
import json
import sys
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
PACK = ROOT / "art/easter-eggs/production"
TARGET = ROOT / "apps/mobile/assets/art/easter-eggs"
CHECK = "--check" in sys.argv


def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def output(path, data):
    if isinstance(data, str):
        data = data.encode()
    if CHECK:
        assert path.read_bytes() == data, f"Stale export: {path}"
    else:
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_bytes(data)


files, sprites, anchors, measurements = {}, {}, {}, {}
for row in json.loads((PACK / "sources.json").read_text()):
    asset, source = row["id"], ROOT / row["source"]
    assert digest(source) == row["sha256"], source
    for reference, expected in row.get("references", {}).items():
        assert digest(ROOT / reference) == expected, reference
    for prompt, expected in row.get("prompts", {}).items():
        assert digest(PACK / prompt) == expected, prompt
    image = Image.open(source)
    assert image.mode == "RGBA" and image.getchannel("A").getextrema()[0] == 0
    files[asset] = dict(file=row["file"], width=image.width,
                        height=image.height, sha256=row["sha256"])
    cols, rows = row["grid"]
    cells = [
        (i % cols * image.width // cols, i // cols * image.height // rows,
         (i % cols + 1) * image.width // cols, (i // cols + 1) * image.height // rows)
        for i in range(cols * rows)
    ]
    for index, rectangle in row.get("cellBounds", {}).items():
        cells[int(index)] = tuple(rectangle)
    ink = [image.getchannel("A").crop(cell).point(lambda a: 255 if a > 100 else 0)
           for cell in cells]
    bounds = [mask.getbbox() for mask in ink]
    assert all(bounds), asset
    names = row.get("frames") or (([f"{asset}-walk-{i}" for i in range(8)] +
             [f"{asset}-greet-{i}" for i in range(2)] +
             [f"{asset}-talk-{i}" for i in range(2)]) if len(cells) == 12 else [asset])
    assert len(names) == len(cells) and len(set(names)) == len(names), asset
    for index, (name, cell, box) in enumerate(zip(names, cells, bounds)):
        x, y, right, bottom = cell
        if len(cells) == 1 and asset in ("cameo-meeting-table", "cameo-planning-board"):
            # Only a source rectangle; the exported master is byte-for-byte intact.
            sprites[name] = dict(asset=asset, rect=[box[0], box[1], box[2]-box[0], box[3]-box[1]])
        else:
            sprites[name] = dict(asset=asset, rect=[x, y, right-x, bottom-y])
            reference = bounds[row.get("referenceFrame", 10 if len(cells) == 12 else 0)]
            # Anchor humanoids at their boots instead of a waving hand.
            feet = ink[index].crop((0, max(0, box[3]-35), right-x, box[3])).getbbox()
            pivot = ((feet[0]+feet[2])/2 if asset in ("cameo-bear", "cameo-francis")
                     else (box[0]+box[2])/2)
            anchors[name] = dict(feet=box[3], pivot=pivot,
                                 height=reference[3]-reference[1])
            anchors[name].update(row.get("anchorOverrides", {}).get(str(index), {}))
            anchor = anchors[name]
            assert 0 <= anchor["pivot"] <= right-x and 0 <= anchor["feet"] <= bottom-y
            assert anchor["height"] > 0
    measurements[asset] = dict(width=image.width, height=image.height, inkBounds=bounds)
    output(TARGET / row["file"], source.read_bytes())

manifest = dict(schemaVersion=1, id="teammate-cameos-v1", files=files,
                sprites=sprites, anchors=anchors)
serialized = json.dumps(manifest, indent=2) + "\n"
output(PACK / "manifest.json", serialized)
output(TARGET / "manifest.json", serialized)
output(PACK / "measurements.json", json.dumps(measurements, indent=2) + "\n")
print(f"Verified {len(files)} unchanged images and {len(sprites)} measured sprites.")
