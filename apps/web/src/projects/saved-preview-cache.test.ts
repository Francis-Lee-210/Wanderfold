import { describe, expect, it, vi } from 'vitest'
import { blankThemeSheet, defaultThemeProfile } from '../editor/authoring-policy'
import type { DraftSummary, ServerDraft } from './api'
import { SavedPreviewCache } from './saved-preview-cache'

function record(id: string, revision = 1, contentHash = 'a'.repeat(64)): ServerDraft {
  return { id, revision, contentHash, title: id, schemaVersion: 2, archivedAt: null, createdAt: '2026-10-04T00:00:00Z', updatedAt: '2026-10-04T00:00:00Z', document: blankThemeSheet(id, defaultThemeProfile('glowworm-gouache-v1')) }
}
function deferred<T>() { let resolve!: (value: T) => void; const promise = new Promise<T>(yes => { resolve = yes }); return { promise, resolve } }

describe('account saved-preview cache', () => {
  it('deduplicates reads, limits concurrency to two, and evicts the least recently used map', async () => {
    const requests = new Map<string, ReturnType<typeof deferred<ServerDraft>>>()
    const read = vi.fn((id: string) => { const pending = deferred<ServerDraft>(); requests.set(id, pending); return pending.promise })
    const cache = new SavedPreviewCache('alice', read, 2)
    const a = cache.load(record('a')), b = cache.load(record('b')), c = cache.load(record('c'))
    expect(cache.load(record('a'))).toBe(a)
    expect(read.mock.calls.map(([id]) => id)).toEqual(['a', 'b'])
    requests.get('a')!.resolve(record('a')); await a
    await vi.waitFor(() => expect(read).toHaveBeenCalledTimes(3))
    requests.get('b')!.resolve(record('b')); await b
    await cache.load(record('a')) // Touch a so b is the eviction victim.
    requests.get('c')!.resolve(record('c')); await c
    expect(cache.size).toBe(2)
    await cache.load(record('a')); expect(read).toHaveBeenCalledTimes(3)
    const again = cache.load(record('b'))
    await vi.waitFor(() => expect(read).toHaveBeenCalledTimes(4))
    requests.get('b')!.resolve(record('b')); await again
  })

  it('rejects late private data after access is cleared even when transport ignores abort', async () => {
    const pending = deferred<ServerDraft>(), read = vi.fn<(id: string, signal: AbortSignal) => Promise<ServerDraft>>(() => pending.promise)
    const cache = new SavedPreviewCache('alice', read)
    const promise = cache.load(record('private'))
    const rejected = expect(promise).rejects.toMatchObject({ name: 'AbortError' })
    cache.clear()
    expect(read.mock.calls[0][1].aborted).toBe(true)
    pending.resolve(record('private')); await rejected
    expect(cache.size).toBe(0)
  })

  it('accepts a newer saved server revision and caches only its matching identity', async () => {
    const newer = record('stage', 2, 'b'.repeat(64)), read = vi.fn(async () => newer)
    const cache = new SavedPreviewCache('alice', read)
    expect(await cache.load(record('stage'))).toBe(newer)
    expect(await cache.load(newer)).toBe(newer)
    expect(read).toHaveBeenCalledTimes(1)
  })

  it.each([record('stage', 1, 'b'.repeat(64)), record('stage', 0), record('other')])('rejects a response that cannot represent the listed revision', async response => {
    const cache = new SavedPreviewCache('alice', async () => response)
    await expect(cache.load(record('stage') as DraftSummary)).rejects.toThrow('saved revision changed')
    expect(cache.size).toBe(0)
  })
})
