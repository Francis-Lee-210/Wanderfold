import { act, cleanup, fireEvent, screen, waitFor } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { render } from '../test/router'
import { LocalApi } from '../projects/api'
import { CommunityApi } from './api'
import { PostPage } from './CommunityForum'

const postId = '9aff22d3-15d7-4418-8c33-7f4c85122ce1'
const floorId = 'feea8265-6788-4a91-9015-aa35fe5dab23'
const createdAt = '2026-10-04T00:00:00.000Z'
const alice = { id: 'alice', name: 'Alice', email: null, emailVerified: false, role: 'author' as const }
const post = { id: postId, title: 'Paper discussion', body: 'A saved conversation.', author: 'Alice', mine: true, linkedMap: null, revision: 1, replyCount: 1, createdAt, updatedAt: createdAt, deleted: false }
const floor = { id: floorId, floorNumber: 1, body: 'A saved floor.', author: 'Alice', mine: true, replyTo: null, revision: 1, createdAt, updatedAt: createdAt, deleted: false, hidden: false }
function fixture(readError = false) {
  let finish!: (response: Response) => void
  const pending = new Promise<Response>(resolve => { finish = resolve })
  let writes = 0
  const transport = vi.fn<typeof fetch>().mockImplementation(async (input, init) => {
    if (init?.method === 'POST') { writes++; if (writes === 1) return pending; return Response.json({ created: false, comment: { ...floor, floorNumber: 2, body: 'Uncertain reply.' } }) }
    if (readError) return Response.json({ code: 'DISCUSSION_UNAVAILABLE', message: 'This discussion could not be loaded.' }, { status: 503 })
    const mine = String(input).includes('/mine')
    return Response.json(String(input).includes('/comments') ? { items: [{ ...floor, mine }], nextCursor: null } : { post: { ...post, mine } })
  })
  const local = new LocalApi(transport)
  return { transport, publicApi: new CommunityApi(local), accountApi: new CommunityApi(local.forAccount(alice.id)), finish }
}
afterEach(() => { cleanup(); vi.restoreAllMocks(); history.replaceState(null, '', '/') })

it('hides suspended reply drafts, restores the same account and explicitly retries the original request without a stuck button', async () => {
  const { transport, publicApi, accountApi, finish } = fixture()
  const view = render(<PostPage id={postId} api={publicApi} account={alice} accountApi={accountApi} />)
  fireEvent.change(await screen.findByLabelText('Your comment'), { target: { value: 'Uncertain reply.' } })
  fireEvent.click(screen.getByRole('button', { name: 'Post reply' }))
  view.rerender(<PostPage id={postId} api={publicApi} account={alice} accountApi={null} />)
  await screen.findByText('Confirm your account to continue this draft.')
  view.rerender(<PostPage id={postId} api={publicApi} account={alice} accountApi={accountApi} />)
  const retry = await screen.findByRole('button', { name: 'Retry this floor' })
  expect(retry).toBeEnabled()
  expect(screen.getByLabelText('Your comment')).toHaveValue('Uncertain reply.')
  fireEvent.click(retry)
  await screen.findByText('Your floor has been posted.')
  const writes = transport.mock.calls.filter(([, init]) => init?.method === 'POST')
  expect(writes).toHaveLength(2)
  expect(writes[1][1]?.body).toBe(writes[0][1]?.body)
  await act(async () => { finish(Response.json({ created: true, comment: { ...floor, floorNumber: 2, body: 'Uncertain reply.' } })) })
  expect(screen.getByLabelText('Your comment')).toHaveValue('')
})

it('shows the specific discussion load failure with a retry action', async () => {
  const { publicApi } = fixture(true)
  render(<PostPage id={postId} api={publicApi} account={null} accountApi={null} />)
  expect(await screen.findByRole('alert')).toHaveTextContent('This discussion could not be loaded.')
  expect(screen.getByRole('button', { name: 'Retry discussion' })).toBeEnabled()
})

it('retains the discussion after later-floor and deletion failures and retries the failed operation', async () => {
  let pageReads = 0
  let deletions = 0
  vi.spyOn(window, 'confirm').mockReturnValue(true)
  const transport = vi.fn<typeof fetch>().mockImplementation(async (input, init) => {
    if (init?.method === 'DELETE') {
      deletions++
      return deletions === 1 ? Response.json({ code: 'DELETE_FAILED', message: 'The post could not be deleted.' }, { status: 503 }) : Response.json({ post: { ...post, title: 'Post deleted', body: '', revision: 2, deleted: true } })
    }
    if (String(input).includes('afterFloor=')) {
      pageReads++
      return pageReads === 1 ? Response.json({ code: 'FLOOR_READ_FAILED', message: 'Later floors are temporarily unavailable.' }, { status: 503 }) : Response.json({ items: [{ ...floor, id: postId, floorNumber: 21, body: 'A later floor.' }], nextCursor: null })
    }
    return Response.json(String(input).includes('/comments') ? { items: [floor], nextCursor: '20' } : { post })
  })
  const local = new LocalApi(transport)
  render(<PostPage id={postId} api={new CommunityApi(local)} account={alice} accountApi={new CommunityApi(local.forAccount(alice.id))} />)
  await screen.findByText(floor.body)
  fireEvent.click(screen.getByRole('button', { name: 'Show later floors' }))
  expect(await screen.findByRole('alert')).toHaveTextContent('Later floors are temporarily unavailable.')
  expect(screen.getByText(floor.body)).toBeInTheDocument()
  fireEvent.click(screen.getByRole('button', { name: 'Retry later floors' }))
  await screen.findByText('A later floor.')
  fireEvent.click(screen.getByRole('button', { name: 'Delete post' }))
  expect(await screen.findByRole('alert')).toHaveTextContent('The post could not be deleted.')
  expect(screen.getByText(post.body)).toBeInTheDocument()
  fireEvent.click(screen.getByRole('button', { name: 'Retry delete post' }))
  await screen.findByText('This post was deleted. The original floor numbers remain in place.')
  expect(deletions).toBe(2)
})

