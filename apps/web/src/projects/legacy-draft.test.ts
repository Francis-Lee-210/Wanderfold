import { canonicalHash, createLevelV2 } from '@journalocracy/contracts'
import { describe, expect, it, vi } from 'vitest'
import { RecoveryStore } from '../editor/core/recovery'
import type { KeyValueStorage } from '../editor/core/recovery'
import { blankSheet, DRAFT_STORAGE_PREFIX } from '../editor/view/browser-draft'
import type { LocalApi, ServerDraft } from './api'
import { importLegacyDraft, legacyExport, legacyImportReceipt, readLegacyDraft } from './legacy-draft'
import type { LegacyImportLock } from './legacy-draft'

class MemoryStorage implements KeyValueStorage {
  readonly values = new Map<string, string>()
  getItem(key: string) { return this.values.get(key) ?? null }
  setItem(key: string, value: string) { this.values.set(key, value) }
  removeItem(key: string) { this.values.delete(key) }
}
const lock: LegacyImportLock = async (_key, action) => action()
function source(storage: KeyValueStorage) {
  const result = readLegacyDraft(storage)
  if (result.kind !== 'ready' || !result.record) throw new Error('Expected a legacy fixture')
  return { ...result, record: result.record }
}
async function fixture() {
  const storage = new MemoryStorage(), recovery = new RecoveryStore(storage, 'local', 'workshop')
  recovery.save(blankSheet('Old browser idea'), null, 100)
  recovery.save(blankSheet('Newest browser idea'), null, 200)
  const selected = source(storage)
  const record: ServerDraft = { id: crypto.randomUUID(), title: selected.record.document.title, document: selected.record.document, schemaVersion: 2, revision: 1, contentHash: await canonicalHash(selected.record.document), archivedAt: null, createdAt: '2026-10-01T00:00:00Z', updatedAt: '2026-10-01T00:00:00Z' }
  const api = { create: vi.fn<LocalApi['create']>(async () => record), get: vi.fn<LocalApi['get']>(async () => record) }
  return { storage, recovery, selected, record, api }
}
function originals(storage: KeyValueStorage) { return [storage.getItem(`${DRAFT_STORAGE_PREFIX}0`), storage.getItem(`${DRAFT_STORAGE_PREFIX}1`)] }

