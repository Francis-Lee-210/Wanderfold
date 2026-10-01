"""Original, deterministic, quiet sound design. No external recordings/music."""
from pathlib import Path
import io
import math
import random
import struct
import sys
import wave

ROOT = Path(__file__).resolve().parents[2] / "apps/mobile/assets/audio"
RATE = 22050
LOOPS = ["forest", "dunes", "sea", "steam", "town", "lake", "fjord", "stars", "city", "tower"]
CUES = ["footstep", "sand", "surf", "row"]

def render(kind):
    loop = kind in LOOPS
    duration = 12 if loop else (.18 if kind == "footstep" else 1.0)
    rng = random.Random(kind)
    low = 0
    samples = bytearray()
    for i in range(round(RATE * duration)):
        t = i / RATE
        low = .97 * low + .03 * rng.uniform(-1, 1)
        envelope = min(1, t * 8, (duration - t) * 8)
        swell = .65 + .35 * math.sin(2 * math.pi * t / 6)
        if not loop:
            envelope = math.sin(math.pi * t / duration) ** 2
            value = low * (.5 if kind == "footstep" else .35)
            if kind == "row":
                value += .015 * math.sin(2 * math.pi * (140 * t + 80 * t * t))
        else:
            value = low * {"forest": .12, "dunes": .3, "sea": .5, "steam": .4,
                          "lake": .23, "fjord": .38}.get(kind, .07) * swell
            notes = [220, 275, 330, 440] if kind == "town" else [165, 220, 330]
            value += sum(.009 * math.sin(2 * math.pi * f * t) for f in notes)
            if kind in ["forest", "lake"]:
                u = t % 4
                if 1 < u < 1.35:
                    value += .035 * math.sin(math.pi * (u - 1) / .35) ** 2 * math.sin(2 * math.pi * (1600 * u + 250 * u * u))
            if kind in ["town", "stars", "tower"]:
                u = t % 1.5
                value += .04 * math.exp(-u * 4) * (1 - math.exp(-u * 45)) * math.sin(2 * math.pi * notes[int(t / 1.5) % len(notes)] * t)
            if kind == "steam":
                value += .025 * math.sin(2 * math.pi * 55 * t) * swell
        samples.extend(struct.pack("<h", round(max(-.25, min(.25, value * envelope)) * 32767)))
    result = io.BytesIO()
    with wave.open(result, "wb") as out:
        out.setnchannels(1)
        out.setsampwidth(2)
        out.setframerate(RATE)
        out.writeframes(samples)
    return result.getvalue()

for name in LOOPS + CUES:
    path = ROOT / f"scenic-{name}.wav"
    data = render(name)
    if "--check" in sys.argv:
        assert path.read_bytes() == data, path
    else:
        path.write_bytes(data)
print("Verified 10 original regional loops and four movement cues.")
