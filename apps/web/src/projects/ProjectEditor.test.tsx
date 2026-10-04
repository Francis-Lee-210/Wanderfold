import { render } from '../test/router'
import { useEffect } from 'react'
import type { ReactNode } from 'react'
import { act, cleanup, fireEvent, screen, waitFor } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { blankSheet } from '../editor/view/browser-draft'
import type { BrowserDraft } from '../editor/view/browser-draft'
import type { Account, ServerDraft } from './api'
import { LocalApi } from './api'
import { ProjectEditor } from './ProjectEditor'

vi.mock('../editor/Workshop', () => ({
  Workshop: ({ draft, navigation, primaryActions, fileActions, playActions, shareActions }: { draft: BrowserDraft; navigation: ReactNode; primaryActions?: ReactNode; fileActions?: ReactNode; playActions?: ReactNode; shareActions?: ReactNode }) => {
    useEffect(() => draft.start(), [draft])
    return <>{navigation}{primaryActions}{fileActions}{playActions}{shareActions}</>
  },
}))
vi.mock('../playtests/PlaytestPanel', () => ({ PlaytestPanel: ({ recoveryFailed }: { recoveryFailed: boolean }) => <div role="dialog">Playtest recovery failed: {String(recoveryFailed)}</div> }))
vi.mock('../community/PublicationPanel', () => ({ PublicationPanel: ({ recoveryFailed }: { recoveryFailed: boolean }) => <div role="dialog">Publication recovery failed: {String(recoveryFailed)}</div> }))

const account: Account = { id: 'alice', name: 'Alice', email: 'alice@example.test', emailVerified: true, role: 'author' }
const record: ServerDraft = { id: '8eebeb3a-1b30-400e-8626-748884bd69ed', title: 'Saved map', document: blankSheet('Saved map'), schemaVersion: 2, revision: 1, contentHash: 'a'.repeat(64), archivedAt: null, createdAt: '2026-09-09T00:00:00Z', updatedAt: '2026-09-09T00:00:00Z' }
afterEach(() => { cleanup(); localStorage.clear() })

it('opens history panels with an explicit warning after browser recovery cannot flush', async () => {
  const view = render(<ProjectEditor account={account} record={record} onBack={() => {}} onOpen={() => {}} leaveGuardRef={{ current: null }} sessionValid />)
  fireEvent.click(screen.getByRole('button', { name: 'On phone' }))
  expect(await screen.findByText('Playtest recovery failed: true')).toBeInTheDocument()
  view.unmount()
  render(<ProjectEditor account={account} record={record} onBack={() => {}} onOpen={() => {}} leaveGuardRef={{ current: null }} sessionValid />)
  fireEvent.click(screen.getByRole('button', { name: 'Publish' }))
  expect(await screen.findByText('Publication recovery failed: true')).toBeInTheDocument()
})

it('keeps discard cancellation disabled through a delayed reload and clears recovery only after success', async () => {
  Object.defineProperty(navigator, 'locks', { configurable: true, value: { request: (_name: string, action: () => unknown) => action() } })
  const recovery = { version: 1, owner: account.id, project: record.id, generation: 0, savedAt: Date.now(), baseRevision: 0, document: blankSheet('Unsaved recovery') }
  localStorage.setItem(`swaybound:recovery:${account.id}:${record.id}:0`, JSON.stringify(recovery))
  let resolve!: (draft: ServerDraft) => void
  const get = vi.spyOn(LocalApi.prototype, 'get').mockImplementation(() => new Promise(yes => { resolve = yes }))
  const onOpen = vi.fn()
  render(<ProjectEditor account={account} record={record} onBack={() => {}} onOpen={onOpen} leaveGuardRef={{ current: null }} sessionValid />)
  fireEvent.click(await screen.findByText('Save details'))
  fireEvent.click(screen.getByRole('button', { name: 'Reload database version' }))
  fireEvent.click(screen.getByRole('button', { name: 'Discard changes and reload' }))
  await waitFor(() => expect(get).toHaveBeenCalledOnce())
  const keepEditing = screen.getByRole('button', { name: 'Keep editing' })
  expect(keepEditing).toBeDisabled()
  fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' })
  expect(screen.getByRole('dialog')).toBeInTheDocument()
  expect(localStorage.getItem(`swaybound:recovery:${account.id}:${record.id}:0`)).not.toBeNull()
  await act(async () => { resolve(record) })
  await waitFor(() => expect(onOpen).toHaveBeenCalledWith(record))
  expect(localStorage.getItem(`swaybound:recovery:${account.id}:${record.id}:0`)).toBeNull()
})

it('preserves the recovery copy when the confirmed database reload fails', async () => {
  Object.defineProperty(navigator, 'locks', { configurable: true, value: { request: (_name: string, action: () => unknown) => action() } })
  const recovery = { version: 1, owner: account.id, project: record.id, generation: 0, savedAt: Date.now(), baseRevision: 0, document: blankSheet('Unsaved recovery') }
  localStorage.setItem(`swaybound:recovery:${account.id}:${record.id}:0`, JSON.stringify(recovery))
  let reject!: (error: Error) => void
  vi.spyOn(LocalApi.prototype, 'get').mockImplementation(() => new Promise((_resolve, no) => { reject = no }))
  render(<ProjectEditor account={account} record={record} onBack={() => {}} onOpen={() => {}} leaveGuardRef={{ current: null }} sessionValid />)
  fireEvent.click(await screen.findByText('Save details'))
  fireEvent.click(screen.getByRole('button', { name: 'Reload database version' }))
  fireEvent.click(screen.getByRole('button', { name: 'Discard changes and reload' }))
  await waitFor(() => expect(screen.getByRole('button', { name: 'Keep editing' })).toBeDisabled())
  await act(async () => { reject(new Error('Database unavailable')) })
  expect((await screen.findByText('Database unavailable')).closest('[role]')).toHaveAttribute('role', 'alert')
  expect(screen.getByRole('dialog')).toBeInTheDocument()
  expect(localStorage.getItem(`swaybound:recovery:${account.id}:${record.id}:0`)).not.toBeNull()
})
