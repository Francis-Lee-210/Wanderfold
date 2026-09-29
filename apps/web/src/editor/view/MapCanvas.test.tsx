import { act, cleanup, render } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { createLevelV2 } from '@journalocracy/contracts'
import { loadGouachePack } from '../../art/gouache-pack'
import { EditorModel } from '../core/editor-model'
import { analyzeResize } from '../core/resize-analysis'
import { MapCanvas } from './MapCanvas'
import { renderPaperMap } from './paper-renderer'
import { fitViewport } from './viewport'

vi.mock('../../art/gouache-pack', () => ({ loadGouachePack: vi.fn() }))
vi.mock('./paper-renderer', () => ({ renderPaperMap: vi.fn() }))
afterEach(() => { cleanup(); vi.restoreAllMocks(); vi.unstubAllGlobals(); vi.clearAllMocks() })

it('repaints after gouache loads while retaining the proposed resize viewport and overlay', async () => {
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
  const view = fitViewport({ width: 800, height: 600 }, 64, 24)
  expect(vi.mocked(renderPaperMap).mock.lastCall?.[2]).toEqual(view)
  expect(ctx.strokeRect).toHaveBeenCalledWith(view.x, view.y, 64 * 32 * view.scale, 24 * 32 * view.scale)
  expect(model.getSnapshot()).toBe(snapshot)
})
