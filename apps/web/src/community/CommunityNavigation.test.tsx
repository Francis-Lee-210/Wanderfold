import { act, cleanup, fireEvent, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { renderApp } from '../test/render-app'
import { ACCESS_CHANGED_EVENT } from '../projects/api'

const author = { id: '792d3b52-dea7-403b-bb87-3e79166cefe1', name: 'Alice', email: null, emailVerified: false, role: 'author' }
let signedIn = false
let sessionAccount = author
let signOutRequests = 0
let failSignOut = false
let failSession = false

function json(value: unknown, status = 200) { return new Response(JSON.stringify(value), { status, headers: { 'Content-Type': 'application/json' } }) }
beforeEach(() => {
  signedIn = false
  sessionAccount = author
  signOutRequests = 0
  failSignOut = false
  failSession = false
  vi.stubGlobal('fetch', vi.fn<typeof fetch>(async (input, init) => {
    const url = new URL(String(input))
    if (url.pathname === '/api/v1/me') return failSession ? json({ code: 'UNAVAILABLE', message: 'Session check failed' }, 503) : signedIn ? json(sessionAccount) : json({ code: 'UNAUTHORIZED' }, 401)
    if (url.pathname === '/api/auth/sign-in/identity' && init?.method === 'POST') { signedIn = true; return json({}) }
    if (url.pathname === '/api/auth/request-password-reset' || url.pathname === '/api/auth/send-verification-email') return json({})
    if (url.pathname === '/api/auth/sign-out' && init?.method === 'POST') {
      signOutRequests++
      if (failSignOut) return json({ code: 'UNAVAILABLE', message: 'Sign-out connection failed' }, 503)
      signedIn = false
      return json({})
    }
    if (url.pathname === '/api/v1/drafts') return json({ drafts: [], nextCursor: null })
    if (url.pathname === '/api/v1/community/forum/posts') return json({ items: [], nextCursor: null })
    if (url.pathname === '/api/v1/community/publications') return json({ items: [], nextCursor: null })
    return json({ code: 'UNEXPECTED_TEST_REQUEST', message: url.pathname }, 500)
  }))
})
afterEach(() => { cleanup(); vi.unstubAllGlobals(); history.replaceState(null, '', '/') })

function submitSignIn() {
  fireEvent.change(screen.getByLabelText('Username or email'), { target: { value: 'alice' } })
  fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'Password123' } })
  fireEvent.click(screen.getByRole('button', { name: 'Sign in' }))
}

it('returns to the exact Community path, query and anchor after a confirmed sign-in', async () => {
  history.replaceState(null, '', '/community/forum?q=wind&map=any#floor-8')
  renderApp()
  fireEvent.click(await screen.findByRole('link', { name: 'Sign in' }))
  await screen.findByRole('heading', { name: 'Sign in' })
  expect(location.search).toBe('')
  submitSignIn()
  await screen.findByRole('heading', { name: 'Talk about the game.' })
  expect(location.pathname + location.search + location.hash).toBe('/community/forum?q=wind&map=any#floor-8')
  expect(await screen.findByRole('button', { name: 'Sign out' })).toBeInTheDocument()
})

it('returns to Community while the browser delivers the sign-in session notification', async () => {
  // Model the browser channel boundary: other instances receive a message,
  // including instances in the same tab, but the sender never receives it.
  const channels = new Set<{ name: string; onmessage: ((event: MessageEvent) => void) | null }>()
  vi.stubGlobal('BroadcastChannel', class {
    readonly name: string
    onmessage: ((event: MessageEvent) => void) | null = null
    constructor(name: string) { this.name = name; channels.add(this) }
    postMessage(data: unknown) {
      for (const peer of channels) if (peer !== this && peer.name === this.name) queueMicrotask(() => {
        if (channels.has(peer)) peer.onmessage?.(new MessageEvent('message', { data }))
      })
    }
    close() { channels.delete(this) }
  })
  history.replaceState(null, '', '/?returnTo=%2Fcommunity%2Fforum%3Fq%3Dwind%23floor-8')
  renderApp()
  await screen.findByRole('heading', { name: 'Sign in' })
  submitSignIn()
  await screen.findByRole('heading', { name: 'Talk about the game.' })
  expect(location.pathname + location.search + location.hash).toBe('/community/forum?q=wind#floor-8')
})

