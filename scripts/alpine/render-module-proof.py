#!/usr/bin/env python3
"""Render bounded static windows from the shared layout and tracked rain frames.

This optional evidence exporter uses Pillow, like export-mountain-modules.py.
It never allocates a full 512-row map. Production renderers do not use it.
"""
import json
import subprocess
from pathlib import Path
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[2]
source = """
import {alpineModuleLayout} from './packages/contracts/dist/index.js';
console.log(JSON.stringify([12,17,31,64,65,512].map(height=>({height,layout:alpineModuleLayout(height)}))));
"""
layouts = json.loads(subprocess.check_output(
    ['bash', 'scripts/node-tool.sh', 'node', '--input-type=module', '-e', source], cwd=ROOT))
frames = {}
for role, name in {'top': 'top', 'bottom': 'bottom', 'middleA': 'middle-a',
                   'middleB': 'middle-b', 'connector': 'connector'}.items():
    image = Image.open(ROOT / f'art/alpine-ascent/mountain-modules-v1/frames/rain-{name}-v1.png').convert('RGB')
    frames[role] = image.crop((1, 1, image.width - 1, image.height - 1))


def window(layout, start, rows):
    destination = Image.new('RGB', (256, rows * 8))
    for module in layout:
        low, high = max(start, module['y']), min(start + rows, module['y'] + module['height'])
        if high <= low:
            continue
        crop = frames[module['role']].crop((0, (low - module['y']) * 64, 2048, (high - module['y']) * 64))
        destination.paste(crop.resize((256, (high - low) * 8), Image.Resampling.LANCZOS),
                          (0, (low - start) * 8))
    return destination


canvas = Image.new('RGB', (1668, 702), '#f6f3e9')
draw = ImageDraw.Draw(canvas)
draw.text((22, 16), 'Rain prototype: frozen v1 frames and shared layout; displayed at 8 pixels per cell', fill='#292f2d')
for index, entry in enumerate(layouts):
    x, height, layout = 22 + index * 274, entry['height'], entry['layout']
    draw.text((x, 49), f'32 x {height} cells', fill='#292f2d')
    if height < 512:
        picture = window(layout, 0, height)
        y = 632 - picture.height
        canvas.paste(picture, (x, y))
        draw.rectangle((x - 1, y - 1, x + 256, 632), outline='#b7bbaa')
    else:
        for start, y in [(0, 91), (247, 276), (494, 461)]:
            draw.text((x, y - 18), f'Rows {start} to {start + 18}', fill='#292f2d')
            canvas.paste(window(layout, start, 18), (x, y))
            draw.rectangle((x - 1, y - 1, x + 256, y + 144), outline='#b7bbaa')
    draw.text((x, 651), f'{len(layout)} placements; 5 reused frames', fill='#59665e')
draw.text((22, 678), 'Static art proof only. Runtime draws visible windows; no full 512-row image is allocated.', fill='#59665e')
canvas.save(ROOT / 'docs/evidence/2026-10-03-theme-editor/rain-prototype-heights.png')
