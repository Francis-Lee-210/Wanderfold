import { act, cleanup, fireEvent, screen } from '@testing-library/react'
import { beforeEach, afterEach, expect, it, vi } from 'vitest'
import { renderApp } from '../test/render-app'
import { localApi } from './api'
import type { Account, ServerDraft } from './api'

// Collection behavior tests do not exercise Canvas artwork; visual checks do.
vi.mock('../editor/view/MapThumbnail', () => ({ MapThumbnail: () => null }))

// The private editor is replaced with a marker: this regression is only about whether
// account-private state can be reached at all while the session is unconfirmed.
vi.mock('./ProjectEditor', () => ({ ProjectEditor: ({ record }: { record: ServerDraft }) => <main><h1>Editing {record.title}</h1></main> }))

const alice: Account = { id: 'alice', name: 'Alice', email: 'alice@swaybound.test', emailVerified: true, role: 'author' }
beforeEach(() => { history.replaceState(null, '', '/projects') })
afterEach(() => { cleanup(); vi.restoreAllMocks(); history.replaceState(null, '', '/') })

it('does not open a created private draft while session access is unconfirmed', async () => {
  let resolveCreate!: (record: ServerDraft) => void
  const pendingCreate = new Promise<ServerDraft>(resolve => { resolveCreate = resolve })
  const me = vi.spyOn(localApi, 'me').mockResolvedValue(alice)
  vi.spyOn(localApi, 'forAccount').mockReturnValue({ list: async () => ({ drafts: [], nextCursor: null }), create: async () => pendingCreate } as unknown as ReturnType<typeof localApi.forAccount>)
  renderApp()
  await screen.findByRole('button', { name: 'Create stage' })
  fireEvent.click(screen.getByRole('button', { name: 'Create stage' }))
  me.mockRejectedValueOnce(new Error('offline'))
  fireEvent.focus(window)
  await screen.findByText('Checking account access…')
  await act(async () => { resolveCreate({ id: 'draft', title: 'Created before loss' } as ServerDraft) })
  expect(screen.queryByRole('heading', { name: 'Editing Created before loss' })).not.toBeInTheDocument()
})