it('keeps the newer page when a sign-in request from an abandoned form completes', async () => {
  let complete!: (response: Response) => void
  const original = vi.mocked(fetch).getMockImplementation()!
  vi.mocked(fetch).mockImplementation((input, init) => new URL(String(input)).pathname === '/api/auth/sign-in/identity'
    ? new Promise(resolve => { complete = resolve }) : original(input, init))
  history.replaceState(null, '', '/?returnTo=%2Fcommunity%2Fforum')
  renderApp()
  await screen.findByRole('heading', { name: 'Sign in' })
  submitSignIn()
  fireEvent.click(screen.getByRole('link', { name: 'Learn' }))
  await screen.findByRole('heading', { name: 'A little curiosity. A world to discover.', level: 1 })
  await act(async () => { signedIn = true; complete(json({})) })
  expect(location.pathname).toBe('/learn')
  expect(screen.getByRole('heading', { name: 'A little curiosity. A world to discover.', level: 1 })).toBeInTheDocument()
})

it('keeps a post draft when navigation is cancelled and leaves only after discard', async () => {
  signedIn = true
  history.replaceState(null, '', '/community/forum/new')
  renderApp()
  fireEvent.change(await screen.findByLabelText('Post title'), { target: { value: 'An unfinished question' } })
  fireEvent.click(screen.getByRole('link', { name: 'Learn' }))
  await screen.findByRole('dialog', { name: 'Discard unsaved changes?' })
  await waitFor(() => expect(location.pathname).toBe('/community/forum/new'))
  fireEvent.click(screen.getByRole('button', { name: 'Keep editing' }))
  expect(screen.getByLabelText('Post title')).toHaveValue('An unfinished question')
  fireEvent.click(screen.getByRole('link', { name: 'Learn' }))
  fireEvent.click(await screen.findByRole('button', { name: 'Discard changes and leave' }))
  await screen.findByRole('heading', { name: 'A little curiosity. A world to discover.', level: 1 })
})

it('confirms before sign-out and retains a draft and its warning after sign-out fails', async () => {
  signedIn = true
  failSignOut = true
  history.replaceState(null, '', '/community/forum/new')
  const { container } = renderApp()
  fireEvent.change(await screen.findByLabelText('Post title'), { target: { value: 'Keep my question' } })
  fireEvent.click(screen.getByRole('button', { name: 'Sign out' }))
  await screen.findByRole('dialog', { name: 'Discard unsaved changes?' })
  expect(signOutRequests).toBe(0)
  fireEvent.click(screen.getByRole('button', { name: 'Keep editing' }))
  expect(screen.getByLabelText('Post title')).toHaveValue('Keep my question')
  expect(signOutRequests).toBe(0)
  fireEvent.click(screen.getByRole('button', { name: 'Sign out' }))
  fireEvent.click(await screen.findByRole('button', { name: 'Discard changes and leave' }))
  await screen.findByRole('alert')
  await waitFor(() => expect(location.pathname).toBe('/community/forum/new'))
  expect(container.querySelector('input')).toHaveValue('Keep my question')
  fireEvent.click(screen.getByRole('button', { name: 'Check connection / session' }))
  await screen.findByLabelText('Post title')
  fireEvent.click(screen.getByRole('link', { name: 'Learn' }))
  fireEvent.click(await screen.findByRole('button', { name: 'Keep editing' }))
  failSignOut = false
  fireEvent.click(screen.getByRole('button', { name: 'Sign out' }))
  fireEvent.click(await screen.findByRole('button', { name: 'Discard changes and leave' }))
  await waitFor(() => expect(location.pathname).toBe('/community'))
  await waitFor(() => expect(screen.getByRole('link', { name: 'Sign in' })).toBeInTheDocument())
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  expect(signOutRequests).toBe(2)
})

it('keeps the Community destination in a password recovery callback', async () => {
  history.replaceState(null, '', '/?returnTo=%2Fcommunity%2Fforum%3Fq%3Dwind%23floor-8')
  renderApp()
  await screen.findByRole('heading', { name: 'Sign in' })
  fireEvent.click(screen.getByRole('button', { name: 'Forgot password?' }))
  fireEvent.change(screen.getByLabelText('Email address'), { target: { value: 'alice@example.test' } })
  fireEvent.click(screen.getByRole('button', { name: 'Send recovery link' }))
  await screen.findByText(/Request accepted. If this address has an account/)
  const request = vi.mocked(fetch).mock.calls.find(([input]) => String(input).endsWith('/api/auth/request-password-reset'))!
  const redirect = new URL(JSON.parse(String(request[1]?.body)).redirectTo)
  expect(redirect.pathname).toBe('/reset-password')
  expect(redirect.searchParams.get('returnTo')).toBe('/community/forum?q=wind#floor-8')
})

