// Original Swaybound sound score. All voices are synthesized; no sampled audio.
export const sampleRate = 44100;
const tau = Math.PI * 2;
const clamp = value => Math.max(0, Math.min(1, value));
const ease = value => .5 - .5 * Math.cos(Math.PI * clamp(value));
const sine = cycles => Math.sin(tau * cycles);

// Smooth onset and release keep short feedback sounds free of hard clicks.
function envelope(t, length, attack = .016, release = .08, decay = 2.5) {
  if (t <= 0 || t >= length) return 0;
  return ease(t / attack) * ease((length - t) / release) * Math.exp(-decay * t / length);
}

function glide(t, length, from, to) {
  return from * t + (to - from) * t * t / (2 * length);
}

function bell(t, frequency, length, strength = 1) {
  const e = envelope(t, length, .02, .14, 3.2);
  return strength * e * (sine(frequency * t)
    + .16 * Math.exp(-4 * t) * sine(2 * frequency * t)
    + .035 * Math.exp(-7 * t) * sine(3 * frequency * t));
}

function phrase(t, notes) {
  return notes.reduce((sum, [start, frequency, length, strength = 1]) =>
    sum + bell(t - start, frequency, length, strength), 0);
}

// A fixed-seed set of low-amplitude sine partials supplies the paper texture.
// This is an oscillator bank, not a sampled recording or a noise asset.
function texture(seed, count) {
  let state = seed >>> 0;
  const next = () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
  return Array.from({ length: count }, () => ({
    frequency: 170 + next() * 850,
    phase: next(),
    amplitude: (.4 + next() * .6) / count,
  }));
}
const paperPartials = texture(734, 18);
const paper = t => paperPartials.reduce((sum, p) =>
  sum + p.amplitude * sine(p.frequency * t + p.phase), 0);

const ambientLength = 16;
// Whole cycles per loop keep pitch and modulation phase continuous at the seam.
const loopFrequency = frequency => Math.round(frequency * ambientLength) / ambientLength;
const chord = [146.8324, 220, 246.9417, 293.6648, 369.9944].map(loopFrequency);
const melody = [440, 493.8833, 587.3295, 493.8833].map(loopFrequency);

function ambient(t, channel) {
  let value = 0;
  chord.forEach((frequency, index) => {
    const breathing = .74 + .26 * Math.cos(tau * t / ambientLength + index * .7);
    const pan = (index - 2) * .2 + .07 * Math.sin(tau * t / ambientLength);
    const gain = Math.sqrt((1 + (channel === 0 ? -pan : pan)) / 2);
    const phase = frequency * t + (index % 2) * .5;
    value += gain * breathing * (.12 * sine(phase)
      + .018 * sine(2 * phase) + .004 * sine(3 * phase));
  });
  melody.forEach((frequency, index) => {
    const centre = 2 + index * 4;
    // A raised cosine window has zero value and slope at both ends.
    const distance = Math.abs(t - centre);
    const window = distance < 1.6 ? (.5 + .5 * Math.cos(Math.PI * distance / 1.6)) ** 2 : 0;
    const gain = channel === index % 2 ? .052 : .038;
    value += window * gain * (sine(frequency * t) + .035 * sine(2 * frequency * t));
  });
  return value;
}

export const cues = [
  {
    id: 'jump', title: 'Fold lift', seconds: .24, channels: 1, peak: .17,
    description: 'A small rounded rising tone for an accepted jump.',
    sample: t => {
      const phase = glide(t, .24, 240, 420);
      return envelope(t, .24, .012, .07, 1.5) * (sine(phase) + .055 * sine(2 * phase));
    },
  },
  {
    id: 'landing', title: 'Paper step', seconds: .19, channels: 1, peak: .12,
    description: 'A soft low contact sound for landing after a fall or jump.',
    sample: t => envelope(t, .19, .008, .08, 4) *
      (sine(glide(t, .19, 135, 90)) + .15 * paper(t)),
  },
  {
    id: 'checkpoint', title: 'Saved light', seconds: .88, channels: 1, peak: .19,
    description: 'Two warm notes acknowledge a newly reached checkpoint.',
    sample: t => phrase(t, [[0, 369.9944, .65], [.2, 493.8833, .68, .8]]),
  },
  {
    id: 'death', title: 'Fold return', seconds: .66, channels: 1, peak: .15,
    description: 'A gentle downward tone marks failure without a sharp alarm.',
    sample: t => {
      const phase = glide(t, .66, 293.6648, 146.8324);
      return envelope(t, .66, .028, .17, 1.8) * (sine(phase) + .075 * sine(2 * phase));
    },
  },
  {
    id: 'gate', title: 'Paper opening', seconds: .5, channels: 1, peak: .13,
    description: 'A muted rising fold for a gate changing from closed to open.',
    sample: t => envelope(t, .5, .045, .14, 1.7) *
      (.65 * sine(glide(t, .5, 165, 220)) + .36 * paper(t)),
  },
  {
    id: 'mechanism-success', title: 'Crossing ready', seconds: .75, channels: 1, peak: .18,
    description: 'A brief rising pair confirms a ready mechanism or a docked ferry/elevator; microphone feedback waits for capture shutdown.',
    sample: t => phrase(t, [[0, 293.6648, .58, .75], [.17, 440, .58]]),
  },
  {
    id: 'completion', title: 'Light arrives', seconds: 1.65, channels: 1, peak: .21,
    description: 'A restrained three-note D-major resolution for level completion.',
    sample: t => phrase(t, [[0, 293.6648, 1.12, .75], [.24, 369.9944, 1.15, .8], [.5, 440, 1.15]]),
  },
  {
    id: 'ambient', title: 'Paper drift', seconds: ambientLength, channels: 2, peak: .095,
    loop: true,
    description: 'A quiet sixteen-second D-major-sixth pad and sparse four-note figure; no percussion.',
    sample: ambient,
  },
];
