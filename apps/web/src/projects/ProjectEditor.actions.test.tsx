import { act, cleanup, fireEvent, screen } from '@testing-library/react'
import { render } from '../test/router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ProjectEditor } from './ProjectEditor'
import { RemoteDraft } from './remote-draft'
import { BrowserDraft, blankSheet } from '../editor/view/browser-draft'
import type { Account, ServerDraft } from './api'

const panel = vi.hoisted(() => ({ returnFocus: null as null | (() => HTMLElement | null) }))
vi.mock('../desktop-playtest', () => ({ DesktopPlaytest: () => <button>Play here</button> }))
vi.mock('../playtests/PlaytestPanel', () => ({ PlaytestPanel: ({ returnFocus, onClose }: { returnFocus: () => HTMLElement | null; onClose: () => void }) => {
  panel.returnFocus = returnFocus
  return <section role="dialog" aria-label="Phone panel"><button onClick={onClose}>Close phone panel</button></section>
} }))
const account: Account = { id: 'actions-author', name: 'Author', email: 'author@example.test', emailVerified: true, role: 'author' }
const record: ServerDraft = { id: '8eebeb3a-1b30-400e-8626-748884bd69ed', title: 'Action map', document: blankSheet('Action map'), schemaVersion: 2, revision: 1, contentHash: 'a'.repeat(64), archivedAt: null, createdAt: '2026-09-09T00:00:00Z', updatedAt: '2026-09-09T00:00:00Z' }
const clipboard = Object.getOwnPropertyDescriptor(navigator, 'clipboard')
beforeEach(() => {
  vi.stubGlobal('ResizeObserver', class { observe() {} disconnect() {} })
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null)
  vi.spyOn(BrowserDraft.prototype, 'flush').mockResolvedValue(true)
})
afterEach(() => {
  cleanup(); localStorage.clear(); vi.restoreAllMocks(); vi.unstubAllGlobals(); panel.returnFocus = null
  if (clipboard) Object.defineProperty(navigator, 'clipboard', clipboard)
  else Reflect.deleteProperty(navigator, 'clipboard')
})
function open() { render(<ProjectEditor account={account} record={record} onBack={() => {}} onOpen={() => {}} leaveGuardRef={{ current: null }} sessionValid />) }
function summary(name: string) { return screen.getByText(name, { selector: 'summary' }) }

describe('grouped project actions', () => {
  it('uses the visible Share summary as the modal return-focus target after closing that menu', async () => {
    open(); fireEvent.click(summary('Share'))
    await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Phone playtest & results' })) })
    expect(screen.getByRole('dialog', { name: 'Phone panel' })).toBeInTheDocument()
    expect(summary('Share').closest('details')).not.toHaveAttribute('open')
    expect(panel.returnFocus?.()).toBe(summary('Share'))
  })
  it('announces the copied project link as success and retains the project editor', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined)
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } })
    open(); const canvas = screen.getByLabelText('Level map canvas'); fireEvent.click(summary('Share'))
    await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Copy project link' })) })
    expect(writeText).toHaveBeenCalledWith(`${location.origin}/projects/${record.id}`)
    expect(screen.getByText(/Project link copied/).closest('[role]')).toHaveAttribute('role', 'status')
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(screen.getByLabelText('Level map canvas')).toBe(canvas)
  })
  it('announces a duplicate as success and preserves the existing editor document', async () => {
    const saveCopy = vi.spyOn(RemoteDraft.prototype, 'saveCopy').mockResolvedValue({ ...record, title: 'Separate copy' })
    open(); const canvas = screen.getByLabelText('Level map canvas'); fireEvent.click(summary('File'))
    await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Duplicate level' })) })
    expect(saveCopy).toHaveBeenCalledOnce()
    expect(screen.getByText(/A separate database copy was saved as/).closest('[role]')).toHaveAttribute('role', 'status')
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(screen.getByLabelText('Level map canvas')).toBe(canvas)
    expect(screen.getByLabelText('Level title')).toHaveValue('Action map')
  })
})
