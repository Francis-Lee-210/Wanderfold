"""Original Chapter 5 scores and soundscapes; no recordings or external samples.

Exports named scene loops, 28 short checkpoint melodies, a Dart routing table
and independently inspectable PCM/hash metrics. Existing dedicated assets and
the accordion/guitar duet are never rewritten by this generator.
"""
from pathlib import Path
import hashlib
import io
import json
import math
import random
import struct
import sys
import wave

ROOT = Path(__file__).resolve().parents[2]
RATE = 22050
CHECK = '--check' in sys.argv
SCENES = {
    '5-1': {
        'pasture': ('chapter5-pasture', 'Meadow strings and birds'),
        'entrance': ('glowworm-cave-water', 'Quiet stream and limestone droplets'),
        'colony': ('chapter5-depths', 'Distant drops and suspended light'),
        'ferry': ('chapter5-river', 'Soft water and a slow river melody'),
    },
    '5-2': {
        'foothills': ('alpine-rain', 'Rain'),
        'snowline': ('alpine-wind', 'First snow wind'),
        'camp': ('alpine-refuge', 'Warm shelter'),
        'upper': ('chapter5-storm', 'Low mountain wind and sparse minor tones'),
        'cliff': ('chapter5-cliffs', 'Airy suspended strings'),
        'summit': ('chapter5-dawn', 'A warm rising sunrise phrase'),
    },
    '5-3': {
        'forest': ('chapter5-birds', 'Waipoua birds and leaf air, without a music pad'),
        'dunes': ('scenic-dunes', 'Sand and coastal wind'),
        'beach': ('scenic-sea', 'Gentle surf'),
        'geothermal': ('scenic-steam', 'Geothermal steam'),
        'napier': ('scenic-town', 'Town dusk; existing live duet retained'),
        'queenstown': ('scenic-lake', 'Lake air'),
        'milford': ('scenic-fjord', 'Waterfall and fjord air'),
        'tekapo': ('scenic-stars', 'Night-sky bells'),
        'street': ('scenic-city', 'Auckland street'),
        'tower': ('scenic-tower', 'Sky Tower interior'),
        'orchard': ('chapter5-orchard', 'Warm plucked strings and soft watermill rhythm'),
    },
    '5-4': {
        'village': ('round-door-meadow', 'Existing watermill meadow score'),
        'threshold': ('chapter5-portal', 'Quiet magical doorway chimes'),
        'ash': ('round-door-ash', 'Existing ash-road drone'),
        'causeway': ('chapter5-lava', 'Low volcanic rumble and measured crossing pulse'),
        'companions': ('chapter5-friends', 'Sparse protective crossing motif'),
        'return': ('chapter5-homeward', 'A gentle hopeful return melody'),
        'feast': ('round-door-feast', 'Existing lantern feast score'),
    },
}

def hz(note):
    return 440 * 2 ** ((note - 69) / 12)

