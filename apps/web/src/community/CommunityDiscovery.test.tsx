import { paperOptionLabels, selectPaperOption } from '../test/paper-select'
import { cleanup, fireEvent, screen, waitFor } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { render } from '../test/router'
import { LocalApi } from '../projects/api'
import { CommunityApi } from './api'
import { ForumPage, PostEditorPage } from './CommunityForum'

const id = (number: number) => `9aff22d3-15d7-4418-8c33-${String(number).padStart(12, '0')}`
const createdAt = '2026-10-04T00:00:00.000Z'
const alice = { id: 'alice', name: 'Alice', email: null, emailVerified: false, role: 'author' as const }
const map = (number: number) => ({
  id: id(number), author: { id: id(100), displayName: 'Paper author', bio: '' },
  version: { id: id(1000 + number), number: 2, description: 'A fixed stage.', difficulty: 'gentle', sources: [], approvedAt: createdAt,
    snapshot: { id: id(2000 + number), title: `Stage ${number}`, contentHash: 'a'.repeat(64), schemaVersion: 2, rulesVersion: 'swaybound-1', assetPackId: 'glowworm-gouache-v1' } },
})
afterEach(() => { cleanup(); vi.restoreAllMocks(); history.replaceState(null, '', '/') })

it('loads maps beyond the first page and preserves a selected fixed version while searching', async () => {
  const transport = vi.fn<typeof fetch>().mockImplementation(async (input, init) => {
    const url = new URL(String(input))
    if (url.pathname.endsWith('/publications')) {
      return Response.json(url.searchParams.has('q') ? { items: [map(1)], nextCursor: null }
        : url.searchParams.has('cursor') ? { items: [map(21)], nextCursor: null }
          : { items: Array.from({ length: 20 }, (_, index) => map(index + 1)), nextCursor: id(20) })
    }
    const payload = JSON.parse(String(init?.body))
    return Response.json({ created: true, post: { id: id(3000), title: payload.title, body: payload.body, author: 'Alice', mine: true,
      linkedMap: { id: id(21), versionNumber: 2, title: 'Stage 21' }, revision: 1, replyCount: 0, createdAt, updatedAt: createdAt, deleted: false } })
  })
  const api = new CommunityApi(new LocalApi(transport).forAccount(alice.id))
  render(<PostEditorPage api={api} account={alice} />)
  const picker = screen.getByRole('combobox', { name: 'Connect a public map (optional)' })
  await waitFor(() => expect(paperOptionLabels(picker)).toContain('Stage 20 · version 2'))
  fireEvent.click(screen.getByRole('button', { name: 'Load more maps' }))
  await waitFor(() => expect(paperOptionLabels(picker)).toContain('Stage 21 · version 2'))
  selectPaperOption(picker, `${id(21)}:2`)
  fireEvent.change(screen.getByLabelText('Search public maps'), { target: { value: 'Stage 1' } })
  fireEvent.click(screen.getByRole('button', { name: 'Search maps' }))
  await waitFor(() => expect(transport.mock.calls.some(([input]) => String(input).includes('q=Stage+1'))).toBe(true))
  expect(screen.getByLabelText('Connect a public map (optional)')).toHaveValue(`${id(21)}:2`)
  fireEvent.change(screen.getByLabelText('Post title'), { target: { value: 'A fixed link' } })
  fireEvent.change(screen.getByLabelText('Post', { exact: true }), { target: { value: 'This post keeps stage 21 version 2.' } })
  fireEvent.click(screen.getByRole('button', { name: 'Publish post' }))
  await screen.findByRole('heading', { name: 'Your post is live.' })
  const write = transport.mock.calls.find(([, init]) => init?.method === 'POST')
  expect(JSON.parse(String(write?.[1]?.body))).toMatchObject({ linkedPublicationId: id(21), linkedVersionId: id(1021) })
})

it('keeps forum filters in the URL, combines them with paging and restarts new searches at the first page', async () => {
  history.replaceState(null, '', '/community/forum?q=fold')
  const post = { id: id(3000), title: 'Fold discussion', body: 'Paper game help.', author: 'Paper author', mine: false,
    linkedMap: { id: id(1), versionNumber: 2, title: 'Stage 1' }, revision: 1, replyCount: 0, createdAt, updatedAt: createdAt, deleted: false }
  const transport = vi.fn<typeof fetch>().mockImplementation(async input => {
    const url = new URL(String(input))
    if (url.pathname.endsWith('/publications')) return Response.json({ items: [map(1)], nextCursor: null })
    return Response.json({ items: [{ ...post, title: url.searchParams.get('q') === 'paper' ? 'Filtered paper discussion' : post.title }], nextCursor: url.searchParams.get('q') === 'fold' && !url.searchParams.has('cursor') ? id(3000) : null })
  })
  const api = new CommunityApi(new LocalApi(transport))
  render(<ForumPage api={api} accountApi={null} />)
  await screen.findByRole('link', { name: 'Fold discussion' })
  expect(String(transport.mock.calls.find(([input]) => String(input).includes('/forum/posts'))?.[0])).toContain('q=fold')
  fireEvent.click(screen.getByRole('button', { name: 'More conversations' }))
  await waitFor(() => expect(transport.mock.calls.some(([input]) => String(input).includes(`cursor=${id(3000)}`) && String(input).includes('q=fold'))).toBe(true))
  fireEvent.change(screen.getByLabelText('Search conversations'), { target: { value: 'paper' } })
  fireEvent.change(screen.getByLabelText('Public author name'), { target: { value: 'Paper author' } })
  selectPaperOption(screen.getByLabelText('Filter by public map'), `${id(1)}:2`)
  fireEvent.click(screen.getByRole('button', { name: 'Search forum' }))
  await screen.findByRole('link', { name: 'Filtered paper discussion' })
  const last = new URL(String(transport.mock.calls.filter(([input]) => String(input).includes('/forum/posts')).at(-1)?.[0]))
  expect(Object.fromEntries(last.searchParams)).toEqual({ q: 'paper', author: 'Paper author', publication: id(1), excludeAssetPack: 'paper-theatre-v1' })
  expect(Object.fromEntries(new URLSearchParams(window.location.search))).toEqual({ q: 'paper', author: 'Paper author', publication: id(1) })
})
