#!/usr/bin/env python3
"""Byte-preserving mobile export and metadata verification (no image editing)."""
import argparse
import hashlib
import json
import shutil
import struct
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
SOURCE = ROOT / 'art/campus-comic/production'
OUTPUT = ROOT / 'apps/mobile/assets/art/campus-comic'


def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def build(check):
    rows = json.loads((SOURCE / 'sources.json').read_text())['sources']
    sprites = json.loads((SOURCE / 'measurements.json').read_text())['sprites']
    files = {}
    for row in rows:
        if row.get('status') == 'superseded':
            continue
        master = SOURCE / row['master']
        assert digest(master) == row['sha256'], f'Changed master: {master}'
        assert digest(SOURCE / row['prompt']) == row['promptSha256'], row['prompt']
        for reference, expected in row['referenceHashes'].items():
            assert digest(ROOT / reference) == expected, reference
        data = master.read_bytes()
        assert data[:8] == b'\x89PNG\r\n\x1a\n', master
        width, height = struct.unpack('>II', data[16:24])
        files[row['id']] = {'file': master.name, 'sha256': digest(master), 'width': width, 'height': height,
                            'promptSha256': digest(SOURCE / row['prompt'])}
        target = OUTPUT / master.name
        if check:
            assert target.exists() and digest(target) == digest(master), f'Stale export: {target}'
        else:
            OUTPUT.mkdir(parents=True, exist_ok=True)
            shutil.copyfile(master, target)
    for name, row in sprites.items():
        asset = files[row['asset']]
        x, y, width, height = row['rect']
        assert x >= 0 and y >= 0 and width > 0 and height > 0, name
        assert x + width <= asset['width'] and y + height <= asset['height'], name
        if 'anchor' in row:
            ax, ay = row['anchor']
            assert 0 <= ax <= width and 0 <= ay <= height, name
    expected = {row['file'] for row in files.values()}
    for extra in OUTPUT.glob('*.png'):
        if extra.name not in expected:
            if check:
                raise AssertionError(f'Stale unused export: {extra}')
            extra.unlink()
    manifest = {'schemaVersion': 1, 'packId': 'campus-comic-local-v1', 'files': files, 'sprites': sprites}
    text = json.dumps(manifest, indent=2) + '\n'
    if check:
        assert (OUTPUT / 'manifest.json').read_text() == text, 'Stale campus manifest'
    else:
        (OUTPUT / 'manifest.json').write_text(text)
    print(f'Campus artwork: {len(files)} original masters, {len(sprites)} frames; ' + ('verified' if check else 'exported'))


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--check', action='store_true')
    build(parser.parse_args().check)
