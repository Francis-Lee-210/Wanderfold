import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { validateLevelV2 } from '../../../packages/contracts/dist/index.js'
import { createPerformanceFixtures } from './issue50-performance-fixtures.mjs'
import { retainedFixtureDocument } from './retained-browser-fixture.mjs'
import { installAccountBrowserFixture } from './account-browser-fixture.mjs'

const source = JSON.parse(await readFile(new URL('../../../docs/evidence/2026-09-08-editor/authored-map.v2.json', import.meta.url), 'utf8'))
const before = JSON.stringify(source)
const fixtures = createPerformanceFixtures(source)
assert.deepEqual(fixtures.map(([name]) => name), ['representative', 'maximum'])
const [, representative] = fixtures[0], [, maximum] = fixtures[1]
const legacyFields = ['schemaVersion', 'rulesVersion', 'assetPackId', 'title', 'dimensions', 'terrain', 'decorations', 'channels', 'entities', 'links'].sort()
for (const [name, document] of fixtures) {
  assert.equal(document.assetPackId, 'glowworm-gouache-v1', `${name}: retained Web pack`)
  assert.equal(Object.hasOwn(document, 'themeId'), false, `${name}: baseline predates themeId`)
  assert.deepEqual(Object.keys(document).sort(), legacyFields, `${name}: exact legacy top-level fields`)
  assert.deepEqual(validateLevelV2(document, 'playable'), [], `${name}: playable validation`)
  const accountFixture = await installAccountBrowserFixture({ route: async () => {} }, 'http://fixture.invalid', { document })
  assert.deepEqual(accountFixture.record.document, document, `${name}: startup account document is exactly the measured fixture`)
}
assert.equal(JSON.stringify(source), before, 'Performance adaptation never rewrites its historical source')
assert.deepEqual(representative, { ...source, assetPackId: 'glowworm-gouache-v1' }, 'Representative preserves all original content except the retained pack')
assert.deepEqual(representative.dimensions, { width: 32, height: 18, tileSize: 32 })
assert.equal(representative.entities.length, 3)
assert.deepEqual(maximum.dimensions, { width: 128, height: 64, tileSize: 32 })
assert.equal(maximum.entities.length, 256)
assert.deepEqual(maximum.entities.slice(0, 2).map(entity => ({ id: entity.id, kind: entity.kind, x: entity.x, y: entity.y })), [{ id: 'spawn', kind: 'playerSpawn', x: 2, y: 62 }, { id: 'goal', kind: 'goal', x: 125, y: 62 }])
assert.deepEqual(maximum.entities.slice(2).map(entity => ({ id: entity.id, kind: entity.kind, x: entity.x, y: entity.y, width: entity.width, height: entity.height })), Array.from({ length: 254 }, (_, index) => ({ id: `arch-${index}`, kind: 'lowArch', x: index % 21 * 6, y: Math.floor(index / 21) * 3, width: 5, height: 2 })), 'Maximum preserves the original 254-arch placement and identity')
assert.deepEqual(maximum.terrain, Array(128 * 64).fill('empty'))
assert.deepEqual(maximum.decorations, { back: Array(128 * 64).fill('none'), front: Array(128 * 64).fill('none') })
assert.deepEqual(maximum.channels, [])
assert.deepEqual(maximum.links, [])
const journey = retainedFixtureDocument(source)
assert.equal(journey.themeId, 'glowworm-outdoor', 'Normal browser fixtures retain the helper theme default')
assert.deepEqual(validateLevelV2(journey, 'playable'), [], 'Normal journeys use a playable retained document')
assert.deepEqual(journey.entities, source.entities, 'Normal journeys preserve the authored entities')
assert.equal(JSON.stringify(source), before, 'Normal browser adaptation also preserves the historical source')
console.log('Retained playable journeys, immutable source, baseline-compatible performance fields and original 32x18/128x64 fixture geometry and entity identity passed')
