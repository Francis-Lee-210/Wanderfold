import { canonicalHash, createLevelV2 } from '@journalocracy/contracts'
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { RecoveryStore } from '../editor/core/recovery'
import { blankSheet, DRAFT_STORAGE_PREFIX } from '../editor/view/browser-draft'
import { localApi } from './api'
import type { Account, ServerDraft } from './api'
import { LegacyDraftRecovery } from './LegacyDraftRecovery'

const alice: Account = { id: 'alice', name: 'Alice', email: 'alice@swaybound.test', emailVerified: true, role: 'author' }
const bob: Account = { ...alice, id: 'bob', name: 'Bob' }
beforeEach(() => { localStorage.clear(); vi.stubGlobal('navigator', { locks: { request: async (_key: string, action: () => Promise<unknown>) => action() } }) })
afterEach(() => { cleanup(); localStorage.clear(); vi.restoreAllMocks(); vi.unstubAllGlobals() })
function seed() { return new RecoveryStore(localStorage, 'local', 'workshop').save(blankSheet('Previous idea'), null) }
function originals() { return [localStorage.getItem(`${DRAFT_STORAGE_PREFIX}0`), localStorage.getItem(`${DRAFT_STORAGE_PREFIX}1`)] }
async function saved(): Promise<ServerDraft> {
  const document = blankSheet('Previous idea')
  return { id: crypto.randomUUID(), document, title: document.title, schemaVersion: 2, revision: 1, contentHash: await canonicalHash(document), archivedAt: null, createdAt: '2026-10-01T00:00:00Z', updatedAt: '2026-10-01T00:00:00Z' }
}
describe('Previous browser draft card', () => {
  it('keeps Paper browser recovery exportable without import, deletion or editor entry', () => {
    new RecoveryStore(localStorage, 'local', 'workshop').save(createLevelV2('Paper original'), null)
    const before = originals()
    render(<LegacyDraftRecovery account={alice} accessAvailable onOpen={() => true} />)
    fireEvent.click(screen.getByRole('button', { name: 'Show recovery options' }))
    expect(screen.getByRole('status')).toHaveTextContent('only on Mobile')
    expect(screen.getByRole('button', { name: 'Export previous draft JSON' })).toBeEnabled()
    expect(screen.queryByRole('button', { name: 'Import into this account' })).not.toBeInTheDocument()
    expect(originals()).toEqual(before)
  })
  it('shows no entry and creates no local data when no old draft exists', () => {
    render(<LegacyDraftRecovery />)
    expect(screen.queryByRole('region', { name: 'Previous browser draft' })).not.toBeInTheDocument()
    expect(localStorage.length).toBe(0)
  })
  it('offers signed-out export without import or editable entry and preserves exact raw copies', () => {
    seed(); const before = originals()
    const createUrl = vi.fn(() => 'blob:fixture')
    vi.stubGlobal('URL', Object.assign(URL, { createObjectURL: createUrl, revokeObjectURL: vi.fn() }))
    const download = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})
    render(<LegacyDraftRecovery />)
    expect(screen.queryByRole('button', { name: 'Import into this account' })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Show recovery options' })).toHaveAttribute('aria-expanded', 'false')
    expect(screen.queryByRole('button', { name: 'Export previous draft JSON' })).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Show recovery options' }))
    fireEvent.click(screen.getByRole('button', { name: 'Export previous draft JSON' }))
    expect(createUrl).toHaveBeenCalledOnce(); expect(download).toHaveBeenCalledOnce()
    expect(originals()).toEqual(before)
  })
  it('cancels explicit import without any API call or storage change', async () => {
    seed(); const before = Array.from({ length: localStorage.length }, (_, index) => [localStorage.key(index), localStorage.getItem(localStorage.key(index)!)])
    const create = vi.fn(), api = { create }
    vi.spyOn(localApi, 'forAccount').mockReturnValue(api as unknown as ReturnType<typeof localApi.forAccount>)
    render(<LegacyDraftRecovery account={alice} accessAvailable onOpen={() => true} />)
    fireEvent.click(screen.getByRole('button', { name: 'Show recovery options' }))
    fireEvent.click(screen.getByRole('button', { name: 'Import into this account' }))
    expect(screen.getByRole('group', { name: 'Confirm browser draft import' })).toHaveTextContent(alice.email!)
    fireEvent.click(screen.getByRole('button', { name: 'Cancel import' }))
    expect(screen.queryByRole('button', { name: 'Confirm import' })).not.toBeInTheDocument()
    expect(create).not.toHaveBeenCalled()
    expect(Array.from({ length: localStorage.length }, (_, index) => [localStorage.key(index), localStorage.getItem(localStorage.key(index)!)])).toEqual(before)
  })
  it('imports only after confirmation through the current owner client and preserves the source', async () => {
    seed(); const before = originals(), record = await saved()
    const create = vi.fn(async () => record), onOpen = vi.fn(() => true), forAccount = vi.spyOn(localApi, 'forAccount').mockReturnValue({ create } as unknown as ReturnType<typeof localApi.forAccount>)
    render(<LegacyDraftRecovery account={alice} accessAvailable onOpen={onOpen} />)
    fireEvent.click(screen.getByRole('button', { name: 'Show recovery options' }))
    fireEvent.click(screen.getByRole('button', { name: 'Import into this account' }))
    expect(create).not.toHaveBeenCalled()
    fireEvent.click(screen.getByRole('button', { name: 'Confirm import' }))
    await waitFor(() => expect(onOpen).toHaveBeenCalledWith(record))
    expect(forAccount).toHaveBeenCalledWith('alice')
    expect(await screen.findByRole('button', { name: 'Open imported stage' })).toBeEnabled()
    expect(originals()).toEqual(before)
  })
  it.each(['expired session', 'changed owner'] as const)('refuses a late import response after %s', async change => {
    seed(); const record = await saved(), before = originals()
    let resolve!: (record: ServerDraft) => void
    const create = vi.fn(() => new Promise<ServerDraft>(yes => { resolve = yes })), onOpen = vi.fn(() => true)
    vi.spyOn(localApi, 'forAccount').mockReturnValue({ create } as unknown as ReturnType<typeof localApi.forAccount>)
    const view = render(<LegacyDraftRecovery account={alice} accessAvailable onOpen={onOpen} />)
    fireEvent.click(screen.getByRole('button', { name: 'Show recovery options' }))
    fireEvent.click(screen.getByRole('button', { name: 'Import into this account' })); fireEvent.click(screen.getByRole('button', { name: 'Confirm import' }))
    await waitFor(() => expect(create).toHaveBeenCalledOnce())
    view.rerender(<LegacyDraftRecovery account={change === 'changed owner' ? bob : alice} accessAvailable={change !== 'expired session'} onOpen={onOpen} />)
    await act(async () => { resolve(record) })
    expect(await screen.findByRole('alert')).toHaveTextContent('account session changed')
    expect(onOpen).not.toHaveBeenCalled(); expect(originals()).toEqual(before)
  })
  it('exports damaged raw data without offering import', () => {
    localStorage.setItem(`${DRAFT_STORAGE_PREFIX}0`, 'broken')
    render(<LegacyDraftRecovery account={alice} accessAvailable onOpen={() => true} />)
    fireEvent.click(screen.getByRole('button', { name: 'Show recovery options' }))
    expect(screen.getByRole('button', { name: 'Export recovery files' })).toBeEnabled()
    expect(screen.queryByRole('button', { name: 'Import into this account' })).not.toBeInTheDocument()
  })
  it('refreshes a changed browser copy and cancels an outdated confirmation without writing', () => {
    seed(); render(<LegacyDraftRecovery account={alice} accessAvailable onOpen={() => true} />)
    fireEvent.click(screen.getByRole('button', { name: 'Show recovery options' }))
    fireEvent.click(screen.getByRole('button', { name: 'Import into this account' }))
    new RecoveryStore(localStorage, 'local', 'workshop').save(blankSheet('Other tab latest work'), null)
    fireEvent(window, new StorageEvent('storage', { key: `${DRAFT_STORAGE_PREFIX}1` }))
    expect(screen.queryByRole('button', { name: 'Confirm import' })).not.toBeInTheDocument()
    expect(screen.getByRole('region', { name: 'Previous browser draft' })).toHaveTextContent('Other tab latest work')
  })
  it('permits explicit import for a signed-in username-only account without inventing an email', async () => {
    seed(); const before = originals(), record = await saved()
    const account = { ...alice, username: 'paper-alice', email: null, emailVerified: false }
    const create = vi.fn(async () => record), onOpen = vi.fn(() => true)
    vi.spyOn(localApi, 'forAccount').mockReturnValue({ create } as unknown as ReturnType<typeof localApi.forAccount>)
    render(<LegacyDraftRecovery account={account} accessAvailable onOpen={onOpen} />)
    fireEvent.click(screen.getByRole('button', { name: 'Show recovery options' }))
    fireEvent.click(screen.getByRole('button', { name: 'Import into this account' }))
    expect(screen.getByRole('group', { name: 'Confirm browser draft import' })).toHaveTextContent('Alice (paper-alice)')
    fireEvent.click(screen.getByRole('button', { name: 'Confirm import' }))
    await waitFor(() => expect(onOpen).toHaveBeenCalledWith(record))
    expect(create).toHaveBeenCalledOnce(); expect(originals()).toEqual(before)
  })
})
