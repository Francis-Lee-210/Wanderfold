import { selectPaperOption, paperOptionLabels } from '../test/paper-select'
import { render } from '../test/router'
import { act, cleanup, fireEvent, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Workshop } from './Workshop'
import { EditorModel } from './core/editor-model'
import { BrowserDraft } from './view/browser-draft'
import { RecoveryStore } from './core/recovery'
import { blankSheet } from './view/browser-draft'
import { ProjectEditor } from '../projects/ProjectEditor'
import { RemoteDraft } from '../projects/remote-draft'
import type { ServerDraft } from '../projects/api'
import type { LevelDocumentV2 } from '@journalocracy/contracts'
import { ALPINE_BACKGROUND, COMPONENTS, CHANNELS, componentDefaults, createLevelV2, parseLevelV2 } from '@journalocracy/contracts'
import { blankThemeSheet } from './authoring-policy'
import { markedShoreBounds } from '@journalocracy/contracts'
import { fitViewport, MIN_ZOOM, zoomViewport } from './view/viewport'

function open(seed?: LevelDocumentV2) {
  const storage = new Map<string, string>()
  const store = new RecoveryStore({ getItem: key => storage.get(key) ?? null, setItem: (key, value) => { storage.set(key, value) }, removeItem: key => { storage.delete(key) } }, 'test', 'workshop')
  const draft = new BrowserDraft(store, async action => action(), seed ? { document: seed, baseRevision: null } : undefined)
  render(<Workshop draft={draft} />)
  fireEvent.click(screen.getByText(/^Map size/, { selector: 'summary' })); fireEvent.click(screen.getByText('Advanced', { selector: 'summary' }))
  fireEvent.click(screen.getByRole('button', { name: /^Theme and scene/ }))
  return { model: draft.model, draft, store }
}
function chooseComponent(label: string) {
  fireEvent.change(screen.getByRole('searchbox', { name: 'Search palette' }), { target: { value: label } })
  fireEvent.click(screen.getByRole('button', { name: new RegExp(`^${label}`) }))
}
function chooseTheme(pack: LevelDocumentV2['assetPackId'], scene?: LevelDocumentV2['themeId']) {
  selectPaperOption(screen.getByLabelText('Theme'), pack)
  const apply = screen.queryByRole('button', { name: 'Apply theme change' })
  if (apply) fireEvent.click(apply)
  if (scene) selectPaperOption(screen.getByLabelText('Scene'), scene)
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

for (const [kind, label] of [['colourLens', 'Colour lens'], ['shadowGate', 'Shadow gate']] as const) {
  it(`hides ${label} while preserving removal and undo in an older draft`, () => {
    const legacy = new EditorModel(blankSheet('Legacy camera draft'))
    const definition = COMPONENTS[kind], id = 'old-camera'
    legacy.replace(parseLevelV2({ ...legacy.getSnapshot().document, channels: [{ id: 'camera', source: definition.sources[0], fallback: CHANNELS[definition.sources[0]].fallback }], entities: [{ id, kind, definitionVersion: definition.version, x: 5, y: 10, width: definition.width[2], height: definition.height[2], rotation: 0, parameters: componentDefaults(kind), binding: 'camera', activation: { x: 4, y: 9, width: 3, height: 2 }, track: [] }] }))
    const original = legacy.getSnapshot().document
    const { model } = open(original)
    expect(model.getSnapshot().document).toEqual(original)
    fireEvent.change(screen.getByRole('searchbox', { name: 'Search palette' }), { target: { value: label } })
    expect(screen.queryByRole('button', { name: new RegExp(`^${label}`) })).not.toBeInTheDocument()
    act(() => model.select([id]))
    fireEvent.click(screen.getByRole('button', { name: 'Delete component' }))
    expect(model.getSnapshot().document.entities).toHaveLength(0)
    expect(model.getSnapshot().document.channels).toHaveLength(0)
    fireEvent.click(screen.getByRole('button', { name: /Undo/ }))
    expect(model.getSnapshot().document).toEqual(original)
  })
}

describe('Workshop responsive fallback', () => {
  it('keeps the same draft, selection, history and recovery through viewport changes', () => {
    let width = 1280
    vi.stubGlobal('matchMedia', (query: string) => ({ matches: query === '(max-width: 899px)' && width < 900 }))
    const { model, draft } = open(blankSheet('Responsive draft'))
    const record: ServerDraft = { id: '7505b2d1-c9a8-4c46-9c7a-6e93d19d8281', document: model.getSnapshot().document, title: 'Responsive draft', schemaVersion: 2, revision: 1, contentHash: '0'.repeat(64), archivedAt: null, createdAt: '2026-09-28T00:00:00Z', updatedAt: '2026-09-28T00:00:00Z' }
    const remote = new RemoteDraft('owner', record, { save: async () => record, create: async () => record }, draft)
    const stopRemote = remote.start()
    const canvas = screen.getByLabelText('Level map canvas')
    const entity = model.place('checkpoint', { x: 8, y: 8 })
    act(() => model.select([entity]))
    act(() => model.setTitle('Edited draft'))
    act(() => model.undo())
    const before = model.getSnapshot()
    const recovery = draft.getSnapshot()
    expect(before.redoLabel).toBeTruthy()
    expect(recovery.kind).toBe('pending')
    expect(remote.getSnapshot().dirty).toBe(true)
    width = 390; act(() => { window.dispatchEvent(new Event('resize')) })
    expect(screen.getByRole('heading', { name: 'Continue editing on a wider screen.' })).toBeInTheDocument()
    expect(screen.getByLabelText('Level map canvas')).toBe(canvas)
    expect(model.getSnapshot()).toEqual(before)
    expect(draft.getSnapshot()).toEqual(recovery)
    expect(remote.getSnapshot().dirty).toBe(true)
    width = 1280; act(() => { window.dispatchEvent(new Event('resize')) })
    expect(screen.getByLabelText('Level map canvas')).toBe(canvas)
    expect(model.getSnapshot().selectedIds).toEqual([entity])
    act(() => model.redo())
    expect(model.getSnapshot().document.title).toBe('Edited draft')
    expect(remote.getSnapshot().dirty).toBe(true)
    stopRemote()
  })

  it('uses the existing recovery leave guard from narrow Workshop navigation', async () => {
    vi.stubGlobal('matchMedia', (query: string) => ({ matches: query === '(max-width: 899px)' }))
    const flush = vi.spyOn(BrowserDraft.prototype, 'flush').mockResolvedValue(false)
    const back = vi.fn()
    render(<ProjectEditor account={null} record={null} onBack={back} onOpen={() => {}} leaveGuardRef={{ current: null }} sessionValid />)
    fireEvent.click(screen.getByRole('button', { name: '← Account access' }))
    await act(async () => { await Promise.resolve() })
    expect(flush).toHaveBeenCalledOnce()
    expect(back).not.toHaveBeenCalled()
    expect(screen.getByRole('alert')).toHaveTextContent('Use a wider window if needed to export JSON before leaving')
  })
})

describe('Workshop input and persistence integration', () => {
  it('preserves a retired-theme draft until an explicit undoable theme change', () => {
    const base = blankSheet('Legacy theme draft'); delete (base as { themeId?: string }).themeId
    const original = { ...base, assetPackId: 'pixel-ruins-v1' as const }
    const { model } = open(original)
    const theme = screen.getByRole('combobox', { name: 'Theme' })
    expect(theme).toHaveValue('pixel-ruins-v1')
    expect(theme).toHaveTextContent('Retired · choose a theme')
    expect(theme).toHaveTextContent('Retired')
    expect(paperOptionLabels(theme)).not.toContain('Retired · choose a theme')
    expect(model.getSnapshot().document).toEqual(original)
    expect(model.getSnapshot().revision).toBe(0)
    expect(model.getSnapshot().undoLabel).toBeNull()

    selectPaperOption(theme, 'glowworm-gouache-v1')
    expect(model.getSnapshot().document).toEqual(original)
    fireEvent.click(screen.getByRole('button', { name: 'Keep map' }))
    expect(model.getSnapshot().revision).toBe(0)
    selectPaperOption(theme, 'glowworm-gouache-v1')
    fireEvent.click(screen.getByRole('button', { name: 'Apply theme change' }))
    const current = { ...original, assetPackId: 'glowworm-gouache-v1', themeId: 'glowworm-outdoor' }
    expect(model.getSnapshot().document).toEqual(current)
    expect(theme).toHaveValue('glowworm-gouache-v1')
    expect(theme.querySelector('option[value="pixel-ruins-v1"]')).toBeNull()

    fireEvent.click(screen.getByRole('button', { name: /Undo/ }))
    expect(model.getSnapshot().document).toEqual(original)
    expect(theme).toHaveValue('pixel-ruins-v1')
    expect(theme).toHaveTextContent('Retired · choose a theme')
    fireEvent.click(screen.getByRole('button', { name: /Redo/ }))
    expect(model.getSnapshot().document).toEqual(current)
    expect(theme).toHaveValue('glowworm-gouache-v1')
  })

  it.each([
    ['Upward spikes', 'spikeUp', 10, 7],
    ['Downward spikes', 'spikeDown', 10, 9],
    ['Leftward spikes', 'spikeLeft', 9, 8],
    ['Rightward spikes', 'spikeRight', 11, 8],
  ] as const)('previews and places %s against the corresponding solid face', (label, kind, x, y) => {
    const { model } = open(blankSheet())
    act(() => model.paint([{ x: 10, y: 8 }], { layer: 'terrain', value: 'solid' }))
    const before = model.getSnapshot()
    chooseComponent(label)
    fireEvent.pointerMove(screen.getByLabelText('Level map canvas'), point(10, 8))
    expect(screen.getByText(`Click to place ${label} at ${x}, ${y}.`)).toBeInTheDocument()
    expect(model.getSnapshot()).toBe(before)
    clickCell(10, 8)
    expect(model.getSnapshot().document.entities).toMatchObject([{ kind, x, y }])
    expect(model.getSnapshot().revision).toBe(before.revision + 1)
    fireEvent.click(screen.getByRole('button', { name: /Undo/ }))
    expect(model.getSnapshot().document).toEqual(before.document)
  })

  it('shows the snapped palette-drop coordinate and preserves redo when empty-space placement fails', () => {
    const { model } = open(blankSheet())
    act(() => model.paint([{ x: 10, y: 8 }], { layer: 'terrain', value: 'solid' }))
    const before = model.getSnapshot()
    fireEvent.change(screen.getByRole('searchbox', { name: 'Search palette' }), { target: { value: 'Rightward spikes' } })
    const button = screen.getByRole('button', { name: /^Rightward spikes/ })
    fireEvent.pointerDown(button, { clientX: 40, clientY: 40, pointerId: 7, button: 0 })
    fireEvent.pointerMove(window, { ...point(10, 8), pointerId: 7 })
    expect(screen.getByText(/Drop to place Rightward spikes at 11, 8\./)).toBeInTheDocument()
    expect(model.getSnapshot()).toBe(before)
    fireEvent.pointerUp(window, { ...point(10, 8), pointerId: 7 })
    fireEvent.click(button)
    expect(model.getSnapshot().document.entities).toMatchObject([{ kind: 'spikeRight', x: 11, y: 8 }])
    act(() => model.undo())
    const withRedo = model.getSnapshot()
    chooseComponent('Rightward spikes')
    clickCell(20, 4)
    expect(screen.getByRole('alert')).toHaveTextContent(/support|attach|solid surface/i)
    expect(model.getSnapshot()).toBe(withRedo)
    act(() => model.redo())
    expect(model.getSnapshot().document.entities).toMatchObject([{ kind: 'spikeRight', x: 11, y: 8 }])
  })

  it('shows the actual snapped move and rejects terrain erasure that would detach its spike', () => {
    const { model } = open(blankSheet())
    act(() => model.paintRectangle({ x: 10, y: 6, width: 1, height: 5 }, { layer: 'terrain', value: 'solid' }))
    act(() => model.place('spikeLeft', { x: 9, y: 8 }))
    fireEvent.click(screen.getByRole('button', { name: 'Select tool' }))
    const canvas = screen.getByLabelText('Level map canvas')
    fireEvent.pointerDown(canvas, point(9, 8))
    fireEvent.pointerMove(canvas, point(10, 7))
    expect(screen.getByText('Release to move Leftward spikes to 9, 7.')).toBeInTheDocument()
    fireEvent.pointerUp(canvas, point(10, 7))
    expect(model.getSnapshot().document.entities).toMatchObject([{ kind: 'spikeLeft', x: 9, y: 7 }])
    const beforeErase = model.getSnapshot()
    fireEvent.click(screen.getByRole('button', { name: 'Erase tool' }))
    clickCell(10, 7)
    expect(screen.getByRole('alert')).toHaveTextContent(/spike|support|attach/i)
    expect(model.getSnapshot().document).toEqual(beforeErase.document)
    expect(model.getSnapshot().revision).toBe(beforeErase.revision)
  })

  it('focuses the editable title from its validation issue without inventing targets for missing components', () => {
    const { model } = open(blankSheet())
    const title = screen.getByRole('textbox', { name: 'Level title' })
    fireEvent.change(title, { target: { value: '   ' } })
    fireEvent.blur(title)
    expect(model.getSnapshot().document.title).toBe('   ')

    const checks = within(screen.getByRole('region', { name: 'Authoring checks' }))
    expect(checks.getByText('3 to resolve')).toBeInTheDocument()
    for (const issue of model.getSnapshot().playableIssues.filter(issue => issue.path === '$.entities')) {
      expect(checks.getByText(issue.message).closest('button')).toBeNull()
    }
    fireEvent.click(checks.getByRole('button', { name: /Edit level title/ }))
    expect(screen.getByRole('textbox', { name: 'Level title' })).toHaveFocus()
    expect(model.getSnapshot().selectedIds).toEqual([])

    const focusedTitle = screen.getByRole('textbox', { name: 'Level title' })
    fireEvent.change(focusedTitle, { target: { value: 'A named stage' } })
    fireEvent.blur(focusedTitle)
    expect(checks.queryByRole('button')).not.toBeInTheDocument()
    expect(checks.getByText('2 to resolve')).toBeInTheDocument()
  })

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
    expect(model.getSnapshot().undoLabel).toBe('Place Rest lantern')
    expect(screen.getByRole('button', { name: 'Brush tool' })).toHaveAttribute('aria-pressed', 'true')
    fireEvent.click(screen.getByRole('button', { name: /Undo/ }))
    expect(model.getSnapshot().document.entities).toHaveLength(0)
    expect(screen.getByRole('button', { name: 'Brush tool' })).toHaveAttribute('aria-pressed', 'true')
  })

  it.each([
    { entry: 'category', modifier: 'Control', key: 'y' },
    { entry: 'search', modifier: 'Meta', key: 'z' },
  ])('focuses the canvas after a $entry drop so $modifier+Z undoes and redo restores it', ({ entry, modifier, key }) => {
    const { model } = open(blankSheet())
    const palette = within(screen.getByRole('complementary', { name: 'Tile palette' }))
    if (entry === 'category') fireEvent.click(palette.getByRole('tab', { name: 'Journey' }))
    else fireEvent.change(palette.getByRole('searchbox', { name: 'Search palette' }), { target: { value: 'Rest lantern' } })
    const button = palette.getByRole('button', { name: /^Rest lantern/ })
    act(() => button.focus())
    fireEvent.pointerDown(button, { clientX: 40, clientY: 40, pointerId: 7, button: 0 })
    fireEvent.pointerMove(window, { ...point(8, 8), pointerId: 7 })
    fireEvent.pointerUp(window, { ...point(8, 8), pointerId: 7 })
    expect(model.getSnapshot().document.entities).toHaveLength(1)
    const canvas = screen.getByLabelText('Level map canvas')
    expect(canvas).toHaveFocus()
    fireEvent.keyDown(document.activeElement!, { key: 'z', ctrlKey: modifier === 'Control', metaKey: modifier === 'Meta' })
    expect(model.getSnapshot().document.entities).toHaveLength(0)
    expect(canvas).toHaveFocus()
    fireEvent.keyDown(document.activeElement!, { key, shiftKey: key === 'z', ctrlKey: modifier === 'Control', metaKey: modifier === 'Meta' })
    expect(model.getSnapshot().document.entities).toHaveLength(1)
  })

  it('previews movement geometry from a category tab and validates the released map against current terrain', () => {
    const { model } = open(blankSheet())
    const palette = within(screen.getByRole('complementary', { name: 'Tile palette' }))
    fireEvent.click(palette.getByRole('tab', { name: 'Moving mechanisms' }))
    const button = palette.getByRole('button', { name: /^Tilt elevator/ })
    fireEvent.pointerDown(button, { clientX: 40, clientY: 40, pointerId: 7, button: 0 })
    fireEvent.pointerMove(window, { ...point(7, 9), pointerId: 7 })
    expect(screen.getByText(/Track 7, 9 to 7, 3.*Marked shore 3 × 5/)).toBeInTheDocument()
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
    expect(screen.getByRole('button', { name: 'Brush tool' })).toHaveAttribute('aria-pressed', 'true')
  })

  it('stages and cancels map resizing without editing, then applies one undoable resize', () => {
    const { model } = open(blankSheet())
    const before = model.getSnapshot()
    setMapSize(40, 24)
    fireEvent.click(screen.getByRole('button', { name: 'Preview size' }))
    expect(screen.getByText('40 × 24 tiles')).toBeInTheDocument()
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

  it('rejects an invalid drop with text and revalidates against an intervening map edit', () => {
    const { model } = open(blankSheet())
    const before = model.getSnapshot()
    dragComponent('Tilt elevator', point(31, 0))
    expect(screen.getByRole('alert')).toHaveTextContent(/track cell/i)
    expect(model.getSnapshot()).toBe(before)
    const palette = within(screen.getByRole('complementary', { name: 'Tile palette' }))
    fireEvent.change(palette.getByRole('searchbox', { name: 'Search palette' }), { target: { value: 'Rest lantern' } })
    const button = palette.getByRole('button', { name: /^Rest lantern/ })
    fireEvent.pointerDown(button, { clientX: 40, clientY: 40, pointerId: 7, button: 0 })
    fireEvent.pointerMove(window, { ...point(8, 8), pointerId: 7 })
    expect(screen.getByText(/Drop to place Rest lantern at 8, 8/)).toBeInTheDocument()
    act(() => model.paint([{ x: 8, y: 8 }], { layer: 'terrain', value: 'solid' }))
    fireEvent.pointerUp(window, { ...point(8, 8), pointerId: 7 })
    expect(model.getSnapshot().document.entities).toHaveLength(0)
    expect(model.getSnapshot().revision).toBe(1)
    expect(screen.getByRole('alert')).toHaveTextContent(/Cannot place Rest lantern/i)
  })

  it('keeps ordinary palette click placement and terrain brush behavior', () => {
    const { model } = open(blankSheet())
    chooseComponent('Rest lantern')
    clickCell(8, 8)
    expect(model.getSnapshot().document.entities.filter(item => item.kind === 'checkpoint')).toHaveLength(1)
    fireEvent.click(screen.getByRole('button', { name: 'Brush tool' }))
    stroke([2, 8], [4, 8])
    expect(model.getSnapshot().document.terrain.slice(8 * 32 + 2, 8 * 32 + 5)).toEqual(['solid', 'solid', 'solid'])
  })


  it('describes a moving body, complete track and travelling activation before drop', () => {
    const { model } = open(blankSheet())
    const palette = within(screen.getByRole('complementary', { name: 'Tile palette' }))
    fireEvent.click(palette.getByRole('tab', { name: 'Moving mechanisms' }))
    const button = palette.getByRole('button', { name: /^Tilt elevator/ })
    fireEvent.pointerDown(button, { clientX: 40, clientY: 40, pointerId: 7, button: 0 })
    fireEvent.pointerMove(window, { ...point(7, 9), pointerId: 7 })
    expect(screen.getByText(/Track 7, 9 to 7, 3.*Marked shore 3 × 5/)).toBeInTheDocument()
    expect(model.getSnapshot().revision).toBe(0)
    fireEvent.pointerUp(window, { ...point(7, 9), pointerId: 7 })
    const elevator = model.getSnapshot().document.entities.find(item => item.kind === 'tiltElevator')!
    expect(elevator.track).toEqual([{ x: 7, y: 9 }, { x: 7, y: 3 }])
    expect(elevator.activation).toBeNull(); expect(markedShoreBounds(elevator)).toEqual({ x: 7, y: 5, width: 3, height: 5 })
  })


  it('uses the release cell after zoom and after a manually panned viewport', () => {
    const { model } = open(blankSheet())
    const base = fitViewport({ width: 800, height: 600 }, 32, 18)
    fireEvent.click(screen.getByRole('button', { name: 'Zoom in' }))
    const zoomed = zoomViewport(base, 1.25, { x: 400, y: 300 })
    dragComponent('Rest lantern', { clientX: zoomed.x + 8.5 * 32 * zoomed.scale, clientY: zoomed.y + 8.5 * 32 * zoomed.scale })
    expect(model.getSnapshot().document.entities.find(item => item.kind === 'checkpoint')).toMatchObject({ x: 8, y: 8 })
    fireEvent.click(screen.getByRole('button', { name: 'Fit map' }))
    fireEvent.click(screen.getByRole('button', { name: 'Pan tool' }))
    const canvas = screen.getByLabelText('Level map canvas')
    const origin = point(5, 5)
    fireEvent.pointerDown(canvas, origin)
    fireEvent.pointerMove(canvas, { ...origin, clientX: origin.clientX + 80, clientY: origin.clientY + 40 })
    fireEvent.pointerUp(canvas, { ...origin, clientX: origin.clientX + 80, clientY: origin.clientY + 40 })
    dragComponent('Rest lantern', { clientX: base.x + 12.5 * 32 * base.scale + 80, clientY: base.y + 8.5 * 32 * base.scale + 40 })
    expect(model.getSnapshot().document.entities.find(item => item.kind === 'checkpoint' && item.x === 12)).toMatchObject({ x: 12, y: 8 })
  })


  it('stages both dimensions, previews a top-left boundary, and cancels without dirtying the draft', async () => {
    const { model, draft, store } = open(blankSheet())
    await act(() => vi.advanceTimersByTimeAsync(250))
    const before = model.getSnapshot()
    const generation = store.load().record?.generation
    setMapSize(40, 24)
    const columns = screen.getByLabelText('Map columns')
    fireEvent.blur(columns); fireEvent.keyDown(columns, { key: 'Enter' })
    expect(model.getSnapshot()).toBe(before)
    fireEvent.click(screen.getByRole('button', { name: 'Preview size' }))
    expect(screen.getByText('40 × 24 tiles')).toBeInTheDocument()
    expect(screen.getByText('Minimum span from this origin: 16 × 12 cells.')).toBeInTheDocument()
    expect(screen.getByText(/This span excludes painted cells/)).toBeInTheDocument()
    expect(model.getSnapshot()).toBe(before)
    expect(draft.getSnapshot().kind).toBe('saved')
    fireEvent.click(screen.getByRole('button', { name: 'Cancel resize' }))
    expect(columns).toHaveValue(32)
    expect(screen.getByLabelText('Map rows')).toHaveValue(18)
    expect(screen.queryByText('40 × 24 tiles')).not.toBeInTheDocument()
    await act(() => vi.advanceTimersByTimeAsync(250))
    expect(store.load().record?.generation).toBe(generation)
    expect(model.getSnapshot()).toBe(before)
  })


  it('explains structural blockers and selects the named component without committing a resize', () => {
    const { model } = open()
    const before = model.getSnapshot()
    setMapSize(16, 12)
    fireEvent.click(screen.getByRole('button', { name: 'Preview size' }))
    expect(screen.getByText(/Resize blocked by/)).toBeInTheDocument()
    expect(screen.getByText(/Exit light at \(29, 16\): Component exceeds proposed bounds/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Apply resize' })).toBeDisabled()
    expect(screen.getByLabelText('Map columns')).toHaveValue(16)
    expect(screen.getByLabelText('Map rows')).toHaveValue(12)
    expect(screen.getByText('16 × 12 tiles · 2 blocked')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Select Exit light' }))
    expect(model.getSnapshot().selectedIds).toHaveLength(1)
    expect(screen.getByRole('heading', { name: 'Exit light' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Apply resize' })).toBeDisabled()
    expect(model.getSnapshot().document).toBe(before.document)
    expect(model.getSnapshot().revision).toBe(before.revision)
    expect(model.getSnapshot().undoLabel).toBe(before.undoLabel)
  })


  it('rejects invalid sizes and applies an empty-only shrink without a dialog', () => {
    const { model } = open(blankSheet())
    const before = model.getSnapshot()
    setMapSize(15, 11)
    fireEvent.click(screen.getByRole('button', { name: 'Preview size' }))
    expect(screen.getAllByText(/Use whole-number dimensions.*16,384 total cells/).some(item => item.getAttribute('role') === 'alert')).toBe(true)
    expect(model.getSnapshot()).toBe(before)
    setMapSize(16, 12)
    fireEvent.click(screen.getByRole('button', { name: 'Preview size' }))
    expect(screen.getByText('Terrain cells removed: 0')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Apply resize' }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(model.getSnapshot().revision).toBe(before.revision + 1)
    expect(model.getSnapshot().document.dimensions).toMatchObject({ width: 16, height: 12 })
  })


  it('refreshes a blocked preview after the map changes before offering confirmation', () => {
    const { model } = open()
    setMapSize(16, 12)
    fireEvent.click(screen.getByRole('button', { name: 'Preview size' }))
    expect(screen.getByRole('button', { name: 'Apply resize' })).toBeDisabled()
    act(() => model.remove(model.getSnapshot().document.entities.map(entity => entity.id)))
    const before = model.getSnapshot()
    expect(screen.getByRole('button', { name: 'Apply resize' })).toBeEnabled()
    fireEvent.click(screen.getByRole('button', { name: 'Apply resize' }))
    expect(screen.getAllByRole('alert').some(item => /map changed after this preview/i.test(item.textContent ?? ''))).toBe(true)
    expect(screen.getByText(/No structural blockers/)).toBeInTheDocument()
    expect(model.getSnapshot()).toBe(before)
    fireEvent.click(screen.getByRole('button', { name: 'Apply resize' }))
    expect(screen.getByRole('dialog', { name: 'Remove painted cells?' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Keep map' }))
    expect(model.getSnapshot()).toBe(before)
  })


  it('shows separate crop counts, requires confirmation, and commits one reversible resize', () => {
    const { model } = open(blankSheet())
    act(() => {
      model.paint([{ x: 20, y: 9 }], { layer: 'terrain', value: 'solid' })
      const decorated = model.getSnapshot().document, back = [...decorated.decorations.back], front = [...decorated.decorations.front]
      back[8 * 32 + 21] = 'cloud'; front[7 * 32 + 22] = 'star'
      model.replace({ ...decorated, decorations: { back, front } })
    })
    const before = model.getSnapshot()
    setMapSize(16, 12)
    fireEvent.click(screen.getByRole('button', { name: 'Preview size' }))
    const analysis = within(screen.getByLabelText('Resize analysis'))
    expect(analysis.getByText('Terrain cells removed: 1')).toBeInTheDocument()
    expect(analysis.getByText('Rear decoration cells removed: 1')).toBeInTheDocument()
    expect(analysis.getByText('Front decoration cells removed: 1')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Apply resize' }))
    const dialog = within(screen.getByRole('dialog', { name: 'Remove painted cells?' }))
    expect(dialog.getByText('Terrain cells removed: 1')).toBeInTheDocument()
    expect(model.getSnapshot()).toBe(before)
    fireEvent.click(dialog.getByRole('button', { name: 'Keep map' }))
    expect(model.getSnapshot()).toBe(before)
    fireEvent.click(screen.getByRole('button', { name: 'Apply resize' }))
    const confirm = screen.getByRole('button', { name: 'Confirm resize' })
    fireEvent.click(confirm); fireEvent.click(confirm)
    const after = model.getSnapshot()
    expect(after.revision).toBe(before.revision + 1)
    expect(after.undoLabel).toBe('Resize map')
    expect(after.document.dimensions).toMatchObject({ width: 16, height: 12 })
    expect(screen.getByText('16 × 12 tiles · 32 px')).toBeInTheDocument()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: /Undo/ }))
    expect(model.getSnapshot().document).toEqual(before.document)
    fireEvent.click(screen.getByRole('button', { name: /Redo/ }))
    expect(model.getSnapshot().document).toEqual(after.document)
  })


  it('invalidates a confirmed crop after another edit and avoids a no-op resize transaction', () => {
    const { model } = open(blankSheet())
    act(() => model.paint([{ x: 20, y: 9 }], { layer: 'terrain', value: 'solid' }))
    setMapSize(16, 12)
    fireEvent.click(screen.getByRole('button', { name: 'Preview size' }))
    fireEvent.click(screen.getByRole('button', { name: 'Apply resize' }))
    expect(screen.getByRole('dialog')).toBeInTheDocument()
    const oldConfirmation = screen.getByRole('button', { name: 'Confirm resize' })
    act(() => { model.setTitle('An intervening edit'); fireEvent.click(oldConfirmation) })
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    const before = model.getSnapshot()
    expect(before.document.dimensions).toMatchObject({ width: 32, height: 18 })
    expect(screen.getAllByRole('alert').some(item => /map changed after this preview/i.test(item.textContent ?? ''))).toBe(true)
    expect(model.getSnapshot()).toBe(before)
    fireEvent.click(screen.getByRole('button', { name: 'Apply resize' }))
    expect(screen.getByRole('dialog')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Keep map' }))
    fireEvent.click(screen.getByRole('button', { name: 'Cancel resize' }))
    setMapSize(32, 18)
    fireEvent.click(screen.getByRole('button', { name: 'Preview size' }))
    fireEvent.click(screen.getByRole('button', { name: 'Apply resize' }))
    expect(model.getSnapshot()).toBe(before)
  })

  it('shows all categories without changing the document, history, tool, or paint layer', async () => {
    const { model, draft, store } = open()
    await act(() => vi.advanceTimersByTimeAsync(250))
    const before = model.getSnapshot()
    const saved = store.load().record?.generation
    const palette = within(screen.getByRole('complementary', { name: 'Tile palette' }))
    const labels = ['Building blocks / decor', 'Journey', 'Hazards', 'Moving mechanisms', 'Sensor stations']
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
    fireEvent.change(search, { target: { value: 'Rhythm' } })
    expect(palette.getByRole('button', { name: /^Rhythm lock/ })).toBeInTheDocument()
    expect(palette.getByText(/Sensor stations · 1 × 1/)).toBeInTheDocument()
    fireEvent.click(palette.getByRole('button', { name: /^Rhythm lock/ }))
    expect(screen.getByText('Rhythm lock', { selector: '.stage-guidance strong' })).toBeInTheDocument()
    fireEvent.change(search, { target: { value: 'Earth' } })
    expect(palette.getByRole('button', { name: /Earth/ })).toBeInTheDocument()
    fireEvent.click(palette.getByRole('button', { name: /Earth/ }))
    expect(screen.getByRole('button', { name: 'Brush tool' })).toHaveAttribute('aria-pressed', 'true')
    fireEvent.change(search, { target: { value: 'Grass' } })
    expect(palette.queryByRole('button', { name: /Grass/ })).not.toBeInTheDocument()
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
    const device = palette.getByRole('tab', { name: 'Sensor stations' })
    expect(device).toHaveFocus()
    fireEvent.keyDown(device, { key: ' ' })
    expect(device).toHaveAttribute('aria-selected', 'true')
    fireEvent.keyDown(device, { key: 'Home' })
    expect(building).toHaveFocus()
    fireEvent.keyDown(building, { key: 'ArrowLeft' })
    expect(device).toHaveFocus()
    expect(model.getSnapshot().document.entities.find(item => item.id === entity.id)).toEqual(entity)
  })

  it('changes drawing tools through their buttons and leaves letter keys unused on the canvas', () => {
    const { model } = open()
    const tools = [['v', 'Select'], ['b', 'Brush'], ['l', 'Line'], ['r', 'Rectangle'], ['f', 'Fill'], ['e', 'Erase'], ['h', 'Pan']] as const
    const canvas = screen.getByLabelText('Level map canvas')
    const before = model.getSnapshot()
    for (const [key, label] of tools) {
      const button = screen.getByRole('button', { name: `${label} tool` })
      expect(button.querySelector('kbd')).toBeNull()
      expect(button).toHaveAttribute('title', label)
      const previous = screen.getByRole('button', { name: label === 'Brush' ? 'Select tool' : 'Brush tool' })
      fireEvent.click(previous)
      for (const letter of [key, key.toUpperCase()]) {
        expect(fireEvent.keyDown(canvas, { key: letter })).toBe(true)
        expect(previous).toHaveAttribute('aria-pressed', 'true')
        expect(model.getSnapshot()).toBe(before)
      }
      fireEvent.click(button)
      expect(button).toHaveAttribute('aria-pressed', 'true')
    }
  })

  it.each(['Control', 'Meta'] as const)('protects focused text, modal, and runtime controls while preserving %s clipboard and history keys', modifier => {
    const command = { ctrlKey: modifier === 'Control', metaKey: modifier === 'Meta' }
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
    fireEvent.keyDown(canvas, { key: 'c', ...command })
    expect(screen.getByText(/^Copied /).closest('[role]')).toHaveAttribute('role', 'status')
    fireEvent.keyDown(canvas, { key: 'v', ...command })
    expect(screen.getByRole('button', { name: 'Paste' })).toHaveAttribute('aria-pressed', 'true')
    const composingSnapshot = model.getSnapshot()
    fireEvent.compositionStart(canvas)
    fireEvent.keyDown(canvas, { key: 'z', ...command })
    expect(model.getSnapshot()).toBe(composingSnapshot)
    fireEvent.compositionEnd(canvas)
    fireEvent.keyDown(canvas, { key: 'z', ...command })
    expect(model.getSnapshot().document.entities.some(item => item.id === entity.id)).toBe(false)
    fireEvent.keyDown(canvas, { key: 'y', ...command })
    expect(model.getSnapshot().document.entities.some(item => item.id === entity.id)).toBe(true)
    const selectTool = screen.getByRole('button', { name: 'Select tool' })
    fireEvent.click(selectTool)
    act(() => selectTool.focus())
    fireEvent.keyDown(selectTool, { key: 'h' })
    expect(selectTool).toHaveAttribute('aria-pressed', 'true')
    const toolbarSnapshot = model.getSnapshot()
    fireEvent.keyDown(selectTool, { key: 'z', ...command })
    expect(model.getSnapshot()).toBe(toolbarSnapshot)
    fireEvent.keyDown(selectTool, { key: 'z', ...command, shiftKey: true })
    expect(model.getSnapshot()).toBe(toolbarSnapshot)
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

  it('exports a rejected Paper recovery separately while preserving the current draft and both original slots', () => {
    const storage = new Map<string, string>()
    const store = new RecoveryStore({ getItem: key => storage.get(key) ?? null, setItem: (key, value) => { storage.set(key, value) }, removeItem: key => { storage.delete(key) } }, 'alice', 'map')
    store.save(createLevelV2('Older Mobile map'), 3)
    const original = store.save(createLevelV2('Newest Mobile map'), 4)
    const savedSlots = [...storage.entries()]
    const current = blankSheet('Open Glowworm draft')
    const draft = new BrowserDraft(store, async action => action(), { document: current, baseRevision: 9 })
    render(<Workshop draft={draft} />)
    let exported = '', filename = ''
    vi.stubGlobal('Blob', class extends Blob {
      constructor(parts?: BlobPart[], options?: BlobPropertyBag) { super(parts, options); exported = String(parts?.[0]) }
    })
    vi.stubGlobal('URL', class extends URL {
      static createObjectURL() { return 'blob:mobile-recovery' }
      static revokeObjectURL() {}
    })
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) { filename = this.download })
    fireEvent.click(screen.getByRole('button', { name: 'Export unavailable recovery JSON' }))
    expect(JSON.parse(exported)).toEqual(original.document)
    expect(filename).toBe('wanderfold-mobile-only-recovery.v2.json')
    expect(draft.model.getSnapshot().document).toEqual(current)
    expect([...storage.entries()]).toEqual(savedSlots)
  })

  it('rejects a Paper import without replacing the selected draft or its undo history', async () => {
    const { model } = open()
    act(() => { const id = model.place('checkpoint', { x: 6, y: 10 }); model.select([id]) })
    const before = model.getSnapshot()
    const text = JSON.stringify(createLevelV2('Mobile only import'))
    const file = new File([text], 'paper.json', { type: 'application/json' })
    Object.defineProperty(file, 'text', { value: async () => text })
    await act(async () => { fireEvent.change(screen.getByLabelText('Import level JSON'), { target: { files: [file] } }) })
    expect(model.getSnapshot()).toBe(before)
    expect(screen.getByRole('alert')).toHaveTextContent(/only on Mobile/)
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
    act(() => { id = model.place('rhythmLock', { x: 6, y: 10 }); model.editEntity(id, { activation: { x: 2, y: 11, width: 5, height: 4 } }) })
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

  it('uses automatic moving shores without exposing manual placement fields', () => {
    const { model } = open()
    chooseComponent('Tilt elevator'); clickCell(6, 10)
    const before = model.getSnapshot().document
    expect(screen.queryByRole('button', { name: 'Use standard 3 × 2 size' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Place Marked shore on map' })).not.toBeInTheDocument()
    expect(screen.getByText(/Marked shore is automatic/)).toBeInTheDocument()
    expect(model.getSnapshot().document).toBe(before)
  })

  it('ends separate Shore placement when upgrading an individual legacy wind', () => {
    const { model } = open()
    let id = ''
    act(() => {
      id = model.place('windField', { x: 6, y: 7 })
      const document = model.getSnapshot().document
      model.replace({ ...document, channels: document.channels.map(channel => channel.source === 'tiltX' ? { ...channel, source: 'tiltY' } : channel), entities: document.entities.map(item => item.id === id ? { ...item, definitionVersion: 1, activation: { x: 2, y: 11, width: 3, height: 2 } } : item) })
      model.select([id])
    })
    const legacy = model.getSnapshot().document
    fireEvent.click(screen.getByRole('button', { name: 'Place Marked shore on map' }))
    expect(screen.getByRole('button', { name: 'Cancel shore placement' })).toHaveAttribute('aria-pressed', 'true')
    fireEvent.click(screen.getByRole('button', { name: 'Upgrade wind controls' }))
    expect(screen.getByRole('button', { name: 'Select tool' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.queryByRole('button', { name: 'Cancel shore placement' })).not.toBeInTheDocument()
    expect(model.getSnapshot().undoLabel).toBe('Upgrade wind controls')
    fireEvent.click(screen.getByRole('button', { name: /Undo/ }))
    expect(model.getSnapshot().document).toEqual(legacy)
    expect(screen.getByRole('button', { name: 'Upgrade wind controls' })).toBeInTheDocument()
  })

  it('offers the new prefabs and retains imported compass beacon editing outside the palette', () => {
    const { model } = open()
    const palette = within(screen.getByRole('complementary', { name: 'Tile palette' }))
    fireEvent.click(palette.getByRole('tab', { name: 'Moving mechanisms' }))
    expect(palette.getByRole('button', { name: /^Tilt rail/ })).toBeInTheDocument()
    expect(palette.getByRole('button', { name: /^Tilt elevator/ })).toBeInTheDocument()
    expect(palette.queryByRole('button', { name: /^Compass windmill/ })).not.toBeInTheDocument()
    act(() => { model.replace(parseLevelV2({ ...model.getSnapshot().document, channels: [{ id: 'heading', source: 'heading', fallback: CHANNELS.heading.fallback }], entities: [{ id: 'old-compass', kind: 'compassBeacon', definitionVersion: 1, x: 7, y: 8, width: 1, height: 1, rotation: 0, parameters: componentDefaults('compassBeacon'), binding: 'heading', activation: { x: 6, y: 7, width: 3, height: 2 }, track: [] }] })); model.select(['old-compass']) })
    expect(screen.getByRole('heading', { name: 'Compass windmill' })).toBeInTheDocument()
    expect(screen.getByText(/Legacy compass beacon/)).toBeInTheDocument()
    const target = screen.getByLabelText(/Heading target/)
    fireEvent.change(target, { target: { value: '500' } }); fireEvent.blur(target)
    const saved = JSON.stringify(model.getSnapshot().document)
    act(() => { model.replace(JSON.parse(saved)) })
    expect(JSON.stringify(model.getSnapshot().document)).toBe(saved)
    expect(model.getSnapshot().document.entities.find(entity => entity.kind === 'compassBeacon')?.parameters.target).toBe(500)
  })

  it('moves the elevator and boarding area when its first track point is edited in the inspector', () => {
    const { model } = open()
    chooseComponent('Tilt elevator'); clickCell(6, 10)
    expect(screen.getByText(/Board and centre, tilt forward to rise or back to descend/)).toBeInTheDocument()
    fireEvent.click(document.querySelector('.inspector-advanced > summary')!)
    const pointOne = screen.getByLabelText('Point 1 row')
    fireEvent.change(pointOne, { target: { value: '7' } }); fireEvent.blur(pointOne)
    const elevator = model.getSnapshot().document.entities.find(entity => entity.kind === 'tiltElevator')!
    expect(elevator.y).toBe(7); expect(elevator.track).toEqual([{ x: 6, y: 7 }, { x: 6, y: 4 }])
    expect(elevator.activation).toBeNull(); expect(markedShoreBounds(elevator)).toEqual({ x: 6, y: 3, width: 3, height: 5 })
    expect(screen.getByLabelText('Row')).toHaveValue(7)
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
    expect(screen.getByRole('link', { name: 'Wanderfold · Workshop' })).toBeInTheDocument()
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
    expect(moved.x).toBe(8); expect(moved.track[1].x).toBe(14); expect(markedShoreBounds(moved)!.x).toBe(markedShoreBounds(rail)!.x + 2)
    const title = screen.getByLabelText('Level title'); fireEvent.change(title, { target: { value: 'BRUSH' } }); fireEvent.keyDown(title, { key: 'b' })
    expect(screen.getByRole('button', { name: 'Select tool' })).toHaveAttribute('aria-pressed', 'true')
    fireEvent.blur(title); expect(model.getSnapshot().document.title).toBe('BRUSH')
  })
  it('places and inspects a folding bridge through the real palette and numeric/choice controls', () => {
    const { model } = open()
    chooseComponent('Folding bridge'); clickCell(8, 10)
    const bridge = model.getSnapshot().document.entities.find(item => item.kind === 'foldingBridge')!
    fireEvent.click(document.querySelector('.inspector-advanced > summary')!)
    const length = screen.getByLabelText('Bridge length')
    fireEvent.change(length, { target: { value: '6' } }); fireEvent.blur(length)
    selectPaperOption(screen.getByLabelText('Fold direction'), 'left')
    expect(model.getSnapshot().document.entities.find(item => item.id === bridge.id)).toMatchObject({ width: 6, parameters: { foldDirection: 'left' } })
    fireEvent.click(screen.getByRole('button', { name: 'Select tool' })); clickCell(13, 5)
    expect(model.getSnapshot().selectedIds).toEqual([bridge.id])
    expect(screen.getByText(/The gold area is where the traveller uses this sensor/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Place Marked shore on map' })).toBeInTheDocument()
  })
  it('copies a tile region, pastes it at a clicked destination and can undo a fresh sheet', () => {
    const { model } = open()
    stroke([4, 9], [7, 9]); fireEvent.click(screen.getByRole('button', { name: 'Select tool' })); stroke([4, 9], [7, 9])
    fireEvent.click(screen.getByRole('button', { name: 'Copy' })); expect(screen.getByText(/^Copied 4 × 1/).closest('[role]')).toHaveAttribute('role', 'status')
    fireEvent.click(screen.getByRole('button', { name: 'Paste' })); clickCell(13, 10)
    expect(model.getSnapshot().document.terrain.slice(333, 337)).toEqual(Array(4).fill('solid'))
    const previous = model.getSnapshot().document
    fireEvent.click(screen.getByRole('button', { name: 'New sheet' })); expect(model.getSnapshot().document.entities).toHaveLength(0)
    fireEvent.click(screen.getByRole('button', { name: /Undo/ })); expect(model.getSnapshot().document).toEqual(previous)
  })
  it('connects compatible signal ports and removes the connection with its component', () => {
    const { model } = open()
    chooseComponent('Rhythm lock'); clickCell(5, 10)
    chooseComponent('Paper gate'); clickCell(20, 10)
    const select = screen.getByLabelText('open signal source')
    const source = model.getSnapshot().document.entities.find(item => item.kind === 'rhythmLock')!
    selectPaperOption(select, `${source.id}/active`)
    expect(model.getSnapshot().document.links).toHaveLength(1)
    expect(paperOptionLabels(select)).toHaveLength(2)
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
    expect(zoomViewport(original, .000001, anchor).scale).toBe(MIN_ZOOM)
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

describe('alpine theme workflow', () => {
  it('clears a prior vertical placement tool when switching to an alpine theme', () => {
    const {model}=open()
    chooseComponent('Tilt elevator')
    chooseTheme('alpine-gouache-v1', 'alpine-snow')
    clickCell(8,10)
    expect(model.getSnapshot().document.entities.some(e=>e.kind==='tiltElevator')).toBe(false)
    expect(model.getSnapshot().document.terrain[10*32+8]).toBe('solid')
  })
  it('offers the full Alpine union across scenes while hiding unused devices and narrative actors', () => {
    const {model}=open()
    chooseTheme('alpine-gouache-v1', 'alpine-snow')
    expect(model.getSnapshot().document.themeId).toBe('alpine-snow')
    expect(paperOptionLabels(screen.getByLabelText('Scene'))).toContain('climbing wall')
    expect(paperOptionLabels(screen.getByLabelText('Scene'))).toContain('upper mountain')
    for(const term of ['Avalanche','Blizzard','Climb','Piton','Falling rock','Dangerous fall']) {
      fireEvent.change(screen.getByRole('searchbox',{name:'Search palette'}),{target:{value:term}})
      expect(screen.queryByText(/No palette items match/)).not.toBeInTheDocument()
    }
    fireEvent.change(screen.getByRole('searchbox',{name:'Search palette'}),{target:{value:'Piton'}})
    expect(screen.getByRole('button',{name:/^Voice-set safety piton/})).toBeInTheDocument()
    fireEvent.change(screen.getByRole('searchbox',{name:'Search palette'}),{target:{value:'bridge'}})
    expect(screen.getByRole('button',{name:/^Prism bridge/})).toBeInTheDocument()
    fireEvent.change(screen.getByRole('searchbox',{name:'Search palette'}),{target:{value:'Sherpa'}})
    expect(screen.getByText(/No palette items match/)).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button',{name:/Undo/}))
    expect(model.getSnapshot().document.themeId).toBe('alpine-rain')
    fireEvent.click(screen.getByRole('button',{name:/Undo/}))
    expect(model.getSnapshot().document.themeId).toBe('glowworm-outdoor')
  })
  it('discards a delayed example response when the working map changed', async () => {
    const {model}=open(), template=blankSheet()
    let resolve!: (value: Response)=>void
    // Keep artwork requests pending: this test isolates template replacement,
    // and a concurrent image error must not replace its user-facing notice.
    vi.stubGlobal('fetch',vi.fn((url:string)=>url.startsWith('/levels/')?new Promise<Response>(done=>{resolve=done}):new Promise<Response>(()=>{})))
    chooseTheme('alpine-gouache-v1', 'alpine-snow')
    fireEvent.click(screen.getByRole('button',{name:'Open horizontal example · undoable'}))
    act(()=>{model.setTitle('Keep my new edit')})
    await act(async()=>{resolve({ok:true,json:async()=>template} as Response)})
    expect(model.getSnapshot().document.title).toBe('Keep my new edit')
    expect(screen.getByRole('alert')).toHaveTextContent('Your map changed while the example loaded')
  })
})

describe('theme and scene authoring', () => {
  it('keeps the pack palette consistent across scenes and offers only clearing for old Paper decoration', () => {
    const source = new EditorModel(blankSheet())
    const decorated = source.getSnapshot().document, back = [...decorated.decorations.back]; back[33] = 'star'
    source.replace({ ...decorated, decorations: { ...decorated.decorations, back } })
    const { model } = open(source.getSnapshot().document)
    chooseTheme('glowworm-gouache-v1', 'glowworm-cave')
    expect(model.getSnapshot().document.themeId).toBe('glowworm-cave')
    expect(screen.queryByRole('tab', { name: 'Device experiments' })).not.toBeInTheDocument()
    expect(screen.getByRole('tab', { name: 'Sensor stations' })).toBeInTheDocument()
    fireEvent.change(screen.getByRole('searchbox', { name: 'Search palette' }), { target: { value: 'colony' } })
    expect(screen.getByRole('button', { name: /^Guiding light colony/ })).toBeInTheDocument()
    selectPaperOption(screen.getByLabelText('Scene'), 'glowworm-outdoor')
    expect(screen.getByRole('button', { name: /^Guiding light colony/ })).toBeInTheDocument()
    expect(model.getSnapshot().document.decorations.back[33]).toBe('star')
    fireEvent.change(screen.getByRole('searchbox', { name: 'Search palette' }), { target: { value: 'gear' } })
    expect(screen.getByText(/No palette items match/)).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Clear search' }))
    fireEvent.click(screen.getByRole('button', { name: 'Behind' }))
    expect(screen.getByRole('button', { name: 'None' })).toBeInTheDocument()
    for (const label of ['Grass', 'Fan', 'Cloud', 'Gear', 'Star']) expect(screen.queryByRole('button', { name: label })).not.toBeInTheDocument()
    clickCell(1, 1)
    expect(model.getSnapshot().document.decorations.back[33]).toBe('none')
    fireEvent.click(screen.getByRole('button', { name: /Undo/ }))
    expect(model.getSnapshot().document.decorations.back[33]).toBe('star')
  })

  it('previews blockers and paint removal and commits a conversion with one undo', () => {
    const source = new EditorModel(blankSheet())
    source.resize(64, 18)
    source.place('lightSwarm', { x: 8, y: 8 })
    const outside = source.place('checkpoint', { x: 40, y: 8 })
    source.paint([{ x: 50, y: 1 }], { layer: 'terrain', value: 'solid' })
    const { model } = open(source.getSnapshot().document)
    const before = model.getSnapshot()
    selectPaperOption(screen.getByLabelText('Theme'), 'alpine-gouache-v1')
    expect(screen.getByRole('dialog')).toHaveTextContent('Conversion blocked')
    expect(screen.getByRole('button', { name: 'Apply theme change' })).toBeDisabled()
    expect(model.getSnapshot()).toBe(before)
    fireEvent.click(screen.getByRole('button', { name: 'Keep map' }))
    expect(model.getSnapshot()).toBe(before)
    act(() => { model.move([outside], -30, 0) })
    const ready = model.getSnapshot()
    selectPaperOption(screen.getByLabelText('Theme'), 'alpine-gouache-v1')
    expect(screen.getByRole('dialog')).toHaveTextContent('1 existing components outside the new palette will be retained')
    expect(screen.getByRole('dialog')).toHaveTextContent('Terrain cells removed: 1')
    expect(model.getSnapshot()).toBe(ready)
    fireEvent.click(screen.getByRole('button', { name: 'Apply theme change' }))
    expect(model.getSnapshot().revision).toBe(ready.revision + 1)
    expect(model.getSnapshot().document.entities).toEqual(ready.document.entities)
    expect(model.getSnapshot().document.dimensions.width).toBe(32)
    fireEvent.click(screen.getByRole('button', { name: /Undo/ }))
    expect(model.getSnapshot().document).toEqual(ready.document)
  })

  it('preserves a legacy Alpine scene and dimensions until adoption or New sheet', () => {
    const legacy = blankThemeSheet('Legacy wide map', { assetPackId: 'alpine-gouache-v1', themeId: 'alpine-storm' }, { width: 64, height: 18, tileSize: 32 })
    const { model } = open(legacy)
    expect(screen.getByLabelText('Map columns')).toBeEnabled()
    selectPaperOption(screen.getByLabelText('Scene'), 'alpine-cliff')
    expect(model.getSnapshot().document.dimensions).toEqual(legacy.dimensions)
    expect(model.getSnapshot().document).not.toHaveProperty('alpineBackground')
    fireEvent.click(screen.getByRole('button', { name: 'Adopt extending mountain background' }))
    expect(model.getSnapshot().document.dimensions.width).toBe(64)
    fireEvent.click(screen.getByRole('button', { name: 'Keep map' }))
    const before = model.getSnapshot().document
    fireEvent.click(screen.getByRole('button', { name: 'New sheet' }))
    expect(model.getSnapshot().document).toMatchObject({ assetPackId: 'alpine-gouache-v1', themeId: 'alpine-cliff', alpineBackground: ALPINE_BACKGROUND, dimensions: { width: 32, height: 64 }, entities: [] })
    expect(screen.getByLabelText('Map columns')).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Add left' })).toBeDisabled()
    fireEvent.click(screen.getAllByRole('button', { name: 'Adjust map size' })[0])
    expect(screen.queryByRole('button', { name: 'Resize left boundary' })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Resize top boundary' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: /Undo/ }))
    expect(model.getSnapshot().document).toEqual(before)
    expect(screen.getByLabelText('Map columns')).toBeEnabled()
  })
})