it.each(['reply-first', 'delete-first'] as const)('keeps the server reply count after overlapping reply and deletion acknowledgements (%s)', async order => {
  vi.spyOn(window, 'confirm').mockReturnValue(true)
  let replyDone!: (response: Response) => void
  let deleteDone!: (response: Response) => void
  const replyPending = new Promise<Response>(resolve => { replyDone = resolve })
  const deletePending = new Promise<Response>(resolve => { deleteDone = resolve })
  const added = { ...floor, id: postId, floorNumber: 2, body: 'A concurrent new floor.' }
  const deleted = { ...floor, revision: 2, body: '', deleted: true }
  let savedFloors = [floor]
  const transport = vi.fn<typeof fetch>().mockImplementation(async (input, init) => {
    if (init?.method === 'POST') { savedFloors.push(added); return replyPending }
    if (init?.method === 'DELETE') { savedFloors = savedFloors.map(item => item.id === floor.id ? deleted : item); return deletePending }
    return Response.json(String(input).includes('/comments') ? { items: savedFloors, nextCursor: null } : { post: { ...post, replyCount: savedFloors.filter(item => !item.deleted).length } })
  })
  const local = new LocalApi(transport)
  render(<PostPage id={postId} api={new CommunityApi(local)} account={alice} accountApi={new CommunityApi(local.forAccount(alice.id))} />)
  fireEvent.change(await screen.findByLabelText('Your comment'), { target: { value: added.body } })
  fireEvent.click(screen.getByRole('button', { name: 'Post reply' }))
  fireEvent.click(screen.getByRole('button', { name: 'Delete' }))
  const acknowledgeReply = async () => { await act(async () => { replyDone(Response.json({ created: true, comment: added })) }); await screen.findByText(added.body) }
  const acknowledgeDeletion = async () => { await act(async () => { deleteDone(Response.json({ comment: deleted })) }); await screen.findByText('This floor was deleted. Its number remains in place.') }
  if (order === 'reply-first') { await acknowledgeReply(); await acknowledgeDeletion() }
  else { await acknowledgeDeletion(); await acknowledgeReply() }
  expect(screen.getByRole('heading', { name: 'Floors · 1 replies' })).toBeInTheDocument()
})

it('keeps a deleted post closed when an older discussion read completes afterwards', async () => {
  vi.spyOn(window, 'confirm').mockReturnValue(true)
  let replyDone!: (response: Response) => void
  let deleteDone!: (response: Response) => void
  let floorsDone!: (response: Response) => void
  const replyPending = new Promise<Response>(resolve => { replyDone = resolve })
  const deletePending = new Promise<Response>(resolve => { deleteDone = resolve })
  const floorsPending = new Promise<Response>(resolve => { floorsDone = resolve })
  let floorReads = 0
  let serverPost = post
  const added = { ...floor, id: postId, floorNumber: 2, body: 'An accepted reply before closing.' }
  const transport = vi.fn<typeof fetch>().mockImplementation(async (input, init) => {
    if (init?.method === 'POST') return replyPending
    if (init?.method === 'DELETE') return deletePending
    if (String(input).includes('/comments')) { floorReads++; return floorReads === 2 ? floorsPending : Response.json({ items: [floor], nextCursor: null }) }
    return Response.json({ post: serverPost })
  })
  const local = new LocalApi(transport)
  render(<PostPage id={postId} api={new CommunityApi(local)} account={alice} accountApi={new CommunityApi(local.forAccount(alice.id))} />)
  fireEvent.change(await screen.findByLabelText('Your comment'), { target: { value: added.body } })
  fireEvent.click(screen.getByRole('button', { name: 'Post reply' }))
  fireEvent.click(screen.getByRole('button', { name: 'Delete post' }))
  await act(async () => { replyDone(Response.json({ created: true, comment: added })) })
  await waitFor(() => expect(floorReads).toBe(2))
  serverPost = { ...post, title: 'Post deleted', body: '', revision: 2, deleted: true }
  await act(async () => { deleteDone(Response.json({ post: serverPost })) })
  await screen.findByText('This post was deleted. The original floor numbers remain in place.')
  await act(async () => { floorsDone(Response.json({ items: [floor, added], nextCursor: null })) })
  expect(screen.getByText('This post was deleted. The original floor numbers remain in place.')).toBeInTheDocument()
  expect(screen.queryByText(post.body)).not.toBeInTheDocument()
  expect(screen.queryByRole('button', { name: 'Post reply' })).not.toBeInTheDocument()
})
