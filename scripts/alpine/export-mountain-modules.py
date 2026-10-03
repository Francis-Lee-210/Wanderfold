#!/usr/bin/env python3
"""Export generated artwork to frozen, unstretched, seam-safe runtime frames.

Only regeneration needs Pillow. The ordinary --check build uses tracked PNGs.
"""
import json
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
ART = ROOT / 'art/alpine-ascent/mountain-modules-v1'
ROWS = {'top': 4, 'bottom': 4, 'middle-a': 8, 'middle-b': 8, 'connector': 1}
FOG = {'rain': (155, 174, 189), 'snow': (197, 210, 223),
       'storm': (131, 149, 173), 'cliff': (168, 189, 207)}

items = json.loads((ART / 'sources.json').read_text())
for item in items:
    theme, role = item['theme'], item['role']
    source = Image.open(ART / item['source']).convert('RGB')
    width, height = 2048, ROWS[role] * 64
    # Isotropic width scaling followed by a crop; never squash a mountain.
    crop_height = round(source.width * height / width)
    crop_top = round((source.height - crop_height) * (.04 if role == 'connector' else .5))
    if crop_height > source.height:
        raise ValueError(f'{theme}-{role}: source aspect cannot cover the frame')
    frame = source.crop((0, crop_top, source.width, crop_top + crop_height)).resize(
        (width, height), Image.Resampling.LANCZOS)
    # A narrow atmospheric edge normalisation makes every join exact, with
    # zero slope at the boundary. The source and the crop remain preserved.
    band = min(48, max(8, height // 8))
    pixels = frame.load()
    fog = FOG[theme]
    for y in range(height):
        distance = min(y, height - 1 - y)
        if distance >= band and role != 'connector':
            continue
        t = min(1, distance / band)
        weight = t * t * (3 - 2 * t)
        if role == 'connector':
            weight *= .12
        for x in range(width):
            pixels[x, y] = tuple(round(fog[c] * (1 - weight) + pixels[x, y][c] * weight) for c in range(3))
    # One physical pixel of identical bleed avoids sampling gaps on fractional
    # camera positions. Consumers sample only the core rect in the manifest.
    padded = Image.new('RGBA', (width + 2, height + 2))
    padded.paste(frame, (1, 1))
    padded.paste(frame.crop((0, 0, width, 1)), (1, 0))
    padded.paste(frame.crop((0, height - 1, width, height)), (1, height + 1))
    padded.paste(padded.crop((1, 0, 2, height + 2)), (0, 0))
    padded.paste(padded.crop((width, 0, width + 1, height + 2)), (width + 1, 0))
    path = ART / 'frames' / f'{theme}-{role}-v1.png'
    path.parent.mkdir(parents=True, exist_ok=True)
    padded.save(path, optimize=True)
    item['export'] = {'sourceSize': list(source.size), 'crop': [0, crop_top, source.width, crop_height],
                      'coreSize': [width, height], 'density': 2, 'bleed': 1, 'seamBand': band,
                      'fog': list(fog), 'sourceMix': .12 if role == 'connector' else 1}
(ART / 'sources.json').write_text(json.dumps(items, indent=2) + '\n')
