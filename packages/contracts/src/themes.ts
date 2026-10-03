/** Presentation only. Hazards are always explicit, independently editable entities. */
export const LEVEL_THEMES = {
  'round-door-pastoral': { label: 'Round door · pastoral', assetPackId: 'round-door-gouache-v1', terrain: 'grass-earth', weather: 'clear' },
  'round-door-volcanic': { label: 'Round door · volcanic', assetPackId: 'round-door-gouache-v1', terrain: 'ash-basalt', weather: 'ash' },
  'alpine-rain': { label: 'Alpine · rainy foothills', assetPackId: 'alpine-gouache-v1', terrain: 'wet-rock', weather: 'rain' },
  'alpine-snow': { label: 'Alpine · snowline', assetPackId: 'alpine-gouache-v1', terrain: 'snow-rock', weather: 'snow' },
  'alpine-storm': { label: 'Alpine · upper mountain', assetPackId: 'alpine-gouache-v1', terrain: 'snow-rock', weather: 'storm' },
  'alpine-cliff': { label: 'Alpine · climbing wall', assetPackId: 'alpine-gouache-v1', terrain: 'ice-rock', weather: 'snow' },
} as const;
export type LevelThemeId = keyof typeof LEVEL_THEMES;
export const ALPINE_COMPONENTS = ['playerSpawn', 'goal', 'checkpoint', 'slope', 'foldingBridge', 'prismBridge', 'headlamp', 'crumblingLedge', 'fixedLamp', 'rockfall', 'avalanche', 'blizzard', 'climbWall', 'piton', 'fallZone'] as const;
