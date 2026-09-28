"""Deterministic original synthesis; no recorded or third-party audio sources."""
from pathlib import Path
import math
import random
import struct
import wave
import io
import sys

root = Path(__file__).resolve().parents[2]
rate, seconds = 22050, 12
check = '--check' in sys.argv
for name in ('rain', 'wind', 'refuge'):
    rng = random.Random(552)
    samples = []
    smooth = 0.0
    for i in range(rate * seconds):
        t = i / rate
        noise = rng.uniform(-1, 1)
        smooth = smooth * .985 + noise * .015
        # Crossfade-free loop edges. Low amplitude leaves speech comfortable.
        envelope = min(1, t / .3, (seconds - t) / .3)
        if name == 'rain':
            value = noise * .035 + smooth * .35
        elif name == 'wind':
            value = smooth * (.7 + .3 * math.sin(2 * math.pi * t / 12))
        else:
            value = sum(math.sin(2 * math.pi * hz * t) * .013
                        for hz in (110, 165, 220, 275)) * (.65 + .35 * math.sin(math.pi * t / 12))
        samples.append(struct.pack('<h', round(max(-1, min(1, value * envelope)) * 32767)))
    data = io.BytesIO()
    with wave.open(data, 'wb') as wav:
        wav.setparams((1, 2, rate, 0, 'NONE', 'not compressed'))
        wav.writeframes(b''.join(samples))
    target = root / f'apps/mobile/assets/audio/alpine-{name}.wav'
    if check:
        assert target.read_bytes() == data.getvalue(), f'Stale {target.name}'
    else:
        target.write_bytes(data.getvalue())
print('Checked original alpine ambience.' if check else 'Built original alpine ambience.')
