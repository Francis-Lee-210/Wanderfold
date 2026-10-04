/** Presentation only. Hazards are always explicit, independently editable entities. */
export const LEVEL_THEMES = {
  'glowworm-outdoor': { label: 'Glowworm · outdoors', assetPackId: 'glowworm-gouache-v1', terrain: 'grass-earth', weather: 'clear' },
  'glowworm-cave': { label: 'Glowworm · cavern', assetPackId: 'glowworm-gouache-v1', terrain: 'cave-rock', weather: 'clear' },
  'round-door-pastoral': { label: 'Round door · pastoral', assetPackId: 'round-door-gouache-v1', terrain: 'grass-earth', weather: 'clear' },
  'round-door-volcanic': { label: 'Round door · volcanic', assetPackId: 'round-door-gouache-v1', terrain: 'ash-basalt', weather: 'ash' },
  'alpine-rain': { label: 'Alpine · rainy foothills', assetPackId: 'alpine-gouache-v1', terrain: 'wet-rock', weather: 'rain' },
  'alpine-snow': { label: 'Alpine · snowline', assetPackId: 'alpine-gouache-v1', terrain: 'snow-rock', weather: 'snow' },
  'alpine-storm': { label: 'Alpine · upper mountain', assetPackId: 'alpine-gouache-v1', terrain: 'snow-rock', weather: 'storm' },
  'alpine-cliff': { label: 'Alpine · climbing wall', assetPackId: 'alpine-gouache-v1', terrain: 'ice-rock', weather: 'snow' },
} as const;
export type LevelThemeId = keyof typeof LEVEL_THEMES;
export const ALPINE_COMPONENTS = ['playerSpawn', 'goal', 'checkpoint', 'slope', 'foldingBridge', 'prismBridge', 'headlamp', 'crumblingLedge', 'fixedLamp', 'rockfall', 'avalanche', 'blizzard', 'climbWall', 'piton', 'fallZone'] as const;

/** New authoring only; imports and existing entities retain the full V2 contract. */
export const SHARED_THEME_COMPONENTS = ['gate', 'railPlatform', 'windField', 'stabilityBridge', 'resonanceSwitch', 'rhythmLock'] as const;
// Retain this nine-kind set for historical fixture identity. Universal ferry
// availability is additive in each authoring union and independent runtime profile.
export const UNIVERSAL_TRAVERSAL_COMPONENTS = ['flameVent', 'slideZone', 'compassBridge', 'fallZone', 'tiltElevator', 'spikeUp', 'spikeDown', 'spikeLeft', 'spikeRight'] as const;
export const THEME_AUTHORING_COMPONENTS = {
  'glowworm-gouache-v1': ['playerSpawn', 'goal', 'checkpoint', 'slope', 'headlamp', 'lightSwarm', 'fixedLamp', 'glowThread', 'crumblingLedge', 'lowArch', 'foldingBridge', 'prismBridge', 'ferryPlatform', ...SHARED_THEME_COMPONENTS, ...UNIVERSAL_TRAVERSAL_COMPONENTS],
  'alpine-gouache-v1': ['playerSpawn', 'goal', 'checkpoint', 'slope', 'headlamp', 'crumblingLedge', 'rockfall', 'avalanche', 'blizzard', 'climbWall', 'piton', 'foldingBridge', 'prismBridge', 'ferryPlatform', ...SHARED_THEME_COMPONENTS, ...UNIVERSAL_TRAVERSAL_COMPONENTS],
  'round-door-gouache-v1': ['playerSpawn', 'goal', 'checkpoint', 'crumblingLedge', 'rockfall', 'gate', 'foldingBridge', 'prismBridge', 'ferryPlatform', ...SHARED_THEME_COMPONENTS.filter(kind => kind !== 'gate'), ...UNIVERSAL_TRAVERSAL_COMPONENTS],
} as const;
