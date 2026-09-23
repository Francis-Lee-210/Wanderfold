import type { RuntimeSupport } from '@journalocracy/contracts'

/** Explicit local build support, reviewed against the Dart mechanism engine,
 * LevelPaperScene and paintPaperMechanisms. Catalogue membership alone never
 * grants runtime support. The procedural paper renderer is still preview art;
 * this manifest is not the production-art acceptance gate or native-sensor QA. */
export const LOCAL_PLAYTEST_RUNTIME: RuntimeSupport = {
  schemaVersions: [1, 2], rulesVersions: ['legacy-1', 'swaybound-1'], assetPacks: ['paper-theatre-v1'],
  components: {
    playerSpawn: 1, goal: 1, checkpoint: 1,
    spikeUp: [1, 2], spikeDown: [1, 2], spikeLeft: [1, 2], spikeRight: [1, 2],
    gate: 1, railPlatform: 1, windField: 1, stabilityBridge: 1, foldingBridge: 1,
    compassBridge: [1, 2], prismBridge: [1, 2],
    resonanceSwitch: 1, prismWheel: 1, compassBeacon: 1, echoBellows: 1,
    rhythmLock: 1, pitchBloom: 1, colourLens: 1, shadowGate: 1,
    proximityWard: 1, ambientBloom: 1, pressureLift: 1, regionStar: 1,
  },
}
