import { act, cleanup, fireEvent, screen, within } from '@testing-library/react'
import { render } from '../test/router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Workshop } from './Workshop'
import { BrowserDraft, blankSheet } from './view/browser-draft'
import { RecoveryStore } from './core/recovery'
import { fitViewport } from './view/viewport'

vi.mock('../desktop-playtest', () => ({ DesktopPlaytest: ({ launcherLabel }: { launcherLabel?: string }) => <button>{launcherLabel ?? 'Play here'}</button> }))
let width = 1280
beforeEach(() => {
  width = 1280
  vi.useFakeTimers()
  vi.stubGlobal('ResizeObserver', class { observe() {} disconnect() {} })
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null)
  vi.stubGlobal('PointerEvent', class extends MouseEvent { pointerId: number; constructor(type: string, init: PointerEventInit = {}) { super(type, init); this.pointerId = init.pointerId ?? 1 } })
  HTMLCanvasElement.prototype.setPointerCapture = vi.fn(); HTMLCanvasElement.prototype.hasPointerCapture = () => true; HTMLCanvasElement.prototype.releasePointerCapture = vi.fn()
  vi.spyOn(HTMLCanvasElement.prototype, 'getBoundingClientRect').mockReturnValue({ x: 0, y: 0, left: 0, top: 0, right: 800, bottom: 600, width: 800, height: 600, toJSON: () => ({}) })
  vi.stubGlobal('matchMedia', (query: string) => ({ matches: query === '(max-width: 899px)' ? width < 900 : query === '(max-width: 1099px)' && width < 1100 }))
})
afterEach(() => { cleanup(); vi.restoreAllMocks(); vi.unstubAllGlobals(); vi.useRealTimers() })
function open() {
  const values = new Map<string, string>()
  const draft = new BrowserDraft(new RecoveryStore({ getItem: key => values.get(key) ?? null, setItem: (key, value) => { values.set(key, value) }, removeItem: key => { values.delete(key) } }, 'layout', 'stage'), async action => action(), { document: blankSheet('Layout stage'), baseRevision: null })
  render(<Workshop draft={draft} primaryActions={<><button>Save draft</button><button>Saved Versions</button></>} fileActions={<button>Duplicate level</button>} playActions={<button>On phone</button>} shareActions={<button>Publish</button>} />)
  return draft.model
}
function resize(next: number) { width = next; act(() => { window.dispatchEvent(new Event('resize')) }) }
function summary(label: string) { return screen.getByText(label, { selector: 'summary' }) }
function openMapAdvanced() {
  const mapSize = screen.getByText(/^Map size/, { selector: 'summary' })
  fireEvent.click(mapSize)
  fireEvent.click(within(mapSize.closest('details')!).getByText('Advanced', { selector: 'summary' }))
}

