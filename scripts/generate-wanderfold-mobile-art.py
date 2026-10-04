#!/usr/bin/env python3
"""Export only Mobile art. Check mode uses stdlib; exports need Pillow 12.2.0."""
import argparse
import hashlib
import io
import json
from pathlib import Path
import struct

ROOT = Path(__file__).resolve().parents[1]
MASTER = ROOT / 'art/wanderfold-mobile-ui/production'
MANIFEST = MASTER / 'exports.json'

def digest(data):
    return hashlib.sha256(data).hexdigest()

def dimensions(data):
    if data[:8] != b'\x89PNG\r\n\x1a\n':
        raise ValueError('PNG required')
    return struct.unpack('>II', data[16:24])

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--check', action='store_true')
    args = parser.parse_args()
    provenance = json.loads((MASTER / 'manifest.json').read_text())
    sources = {}
    for row in provenance['assets']:
        data = (MASTER / row['file']).read_bytes()
        if digest(data) != row['sha256']:
            raise ValueError(f"Master drift: {row['id']}")
        sources[row['id']] = data
    ios_dir = 'apps/mobile/ios/Runner/Assets.xcassets/AppIcon.appiconset'
    ios = json.loads((ROOT / ios_dir / 'Contents.json').read_text())
    targets = {}
    for entry in ios['images']:
        size = round(float(entry['size'].split('x')[0]) * float(entry['scale'][:-1]))
        targets[f"{ios_dir}/{entry['filename']}"] = size
    for density, size in {'mdpi': 48, 'hdpi': 72, 'xhdpi': 96, 'xxhdpi': 144, 'xxxhdpi': 192}.items():
        targets[f'apps/mobile/android/app/src/main/res/mipmap-{density}/ic_launcher.png'] = size
    runtime = {f'apps/mobile/assets/art/wanderfold/{key}-v1.png': sources[key]
               for key in ('home-background', 'menu-frame')}
    if args.check:
        manifest = json.loads(MANIFEST.read_text())
        if manifest['generatorSha256'] != digest(Path(__file__).read_bytes()):
            raise ValueError('Exporter changed; regenerate Mobile exports')
        expected = set(targets) | set(runtime)
        if set(manifest['files']) != expected:
            raise ValueError('Mobile target declaration drift')
        if manifest['sources'] != {k: digest(v) for k, v in sources.items()}:
            raise ValueError('Mobile source provenance drift')
        for path, row in manifest['files'].items():
            data = (ROOT / path).read_bytes()
            if digest(data) != row['sha256'] or list(dimensions(data)) != row['dimensions']:
                raise ValueError(f'Mobile export drift: {path}')
            if path in targets and (dimensions(data) != (targets[path], targets[path]) or data[25] != 2):
                raise ValueError(f'Icon must be square opaque RGB: {path}')
            if path in runtime and data != runtime[path]:
                raise ValueError(f'Runtime master drift: {path}')
        print(f'Verified {len(expected)} Wanderfold Mobile exports and three source masters.')
        return
    import PIL
    from PIL import Image
    if PIL.__version__ != '12.2.0':
        raise RuntimeError('Use Pillow 12.2.0 for reproducible exports; check mode needs no Pillow.')
    icon = Image.open(io.BytesIO(sources['launcher-icon'])).convert('RGB')
    if icon.width != icon.height:
        raise ValueError('Launcher master must be square')
    outputs = dict(runtime)
    for path, size in targets.items():
        output = io.BytesIO()
        icon.resize((size, size), Image.Resampling.LANCZOS).save(output, format='PNG', compress_level=9)
        outputs[path] = output.getvalue()
    files = {}
    for path, data in outputs.items():
        target = ROOT / path
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_bytes(data)
        files[path] = {'sha256': digest(data), 'dimensions': list(dimensions(data)), 'bytes': len(data)}
    MANIFEST.write_text(json.dumps({'schemaVersion': 1, 'generatorSha256': digest(Path(__file__).read_bytes()),
        'sources': {k: digest(v) for k, v in sources.items()}, 'raster': 'Pillow 12.2.0 Lanczos; opaque RGB icons; original runtime master pixels',
        'files': files}, indent=2) + '\n')
    print(f'Exported {len(files)} Wanderfold Mobile files; Web assets untouched.')

if __name__ == '__main__':
    main()
