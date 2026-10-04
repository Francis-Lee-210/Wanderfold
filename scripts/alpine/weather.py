"""Quiet original weather synthesis: irregular air gusts and sparse light rain."""
import math
import random


class Wind:
    def __init__(self, seed, seconds):
        self.random = random.Random(seed)
        self.fast = self.slow = 0.0
        # Non-periodic broad gusts; no rhythmic breaking-wave envelope.
        self.gusts = [(seconds * p, width, strength) for p, width, strength in
                      [(.14, 1.3, .8), (.43, 2.1, .55), (.79, 1.7, .7)]]

    def sample(self, t):
        noise = self.random.uniform(-1, 1)
        self.fast = .72 * self.fast + .28 * noise
        self.slow = .975 * self.slow + .025 * noise
        gust = .12 + sum(strength * math.exp(-((t - at) / width) ** 2)
                         for at, width, strength in self.gusts)
        # Airy mid-band turbulence instead of the former deep surf-like rumble.
        return .12 * (self.fast - self.slow) * gust


class LightRain:
    def __init__(self, seed):
        self.random = random.Random(seed)
        self.next_drop = .15
        self.started = -1.0
        self.strength = 0.0
        self.low = 0.0

    def sample(self, t):
        noise = self.random.uniform(-1, 1)
        self.low = .8 * self.low + .2 * noise
        if t >= self.next_drop:
            self.started = t
            self.strength = self.random.uniform(.02, .045)
            self.next_drop = t + self.random.uniform(.16, .48)
        age = t - self.started
        drop = self.strength * math.exp(-age * 35) * noise if age < .14 else 0
        return .010 * self.low + drop
