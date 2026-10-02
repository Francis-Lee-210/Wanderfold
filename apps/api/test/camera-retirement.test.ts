import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'
import { parseLevelV2, validateSnapshotV2 } from '@journalocracy/contracts'
import { snapshotDocument } from '../src/playtests/documents.js'
import { LOCAL_PLAYTEST_RUNTIME } from '../src/playtests/runtime.js'

for (const id of ['colour-garden', 'shadow-theatre']) {
  it(`reads historical ${id} but rejects a new camera snapshot`, () => {
    const document = parseLevelV2(JSON.parse(readFileSync(new URL(`../../../docs/evidence/2026-10-02-campus-comic-baseline/maps/${id}.v2.json`, import.meta.url), 'utf8')))
    expect(validateSnapshotV2(document, LOCAL_PLAYTEST_RUNTIME).some(issue => issue.code === 'RUNTIME_COMPONENT')).toBe(true)
    expect(() => snapshotDocument(document, LOCAL_PLAYTEST_RUNTIME)).toThrow(expect.objectContaining({ code: 'RUNTIME_UNSUPPORTED' }))
  })
}

it('shares the retained rhythm route but rejects even an unused retired camera channel', () => {
  const document = parseLevelV2(JSON.parse(readFileSync(new URL('../../mobile/assets/levels/shadow-theatre.v2.json', import.meta.url), 'utf8')))
  expect(snapshotDocument(document, LOCAL_PLAYTEST_RUNTIME).document).toEqual(document)
  for (const source of ['cameraHue', 'cameraLuminance'] as const) {
    const legacy = { ...document, channels: [...document.channels, { id: 'retired-camera', source, fallback: source === 'cameraHue' ? 'colour' : 'slider' }] }
    expect(() => snapshotDocument(legacy, LOCAL_PLAYTEST_RUNTIME)).toThrow(expect.objectContaining({ code: 'SNAPSHOT_INVALID', details: expect.arrayContaining([expect.objectContaining({ code: 'UNUSED_CHANNEL' })]) }))
  }
})
