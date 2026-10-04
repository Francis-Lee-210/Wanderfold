import { selectPaperOption, openPaperSelect } from '../test/paper-select'
import { act, cleanup, fireEvent, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { render } from '../test/router'
import { Workshop } from './Workshop'
import { EditorModel } from './core/editor-model'
import { RecoveryStore } from './core/recovery'
import { BrowserDraft, blankSheet } from './view/browser-draft'
import { fitViewport } from './view/viewport'

beforeEach(() => {
  vi.useFakeTimers()
  vi.stubGlobal('ResizeObserver', class { observe() {} disconnect() {} })
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null)
  vi.stubGlobal('PointerEvent', class extends MouseEvent { pointerId: number; constructor(type: string, init: PointerEventInit = {}) { super(type, init); this.pointerId = init.pointerId ?? 1 } })
  HTMLCanvasElement.prototype.setPointerCapture = vi.fn(); HTMLCanvasElement.prototype.hasPointerCapture = () => true; HTMLCanvasElement.prototype.releasePointerCapture = vi.fn()
  HTMLButtonElement.prototype.setPointerCapture = vi.fn(); HTMLButtonElement.prototype.hasPointerCapture = () => true; HTMLButtonElement.prototype.releasePointerCapture = vi.fn()
  vi.spyOn(HTMLCanvasElement.prototype, 'getBoundingClientRect').mockReturnValue({ x: 0, y: 0, left: 0, top: 0, right: 800, bottom: 600, width: 800, height: 600, toJSON: () => ({}) })
})
afterEach(() => { cleanup(); vi.restoreAllMocks(); vi.unstubAllGlobals(); vi.useRealTimers() })

function open(seed = blankSheet('Connection workshop')) {
  const storage = new Map<string, string>()
  const store = new RecoveryStore({ getItem: key => storage.get(key) ?? null, setItem: (key, value) => { storage.set(key, value) }, removeItem: key => { storage.delete(key) } }, 'connection-test', 'workshop')
  const draft = new BrowserDraft(store, async action => action(), { document: seed, baseRevision: null })
  render(<Workshop draft={draft} />)
  return draft.model
}
function clickCell(x: number, y: number) {
  const view = fitViewport({ width: 800, height: 600 }, 32, 18)
  const point = { clientX: view.x + (x + .5) * 32 * view.scale, clientY: view.y + (y + .5) * 32 * view.scale, pointerId: 1, button: 0 }
  const canvas = screen.getByLabelText('Level map canvas')
  fireEvent.pointerDown(canvas, point); fireEvent.pointerUp(canvas, point)
}
function chooseComponent(label: string) {
  fireEvent.change(screen.getByRole('searchbox', { name: 'Search palette' }), { target: { value: label } })
  fireEvent.click(screen.getByRole('button', { name: new RegExp(`^${label}`) }))
}

it('connects from the real source inspector after canvas picking and requires explicit confirmation', () => {
  const model = open()
  chooseComponent('Resonance stone'); clickCell(4, 8)
  chooseComponent('Paper gate'); clickCell(18, 8)
  const source = model.getSnapshot().document.entities.find(item => item.kind === 'resonanceSwitch')!
  const gate = model.getSnapshot().document.entities.find(item => item.kind === 'gate')!
  fireEvent.click(screen.getByRole('button', { name: 'Select tool' })); clickCell(4, 8)
  const before = model.getSnapshot()
  fireEvent.click(screen.getByRole('button', { name: 'Connect to…' }))
  expect(screen.getByRole('combobox', { name: 'Connection destination' })).toHaveFocus()
  clickCell(18, 8)
  expect(screen.getByRole('combobox', { name: 'Connection destination' })).toHaveValue(gate.id)
  expect(screen.getByRole('combobox', { name: 'Connection destination action' })).toHaveValue('toggle')
  expect(model.getSnapshot().selectedIds).toEqual([source.id])
  expect(model.getSnapshot().document).toBe(before.document)
  expect(model.getSnapshot().revision).toBe(before.revision)
  expect(screen.getByRole('heading', { name: 'Resonance stone' })).toBeInTheDocument()
  fireEvent.click(screen.getByRole('button', { name: 'Connect' }))
  expect(model.getSnapshot().document.links).toEqual([{ id: expect.any(String), from: source.id, output: 'pulse', to: gate.id, input: 'toggle' }])
  expect(model.getSnapshot().revision).toBe(before.revision + 1)
  expect(model.getSnapshot().selectedIds).toEqual([source.id])
  fireEvent.click(screen.getByRole('button', { name: /Undo/ }))
  expect(model.getSnapshot().document).toEqual(before.document)
  fireEvent.click(screen.getByRole('button', { name: /Redo/ }))
  expect(model.getSnapshot().document.links[0].from).toBe(source.id)
})

