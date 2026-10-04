import { selectPaperOption } from '../test/paper-select'
import { cleanup, fireEvent, render as renderView, screen, waitFor } from '@testing-library/react'
import { createMemoryRouter, Link, RouterProvider } from 'react-router'
import { afterEach, expect, it, vi } from 'vitest'
import { render } from '../test/router'
import { LocalApi } from '../projects/api'
import { CommunityApi } from './api'
import type { ReviewWriteReceipt } from './api'
import { MapFeedbackPanel } from './CommunityFeedback'
import { CommunityLeaveGuard } from './leave-guard'

const publicationId = '9aff22d3-15d7-4418-8c33-7f4c85122ce1'
const versionId = '63c7784c-b0bc-4f9a-bdb1-c6cedc84b78c'
const reviewId = 'feea8265-6788-4a91-9015-aa35fe5dab23'
const account = { id: 'alice', name: 'Alice', email: null, emailVerified: false, role: 'author' as const }
const savedReview = { id: reviewId, rating: 4, body: 'The saved player review.', revision: 1, deleted: false, hidden: false }
const publicPage = { publicationId, version: 1, current: true, averageRating: 4, reviewCount: 1, items: [], nextCursor: null }
const feedback = { publicationId, currentVersionId: versionId, voteCount: 0, voted: false, averageRating: 4, reviewCount: 1, canVote: true, canReview: true }

function fixture() {
  const read = vi.fn<() => Promise<Awaited<ReturnType<CommunityApi['playerReviews']>>>>(async () => ({ ...publicPage, canReview: true, myReview: savedReview }))
  const publicRead = vi.fn(async () => publicPage)
  const write = vi.fn<(method: string, body: Record<string, unknown>) => Promise<ReviewWriteReceipt>>(async () => ({ publicationId, version: 1, averageRating: 4, reviewCount: 1, myReview: savedReview }))
  const rejectedWrite = vi.fn<() => Response | undefined>(() => undefined)
  const transport = vi.fn<typeof fetch>(async (input, options) => {
    const path = new URL(String(input)).pathname
    if (path.endsWith('/my-review')) {
      if (options?.method === 'GET') return new Response(JSON.stringify(await read()))
      const rejected = rejectedWrite()
      return rejected ?? new Response(JSON.stringify(await write(options?.method ?? '', JSON.parse(String(options?.body)))))
    }
    if (path.endsWith('/player-reviews')) return new Response(JSON.stringify(await publicRead()))
    return new Response(JSON.stringify(feedback))
  })
  const publicApi = new CommunityApi(new LocalApi(transport))
  const accountApi = new CommunityApi(new LocalApi(transport).forAccount(account.id))
  const props = { publicationId, versionNumber: 1, publicApi, accountApi, account, sessionValid: true }
  return { read, publicRead, write, rejectedWrite, transport, props }
}

afterEach(() => { cleanup(); history.replaceState(null, '', '/') })

it('retains a player review draft while same-account access is temporarily unconfirmed', async () => {
  const value = fixture()
  const view = render(<MapFeedbackPanel {...value.props} />)
  fireEvent.change(await screen.findByLabelText('Review', { exact: true }), { target: { value: 'My unsaved review after reconnecting.' } })
  selectPaperOption(screen.getByLabelText('Rating'), '2')
  view.rerender(<MapFeedbackPanel {...value.props} accountApi={null} sessionValid={false} />)
  await waitFor(() => expect(value.publicRead).toHaveBeenCalled())
  expect(screen.queryByRole('textbox', { name: 'Review' })).not.toBeInTheDocument()
  view.rerender(<MapFeedbackPanel {...value.props} />)
  await waitFor(() => expect(screen.getByRole('button', { name: 'Update review' })).toBeEnabled())
  expect(screen.getByLabelText('Review', { exact: true })).toHaveValue('My unsaved review after reconnecting.')
  expect(screen.getByLabelText('Rating')).toHaveValue('2')
})

it('accepts a saved review receipt before a failed refresh and uses its revision for the next edit', async () => {
  const value = fixture()
  render(<MapFeedbackPanel {...value.props} />)
  fireEvent.change(await screen.findByLabelText('Review', { exact: true }), { target: { value: 'My acknowledged player review.' } })
  value.write.mockResolvedValueOnce({ publicationId, version: 1, averageRating: 4, reviewCount: 1, myReview: { ...savedReview, body: 'My acknowledged player review.', revision: 2 } })
  value.read.mockRejectedValueOnce(new Error('Refresh connection failed.'))
  fireEvent.click(screen.getByRole('button', { name: 'Update review' }))
  await screen.findByText('Your player review has been saved.')
  value.read.mockResolvedValueOnce({ ...publicPage, canReview: true, myReview: { ...savedReview, body: 'My acknowledged player review.', revision: 2 } })
  fireEvent.click(await screen.findByRole('button', { name: 'Refresh player feedback' }))
  await waitFor(() => expect(screen.queryByRole('alert')).not.toBeInTheDocument())
  expect(value.write).toHaveBeenCalledOnce()
  fireEvent.change(screen.getByLabelText('Review', { exact: true }), { target: { value: 'My next player review edit.' } })
  value.write.mockResolvedValueOnce({ publicationId, version: 1, averageRating: 4, reviewCount: 1, myReview: { ...savedReview, body: 'My next player review edit.', revision: 3 } })
  value.read.mockResolvedValue({ ...publicPage, canReview: true, myReview: { ...savedReview, body: 'My next player review edit.', revision: 3 } })
  fireEvent.click(screen.getByRole('button', { name: 'Update review' }))
  await screen.findByText('Your player review has been saved.')
  expect(value.write).toHaveBeenLastCalledWith('PUT', { expectedRevision: 2, rating: 4, body: 'My next player review edit.' })
})

