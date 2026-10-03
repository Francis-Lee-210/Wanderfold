// Original editable Wanderfold Web mark, in a 100 × 100 logical square.
// Two open, folded pages share a spine. Their lower outline quietly suggests W.
// This master is independent of the existing Swaybound mobile launcher artwork.
export const webPalette = {
  paper: '#F0E6D2',
  surface: '#FFF9ED',
  ink: '#223C42',
  glowBlue: '#3D8794',
};

const poly = (color, ...points) => ({ color, points });
export const webMark = {
  id: 'wanderfold-open-book',
  title: 'Wanderfold folded storybook',
  shapes: [
    // Broad page contours keep the fold and open-book silhouette at 16 pixels.
    poly(webPalette.ink, 10, 20, 53, 33, 53, 74, 20, 86),
    poly(webPalette.surface, 18, 31, 46, 39, 46, 69, 26, 76),
    poly(webPalette.ink, 47, 33, 90, 20, 80, 86, 47, 74),
    poly(webPalette.surface, 54, 39, 82, 31, 74, 76, 54, 69),
    // A single blue edge is the colour carried into the journey.
    poly(webPalette.glowBlue, 47, 33, 90, 20, 82, 31, 54, 39),
  ],
};
