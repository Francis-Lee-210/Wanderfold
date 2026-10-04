import { act, cleanup, fireEvent, screen, waitFor } from '@testing-library/react'
import { beforeEach, afterEach, expect, it, vi } from 'vitest'
import { canonicalHash } from '@journalocracy/contracts'
import { renderApp } from '../test/render-app'
import { blankSheet } from '../editor/view/browser-draft'
import type { Account, ServerDraft } from './api'

// Collection behavior tests do not exercise Canvas artwork; visual checks do.
vi.mock('../editor/view/MapThumbnail', () => ({ MapThumbnail: () => null }))

// The private editor is replaced with a marker: these regressions are about whether
// account-private state can be reached, not about how the editor renders.
vi.mock('./ProjectEditor', () => ({ ProjectEditor: ({ record }: { record: ServerDraft }) => <main><h1>Editing {record.title}</h1></main> }))

const alice: Account = { id: 'alice', name: 'Alice', email: 'alice@swaybound.test', emailVerified: true, role: 'author' }
const bob: Account = { id: 'bob', name: 'Bob', email: 'bob@swaybound.test', emailVerified: true, role: 'author' }

beforeEach(() => { history.replaceState(null, '', '/projects') })
afterEach(() => { cleanup(); vi.restoreAllMocks(); vi.unstubAllGlobals(); history.replaceState(null, '', '/') })

function deferred<T>() { let resolve!: (value: T) => void; const promise = new Promise<T>(yes => { resolve = yes }); return { promise, resolve } }
async function savedDraft(title: string, id: string): Promise<ServerDraft> {
  const document = blankSheet(title)
  return { id, title, document, revision: 1, schemaVersion: 2, contentHash: await canonicalHash(document), archivedAt: null, createdAt: '2026-09-08T00:00:00Z', updatedAt: '2026-09-08T00:00:00Z' }
}
/** The hidden collection leaves the accessibility tree, so its state is read from the DOM. */
function submitLabel() { const button = document.querySelector('.new-stage button[type="submit"]'); return button ? (button.textContent ?? '').replace('＋', '').trim() : null }
function openedEditors() { return screen.queryAllByRole('heading', { name: /^Editing / }).map(node => (node.textContent ?? '').replace('Editing ', '')) }
function libraryState() { return { editors: openedEditors(), create: submitLabel() } }

async function readyCreateButton(name = 'Create stage') {
  const button = await screen.findByRole('button', { name })
  // Account text and button labels can appear before the list or request settles.
  await waitFor(() => expect(button).toBeEnabled())
  return button
}

async function createStage(title: string) {
  const button = await readyCreateButton()
  const input = screen.getByLabelText('Name a new stage')
  expect(input).toBeEnabled()
  fireEvent.change(input, { target: { value: title } })
  fireEvent.click(button)
}

it('retains an uncertain create request across transient session loss but isolates it after an account switch', async () => {
  let identity = alice
  let failNextSessionCheck = false
  const createRequests: { requestId: string; document: { title: string } }[] = []
  vi.stubGlobal('fetch', vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = new URL(String(input))
    if (url.pathname === '/api/v1/me') {
      if (failNextSessionCheck) { failNextSessionCheck = false; throw new TypeError('offline') }
      return new Response(JSON.stringify(identity))
    }
    if (url.pathname === '/api/v1/drafts' && init?.method !== 'POST') return new Response(JSON.stringify({ drafts: [], nextCursor: null }))
    if (url.pathname === '/api/v1/drafts' && init?.method === 'POST') {
      createRequests.push(JSON.parse(String(init.body)) as { requestId: string; document: { title: string } })
      if (createRequests.length === 1) throw new TypeError('response lost after create')
      return new Response(JSON.stringify({ code: 'TEMPORARY_FAILURE', message: 'Retry fixture' }), { status: 503 })
    }
    throw new Error(`Unexpected request ${url.pathname}`)
  }))

  renderApp()
  await createStage('Alice uncertain stage')
  await readyCreateButton('Retry creating stage')
  expect(createRequests).toHaveLength(1)

  failNextSessionCheck = true
  fireEvent.focus(window)
  await screen.findByText('Checking account access…')
  const privateLibrary = document.querySelector('.library-page')
  expect(privateLibrary).toHaveAttribute('hidden')
  expect(screen.queryByText('Alice uncertain stage')).not.toBeInTheDocument()

  fireEvent.focus(window)
  await waitFor(() => expect(privateLibrary).not.toHaveAttribute('hidden'))
  expect(screen.getByLabelText('Name a new stage')).toHaveValue('Alice uncertain stage')
  fireEvent.click(await readyCreateButton('Retry creating stage'))
  await screen.findByText('Retry fixture')
  expect(createRequests).toHaveLength(2)
  expect(createRequests[1]).toEqual(createRequests[0])

  identity = bob
  fireEvent.focus(window)
  await screen.findByText('bob@swaybound.test · Verified email · Signed in · Author')
  expect(screen.getByLabelText('Name a new stage')).toHaveValue('')
  await createStage('Bob separate stage')
  await screen.findByText('Retry fixture')
  expect(createRequests).toHaveLength(3)
  expect(createRequests[2].requestId).not.toBe(createRequests[0].requestId)
  expect(createRequests[2].document.title).toBe('Bob separate stage')
})

