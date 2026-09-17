import { expect, it } from 'vitest'
import { createLevelV2, createEmptyLevelV1 } from '@journalocracy/contracts'
import { credentialHash, newPlaytestPin, newPlaytestToken, pinLookup } from '../src/playtests/credentials.js'
import { snapshotDocument } from '../src/playtests/documents.js'
import { LOCAL_PLAYTEST_RUNTIME } from '../src/playtests/runtime.js'

it('gates snapshots on playability and the actual local renderer, while preserving V1', () => {
  const level = createLevelV2('Playable map')
  expect(snapshotDocument(level, LOCAL_PLAYTEST_RUNTIME).schemaVersion).toBe(2)
  expect(snapshotDocument(createEmptyLevelV1(), LOCAL_PLAYTEST_RUNTIME).rulesVersion).toBe('legacy-1')
  expect(() => snapshotDocument({ ...level, entities: [] }, LOCAL_PLAYTEST_RUNTIME)).toThrow('Complete the map')
  expect(() => snapshotDocument({ ...level, assetPackId: 'pixel-ruins-v1' }, LOCAL_PLAYTEST_RUNTIME)).toThrow('does not support')
  expect(() => snapshotDocument(level, { ...LOCAL_PLAYTEST_RUNTIME, components: {} })).toThrow('does not support')
})
it('issues opaque credentials and uses a separate keyed lookup for low-entropy PINs', () => {
  const token = newPlaytestToken(); const other = newPlaytestToken()
  expect(token).toMatch(/^[A-Za-z0-9_-]{43}$/); expect(token).not.toBe(other)
  expect(newPlaytestPin()).toMatch(/^\d{6}$/)
  expect(credentialHash(token)).toMatch(/^[a-f0-9]{64}$/)
  expect(pinLookup('000123', 'first secret')).not.toBe(pinLookup('000123', 'second secret'))
  expect(pinLookup('000123', 'first secret')).not.toBe(credentialHash('000123'))
})
