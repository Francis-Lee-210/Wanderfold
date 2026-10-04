"""Deterministic original synthesis; no recorded or third-party audio sources."""
from pathlib import Path
import math
import struct
import wave
import io
import sys
sys.dont_write_bytecode = True
from scores import ascent

root = Path(__file__).resolve().parents[2]
rate, seconds = 22050, 12
check = '--check' in sys.argv
for name in ('rain', 'wind', 'refuge'):
    samples = []
    for i in range(rate * seconds):
        t = i / rate
        # Crossfade-free loop edges. Low amplitude leaves speech comfortable.
        envelope = min(1, t / .3, (seconds - t) / .3)
        if name in ('rain', 'wind'):
            value = ascent(t, name)
        else:
            # Fireside C-major phrase with a soft bass/chord accompaniment.
            value = sum(math.sin(2 * math.pi * hz * t) * .008
                        for hz in (130.81, 164.81, 196))
            melody = [64, 67, 72, 71, 69, 67, 62, 60]
            for beat in range(max(0, int(t / 1.5) - 2), int(t / 1.5) + 1):
                age = t - beat * 1.5
                f = 440 * 2 ** ((melody[beat % 8] - 69) / 12)
                value += .052 * (1 - math.exp(-age * 50)) * math.exp(-age * 1.4) * (math.sin(2 * math.pi * f * age) + .15 * math.sin(4 * math.pi * f * age))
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
