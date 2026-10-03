"""Original Chapter 5 scores and soundscapes; no recordings or external samples.

Exports named scene loops, 17 short checkpoint melodies, a Dart routing table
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
sys.path.insert(0, str(ROOT / 'scripts/alpine'))
sys.dont_write_bytecode = True
from scores import ascent
SCENES = {
    '5-1': {
        'pasture': ('chapter5-pasture', 'Meadow strings and birds'),
        'entrance': ('glowworm-cave-water', 'Quiet droplets and peaceful cave melody, including the meeting cave'),
        'colony': ('chapter5-depths', 'Distant drops and suspended melody, without flowing water'),
        'ferry': ('chapter5-river', 'Droplets and a slow melody, without flowing water'),
    },
    '5-2': {
        'foothills': ('alpine-rain', 'Minor-key adventure strings, without rain'),
        'snowline': ('alpine-wind', 'Exposed-ascent melody, without wind'),
        'camp': ('alpine-refuge', 'Warm shelter'),
        'upper': ('chapter5-storm', 'Tense ridge ostinato, without weather noise'),
        'cliff': ('chapter5-cliffs', 'Suspended climbing melody, without weather noise'),
        'summit': ('chapter5-dawn', 'Broad rising orchestral sunrise phrase'),
    },
    '5-3': {
        'forest': ('chapter5-birds', 'Waipoua birds and leaf air, without a music pad'),
        'dunes': ('scenic-dunes-sea', 'Quiet coastal sea, without sand'),
        'beach': ('scenic-sea', 'Gentle surf'),
        'geothermal': ('scenic-steam', 'Relaxing Rotorua score, without water'),
        'napier': ('scenic-town', 'Town dusk; existing live duet retained'),
        'queenstown': ('scenic-lake', 'Lake air'),
        'milford': ('scenic-fjord', 'Waterfall and fjord air'),
        'tekapo': ('scenic-stars', 'Night-sky bells'),
        'street': ('scenic-city', 'Gentle crowd cheers, without sea or traffic'),
        'tower': ('scenic-tower', 'Sky Tower piano, without sea'),
        'orchard': ('chapter5-orchard', 'Warm plucked strings and soft watermill rhythm'),
    },
    '5-4': {
        'village': ('round-door-meadow', 'Existing watermill meadow score'),
        'threshold': ('chapter5-portal', 'Quiet magical doorway chimes'),
        'ash': ('round-door-ash', 'Existing ash-road drone'),
        'causeway': ('chapter5-lava', 'Low volcanic rumble and measured crossing pulse'),
        'companions': ('chapter5-friends', 'Sparse protective crossing motif'),
        'return': ('chapter5-homeward', 'A gentle hopeful return melody'),
        'feast': ('chapter5-orchard', 'The same watermill orchard score as 5-3'),
    },
}

# Four-note arrivals echo each setting's register and mood. Keep these authored
# phrases explicit: cycling six transpositions reused PCM across unrelated rooms.
CHECKPOINT_SCORES = {
    'pasture': ([62, 66, 69, 74], 'pluck'),
    'entrance': ([69, 76, 81, 76], 'bell'),
    'colony': ([57, 64, 69, 76], 'bell'),
    'ferry': ([62, 69, 71, 74], 'soft'),
    'foothills': ([60, 65, 67, 72], 'soft'),
    'snowline': ([65, 72, 76, 79], 'bell'),
    'camp': ([60, 64, 67, 72], 'pluck'),
    'upper': ([53, 60, 65, 67], 'soft'),
    'cliff': ([57, 64, 71, 76], 'soft'),
    'summit': ([62, 66, 74, 78], 'bell'),
    'village': ([62, 66, 69, 76], 'pluck'),
    'threshold': ([64, 71, 76, 78], 'bell'),
    'ash': ([48, 55, 60, 63], 'soft'),
    'causeway': ([50, 57, 60, 65], 'soft'),
    'companions': ([57, 60, 64, 67], 'soft'),
    'return': ([62, 69, 74, 78], 'pluck'),
    'feast': ([60, 64, 69, 72], 'pluck'),
}

def hz(note):
    return 440 * 2 ** ((note - 69) / 12)

INTERACTION_SCORES = {
    # Restore the prior scene-specific arrival melodies to accepted Interact,
    # never to autosave. Secondary actions have their own authored response.
    'forest/moment-0': ([74, 81, 78, 86], 'bell', 0),
    'dunes/board': ([62, 69, 74, 71], 'soft', 1),
    'dunes/land': ([74, 69, 66, 62], 'pluck', 1),
    'beach/board': ([65, 69, 72, 77], 'soft', 2),
    'beach/put-down': ([77, 72, 69, 65], 'pluck', 2),
    'geothermal/moment-0': ([57, 64, 69, 73], 'bell', 3),
    'napier/moment-0': ([60, 64, 67, 69], 'pluck', 4),
    'milford/board': ([57, 64, 69, 71], 'bell', 6),
    'tekapo/moment-0': ([76, 83, 81, 88], 'bell', 7),
    'tekapo/moment-1': ([69, 76, 80, 83], 'soft', 7),
    'street/moment-0': ([60, 67, 69, 72], 'pluck', 8),
    'tower/moment-0': ([67, 74, 79, 83], 'bell', 9),
}

def render(kind, checkpoint=False, variant=0, interaction=False):
    cue = checkpoint or interaction
    seconds = 1.65 if cue else 24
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
    if cue:
        if interaction:
            phrase, tone, variant = INTERACTION_SCORES[kind]
        else:
            phrase, tone = CHECKPOINT_SCORES[kind]
        attack, decay, partial, ratio = {
            'soft': (35, 3.4, .12, 2),
            'pluck': (90, 4.2, .24, 2),
            'bell': (100, 4.6, .28, 2.01),
        }[tone]
    for i in range(round(RATE * seconds)):
        t = i / RATE
        low = .994 * low + .006 * rng.uniform(-1, 1)
        value = 0.0
        if cue:
            for j, note in enumerate(phrase):
                age = t - j * (.22 + .02 * (variant % 3))
                if age >= 0:
                    f = hz(note)
                    env = (1 - math.exp(-age * attack)) * math.exp(-age * decay)
                    value += .085 * env * (math.sin(2 * math.pi * f * age) + partial * math.sin(2 * math.pi * f * ratio * age))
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
                for start in [2.3, 8.7, 15.1, 20.4]:
                    age = t - start
                    if 0 < age < .4:
                        value += .012 * (1 - math.exp(-age * 180)) * math.exp(-age * 15) * math.sin(2 * math.pi * (1200 * age - 300 * age * age))
            if kind in ['storm', 'cliffs']:
                value += ascent(t, kind)
            if kind in ['lava', 'friends']:
                value += .008 * math.sin(2 * math.pi * 55 * t) * (.7 + .3 * math.sin(2 * math.pi * t / 8))
            if kind == 'dawn':
                # Wide, slow brass/string-like harmonics and changing chords;
                # the summit should open out after the exposed wind sections.
                chords = [(50, 57, 62, 66), (47, 54, 59, 62), (43, 50, 55, 59), (45, 52, 57, 61)]
                chord = chords[int(t / 6) % 4]
                swell = math.sin(math.pi * (t % 6) / 6) ** 2
                value += sum(.016 * swell * (math.sin(2 * math.pi * hz(n) * t) + .24 * math.sin(4 * math.pi * hz(n) * t)) for n in chord)
            if kind not in ['birds', 'storm', 'cliffs']:
                spacing = 1.5 if kind in ['pasture', 'orchard', 'dawn', 'homeward'] else 3
                for beat in range(max(0, int(t / spacing) - 2), int(t / spacing) + 1):
                    age = t - beat * spacing
                    f = hz(motif[beat % len(motif)])
                    env = (1 - math.exp(-age * 20)) * math.exp(-age * (.9 if kind in ['portal', 'depths'] else 1.6))
                    value += (.045 if kind == 'dawn' else .024) * env * (math.sin(2 * math.pi * f * age) + .3 * math.sin(2 * math.pi * 2 * f * age))
        fade = max(0, min(1, t / .025, (seconds - 1 / RATE - t) / (.25 if cue else .18)))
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
cue_hashes = {}
assert set(CHECKPOINT_SCORES) == {zone for chapter, scenes in SCENES.items() if chapter != '5-3' for zone in scenes}
for chapter, scenes in SCENES.items():
    for index, (zone, (asset, description)) in enumerate(scenes.items()):
        key = f'{chapter}/{zone}'
        dart.append(f"  '{key}': 'audio/{asset}.wav',")
        if asset.startswith('chapter5-') and not any(row['asset'].endswith(f'/{asset}.wav') for row in manifest):
            path = ROOT / f'apps/mobile/assets/audio/{asset}.wav'
            data = render(asset.removeprefix('chapter5-'))
            export(path, data)
            manifest.append(metrics(path, data))
        if chapter == '5-3':
            continue  # Scenic saves are silent; only accepted Interact sounds.
        cue = f'chapter5-checkpoint-{chapter}-{zone}'
        path = ROOT / f'apps/mobile/assets/audio/{cue}.wav'
        data = render(zone, checkpoint=True, variant=index)
        digest = hashlib.sha256(data).hexdigest()
        assert digest not in cue_hashes, f'Duplicate checkpoint PCM: {key} and {cue_hashes.get(digest)}'
        cue_hashes[digest] = key
        export(path, data)
        manifest.append(metrics(path, data))
        rows.append((key, cue))
dart += ['};', 'const chapterCheckpointSounds = <String, String>{']
dart += [f"  '{key}': 'audio/{cue}.wav'," for key, cue in rows]
dart += ['};', 'const scenicInteractionSounds = <String, String>{']
interaction_hashes = set()
for key in INTERACTION_SCORES:
    name = f'scenic-interact-{key.replace("/", "-")}'
    path = ROOT / f'apps/mobile/assets/audio/{name}.wav'
    data = render(key, interaction=True)
    digest = hashlib.sha256(data).hexdigest()
    assert digest not in interaction_hashes, f'Duplicate interaction PCM: {key}'
    interaction_hashes.add(digest)
    export(path, data)
    manifest.append(metrics(path, data))
    dart.append(f"  '{key}': 'audio/{name}.wav',")
dart += ['};', '']
export(ROOT / 'apps/mobile/lib/gameplay/audio/chapter_soundscapes.dart', '\n'.join(dart).encode())
record = {'authorship': 'Original oscillator/noise scores by Codex, 2026-10-04; no external samples',
          'generatorSha256': hashlib.sha256(Path(__file__).read_bytes()).hexdigest(),
          'scenes': SCENES, 'checkpointScores': CHECKPOINT_SCORES,
          'interactionScores': INTERACTION_SCORES, 'exports': manifest,
          'boundary': 'PCM/hash validation does not prove speaker balance or physical microphone isolation.'}
export(ROOT / 'art/audio/chapter5/manifest.json', (json.dumps(record, indent=2) + '\n').encode())
print(f'{"Verified" if CHECK else "Exported"} {len(manifest)} original PCM assets, 28 scene routes, {len(cue_hashes)} checkpoint melodies and {len(interaction_hashes)} distinct interaction melodies.')
