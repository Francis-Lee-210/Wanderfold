// Stage names follow apps/mobile/assets/levels/campaign.json; 5-3 locations and
// scene titles follow apps/mobile/assets/levels/nz-scenic-journey.stage.json.
export const OUTFITS = [
  { id: 'glowworm', title: 'Follow the glow', place: '5–1 · Glowworm Cavern', detail: 'A headlamp, a familiar cloak, and a light to follow.', scene: 'cavern.jpg' },
  { id: 'alpine', title: 'Above the clouds', place: '5–2 · Alpine Ascent', detail: 'Rope packed. Jacket fastened. One more step toward the summit.', scene: 'summit.jpg' },
  { id: 'forest', title: 'Between the giants', place: '5–3 · Waipoua', detail: 'An explorer’s vest for a quiet walk beneath the canopy.', scene: 'forest.jpg' },
  { id: 'dunes', title: 'The sea beyond', place: '5–3 · Te Paki', detail: 'Light layers and warm colours for the open dunes.', scene: 'dunes.jpg' },
  { id: 'beach', title: 'Carried by the tide', place: '5–3 · Abel Tasman', detail: 'A leaf-print shirt. Bare feet. A little salt in the air.', scene: 'beach.jpg' },
  { id: 'geothermal', title: 'The earth breathes', place: '5–3 · Rotorua', detail: 'A blue jacket for the paths between steam and stone.', scene: 'geothermal.jpg' },
  { id: 'napier', title: 'A paper city at dusk', place: '5–3 · Napier', detail: 'A rose-coloured waistcoat for an afternoon in town.', scene: 'napier.jpg' },
  { id: 'queenstown', title: 'Room to breathe', place: '5–3 · Queenstown', detail: 'A knitted jumper and a blue vest for the cooler air.', scene: 'queenstown.jpg' },
  { id: 'milford', title: 'Beneath the falls', place: '5–3 · Milford', detail: 'A bright life vest among deep water and taller mountains.', scene: 'milford.jpg' },
  { id: 'tekapo', title: 'A sky full of stories', place: '5–3 · Tekapo', detail: 'A warm plum jacket for the last light by the lake.', scene: 'tekapo.jpg' },
  { id: 'street', title: 'The sky city', place: '5–3 · Auckland', detail: 'A familiar jacket, a golden jumper, a street still to explore.', scene: 'street.jpg' },
  { id: 'tower', title: 'All the roads', place: '5–3 · Sky Tower', detail: 'A bow tie and a suit for a view above the city.', scene: 'tower.jpg' },
  { id: 'round-door', title: 'An unexpected invitation', place: '5–4 · Beyond the Round Door', detail: 'A scarf, a satchel, and everything needed for a new beginning.', scene: 'village.jpg' },
  { id: 'cloak', title: 'Carry the journey onward', place: '5–4 · Beyond the Round Door (cloak)', detail: 'A green cloak to catch the wind on the next adventure.', scene: 'village.jpg' },
] as const
export const VIEWS = ['Left', 'Front', 'Right'] as const
export function wardrobeFrame(progress: number) {
  const frame = Math.min(OUTFITS.length * VIEWS.length - 1, Math.floor(Math.max(0, Math.min(1, progress)) * OUTFITS.length * VIEWS.length))
  return { outfit: Math.floor(frame / VIEWS.length), view: frame % VIEWS.length }
}