it('protects Back and query navigation while allowing anchors and refresh after clearing a draft', async () => {
  signedIn = true
  history.replaceState(null, '', '/community/forum')
  const { router } = renderApp()
  fireEvent.click((await screen.findAllByRole('link', { name: 'Write a post' }))[0])
  fireEvent.change(await screen.findByLabelText('Post title'), { target: { value: 'Question draft' } })
  act(() => { history.back() })
  fireEvent.click(await screen.findByRole('button', { name: 'Keep editing' }))
  await waitFor(() => expect(location.pathname).toBe('/community/forum/new'))
  expect(screen.getByLabelText('Post title')).toHaveValue('Question draft')
  await act(async () => { await router.navigate('/community/forum/new#compose') })
  expect(location.hash).toBe('#compose')
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  expect(screen.getByLabelText('Post title')).toHaveValue('Question draft')
  await act(async () => { await router.navigate('/community/forum/new?mode=other') })
  fireEvent.click(await screen.findByRole('button', { name: 'Keep editing' }))
  expect(location.search).toBe('')
  const dirtyUnload = new Event('beforeunload', { cancelable: true })
  window.dispatchEvent(dirtyUnload)
  expect(dirtyUnload.defaultPrevented).toBe(true)
  fireEvent.change(screen.getByLabelText('Post title'), { target: { value: '' } })
  const cleanUnload = new Event('beforeunload', { cancelable: true })
  window.dispatchEvent(cleanUnload)
  expect(cleanUnload.defaultPrevented).toBe(false)
  act(() => { history.back() })
  await waitFor(() => expect(location.hash).toBe(''))
  act(() => { history.back() })
  await screen.findByRole('heading', { name: 'Talk about the game.' })
  act(() => { history.forward() })
  await screen.findByRole('heading', { name: 'Start a conversation.' })
})

it('clears only the old account draft and its pending sign-out when another identity is confirmed', async () => {
  signedIn = true
  history.replaceState(null, '', '/community/forum/new')
  renderApp()
  fireEvent.change(await screen.findByLabelText('Post title'), { target: { value: 'Alice draft' } })
  fireEvent.click(screen.getByRole('button', { name: 'Sign out' }))
  await screen.findByRole('dialog', { name: 'Discard unsaved changes?' })
  sessionAccount = { ...author, id: '9aff22d3-15d7-4418-8c33-7f4c85122ce1', name: 'Bob' }
  await act(async () => { window.dispatchEvent(new Event('focus')) })
  await screen.findByText('Bob', { selector: '.site-account span' })
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  expect(screen.getByLabelText('Post title')).toHaveValue('')
  expect(signOutRequests).toBe(0)
  fireEvent.click(screen.getByRole('link', { name: 'Learn' }))
  await screen.findByRole('heading', { name: 'A little curiosity. A world to discover.', level: 1 })
})

it.each(['https://outside.example/community/forum', '//outside.example/community/forum', '/learn', '/community/stages/invalid/versions/3', '/community/forum/../..'])('does not use an invalid sign-in return destination: %s', async returnTo => {
  history.replaceState(null, '', `/?${new URLSearchParams({ returnTo })}`)
  renderApp()
  await screen.findByRole('heading', { name: 'Sign in' })
  submitSignIn()
  await screen.findByRole('heading', { name: /^A little wander\.\s*A world of your own\.$/ })
  expect(location.pathname).toBe('/')
})

it('keeps newer account navigation when the final sign-in session check arrives late', async () => {
  let complete!: (response: Response) => void
  let confirmedChecks = 0
  const original = vi.mocked(fetch).getMockImplementation()!
  vi.mocked(fetch).mockImplementation((input, init) => {
    if (signedIn && new URL(String(input)).pathname === '/api/v1/me' && ++confirmedChecks === 2) return new Promise(resolve => { complete = resolve })
    return original(input, init)
  })
  history.replaceState(null, '', '/?returnTo=%2Fcommunity%2Fforum')
  const { router } = renderApp()
  await screen.findByRole('heading', { name: 'Sign in' })
  submitSignIn()
  await waitFor(() => expect(complete).toBeDefined())
  await act(async () => { await router.navigate('/account') })
  await act(async () => { complete(json(author)) })
  expect(location.pathname).toBe('/account')
  expect(screen.queryByRole('heading', { name: 'Talk about the game.' })).not.toBeInTheDocument()
})

