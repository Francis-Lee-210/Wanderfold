import { act, cleanup, fireEvent, screen, waitFor } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { render } from '../test/router'
import { localApi, LocalApi } from '../projects/api'
import type { Account } from '../projects/api'
import { CommunityApi } from './api'
import type { ForumComment, ForumPost, ReviewWriteReceipt } from './api'
import { CommunityApp } from './CommunityApp'
import { MapFeedbackPanel } from './CommunityFeedback'
import { PostEditorPage, PostPage } from './CommunityForum'

const postId = '9aff22d3-15d7-4418-8c33-7f4c85122ce1'
const otherId = '8eebeb3a-1b30-400e-8626-748884bd69ed'
const versionId = '63c7784c-b0bc-4f9a-bdb1-c6cedc84b78c'
const floorId = 'feea8265-6788-4a91-9015-aa35fe5dab23'
const createdAt = '2026-10-03T00:00:00.000Z'
const alice: Account = { id: 'alice', name: 'Alice', email: null, emailVerified: false, role: 'author' }
const bob: Account = { ...alice, id: 'bob', name: 'Bob' }
const post: ForumPost = { id: postId, title: 'A community discussion', body: 'The saved post.', author: 'Alice', mine: true, linkedMap: null, revision: 1, replyCount: 1, createdAt, updatedAt: createdAt, deleted: false }
const floor: ForumComment = { id: floorId, floorNumber: 1, body: 'The saved floor.', author: 'Alice', mine: true, replyTo: null, revision: 1, createdAt, updatedAt: createdAt, deleted: false, hidden: false }
const feedback = { publicationId: postId, currentVersionId: versionId, voteCount: 2, voted: false, reviewCount: 1, averageRating: 4, canVote: true, canReview: true }
const reviewBase = { publicationId: postId, version: 1, current: true, averageRating: null, reviewCount: 0, items: [], nextCursor: null }
function client() { return new CommunityApi({ request: vi.fn() }) }
function deferred<T>() {
  let resolve!: (value: T) => void
  const promise = new Promise<T>(done => { resolve = done })
  return { promise, resolve }
}
function forumClient(mine = true) {
  const api = client()
  vi.spyOn(api, 'forumPost').mockResolvedValue({ ...post, mine })
  vi.spyOn(api, 'forumComments').mockResolvedValue({ items: [{ ...floor, mine }], nextCursor: null })
  return api
}
afterEach(() => { cleanup(); vi.restoreAllMocks(); history.replaceState(null, '', '/') })

it('renders guest feedback from the strict public response without private review fields', async () => {
  const publicReview = { id: floorId, rating: 4, body: 'A public player review.', author: 'A player', createdAt, updatedAt: createdAt, revision: 1, mine: false }
  const transport = vi.fn<typeof fetch>().mockImplementation(async input => new Response(JSON.stringify(String(input).endsWith('/feedback')
    ? feedback : { ...reviewBase, averageRating: 4, reviewCount: 1, items: [publicReview] })))
  const api = new CommunityApi(new LocalApi(transport))
  render(<MapFeedbackPanel publicationId={postId} versionNumber={1} publicApi={api} accountApi={null} account={null} sessionValid />)
  expect(await screen.findByText('A public player review.')).toBeInTheDocument()
  expect(screen.getByRole('heading', { name: '4.00 / 5 · 1 player reviews' })).toBeInTheDocument()
  expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  expect(screen.getByRole('link', { name: 'Sign in to write a player review ↗' })).toBeInTheDocument()
})

