// Original editable Swaybound marks, in a 100 × 100 logical square.
// Shared Paper Theatre colours; no imported images, paths, fonts or clip art.
import { palette } from '../paper-theatre/source.mjs';

const c = palette;
const poly = (color, ...points) => ({ color, points });
export const background = c.tealShade;
export const selectedId = 'light-cradle';
export const candidates = [
  {
    id: 'lantern-traveller', label: 'A', title: 'Lantern traveller',
    shapes: [
      poly(c.teal, 32, 47, 55, 47, 66, 84, 22, 84),
      poly(c.paper, 45, 49, 57, 51, 63, 82, 36, 82),
      poly(c.paperShade, 45, 49, 46, 72, 36, 82),
      poly(c.gold, 31, 76, 43, 53, 36, 81),
      poly(c.ink, 43, 35, 57, 36, 58, 48, 44, 55),
      poly(c.paper, 21, 33, 44, 16, 65, 33, 45, 50),
      poly(c.paperShade, 21, 33, 44, 16, 40, 45),
      poly(c.paper, 54, 56, 72, 64, 70, 69, 53, 62),
      poly(c.gold, 75, 60, 85, 73, 75, 86, 66, 73),
      poly(c.glow, 75, 65, 81, 73, 75, 81, 70, 73),
    ],
  },
  {
    id: 'sway-fold', label: 'B', title: 'Sway fold',
    shapes: [
      poly(c.paper, 20, 32, 49, 14, 78, 32, 51, 51, 79, 70, 50, 88, 21, 70, 47, 51),
      poly(c.paperShade, 20, 32, 49, 35, 51, 51, 47, 51),
      poly(c.paperShade, 47, 51, 50, 69, 21, 70),
      poly(c.teal, 49, 35, 78, 32, 51, 51),
      poly(c.teal, 50, 69, 79, 70, 50, 88),
      poly(c.gold, 74, 14, 83, 24, 74, 34, 65, 24),
      poly(c.glow, 74, 18, 79, 24, 74, 30, 69, 24),
    ],
  },
  {
    id: 'light-cradle', label: 'C', title: 'Light cradle',
    shapes: [
      // A broad folded arch protects the same diamond light the traveller holds.
      poly(c.paper, 16, 80, 20, 37, 49, 14, 80, 37, 84, 80, 71, 80, 68, 44, 49, 30, 33, 44, 29, 80),
      poly(c.paperShade, 20, 37, 49, 14, 49, 30, 33, 44, 29, 80, 16, 80),
      poly(c.coral, 20, 37, 33, 27, 38, 38, 33, 44),
      poly(c.gold, 50, 40, 66, 60, 50, 82, 35, 60),
      poly(c.glow, 50, 40, 50, 82, 35, 60),
      poly(c.paper, 39, 88, 50, 93, 61, 88, 59, 96, 41, 96),
    ],
  },
];
export { palette };
