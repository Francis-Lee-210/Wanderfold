import { beforeEach, describe, expect, it, vi } from 'vitest'
import { COMPONENTS, componentDefaults, createLevelV2, type ComponentKind, type LevelEntity } from '@journalocracy/contracts'
import { gouacheEntity } from '../../art/gouache-pack'
import { drawGouacheTerrain } from '../../art/gouache-terrain'
import { drawPaperSprite } from '../../art/paper-atlas'
import { renderPaperMap } from './paper-renderer'

vi.mock('../../art/gouache-pack', () => ({ gouacheEntity: vi.fn(() => true), gouacheSprite: vi.fn(() => true) }))
vi.mock('../../art/gouache-terrain', () => ({ drawGouacheTerrain: vi.fn() }))
vi.mock('../../art/paper-atlas', () => ({
  drawPaperSprite: vi.fn(), drawPaperPlatform: vi.fn(), drawPaperSpike: vi.fn(),
  ledgeArtMask: () => 0, solidArtMask: () => 0, spikeHasSolidBacking: () => false,
}))

function item(kind: ComponentKind, x: number, y: number): LevelEntity {
  const def = COMPONENTS[kind]
  return { id: kind, kind, x, y, width: def.width[2], height: def.height[2], definitionVersion: def.version,
    rotation: 0, parameters: componentDefaults(kind), binding: null, activation: null, track: [] }
}
function canvas() {
  const methods = new Map<PropertyKey, unknown>()
  return new Proxy({}, {
    get: (_, key) => { if (!methods.has(key)) methods.set(key, vi.fn()); return methods.get(key) },
    set: (_, key, value) => { methods.set(key, value); return true },
  }) as CanvasRenderingContext2D
}
const overlay = { selectedIds: [], grid: false, back: false, front: false, links: false }
const size = { width: 1024, height: 576 }, view = { x: 0, y: 0, scale: 1 }
beforeEach(() => vi.clearAllMocks())

describe('theme artwork with workshop placement previews', () => {
  it.each(['playerSpawn', 'foldingBridge', 'checkpoint'] as const)('keeps %s artwork consistent when placed, moved and previewed', kind => {
    const placed = item(kind, 2, 8), ghost = item(kind, 12, 8), ctx = canvas()
    renderPaperMap(ctx, size, view, { ...createLevelV2(), assetPackId: 'glowworm-gouache-v1', entities: [placed] }, {
      ...overlay, move: { ids: [placed.id], dx: 3, dy: -1 }, placement: { entity: ghost, valid: true },
    })
    expect(vi.mocked(gouacheEntity).mock.calls.map(([, entity]) => [entity.kind, entity.x, entity.y])).toEqual([
      [kind, 2, 8], [kind, 5, 7], [kind, 12, 8],
    ])
    expect(drawPaperSprite).not.toHaveBeenCalled()
    expect(ctx.strokeRect).toHaveBeenCalledWith(ghost.x * 32, ghost.y * 32, ghost.width * 32, ghost.height * 32)
  })

  it('keeps ordinary paper previews and full travelling activation geometry', () => {
    const ctx = canvas(), ghost = { ...item('ferryPlatform', 4, 8), activation: { x: 4, y: 6, width: 3, height: 2 }, track: [{ x: 4, y: 8 }, { x: 10, y: 8 }] }
    renderPaperMap(ctx, size, view, { ...createLevelV2(), entities: [] }, { ...overlay, placement: { entity: ghost, valid: false } })
    expect(gouacheEntity).not.toHaveBeenCalled()
    expect(drawGouacheTerrain).not.toHaveBeenCalled()
    expect(ctx.strokeRect).toHaveBeenCalledWith(4 * 32, 6 * 32, 3 * 32, 2 * 32)
    expect(ctx.strokeRect).toHaveBeenCalledWith(10 * 32, 6 * 32, 3 * 32, 2 * 32)
    expect(ctx.strokeRect).toHaveBeenCalledWith(ghost.x * 32, ghost.y * 32, ghost.width * 32, ghost.height * 32)
  })

  it.each([false, true])('draws each slope once using terrain surfaces, including cave=%s ghosts', cave => {
    const placed = item('slope', 2, 8), ghost = { ...item('slope', 14, 7), parameters: { risesRight: false } }
    const level = { ...createLevelV2(), assetPackId: 'glowworm-gouache-v1' as const, entities: [placed, ...(cave ? [item('headlamp', 0, 0)] : [])] }
    renderPaperMap(canvas(), size, view, level, { ...overlay, placement: { entity: ghost, valid: true } })
    const calls = vi.mocked(drawGouacheTerrain).mock.calls
    expect(calls).toHaveLength(2)
    expect(calls[0][1]).toBe(level)
    expect(calls[1][1].entities).toEqual([ghost])
    expect(calls[1][1].terrain.every(cell => cell === 'empty')).toBe(true)
    expect(calls[1][2]).toBe(cave ? 'limestone' : 'pasture')
    expect(vi.mocked(gouacheEntity).mock.calls.some(([, entity]) => entity.kind === 'slope')).toBe(false)
  })
})
