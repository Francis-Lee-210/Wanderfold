import { afterEach, expect, it, vi } from 'vitest'
import { createLevelV2, type LevelDocumentV2 } from '@journalocracy/contracts'
import { roundEntity, roundSprite, roundTerrain } from '../../art/round-door-pack'
import { renderPaperMap } from './paper-renderer'

vi.mock('../../art/round-door-pack', () => ({ roundEntity: vi.fn(() => true), roundSprite: vi.fn(), roundTerrain: vi.fn() }))
afterEach(() => vi.restoreAllMocks())

function context() {
  return Object.fromEntries(['clearRect', 'fillRect', 'save', 'restore', 'translate', 'scale', 'beginPath', 'rect', 'clip', 'drawImage', 'strokeRect', 'setLineDash', 'moveTo', 'lineTo', 'stroke'].map(name => [name, vi.fn()])) as unknown as CanvasRenderingContext2D
}

it('keeps round-door detail culled and switches to a cached overview at low zoom', () => {
  const level: LevelDocumentV2 = { ...createLevelV2(), assetPackId: 'round-door-gouache-v1', themeId: 'round-door-volcanic' }
  const ctx = context(), overviewContext = context()
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(overviewContext)
  const overlay = { selectedIds: [], grid: false, back: true, front: true, links: false }
  renderPaperMap(ctx, { width: 320, height: 192 }, { x: -320, y: 0, scale: 1 }, level, overlay)
  expect(roundTerrain).toHaveBeenCalledExactlyOnceWith(ctx, level, { left: 320, top: 0, right: 640, bottom: 192 })
  expect(roundSprite).toHaveBeenCalledTimes(1)
  expect(roundEntity).not.toHaveBeenCalled() // Both endpoints lie outside this viewport.

  const spawn = level.entities.find(entity => entity.kind === 'playerSpawn')!
  renderPaperMap(ctx, { width: 320, height: 192 }, { x: -spawn.x * 32, y: -spawn.y * 32, scale: 1 }, level, overlay)
  expect(roundEntity).toHaveBeenCalledWith(ctx, spawn)

  vi.mocked(roundTerrain).mockClear(); vi.mocked(roundSprite).mockClear(); vi.mocked(roundEntity).mockClear()
  renderPaperMap(ctx, { width: 320, height: 192 }, { x: 0, y: 0, scale: .05 }, level, overlay)
  const draws = vi.mocked(overviewContext.fillRect).mock.calls.length
  const cached = vi.mocked(ctx.drawImage).mock.calls[0][0]
  renderPaperMap(ctx, { width: 320, height: 192 }, { x: 2, y: 0, scale: .06 }, level, overlay)
  expect(ctx.drawImage).toHaveBeenLastCalledWith(cached, 0, 0, level.dimensions.width * 32, level.dimensions.height * 32)
  expect(overviewContext.fillRect).toHaveBeenCalledTimes(draws)
  expect(roundTerrain).not.toHaveBeenCalled()
  expect(roundSprite).not.toHaveBeenCalled()
  expect(roundEntity).not.toHaveBeenCalled()
})
