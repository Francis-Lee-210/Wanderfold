import { useEffect } from 'react'
import type { ReactNode } from 'react'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { blankSheet } from '../editor/view/browser-draft'
import type { BrowserDraft } from '../editor/view/browser-draft'
import type { Account, ServerDraft } from './api'
import { ProjectEditor } from './ProjectEditor'

vi.mock('../editor/Workshop', () => ({
  Workshop: ({ draft, navigation }: { draft: BrowserDraft; navigation: ReactNode }) => {
    useEffect(() => draft.start(), [draft])
    return <>{navigation}</>
  },
}))
vi.mock('../playtests/PlaytestPanel', () => ({ PlaytestPanel: ({ recoveryFailed }: { recoveryFailed: boolean }) => <div role="dialog">Playtest recovery failed: {String(recoveryFailed)}</div> }))
vi.mock('../community/PublicationPanel', () => ({ PublicationPanel: ({ recoveryFailed }: { recoveryFailed: boolean }) => <div role="dialog">Publication recovery failed: {String(recoveryFailed)}</div> }))

const account: Account = { id: 'alice', name: 'Alice', email: 'alice@example.test', emailVerified: true, role: 'author' }
const record: ServerDraft = { id: '8eebeb3a-1b30-400e-8626-748884bd69ed', title: 'Saved map', document: blankSheet('Saved map'), schemaVersion: 2, revision: 1, contentHash: 'a'.repeat(64), archivedAt: null, createdAt: '2026-09-09T00:00:00Z', updatedAt: '2026-09-09T00:00:00Z' }
afterEach(() => { cleanup(); localStorage.clear() })

it('opens history panels with an explicit warning after browser recovery cannot flush', async () => {
  const view = render(<ProjectEditor account={account} record={record} onBack={() => {}} onOpen={() => {}} leaveGuardRef={{ current: null }} sessionValid />)
  fireEvent.click(screen.getByRole('button', { name: 'Phone playtest & results' }))
  expect(await screen.findByText('Playtest recovery failed: true')).toBeInTheDocument()
  view.unmount()
  render(<ProjectEditor account={account} record={record} onBack={() => {}} onOpen={() => {}} leaveGuardRef={{ current: null }} sessionValid />)
  fireEvent.click(screen.getByRole('button', { name: 'Publish' }))
  expect(await screen.findByText('Publication recovery failed: true')).toBeInTheDocument()
})