it('retains an uncertain post payload for retry and clears it across accounts, ignoring late completion', async () => {
  const api = client()
  vi.spyOn(api, 'browse').mockResolvedValue({ items: [], nextCursor: null })
  const pending = deferred<{ created: boolean; post: ForumPost }>()
  const create = vi.spyOn(api, 'createForumPost').mockRejectedValueOnce(new Error('Connection interrupted.')).mockImplementationOnce(() => pending.promise)
  const view = render(<PostEditorPage api={api} account={alice} />)
  fireEvent.change(screen.getByLabelText('Post title'), { target: { value: 'Alice private draft' } })
  fireEvent.change(screen.getByLabelText('Post', { exact: true }), { target: { value: 'Draft body retained for an explicit retry.' } })
  fireEvent.click(screen.getByRole('button', { name: 'Publish post' }))
  await screen.findByRole('alert')
  const original = create.mock.calls[0][0]
  fireEvent.click(screen.getByRole('button', { name: 'Retry this post' }))
  expect(create.mock.calls[1][0]).toEqual(original)
  view.rerender(<PostEditorPage api={api} account={bob} />)
  expect(screen.getByLabelText('Post title')).toHaveValue('')
  expect(screen.getByLabelText('Post', { exact: true })).toHaveValue('')
  await act(async () => { pending.resolve({ created: true, post }) })
  expect(screen.queryByRole('heading', { name: 'Your post is live.' })).not.toBeInTheDocument()
  fireEvent.change(screen.getByLabelText('Post title'), { target: { value: 'Bob new post' } })
  fireEvent.change(screen.getByLabelText('Post', { exact: true }), { target: { value: 'Bob own draft.' } })
  expect(screen.getByRole('button', { name: 'Publish post' })).toBeEnabled()
})

it('isolates late post loads and failed edits by the requested post', async () => {
  const api = client()
  const first = deferred<ForumPost>()
  vi.spyOn(api, 'forumPost').mockImplementation(id => id === postId ? first.promise : Promise.resolve({ ...post, id: otherId, title: 'Second post' }))
  const edit = vi.spyOn(api, 'editForumPost').mockRejectedValueOnce(new Error('A conflicting edit requires a reload.')).mockResolvedValue({ ...post, id: otherId, title: 'Retained title' })
  const view = render(<PostEditorPage api={api} account={alice} editId={postId} />)
  expect(screen.getByLabelText('Post title')).toBeDisabled()
  view.rerender(<PostEditorPage api={api} account={alice} editId={otherId} />)
  await waitFor(() => expect(screen.getByLabelText('Post title')).toHaveValue('Second post'))
  fireEvent.change(screen.getByLabelText('Post title'), { target: { value: 'Retained title' } })
  await act(async () => { first.resolve(post) })
  expect(screen.getByLabelText('Post title')).toHaveValue('Retained title')
  fireEvent.click(screen.getByRole('button', { name: 'Save changes' }))
  await screen.findByRole('alert')
  expect(screen.getByLabelText('Post title')).toHaveValue('Retained title')
  fireEvent.click(screen.getByRole('button', { name: 'Save changes' }))
  await screen.findByRole('heading', { name: 'Your post is live.' })
  expect(edit.mock.calls[1]).toEqual(edit.mock.calls[0])
})

it('keeps deleted posts read-only even when their edit URL is opened', async () => {
  const api = client()
  vi.spyOn(api, 'forumPost').mockResolvedValue({ ...post, title: 'Post deleted', body: '', deleted: true })
  const edit = vi.spyOn(api, 'editForumPost')
  render(<PostEditorPage api={api} account={alice} editId={postId} />)
  await screen.findByRole('heading', { name: 'This post cannot be edited.' })
  expect(screen.queryByLabelText('Post title')).not.toBeInTheDocument()
  expect(edit).not.toHaveBeenCalled()
})

it('clears reply and floor-edit drafts across account, post and floor-query changes', async () => {
  history.replaceState(null, '', '/community/forum/posts/' + postId)
  const api = forumClient()
  const publicApi = client()
  const view = render(<PostPage id={postId} api={publicApi} account={alice} accountApi={api} />)
  await screen.findByText('The saved floor.')
  expect(api.forumPost).toHaveBeenCalledWith(postId, true)
  fireEvent.change(screen.getByLabelText('Your comment'), { target: { value: 'Alice reply draft' } })
  fireEvent.click(screen.getByRole('button', { name: 'Edit' }))
  fireEvent.change(screen.getByLabelText('Edit floor #1'), { target: { value: 'Alice floor draft' } })
  view.rerender(<PostPage id={postId} api={publicApi} account={bob} accountApi={api} />)
  await screen.findByText('The saved floor.')
  expect(screen.getByLabelText('Your comment')).toHaveValue('')
  expect(screen.queryByLabelText('Edit floor #1')).not.toBeInTheDocument()
  fireEvent.change(screen.getByLabelText('Your comment'), { target: { value: 'Bob reply draft' } })
  view.rerender(<PostPage id={otherId} api={publicApi} account={bob} accountApi={api} />)
  await screen.findByText('The saved floor.')
  expect(screen.getByLabelText('Your comment')).toHaveValue('')
  fireEvent.change(screen.getByLabelText('Your comment'), { target: { value: 'Reply before query navigation' } })
  await act(async () => { history.pushState(null, '', '?floor=1'); window.dispatchEvent(new PopStateEvent('popstate')) })
  await waitFor(() => expect(screen.getByLabelText('Your comment')).toHaveValue(''))
  expect(api.forumComments).toHaveBeenLastCalledWith(otherId, { aroundFloor: 1, privateView: true })
})

