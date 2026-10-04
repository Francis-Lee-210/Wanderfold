import { act, cleanup, fireEvent, screen, waitFor } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { render } from '../test/router'
import { ProjectLibrary } from './ProjectLibrary'
import { localApi } from './api'
import { blankSheet } from '../editor/view/browser-draft'
import type { Account, DraftSummary, ServerDraft } from './api'

// Collection behavior tests do not exercise Canvas artwork; visual checks do.
vi.mock('../editor/view/MapThumbnail', () => ({ MapThumbnail: () => null }))

const account: Account = { id: 'author', name: 'Paper author', username: 'paper', email: null, emailVerified: false, role: 'author' }
const row: DraftSummary = { id: 'stage', title: 'Lantern garden', schemaVersion: 2, revision: 3, contentHash: 'a'.repeat(64), archivedAt: null, createdAt: '2026-10-01T00:00:00Z', updatedAt: '2026-10-02T00:00:00Z' }
const saved: ServerDraft = { ...row, document: blankSheet(row.title) }
function deferred<T>() { let resolve!: (value: T) => void; const promise = new Promise<T>(yes => { resolve = yes }); return { promise, resolve } }
afterEach(() => { cleanup(); vi.restoreAllMocks() })

it('names creation and sign-out work while keeping other library actions disabled', async () => {
  const created = deferred<ServerDraft>(), signedOut = deferred<void>()
  const create = vi.fn(() => created.promise), onOpen = vi.fn(() => false), signOut = vi.fn(() => signedOut.promise)
  vi.spyOn(localApi, 'forAccount').mockReturnValue({ list: async () => ({ drafts: [], nextCursor: null }), create } as unknown as ReturnType<typeof localApi.forAccount>)
  render(<ProjectLibrary account={account} accessAvailable onOpen={onOpen} onSignOut={signOut} />)
  await waitFor(() => expect(screen.getByRole('button', { name: 'Create stage' })).toBeEnabled())
  fireEvent.click(screen.getByRole('button', { name: 'Create stage' }))
  expect(screen.getByRole('status')).toHaveTextContent('Creating your stage…')
  expect(screen.getByRole('button', { name: 'Creating stage…' })).toBeDisabled()
  expect(screen.getByRole('button', { name: 'Sign out' })).toBeDisabled()
  await act(async () => { created.resolve(saved) })
  fireEvent.click(screen.getByRole('button', { name: 'Sign out' }))
  expect(screen.getByRole('status')).toHaveTextContent('Signing out…')
  expect(screen.getByRole('button', { name: 'Signing out…' })).toBeDisabled()
  await act(async () => { signedOut.resolve() })
  expect(create).toHaveBeenCalledOnce(); expect(signOut).toHaveBeenCalledOnce()
})

it('keeps opening and archiving feedback specific to the selected stage', async () => {
  const opened = deferred<ServerDraft>(), archived = deferred<void>()
  const get = vi.fn(() => opened.promise), archive = vi.fn(() => archived.promise)
  const list = vi.fn(async () => ({ drafts: [row], nextCursor: null }))
  const onOpen = vi.fn(() => true)
  vi.spyOn(localApi, 'forAccount').mockReturnValue({ list, get, archive } as unknown as ReturnType<typeof localApi.forAccount>)
  render(<ProjectLibrary account={account} accessAvailable onOpen={onOpen} onSignOut={async () => {}} />)
  await screen.findByRole('button', { name: 'Open stage' })
  fireEvent.click(screen.getByRole('button', { name: 'Open stage' }))
  expect(screen.getByRole('status')).toHaveTextContent('Opening your stage…')
  expect(screen.getByRole('button', { name: 'Archive' })).toBeDisabled()
  await act(async () => { opened.resolve(saved) })
  expect(onOpen).toHaveBeenCalledWith(expect.objectContaining({ id: row.id }))
  fireEvent.click(screen.getByRole('button', { name: 'Archive' }))
  expect(screen.getByRole('status')).toHaveTextContent('Archiving your stage…')
  expect(screen.getByRole('button', { name: 'Archiving…' })).toBeDisabled()
  await act(async () => { archived.resolve() })
  expect(archive).toHaveBeenCalledWith(row, true)
  await waitFor(() => expect(list).toHaveBeenCalledTimes(2))
})
