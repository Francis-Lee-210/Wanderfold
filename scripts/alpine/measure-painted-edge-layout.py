"""Read accepted alpha only and save reproducible, position-specific edge guides.

No images are painted, edited, resized, or saved by this measurement script.
The Dart guide renderer extracts reference crops; new art uses image_gen.
"""
import json
from pathlib import Path

import numpy as np
from PIL import Image

root = Path(__file__).resolve().parents[2] / 'art/alpine-ascent'
output = root / 'painted-edges-v1'
result = []
for weather in ['rain', 'snow', 'upper', 'cliff']:
    alpha = np.asarray(Image.open(root / f'painted-edges-v1/contours/{weather}-registered.png'))[:, :, 3]
    curves = []
    for y in range(2176):
        gap = alpha[y * 3 + 1] < 128
        delta = np.diff(np.r_[False, gap, False].astype(int))
        spans = [(l / 3, r / 3) for l, r in zip(np.flatnonzero(delta == 1), np.flatnonzero(delta == -1))
                 if l > 0 and r < 3072 and r - l > 12 and l < 2160 and r > 600]
        curves.append(max(spans, key=lambda s: s[1] - s[0]) if spans else None)
    for side in ['left', 'right']:
        for band, (top, bottom) in enumerate([(0, 384), (352, 736), (704, 1088), (1056, 1440), (1408, 1792), (1760, 2176)]):
            points = [(y, p[side == 'right']) for y, p in enumerate(curves) if top <= y < bottom and p]
            if not points:
                continue
            lo, hi = min(x for _, x in points), max(x for _, x in points)
            left = max(0, int(lo - (128 if side == 'left' else 28)) // 8 * 8)
            right = min(1024, int(hi + (28 if side == 'left' else 128)) + 7)
            right = (right + 7) // 8 * 8
            asset = f'{weather}-{side}-{band}'
            item = dict(id=asset, weather=weather, side=side, band=band,
                        rect=[left, top, right - left, bottom - top],
                        edge=[[y - top, round(x - left, 3)] for y, x in points])
            if asset in ['rain-left-3', 'rain-right-3']:
                item['source'] = asset + '-v2'
            # Fixed whole-patch registration corrections for the real snow
            # incline, upper landing and top cliff hold root respectively.
            corrections = {'upper-left-2': 14, 'upper-right-3': -12, 'cliff-left-0': 8}
            if asset in corrections:
                item['lateralAdjustment'] = corrections[asset]
            result.append(item)
(output / 'edge-layout.json').write_text(json.dumps(result, indent=2) + '\n')
print(f'Measured {len(result)} local edge positions with overlapping vertical bounds.')