it('offers an explicit replacement and supports the complete destination flow through form controls', () => {
  const seed = new EditorModel(blankSheet('Replace connection'))
  const original = seed.place('resonanceSwitch', { x: 3, y: 6 }), source = seed.place('resonanceSwitch', { x: 9, y: 6 }), gate = seed.place('gate', { x: 18, y: 6 })
  seed.connect({ from: original, output: 'pulse', to: gate, input: 'toggle' })
  const model = open(seed.getSnapshot().document)
  act(() => model.select([source]))
  fireEvent.click(screen.getByRole('button', { name: 'Connect to…' }))
  const destination = screen.getByRole('combobox', { name: 'Connection destination' })
  expect(within(openPaperSelect(destination)).getAllByRole('option').map(option => option.dataset.value)).toEqual(['', gate])
  selectPaperOption(destination, gate)
  expect(model.getSnapshot().document.links[0].from).toBe(original)
  expect(screen.getByRole('button', { name: 'Replace connection' })).toBeEnabled()
  const before = model.getSnapshot()
  fireEvent.click(screen.getByRole('button', { name: 'Replace connection' }))
  expect(model.getSnapshot().revision).toBe(before.revision + 1)
  expect(model.getSnapshot().document.links).toHaveLength(1)
  expect(model.getSnapshot().document.links[0].from).toBe(source)
  fireEvent.click(screen.getByRole('button', { name: /Undo/ }))
  expect(model.getSnapshot().document).toEqual(before.document)
})

it('cancels pending wiring with canvas Escape or a tool change while retaining the source and history', () => {
  const seed = new EditorModel(blankSheet('Cancel wiring')), source = seed.place('resonanceSwitch', { x: 4, y: 8 })
  seed.place('gate', { x: 18, y: 8 })
  const model = open(seed.getSnapshot().document)
  act(() => model.select([source]))
  const before = model.getSnapshot()
  const start = screen.getByRole('button', { name: 'Connect to…' }); start.focus(); fireEvent.click(start)
  clickCell(18, 8)
  fireEvent.keyDown(screen.getByLabelText('Level map canvas'), { key: 'Escape' })
  expect(screen.queryByRole('combobox', { name: 'Connection destination' })).not.toBeInTheDocument()
  expect(model.getSnapshot().selectedIds).toEqual([source])
  expect(model.getSnapshot().document).toBe(before.document)
  expect(model.getSnapshot().revision).toBe(before.revision)
  fireEvent.click(screen.getByRole('button', { name: 'Connect to…' }))
  fireEvent.click(screen.getByRole('button', { name: 'Brush tool' }))
  expect(screen.queryByRole('combobox', { name: 'Connection destination' })).not.toBeInTheDocument()
  expect(screen.getByRole('button', { name: 'Brush tool' })).toHaveAttribute('aria-pressed', 'true')
  expect(model.getSnapshot().selectedIds).toEqual([source])
  expect(model.getSnapshot().document).toBe(before.document)
})
