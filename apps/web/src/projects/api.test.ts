import { describe, expect, it, vi } from 'vitest'
import { canonicalHash } from '@journalocracy/contracts'
import { blankSheet } from '../editor/view/browser-draft'
import { ACCESS_CHANGED_EVENT, configuredApiOrigin, LocalApi, readServerDraft } from './api'

describe('Local API browser boundary', () => {
  it('uses relative same-origin requests in a production build', () => {
    expect(configuredApiOrigin(undefined, true)).toBe('')
    expect(() => configuredApiOrigin('https://other.example.test', true)).toThrow('page origin')
    expect(() => configuredApiOrigin('http://127.0.0.1:3000', true)).toThrow('page origin')
  })
  it('allows an isolated loopback API origin and rejects remote or credential-bearing configuration', () => {
    expect(configuredApiOrigin(undefined)).toBe('http://127.0.0.1:3000')
    expect(configuredApiOrigin('http://127.0.0.1:3001/')).toBe('http://127.0.0.1:3001')
    expect(configuredApiOrigin('http://[::1]:3001')).toBe('http://[::1]:3001')
    for (const value of ['https://127.0.0.1:3001', 'http://example.test', 'http://user:password@127.0.0.1:3001', 'http://127.0.0.1:3001/path', 'http://127.0.0.1:3001/?token=x', 'http://127.0.0.1:3001/#x', 'http://127.0.0.1:0', '']) expect(() => configuredApiOrigin(value)).toThrow('HTTP loopback origin')
  })
  it('checks the downloaded content hash before exposing an editable map', async () => {
    const document = blankSheet('Hash trial')
    const record = { id: '7505b2d1-c9a8-4c46-9c7a-6e93d19d8281', title: document.title, document, schemaVersion: 2, revision: 1, contentHash: await canonicalHash(document), archivedAt: null, createdAt: '2026-09-08T00:00:00Z', updatedAt: '2026-09-08T00:00:00Z' }
    expect((await readServerDraft(record)).document).toEqual(document)
    await expect(readServerDraft({ ...record, document: blankSheet('Tampered') })).rejects.toThrow('content hash')
    await expect(readServerDraft({ ...record, revision: 0 })).rejects.toThrow('metadata')
  })
  it('uses session cookies plus an account precondition and exposes a conflict without treating it as saved', async () => {
    const transport = vi.fn<typeof fetch>().mockResolvedValue(new Response(JSON.stringify({ code: 'SESSION_CHANGED', message: 'Account changed' }), { status: 409 }))
    const api = new LocalApi(transport).forAccount('alice')
    await expect(api.create(blankSheet(), crypto.randomUUID())).rejects.toMatchObject({ status: 409, code: 'SESSION_CHANGED' })
    expect(transport.mock.calls[0][1]).toMatchObject({ credentials: 'include', cache: 'no-store', headers: { 'X-Swaybound-Account': 'alice', 'Content-Type': 'application/json' } })
  })
  it('requests a role refresh when a protected request finds an expired session or revoked moderator authority', async () => {
    const changed = vi.fn()
    window.addEventListener(ACCESS_CHANGED_EVENT, changed)
    try {
      for (const [status, code] of [[401, 'UNAUTHENTICATED'], [403, 'MODERATOR_REQUIRED']] as const) {
        const api = new LocalApi(vi.fn<typeof fetch>().mockResolvedValue(new Response(JSON.stringify({ code, message: 'Access changed' }), { status }))).forAccount('alice')
        await expect(api.request('/api/v1/moderation/submissions')).rejects.toMatchObject({ status, code })
      }
      expect(changed).toHaveBeenCalledTimes(2)
    } finally { window.removeEventListener(ACCESS_CHANGED_EVENT, changed) }
  })
  it('uses the server retry header for rate limits and leaves missing guidance unspecified', async () => {
    const before = Date.now()
    const limited = new LocalApi(vi.fn<typeof fetch>().mockResolvedValue(new Response(JSON.stringify({ message: 'Too many requests' }), { status: 429, headers: { 'X-Retry-After': '45' } })))
    await expect(limited.auth('send-verification-email', { email: 'paper@example.test' })).rejects.toMatchObject({ status: 429, retryAt: expect.any(Number) })
    try { await limited.auth('send-verification-email', { email: 'paper@example.test' }) } catch (error) { expect((error as { retryAt: number }).retryAt).toBeGreaterThanOrEqual(before + 45000) }
    const unknown = new LocalApi(vi.fn<typeof fetch>().mockResolvedValue(new Response(null, { status: 429 })))
    await expect(unknown.auth('request-password-reset', { email: 'paper@example.test' })).rejects.toMatchObject({ status: 429, retryAt: null })
  })
  it('accepts username-only and pending-email identities but rejects a fictitious verified-email state', async () => {
    const identity = { id: 'alice', name: 'Alice', username: 'paper.alice', email: null, emailVerified: false, pendingEmail: 'alice@swaybound.test', role: 'author' }
    const transport = vi.fn<typeof fetch>().mockImplementation(async () => new Response(JSON.stringify(identity)))
    await expect(new LocalApi(transport).me()).resolves.toEqual({ ...identity, avatarId: 'app-icon' })
    transport.mockImplementation(async () => new Response(JSON.stringify({ ...identity, emailVerified: true })))
    await expect(new LocalApi(transport).me()).rejects.toThrow('Invalid account response')
    transport.mockImplementation(async () => new Response(JSON.stringify({ ...identity, pendingEmail: 7 })))
    await expect(new LocalApi(transport).me()).rejects.toThrow('Invalid account response')
  })
  it('keeps older email-only response fixtures compatible while defaulting optional identity fields', async () => {
    const identity = { id: 'alice', name: 'Alice', email: 'alice@swaybound.test', emailVerified: true, role: 'author' }
    const transport = vi.fn<typeof fetch>().mockResolvedValue(new Response(JSON.stringify(identity)))
    await expect(new LocalApi(transport).me()).resolves.toEqual({ ...identity, username: null, pendingEmail: null, avatarId: 'app-icon' })
  })
})
