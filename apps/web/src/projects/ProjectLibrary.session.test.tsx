import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import App from '../App'

const alice = { id: 'alice', name: 'Alice', email: 'alice@swaybound.test', emailVerified: true, role: 'author' }
const bob = { id: 'bob', name: 'Bob', email: 'bob@swaybound.test', emailVerified: true, role: 'author' }

afterEach(() => { cleanup(); vi.restoreAllMocks(); vi.unstubAllGlobals(); history.replaceState(null, '', '/') })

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

  render(<App />)
  await screen.findByRole('button', { name: 'Create stage' })
  fireEvent.change(screen.getByLabelText('Name a new stage'), { target: { value: 'Alice uncertain stage' } })
  fireEvent.click(screen.getByRole('button', { name: 'Create stage' }))
  await screen.findByRole('button', { name: 'Retry creating stage' })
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
  fireEvent.click(screen.getByRole('button', { name: 'Retry creating stage' }))
  await screen.findByText('Retry fixture')
  expect(createRequests[1]).toEqual(createRequests[0])

  identity = bob
  fireEvent.focus(window)
  await screen.findByText('bob@swaybound.test · Verified email · Signed in · Author')
  expect(screen.getByLabelText('Name a new stage')).toHaveValue('')
  fireEvent.change(screen.getByLabelText('Name a new stage'), { target: { value: 'Bob separate stage' } })
  fireEvent.click(screen.getByRole('button', { name: 'Create stage' }))
  await screen.findByText('Retry fixture')
  expect(createRequests[2].requestId).not.toBe(createRequests[0].requestId)
  expect(createRequests[2].document.title).toBe('Bob separate stage')
})
