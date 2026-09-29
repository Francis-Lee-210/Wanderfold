import { describe, expect, it, vi } from 'vitest'
import { canonicalHash } from '@journalocracy/contracts'
import { blankSheet } from '../editor/view/browser-draft'
import { LocalApi, readServerDraft } from './api'

describe('Local API browser boundary', () => {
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
  it('uses the server retry header for rate limits and leaves missing guidance unspecified', async () => {
    const before = Date.now()
    const limited = new LocalApi(vi.fn<typeof fetch>().mockResolvedValue(new Response(JSON.stringify({ message: 'Too many requests' }), { status: 429, headers: { 'X-Retry-After': '45' } })))
    await expect(limited.auth('send-verification-email', { email: 'paper@example.test' })).rejects.toMatchObject({ status: 429, retryAt: expect.any(Number) })
    try { await limited.auth('send-verification-email', { email: 'paper@example.test' }) } catch (error) { expect((error as { retryAt: number }).retryAt).toBeGreaterThanOrEqual(before + 45000) }
    const unknown = new LocalApi(vi.fn<typeof fetch>().mockResolvedValue(new Response(null, { status: 429 })))
    await expect(unknown.auth('request-password-reset', { email: 'paper@example.test' })).rejects.toMatchObject({ status: 429, retryAt: null })
  })
})
