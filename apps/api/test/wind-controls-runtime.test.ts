import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'
import { parseLevelV2, validateSnapshotV2 } from '@journalocracy/contracts'
import { snapshotDocument } from '../src/playtests/documents.js'
import { LOCAL_PLAYTEST_RUNTIME } from '../src/playtests/runtime.js'

it('accepts both wind definition versions only with explicitly compiled wind support', () => {
  for (const name of ['catalogue', 'wind-controls']) {
    const fixture = JSON.parse(readFileSync(new URL(`../../../packages/contracts/fixtures/v2/${name}.json`, import.meta.url), 'utf8'))
    const authored = parseLevelV2(fixture.document)
    // Exercise wind support without granting support to unrelated catalogue entries.
    const entities = authored.entities.filter(entity => ['playerSpawn', 'goal', 'windField'].includes(entity.kind))
    const document = parseLevelV2({ ...authored, entities,
      channels: authored.channels.filter(channel => entities.some(entity => entity.binding === channel.id)), links: [] })
    const snapshot = snapshotDocument(document, LOCAL_PLAYTEST_RUNTIME)
    expect(snapshot.contentHash).toMatch(/^[a-f0-9]{64}$/)
    expect(snapshot.document).toEqual(document)
    const oldRuntime = { ...LOCAL_PLAYTEST_RUNTIME, components: { ...LOCAL_PLAYTEST_RUNTIME.components, windField: 1 },
      componentsByAssetPack: { ...LOCAL_PLAYTEST_RUNTIME.componentsByAssetPack,
        'paper-theatre-v1': { ...LOCAL_PLAYTEST_RUNTIME.componentsByAssetPack?.['paper-theatre-v1'], windField: 1 } } }
    const issues = validateSnapshotV2(document, oldRuntime)
    expect(issues.filter(issue => issue.code === 'RUNTIME_COMPONENT')).toHaveLength(name === 'catalogue' ? 0 : 3)
    if (name === 'wind-controls') expect(() => snapshotDocument(document, oldRuntime)).toThrow('does not support')
    for (const assetPackId of ['glowworm-gouache-v1', 'alpine-gouache-v1', 'round-door-gouache-v1'] as const) {
      expect(snapshotDocument({ ...document, assetPackId }, LOCAL_PLAYTEST_RUNTIME).document).toEqual({ ...document, assetPackId })
    }
  }
  expect(LOCAL_PLAYTEST_RUNTIME.components.windField).toEqual([1, 2])
})
