import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { CHANNELS, COMPONENTS, componentDefaults, createLevelV2, parseLevelV2 } from '../../../packages/contracts/dist/index.js'
import { includedByAppearance, retainedFixtureDocument } from './retained-browser-fixture.mjs'
import { buildSensorFixtures } from './sensor-fixtures.mjs'

const source = createLevelV2('Synthetic fixture boundary')
const retired = ['prismWheel', 'echoBellows', 'pitchBloom', 'proximityWard', 'ambientBloom', 'pressureLift', 'regionStar', 'sideCurrent', 'quietCrystal']
source.entities.push(...retired.map((kind, index) => {
  const definition = COMPONENTS[kind]
  return { id: 'retired-' + kind, kind, definitionVersion: definition.version, rotation: 0, x: 2 + index, y: 2, width: definition.width[2], height: definition.height[2], parameters: componentDefaults(kind), binding: null, activation: null, track: [] }
}))
const ferry = { id: 'retained-ferry', kind: 'ferryPlatform', definitionVersion: COMPONENTS.ferryPlatform.version, rotation: 0, x: 2, y: 8, width: 3, height: 1, parameters: componentDefaults('ferryPlatform'), binding: 'ferry-tilt', activation: null, track: [{ x: 2, y: 8 }, { x: 8, y: 8 }] }
source.entities.push(ferry)
source.channels.push({ id: 'ferry-tilt', source: 'tiltX', fallback: 'slider' })
const before = JSON.stringify(source), adapted = retainedFixtureDocument(source)
assert.equal(adapted.assetPackId, 'glowworm-gouache-v1')
assert.equal(adapted.themeId, 'glowworm-outdoor')
assert.equal(adapted.entities.length, source.entities.length - retired.length)
assert.deepEqual(adapted.entities.find(entity => entity.id === ferry.id), ferry, 'Universal ferry stays available in retained synthetic fixtures')
assert.equal(JSON.stringify(source), before, 'Synthetic conversion never rewrites its source input')
const url = new URL('http://fixture.invalid/api/v1/drafts?excludeAssetPack=paper-theatre-v1')
assert.equal(includedByAppearance(url, source), false)
assert.equal(includedByAppearance(url, { schemaVersion: 1 }), false)
assert.equal(includedByAppearance(url, adapted), true)

const northGarden = JSON.parse(await readFile(new URL('../../mobile/assets/levels/north-garden.v2.json', import.meta.url), 'utf8'))
const gardenBefore = JSON.stringify(northGarden)
const sensors = buildSensorFixtures({ CHANNELS, COMPONENTS, componentDefaults, createLevelV2, parseLevelV2 }, northGarden)
const entityCounts = { compass: northGarden.entities.length + 1, tilt: 7, pulse: 5, transport: 4 }
for (const [name, document] of Object.entries(sensors)) {
  assert.equal(document.assetPackId, 'glowworm-gouache-v1', name)
  assert.equal(document.themeId, 'glowworm-outdoor', name)
  assert.equal(includedByAppearance(url, document), true, `${name} remains visible in the account map picker`)
  assert.equal(document.entities.length, entityCounts[name], `${name} retains every sensor fixture entity`)
}
assert.equal(JSON.stringify(northGarden), gardenBefore, 'Sensor fixtures never rewrite their source map')
console.log('Retained-theme defaults, retired nine omission, universal ferry, source immutability, V1/Paper exclusions and four playable sensor fixtures passed')
