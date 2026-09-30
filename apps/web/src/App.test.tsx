import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import App from './App'
import { ACCESS_CHANGED_EVENT, localApi } from './projects/api'
import type { Account, ServerDraft } from './projects/api'
import { blankSheet } from './editor/view/browser-draft'
import { RecoveryStore } from './editor/core/recovery'

const alice: Account = { id: 'alice', name: 'Alice', email: 'alice@swaybound.test', emailVerified: true, role: 'author' }
const bob: Account = { ...alice, id: 'bob', name: 'Bob', email: 'bob@swaybound.test' }
const fixture = { id: '7505b2d1-c9a8-4c46-9c7a-6e93d19d8281', document: blankSheet('Alice map'), title: 'Alice map', schemaVersion: 2, revision: 1, contentHash: '0'.repeat(64), archivedAt: null, createdAt: '2026-09-08T00:00:00Z', updatedAt: '2026-09-08T00:00:00Z' } satisfies ServerDraft
let lateOpen: (() => void) | null = null
vi.mock('./projects/ProjectLibrary', () => ({ ProjectLibrary: ({ account, onOpen }: { account: Account; onOpen: (record: ServerDraft) => void }) => <main><h1>{account.name} collection</h1><button onClick={() => { onOpen(fixture); lateOpen = () => onOpen(fixture) }}>Open fixture</button></main> }))
vi.mock('./projects/ProjectEditor', () => ({ ProjectEditor: ({ record }: { record: ServerDraft }) => <main><h1>Editing {record.title}</h1></main> }))
afterEach(() => { cleanup(); localStorage.clear(); vi.restoreAllMocks(); vi.unstubAllGlobals(); lateOpen = null; history.replaceState(null, '', '/') })
describe('Workshop account lifetime', () => {
  it('keeps signed-out authoring behind account access without seeding a browser editor', async () => {
    history.replaceState(null, '', '/?local=1')
    vi.spyOn(localApi, 'me').mockResolvedValue(null)
    render(<App />)
    await screen.findByRole('heading', { name: 'Welcome back.' })
    expect(screen.queryByRole('button', { name: /sketchbook/i })).not.toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: /^Editing / })).not.toBeInTheDocument()
    expect(screen.queryByRole('region', { name: 'Previous browser draft' })).not.toBeInTheDocument()
    expect(localStorage.length).toBe(0)
  })
  it('offers a read-only export of existing browser work while signed out', async () => {
    new RecoveryStore(localStorage, 'local', 'workshop').save(blankSheet('Unowned old work'), null)
    const original = localStorage.getItem('swaybound:recovery:local:workshop:0')
    vi.spyOn(localApi, 'me').mockResolvedValue(null)
    render(<App />)
    expect(await screen.findByRole('button', { name: 'Export previous draft JSON' })).toBeEnabled()
    expect(screen.queryByRole('button', { name: 'Import into this account' })).not.toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: /^Editing / })).not.toBeInTheDocument()
    expect(localStorage.getItem('swaybound:recovery:local:workshop:0')).toBe(original)
  })
  it('keeps public browsing and account navigation available at narrow viewport widths', async () => {
    vi.stubGlobal('innerWidth', 360)
    history.replaceState(null, '', '/community')
    vi.spyOn(localApi, 'me').mockResolvedValue(null)
    vi.spyOn(localApi, 'request').mockResolvedValue({ items: [], nextCursor: null })
    render(<App />)
    expect(screen.getByRole('link', { name: 'Published stages' })).toHaveAttribute('href', '/community')
    expect(screen.getByRole('link', { name: 'Workshop account' })).toHaveAttribute('href', '/')
    await screen.findByRole('heading', { name: 'No stages here yet.' })
  })
  it('clears account A views on a verified session switch and ignores account A callbacks after the switch', async () => {
    const me = vi.spyOn(localApi, 'me').mockResolvedValue(alice)
    render(<App />)
    await screen.findByRole('heading', { name: 'Alice collection' })
    fireEvent.click(screen.getByRole('button', { name: 'Open fixture' }))
    expect(screen.getByRole('heading', { name: 'Editing Alice map' })).toBeInTheDocument()
    me.mockResolvedValue(bob); fireEvent.focus(window)
    await screen.findByRole('heading', { name: 'Bob collection' })
    await act(async () => { lateOpen?.() })
    expect(screen.queryByRole('heading', { name: 'Editing Alice map' })).not.toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Bob collection' })).toBeInTheDocument()
  })
  it('ignores an older session refresh when a newer refresh has already completed', async () => {
    let resolve!: (account: Account | null) => void
    vi.spyOn(localApi, 'me').mockImplementationOnce(() => new Promise(yes => { resolve = yes })).mockResolvedValue(bob)
    render(<App />); fireEvent.focus(window)
    await screen.findByRole('heading', { name: 'Bob collection' })
    await act(async () => { resolve(alice) })
    expect(screen.queryByRole('heading', { name: 'Alice collection' })).not.toBeInTheDocument()
  })
  it('opens a reset link even with an existing session and removes the token from the address bar', async () => {
    history.replaceState(null, '', '/reset-password?token=fixture-token')
    vi.spyOn(localApi, 'me').mockResolvedValue(alice)
    render(<App />)
    await screen.findByRole('heading', { name: 'A fresh beginning.' })
    await waitFor(() => expect(location.search).toBe(''))
    expect(screen.getByLabelText('Confirm new password')).toBeInTheDocument()
  })
  it('keeps the same account editor mounted during a temporary session-check failure and recovery', async () => {
    const me = vi.spyOn(localApi, 'me').mockResolvedValue(alice)
    render(<App />)
    await screen.findByRole('heading', { name: 'Alice collection' })
    fireEvent.click(screen.getByRole('button', { name: 'Open fixture' }))
    me.mockRejectedValueOnce(new Error('offline'))
    await act(async () => { window.dispatchEvent(new Event('focus')) })
    await screen.findByRole('alert')
    expect(screen.getByRole('heading', { name: 'Editing Alice map' })).toBeInTheDocument()
    me.mockResolvedValue(alice)
    await act(async () => { window.dispatchEvent(new Event('focus')) })
    expect(screen.getByRole('heading', { name: 'Editing Alice map' })).toBeInTheDocument()
  })
  it('removes the private collection after a protected request discovers an expired session', async () => {
    const me = vi.spyOn(localApi, 'me').mockResolvedValue(alice)
    render(<App />)
    await screen.findByRole('heading', { name: 'Alice collection' })
    me.mockResolvedValue(null)
    act(() => { window.dispatchEvent(new Event(ACCESS_CHANGED_EVENT)) })
    await screen.findByRole('heading', { name: 'Welcome back.' })
    expect(screen.queryByRole('heading', { name: 'Alice collection' })).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Browse published stages/ })).toHaveAttribute('href', '/community')
  })
  it('does not treat a forged verified query parameter as server verification', async () => {
    history.replaceState(null, '', '/?verified=1')
    vi.spyOn(localApi, 'me').mockResolvedValue(null)
    render(<App />)
    expect(await screen.findByText(/Sign in to let the server confirm/)).toBeInTheDocument()
    expect(screen.queryByText(/email is verified/i)).not.toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Welcome back.' })).toBeInTheDocument()
  })
  it('refreshes a changed administrator role without waiting for a focus event', async () => {
    const admin = { ...alice, role: 'admin' as const }
    const me = vi.spyOn(localApi, 'me').mockResolvedValue(admin)
    render(<App />)
    await screen.findByRole('heading', { name: 'Alice collection' })
    me.mockResolvedValue(alice)
    act(() => { window.dispatchEvent(new Event(ACCESS_CHANGED_EVENT)) })
    await waitFor(() => expect(me).toHaveBeenCalledTimes(2))
    expect(screen.getByRole('heading', { name: 'Alice collection' })).toBeInTheDocument()
  })
})
