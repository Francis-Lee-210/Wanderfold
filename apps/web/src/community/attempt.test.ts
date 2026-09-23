import { describe, expect, it } from 'vitest'
import { SubmissionAttempt } from './attempt'
const original = { requestId: '9aff22d3-15d7-4418-8c33-7f4c85122ce1', expectedRevision: 1, description: 'The original saved version.', difficulty: 'gentle' as const }
function memoryStorage() {
  const rows = new Map<string, string>()
  return { rows, getItem: (key: string) => rows.get(key) ?? null, setItem: (key: string, value: string) => { rows.set(key, value) }, removeItem: (key: string) => { rows.delete(key) } }
}
describe('uncertain submission persistence', () => {
  it('retains the original key, revision and text across new edits, remounts and exact retries', () => {
    const storage = memoryStorage(); const attempt = new SubmissionAttempt('alice', 'map-a', storage)
    attempt.keep(original); attempt.keep({ ...original, expectedRevision: 2, description: 'Later edits' })
    expect(attempt.value).toEqual(original)
    expect(new SubmissionAttempt('alice', 'map-a', storage).value).toEqual(original)
    expect(new SubmissionAttempt('bob', 'map-a', storage).value).toBeNull()
    expect(new SubmissionAttempt('alice', 'map-b', storage).value).toBeNull()
    attempt.clear(); expect(new SubmissionAttempt('alice', 'map-a', storage).value).toBeNull()
  })
  it('keeps an explicit volatile retry when storage is unavailable and rejects corrupted persisted requests', () => {
    const unavailable = new SubmissionAttempt('alice', 'map', null); unavailable.keep(original)
    expect(unavailable.value).toEqual(original); expect(unavailable.warning).toContain('panel only')
    const storage = memoryStorage(); storage.setItem('swaybound.publication-attempt.v1:alice:map', JSON.stringify({ ...original, expectedRevision: -1 }))
    const corrupted = new SubmissionAttempt('alice', 'map', storage)
    expect(corrupted.value).toBeNull(); expect(corrupted.warning).toContain('could not be read')
  })
})
