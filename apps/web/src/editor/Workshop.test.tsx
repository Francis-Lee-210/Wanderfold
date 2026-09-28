import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Workshop } from './Workshop'
import { BrowserDraft } from './view/browser-draft'
import { RecoveryStore } from './core/recovery'
import { blankSheet } from './view/browser-draft'
import type { LevelDocumentV2 } from '@journalocracy/contracts'
import { fitViewport, zoomViewport } from './view/viewport'

function open(seed?: LevelDocumentV2) {
  const storage = new Map<string, string>()
  const store = new RecoveryStore({ getItem: key => storage.get(key) ?? null, setItem: (key, value) => { storage.set(key, value) }, removeItem: key => { storage.delete(key) } }, 'test', 'workshop')
  const draft = new BrowserDraft(store, async action => action(), seed ? { document: seed, baseRevision: null } : undefined)
  render(<Workshop draft={draft} />)
  return { model: draft.model, draft, store }
}
function chooseComponent(label: string) {
  fireEvent.change(screen.getByRole('searchbox', { name: 'Search palette' }), { target: { value: label } })
  fireEvent.click(screen.getByRole('button', { name: new RegExp(`^${label}`) }))
}
function point(x: number, y: number) {
  const view = fitViewport({ width: 800, height: 600 }, 32, 18)
  return { clientX: view.x + (x + .5) * 32 * view.scale, clientY: view.y + (y + .5) * 32 * view.scale, pointerId: 1, button: 0 }
}
function clickCell(x: number, y: number) {
  const canvas = screen.getByLabelText('Level map canvas')
  fireEvent.pointerDown(canvas, point(x, y)); fireEvent.pointerUp(canvas, point(x, y))
}
function setMapSize(width: number, height: number) {
  fireEvent.change(screen.getByLabelText('Map columns'), { target: { value: String(width) } })
  fireEvent.change(screen.getByLabelText('Map rows'), { target: { value: String(height) } })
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
  HTMLButtonElement.prototype.setPointerCapture = vi.fn()
  HTMLButtonElement.prototype.hasPointerCapture = () => true
  HTMLButtonElement.prototype.releasePointerCapture = vi.fn()
  vi.spyOn(HTMLCanvasElement.prototype, 'getBoundingClientRect').mockReturnValue({ x: 0, y: 0, left: 0, top: 0, right: 800, bottom: 600, width: 800, height: 600, toJSON: () => ({}) })
})
afterEach(() => { cleanup(); vi.restoreAllMocks(); vi.unstubAllGlobals(); vi.useRealTimers() })