describe('Previous browser draft preservation', () => {
  it('rejects Paper before sending an import or writing a receipt, preserving both recovery slots', async () => {
    const { storage, recovery, api } = await fixture()
    recovery.save(createLevelV2('Paper original'), null, 300)
    const selected = source(storage), before = new Map(storage.values)
    await expect(importLegacyDraft({ storage, source: selected, api, owner: 'alice', lock, canOpen: () => true, onOpen: () => true })).rejects.toThrow(/only on Mobile/)
    expect(api.create).not.toHaveBeenCalled()
    expect(storage.values).toEqual(before)
  })
  it('does not seed or write a draft when no anonymous copies exist', () => {
    const storage = new MemoryStorage()
    expect(readLegacyDraft(storage)).toEqual({ kind: 'absent' })
    expect(storage.values.size).toBe(0)
  })
  it('selects the newest valid generation and skips a corrupt or wrong-owner copy', async () => {
    const { storage } = await fixture()
    expect(source(storage).record.document.title).toBe('Newest browser idea')
    storage.setItem(`${DRAFT_STORAGE_PREFIX}1`, 'broken')
    expect(source(storage).record.document.title).toBe('Old browser idea')
    expect(source(storage).damagedSlots).toBe(1)
    storage.setItem(`${DRAFT_STORAGE_PREFIX}1`, JSON.stringify({ ...source(storage).record, owner: 'alice', generation: 100 }))
    expect(source(storage).record.document.title).toBe('Old browser idea')
  })
  it('exports a valid map or both original raw files without altering storage', async () => {
    const { storage } = await fixture()
    const before = originals(storage)
    expect(legacyExport(source(storage)).filename).toBe('wanderfold-browser-draft.v2.json')
    expect(JSON.parse(legacyExport(source(storage)).text).title).toBe('Newest browser idea')
    expect(originals(storage)).toEqual(before)
    storage.setItem(`${DRAFT_STORAGE_PREFIX}0`, '{bad json')
    storage.setItem(`${DRAFT_STORAGE_PREFIX}1`, 'another broken copy')
    const damaged = readLegacyDraft(storage)
    if (damaged.kind !== 'damaged') throw new Error('Expected damaged fixture')
    expect(legacyExport(damaged).filename).toBe('wanderfold-browser-recovery.json')
    expect(JSON.parse(legacyExport(damaged).text).format).toBe('swaybound-browser-recovery-backup-v1')
    expect(JSON.parse(legacyExport(damaged).text).copies.map((copy: { raw: string }) => copy.raw)).toEqual(originals(storage))
  })
  it('preserves both original slots on successful import and opens the same saved stage instead of creating it twice', async () => {
    const { storage, selected, api, record } = await fixture()
    const before = originals(storage), onOpen = vi.fn(() => true)
    const options = { storage, source: selected, api, owner: 'alice', lock, canOpen: () => true, onOpen }
    await importLegacyDraft(options)
    expect(api.create).toHaveBeenCalledWith(selected.record.document, expect.any(String))
    expect((await legacyImportReceipt(storage, 'alice', selected.record.document))?.draftId).toBe(record.id)
    expect(originals(storage)).toEqual(before)
    await importLegacyDraft(options)
    expect(api.create).toHaveBeenCalledOnce()
    expect(api.get).toHaveBeenCalledWith(record.id)
    expect(onOpen).toHaveBeenCalledTimes(2)
    expect(originals(storage)).toEqual(before)
  })
  it('keeps a durable idempotency request across failure, reload and explicit retry', async () => {
    const { storage, selected, api } = await fixture()
    const before = originals(storage)
    api.create.mockRejectedValueOnce(new Error('response lost'))
    const options = { storage, source: selected, api, owner: 'alice', lock, canOpen: () => true, onOpen: () => true }
    await expect(importLegacyDraft(options)).rejects.toThrow('response lost')
    const receipt = await legacyImportReceipt(storage, 'alice', selected.record.document)
    expect(receipt?.draftId).toBeNull()
    await importLegacyDraft({ ...options, source: source(storage) })
    expect(api.create.mock.calls[1]).toEqual(api.create.mock.calls[0])
    expect(originals(storage)).toEqual(before)
  })
  it('does not open a late response after session loss and retains the same request for a confirmed retry', async () => {
    const { storage, selected, api, record } = await fixture()
    let allowed = true, resolve!: (record: ServerDraft) => void
    api.create.mockImplementationOnce(() => new Promise(yes => { resolve = yes }))
    const onOpen = vi.fn(() => true), options = { storage, source: selected, api, owner: 'alice', lock, canOpen: () => allowed, onOpen }
    const pending = importLegacyDraft(options)
    await vi.waitFor(() => expect(api.create).toHaveBeenCalledOnce())
    allowed = false; resolve(record)
    await expect(pending).rejects.toThrow('session changed')
    expect(onOpen).not.toHaveBeenCalled()
    expect((await legacyImportReceipt(storage, 'alice', selected.record.document))?.draftId).toBeNull()
    allowed = true; await importLegacyDraft(options)
    expect(api.create.mock.calls[1]).toEqual(api.create.mock.calls[0])
    expect(onOpen).toHaveBeenCalledOnce()
  })
  it('isolates import attempts by current owner', async () => {
    const { storage, selected, api } = await fixture()
    for (const owner of ['alice', 'bob']) await importLegacyDraft({ storage, source: selected, api, owner, lock, canOpen: () => true, onOpen: () => true })
    expect(api.create).toHaveBeenCalledTimes(2)
    expect(api.create.mock.calls[0][1]).not.toBe(api.create.mock.calls[1][1])
  })
  it('rejects a stale preview after another tab writes and preserves that newer copy', async () => {
    const { storage, selected, api, recovery } = await fixture()
    recovery.save(blankSheet('Other tab new work'), null, 300)
    const before = originals(storage)
    await expect(importLegacyDraft({ storage, source: selected, api, owner: 'alice', lock, canOpen: () => true, onOpen: () => true })).rejects.toThrow('changed in another tab')
    expect(api.create).not.toHaveBeenCalled()
    expect(originals(storage)).toEqual(before)
  })
  it('requires durable retry storage and browser locking before sending a request', async () => {
    const { storage, selected, api } = await fixture()
    const options = { storage, source: selected, api, owner: 'alice', lock, canOpen: () => true, onOpen: () => true }
    await expect(importLegacyDraft({ ...options, lock: null })).rejects.toThrow('tab locking')
    vi.spyOn(storage, 'setItem').mockImplementation(() => { throw new Error('quota') })
    await expect(importLegacyDraft(options)).rejects.toThrow('No import was sent')
    expect(api.create).not.toHaveBeenCalled()
  })
  it('rejects a mismatched server acknowledgement before opening or recording completion', async () => {
    const { storage, selected, api, record } = await fixture()
    const onOpen = vi.fn(() => true)
    api.create.mockResolvedValue({ ...record, contentHash: '0'.repeat(64) })
    await expect(importLegacyDraft({ storage, source: selected, api, owner: 'alice', lock, canOpen: () => true, onOpen })).rejects.toThrow('did not match')
    expect(onOpen).not.toHaveBeenCalled()
    expect((await legacyImportReceipt(storage, 'alice', selected.record.document))?.draftId).toBeNull()
  })
  it('serializes same-owner tab imports and shares the acknowledgement instead of duplicating the stage', async () => {
    const { storage, selected, api } = await fixture()
    let queue = Promise.resolve<unknown>(undefined)
    const serial: LegacyImportLock = (_key, action) => { const next = queue.then(action); queue = next.catch(() => {}); return next }
    const options = { storage, source: selected, api, owner: 'alice', lock: serial, canOpen: () => true, onOpen: () => true }
    await Promise.all([importLegacyDraft(options), importLegacyDraft(options)])
    expect(api.create).toHaveBeenCalledOnce()
    expect(api.get).toHaveBeenCalledOnce()
  })
  it('keeps a corrupt import receipt from sending a fresh request or losing the originals', async () => {
    const { storage, selected, api } = await fixture()
    const options = { storage, source: selected, api, owner: 'alice', lock, canOpen: () => true, onOpen: () => true }
    await importLegacyDraft(options)
    const key = [...storage.values.keys()].find(key => key.startsWith('swaybound:legacy-import:'))!
    storage.setItem(key, 'null')
    const before = originals(storage)
    await expect(importLegacyDraft(options)).rejects.toThrow('receipt is damaged')
    expect(api.create).toHaveBeenCalledOnce()
    expect(originals(storage)).toEqual(before)
  })
})
