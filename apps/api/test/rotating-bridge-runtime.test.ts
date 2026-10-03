import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'
import { parseLevelV2, validateSnapshotV2 } from '@journalocracy/contracts'
import { snapshotDocument } from '../src/playtests/documents.js'
import { LOCAL_PLAYTEST_RUNTIME } from '../src/playtests/runtime.js'

for (const [map, kind] of [['north-garden', 'compassBridge'], ['prism-observatory', 'prismBridge']] as const) {
  it(`creates an actual ${map} snapshot for both implemented bridge versions`, () => {
    const authored = parseLevelV2(JSON.parse(readFileSync(new URL(`../../mobile/assets/levels/${map}.v2.json`, import.meta.url), 'utf8')))
    for (const definitionVersion of [1, 2] as const) {
      const document = {
        ...authored,
        entities: authored.entities.map(entity => entity.kind === kind ? { ...entity, definitionVersion } : entity),
      }
      const snapshot = snapshotDocument(document, LOCAL_PLAYTEST_RUNTIME)
      expect(snapshot.schemaVersion).toBe(2)
      expect(snapshot.document).toEqual(document)
      expect(snapshot.contentHash).toMatch(/^[a-f0-9]{64}$/)
      const oldRuntime = { ...LOCAL_PLAYTEST_RUNTIME, components: { ...LOCAL_PLAYTEST_RUNTIME.components, [kind]: 1 }, componentsByAssetPack: { ...LOCAL_PLAYTEST_RUNTIME.componentsByAssetPack, 'paper-theatre-v1': { ...LOCAL_PLAYTEST_RUNTIME.components, [kind]: 1 } } }
      expect(validateSnapshotV2(document, oldRuntime).some(issue => issue.code === 'RUNTIME_COMPONENT')).toBe(definitionVersion === 2)
    }
  })
}
