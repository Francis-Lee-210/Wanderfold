import { beforeEach, describe, expect, it, vi } from 'vitest'
import { COMPONENTS, componentDefaults, createLevelV2, type LevelDocumentV2, type LevelEntity } from '@journalocracy/contracts'
import { drawPaperSprite } from './paper-atlas'
import { drawPaperSlope, drawPaperTerrain } from './paper-terrain'

vi.mock('./paper-atlas', async importOriginal => ({ ...await importOriginal<typeof import('./paper-atlas')>(), drawPaperSprite: vi.fn() }))

function slope(risesRight: boolean, overrides: Partial<LevelEntity> = {}): LevelEntity {
  return { id: 'slope', kind: 'slope', definitionVersion: COMPONENTS.slope.version, rotation: 0,
    x: 4, y: 4, width: 4, height: 4, parameters: { ...componentDefaults('slope'), risesRight }, binding: null, activation: null, track: [], ...overrides }
}
function level(entity: LevelEntity): LevelDocumentV2 {
  const doc = createLevelV2()
  return { ...doc, terrain: doc.terrain.map(() => 'empty'), entities: [entity] }
}
function canvas() {
  return { save: vi.fn(), restore: vi.fn(), beginPath: vi.fn(), moveTo: vi.fn(), lineTo: vi.fn(), closePath: vi.fn(), clip: vi.fn(), fillRect: vi.fn(), transform: vi.fn() } as unknown as CanvasRenderingContext2D
}
const wholeView = { left: 0, top: 0, right: 1024, bottom: 576 }
beforeEach(() => vi.clearAllMocks())

describe('Paper Theatre slope terrain', () => {
  it.each([false, true])('clips folds and the existing teal top to risesRight=%s geometry', risesRight => {
    const entity = slope(risesRight), doc = level(entity), ctx = canvas()
    drawPaperTerrain(ctx, doc, wholeView)
    expect(ctx.moveTo).toHaveBeenNthCalledWith(1, 128, risesRight ? 256 : 128)
    expect(ctx.lineTo).toHaveBeenNthCalledWith(1, 256, risesRight ? 128 : 256)
    expect(ctx.lineTo).toHaveBeenNthCalledWith(2, 256, 256)
    expect(ctx.clip).toHaveBeenCalledTimes(2)
    expect(vi.mocked(ctx.clip).mock.invocationCallOrder[0]).toBeLessThan(vi.mocked(drawPaperSprite).mock.invocationCallOrder[0])
    expect(ctx.transform).toHaveBeenNthCalledWith(1, 1, risesRight ? -1 : 1, 0, 1, 128, risesRight ? 256 : 128)
    expect(vi.mocked(drawPaperSprite).mock.calls.some(([, id]) => id === 'solid-15')).toBe(true)
    expect(vi.mocked(drawPaperSprite).mock.calls.filter(([, id, x, y]) => id === 'solid-14' && x === 0 && y === 0)).toHaveLength(4)
    expect(vi.mocked(drawPaperSprite).mock.calls.every(([, id]) => id.startsWith('solid-'))).toBe(true)
  })

  it.each([false, true])('closes the high-side and underside seams with adjoining solids for risesRight=%s', risesRight => {
    const entity = slope(risesRight), original = level(entity), { width } = original.dimensions
    const terrain = [...original.terrain]
    for (let y = 8; y <= 9; y++) for (let x = 2; x <= 10; x++) terrain[y * width + x] = 'solid'
    const wallX = risesRight ? 8 : 3
    for (let y = 4; y <= 7; y++) terrain[y * width + wallX] = 'solid'
    const doc = { ...original, terrain }
    drawPaperTerrain(canvas(), doc, wholeView)
    expect(drawPaperSprite).toHaveBeenCalledWith(expect.anything(), 'solid-15', 5 * 32, 8 * 32)
    expect(drawPaperSprite).toHaveBeenCalledWith(expect.anything(), risesRight ? 'solid-12' : 'solid-6', wallX * 32, 4 * 32)
    const edgeX = risesRight ? 7 : 4
    expect(drawPaperSprite).toHaveBeenCalledWith(expect.anything(), 'solid-15', edgeX * 32, 5 * 32)
    // Removing physical ground reveals the shared coral underside again.
    vi.mocked(drawPaperSprite).mockClear()
    const unsupported = { ...doc, terrain: doc.terrain.map(() => 'empty') as LevelDocumentV2['terrain'] }
    drawPaperSlope(canvas(), unsupported, entity, wholeView)
    expect(drawPaperSprite).toHaveBeenCalledWith(expect.anything(), 'solid-11', 5 * 32, 7 * 32)
  })

  it('bounds detailed drawing to the viewport on a long map and an oversized preview', () => {
    const entity = slope(true, { x: 900 }), doc = level(entity)
    const long = { ...doc, dimensions: { width: 1024, height: 16, tileSize: 32 as const }, terrain: Array(16384).fill('solid') }
    drawPaperTerrain(canvas(), long, { left: 32, top: 32, right: 96, bottom: 96 })
    expect(drawPaperSprite).toHaveBeenCalledTimes(4)
    vi.mocked(drawPaperSprite).mockClear()
    drawPaperSlope(canvas(), doc, slope(false, { x: 0, y: 0, width: 16, height: 16 }), { left: 0, top: 64, right: 64, bottom: 128 })
    expect(vi.mocked(drawPaperSprite).mock.calls.length).toBeLessThanOrEqual(6)
    expect(vi.mocked(drawPaperSprite).mock.calls.filter(([, , x, y]) => x !== 0 || y !== 0).every(([, , x, y]) => x >= 0 && x < 64 && y >= 64 && y < 128)).toBe(true)
  })

  it('retains bottom scenery extension without extending one-way terrain or authored geometry', () => {
    const original = level(slope(true, { x: 20 })), { width, height } = original.dimensions
    const terrain = [...original.terrain]
    terrain[(height - 1) * width + 1] = 'solid'
    terrain[(height - 1) * width + 2] = 'oneWay'
    const doc = { ...original, terrain }
    const before = JSON.stringify(doc)
    drawPaperTerrain(canvas(), doc, { left: 32, top: (height - 1) * 32, right: 96, bottom: (height + 2) * 32 }, true)
    const sprites = vi.mocked(drawPaperSprite).mock.calls
    expect(sprites.filter(([, id]) => id.startsWith('solid-'))).toHaveLength(3)
    expect(sprites.filter(([, id]) => id.startsWith('ledge-'))).toHaveLength(1)
    expect(JSON.stringify(doc)).toBe(before)
  })
})
