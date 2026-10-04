import assert from 'node:assert/strict'
import { COMPONENTS, componentDefaults, createLevelV2 } from '../../../packages/contracts/dist/index.js'
import { includedByAppearance, retainedFixtureDocument } from './retained-browser-fixture.mjs'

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
console.log('Synthetic retained-theme fixture defaults, retired nine omission, retained universal ferry, source immutability and V1/Paper query exclusions passed')
