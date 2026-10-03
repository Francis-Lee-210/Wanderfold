import { render } from '../test/router'
import { act, cleanup, fireEvent, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Workshop } from '../editor/Workshop'
import { BrowserDraft } from '../editor/view/browser-draft'
import { RecoveryStore } from '../editor/core/recovery'

beforeEach(() => {
  vi.useFakeTimers(); vi.stubGlobal('ResizeObserver', class { observe() {} disconnect() {} })
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null)
})
afterEach(() => { cleanup(); vi.restoreAllMocks(); vi.unstubAllGlobals(); vi.useRealTimers() })
function open() {
  const values = new Map<string, string>()
  const draft = new BrowserDraft(new RecoveryStore({ getItem: key => values.get(key) ?? null, setItem: (key, value) => { values.set(key, value) }, removeItem: key => { values.delete(key) } }, 'learn', 'workshop'), async action => action())
  render(<Workshop draft={draft} />); fireEvent.click(screen.getByText(/^Map size/, { selector: 'summary' })); fireEvent.click(screen.getByText('Help', { selector: 'summary' })); return draft.model
}
describe('contextual guide retains Workshop state', () => {
  it('retains canvas DOM, map, selection, history, palette search and pending dimensions after navigation and Escape', () => {
    const model = open(); let id = ''
    act(() => { id = model.place('foldingBridge', { x: 10, y: 10 }); model.select([id]); model.setTitle('Guide retention'); model.undo() })
    fireEvent.change(screen.getByRole('searchbox', { name: 'Search palette' }), { target: { value: 'prism' } })
    const dimensions = screen.getByLabelText('Map columns'); fireEvent.change(dimensions, { target: { value: '48' } })
    const canvas = screen.getByLabelText('Level map canvas'); const before = model.getSnapshot()
    const trigger = screen.getByRole('button', { name: 'Help: Map size and the grid' }); trigger.focus(); fireEvent.click(trigger)
    const sidebar = screen.getByRole('complementary', { name: 'Contextual guide' })
    expect(within(sidebar).getByRole('heading', { name: 'Map size and the grid' })).toBeInTheDocument()
    fireEvent.click(within(sidebar).getByRole('button', { name: 'Undo, checkpoints and saved revisions' }))
    fireEvent.keyDown(sidebar, { key: 'Escape' })
    expect(screen.queryByRole('complementary', { name: 'Contextual guide' })).not.toBeInTheDocument()
    expect(trigger).toHaveFocus(); expect(screen.getByLabelText('Level map canvas')).toBe(canvas)
    expect(model.getSnapshot()).toBe(before); expect(model.getSnapshot().selectedIds).toEqual([id])
    expect(dimensions).toHaveValue(48); expect(screen.getByRole('searchbox', { name: 'Search palette' })).toHaveValue('prism')
    act(() => model.redo()); expect(model.getSnapshot().document.title).toBe('Guide retention')
  })
  it('routes palette, selected mechanism, sensor and save help to the matching topic', () => {
    const model = open(); act(() => { model.select([model.place('prismBridge', { x: 10, y: 10 })]) })
    const checks = [{ button: 'Help: palette', title: 'Tools, palette and selection' }, { button: 'Help: save and versions', title: 'Keep your Working Draft' }, { button: 'Help: Gold Marked shores and sensor input', title: 'Gold Marked shores and sensor input' }]
    for (const { button, title } of checks) {
      fireEvent.click(screen.getByRole('button', { name: button }))
      const sidebar = screen.getByRole('complementary', { name: 'Contextual guide' })
      expect(within(sidebar).getByRole('heading', { name: title })).toBeInTheDocument()
      fireEvent.click(within(sidebar).getByRole('button', { name: 'Close guide' }))
    }
    fireEvent.click(within(screen.getByRole('complementary', { name: 'Map inspector' })).getByRole('button', { name: 'Help: Prism bridge' }))
    expect(within(screen.getByRole('complementary', { name: 'Contextual guide' })).getByRole('heading', { name: 'Prism bridge' })).toBeInTheDocument()
  })
})