it('accepts review removal before a failed refresh and republishes using the acknowledged revision', async () => {
  const value = fixture()
  render(<MapFeedbackPanel {...value.props} />)
  await screen.findByLabelText('Review', { exact: true })
  value.write.mockResolvedValueOnce({ publicationId, version: 1, averageRating: null, reviewCount: 0, myReview: { ...savedReview, revision: 2, deleted: true } })
  value.read.mockRejectedValueOnce(new Error('Refresh failed after deletion.'))
  fireEvent.click(screen.getByRole('button', { name: 'Remove review' }))
  await screen.findByText('Your player review has been removed.')
  await screen.findByRole('button', { name: 'Refresh player feedback' })
  expect(screen.getByRole('button', { name: 'Publish review' })).toBeEnabled()
  expect(screen.queryByRole('button', { name: 'Remove review' })).not.toBeInTheDocument()
  value.write.mockResolvedValueOnce({ publicationId, version: 1, averageRating: 4, reviewCount: 1, myReview: { ...savedReview, revision: 3 } })
  value.read.mockResolvedValue({ ...publicPage, canReview: true, myReview: { ...savedReview, revision: 3 } })
  fireEvent.click(screen.getByRole('button', { name: 'Publish review' }))
  await screen.findByText('Your player review has been saved.')
  expect(value.write).toHaveBeenLastCalledWith('PUT', { expectedRevision: 2, rating: 4, body: savedReview.body })
})

it('reloads a conflicting saved review without replacing the edit and honors a moderator-hidden review', async () => {
  const value = fixture()
  render(<MapFeedbackPanel {...value.props} />)
  fireEvent.change(await screen.findByLabelText('Review', { exact: true }), { target: { value: 'My retained conflict edit.' } })
  selectPaperOption(screen.getByLabelText('Rating'), '2')
  value.rejectedWrite.mockReturnValueOnce(new Response(JSON.stringify({ code: 'REVIEW_CONFLICT', message: 'This review changed. Reload before editing.' }), { status: 409 }))
  fireEvent.click(screen.getByRole('button', { name: 'Update review' }))
  await screen.findByText('This review changed. Reload before editing.')
  value.read.mockResolvedValueOnce({ ...publicPage, canReview: true, myReview: { ...savedReview, body: 'Another tab saved this review.', rating: 3, revision: 2 } })
  fireEvent.click(screen.getByRole('button', { name: 'Reload saved review' }))
  await screen.findByText('Saved player review reloaded. Your edit is retained.')
  expect(screen.getByLabelText('Review', { exact: true })).toHaveValue('My retained conflict edit.')
  expect(screen.getByLabelText('Rating')).toHaveValue('2')
  value.rejectedWrite.mockReturnValueOnce(new Response(JSON.stringify({ message: 'A moderator changed this review.' }), { status: 409 }))
  fireEvent.click(screen.getByRole('button', { name: 'Update review' }))
  await screen.findByText('A moderator changed this review.')
  const attempt = value.transport.mock.calls.filter(([, options]) => options?.method === 'PUT').at(-1)
  expect(JSON.parse(String(attempt?.[1]?.body))).toEqual({ expectedRevision: 2, rating: 2, body: 'My retained conflict edit.' })
  value.read.mockResolvedValueOnce({ ...publicPage, canReview: false, myReview: { ...savedReview, revision: 3, hidden: true } })
  fireEvent.click(screen.getByRole('button', { name: 'Reload saved review' }))
  await screen.findByText('A moderator hid your review. Contact the moderation team if you need help.')
  expect(screen.queryByRole('textbox', { name: 'Review' })).not.toBeInTheDocument()
})

it('protects an unsaved review through the Community guard and clears the reminder after a saved receipt', async () => {
  const value = fixture()
  const router = createMemoryRouter([
    { path: '/community/stages/:id/versions/:number', element: <CommunityLeaveGuard><MapFeedbackPanel {...value.props} /><Link to="/community/forum">Open forum</Link></CommunityLeaveGuard> },
    { path: '/community/forum', element: <h1>Community forum</h1> },
  ], { initialEntries: [`/community/stages/${publicationId}/versions/1`] })
  renderView(<RouterProvider router={router} />)
  fireEvent.change(await screen.findByLabelText('Review', { exact: true }), { target: { value: 'My protected review draft.' } })
  const unsavedUnload = new Event('beforeunload', { cancelable: true })
  window.dispatchEvent(unsavedUnload)
  expect(unsavedUnload.defaultPrevented).toBe(true)
  fireEvent.click(screen.getByRole('link', { name: 'Open forum' }))
  await screen.findByRole('dialog', { name: 'Discard unsaved changes?' })
  fireEvent.click(screen.getByRole('button', { name: 'Keep editing' }))
  expect(screen.getByLabelText('Review', { exact: true })).toHaveValue('My protected review draft.')
  value.write.mockResolvedValueOnce({ publicationId, version: 1, averageRating: 4, reviewCount: 1, myReview: { ...savedReview, body: 'My protected review draft.', revision: 2 } })
  value.read.mockRejectedValueOnce(new Error('The receipt was saved, but the refresh failed.'))
  fireEvent.click(screen.getByRole('button', { name: 'Update review' }))
  await screen.findByText('Your player review has been saved.')
  const savedUnload = new Event('beforeunload', { cancelable: true })
  window.dispatchEvent(savedUnload)
  expect(savedUnload.defaultPrevented).toBe(false)
  fireEvent.click(screen.getByRole('link', { name: 'Open forum' }))
  await screen.findByRole('heading', { name: 'Community forum' })
})
