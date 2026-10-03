import { render } from '../test/router'
import { act, cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { ManagedPublication, PublicPlayResult, Submission } from '@journalocracy/contracts'
import { CommunityApi } from './api'
import type { Page } from './api'
import { PublicationHistory } from './PublicationHistory'
import { PublicPlayResults } from './PublicPlayResults'

const publicationId = '9aff22d3-15d7-4418-8c33-7f4c85122ce1'
const version: Submission = { id: '63c7784c-b0bc-4f9a-bdb1-c6cedc84b78c', number: 1, description: 'The first fixed stage.', difficulty: 'gentle', sources: ['pressure'], status: 'approved', createdAt: '2026-09-09T00:00:00.000Z', reviewedAt: '2026-09-09T01:00:00.000Z', reviewReason: null, snapshot: { id: 'feea8265-6788-4a91-9015-aa35fe5dab23', title: 'Pressure Lighthouse', contentHash: 'a'.repeat(64), schemaVersion: 2, rulesVersion: 'swaybound-1', assetPackId: 'paper-theatre-v1', draftRevision: 1 } }
const second: Submission = { ...version, id: '792d3b52-dea7-403b-bb87-3e79166cefe1', number: 2, snapshot: { ...version.snapshot, contentHash: 'b'.repeat(64), draftRevision: 2 } }
const publication: ManagedPublication = { id: publicationId, draftId: '8eebeb3a-1b30-400e-8626-748884bd69ed', revision: 4, currentVersionId: second.id, hiddenAt: '2026-09-09T02:00:00.000Z', blockedAt: '2026-09-09T03:00:00.000Z', blockedReason: 'A local review.', author: { id: '292d3b52-dea7-403b-bb87-3e79166cefe1', displayName: 'Paper author', bio: '' } }
const result = (index = 1, fixed = version): PublicPlayResult => ({ id: `f6e60b47-a8c8-4cb9-b58c-${String(index).padStart(12, '0')}`, publicationId, versionId: fixed.id, versionNumber: fixed.number, clientClaimed: true, receivedAt: '2026-09-09T04:00:00.000Z', completion: { clientResultId: 'de6c0fab-87e6-4aa8-8642-0f8a1bd8618c', snapshotId: fixed.snapshot.id, contentHash: fixed.snapshot.contentHash, rulesVersion: fixed.snapshot.rulesVersion, outcome: 'passed', attempts: 2, durationMs: 16800, inputUsage: { movement: ['tapHold'], world: [{ source: 'pressure', origins: ['native', 'equivalent', 'replay', 'synthetic'] }] } } })
function deferred<T>() { let resolve!: (value: T) => void; let reject!: (error: Error) => void; const promise = new Promise<T>((yes, no) => { resolve = yes; reject = no }); return { promise, resolve, reject } }
const api = () => new CommunityApi({ request: vi.fn() })
afterEach(() => { cleanup(); vi.restoreAllMocks() })

describe('author public-play results', () => {
  it('opens received results for each approved fixed version even while hidden or blocked', async () => {
    const client = api()
    vi.spyOn(client, 'history').mockResolvedValue({ publication, items: [second, version, { ...version, id: publication.draftId, number: 3, status: 'pending', reviewedAt: null }], nextCursor: null })
    const read = vi.spyOn(client, 'playResults').mockResolvedValue({ items: [result()], nextCursor: null })
    render(<PublicationHistory api={client} publicationId={publicationId} />)
    await screen.findByRole('button', { name: 'Version 1 results' })
    expect(read).not.toHaveBeenCalled()
    expect(screen.queryByRole('button', { name: 'Version 3 results' })).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Version 1 link ↗' })).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Version 1 results' }))
    const section = await screen.findByRole('region', { name: 'Received results for version 1' })
    await within(section).findByText('Client-claimed pass')
    expect(read).toHaveBeenCalledWith(publicationId, version)
    expect(within(section).getByText('16.8 s')).toBeInTheDocument()
    expect(within(section).getByText('Tap to hold')).toBeInTheDocument()
    expect(within(section).getByText(/Native input, Equivalent controls, Run replay, Synthetic input/)).toBeInTheDocument()
    expect(within(section).getByText(/do not verify physical sensors/)).toBeInTheDocument()
    expect(section.querySelector('time')?.dateTime).toBe(result().receivedAt)
    expect(within(section).getByRole('cell', { name: '2' })).toBeInTheDocument()
    read.mockResolvedValue({ items: [], nextCursor: null })
    fireEvent.click(screen.getByRole('button', { name: 'Version 2 results' }))
    await screen.findByText('No completion reports received for version 2.')
    expect(screen.queryByRole('region', { name: 'Received results for version 1' })).not.toBeInTheDocument()
    expect(read).toHaveBeenLastCalledWith(publicationId, second)
  })

  it('uses server cursors, preserves rows on a failed page, and refreshes from the first page', async () => {
    const client = api(), initial = deferred<Page<PublicPlayResult>>()
    const rows = Array.from({ length: 20 }, (_, index) => result(index + 1)), cursor = rows.at(-1)!.id
    const read = vi.spyOn(client, 'playResults').mockReturnValueOnce(initial.promise)
    render(<PublicPlayResults api={client} publicationId={publicationId} version={version} />)
    expect(screen.getByRole('status')).toHaveTextContent('Loading received results')
    expect(screen.getByRole('button', { name: 'Refresh results' })).toBeDisabled()
    await act(async () => { initial.resolve({ items: rows, nextCursor: cursor }); await initial.promise })
    read.mockRejectedValueOnce(new Error('Connection unavailable.'))
    fireEvent.click(screen.getByRole('button', { name: 'Older results' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Connection unavailable.')
    expect(screen.getAllByRole('row')).toHaveLength(21)
    read.mockResolvedValueOnce({ items: [rows[19], result(21)], nextCursor: null })
    fireEvent.click(screen.getByRole('button', { name: 'Older results' }))
    await waitFor(() => expect(screen.getAllByRole('row')).toHaveLength(22))
    expect(read).toHaveBeenLastCalledWith(publicationId, version, cursor)
    expect(screen.queryByRole('button', { name: 'Older results' })).not.toBeInTheDocument()
    read.mockResolvedValueOnce({ items: [], nextCursor: null })
    fireEvent.click(screen.getByRole('button', { name: 'Refresh results' }))
    await screen.findByText('No completion reports received for version 1.')
    expect(read).toHaveBeenLastCalledWith(publicationId, version)
    expect(screen.queryByRole('table')).not.toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('does not display another account or version while a replacement request is pending', async () => {
    const oldApi = api(), nextApi = api(), oldMore = deferred<Page<PublicPlayResult>>(), next = deferred<Page<PublicPlayResult>>()
    const rows = Array.from({ length: 20 }, (_, index) => result(index + 1))
    vi.spyOn(oldApi, 'playResults').mockResolvedValueOnce({ items: rows, nextCursor: rows.at(-1)!.id }).mockReturnValueOnce(oldMore.promise)
    vi.spyOn(nextApi, 'playResults').mockReturnValue(next.promise)
    const view = render(<PublicPlayResults api={oldApi} publicationId={publicationId} version={version} />)
    await screen.findByRole('table')
    fireEvent.click(screen.getByRole('button', { name: 'Older results' }))
    view.rerender(<PublicPlayResults api={nextApi} publicationId={publicationId} version={second} />)
    expect(screen.queryByRole('table')).not.toBeInTheDocument()
    expect(screen.queryByText('Client-claimed pass')).not.toBeInTheDocument()
    await act(async () => { oldMore.resolve({ items: [result(21)], nextCursor: null }); await oldMore.promise })
    expect(screen.queryByRole('table')).not.toBeInTheDocument()
    await act(async () => { next.reject(new Error('This publication is unavailable.')); await next.promise.catch(() => {}) })
    expect(screen.getByRole('alert')).toHaveTextContent('This publication is unavailable.')
    expect(screen.queryByText('No completion reports received for version 2.')).not.toBeInTheDocument()
    vi.mocked(nextApi.playResults).mockResolvedValue({ items: [], nextCursor: null })
    fireEvent.click(screen.getByRole('button', { name: 'Refresh results' }))
    await screen.findByText('No completion reports received for version 2.')
  })
})
