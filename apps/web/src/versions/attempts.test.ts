import { describe, expect, it } from 'vitest'
import { VersionAttempts } from './attempts'
import type { VersionAttempt } from './attempts'

const owner = 'alice', draftId = '00000000-0000-4000-8000-000000000001'
const input = { requestId: '00000000-0000-4000-8000-000000000002', expectedRevision: 2, name: 'First copy', notes: 'Original notes' }
function storage() {
  const values = new Map<string, string>()
  return { getItem: (key: string) => values.get(key) ?? null, setItem: (key: string, value: string) => { values.set(key, value) }, removeItem: (key: string) => { values.delete(key) } }
}

describe('Saved Version capture retry identity', () => {
  it('persists the acknowledged hash outside the unchanged HTTP input and keeps it on retry', () => {
    const tab = storage(), attempts = new VersionAttempts(owner, draftId, tab)
    const first: VersionAttempt = { kind: 'capture', input, contentHash: 'a'.repeat(64) }
    expect(attempts.keep(first)).toBe(first)
    const reopened = new VersionAttempts(owner, draftId, tab)
    expect(reopened.value).toEqual(first)
    expect(reopened.keep({ kind: 'capture', input: { ...input, expectedRevision: 3, requestId: '00000000-0000-4000-8000-000000000003' }, contentHash: 'b'.repeat(64) })).toEqual(first)
    expect(new VersionAttempts(owner, draftId, tab).value).toEqual(first)
    expect(first.input).not.toHaveProperty('contentHash')
    reopened.clear()
    expect(new VersionAttempts(owner, draftId, tab).value).toBeNull()
  })
  it('keeps a legacy capture retry without inventing an acknowledged hash', () => {
    const tab = storage(), attempts = new VersionAttempts(owner, draftId, tab)
    attempts.keep({ kind: 'capture', input })
    const reopened = new VersionAttempts(owner, draftId, tab)
    expect(reopened.warning).toBe('')
    expect(reopened.value).toEqual({ kind: 'capture', input })
    expect(reopened.keep({ kind: 'capture', input: { ...input, expectedRevision: 3 }, contentHash: 'b'.repeat(64) })).toEqual({ kind: 'capture', input })
  })
  it.each(['not-a-hash', 'A'.repeat(64), null, 42])('rejects a damaged persisted capture hash %j', contentHash => {
    const tab = storage(), attempts = new VersionAttempts(owner, draftId, tab)
    tab.setItem(attempts.key, JSON.stringify({ kind: 'capture', input, contentHash }))
    const reopened = new VersionAttempts(owner, draftId, tab)
    expect(reopened.value).toBeNull()
    expect(reopened.warning).toContain('damaged request')
  })
  it('retains the complete original identity in memory when tab storage is unavailable', () => {
    const attempts = new VersionAttempts(owner, draftId, null)
    const first: VersionAttempt = { kind: 'capture', input, contentHash: 'a'.repeat(64) }
    attempts.keep(first)
    expect(attempts.keep({ kind: 'capture', input: { ...input, expectedRevision: 3 }, contentHash: 'b'.repeat(64) })).toBe(first)
    expect(attempts.warning).toContain('could not keep it across a reload')
  })
})
