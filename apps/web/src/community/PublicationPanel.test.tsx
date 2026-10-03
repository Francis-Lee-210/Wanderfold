import { render } from '../test/router'
import { act, cleanup, fireEvent, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { AuthorProfile, ManagedPublication, Submission } from '@journalocracy/contracts'
import { RequestError } from '../projects/api'
import { CommunityApi } from './api'
import { PublicationPanel } from './PublicationPanel'

const owner = 'author-session'; const draftId = '8eebeb3a-1b30-400e-8626-748884bd69ed'
const author: AuthorProfile = { id: '792d3b52-dea7-403b-bb87-3e79166cefe1', displayName: 'Paper author', bio: '', revision: 1 }
const publication: ManagedPublication = { id: '9aff22d3-15d7-4418-8c33-7f4c85122ce1', draftId, revision: 1, currentVersionId: null, hiddenAt: null, blockedAt: null, blockedReason: null, author: { id: author.id, displayName: author.displayName, bio: author.bio } }
const submission: Submission = { id: '63c7784c-b0bc-4f9a-bdb1-c6cedc84b78c', number: 1, description: 'An original description.', difficulty: 'gentle', sources: [], status: 'pending', createdAt: '2026-09-09T00:00:00.000Z', reviewedAt: null, reviewReason: null, snapshot: { id: 'feea8265-6788-4a91-9015-aa35fe5dab23', title: 'Original map', contentHash: 'a'.repeat(64), schemaVersion: 2, rulesVersion: 'swaybound-1', assetPackId: 'paper-theatre-v1', draftRevision: 1 } }
const sync = { kind: 'ready' as const, text: 'Saved', dirty: false, revision: 1 }
beforeEach(() => {
  sessionStorage.clear()
  vi.spyOn(CommunityApi.prototype, 'profile').mockResolvedValue(author)
  vi.spyOn(CommunityApi.prototype, 'forDraft').mockResolvedValue(null)
  vi.spyOn(CommunityApi.prototype, 'history').mockResolvedValue({ publication, items: [submission], nextCursor: null })
})
afterEach(() => { cleanup(); vi.restoreAllMocks(); sessionStorage.clear() })

describe('author publication controls', () => {
  it('shows the author profile as the current prerequisite and continues to the saved revision form', async () => {
    vi.mocked(CommunityApi.prototype.profile).mockResolvedValue(null)
    const saveProfile = vi.spyOn(CommunityApi.prototype, 'saveProfile').mockResolvedValue(author)
    const submit = vi.spyOn(CommunityApi.prototype, 'submit')
    render(<PublicationPanel owner={owner} draftId={draftId} sync={sync} onClose={() => {}} />)
    expect(await screen.findByRole('region', { name: 'Author profile prerequisite' })).toHaveTextContent('Current step: Author profile')
    expect(screen.getByText('Next: add a stage description and submit a saved revision for review.')).toBeInTheDocument()
    expect(screen.queryByLabelText('Stage description')).not.toBeInTheDocument()
    fireEvent.change(screen.getByLabelText('Public display name'), { target: { value: author.displayName } })
    fireEvent.change(screen.getByLabelText('About your stages'), { target: { value: 'Folded adventures' } })
    fireEvent.click(screen.getByRole('button', { name: 'Save author profile' }))
    expect(await screen.findByLabelText('Stage description')).toBeInTheDocument()
    expect(screen.queryByRole('region', { name: 'Author profile prerequisite' })).not.toBeInTheDocument()
    expect(saveProfile).toHaveBeenCalledWith(0, author.displayName, 'Folded adventures')
    expect(submit).not.toHaveBeenCalled()
  })
  it('distinguishes the fixed submission from the current Approved Version in history', async () => {
    vi.mocked(CommunityApi.prototype.forDraft).mockResolvedValue({ ...publication, currentVersionId: submission.id })
    vi.mocked(CommunityApi.prototype.history).mockResolvedValue({ publication: { ...publication, currentVersionId: submission.id }, items: [{ ...submission, status: 'approved' }], nextCursor: null })
    render(<PublicationPanel owner={owner} draftId={draftId} sync={{ ...sync, revision: 2 }} onClose={() => {}} />)
    expect(await screen.findByText('Current Approved Version · fixed public content')).toBeInTheDocument()
    expect(screen.getByText(/Working Draft · saved revision 2/)).toBeInTheDocument()
    expect(screen.getByText(/Later Working Draft edits do not change it/)).toBeInTheDocument()
  })
  it('shows failed browser recovery without hiding saved publication history', async () => {
    vi.mocked(CommunityApi.prototype.forDraft).mockResolvedValue(publication)
    render(<PublicationPanel owner={owner} draftId={draftId} sync={{ ...sync, dirty: true }} recoveryFailed onClose={() => {}} />)
    expect(screen.getByRole('alert')).toHaveTextContent('Local recovery failed')
    expect(await screen.findByText('An original description.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Submit saved revision 1' })).toBeDisabled()
  })
  it('does not submit unsaved edits even if the form is submitted directly', async () => {
    const send = vi.spyOn(CommunityApi.prototype, 'submit')
    render(<PublicationPanel owner={owner} draftId={draftId} sync={{ ...sync, dirty: true }} onClose={() => {}} />)
    fireEvent.change(await screen.findByLabelText('Stage description'), { target: { value: submission.description } })
    const button = screen.getByRole('button', { name: 'Submit saved revision 1' })
    expect(button).toBeDisabled()
    fireEvent.submit(button.closest('form')!)
    expect(send).not.toHaveBeenCalled()
    expect(screen.getByText(/Working Draft · saved revision 1/)).toBeInTheDocument()
    expect(screen.getByText(/Unsaved edits are in the editor/)).toBeInTheDocument()
  })
  it('retains the exact uncertain request through remount and newer edits, then disables duplicate pending submissions', async () => {
    const send = vi.spyOn(CommunityApi.prototype, 'submit').mockRejectedValueOnce(new RequestError(0, 'CONNECTION_FAILED', 'Connection interrupted.')).mockResolvedValue({ publication, submission })
    const first = render(<PublicationPanel owner={owner} draftId={draftId} sync={sync} onClose={() => {}} />)
    fireEvent.change(await screen.findByLabelText('Stage description'), { target: { value: submission.description } })
    fireEvent.click(screen.getByRole('button', { name: 'Submit saved revision 1' }))
    await screen.findByRole('alert'); expect(screen.getByLabelText('Stage description')).toBeDisabled()
    const original = send.mock.calls[0][1]; expect(original.expectedRevision).toBe(1)
    first.unmount()
    render(<PublicationPanel owner={owner} draftId={draftId} sync={{ ...sync, revision: 2, dirty: true }} recoveryConflict onClose={() => {}} />)
    const retry = await screen.findByRole('button', { name: 'Retry submission · revision 1' })
    await waitFor(() => expect(retry).not.toBeDisabled())
    fireEvent.click(retry)
    await screen.findByText('Submission version 1 is pending. It contains fixed saved revision 1; later Working Draft edits cannot change it.')
    expect(send.mock.calls[1][1]).toEqual(original)
    expect(screen.getByRole('button', { name: 'Submit saved revision 2' })).toBeDisabled()
    expect(sessionStorage.getItem(`swaybound.publication-attempt.v1:${owner}:${draftId}`)).toBeNull()
  })
  it('waits for existing version history and only enables a fresh submission after withdrawal is acknowledged', async () => {
    vi.mocked(CommunityApi.prototype.forDraft).mockResolvedValue(publication)
    const history = vi.mocked(CommunityApi.prototype.history)
    const withdraw = vi.spyOn(CommunityApi.prototype, 'withdraw').mockResolvedValue({ publication, submission: { ...submission, status: 'withdrawn', reviewedAt: '2026-09-09T01:00:00.000Z' } })
    render(<PublicationPanel owner={owner} draftId={draftId} sync={sync} onClose={() => {}} />)
    fireEvent.change(await screen.findByLabelText('Stage description'), { target: { value: 'A revised proposal.' } })
    await screen.findByText('A version is awaiting review. Withdraw it below before submitting another version.')
    expect(screen.getByRole('button', { name: 'Submit saved revision 1' })).toBeDisabled()
    history.mockResolvedValue({ publication, items: [{ ...submission, status: 'withdrawn', reviewedAt: '2026-09-09T01:00:00.000Z' }], nextCursor: null })
    fireEvent.click(screen.getByRole('button', { name: 'Withdraw submission' }))
    await waitFor(() => expect(screen.getByRole('button', { name: 'Submit saved revision 1' })).not.toBeDisabled())
    expect(withdraw).toHaveBeenCalledWith(submission.id)
  })
  it('keeps keyboard focus inside the dialog and restores it on close', async () => {
    const outside = document.createElement('button'); document.body.append(outside); outside.focus()
    const close = vi.fn(); const view = render(<PublicationPanel owner={owner} draftId={draftId} sync={sync} onClose={close} />)
    await screen.findByLabelText('Stage description')
    const first = screen.getByRole('button', { name: 'Close Publish your stage' })
    act(() => first.focus())
    fireEvent.keyDown(first, { key: 'Tab', shiftKey: true })
    expect(document.activeElement).toBe(screen.getByRole('link', { name: 'Author profile and publications ↗' }))
    fireEvent.keyDown(document.activeElement!, { key: 'Tab' })
    expect(document.activeElement).toBe(first)
    fireEvent.keyDown(first, { key: 'Escape' }); expect(close).toHaveBeenCalledOnce()
    view.unmount(); expect(document.activeElement).toBe(outside); outside.remove()
  })
})