describe('Workshop input and persistence integration', () => {
  function dragComponent(label: string, destination: { clientX: number; clientY: number }, finish: 'up' | 'cancel' | 'outside' | 'escape' | 'lost' = 'up') {
    const palette = within(screen.getByRole('complementary', { name: 'Tile palette' }))
    fireEvent.change(palette.getByRole('searchbox', { name: 'Search palette' }), { target: { value: label } })
    const button = palette.getByRole('button', { name: new RegExp(`^${label}`) })
    fireEvent.pointerDown(button, { clientX: 40, clientY: 40, pointerId: 7, button: 0 })
    fireEvent.pointerMove(window, { ...destination, pointerId: 7 })
    if (finish === 'cancel') fireEvent.pointerCancel(window, { ...destination, pointerId: 7 })
    else if (finish === 'escape') fireEvent.keyDown(window, { key: 'Escape' })
    else if (finish === 'lost') fireEvent.lostPointerCapture(button, { pointerId: 7 })
    else if (finish === 'outside') fireEvent.pointerUp(window, { clientX: 810, clientY: 610, pointerId: 7 })
    else fireEvent.pointerUp(window, { ...destination, pointerId: 7 })
    return button
  }

  it('places one component from a searched palette result, suppresses the trailing click, and undoes once', () => {
    const { model } = open(blankSheet())
    const button = dragComponent('Rest lantern', point(8, 8))
    fireEvent.click(button)
    expect(model.getSnapshot().document.entities.filter(item => item.kind === 'checkpoint')).toMatchObject([{ x: 8, y: 8 }])
    expect(model.getSnapshot().revision).toBe(1)
    expect(screen.getByRole('button', { name: 'Brush tool' })).toHaveAttribute('aria-pressed', 'true')
    fireEvent.click(screen.getByRole('button', { name: /Undo/ }))
    expect(model.getSnapshot().document.entities).toHaveLength(0)
  })

  it('previews movement geometry from a category tab and validates the released map against current terrain', () => {
    const { model } = open(blankSheet())
    const palette = within(screen.getByRole('complementary', { name: 'Tile palette' }))
    fireEvent.click(palette.getByRole('tab', { name: 'Moving mechanisms' }))
    const button = palette.getByRole('button', { name: /^Sway ferry/ })
    fireEvent.pointerDown(button, { clientX: 40, clientY: 40, pointerId: 7, button: 0 })
    fireEvent.pointerMove(window, { ...point(7, 9), pointerId: 7 })
    expect(screen.getByText(/Track 7, 9 to 13, 9.*Marked shore 3 × 2 travels with it/)).toBeInTheDocument()
    expect(model.getSnapshot().revision).toBe(0)
    act(() => model.paint([{ x: 7, y: 9 }], { layer: 'terrain', value: 'solid' }))
    fireEvent.pointerUp(window, { ...point(7, 9), pointerId: 7 })
    expect(model.getSnapshot().document.entities).toHaveLength(0)
    expect(model.getSnapshot().revision).toBe(1)
    expect(screen.getByRole('alert')).toHaveTextContent(/map changed during this drag/i)
  })

  it('moves existing spawn and goal IDs through palette drag', () => {
    const { model } = open(blankSheet())
    for (const [kind, label, start, end] of [['playerSpawn', 'Traveller start', 4, 8], ['goal', 'Exit light', 6, 10]] as const) {
      const id = model.place(kind, { x: start, y: 8 })
      const before = model.getSnapshot().document
      dragComponent(label, point(end, 8))
      expect(model.getSnapshot().document.entities.filter(item => item.kind === kind)).toHaveLength(1)
      expect(model.getSnapshot().document.entities.find(item => item.id === id)?.x).toBe(end)
      model.undo()
      expect(model.getSnapshot().document).toEqual(before)
    }
  })

  it.each(['cancel', 'outside', 'escape', 'lost'] as const)('cancels a palette drag on %s without editing', finish => {
    const { model } = open(blankSheet())
    const before = model.getSnapshot()
    dragComponent('Rest lantern', point(8, 8), finish)
    expect(model.getSnapshot()).toBe(before)
    expect(screen.queryByText(/Drop to place Rest lantern/)).not.toBeInTheDocument()
  })

  it('stages and cancels map resizing without editing, then applies one undoable resize', () => {
    const { model } = open(blankSheet())
    const before = model.getSnapshot()
    setMapSize(40, 24)
    fireEvent.click(screen.getByRole('button', { name: 'Preview size' }))
    expect(screen.getByText('Proposed 40 × 24 · top-left fixed')).toBeInTheDocument()
    expect(model.getSnapshot()).toBe(before)
    fireEvent.click(screen.getByRole('button', { name: 'Cancel resize' }))
    expect(model.getSnapshot()).toBe(before)
    setMapSize(16, 12)
    fireEvent.click(screen.getByRole('button', { name: 'Preview size' }))
    fireEvent.click(screen.getByRole('button', { name: 'Apply resize' }))
    expect(model.getSnapshot().document.dimensions).toMatchObject({ width: 16, height: 12 })
    expect(model.getSnapshot().revision).toBe(before.revision + 1)
    model.undo()
    expect(model.getSnapshot().document).toEqual(before.document)
  })

  it('explains structural resize blockers and requires confirmation before cropping painted cells', () => {
    const { model } = open()
    setMapSize(16, 12)
    fireEvent.click(screen.getByRole('button', { name: 'Preview size' }))
    expect(screen.getByText(/Resize blocked by/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Apply resize' })).toBeDisabled()
    fireEvent.click(screen.getByRole('button', { name: 'Cancel resize' }))
    fireEvent.click(screen.getByRole('button', { name: 'New sheet' }))
    act(() => model.paint([{ x: 20, y: 9 }], { layer: 'terrain', value: 'solid' }))
    const before = model.getSnapshot()
    setMapSize(16, 12)
    fireEvent.click(screen.getByRole('button', { name: 'Preview size' }))
    expect(screen.getByText('Terrain cells removed: 1')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Apply resize' }))
    expect(screen.getByRole('dialog', { name: 'Remove painted cells?' })).toBeInTheDocument()
    expect(model.getSnapshot()).toBe(before)
    fireEvent.click(screen.getByRole('button', { name: 'Confirm resize' }))
    expect(model.getSnapshot().document.dimensions).toMatchObject({ width: 16, height: 12 })
    model.undo()
    expect(model.getSnapshot().document).toEqual(before.document)
  })

  it('shows all categories without changing the document, history, tool, or paint layer', async () => {
    const { model, draft, store } = open()
    await act(() => vi.advanceTimersByTimeAsync(250))
    const before = model.getSnapshot()
    const saved = store.load().record?.generation
    const palette = within(screen.getByRole('complementary', { name: 'Tile palette' }))
    const labels = ['Building blocks / decor', 'Journey', 'Hazards', 'Moving mechanisms', 'Sensor stations', 'Device experiments']
    expect(palette.getAllByRole('tab').map(tab => tab.textContent)).toEqual(labels)
    fireEvent.click(palette.getByRole('button', { name: 'In front' }))
    expect(palette.getByRole('button', { name: 'In front' })).toHaveAttribute('aria-pressed', 'true')
    const selectedBrush = screen.getByRole('button', { name: 'Brush tool' })
    for (const label of labels.slice(1)) {
      fireEvent.click(palette.getByRole('tab', { name: label }))
      expect(palette.getByRole('tab', { name: label })).toHaveAttribute('aria-selected', 'true')
      expect(selectedBrush).toHaveAttribute('aria-pressed', 'true')
    }
    fireEvent.click(palette.getByRole('tab', { name: labels[0] }))
    expect(palette.getByRole('button', { name: 'In front' })).toHaveAttribute('aria-pressed', 'true')
    expect(model.getSnapshot().document).toBe(before.document)
    expect(model.getSnapshot().revision).toBe(before.revision)
    expect(model.getSnapshot().undoLabel).toBe(before.undoLabel)
    expect(draft.getSnapshot().kind).toBe('saved')
    await act(() => vi.advanceTimersByTimeAsync(250))
    expect(store.load().record?.generation).toBe(saved)
  })

  it('searches displayed material and component names across categories, then restores the prior tab', () => {
    const { model } = open()
    const palette = within(screen.getByRole('complementary', { name: 'Tile palette' }))
    fireEvent.click(palette.getByRole('tab', { name: 'Hazards' }))
    const before = model.getSnapshot()
    const search = palette.getByRole('searchbox', { name: 'Search palette' })
    fireEvent.change(search, { target: { value: 'Prism' } })
    expect(palette.getByRole('button', { name: /^Prism wheel/ })).toBeInTheDocument()
    expect(palette.getByRole('button', { name: /^Prism bridge/ })).toBeInTheDocument()
    expect(palette.getByText(/Sensor stations · 1 × 1/)).toBeInTheDocument()
    fireEvent.click(palette.getByRole('button', { name: /^Prism wheel/ }))
    expect(screen.getByText('Prism wheel', { selector: '.stage-guidance strong' })).toBeInTheDocument()
    fireEvent.change(search, { target: { value: 'Earth' } })
    expect(palette.getByRole('button', { name: /Earth/ })).toBeInTheDocument()
    fireEvent.click(palette.getByRole('button', { name: /Earth/ }))
    expect(screen.getByRole('button', { name: 'Brush tool' })).toHaveAttribute('aria-pressed', 'true')
    fireEvent.change(search, { target: { value: 'Grass' } })
    expect(palette.getByRole('button', { name: /Grass/ })).toBeInTheDocument()
    fireEvent.change(search, { target: { value: 'railPlatform' } })
    expect(palette.getByText(/No palette items match/)).toBeInTheDocument()
    fireEvent.change(search, { target: { value: 'Compass windmill' } })
    expect(palette.getByText(/No palette items match/)).toBeInTheDocument()
    expect(palette.queryByRole('button', { name: /^Compass windmill/ })).not.toBeInTheDocument()
    fireEvent.click(palette.getByRole('button', { name: 'Clear search' }))
    expect(search).toHaveValue('')
    expect(palette.getByRole('tab', { name: 'Hazards' })).toHaveAttribute('aria-selected', 'true')
    expect(palette.getByRole('button', { name: /^Upward spikes/ })).toBeInTheDocument()
    expect(model.getSnapshot().document).toBe(before.document)
    expect(model.getSnapshot().revision).toBe(before.revision)
    expect(model.getSnapshot().undoLabel).toBe(before.undoLabel)
  })

  it('navigates tabs by keyboard without nudging a selected component', () => {
    const { model } = open()
    act(() => { model.place('playerSpawn', { x: 6, y: 10 }) })
    const entity = model.getSnapshot().document.entities.find(item => item.kind === 'playerSpawn')!
    act(() => model.select([entity.id]))
    const palette = within(screen.getByRole('complementary', { name: 'Tile palette' }))
    const building = palette.getByRole('tab', { name: 'Building blocks / decor' })
    act(() => building.focus())
    fireEvent.keyDown(building, { key: 'ArrowRight' })
    const journey = palette.getByRole('tab', { name: 'Journey' })
    expect(journey).toHaveFocus()
    expect(building).toHaveAttribute('aria-selected', 'true')
    fireEvent.keyDown(journey, { key: 'Enter' })
    expect(journey).toHaveAttribute('aria-selected', 'true')
    fireEvent.keyDown(journey, { key: 'End' })
    const device = palette.getByRole('tab', { name: 'Device experiments' })
    expect(device).toHaveFocus()
    fireEvent.keyDown(device, { key: ' ' })
    expect(device).toHaveAttribute('aria-selected', 'true')
    fireEvent.keyDown(device, { key: 'Home' })
    expect(building).toHaveFocus()
    fireEvent.keyDown(building, { key: 'ArrowLeft' })
    expect(device).toHaveFocus()
    expect(model.getSnapshot().document.entities.find(item => item.id === entity.id)).toEqual(entity)
  })

  it('shows each existing shortcut and routes it only from the canvas or noninteractive workspace', () => {
    open()
    const tools = [['v', 'Select'], ['b', 'Brush'], ['l', 'Line'], ['r', 'Rectangle'], ['f', 'Fill'], ['e', 'Erase'], ['h', 'Pan']] as const
    const canvas = screen.getByLabelText('Level map canvas')
    for (const [key, label] of tools) {
      const button = screen.getByRole('button', { name: `${label} tool` })
      expect(within(button).getByText(key.toUpperCase())).toBeVisible()
      fireEvent.keyDown(canvas, { key })
      expect(button).toHaveAttribute('aria-pressed', 'true')
    }
    const search = screen.getByRole('searchbox', { name: 'Search palette' })
    fireEvent.keyDown(search, { key: 'v' })
    expect(screen.getByRole('button', { name: 'Pan tool' })).toHaveAttribute('aria-pressed', 'true')
    fireEvent.compositionStart(canvas)
    fireEvent.keyDown(canvas, { key: 'b', isComposing: true })
    fireEvent.keyDown(canvas, { key: 'v' })
    expect(screen.getByRole('button', { name: 'Pan tool' })).toHaveAttribute('aria-pressed', 'true')
    fireEvent.compositionEnd(canvas)
    fireEvent.keyDown(canvas, { key: 'v' })
    expect(screen.getByRole('button', { name: 'Select tool' })).toHaveAttribute('aria-pressed', 'true')
  })

  it('protects focused text, modal, and runtime controls while preserving editor clipboard and history keys', () => {
    const { model } = open()
    chooseComponent('Tilt rail'); clickCell(6, 10)
    const entity = model.getSnapshot().document.entities.find(item => item.kind === 'railPlatform')!
    fireEvent.click(screen.getByRole('button', { name: 'Select tool' }))
    act(() => model.select([entity.id]))
    const canvas = screen.getByLabelText('Level map canvas')
    const title = screen.getByRole('textbox', { name: 'Level title' })
    fireEvent.keyDown(title, { key: 'Delete' })
    fireEvent.keyDown(title, { key: 'ArrowRight' })
    fireEvent.keyDown(title, { key: 'b' })
    expect(model.getSnapshot().document.entities.find(item => item.id === entity.id)).toEqual(entity)
    expect(screen.getByRole('button', { name: 'Select tool' })).toHaveAttribute('aria-pressed', 'true')
    const modal = document.createElement('div'); modal.setAttribute('role', 'dialog'); modal.setAttribute('aria-modal', 'true'); document.body.append(modal)
    fireEvent.keyDown(canvas, { key: 'Delete' })
    fireEvent.keyDown(canvas, { key: 'ArrowRight' })
    fireEvent.keyDown(canvas, { key: 'h' })
    modal.remove()
    const runtime = document.createElement('div'); runtime.className = 'desktop-playtest-controls'; runtime.tabIndex = 0; document.body.append(runtime)
    act(() => runtime.focus())
    fireEvent.keyDown(runtime, { key: 'Escape' })
    fireEvent.keyDown(runtime, { key: 'Delete' })
    fireEvent.keyDown(runtime, { key: 'h' })
    runtime.remove()
    expect(model.getSnapshot().document.entities.find(item => item.id === entity.id)).toEqual(entity)
    expect(screen.getByRole('button', { name: 'Select tool' })).toHaveAttribute('aria-pressed', 'true')
    fireEvent.keyDown(canvas, { key: 'c', ctrlKey: true })
    expect(screen.getByRole('alert')).toHaveTextContent('Copied')
    fireEvent.keyDown(canvas, { key: 'v', ctrlKey: true })
    expect(screen.getByRole('button', { name: 'Paste' })).toHaveAttribute('aria-pressed', 'true')
    fireEvent.keyDown(canvas, { key: 'z', ctrlKey: true })
    expect(model.getSnapshot().document.entities.some(item => item.id === entity.id)).toBe(false)
    fireEvent.keyDown(canvas, { key: 'y', ctrlKey: true })
    expect(model.getSnapshot().document.entities.some(item => item.id === entity.id)).toBe(true)
    const selectTool = screen.getByRole('button', { name: 'Select tool' })
    fireEvent.click(selectTool)
    act(() => selectTool.focus())
    fireEvent.keyDown(selectTool, { key: 'h' })
    expect(selectTool).toHaveAttribute('aria-pressed', 'true')
    fireEvent.keyDown(selectTool, { key: 'z', ctrlKey: true })
    expect(model.getSnapshot().document.entities.some(item => item.id === entity.id)).toBe(false)
    fireEvent.keyDown(selectTool, { key: 'z', ctrlKey: true, shiftKey: true })
    expect(model.getSnapshot().document.entities.some(item => item.id === entity.id)).toBe(true)
  })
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
    chooseComponent('Folding bridge'); clickCell(8, 10)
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
    chooseComponent('Sway ferry'); clickCell(6, 10)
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
    fireEvent.click(palette.getByRole('tab', { name: 'Moving mechanisms' }))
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
    chooseComponent('Sway ferry'); clickCell(6, 10)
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
    chooseComponent('Tilt rail'); clickCell(6, 10)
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
    chooseComponent('Folding bridge'); clickCell(8, 10)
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
    chooseComponent('Prism wheel'); clickCell(5, 10)
    chooseComponent('Paper gate'); clickCell(20, 10)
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