def render(kind, checkpoint=False, variant=0, chapter='5-1'):
    seconds = 1.65 if checkpoint else 24
    rng = random.Random(f'{kind}/{variant}')
    data = bytearray()
    low = 0.0
    motifs = {
        'pasture': [62, 66, 69, 74, 69, 66, 64, 69],
        'depths': [57, 64, 69, 76], 'river': [62, 69, 71, 66],
        'storm': [50, 57, 53, 60], 'cliffs': [57, 64, 71, 69],
        'dawn': [62, 66, 69, 74, 76, 74, 69, 66],
        'orchard': [60, 64, 67, 72, 69, 67, 64, 62],
        'portal': [64, 71, 76, 78], 'lava': [48, 55, 51, 58],
        'friends': [57, 60, 64, 67], 'homeward': [62, 66, 69, 71, 74, 71, 69, 66],
    }
    motif = motifs.get(kind, [62, 69, 74, 78])
    bases = {'5-1': 62, '5-2': 65, '5-3': 60, '5-4': 57}
    for i in range(round(RATE * seconds)):
        t = i / RATE
        low = .994 * low + .006 * rng.uniform(-1, 1)
        value = 0.0
        if checkpoint:
            for j, interval in enumerate([0, 7, 12, 16]):
                age = t - j * .24
                if age >= 0:
                    f = hz(bases[chapter] + interval + (variant % 3) * 2)
                    env = (1 - math.exp(-age * 90)) * math.exp(-age * (3.3 + variant % 2))
                    value += .085 * env * (math.sin(2 * math.pi * f * age) + .2 * math.sin(2 * math.pi * f * 2.01 * age))
        else:
            if kind in ['birds', 'pasture', 'orchard']:
                value += low * .025
                for start, base in [(1.1, 1800), (6.8, 2400), (12.2, 1700), (18.4, 2200), (21.2, 1900)]:
                    age = t - start
                    if 0 < age < .7:
                        u = age % .17
                        env = math.sin(math.pi * min(1, age / .7)) ** 2 * math.sin(math.pi * u / .17) ** 2
                        value += .035 * env * math.sin(2 * math.pi * (base * age + 500 * age * age + 15 * math.sin(24 * age)))
            if kind in ['depths', 'river']:
                value += low * (.15 if kind == 'river' else .07)
                for start in [2.3, 8.7, 15.1, 20.4]:
                    age = t - start
                    if 0 < age < .4:
                        value += .03 * (1 - math.exp(-age * 180)) * math.exp(-age * 15) * math.sin(2 * math.pi * (1200 * age - 300 * age * age))
            if kind in ['storm', 'cliffs']:
                value += low * (.38 if kind == 'storm' else .12) * (.75 + .25 * math.sin(2 * math.pi * t / 12))
            if kind in ['lava', 'friends']:
                value += .008 * math.sin(2 * math.pi * 55 * t) * (.7 + .3 * math.sin(2 * math.pi * t / 8))
            if kind != 'birds':
                spacing = 1.5 if kind in ['pasture', 'orchard', 'dawn', 'homeward'] else 3
                for beat in range(max(0, int(t / spacing) - 2), int(t / spacing) + 1):
                    age = t - beat * spacing
                    f = hz(motif[beat % len(motif)])
                    env = (1 - math.exp(-age * 20)) * math.exp(-age * (.9 if kind in ['portal', 'depths'] else 1.6))
                    value += .024 * env * (math.sin(2 * math.pi * f * age) + .3 * math.sin(2 * math.pi * 2 * f * age))
        fade = max(0, min(1, t / .025, (seconds - 1 / RATE - t) / (.25 if checkpoint else .18)))
        data.extend(struct.pack('<h', round(value * fade * 32767)))
    output = io.BytesIO()
    with wave.open(output, 'wb') as wav:
        wav.setparams((1, 2, RATE, 0, 'NONE', 'not compressed'))
        wav.writeframes(data)
    return output.getvalue()

def export(path, data):
    if CHECK:
        assert path.read_bytes() == data, f'Stale {path}'
    else:
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_bytes(data)

def metrics(path, data):
    with wave.open(io.BytesIO(data)) as wav:
        samples = struct.unpack('<' + 'h' * wav.getnframes(), wav.readframes(wav.getnframes()))
    peak = max(abs(s) for s in samples) / 32768
    rms = math.sqrt(sum((s / 32768) ** 2 for s in samples) / len(samples))
    assert peak < .2 and samples[0] == samples[-1] == 0
    return {'asset': str(path.relative_to(ROOT)), 'sha256': hashlib.sha256(data).hexdigest(),
            'seconds': len(samples) / RATE, 'peakDbFS': round(20 * math.log10(peak), 3),
            'rmsDbFS': round(20 * math.log10(rms), 3), 'seamStepPcm': abs(samples[-1] - samples[0])}

manifest = []
dart = ["// Generated by scripts/chapter5-feedback/build-audio.py. Do not edit.",
        "const chapterSoundscapes = <String, String>{"]
rows = []
for chapter, scenes in SCENES.items():
    for index, (zone, (asset, description)) in enumerate(scenes.items()):
        key = f'{chapter}/{zone}'
        dart.append(f"  '{key}': 'audio/{asset}.wav',")
        if asset.startswith('chapter5-'):
            path = ROOT / f'apps/mobile/assets/audio/{asset}.wav'
            data = render(asset.removeprefix('chapter5-'))
            export(path, data)
            manifest.append(metrics(path, data))
        cue = f'chapter5-checkpoint-{chapter}-{zone}'
        path = ROOT / f'apps/mobile/assets/audio/{cue}.wav'
        data = render(zone, checkpoint=True, variant=index, chapter=chapter)
        export(path, data)
        manifest.append(metrics(path, data))
        rows.append((key, cue))
dart += ['};', 'const chapterCheckpointSounds = <String, String>{']
dart += [f"  '{key}': 'audio/{cue}.wav'," for key, cue in rows]
dart += ['};', '']
export(ROOT / 'apps/mobile/lib/gameplay/audio/chapter_soundscapes.dart', '\n'.join(dart).encode())
record = {'authorship': 'Original oscillator/noise scores by Codex, 2026-10-04; no external samples',
          'generatorSha256': hashlib.sha256(Path(__file__).read_bytes()).hexdigest(),
          'scenes': SCENES, 'exports': manifest,
          'boundary': 'PCM/hash validation does not prove speaker balance or physical microphone isolation.'}
export(ROOT / 'art/audio/chapter5/manifest.json', (json.dumps(record, indent=2) + '\n').encode())
print(f'{"Verified" if CHECK else "Exported"} {len(manifest)} original PCM assets, 28 scene routes and checkpoint melodies.')
