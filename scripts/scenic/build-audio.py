"""Deterministic sound design; city uses the credited CC0 crowd master."""
from pathlib import Path
import io
import math
import random
import struct
import sys
import wave

ROOT = Path(__file__).resolve().parents[2] / "apps/mobile/assets/audio"
RATE = 22050
LOOPS = ["dunes-sea", "sea", "steam", "town", "lake", "fjord", "stars", "city", "tower"]
CUES = [ "surf", "row", "fireworks", "interact"]

def piano(t, notes, spacing=1.5):
    value = 0
    for beat in range(max(0, int(t / spacing) - 4), int(t / spacing) + 1):
        age = t - beat * spacing
        f = 440 * 2 ** ((notes[beat % len(notes)] - 69) / 12)
        env = (1 - math.exp(-age * 160)) * math.exp(-age * 1.7)
        value += .035 * env * sum(math.sin(2 * math.pi * f * k * age) * math.exp(-age * k * .25) / k ** 2 for k in range(1, 6))
    return value

def render(kind):
    loop = kind in LOOPS
    duration = 12 if loop else (.32 if kind == "interact" else 1.0)
    rng = random.Random("sea" if kind == "dunes-sea" else kind)
    low = 0
    samples = bytearray()
    for i in range(round(RATE * duration)):
        t = i / RATE
        low = .97 * low + .03 * rng.uniform(-1, 1)
        envelope = min(1, t * 8, (duration - t) * 8)
        swell = .65 + .35 * math.sin(2 * math.pi * t / 6)
        if not loop:
            envelope = math.sin(math.pi * t / duration) ** 2
            value = low * .35
            if kind == "row":
                value += .015 * math.sin(2 * math.pi * (140 * t + 80 * t * t))
            if kind == "fireworks":
                value = (.08 * math.sin(2 * math.pi * (62*t-15*t*t)) * math.exp(-6*t)
                         + low * .7 * math.exp(-3*t))
            if kind == "interact":
                value = .10 * math.exp(-t * 7) * (math.sin(2 * math.pi * 660 * t) + .25 * math.sin(2 * math.pi * 990 * t))
        elif kind == "tower":
            value = piano(t, [67, 74, 71, 78, 76, 71, 69, 74])
            value += piano(t, [48, 55, 52, 59], 3) * .5
        elif kind == "steam":
            # Rotorua: a slow warm score, deliberately without a noise bed.
            value = piano(t, [57, 64, 69, 73, 71, 69, 64, 61], 1.5) * .65
            value += sum(.006 * math.sin(2 * math.pi * f * t) for f in [110, 164.81, 220])
        elif kind == "dunes-sea":
            # Retain the existing sea texture, without sand grains or music.
            value = .18 * low * swell
        else:
            value = low * {"forest": .12, "sea": .5, "steam": .4,
                          "lake": .23, "fjord": .38, "town": .008, "stars": .006}.get(kind, .07) * swell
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

def crowd():
    # CC0: Small crowd cheering by misjoc (Freesound 400590). See sources/README.
    # Soft separated cheers, with no tyre/engine noise, synthetic hiss or water.
    source = ROOT.parents[3] / "art/audio/chapter5/sources/misjoc-crowd-400590.wav"
    with wave.open(str(source), "rb") as master:
        assert (master.getnchannels(), master.getsampwidth(), master.getframerate()) == (1, 2, RATE)
        pcm = struct.unpack("<" + "h" * master.getnframes(), master.readframes(master.getnframes()))
    peak = max(abs(v) for v in pcm)
    duration = 24
    values = [0.0] * (RATE * duration)
    for start, gain in [(1.2, .075), (10.5, .055), (18.0, .060)]:
        for j, sample in enumerate(pcm):
            at = round(start * RATE) + j
            if at >= len(values): break
            fade = min(1, j / (RATE * .55), (len(pcm) - j - 1) / (RATE * .85))
            values[at] += sample / peak * gain * fade
    data = io.BytesIO()
    with wave.open(data, "wb") as out:
        out.setparams((1, 2, RATE, 0, 'NONE', 'not compressed'))
        out.writeframes(b''.join(struct.pack('<h', round(v * 32767)) for v in values))
    return data.getvalue()

def duet():
    # Original sixteen-beat phrase in C major. Bellows-driven detuned reed
    # harmonics carry the melody; decaying plucked strings arpeggiate four chords.
    duration = 8.0
    melody = [64, 67, 69, 67, 64, 62, 60, 64, 65, 69, 72, 69, 67, 64, 62, 60]
    chords = [(48,55,60,64), (45,52,57,60), (41,48,53,57), (43,50,55,59)]
    def frequency(note): return 440 * 2 ** ((note - 69) / 12)
    data = bytearray()
    for i in range(round(RATE*duration)):
        t = i / RATE
        beat = min(15, int(t / .5)); u = t - beat * .5
        f = frequency(melody[beat])
        reed_env = min(1, u/.035, (.5-u)/.065)
        vibrato = .003 * math.sin(2*math.pi*5.2*t)
        reed = sum(math.sin(2*math.pi*f*k*(1+vibrato)*u) / k**1.7 for k in range(1,7))
        reed += .22*math.sin(2*math.pi*f*1.006*u)
        guitar = 0.0
        for pluck in range(max(0, int(t/.25)-6), int(t/.25)+1):
            age = t - pluck * .25
            note = chords[min(3, pluck//8)][pluck%4]
            tone = frequency(note)
            guitar += math.exp(-age*3.5) * (1-math.exp(-age*180)) * sum(
                math.sin(2*math.pi*tone*k*age) * math.exp(-age*k*.7)/k**1.5 for k in range(1,8))
        value = (.10*reed*reed_env + .13*guitar) * min(1,t/.06,(duration-t)/.3)
        data.extend(struct.pack("<h", round(max(-.8,min(.8,value))*32767)))
    out = io.BytesIO()
    with wave.open(out,"wb") as file:
        file.setnchannels(1); file.setsampwidth(2); file.setframerate(RATE); file.writeframes(data)
    return out.getvalue()

for name in LOOPS + CUES + ["duet"]:
    path = ROOT / f"scenic-{name}.wav"
    data = duet() if name == "duet" else crowd() if name == "city" else render(name)
    if "--check" in sys.argv:
        assert path.read_bytes() == data, path
    else:
        path.write_bytes(data)
print("Verified nine regional loops, four effects and the unchanged original accordion/guitar duet.")