it('abandons an old return destination when the reader starts a new My stages visit', async () => {
  history.replaceState(null, '', '/?returnTo=%2Fcommunity%2Fforum')
  renderApp()
  await screen.findByRole('heading', { name: 'Sign in' })
  fireEvent.click(screen.getByRole('link', { name: 'My stages' }))
  await screen.findByRole('heading', { name: 'Sign in' })
  submitSignIn()
  await screen.findByRole('heading', { name: /^Every journey begins\s*with a blank stage\.$/ })
  expect(location.pathname).toBe('/projects')
})

it('does not revive a cancelled local confirmation after anchor Back and Forward', async () => {
  signedIn = true
  history.replaceState(null, '', '/community/forum/new')
  const { router } = renderApp()
  fireEvent.change(await screen.findByLabelText('Post title'), { target: { value: 'Still editing' } })
  await act(async () => { await router.navigate('/community/forum/new#compose') })
  fireEvent.click(screen.getByRole('button', { name: 'Sign out' }))
  await screen.findByRole('dialog', { name: 'Discard unsaved changes?' })
  act(() => { history.back() })
  await waitFor(() => expect(location.hash).toBe(''))
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  act(() => { history.forward() })
  await waitFor(() => expect(location.hash).toBe('#compose'))
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  expect(screen.getByLabelText('Post title')).toHaveValue('Still editing')
  expect(signOutRequests).toBe(0)
})

it('retains suspended floor and reply drafts and keeps protecting the reply after closing only the floor editor', async () => {
  signedIn = true
  const postId = '312e2664-5c65-4a18-827a-4a249d911ba8'
  const postPath = `/api/v1/community/forum/posts/${postId}`
  const dates = { createdAt: '2026-10-03T00:00:00.000Z', updatedAt: '2026-10-03T00:00:00.000Z' }
  const post = { id: postId, title: 'Wind timing', body: 'How do I cross the wind?', author: 'Alice', mine: true, linkedMap: null, revision: 1, replyCount: 1, deleted: false, ...dates }
  const floor = { id: '1a3dcfd3-77c8-4dde-9158-a22b42b87649', floorNumber: 1, body: 'Saved floor text', author: 'Alice', mine: true, revision: 1, deleted: false, hidden: false, replyTo: null, ...dates }
  const original = vi.mocked(fetch).getMockImplementation()!
  vi.mocked(fetch).mockImplementation((input, init) => {
    const path = new URL(String(input)).pathname
    if (path.startsWith(`${postPath}/comments`)) return Promise.resolve(json({ items: [floor], nextCursor: null }))
    if (path === postPath || path === `${postPath}/mine`) return Promise.resolve(json({ post }))
    return original(input, init)
  })
  history.replaceState(null, '', `/community/forum/posts/${postId}`)
  renderApp()
  fireEvent.click(await screen.findByRole('button', { name: 'Edit' }))
  expect(screen.getByLabelText('Edit floor #1')).toHaveFocus()
  fireEvent.change(screen.getByLabelText('Edit floor #1'), { target: { value: 'Unsaved floor edit' } })
  fireEvent.change(screen.getByLabelText('Your comment'), { target: { value: 'Separate reply draft' } })
  failSession = true
  await act(async () => { window.dispatchEvent(new Event(ACCESS_CHANGED_EVENT)) })
  await screen.findByText('Confirm your account to continue this floor edit.')
  const suspendedUnload = new Event('beforeunload', { cancelable: true })
  window.dispatchEvent(suspendedUnload)
  expect(suspendedUnload.defaultPrevented).toBe(true)
  failSession = false
  fireEvent.click(screen.getByRole('button', { name: 'Check connection / session' }))
  expect(await screen.findByLabelText('Edit floor #1')).toHaveValue('Unsaved floor edit')
  expect(await screen.findByLabelText('Your comment')).toHaveValue('Separate reply draft')
  fireEvent.click(screen.getByRole('button', { name: 'Cancel edit' }))
  fireEvent.click(await screen.findByRole('button', { name: 'Discard changes and leave' }))
  expect(screen.queryByLabelText('Edit floor #1')).not.toBeInTheDocument()
  expect(screen.getByLabelText('Your comment')).toHaveValue('Separate reply draft')
  fireEvent.click(screen.getByRole('link', { name: 'Learn' }))
  fireEvent.click(await screen.findByRole('button', { name: 'Keep editing' }))
  expect(screen.getByLabelText('Your comment')).toHaveValue('Separate reply draft')
})
