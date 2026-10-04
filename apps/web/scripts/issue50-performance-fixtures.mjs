import { componentDefaults, createLevelV2, parseLevelV2 } from '../../../packages/contracts/dist/index.js'
import { retainedFixtureDocument } from './retained-browser-fixture.mjs'

// The current harness serves both checkouts. The historical baseline accepts
// Glowworm documents but rejects themeId, so omit it only for this comparison.
function compatibleDocument(source) {
  const document = retainedFixtureDocument(source)
  delete document.themeId
  return parseLevelV2(document, 'playable')
}
const component = (kind, id, x, y, width = 1, height = 1) => ({ id, kind, definitionVersion: 1, x, y, width, height, rotation: 0, parameters: componentDefaults(kind), binding: null, activation: null, track: [] })
function maximum() {
  const width = 128, height = 64, count = width * height
  const arches = []
  for (let y = 0; y <= 60; y += 3) for (let x = 0; x <= 120; x += 6) arches.push(component('lowArch', `arch-${arches.length}`, x, y, 5, 2))
  return compatibleDocument({ ...createLevelV2('Maximum contract-valid map'), dimensions: { width, height, tileSize: 32 }, terrain: Array(count).fill('empty'), decorations: { back: Array(count).fill('none'), front: Array(count).fill('none') }, entities: [component('playerSpawn', 'spawn', 2, 62), component('goal', 'goal', 125, 62), ...arches.slice(0, 254)] })
}
export function createPerformanceFixtures(source) {
  return [['representative', compatibleDocument(source)], ['maximum', maximum()]]
}
