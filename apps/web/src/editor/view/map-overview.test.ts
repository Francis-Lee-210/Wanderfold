import { afterEach, expect, it, vi } from 'vitest'
import { createLevelV2 } from '@journalocracy/contracts'
import { mapOverview } from './map-overview'

afterEach(() => vi.restoreAllMocks())
it('reuses the one-pixel-per-cell surface while viewport and hover change', () => {
  const context = { fillRect: vi.fn(), beginPath: vi.fn(), stroke: vi.fn(), moveTo: vi.fn(), lineTo: vi.fn() } as unknown as CanvasRenderingContext2D
  const getContext = vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(context)
  const level = { ...createLevelV2(), dimensions: { width: 1024, height: 16, tileSize: 32 as const }, entities: [], terrain: Array(16384).fill('solid'), decorations: { back: Array(16384).fill('none'), front: Array(16384).fill('none') } }
  const first = mapOverview(level, true, true)
  expect(first?.width).toBe(1024)
  expect(first?.height).toBe(16)
  const draws = vi.mocked(context.fillRect).mock.calls.length
  expect(mapOverview(level, true, true)).toBe(first)
  expect(vi.mocked(context.fillRect).mock.calls.length).toBe(draws)
  expect(getContext).toHaveBeenCalledTimes(1)
  expect(mapOverview(level, false, true)).not.toBe(first)
  expect(mapOverview({ ...level, title: 'New revision' }, true, true)).not.toBe(first)
})
