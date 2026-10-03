import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { createLevelV2 } from '@journalocracy/contracts'
import { loadGouachePack } from '../../art/gouache-pack'
import { EditorModel } from '../core/editor-model'
import { analyzeResize, type ResizeAnalysis } from '../core/resize-analysis'
import { MapCanvas } from './MapCanvas'
import { renderPaperMap } from './paper-renderer'
import { fitViewport } from './viewport'
import { blankSheet } from './browser-draft'

vi.mock('../../art/gouache-pack', () => ({ loadGouachePack: vi.fn() }))
vi.mock('./paper-renderer', () => ({ renderPaperMap: vi.fn() }))
afterEach(() => { cleanup(); vi.restoreAllMocks(); vi.unstubAllGlobals(); vi.clearAllMocks() })

it('pins the fit camera through a surface resize during an entity pointer gesture', () => {
  let resize!: ResizeObserverCallback
  vi.stubGlobal('ResizeObserver', class { constructor(callback: ResizeObserverCallback) { resize = callback } observe() {} disconnect() {} })
  vi.stubGlobal('PointerEvent', class extends MouseEvent { pointerId: number; constructor(type: string, init: PointerEventInit = {}) { super(type, init); this.pointerId = init.pointerId ?? 1 } })
  HTMLButtonElement.prototype.setPointerCapture = vi.fn(); HTMLButtonElement.prototype.hasPointerCapture = () => true; HTMLButtonElement.prototype.releasePointerCapture = vi.fn()
  const ctx = { setTransform: vi.fn(), save: vi.fn(), restore: vi.fn(), fillRect: vi.fn(), strokeRect: vi.fn(), setLineDash: vi.fn() }
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(ctx as unknown as CanvasRenderingContext2D)
  const model = new EditorModel(blankSheet()), id = model.place('railPlatform', { x: 5, y: 8 }); model.select([id])
  render(<MapCanvas model={model} snapshot={model.getSnapshot()} tool="select" brush={{ layer: 'terrain', value: 'solid' }} component="railPlatform" clipboard={null} region={null} layers={{ grid: true, back: true, front: true, links: false, activation: true }} resizePreview={null} paletteDrag={null} onPaletteDragChange={vi.fn()} onPaletteDragEnd={vi.fn()} onRegion={vi.fn()} onActivationPlaced={vi.fn()} report={vi.fn()} run={action => action()} />)
  const original = vi.mocked(renderPaperMap).mock.lastCall?.[2]
  const handle = screen.getByRole('button', { name: 'Resize component right' })
  fireEvent.pointerDown(handle, { pointerId: 2, button: 0, clientX: 100, clientY: 100 })
  act(() => { resize([{ contentRect: { width: 650, height: 450 } } as ResizeObserverEntry], {} as ResizeObserver) })
  expect(vi.mocked(renderPaperMap).mock.lastCall?.[2]).toEqual(original)
  fireEvent.wheel(screen.getByLabelText('Level map canvas'), { deltaX: 30, deltaY: 40 }); expect(vi.mocked(renderPaperMap).mock.lastCall?.[2]).toEqual(original)
  fireEvent.pointerCancel(handle, { pointerId: 2 })
  fireEvent.wheel(screen.getByLabelText('Level map canvas'), { deltaX: 30, deltaY: 40 }); expect(vi.mocked(renderPaperMap).mock.lastCall?.[2]).not.toEqual(original)
})

it('repaints after gouache loads while retaining the committed viewport and proposed overlay', async () => {
  let finishLoading!: () => void
  vi.mocked(loadGouachePack).mockReturnValue(new Promise<void>(resolve => { finishLoading = resolve }))
  vi.stubGlobal('ResizeObserver', class { observe() {} disconnect() {} })
  const ctx = { setTransform: vi.fn(), save: vi.fn(), restore: vi.fn(), fillRect: vi.fn(), strokeRect: vi.fn(), setLineDash: vi.fn() }
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(ctx as unknown as CanvasRenderingContext2D)
  const model = new EditorModel({ ...createLevelV2(), assetPackId: 'glowworm-gouache-v1' })
  const snapshot = model.getSnapshot(), preview = analyzeResize(snapshot.document, 64, 24)
  render(<MapCanvas model={model} snapshot={snapshot} tool="brush" brush={{ layer: 'terrain', value: 'solid' }} component="checkpoint"
    clipboard={null} region={null} layers={{ grid: true, back: true, front: true, links: false, activation: false }} resizePreview={preview}
    paletteDrag={null} onPaletteDragChange={vi.fn()} onPaletteDragEnd={vi.fn()} onRegion={vi.fn()} onActivationPlaced={vi.fn()} report={vi.fn()} run={action => action()} />)
  const before = vi.mocked(renderPaperMap).mock.calls.length
  ctx.strokeRect.mockClear()
  await act(async () => { finishLoading() })
  expect(vi.mocked(renderPaperMap).mock.calls.length).toBeGreaterThan(before)
  const view = fitViewport({ width: 800, height: 600 }, 32, 18)
  expect(vi.mocked(renderPaperMap).mock.lastCall?.[2]).toEqual(view)
  expect(ctx.strokeRect).toHaveBeenCalledWith(view.x, view.y, 64 * 32 * view.scale, 24 * 32 * view.scale)
  expect(model.getSnapshot()).toBe(snapshot)
})

it('keeps manual pan, zoom and selection while staging and cancelling a shifted boundary', () => {
  vi.stubGlobal('ResizeObserver', class { observe() {} disconnect() {} })
  const ctx = { setTransform: vi.fn(), save: vi.fn(), restore: vi.fn(), fillRect: vi.fn(), strokeRect: vi.fn(), setLineDash: vi.fn() }
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(ctx as unknown as CanvasRenderingContext2D)
  const model = new EditorModel(createLevelV2())
  model.select([model.getSnapshot().document.entities[0].id])
  const snapshot = model.getSnapshot()
  const draw = (resizePreview: ResizeAnalysis | null) => <MapCanvas model={model} snapshot={snapshot} tool="pan" brush={{ layer: 'terrain', value: 'solid' }} component="checkpoint"
    clipboard={null} region={null} layers={{ grid: true, back: true, front: true, links: false, activation: false }} resizePreview={resizePreview}
    paletteDrag={null} onPaletteDragChange={vi.fn()} onPaletteDragEnd={vi.fn()} onRegion={vi.fn()} onActivationPlaced={vi.fn()} report={vi.fn()} run={action => action()} />
  const { rerender } = render(draw(null))
  fireEvent.click(screen.getByRole('button', { name: 'Zoom in' }))
  fireEvent.wheel(screen.getByLabelText('Level map canvas'), { deltaX: 80, deltaY: -35 })
  const manual = vi.mocked(renderPaperMap).mock.lastCall?.[2]
  expect(manual).not.toEqual(fitViewport({ width: 800, height: 600 }, 32, 18))
  rerender(draw(analyzeResize(snapshot.document, { originX: -4, originY: -3, width: 40, height: 24 })))
  expect(vi.mocked(renderPaperMap).mock.lastCall?.[2]).toEqual(manual)
  rerender(draw(null))
  expect(vi.mocked(renderPaperMap).mock.lastCall?.[2]).toEqual(manual)
  expect(model.getSnapshot()).toBe(snapshot)
})
