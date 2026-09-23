import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Workshop } from './Workshop'
import { BrowserDraft } from './view/browser-draft'
import { RecoveryStore } from './core/recovery'
import { fitViewport, zoomViewport } from './view/viewport'

function open() {
  const storage = new Map<string, string>()
  const store = new RecoveryStore({ getItem: key => storage.get(key) ?? null, setItem: (key, value) => { storage.set(key, value) }, removeItem: key => { storage.delete(key) } }, 'test', 'workshop')
  const draft = new BrowserDraft(store, async action => action())
  render(<Workshop draft={draft} />)
  return { model: draft.model, draft, store }
}
function point(x: number, y: number) {
  const view = fitViewport({ width: 800, height: 600 }, 32, 18)
  return { clientX: view.x + (x + .5) * 32 * view.scale, clientY: view.y + (y + .5) * 32 * view.scale, pointerId: 1, button: 0 }
}
function clickCell(x: number, y: number) {
  const canvas = screen.getByLabelText('Level map canvas')
  fireEvent.pointerDown(canvas, point(x, y)); fireEvent.pointerUp(canvas, point(x, y))
}
function stroke(from: [number, number], to: [number, number], cancel = false) {
  const canvas = screen.getByLabelText('Level map canvas')
  fireEvent.pointerDown(canvas, point(...from)); fireEvent.pointerMove(canvas, point(...to))
  if (cancel) fireEvent.pointerCancel(canvas, point(...to)); else fireEvent.pointerUp(canvas, point(...to))
}
beforeEach(() => {
  vi.useFakeTimers()
  vi.stubGlobal('ResizeObserver', class { observe() {} disconnect() {} })
  // jsdom has no real Canvas or pointer capture. These tests exercise DOM input
  // wiring; browser screenshots separately verify the actual renderer.
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null)
  vi.stubGlobal('PointerEvent', class extends MouseEvent { pointerId: number; constructor(type: string, init: PointerEventInit = {}) { super(type, init); this.pointerId = init.pointerId ?? 1 } })
  HTMLCanvasElement.prototype.setPointerCapture = vi.fn()
  HTMLCanvasElement.prototype.hasPointerCapture = () => true
  HTMLCanvasElement.prototype.releasePointerCapture = vi.fn()
})
afterEach(() => { cleanup(); vi.restoreAllMocks(); vi.unstubAllGlobals(); vi.useRealTimers() })

