"""Original restrained adventure scores. Pure musical tones, no weather noise."""
import math

def hz(note):
    return 440 * 2 ** ((note - 69) / 12)

PHRASES = {
    'rain': ([62, 65, 69, 67, 65, 62, 61, 64], [50, 46, 43, 45]),
    'wind': ([69, 72, 76, 74, 72, 69, 68, 71], [45, 41, 38, 40]),
    'storm': ([65, 68, 72, 75, 72, 68, 64, 67], [41, 37, 34, 36]),
    'cliffs': ([64, 71, 67, 74, 72, 71, 66, 63], [40, 36, 33, 35]),
}

def ascent(t, region):
    melody, roots = PHRASES[region]
    value = 0.0
    # Measured minor-key string pulses suggest exposure and forward movement.
    beat = int(t / .5)
    for j in range(max(0, beat - 3), beat + 1):
        age = t - j * .5
        root = roots[(j // 6) % len(roots)]
        note = root + [12, 19, 24, 15, 19, 22][j % 6]
        f = hz(note)
        env = (1 - math.exp(-age * 30)) * math.exp(-age * 4)
        value += .029 * env * (math.sin(2 * math.pi * f * age)
                              + .18 * math.sin(4 * math.pi * f * age))
    # Slow bowed melody, with a rounded low-register harmonic foundation.
    phrase = int(t / 1.5)
    for j in range(max(0, phrase - 2), phrase + 1):
        age = t - j * 1.5
        f = hz(melody[j % len(melody)])
        env = (1 - math.exp(-age * 4)) * math.exp(-age * 1.25)
        value += .036 * env * (math.sin(2 * math.pi * f * age)
                              + .13 * math.sin(6 * math.pi * f * age))
    root = roots[int(t / 3) % len(roots)]
    swell = math.sin(math.pi * (t % 3) / 3) ** 2
    value += sum(.01 * swell * math.sin(2 * math.pi * hz(root + n) * t)
                 for n in (0, 7, 12))
    return value
