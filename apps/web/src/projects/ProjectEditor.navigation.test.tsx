import { useEffect, useSyncExternalStore } from 'react'
import type { ReactNode } from 'react'
import { act, cleanup, fireEvent, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { renderApp } from '../test/render-app'
import { BrowserDraft, blankSheet } from '../editor/view/browser-draft'
import { RecoveryStore } from '../editor/core/recovery'
import { LocalApi, localApi } from './api'
import type { Account, ServerDraft } from './api'

const account: Account = { id: 'alice', name: 'Alice', email: 'alice@example.test', emailVerified: true, role: 'author' }
const record: ServerDraft = { id: '8eebeb3a-1b30-400e-8626-748884bd69ed', title: 'Saved map', document: blankSheet('Saved map'), schemaVersion: 2, revision: 1, contentHash: 'a'.repeat(64), archivedAt: null, createdAt: '2026-09-09T00:00:00Z', updatedAt: '2026-09-09T00:00:00Z' }

// Keep the actual App, ProjectEditor, RemoteDraft and BrowserDraft lifecycle.
// Only the canvas/library presentation and network/lock boundaries are replaced.
vi.mock('./ProjectLibrary', () => ({ ProjectLibrary: ({ onOpen }: { onOpen: (value: ServerDraft) => void }) => <main><h1>My stages</h1><button onClick={() => onOpen(record)}>Open saved map</button></main> }))
vi.mock('../editor/Workshop', () => ({
  Workshop: ({ draft, navigation, primaryActions, fileActions, shareActions }: { draft: BrowserDraft; navigation: ReactNode; primaryActions?: ReactNode; fileActions?: ReactNode; shareActions?: ReactNode }) => {
    useEffect(() => draft.start(), [draft])
    const state = useSyncExternalStore(draft.model.subscribe, draft.model.getSnapshot)
    const recovery = useSyncExternalStore(draft.subscribe, draft.getSnapshot)
    return <main>{navigation}{primaryActions}{fileActions}{shareActions}<h1>Editing {state.document.title}</h1><label>Level title<input value={state.document.title} onChange={event => draft.model.setTitle(event.currentTarget.value)} /></label><p>{recovery.text}</p></main>
  },
}))

type PendingLock = { save: () => void; fail: () => void }
let deferLocks = false
let pendingLocks: PendingLock[] = []
const originalLocks = Object.getOwnPropertyDescriptor(navigator, 'locks')

beforeEach(() => {
  history.replaceState(null, '', '/projects')
  deferLocks = false; pendingLocks = []
  Object.defineProperty(navigator, 'locks', { configurable: true, value: {
    request: (_name: string, action: () => void) => {
      if (!deferLocks) return Promise.resolve().then(action)
      return new Promise<void>((resolve, reject) => {
        pendingLocks.push({ save: () => { action(); resolve() }, fail: () => reject(new Error('Recovery storage failed')) })
      })
    },
  } })
  vi.spyOn(localApi, 'me').mockResolvedValue(account)
  vi.spyOn(LocalApi.prototype, 'get').mockResolvedValue(record)
  new RecoveryStore(localStorage, account.id, record.id).save(record.document as ReturnType<typeof blankSheet>, record.revision)
})
afterEach(() => {
  cleanup(); localStorage.clear(); vi.restoreAllMocks()
  if (originalLocks) Object.defineProperty(navigator, 'locks', originalLocks)
  else Reflect.deleteProperty(navigator, 'locks')
  history.replaceState(null, '', '/projects')
})

async function openEditor() {
  renderApp()
  fireEvent.click(await screen.findByRole('button', { name: 'Open saved map' }))
  return screen.findByLabelText('Level title')
}
async function traverse(delta: number) {
  await act(async () => {
    await new Promise<void>(resolve => {
      window.addEventListener('popstate', () => resolve(), { once: true })
      history.go(delta)
    })
  })
}

describe('ProjectEditor guarded application navigation', () => {
  it.each(['saved', 'failed'] as const)('ignores an older %s recovery result after cancelling blocked Back navigation', async outcome => {
    const title = await openEditor()
    const flush = vi.spyOn(BrowserDraft.prototype, 'flush')
    deferLocks = true
    fireEvent.change(title, { target: { value: 'Latest edit' } })
    await traverse(-1)
    expect(pendingLocks).toHaveLength(1)
    expect(flush).toHaveBeenCalledOnce()
    await waitFor(() => expect(location.pathname).toBe(`/projects/${record.id}`))
    fireEvent.click(screen.getByRole('button', { name: 'Keep editing' }))
    await act(async () => { pendingLocks[0][outcome === 'saved' ? 'save' : 'fail']() })
    expect(screen.getByLabelText('Level title')).toBe(title)
    expect(title).toHaveValue('Latest edit')
    expect(location.pathname).toBe(`/projects/${record.id}`)
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('lets only the newest repeated history navigation finish and reopens the recovered edit on Forward', async () => {
    const title = await openEditor()
    const flush = vi.spyOn(BrowserDraft.prototype, 'flush')
    deferLocks = true
    fireEvent.change(title, { target: { value: 'Latest edit' } })
    await traverse(-1)
    await waitFor(() => expect(location.pathname).toBe(`/projects/${record.id}`))
    await traverse(-1)
    expect(flush).toHaveBeenCalledTimes(2)
    expect(pendingLocks).toHaveLength(2)
    await act(async () => { pendingLocks[0].save() })
    expect(screen.getByLabelText('Level title')).toBe(title)
    await act(async () => { pendingLocks[1].save() })
    await screen.findByRole('heading', { name: 'My stages' })
    expect(location.pathname).toBe('/projects')
    await traverse(1)
    expect(await screen.findByLabelText('Level title')).toHaveValue('Latest edit')
    expect(location.pathname).toBe(`/projects/${record.id}`)
  })

  it('honours explicit leave after a failed recovery without bypassing the next editor leave guard', async () => {
    Object.defineProperty(navigator, 'locks', { configurable: true, value: undefined })
    const title = await openEditor()
    fireEvent.change(title, { target: { value: 'Unrecoverable edit' } })
    fireEvent.click(screen.getByRole('button', { name: '← My stages' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Leave without saving browser recovery' }))
    await screen.findByRole('heading', { name: 'My stages' })
    expect(location.pathname).toBe('/projects')
    fireEvent.click(screen.getByRole('button', { name: 'Open saved map' }))
    const reopened = await screen.findByLabelText('Level title')
    expect(reopened).toHaveValue('Saved map')
    fireEvent.change(reopened, { target: { value: 'Another unsafe edit' } })
    await traverse(-1)
    await screen.findByText(/latest changes could not be saved to browser recovery/)
    await waitFor(() => expect(location.pathname).toBe(`/projects/${record.id}`))
    expect(screen.getByLabelText('Level title')).toBe(reopened)
    expect(reopened).toHaveValue('Another unsafe edit')
  })

  it('keeps the same editor and pending edits across query/hash-only navigation', async () => {
    const { router } = renderApp()
    fireEvent.click(await screen.findByRole('button', { name: 'Open saved map' }))
    const title = await screen.findByLabelText('Level title')
    fireEvent.change(title, { target: { value: 'Retained in this editor' } })
    await act(async () => { await router.navigate(`/projects/${record.id}#local-section`) })
    expect(screen.getByLabelText('Level title')).toBe(title)
    expect(title).toHaveValue('Retained in this editor')
    await act(async () => { await router.navigate(`/projects/${record.id}?unused=1`) })
    expect(screen.getByLabelText('Level title')).toBe(title)
    expect(title).toHaveValue('Retained in this editor')
  })

  it('replaces the current project history entry when reloading a conflicting database revision', async () => {
    new RecoveryStore(localStorage, account.id, record.id).save(blankSheet('Old recovery'), 0)
    await openEditor()
    fireEvent.click(screen.getByRole('button', { name: 'Reload database version' }))
    fireEvent.click(screen.getByRole('button', { name: 'Discard changes and reload' }))
    await screen.findByRole('heading', { name: 'Editing Saved map' })
    await traverse(-1)
    await screen.findByRole('heading', { name: 'My stages' })
    expect(location.pathname).toBe('/projects')
  })
})