it('retains a failed floor edit for explicit retry with the same revision and text', async () => {
  const api = forumClient()
  const updated = { ...floor, body: 'My retained floor edit.', revision: 2 }
  const edit = vi.spyOn(api, 'editForumComment').mockRejectedValueOnce(new Error('Connection interrupted.')).mockResolvedValue(updated)
  render(<PostPage id={postId} api={client()} account={alice} accountApi={api} />)
  await screen.findByText(floor.body)
  fireEvent.click(screen.getByRole('button', { name: 'Edit' }))
  fireEvent.change(screen.getByLabelText('Edit floor #1'), { target: { value: updated.body } })
  fireEvent.click(screen.getByRole('button', { name: 'Save floor edit' }))
  await screen.findByRole('alert')
  expect(screen.getByLabelText('Edit floor #1')).toHaveValue(updated.body)
  fireEvent.click(screen.getByRole('button', { name: 'Retry floor edit' }))
  await waitFor(() => expect(screen.queryByLabelText('Edit floor #1')).not.toBeInTheDocument())
  expect(screen.getByText(updated.body)).toBeInTheDocument()
  expect(edit.mock.calls).toEqual([[floorId, 1, updated.body], [floorId, 1, updated.body]])
})

it('reloads a conflicted floor revision without replacing the unsaved edit, and honors hidden placeholders', async () => {
  const api = forumClient()
  const edit = vi.spyOn(api, 'editForumComment').mockRejectedValue(new Error('This floor changed. Reload before editing.'))
  render(<PostPage id={postId} api={client()} account={alice} accountApi={api} />)
  await screen.findByText(floor.body)
  fireEvent.click(screen.getByRole('button', { name: 'Edit' }))
  fireEvent.change(screen.getByLabelText('Edit floor #1'), { target: { value: 'My unsaved revision.' } })
  fireEvent.click(screen.getByRole('button', { name: 'Save floor edit' }))
  await screen.findByRole('alert')
  vi.mocked(api.forumComments).mockResolvedValueOnce({ items: [{ ...floor, body: 'Concurrent saved edit.', revision: 2 }], nextCursor: null })
  fireEvent.click(screen.getByRole('button', { name: 'Reload saved floor' }))
  await screen.findByText('Saved floor reloaded. Your edit is retained.')
  expect(screen.getByLabelText('Edit floor #1')).toHaveValue('My unsaved revision.')
  fireEvent.click(screen.getByRole('button', { name: 'Save floor edit' }))
  await screen.findByRole('alert')
  expect(edit).toHaveBeenLastCalledWith(floorId, 2, 'My unsaved revision.')
  vi.mocked(api.forumComments).mockResolvedValueOnce({ items: [{ ...floor, body: '', hidden: true, revision: 2 }], nextCursor: null })
  fireEvent.click(screen.getByRole('button', { name: 'Reload saved floor' }))
  await screen.findByText('This floor was hidden by a moderator. Its number remains in place.')
  expect(screen.queryByLabelText('Edit floor #1')).not.toBeInTheDocument()
  expect(screen.queryByRole('button', { name: 'Edit' })).not.toBeInTheDocument()
})

