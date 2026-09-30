import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { PlaytestPanel } from './PlaytestPanel'
import { AccessVault } from './access-vault'
import { access, detail, draftId, session } from './test-fixtures'
import type { SyncState } from '../projects/remote-draft'

const sync: SyncState = { kind: 'ready', dirty: false, revision: 2, text: 'Saved' }
beforeEach(() => { sessionStorage.clear(); vi.spyOn(Date, 'now').mockReturnValue(Date.parse('2026-09-08T01:00:00.000Z')) })
afterEach(() => { cleanup(); vi.restoreAllMocks(); vi.unstubAllGlobals() })
function transport(initiallyCreated = true) {
  let created = initiallyCreated; let revoked = false
  const fetcher = vi.fn<typeof fetch>(async (url, options) => {
    const path = String(url)
    const current = revoked ? { ...session, state: 'revoked', revokedAt: '2026-09-08T01:00:00.000Z' } : session
    if (path.endsWith('/revoke')) { revoked = true; return Response.json({ session: { ...current, state: 'revoked', revokedAt: '2026-09-08T01:00:00.000Z' } }) }
    if (path.endsWith('/api/v1/playtest-sessions') && options?.method === 'POST') { created = true; return Response.json({ created: true, session, access }, { status: 201 }) }
    if (path.includes(`/drafts/${draftId}/playtest-sessions`)) return Response.json({ sessions: created ? [current] : [], nextCursor: null })
    return Response.json({ ...detail, session: current })
  })
  vi.stubGlobal('fetch', fetcher)
  return fetcher
}
it('blocks new playtests with unsaved edits and creates a QR/PIN only for the saved revision', async () => {
  const fetcher = transport(false)
  const view = render(<PlaytestPanel owner="alice" draftId={draftId} sync={{ ...sync, dirty: true }} onClose={() => {}} />)
  await screen.findByText('Your next rehearsal starts here.')
  expect(screen.getByRole('button', { name: 'Create playtest' })).toBeDisabled()
  view.rerender(<PlaytestPanel owner="alice" draftId={draftId} sync={sync} onClose={() => {}} />)
  fireEvent.click(screen.getByRole('button', { name: 'Create playtest' }))
  expect(await screen.findByLabelText('Playtest PIN')).toHaveTextContent('001234')
  expect(screen.getByRole('img', { name: 'Playtest QR code' })).toBeInTheDocument()
  const create = fetcher.mock.calls.find(([url, options]) => String(url).endsWith('/api/v1/playtest-sessions') && options?.method === 'POST')
  expect(JSON.parse(String(create?.[1]?.body))).toMatchObject({ draftId, expectedRevision: 2 })
  expect(create?.[1]?.headers).toMatchObject({ 'X-Swaybound-Account': 'alice' })
})
it('shows the fixed version and input provenance, restores tab access, and removes it on revocation', async () => {
  transport(); new AccessVault('alice', draftId).store(session, access)
  render(<PlaytestPanel owner="alice" draftId={draftId} sync={{ ...sync, revision: 3 }} onClose={() => {}} />)
  expect(await screen.findByLabelText('Playtest PIN')).toHaveTextContent(access.pin)
  expect(screen.getByText(/A newer saved draft exists/)).toBeInTheDocument()
  expect(screen.getByText(/Working Draft · saved revision 3/)).toBeInTheDocument()
  expect(screen.getByText(/Tested saved revision 2/)).toBeInTheDocument()
  expect(screen.getByRole('heading', { name: 'Results for revision 2' })).toBeInTheDocument()
  expect(screen.getByText(/do not prove physical sensor use or prevent cheating/)).toBeInTheDocument()
  expect(screen.getByText('Client-reported pass')).toBeInTheDocument()
  expect(screen.getByText('16.8 s')).toBeInTheDocument()
  expect(screen.getByText(/equivalent/)).toBeInTheDocument()
  await waitFor(() => expect(screen.getByRole('button', { name: 'Revoke this playtest' })).toBeEnabled())
  fireEvent.click(screen.getByRole('button', { name: 'Revoke this playtest' }))
  await screen.findByText('This playtest is revoked.')
  expect(screen.queryByLabelText('Playtest PIN')).not.toBeInTheDocument()
  expect(screen.getByText('Client-reported pass')).toBeInTheDocument()
})
it('shows failed browser recovery while keeping saved playtest history available', async () => {
  transport()
  render(<PlaytestPanel owner="alice" draftId={draftId} sync={{ ...sync, dirty: true }} recoveryFailed onClose={() => {}} />)
  expect(await screen.findByRole('alert')).toHaveTextContent('Local recovery failed')
  expect(screen.getByRole('heading', { name: 'Results for revision 2' })).toBeInTheDocument()
  expect(screen.getByRole('button', { name: 'Create replacement' })).toBeDisabled()
})
it('blocks a new snapshot after a cross-tab recovery conflict', async () => {
  transport(false)
  render(<PlaytestPanel owner="alice" draftId={draftId} sync={sync} recoveryConflict onClose={() => {}} />)
  expect(await screen.findByRole('alert')).toHaveTextContent('Another tab changed')
  expect(screen.getByRole('button', { name: 'Create playtest' })).toBeDisabled()
})
it('requires an explicit replacement decision and keeps keyboard focus inside the panel', async () => {
  const fetcher = transport(); const close = vi.fn()
  const previousOverflow = document.body.style.overflow
  const view = render(<PlaytestPanel owner="alice" draftId={draftId} sync={sync} onClose={close} />)
  expect(document.body.style.overflow).toBe('hidden')
  const create = await screen.findByRole('button', { name: 'Create replacement' })
  await waitFor(() => expect(create).toBeEnabled())
  fireEvent.click(create)
  expect(screen.getByRole('button', { name: 'Replace current playtest' })).toBeInTheDocument()
  expect(fetcher.mock.calls.filter(([, options]) => options?.method === 'POST')).toHaveLength(0)
  const closeButton = screen.getByRole('button', { name: 'Close playtest' }); closeButton.focus()
  fireEvent.keyDown(closeButton, { key: 'Tab', shiftKey: true })
  expect(document.activeElement).not.toBe(closeButton)
  fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' }); expect(close).toHaveBeenCalledTimes(1)
  view.unmount(); expect(document.body.style.overflow).toBe(previousOverflow)
})