describe('Workshop input and persistence integration', () => {
  it('exports the committed focused title in both the document and filename', () => {
    const { model } = open()
    const title = screen.getByLabelText('Level title')
    act(() => title.focus())
    fireEvent.change(title, { target: { value: 'A freshly named stage' } })
    vi.stubGlobal('URL', class extends URL {
      static createObjectURL() { return 'blob:export-test' }
      static revokeObjectURL() {}
    })
    let filename = ''
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) { filename = this.download })
    fireEvent.click(screen.getByRole('button', { name: /Export JSON/ }))
    expect(model.getSnapshot().document.title).toBe('A freshly named stage')
    expect(filename).toBe('A-freshly-named-stage.v2.json')
  })

  it('places a visible Marked shore on the map without moving its mechanism and undoes the whole edit', () => {
    const { model } = open()
    fireEvent.click(screen.getByRole('button', { name: /^Folding bridge/ })); clickCell(8, 10)
    const before = model.getSnapshot().document
    const bridge = before.entities.find(item => item.kind === 'foldingBridge')!
    expect(bridge.activation).toMatchObject({ width: 3, height: 2 })
    expect(screen.getByRole('checkbox', { name: 'Marked shores' })).toBeChecked()
    fireEvent.click(screen.getByRole('button', { name: 'Place Marked shore on map' }))
    fireEvent.keyDown(screen.getByLabelText('Level map canvas'), { key: 'ArrowRight' })
    expect(model.getSnapshot().document.entities.find(item => item.id === bridge.id)).toEqual({ ...bridge, activation: { ...bridge.activation!, x: bridge.activation!.x + 1 } })
    fireEvent.click(screen.getByRole('button', { name: /Undo/ }))
    clickCell(2, 15)
    expect(model.getSnapshot().document.entities.find(item => item.id === bridge.id)).toEqual({ ...bridge, activation: { x: 2, y: 15, width: 3, height: 2 } })
    expect(screen.getByRole('button', { name: 'Select tool' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByLabelText('Area x')).toHaveValue(2)
    fireEvent.click(screen.getByRole('button', { name: /Undo/ }))
    expect(model.getSnapshot().document).toEqual(before)
  })

  it('rejects an out-of-map shore, allows a retry, and preserves a custom imported size until reset', () => {
    const { model } = open()
    let id = ''
    act(() => { id = model.place('prismWheel', { x: 6, y: 10 }); model.editEntity(id, { activation: { x: 2, y: 11, width: 5, height: 4 } }) })
    const before = model.getSnapshot().document
    fireEvent.click(screen.getByRole('button', { name: 'Place Marked shore on map' }))
    clickCell(31, 15)
    expect(model.getSnapshot().document).toBe(before)
    expect(screen.getByRole('alert')).toHaveTextContent(/activation/i)
    expect(screen.getByRole('button', { name: 'Cancel shore placement' })).toHaveAttribute('aria-pressed', 'true')
    clickCell(3, 10)
    expect(model.getSnapshot().document.entities.find(item => item.id === id)?.activation).toEqual({ x: 3, y: 10, width: 5, height: 4 })
    fireEvent.click(screen.getByRole('button', { name: 'Use standard 3 × 2 size' }))
    expect(model.getSnapshot().document.entities.find(item => item.id === id)?.activation).toEqual({ x: 3, y: 12, width: 3, height: 2 })
  })

  it('keeps moving boarding areas custom-sized and cancels shore placement without editing', () => {
    const { model } = open()
    fireEvent.click(screen.getByRole('button', { name: /^Sway ferry/ })); clickCell(6, 10)
    const before = model.getSnapshot().document
    expect(screen.queryByRole('button', { name: 'Use standard 3 × 2 size' })).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Place Marked shore on map' }))
    fireEvent.keyDown(screen.getByLabelText('Level map canvas'), { key: 'Escape' })
    expect(model.getSnapshot().document).toBe(before)
    expect(screen.getByRole('button', { name: 'Select tool' })).toHaveAttribute('aria-pressed', 'true')
  })

  it('offers the new prefabs and retains imported compass beacon editing outside the palette', () => {
    const { model } = open()
    const palette = within(screen.getByRole('complementary', { name: 'Tile palette' }))
    expect(palette.getByRole('button', { name: /^Sway ferry/ })).toBeInTheDocument()
    expect(palette.getByRole('button', { name: /^Tilt elevator/ })).toBeInTheDocument()
    expect(palette.getByRole('button', { name: /^Prism bridge/ })).toBeInTheDocument()
    expect(palette.queryByRole('button', { name: /^Compass windmill/ })).not.toBeInTheDocument()
    act(() => { model.place('compassBeacon', { x: 7, y: 8 }) })
    expect(screen.getByRole('heading', { name: 'Compass windmill' })).toBeInTheDocument()
    expect(screen.getByText(/Legacy compass beacon/)).toBeInTheDocument()
    const target = screen.getByLabelText(/Heading target/)
    fireEvent.change(target, { target: { value: '500' } }); fireEvent.blur(target)
    const saved = JSON.stringify(model.getSnapshot().document)
    act(() => { model.replace(JSON.parse(saved)) })
    expect(JSON.stringify(model.getSnapshot().document)).toBe(saved)
    expect(model.getSnapshot().document.entities.find(entity => entity.kind === 'compassBeacon')?.parameters.target).toBe(500)
  })

  it('moves the ferry and boarding area when its first track point is edited in the inspector', () => {
    const { model } = open()
    fireEvent.click(screen.getByRole('button', { name: /^Sway ferry/ })); clickCell(6, 10)
    expect(screen.getByText(/return the phone to neutral/)).toBeInTheDocument()
    const pointOne = screen.getByLabelText('Point 1 column')
    fireEvent.change(pointOne, { target: { value: '7' } }); fireEvent.blur(pointOne)
    const ferry = model.getSnapshot().document.entities.find(entity => entity.kind === 'ferryPlatform')!
    expect(ferry.x).toBe(7); expect(ferry.track).toEqual([{ x: 7, y: 10 }, { x: 12, y: 10 }])
    expect(ferry.activation).toEqual({ x: 7, y: 8, width: 3, height: 2 })
    expect(screen.getByLabelText('Column')).toHaveValue(7)
  })

  it('commits a still-focused title before a session/navigation flush and prompts on an unflushed closing edit', async () => {
    const { draft, store, model } = open()
    await act(() => vi.advanceTimersByTimeAsync(250))
    const title = screen.getByRole('textbox', { name: 'Level title' })
    act(() => title.focus())
    fireEvent.change(title, { target: { value: 'Still focused at account switch' } })
    expect(model.getSnapshot().document.title).not.toBe('Still focused at account switch')
    await act(async () => { expect(await draft.flush()).toBe(true) })
    expect(store.load().record?.document.title).toBe('Still focused at account switch')
    const nextTitle = screen.getByRole('textbox', { name: 'Level title' })
    act(() => nextTitle.focus())
    fireEvent.change(nextTitle, { target: { value: 'Closing edit' } })
    const unload = new Event('beforeunload', { cancelable: true })
    fireEvent(window, unload)
    expect(unload.defaultPrevented).toBe(true)
    expect(model.getSnapshot().document.title).toBe('Closing edit')
    expect(store.load().record?.document.title).toBe('Still focused at account switch')
  })
  it('draws one continuous command, undoes it and restores the acknowledged local copy', async () => {
    const { model, store } = open()
    expect(screen.getByRole('link', { name: 'Swaybound workshop' })).toBeInTheDocument()
    stroke([4, 10], [10, 10])
    expect(model.getSnapshot().revision).toBe(1)
    expect(model.getSnapshot().document.terrain.slice(324, 331)).toEqual(Array(7).fill('solid'))
    await act(() => vi.advanceTimersByTimeAsync(250))
    expect(screen.getByRole('status')).toHaveTextContent('Recovery copy saved')
    expect(new BrowserDraft(store, async action => action()).model.getSnapshot().document).toEqual(model.getSnapshot().document)
    fireEvent.click(screen.getByRole('button', { name: /Undo/ }))
    expect(model.getSnapshot().document.terrain[324]).toBe('empty')
    fireEvent.click(screen.getByRole('button', { name: /Redo/ }))
    expect(model.getSnapshot().document.terrain[324]).toBe('solid')
  })
  it('cancels interrupted strokes and rejects painting through a component without partial edits', () => {
    const { model } = open(); const initial = model.getSnapshot().document
    stroke([3, 7], [8, 7], true)
    expect(model.getSnapshot().document).toBe(initial)
    stroke([1, 16], [5, 16])
    expect(model.getSnapshot().document).toBe(initial)
    expect(screen.getByRole('alert')).toHaveTextContent(/terrain/i)
  })
  it('places a multi-cell sensor, commits numeric properties, moves the whole track and preserves text shortcuts', () => {
    const { model } = open()
    fireEvent.click(screen.getByRole('button', { name: /^Tilt rail/ })); clickCell(6, 10)
    const rail = model.getSnapshot().document.entities.find(item => item.kind === 'railPlatform')!
    expect(rail.width).toBe(3); expect(rail.track).toEqual([{ x: 6, y: 10 }, { x: 12, y: 10 }])
    const speed = screen.getByLabelText(/Maximum speed/)
    fireEvent.change(speed, { target: { value: '128' } }); fireEvent.blur(speed)
    expect(model.getSnapshot().document.entities.find(item => item.id === rail.id)?.parameters.speed).toBe(128)
    fireEvent.click(screen.getByRole('button', { name: 'Select tool' })); stroke([7, 10], [9, 10])
    const moved = model.getSnapshot().document.entities.find(item => item.id === rail.id)!
    expect(moved.x).toBe(8); expect(moved.track[1].x).toBe(14); expect(moved.activation!.x).toBe(rail.activation!.x + 2)
    const title = screen.getByLabelText('Level title'); fireEvent.change(title, { target: { value: 'BRUSH' } }); fireEvent.keyDown(title, { key: 'b' })
    expect(screen.getByRole('button', { name: 'Select tool' })).toHaveAttribute('aria-pressed', 'true')
    fireEvent.blur(title); expect(model.getSnapshot().document.title).toBe('BRUSH')
  })
  it('places and inspects a folding bridge through the real palette and numeric/choice controls', () => {
    const { model } = open()
    fireEvent.click(screen.getByRole('button', { name: /^Folding bridge/ })); clickCell(8, 10)
    const bridge = model.getSnapshot().document.entities.find(item => item.kind === 'foldingBridge')!
    const length = screen.getByLabelText('Bridge length')
    fireEvent.change(length, { target: { value: '6' } }); fireEvent.blur(length)
    fireEvent.change(screen.getByLabelText('Fold direction'), { target: { value: 'left' } })
    expect(model.getSnapshot().document.entities.find(item => item.id === bridge.id)).toMatchObject({ width: 6, parameters: { foldDirection: 'left' } })
    fireEvent.click(screen.getByRole('button', { name: 'Select tool' })); clickCell(13, 5)
    expect(model.getSnapshot().selectedIds).toEqual([bridge.id])
    expect(screen.getByText(/Put the activation area on a solid shore/)).toBeInTheDocument()
  })
  it('copies a tile region, pastes it at a clicked destination and can undo a fresh sheet', () => {
    const { model } = open()
    stroke([4, 9], [7, 9]); fireEvent.click(screen.getByRole('button', { name: 'Select tool' })); stroke([4, 9], [7, 9])
    fireEvent.click(screen.getByRole('button', { name: 'Copy' })); expect(screen.getByRole('alert')).toHaveTextContent('Copied 4 × 1')
    fireEvent.click(screen.getByRole('button', { name: 'Paste' })); clickCell(13, 10)
    expect(model.getSnapshot().document.terrain.slice(333, 337)).toEqual(Array(4).fill('solid'))
    const previous = model.getSnapshot().document
    fireEvent.click(screen.getByRole('button', { name: 'New sheet' })); expect(model.getSnapshot().document.entities).toHaveLength(0)
    fireEvent.click(screen.getByRole('button', { name: /Undo/ })); expect(model.getSnapshot().document).toEqual(previous)
  })
  it('connects compatible signal ports and removes the connection with its component', () => {
    const { model } = open()
    fireEvent.click(screen.getByRole('button', { name: /^Prism wheel/ })); clickCell(5, 10)
    fireEvent.click(screen.getByRole('button', { name: /^Paper gate/ })); clickCell(20, 10)
    const select = screen.getByLabelText('open signal source')
    const source = model.getSnapshot().document.entities.find(item => item.kind === 'prismWheel')!
    fireEvent.change(select, { target: { value: `${source.id}/active` } })
    expect(model.getSnapshot().document.links).toHaveLength(1)
    expect(within(select).getAllByRole('option')).toHaveLength(2)
    fireEvent.click(screen.getByRole('button', { name: 'Delete component' }))
    expect(model.getSnapshot().document.links).toHaveLength(0)
    fireEvent.click(screen.getByRole('button', { name: /Undo/ })); expect(model.getSnapshot().document.links).toHaveLength(1)
  })
  it('keeps zoom anchored and bounded', () => {
    const original = { x: 20, y: 35, scale: 1 }; const anchor = { x: 120, y: 100 }
    const zoomed = zoomViewport(original, 2, anchor)
    expect((anchor.x - zoomed.x) / zoomed.scale).toBe((anchor.x - original.x) / original.scale)
    expect((anchor.y - zoomed.y) / zoomed.scale).toBe((anchor.y - original.y) / original.scale)
    expect(zoomViewport(original, 100, anchor).scale).toBe(3)
    expect(zoomViewport(original, .0001, anchor).scale).toBe(.15)
  })
  it('includes the release cell even without a final pointer move event', () => {
    const { model } = open(); const canvas = screen.getByLabelText('Level map canvas')
    fireEvent.pointerDown(canvas, point(4, 8)); fireEvent.pointerUp(canvas, point(8, 8))
    expect(model.getSnapshot().document.terrain.slice(260, 265)).toEqual(Array(5).fill('solid'))
    expect(model.getSnapshot().revision).toBe(1)
  })
  it('rejects malformed file contents without replacing the current document', async () => {
    const { model } = open(); const initial = model.getSnapshot().document
    const file = new File(['{"schemaVersion":99}'], 'broken.json', { type: 'application/json' })
    Object.defineProperty(file, 'text', { value: async () => '{"schemaVersion":99}' })
    await act(async () => { fireEvent.change(screen.getByLabelText('Import level JSON'), { target: { files: [file] } }) })
    expect(model.getSnapshot().document).toBe(initial)
    expect(screen.getByRole('alert')).toHaveTextContent(/schemaVersion/)
  })
})
