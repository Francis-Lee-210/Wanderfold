import { afterEach, expect, it, vi } from 'vitest'
import { COMPONENTS, componentDefaults, createLevelV2, type LevelEntity } from '@journalocracy/contracts'
import { drawNeutralTerrain, mapOverview } from './map-overview'

afterEach(() => vi.restoreAllMocks())
it('clips neutral detailed terrain to the visible cells without changing the document', () => {
  const level = createLevelV2(), context = { fillRect: vi.fn() } as unknown as CanvasRenderingContext2D
  const before = JSON.stringify(level)
  drawNeutralTerrain(context, level, 32, { x: 0, y: 17, width: 2, height: 1 })
  expect(context.fillRect).toHaveBeenCalledTimes(2)
  expect(context.fillRect).toHaveBeenCalledWith(0, 544, 32, 32)
  expect(context.fillRect).toHaveBeenCalledWith(32, 544, 32, 32)
  expect(JSON.stringify(level)).toBe(before)
})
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

it('shows the exact ceiling-root rock footprint at overview scale', () => {
  const context = { fillRect: vi.fn() } as unknown as CanvasRenderingContext2D
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(context)
  const arch: LevelEntity = { id: 'arch', kind: 'lowArch', x: 8, y: 12, width: 5, height: 2,
    definitionVersion: COMPONENTS.lowArch.version, rotation: 0, parameters: componentDefaults('lowArch'), binding: null, activation: null, track: [] }
  const level = createLevelV2()
  mapOverview({ ...level, terrain: level.terrain.map(() => 'empty'), entities: [arch] }, false, false)
  expect(context.fillRect).toHaveBeenCalledWith(8, 0, expect.closeTo(5 / 12), 5.6875)
  expect(vi.mocked(context.fillRect).mock.calls.some(([, , , height]) => height === 13.375)).toBe(true)
  expect(context.fillRect).not.toHaveBeenCalledWith(8, 12, 5, 2)
})

it.each([false, true])('keeps the authored slope triangle at overview scale for risesRight=%s', risesRight => {
  const context = { fillRect: vi.fn(), beginPath: vi.fn(), moveTo: vi.fn(), lineTo: vi.fn(), closePath: vi.fn(), fill: vi.fn() } as unknown as CanvasRenderingContext2D
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(context)
  const slope: LevelEntity = { id: 'slope', kind: 'slope', x: 4, y: 4, width: 4, height: 2, definitionVersion: COMPONENTS.slope.version,
    rotation: 0, parameters: { ...componentDefaults('slope'), risesRight }, binding: null, activation: null, track: [] }
  const level = createLevelV2()
  mapOverview({ ...level, terrain: level.terrain.map(() => 'empty'), entities: [slope] }, false, false)
  expect(context.moveTo).toHaveBeenCalledWith(4, risesRight ? 6 : 4)
  expect(context.lineTo).toHaveBeenNthCalledWith(1, 8, risesRight ? 4 : 6)
  expect(context.lineTo).toHaveBeenNthCalledWith(2, 8, 6)
  expect(context.fillRect).not.toHaveBeenCalledWith(4, 4, 4, 2)
})

it('omits both historical decoration layers at overview scale without changing saved arrays', () => {
  const context = { fillRect: vi.fn() } as unknown as CanvasRenderingContext2D
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(context)
  const original = createLevelV2(), level = { ...original, entities: [], terrain: original.terrain.map(() => 'empty' as const), decorations: { back: [...original.decorations.back], front: [...original.decorations.front] } }
  for (const [index, kind] of (['grass', 'fan', 'cloud', 'gear', 'star'] as const).entries()) { level.decorations.back[index] = kind; level.decorations.front[index + 32] = kind }
  const before = JSON.stringify(level)
  mapOverview(level, true, true)
  expect(context.fillRect).toHaveBeenCalledExactlyOnceWith(0, 0, 32, 18)
  expect(JSON.stringify(level)).toBe(before)
})
