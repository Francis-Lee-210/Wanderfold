import { render } from '../test/router'
import { act, cleanup, fireEvent, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Workshop } from './Workshop'
import { BrowserDraft, blankSheet } from './view/browser-draft'
import { RecoveryStore } from './core/recovery'
import { fitViewport, TILE } from './view/viewport'
import { denseBoundaryMap } from './core/boundary-resize.fixtures'
import { importLegacyPaint } from './core/web-test-documents'

vi.mock('../desktop-playtest', () => ({ DesktopPlaytest: () => null }))
function open(document = blankSheet()) {
  const data = new Map<string, string>()
  const store = new RecoveryStore({ getItem: key => data.get(key) ?? null, setItem: (key, value) => { data.set(key, value) }, removeItem: key => { data.delete(key) } }, 'test', 'boundary')
  const draft = new BrowserDraft(store, async action => action(), { document, baseRevision: null })
  render(<Workshop draft={draft} />)
  fireEvent.click(screen.getByText(/^Map size/, { selector: 'summary' })); fireEvent.click(screen.getByText('Advanced', { selector: 'summary' }))

  return draft.model
}
function field(name: string, value: number) { fireEvent.change(screen.getByLabelText(name), { target: { value: String(value) } }) }
beforeEach(() => {
  vi.useFakeTimers()
  vi.stubGlobal('ResizeObserver', class { observe() {} disconnect() {} })
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null)
  vi.stubGlobal('PointerEvent', class extends MouseEvent { pointerId: number; constructor(type: string, init: PointerEventInit = {}) { super(type, init); this.pointerId = init.pointerId ?? 1 } })
  for (const type of [HTMLButtonElement, HTMLCanvasElement]) {
    type.prototype.setPointerCapture = vi.fn(); type.prototype.hasPointerCapture = () => true; type.prototype.releasePointerCapture = vi.fn()
  }
})
afterEach(() => { cleanup(); vi.restoreAllMocks(); vi.unstubAllGlobals(); vi.useRealTimers() })
describe('staged boundary editing', () => {
  it('stages four-sided additions and fit without changing the model, then cancels cleanly', () => {
    const model = open(), before = model.getSnapshot()
    fireEvent.click(screen.getByRole('button', { name: 'Add left' }))
    fireEvent.click(screen.getByRole('button', { name: 'Add top' }))
    expect(screen.getByLabelText('Boundary left')).toHaveValue(-4)
    expect(screen.getByLabelText('Boundary top')).toHaveValue(-4)
    expect(screen.getByLabelText('Map columns')).toHaveValue(36)
    expect(screen.getByLabelText('Map rows')).toHaveValue(22)
    expect(model.getSnapshot()).toBe(before)
    fireEvent.click(screen.getByRole('button', { name: 'Cancel resize' }))
    expect(screen.getByLabelText('Boundary left')).toHaveValue(0)
    expect(screen.queryByRole('button', { name: 'Resize left boundary' })).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Fit to content' }))
    expect(screen.getByLabelText('Map columns')).toHaveValue(20)
    expect(screen.getByLabelText('Map rows')).toHaveValue(16)
    expect(model.getSnapshot()).toBe(before)
    fireEvent.click(screen.getByRole('button', { name: 'Cancel resize' }))
    expect(model.getSnapshot()).toBe(before)
  })
  it('applies an equal-size origin translation once and keeps the selected component', () => {
    const model = open(); let id = ''
    act(() => { id = model.place('checkpoint', { x: 4, y: 4 }); model.select([id]) })
    const before = model.getSnapshot()
    field('Boundary left', -2); field('Boundary top', -1)
    fireEvent.click(screen.getByRole('button', { name: 'Preview size' }))
    expect(model.getSnapshot()).toBe(before)
    fireEvent.click(screen.getByRole('button', { name: 'Apply resize' }))
    expect(model.getSnapshot().revision).toBe(before.revision + 1)
    expect(model.getSnapshot().selectedIds).toEqual([id])
    expect(model.getSnapshot().document.entities[0]).toMatchObject({ x: 6, y: 5 })
    act(() => { model.undo() })
    expect(model.getSnapshot().document).toEqual(before.document)
  })
  it('snaps pointer handles to the grid and requires Apply before publishing the drag', () => {
    const model = open(), before = model.getSnapshot(), tile = TILE * fitViewport({ width: 800, height: 600 }, 32, 18).scale
    fireEvent.click(screen.getAllByRole('button', { name: 'Adjust map size' })[0])
    const handle = screen.getByRole('button', { name: 'Resize left boundary' })
    fireEvent.pointerDown(handle, { pointerId: 3, button: 0, clientX: 100, clientY: 100 })
    fireEvent.pointerMove(handle, { pointerId: 3, clientX: 100 - 2.4 * tile, clientY: 100 })
    fireEvent.pointerUp(handle, { pointerId: 3, clientX: 100 - 2.4 * tile, clientY: 100 })
    expect(screen.getByLabelText('Boundary left')).toHaveValue(-2)
    expect(screen.getByLabelText('Map columns')).toHaveValue(34)
    expect(model.getSnapshot()).toBe(before)
    fireEvent.click(screen.getByRole('button', { name: 'Apply resize' }))
    expect(model.getSnapshot().document.dimensions.width).toBe(34)
    expect(model.getSnapshot().revision).toBe(before.revision + 1)
  })
  it('offers keyboard-equivalent handles and cancels pointer loss or Escape without an edit', () => {
    const model = open(), before = model.getSnapshot()
    fireEvent.click(screen.getAllByRole('button', { name: 'Adjust map size' })[0])
    let handle = screen.getByRole('button', { name: 'Resize top-left boundary' })
    fireEvent.keyDown(handle, { key: 'ArrowLeft', shiftKey: true })
    fireEvent.keyDown(handle, { key: 'ArrowUp' })
    expect(screen.getByLabelText('Boundary left')).toHaveValue(-10)
    expect(screen.getByLabelText('Boundary top')).toHaveValue(-1)
    expect(model.getSnapshot()).toBe(before)
    fireEvent.keyDown(handle, { key: 'Escape' })
    expect(screen.getByLabelText('Boundary left')).toHaveValue(0)
    fireEvent.click(screen.getAllByRole('button', { name: 'Adjust map size' })[0])
    handle = screen.getByRole('button', { name: 'Resize left boundary' })
    fireEvent.pointerDown(handle, { pointerId: 4, button: 0, clientX: 100, clientY: 100 })
    fireEvent.pointerMove(handle, { pointerId: 4, clientX: 50, clientY: 100 })
    fireEvent.lostPointerCapture(handle, { pointerId: 4 })
    expect(screen.getByLabelText('Boundary left')).toHaveValue(0)
    expect(model.getSnapshot()).toBe(before)
  })
  it('refreshes a stale preview and separately confirms paint lost beyond left/top and right/bottom boundaries', () => {
    const model = open()
    act(() => {
      model.paint([{ x: 0, y: 0 }], { layer: 'terrain', value: 'solid' })
      importLegacyPaint(model, [{ x: 31, y: 17 }], { layer: 'back', value: 'cloud' })
      importLegacyPaint(model, [{ x: 1, y: 17 }], { layer: 'front', value: 'star' })
    })
    field('Boundary left', 2); field('Boundary top', 2); field('Map columns', 16); field('Map rows', 12)
    fireEvent.click(screen.getByRole('button', { name: 'Preview size' }))
    act(() => { model.setTitle('New revision') })
    const before = model.getSnapshot()
    fireEvent.click(screen.getByRole('button', { name: 'Apply resize' }))
    expect(screen.getAllByRole('alert').some(item => item.textContent?.includes('map changed after this preview'))).toBe(true)
    expect(model.getSnapshot()).toBe(before)
    fireEvent.click(screen.getByRole('button', { name: 'Apply resize' }))
    expect(screen.getByRole('dialog')).toHaveTextContent('Terrain cells removed: 1')
    expect(screen.getByRole('dialog')).toHaveTextContent('Rear decoration cells removed: 1')
    expect(screen.getByRole('dialog')).toHaveTextContent('Front decoration cells removed: 1')
    fireEvent.click(screen.getByRole('button', { name: 'Confirm resize' }))
    expect(model.getSnapshot().revision).toBe(before.revision + 1)
    act(() => { model.undo() }); expect(model.getSnapshot().document).toEqual(before.document)
  })
  // The near-512 KiB fixture exercises full validation and rendering under parallel CI load.
  // Keep its byte-limit assertions intact while allowing more than the default five seconds.
  it('reports a stale preview that exceeds the byte budget after later content edits', () => {
    const dense = denseBoundaryMap(1236)
    const model = open({ ...dense, assetPackId: 'glowworm-gouache-v1', themeId: 'glowworm-outdoor' })
    act(() => { model.undo() }) // Preserve the byte-ceiling fixture by undoing its explicit moving-mechanism upgrade.
    field('Map columns', 1365)
    fireEvent.click(screen.getByRole('button', { name: 'Preview size' }))
    expect(screen.getByRole('button', { name: 'Apply resize' })).toBeEnabled()
    act(() => { model.setTitle('界'.repeat(80)) })
    const before = model.getSnapshot()
    fireEvent.click(screen.getByRole('button', { name: 'Apply resize' }))
    expect(screen.getAllByRole('alert').some(item => item.textContent?.includes('512 KiB'))).toBe(true)
    expect(screen.getByRole('button', { name: 'Apply resize' })).toBeDisabled()
    expect(model.getSnapshot()).toBe(before)
  }, 15_000)
  it('keeps invalid and true no-op previews out of history', () => {
    const model = open(), before = model.getSnapshot()
    fireEvent.change(screen.getByLabelText('Boundary left'), { target: { value: '' } })
    fireEvent.click(screen.getByRole('button', { name: 'Preview size' }))
    expect(screen.getAllByText(/Map boundaries must use safe whole-number/).some(item => item.getAttribute('role') === 'alert')).toBe(true)
    expect(screen.getByRole('button', { name: 'Apply resize' })).toBeDisabled()
    fireEvent.click(screen.getByRole('button', { name: 'Cancel resize' }))
    fireEvent.click(screen.getByRole('button', { name: 'Preview size' }))
    fireEvent.click(screen.getByRole('button', { name: 'Apply resize' }))
    expect(model.getSnapshot()).toBe(before)
    expect(model.undo()).toBe(false)
  })
})
