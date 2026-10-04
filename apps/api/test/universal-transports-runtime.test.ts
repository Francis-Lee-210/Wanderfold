import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { canonicalHash, canonicalJson, LEVEL_THEMES, validateSnapshotV2, type LevelDocumentV2, type LevelEntity } from '@journalocracy/contracts'
import { LOCAL_PLAYTEST_RUNTIME } from '../src/playtests/runtime.js'
import { snapshotDocument } from '../src/playtests/documents.js'

const fixture = JSON.parse(readFileSync(new URL('../../../packages/contracts/fixtures/v2/universal-transports.json', import.meta.url), 'utf8')) as { document: LevelDocumentV2; canonical: string; sha256: string }
const scenes = [{ assetPackId: 'paper-theatre-v1' as const }, ...Object.entries(LEVEL_THEMES).map(([themeId, theme]) => ({ assetPackId: theme.assetPackId, themeId: themeId as LevelDocumentV2['themeId'] }))]
const copy = (scene: typeof scenes[number]) => ({ ...structuredClone(fixture.document), ...scene })

describe('universal ferry fixed snapshots', () => {
  it.each(scenes)('accepts ferry V1/V2 in $assetPackId $themeId with stable authored bytes', async scene => {
    const document = copy(scene), canonical = canonicalJson(document)
    const snapshot = snapshotDocument(document, LOCAL_PLAYTEST_RUNTIME)
    expect(snapshot.contentHash).toBe(await canonicalHash(document))
    expect(canonicalJson(snapshot.document)).toBe(canonical)
    expect(snapshot.document).toEqual(document)
    const old = { ...LOCAL_PLAYTEST_RUNTIME, componentsByAssetPack: {
      ...LOCAL_PLAYTEST_RUNTIME.componentsByAssetPack,
      [document.assetPackId]: { ...LOCAL_PLAYTEST_RUNTIME.componentsByAssetPack![document.assetPackId], ferryPlatform: [1] },
    } }
    expect(validateSnapshotV2(document, old).filter(issue => issue.code === 'RUNTIME_COMPONENT')).toHaveLength(1)
    expect(() => snapshotDocument(document, old)).toThrow(expect.objectContaining({ status: 422, code: 'RUNTIME_UNSUPPORTED' }))
    expect(canonicalJson(document)).toBe(canonical)
  })

  it.each([
    ['TRACK_AXIS', (entity: LevelEntity) => { (entity.track[1] as { y: number }).y++ }],
    ['TRACK_DIRECTION', (entity: LevelEntity) => { (entity.track[2] as { x: number }).x = entity.track[1]!.x - 1 }],
    ['TRACK_BOUNDS', (entity: LevelEntity) => { (entity.track[2] as { x: number }).x = 64 }],
    ['DEFINITION_VERSION', (entity: LevelEntity) => { (entity as { definitionVersion: number }).definitionVersion = 3 }],
  ] as const)('rejects %s without making a snapshot', (code, mutate) => {
    for (const scene of scenes) for (const version of [1, 2]) {
      const document = copy(scene)
      mutate(document.entities.find(entity => entity.id === `ferry-v${version}`)!)
      expect(() => snapshotDocument(document, LOCAL_PLAYTEST_RUNTIME)).toThrow(expect.objectContaining({ status: 422, code: 'SNAPSHOT_INVALID', details: expect.arrayContaining([expect.objectContaining({ code })]) }))
    }
  })
})
