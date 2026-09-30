import { describe, expect, it, vi } from 'vitest'
import { canonicalHash, createEmptyLevelV1 } from '@journalocracy/contracts'
import { blankSheet } from '../editor/view/browser-draft'
import { SavedVersionsApi } from './api'
import { VersionAttempts } from './attempts'

const draftId = '00000000-0000-4000-8000-000000000001'
const versionId = '00000000-0000-4000-8000-000000000002'
const requestId = '00000000-0000-4000-8000-000000000003'
async function fixture(v1 = false) {
  const document = v1 ? createEmptyLevelV1() : blankSheet('Incomplete')
  return { id: versionId, draftId, name: 'A checkpoint', notes: '', draftTitle: v1 ? 'Untitled V1 map' : 'Incomplete', schemaVersion: document.schemaVersion, contentHash: await canonicalHash(document), sourceRevision: 1, createdAt: '2026-10-01T00:00:00Z', document }
}
const client = (value: unknown) => { const api = { request: vi.fn().mockResolvedValue(value), get: vi.fn(), create: vi.fn() }; return { api, versions: new SavedVersionsApi(api) } }
describe('Saved Versions boundary', () => {
  it('accepts hash-checked incomplete V2 and exact V1 fixed documents', async () => {
    for (const v1 of [false, true]) {
      const fixed = await fixture(v1); const { versions } = client(fixed)
      expect(await versions.get(draftId, versionId)).toEqual(fixed)
    }
  })
  it('rejects cross-project, cross-version, hash and metadata mismatches', async () => {
    const fixed = await fixture()
    for (const change of [{ draftId: requestId }, { id: requestId }, { contentHash: 'f'.repeat(64) }, { draftTitle: 'Wrong' }, { sourceRevision: 0 }, { schemaVersion: '2' }]) {
      await expect(client({ ...fixed, ...change }).versions.get(draftId, versionId)).rejects.toThrow()
    }
  })
  it('verifies capture input and restore acknowledgements before editor replacement', async () => {
    const fixed = await fixture(); const { versions } = client(fixed)
    await expect(versions.capture(draftId, { requestId, expectedRevision: 2, name: fixed.name, notes: '' })).rejects.toThrow('acknowledge')
    const result = { id: draftId, title: fixed.draftTitle, document: fixed.document, schemaVersion: 2, contentHash: fixed.contentHash, revision: 3, archivedAt: null, createdAt: fixed.createdAt, updatedAt: fixed.createdAt }
    expect(await client({ draft: result, replayed: true }).versions.restore(draftId, fixed, { requestId, expectedRevision: 2 })).toEqual(result)
    for (const change of [{ revision: 4 }, { id: versionId }, { archivedAt: fixed.createdAt }]) await expect(client({ draft: { ...result, ...change }, replayed: false }).versions.restore(draftId, fixed, { requestId, expectedRevision: 2 })).rejects.toThrow()
  })
  it('rejects duplicate history identities and an unrelated pagination cursor', async () => {
    const fixed = await fixture()
    await expect(client({ versions: [fixed, fixed], nextCursor: null }).versions.list(draftId)).rejects.toThrow('identity')
    await expect(client({ versions: [fixed], nextCursor: requestId }).versions.list(draftId)).rejects.toThrow('identity')
  })
  it('duplicates the exact V1 document into a new independent draft', async () => {
    const fixed = await fixture(true); const { api, versions } = client(null)
    const duplicate = { id: requestId, title: fixed.draftTitle, schemaVersion: 1, contentHash: fixed.contentHash, document: fixed.document, revision: 1, archivedAt: null, createdAt: fixed.createdAt, updatedAt: fixed.createdAt }
    api.create.mockResolvedValue(duplicate)
    expect(await versions.duplicate(fixed, requestId)).toEqual(duplicate)
    expect(api.create).toHaveBeenCalledWith(fixed.document, requestId)
    api.create.mockResolvedValue({ ...duplicate, id: draftId })
    await expect(versions.duplicate(fixed, requestId)).rejects.toThrow('duplicate acknowledgement')
  })
  it('retains immutable owner/project-scoped request IDs through uncertain retries', () => {
    const storage = new Map<string, string>()
    const adapter = { getItem: (key: string) => storage.get(key) ?? null, setItem: (key: string, value: string) => { storage.set(key, value) }, removeItem: (key: string) => { storage.delete(key) } }
    const attempts = new VersionAttempts('alice', draftId, adapter)
    const first = { kind: 'restore' as const, versionId, input: { requestId, expectedRevision: 2 } }
    attempts.keep(first)
    expect(attempts.keep({ ...first, input: { ...first.input, expectedRevision: 20 } })).toEqual(first)
    expect(new VersionAttempts('alice', draftId, adapter).value).toEqual(first)
    expect(new VersionAttempts('bob', draftId, adapter).value).toBeNull()
    expect(new VersionAttempts('alice', requestId, adapter).value).toBeNull()
    attempts.clear(); expect(new VersionAttempts('alice', draftId, adapter).value).toBeNull()
  })
})
