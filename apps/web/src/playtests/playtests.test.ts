import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import jsQR from 'jsqr'
import { PlaytestApi, readDetail, readSession } from './api'
import { AccessVault, clearPlaytestAccess, retainPlaytestOwner } from './access-vault'
import { PlaytestPanelModel } from './panel-model'
import { playtestQr } from './qr'
import { RequestError } from '../projects/api'
import { access, clock, deferred, detail, draftId, session } from './test-fixtures'
import type { CreatedSession } from './api'

const stops: (() => void)[] = []
beforeEach(() => sessionStorage.clear())
afterEach(() => stops.splice(0).forEach(stop => stop()))
function open(now = () => clock) {
  const api = { list: vi.fn(async () => ({ sessions: [session], nextCursor: null })), get: vi.fn(async () => detail), create: vi.fn(async (): Promise<CreatedSession> => ({ session, access })), revoke: vi.fn(async () => ({ ...session, state: 'revoked' as const, revokedAt: '2026-09-08T01:00:00.000Z' })) }
  const vault = new AccessVault('alice', draftId)
  const model = new PlaytestPanelModel(draftId, api, vault, now)
  stops.push(model.start())
  return { model, api, vault }
}
const ready = async (model: PlaytestPanelModel) => vi.waitFor(() => expect(model.getSnapshot().busy).toBe(false))
describe('Playtest owner boundary and temporary access', () => {
  it.each(['glowworm-gouache-v1','alpine-gouache-v1','round-door-gouache-v1','pixel-ruins-v1'])('reads fixed %s history metadata without granting new runtime capabilities', assetPackId => {
    const fixed={...session,snapshot:{...session.snapshot,assetPackId}}
    expect(readSession(fixed)).toEqual(fixed)
    expect(()=>readSession({...fixed,snapshot:{...fixed.snapshot,assetPackId:'future-art-v9'}})).toThrow()
  })
  it('rejects cross-map metadata, version-mismatched reports and inconsistent credentials', async () => {
    expect(readDetail(detail)).toEqual(detail)
    expect(() => readSession({ ...session, snapshot: { ...session.snapshot, schemaVersion: '2' } })).toThrow()
    expect(() => readDetail({ ...detail, results: [{ ...detail.results[0], contentHash: 'b'.repeat(64) }] })).toThrow()
    expect(() => readDetail({ ...detail, results: [detail.results[0], detail.results[0]] })).toThrow()
    const request = vi.fn(async () => ({ created: true, session, access: { ...access, qrUrl: 'https://evil.test/map' } }))
    const api = new PlaytestApi({ request })
    await expect(api.create(draftId, 2, crypto.randomUUID())).rejects.toThrow()
    request.mockResolvedValue({ created: true, session, access })
    await expect(api.create(crypto.randomUUID(), 2, crypto.randomUUID())).rejects.toThrow()
  })
  it('restores only after an owner confirmation and separates map/account/expiry', () => {
    const alice = new AccessVault('alice', draftId); alice.store(session, access)
    expect(new AccessVault('bob', draftId).confirmed(session, clock)).toBeNull()
    expect(new AccessVault('alice', crypto.randomUUID()).confirmed(session, clock)).toBeNull()
    const restored = new AccessVault('alice', draftId)
    expect(restored.confirmed(session, clock)).toEqual(access)
    expect(restored.confirmed({ ...session, snapshot: { ...session.snapshot, contentHash: 'b'.repeat(64) } }, clock)).toBeNull()
    alice.store(session, access)
    expect(new AccessVault('alice', draftId).confirmed(session, Date.parse(session.expiresAt))).toBeNull()
    expect(JSON.stringify(Object.values(localStorage))).not.toContain(access.token)
  })
  it('clears replacement/revocation and logout credentials without touching map recovery', () => {
    sessionStorage.setItem('unrelated', 'keep'); const vault = new AccessVault('alice', draftId); vault.store(session, access)
    vault.prune([{ ...session, id: crypto.randomUUID() }], clock)
    expect(vault.confirmed(session, clock)).toBeNull()
    vault.store(session, access); vault.prune([{ ...session, state: 'revoked' }], clock)
    expect(vault.confirmed(session, clock)).toBeNull()
    vault.store(session, access); clearPlaytestAccess()
    expect(new AccessVault('alice', draftId).confirmed(session, clock)).toBeNull()
    expect(sessionStorage.getItem('unrelated')).toBe('keep')
  })
  it('keeps a volatile credential and reports storage failure without using durable map storage', () => {
    const vault = new AccessVault('alice', draftId, null); vault.store(session, access)
    expect(vault.durable).toBe(false); expect(vault.confirmed(session, clock)).toEqual(access)
    expect(sessionStorage.length).toBe(0)
  })
  it('invalidates a live vault before component disposal and prunes a previous account on reload', () => {
    retainPlaytestOwner('alice'); const alice = new AccessVault('alice', draftId); alice.store(session, access)
    retainPlaytestOwner('bob'); alice.store(session, access)
    expect(alice.confirmed(session, clock)).toBeNull()
    expect(new AccessVault('alice', draftId).confirmed(session, clock)).toBeNull()
    const bob = new AccessVault('bob', draftId); bob.store(session, access)
    clearPlaytestAccess(); bob.store(session, access)
    expect(new AccessVault('bob', draftId).confirmed(session, clock)).toBeNull()
  })
  it('waits for owner metadata before exposing access and suppresses it on failed verification', async () => {
    new AccessVault('alice', draftId).store(session, access)
    const { model, api } = open()
    expect(model.getSnapshot().access).toBeNull(); await ready(model)
    expect(model.getSnapshot().access).toEqual(access)
    api.get.mockRejectedValue(new RequestError(409, 'SESSION_CHANGED', 'Account changed'))
    await model.refresh(); expect(model.getSnapshot().access).toBeNull()
  })
  it('removes the visible credential at the exact local expiry boundary between polls', async () => {
    let time = clock; new AccessVault('alice', draftId).store(session, access)
    const { model } = open(() => time); await ready(model)
    expect(model.getSnapshot().access).toEqual(access)
    time = Date.parse(session.expiresAt); model.tick()
    expect(model.getSnapshot().access).toBeNull()
    expect(model.getSnapshot().detail?.session.state).toBe('expired')
    expect(model.getSnapshot().sessions[0].state).toBe('expired')
  })
  it('retries an uncertain creation with the original key/revision across remount, without silently replacing a lost code', async () => {
    const first = open(); await ready(first.model)
    first.api.create.mockRejectedValue(new RequestError(0, 'CONNECTION_FAILED', 'Offline'))
    await first.model.create(2); const args = first.api.create.mock.calls[0]
    expect(first.model.getSnapshot().pendingRevision).toBe(2)
    stops.splice(0).forEach(stop => stop())
    const second = open(); await ready(second.model)
    second.api.create.mockResolvedValue({ session, access: null }); await second.model.create(9)
    expect(second.api.create.mock.calls[0]).toEqual(args)
    expect(second.model.getSnapshot()).toMatchObject({ pendingRevision: null, access: null })
    expect(second.model.getSnapshot().notice).toContain('were not received')
    expect(second.api.create).toHaveBeenCalledTimes(1)
  })
  it('completes an acknowledged Paper retry without sharing access and allows a fresh current revision', async () => {
    const { model, api, vault } = open(); await ready(model)
    const original = { requestId: crypto.randomUUID(), revision: 2, contentHash: session.snapshot.contentHash }
    vault.setAttempt(original)
    const paper = { ...session, id: crypto.randomUUID(), snapshot: { ...session.snapshot, assetPackId: 'paper-theatre-v1' } }
    api.create.mockResolvedValueOnce({ session: paper, access: null })
    const storeAccess = vi.spyOn(vault, 'store')
    const current = vi.fn(async () => ({ revision: 9, contentHash: session.snapshot.contentHash }))
    await model.create(current)
    expect(api.create).toHaveBeenLastCalledWith(draftId, original.revision, original.requestId)
    expect(current).not.toHaveBeenCalled()
    expect(model.getSnapshot()).toMatchObject({ pendingRevision: null, access: null, error: expect.stringContaining('only on Mobile') })
    expect(vault.attempt).toBeNull()
    expect(new AccessVault('alice', draftId).attempt).toBeNull()
    expect(storeAccess).not.toHaveBeenCalled()
    expect(api.create).toHaveBeenCalledTimes(1)
    await model.create(current)
    expect(current).toHaveBeenCalledOnce()
    expect(api.create).toHaveBeenLastCalledWith(draftId, 9, expect.any(String))
    expect(api.create.mock.calls[1]).not.toEqual([draftId, original.revision, original.requestId])
    expect(model.getSnapshot().access).toEqual(access)
  })
  it('does not restore credentials from an in-flight create after logout/disposal', async () => {
    const { model, api } = open(); await ready(model)
    const pending = deferred<CreatedSession>(); api.create.mockReturnValue(pending.promise)
    const creating = model.create(2); stops.splice(0).forEach(stop => stop()); clearPlaytestAccess()
    pending.resolve({ session, access }); await creating
    expect(model.getSnapshot().access).toBeNull()
    expect(new AccessVault('alice', draftId).confirmed(session, clock)).toBeNull()
  })
  it('holds the request lifetime across saving and prevents polling or a second create', async () => {
    const { model, api, vault } = open(); await ready(model)
    const pending = deferred<{ revision: number; contentHash: string }>()
    const resolveRevision = vi.fn(() => pending.promise)
    const creating = model.create(resolveRevision)
    await model.create(resolveRevision); await model.refresh()
    expect(resolveRevision).toHaveBeenCalledOnce()
    expect(api.list).toHaveBeenCalledOnce()
    expect(api.create).not.toHaveBeenCalled()
    expect(vault.attempt).toBeNull()
    pending.resolve({ revision: 2, contentHash: session.snapshot.contentHash }); await creating
    expect(api.create).toHaveBeenCalledOnce()
    expect(api.create).toHaveBeenCalledWith(draftId, 2, expect.any(String))
    expect(model.getSnapshot().access).toEqual(access)
  })
  it('does not retain a request key when saving fails or the panel lifetime ends', async () => {
    const { model, api, vault } = open(); await ready(model)
    await model.create(async () => { throw new Error('Save conflict; keep current edits.') })
    expect(model.getSnapshot().error).toContain('Save conflict')
    expect(vault.attempt).toBeNull()
    const pending = deferred<{ revision: number; contentHash: string }>()
    const creating = model.create(() => pending.promise)
    stops.splice(0).forEach(stop => stop())
    pending.resolve({ revision: 2, contentHash: session.snapshot.contentHash }); await creating
    expect(api.create).not.toHaveBeenCalled()
    expect(vault.attempt).toBeNull()
  })
  it('retries the original saved identity without resolving a newer revision', async () => {
    const first = open(); await ready(first.model)
    first.api.create.mockRejectedValueOnce(new RequestError(0, 'CONNECTION_FAILED', 'Offline'))
    const confirmed = { revision: 2, contentHash: session.snapshot.contentHash }
    await first.model.create(async () => confirmed)
    const original = first.vault.attempt, args = first.api.create.mock.calls[0]
    expect(original).toMatchObject(confirmed)
    stops.splice(0).forEach(stop => stop())
    const second = open(); await ready(second.model)
    const newer = vi.fn(async () => ({ revision: 9, contentHash: 'b'.repeat(64) }))
    await second.model.create(newer)
    expect(newer).not.toHaveBeenCalled()
    expect(second.api.create.mock.calls[0]).toEqual(args)
    expect(second.vault.attempt).toBeNull()
  })
  it.each(['glowworm-gouache-v1', 'paper-theatre-v1'])('retains an uncertain %s attempt when the created snapshot differs from the acknowledged saved hash', async assetPackId => {
    const { model, api, vault } = open(); await ready(model)
    api.create.mockResolvedValue({ session: { ...session, snapshot: { ...session.snapshot, assetPackId, contentHash: 'b'.repeat(64) } }, access })
    await model.create(async () => ({ revision: 2, contentHash: session.snapshot.contentHash }))
    expect(model.getSnapshot().error).toContain('does not match the acknowledged saved map')
    expect(model.getSnapshot().access).toBeNull()
    expect(vault.confirmed(session, clock)).toBeNull()
    expect(vault.attempt).toMatchObject({ revision: 2, contentHash: session.snapshot.contentHash })
  })
  it('clears definite rejected create attempts, isolates historical results and revokes access', async () => {
    const { model, api } = open(); await ready(model)
    api.create.mockRejectedValueOnce(new RequestError(409, 'DRAFT_CONFLICT', 'Save changed'))
    await model.create(2); expect(model.getSnapshot().pendingRevision).toBeNull()
    await model.create(2)
    expect(model.getSnapshot().detail?.currentDraftRevision).toBe(3)
    expect(model.getSnapshot().detail?.results[0].snapshotId).toBe(session.snapshot.id)
    expect(model.getSnapshot().access).toEqual(access)
    await model.revoke(); expect(model.getSnapshot().access).toBeNull()
    expect(new AccessVault('alice', draftId).confirmed(session, clock)).toBeNull()
  })
})
describe('QR image compatibility', () => {
  it('independently decodes the displayed module geometry into the exact restricted link', () => {
    for (const token of ['A'.repeat(43), 'a_b-C90'.repeat(6) + 'z', '0123456789abcdefghijklmnopqrstuvwxyzABCDEFG']) {
      const url = `swaybound://play/session?token=${token}`; const qr = playtestQr(url); const scale = 5; const width = qr.size * scale
      const pixels = new Uint8ClampedArray(width * width * 4).fill(255)
      for (const [x, y] of qr.cells) for (let dy = 0; dy < scale; dy++) for (let dx = 0; dx < scale; dx++) {
        const index = ((y * scale + dy) * width + x * scale + dx) * 4
        pixels[index] = 21; pixels[index + 1] = 44; pixels[index + 2] = 50
      }
      expect(jsQR(pixels, width, width)?.data).toBe(url)
      expect(qr.path).toContain('M4 4')
    }
    expect(() => playtestQr('https://example.test')).toThrow()
  })
})