it('retains an unsaved player review while changing the publication recommendation', async () => {
  const api = client()
  vi.spyOn(api, 'mapFeedback').mockResolvedValue(feedback)
  vi.spyOn(api, 'playerReviews').mockResolvedValue({ ...reviewBase, canReview: true, myReview: null })
  vi.spyOn(api, 'voteForMap').mockResolvedValue({ ...feedback, voted: true, voteCount: 3 })
  render(<MapFeedbackPanel publicationId={postId} versionNumber={1} publicApi={api} accountApi={api} account={alice} sessionValid />)
  fireEvent.change(await screen.findByLabelText('Review', { exact: true }), { target: { value: 'Keep this unpublished review.' } })
  fireEvent.click(screen.getByRole('button', { name: 'Recommend this map' }))
  await screen.findByRole('button', { name: 'Withdraw recommendation' })
  expect(screen.getByLabelText('Review', { exact: true })).toHaveValue('Keep this unpublished review.')
})

it('clears feedback drafts across accounts and fixed versions and ignores the former account save', async () => {
  const api = client()
  vi.spyOn(api, 'mapFeedback').mockResolvedValue(feedback)
  vi.spyOn(api, 'playerReviews').mockResolvedValue({ ...reviewBase, canReview: true, myReview: null })
  const pending = deferred<ReviewWriteReceipt>()
  vi.spyOn(api, 'savePlayerReview').mockImplementationOnce(() => pending.promise)
  const view = render(<MapFeedbackPanel publicationId={postId} versionNumber={1} publicApi={api} accountApi={api} account={alice} sessionValid />)
  fireEvent.change(await screen.findByLabelText('Review', { exact: true }), { target: { value: 'Alice unpublished review.' } })
  fireEvent.click(screen.getByRole('button', { name: 'Publish review' }))
  view.rerender(<MapFeedbackPanel publicationId={postId} versionNumber={1} publicApi={api} accountApi={api} account={bob} sessionValid />)
  expect(await screen.findByLabelText('Review', { exact: true })).toHaveValue('')
  fireEvent.change(screen.getByLabelText('Review', { exact: true }), { target: { value: 'Bob unpublished review.' } })
  await act(async () => { pending.resolve({ publicationId: postId, version: 1, averageRating: 5, reviewCount: 1, myReview: { id: floorId, rating: 5, body: 'Alice unpublished review.', revision: 1, deleted: false, hidden: false } }) })
  expect(screen.getByLabelText('Review', { exact: true })).toHaveValue('Bob unpublished review.')
  expect(screen.queryByText('Your player review has been saved.')).not.toBeInTheDocument()
  view.rerender(<MapFeedbackPanel publicationId={otherId} versionNumber={2} publicApi={api} accountApi={api} account={bob} sessionValid />)
  expect(await screen.findByLabelText('Review', { exact: true })).toHaveValue('')
})

it('remounts moderator notes on account changes and ignores the former moderator completion', async () => {
  history.replaceState(null, '', '/community/moderation/content')
  const me = vi.spyOn(localApi, 'me').mockResolvedValue({ ...alice, role: 'admin' })
  const report = { id: otherId, type: 'post' as const, targetId: postId, reporter: 'A reader', reason: 'spam' as const, details: 'Please review this post.', createdAt, reportedContent: null, target: { id: postId, title: post.title, body: post.body, revision: 1, deleted: false, hidden: false } }
  vi.spyOn(CommunityApi.prototype, 'contentReports').mockResolvedValue({ items: [report], nextCursor: null })
  const pending = deferred<Awaited<ReturnType<CommunityApi['resolveContentReport']>>>()
  vi.spyOn(CommunityApi.prototype, 'resolveContentReport').mockImplementationOnce(() => pending.promise)
  render(<CommunityApp />)
  fireEvent.change(await screen.findByLabelText('Decision note'), { target: { value: 'Alice moderator note.' } })
  fireEvent.click(screen.getByRole('button', { name: 'Dismiss report' }))
  me.mockResolvedValue({ ...bob, role: 'admin' })
  await act(async () => { window.dispatchEvent(new Event('focus')) })
  await waitFor(() => expect(screen.getByLabelText('Decision note')).toHaveValue(''))
  fireEvent.change(screen.getByLabelText('Decision note'), { target: { value: 'Bob moderator note.' } })
  await act(async () => { pending.resolve({ report: { id: otherId, status: 'dismissed', resolution: 'Alice moderator note.' } }) })
  expect(screen.getByLabelText('Decision note')).toHaveValue('Bob moderator note.')
})