it('holds a create that succeeds while access is unavailable and opens it only after a confirmed retry', async () => {
  const identity: Account = alice
  let failNextSessionCheck = false
  const createRequests: { requestId: string; document: { title: string } }[] = []
  const delayed = deferred<Response>()
  const created = await savedDraft('Alice delayed stage', '7505b2d1-c9a8-4c46-9c7a-6e93d19d8281')
  vi.stubGlobal('fetch', vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = new URL(String(input))
    if (url.pathname === '/api/v1/me') {
      if (failNextSessionCheck) { failNextSessionCheck = false; throw new TypeError('offline') }
      return new Response(JSON.stringify(identity))
    }
    if (url.pathname === '/api/v1/drafts' && init?.method !== 'POST') return new Response(JSON.stringify({ drafts: [], nextCursor: null }))
    if (url.pathname === '/api/v1/drafts' && init?.method === 'POST') {
      createRequests.push(JSON.parse(String(init.body)) as { requestId: string; document: { title: string } })
      return createRequests.length === 1 ? delayed.promise : new Response(JSON.stringify(created))
    }
    throw new Error(`Unexpected request ${url.pathname}`)
  }))

  renderApp()
  await createStage('Alice delayed stage')
  await waitFor(() => expect(createRequests).toHaveLength(1))

  failNextSessionCheck = true
  fireEvent.focus(window)
  await screen.findByText('Checking account access…')
  const privateLibrary = document.querySelector('.library-page')
  expect(privateLibrary).toHaveAttribute('hidden')

  await act(async () => { delayed.resolve(new Response(JSON.stringify(created))) })
  // A create that lands while access is unconfirmed must neither open the private
  // editor nor forget the request, so the retry can never create a second stage.
  // The retry label appears before response/hash validation finishes. Settle the
  // held create while access is still unavailable before confirming the session.
  await waitFor(() => {
    expect(libraryState()).toEqual({ editors: [], create: 'Retry creating stage' })
    expect(privateLibrary?.querySelector('.new-stage button[type="submit"]')).toBeEnabled()
  })
  expect(privateLibrary).toHaveAttribute('hidden')
  expect(screen.getByLabelText('Name a new stage')).toHaveValue('Alice delayed stage')

  fireEvent.focus(window)
  await waitFor(() => expect(privateLibrary).not.toHaveAttribute('hidden'))
  fireEvent.click(await readyCreateButton('Retry creating stage'))
  await waitFor(() => expect(createRequests).toHaveLength(2))
  expect(createRequests[1]).toEqual(createRequests[0])
  await waitFor(() => expect(openedEditors()).toEqual(['Alice delayed stage']))
  expect(document.querySelector('.library-page')).toBeNull()
})

it('ignores a create that lands after a confirmed account switch and keeps the new account independent', async () => {
  let identity: Account = alice
  let failNextSessionCheck = false
  const createRequests: { requestId: string; document: { title: string } }[] = []
  const delayed = deferred<Response>()
  const created = await savedDraft('Alice private stage', 'c2f6a0d4-9c1f-4f2f-9a2f-18a2b0c6d111')
  vi.stubGlobal('fetch', vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = new URL(String(input))
    if (url.pathname === '/api/v1/me') {
      if (failNextSessionCheck) { failNextSessionCheck = false; throw new TypeError('offline') }
      return new Response(JSON.stringify(identity))
    }
    if (url.pathname === '/api/v1/drafts' && init?.method !== 'POST') return new Response(JSON.stringify({ drafts: [], nextCursor: null }))
    if (url.pathname === '/api/v1/drafts' && init?.method === 'POST') {
      createRequests.push(JSON.parse(String(init.body)) as { requestId: string; document: { title: string } })
      if (createRequests.length === 1) return delayed.promise
      return new Response(JSON.stringify({ code: 'TEMPORARY_FAILURE', message: 'Retry fixture' }), { status: 503 })
    }
    throw new Error(`Unexpected request ${url.pathname}`)
  }))

  renderApp()
  await createStage('Alice private stage')
  await waitFor(() => expect(createRequests).toHaveLength(1))

  failNextSessionCheck = true
  fireEvent.focus(window)
  await screen.findByText('Checking account access…')

  identity = bob
  fireEvent.focus(window)
  await screen.findByText('bob@swaybound.test · Verified email · Signed in · Author')
  await waitFor(() => expect(document.querySelector('.library-page')).not.toHaveAttribute('hidden'))
  await waitFor(() => expect(submitLabel()).toBe('Create stage'))
  expect(openedEditors()).toEqual([])
  expect(screen.getByLabelText('Name a new stage')).toHaveValue('')

  // The response arrives only once Bob is confirmed. Alice's collection is unmounted by
  // then, so this late callback must not open her private editor or touch Bob's form.
  await act(async () => { delayed.resolve(new Response(JSON.stringify(created))) })
  await act(async () => { for (let tick = 0; tick < 3; tick++) await new Promise(resolve => setTimeout(resolve, 1)) })

  expect(openedEditors()).toEqual([])
  expect(screen.queryByDisplayValue('Alice private stage')).not.toBeInTheDocument()
  expect(submitLabel()).toBe('Create stage')
  expect(screen.getByLabelText('Name a new stage')).toHaveValue('')

  await createStage('Bob independent stage')
  await screen.findByText('Retry fixture')
  expect(createRequests[1].requestId).not.toBe(createRequests[0].requestId)
  expect(createRequests[1].document.title).toBe('Bob independent stage')
})
