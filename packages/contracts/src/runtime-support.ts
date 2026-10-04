import { ALPINE_BACKGROUND } from './alpine-background.js';
import type { LevelDocumentV2, RuntimeSupport } from './level-v2.js';

// Explicitly reviewed versions; palette membership never grants execution.
const SHARED_THEME_RUNTIME_COMPONENTS = {
  gate: 1, railPlatform: [1, 2], windField: [1, 2],
  stabilityBridge: 1, resonanceSwitch: 1, rhythmLock: 1,
} as const;

const UNIVERSAL_TRAVERSAL_RUNTIME_COMPONENTS = {
  flameVent: 1, slideZone: [1, 2], compassBridge: [1, 2], fallZone: 1,
  tiltElevator: [1, 2], ferryPlatform: [1, 2], spikeUp: [1, 2], spikeDown: [1, 2],
  spikeLeft: [1, 2], spikeRight: [1, 2],
} as const;

/** Reviewed execution manifests, intentionally independent of catalogue membership. */
export const WORKSHOP_RUNTIME_PROFILES: Readonly<Record<string, RuntimeSupport>> = {
  'paper-theatre-v1': {
    schemaVersions: [1, 2], rulesVersions: ['legacy-1', 'swaybound-1'], assetPacks: ['paper-theatre-v1'],
    components: {
      ...UNIVERSAL_TRAVERSAL_RUNTIME_COMPONENTS,
      playerSpawn: 1, goal: 1, checkpoint: 1,
      spikeUp: [1, 2], spikeDown: [1, 2], spikeLeft: [1, 2], spikeRight: [1, 2],
      gate: 1, railPlatform: [1, 2], windField: [1, 2], stabilityBridge: 1, foldingBridge: 1,
      compassBridge: [1, 2], prismBridge: [1, 2],
      resonanceSwitch: 1, prismWheel: 1, compassBeacon: 1, echoBellows: 1,
      rhythmLock: 1, pitchBloom: 1,
      proximityWard: 1, ambientBloom: 1, pressureLift: [1, 2], regionStar: 1,
    },
  },
  'glowworm-gouache-v1': {
    schemaVersions: [2], rulesVersions: ['swaybound-1'], assetPacks: ['glowworm-gouache-v1'],
    components: {
      ...UNIVERSAL_TRAVERSAL_RUNTIME_COMPONENTS,
      ...SHARED_THEME_RUNTIME_COMPONENTS,
      playerSpawn: 1, goal: 1, checkpoint: 1, slope: 1,
      headlamp: 1, lightSwarm: 1, fixedLamp: 1, glowThread: 1,
      crumblingLedge: 1, lowArch: 1, spikeUp: [1, 2],
      compassBridge: [1, 2], foldingBridge: 1, prismBridge: [1, 2],
    },
  },
  'alpine-gouache-v1': {
    schemaVersions: [2], rulesVersions: ['swaybound-1'], assetPacks: ['alpine-gouache-v1'],
    alpineBackgrounds: [ALPINE_BACKGROUND],
    components: {
      ...UNIVERSAL_TRAVERSAL_RUNTIME_COMPONENTS,
      ...SHARED_THEME_RUNTIME_COMPONENTS,
      playerSpawn: 1, goal: 1, checkpoint: 1, slope: 1, headlamp: 1,
      crumblingLedge: 1, rockfall: 1, avalanche: 1, blizzard: 1,
      fallZone: 1, climbWall: 1, piton: 1, foldingBridge: 1, prismBridge: [1, 2],
    },
  },
  'round-door-gouache-v1': {
    schemaVersions: [2], rulesVersions: ['swaybound-1'], assetPacks: ['round-door-gouache-v1'],
    components: {
      ...UNIVERSAL_TRAVERSAL_RUNTIME_COMPONENTS,
      ...SHARED_THEME_RUNTIME_COMPONENTS,
      playerSpawn: 1, goal: 1, checkpoint: 1, crumblingLedge: 1,
      rockfall: 1, flameVent: 1, spikeUp: [1, 2], gate: 1,
      tiltElevator: [1, 2], foldingBridge: 1, prismBridge: [1, 2],
    },
  },
};

/** Aggregate server/client gate; the pack-specific maps prevent cross-theme grants. */
export const WORKSHOP_RUNTIME_SUPPORT: RuntimeSupport = {
  schemaVersions: [1, 2], rulesVersions: ['legacy-1', 'swaybound-1'],
  assetPacks: Object.keys(WORKSHOP_RUNTIME_PROFILES),
  components: WORKSHOP_RUNTIME_PROFILES['paper-theatre-v1']!.components,
  componentsByAssetPack: Object.fromEntries(Object.entries(WORKSHOP_RUNTIME_PROFILES).map(([pack, support]) => [pack, support.components])),
  alpineBackgrounds: [ALPINE_BACKGROUND],
};

/** Unknown packs return a rejecting manifest; they never inherit another theme. */
export function runtimeSupportForLevel(level: Pick<LevelDocumentV2, 'assetPackId'>): RuntimeSupport {
  return WORKSHOP_RUNTIME_PROFILES[level.assetPackId] ?? { schemaVersions: [], rulesVersions: [], assetPacks: [], components: {} };
}