describe('compact editor presentation', () => {
  it('keeps save and versions direct with both play destinations in a common menu', () => {
    open()
    for (const label of ['Save draft', 'Saved Versions']) expect(screen.getByRole('button', { name: label }).closest('details')).toBeNull()
    expect(summary('Play').closest('details')).not.toHaveAttribute('open')
    fireEvent.click(summary('Play'))
    for (const label of ['On this computer', 'On phone']) expect(within(summary('Play').closest('details')!).getByRole('button', { name: label })).toBeInTheDocument()
    fireEvent.keyDown(summary('Play'), { key: 'Escape' })
    expect(summary('File').closest('details')).not.toHaveAttribute('open')
    expect(summary('Share').closest('details')).not.toHaveAttribute('open')
    expect(summary('Help').closest('details')).not.toHaveAttribute('open')
    fireEvent.click(summary('File'))
    for (const label of ['Export JSON', 'Import JSON', 'New sheet', 'Duplicate level']) expect(within(summary('File').closest('details')!).getByRole('button', { name: label })).toBeInTheDocument()
    summary('File').focus(); fireEvent.keyDown(summary('File'), { key: 'Escape' })
    expect(summary('File').closest('details')).not.toHaveAttribute('open')
    expect(summary('File')).toHaveFocus()
    fireEvent.click(summary('Help'))
    expect(screen.getByRole('button', { name: 'First level guide' })).toBeInTheDocument()
  })

  it('keeps map size collapsed and preserves field, search, selection, canvas and history across sidebar and viewport switches', () => {
    resize(1000)
    const model = open()
    const palette = screen.getByRole('complementary', { name: 'Tile palette' })
    const inspector = screen.getByRole('complementary', { name: 'Map inspector' })
    expect(palette).not.toHaveAttribute('inert')
    expect(inspector).toHaveAttribute('inert')
    expect(screen.getByText(/^Map size/, { selector: 'summary' }).closest('details')).not.toHaveAttribute('open')
    fireEvent.change(screen.getByRole('searchbox', { name: 'Search palette' }), { target: { value: 'lantern' } })
    let id = ''
    act(() => { id = model.place('checkpoint', { x: 8, y: 8 }); model.select([id]); model.setTitle('History title'); model.undo() })
    expect(screen.getByRole('tab', { name: 'Details' })).toHaveAttribute('aria-selected', 'true')
    expect(palette).toHaveAttribute('inert'); expect(inspector).not.toHaveAttribute('inert')
    openMapAdvanced()
    fireEvent.click(inspector.querySelector('.inspector-advanced > summary')!)
    const columns = screen.getByLabelText('Map columns')
    fireEvent.change(columns, { target: { value: '48' } })
    const column = screen.getByLabelText('Column')
    fireEvent.change(column, { target: { value: '100' } }); fireEvent.blur(column)
    expect(column).toHaveValue(100)
    expect(column).toHaveAttribute('aria-invalid', 'true')
    const canvas = screen.getByLabelText('Level map canvas'), before = model.getSnapshot()
    fireEvent.click(screen.getByRole('tab', { name: 'Palette' }))
    fireEvent.click(screen.getByRole('button', { name: 'Select tool' }))
    const view = fitViewport({ width: 800, height: 600 }, 32, 18)
    const point = { clientX: view.x + 8.5 * 32 * view.scale, clientY: view.y + 8.5 * 32 * view.scale, pointerId: 1, button: 0 }
    fireEvent.pointerDown(canvas, point); fireEvent.pointerUp(canvas, point)
    expect(screen.getByRole('tab', { name: 'Details' })).toHaveAttribute('aria-selected', 'true')
    resize(899)
    expect(screen.getByRole('toolbar', { name: 'Editing tools' })).toHaveAttribute('inert')
    expect(palette).toHaveAttribute('inert'); expect(inspector).toHaveAttribute('inert')
    expect(summary('File').closest('details')).toHaveAttribute('open')
    expect(screen.getByRole('button', { name: 'Export JSON' })).toBeInTheDocument()
    resize(1100)
    expect(palette).not.toHaveAttribute('inert'); expect(inspector).not.toHaveAttribute('inert')
    expect(screen.getByLabelText('Level map canvas')).toBe(canvas)
    expect(screen.getByLabelText('Column')).toBe(column); expect(column).toHaveValue(100)
    expect(columns).toHaveValue(48)
    expect(screen.getByRole('searchbox', { name: 'Search palette' })).toHaveValue('lantern')
    expect(model.getSnapshot()).toBe(before); expect(model.getSnapshot().selectedIds).toEqual([id])
    act(() => model.redo()); expect(model.getSnapshot().document.title).toBe('History title')
  })

  it('shows selected properties before map size, retains invalid entries and commits only a valid finished value', () => {
    const model = open(); act(() => { model.select([model.place('checkpoint', { x: 8, y: 8 })]) })
    const inspector = screen.getByRole('complementary', { name: 'Map inspector' })
    const placement = within(inspector).getByRole('heading', { name: 'Placement' })
    const mapSize = screen.getByText(/^Map size/, { selector: 'summary' })
    expect(placement.compareDocumentPosition(mapSize) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    const column = screen.getByLabelText('Column'), before = model.getSnapshot()
    fireEvent.change(column, { target: { value: '99' } }); fireEvent.blur(column)
    expect(column).toHaveValue(99); expect(model.getSnapshot()).toBe(before)
    expect(screen.getByRole('alert')).toHaveTextContent('Enter a whole number from 0 to 31')
    fireEvent.change(column, { target: { value: '10' } })
    expect(model.getSnapshot()).toBe(before)
    fireEvent.blur(column)
    expect(model.getSnapshot().revision).toBe(before.revision + 1)
    expect(model.getSnapshot().document.entities[0].x).toBe(10)
    fireEvent.change(column, { target: { value: '99' } }); fireEvent.keyDown(column, { key: 'Escape' })
    expect(column).toHaveValue(10); expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    fireEvent.click(mapSize); fireEvent.click(screen.getAllByRole('button', { name: 'Adjust map size' })[0])
    fireEvent.click(mapSize)
    expect(mapSize.closest('details')).not.toHaveAttribute('open')
    expect(screen.getByRole('button', {name: 'Resize left boundary'})).toBeInTheDocument()
  })

  it.each([
    ['Boundary left', '1.5'], ['Boundary top', ''], ['Map columns', '15'], ['Map rows', '11'], ['Fit margin', '-1'], ['Add space cells', '0'],
  ])('retains invalid %s input with a described inline error and no model transaction', (label, value) => {
    const model = open(), before = model.getSnapshot()
    openMapAdvanced()
    const input = screen.getByLabelText(label)
    fireEvent.change(input, { target: { value } }); fireEvent.blur(input)
    expect(input).toHaveValue(value ? Number(value) : null)
    expect(input).toHaveAttribute('aria-invalid', 'true')
    const error = document.getElementById(input.getAttribute('aria-describedby')!)
    expect(error).toHaveAttribute('role', 'alert'); expect(error).toHaveTextContent(/Enter a/)
    expect(model.getSnapshot()).toBe(before)
  })

  it('moves tool focus with arrows and leaves map selection and history unchanged for keys on editor controls', () => {
    const model = open(); act(() => { model.select([model.place('checkpoint', { x: 8, y: 8 })]) })
    const before = model.getSnapshot(), select = screen.getByRole('button', { name: 'Select tool' })
    select.focus(); fireEvent.keyDown(select, { key: 'ArrowRight' })
    const brush = screen.getByRole('button', { name: 'Brush tool' })
    expect(brush).toHaveFocus(); expect(model.getSnapshot()).toBe(before)
    fireEvent.keyDown(brush, { key: 'Delete' }); fireEvent.keyDown(brush, { key: 'z', ctrlKey: true })
    expect(model.getSnapshot()).toBe(before)
    const save = screen.getByRole('button', { name: 'Save draft' })
    save.focus(); fireEvent.keyDown(save, { key: 'ArrowLeft' }); fireEvent.keyDown(save, { key: 'z', metaKey: true })
    expect(model.getSnapshot()).toBe(before)
    openMapAdvanced()
    fireEvent.change(screen.getByLabelText('Map columns'), { target: { value: '48' } })
    fireEvent.click(screen.getByRole('button', { name: 'Preview size' }))
    save.focus(); fireEvent.keyDown(save, { key: 'Escape' })
    expect(screen.getByLabelText('Map columns')).toHaveValue(48)
    expect(screen.getByRole('button', { name: 'Resize left boundary' })).toBeInTheDocument()
  })
})
