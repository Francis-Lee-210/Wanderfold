import { beforeEach, describe, expect, it, vi } from 'vitest'
import { COMPONENTS, componentDefaults, type ComponentKind, type LevelEntity } from '@journalocracy/contracts'
import { lowArchSolidRects } from '../editor/core/spike-attachment'
import { drawPaperSprite } from './paper-atlas'
import { drawPaperHazard, isPaperHazardKind } from './paper-hazards'
import { paperPack } from './paper-pack.generated'
import type { DesktopState } from '../desktop-playtest/types'

vi.mock('./paper-atlas', () => ({ drawPaperSprite: vi.fn() }))

function entity(kind: ComponentKind, overrides: Partial<LevelEntity> = {}): LevelEntity {
  const def = COMPONENTS[kind]
  return { id: kind, kind, x: 4, y: 4, width: def.width[2], height: def.height[2], definitionVersion: def.version,
    rotation: 0, parameters: componentDefaults(kind), binding: null, activation: null, track: [], ...overrides }
}
function canvas() {
  const methods = new Map<PropertyKey, unknown>([['globalAlpha', 1]])
  return new Proxy({}, {
    get: (_, key) => { if (!methods.has(key)) methods.set(key, vi.fn()); return methods.get(key) },
    set: (_, key, value) => { methods.set(key, value); return true },
  }) as CanvasRenderingContext2D
}
const wholeView = { left: 0, top: 0, right: 1024, bottom: 1024 }
const alpine: NonNullable<DesktopState['alpine']> = { climbing: false, resisting: false, ropeTaut: false, hammerSeconds: 0, confirmed: [], anchor: null, storm: null, hazards: [] }
const runtime = { elapsedSeconds: 0, alpine, cavern: { sliding: false, slideDriveDirection: 0 as const, slideOwnerId: null, facing: 1, lampSeconds: 0, lampRadius: 0, cracks: {}, swarms: [] } }
beforeEach(() => vi.clearAllMocks())

describe('native Paper hazard artwork', () => {
  it.each(['crumblingLedge', 'lowArch', 'rockfall', 'avalanche', 'blizzard', 'fallZone'] as const)('renders %s without missing sprite IDs or text fallback and leaves inputs intact', kind => {
    const ctx = canvas(), item = entity(kind, kind === 'lowArch' ? { y: 12 } : {}), before = JSON.stringify(item)
    expect(drawPaperHazard(ctx, item, wholeView)).toBe(true)
    expect(ctx.stroke).toHaveBeenCalled()
    expect(ctx.fillText).not.toHaveBeenCalled()
    expect(vi.mocked(drawPaperSprite).mock.calls.every(([, id]) => !!paperPack.sprites[id])).toBe(true)
    expect(JSON.stringify(item)).toBe(before)
  })

  it('limits this renderer to the six requested hazards', () => {
    const ctx = canvas()
    for (const kind of ['spikeUp', 'glowThread', 'sideCurrent', 'flameVent', 'slope'] as const) {
      expect(isPaperHazardKind(kind)).toBe(false)
      expect(drawPaperHazard(ctx, entity(kind), wholeView)).toBe(false)
    }
    expect(ctx.save).not.toHaveBeenCalled()
  })

  it('uses all twelve exact physical arch columns and keeps the ceiling visible above an offscreen anchor', () => {
    const ctx = canvas(), arch = entity('lowArch', { x: 8, y: 12 })
    const view = { left: 256, top: 32, right: 320, bottom: 96 }
    drawPaperHazard(ctx, arch, view)
    const columns = lowArchSolidRects(arch)
    expect(columns).toHaveLength(12)
    for (const column of columns) expect(ctx.rect).toHaveBeenCalledWith(column.left * 32, 0, (column.right - column.left) * 32, column.bottom * 32)
    expect(ctx.lineTo).toHaveBeenCalledWith(256, 182)
    expect(vi.mocked(drawPaperSprite).mock.calls).toHaveLength(4)
    expect(vi.mocked(drawPaperSprite).mock.calls.every(([, id, x, y]) => id === 'solid-15' && x >= 256 && x < 320 && y >= 32 && y < 96)).toBe(true)
  })

  it('shows only the eight-pixel one-way crumble support, strengthens cracks, and removes collapsed support', () => {
    const item = entity('crumblingLedge'), fresh = canvas(), cracking = canvas(), gone = canvas()
    const strengths: number[] = []
    vi.mocked(cracking.stroke).mockImplementation(() => { if (cracking.strokeStyle === paperPack.palette.coralShade) strengths.push(cracking.lineWidth) })
    drawPaperHazard(fresh, item, wholeView)
    drawPaperHazard(cracking, item, wholeView, { runtime: { ...runtime, cavern: { ...runtime.cavern, cracks: { [item.id]: .75 } } } })
    drawPaperHazard(gone, item, wholeView, { runtime: { ...runtime, cavern: { ...runtime.cavern, cracks: { [item.id]: 1 } } } })
    expect(fresh.fillRect).toHaveBeenCalledWith(128, 128, 96, 8)
    expect(cracking.fillRect).toHaveBeenCalledWith(128, 128, 96, 8)
    expect(Math.max(...strengths)).toBeGreaterThan(2)
    expect(gone.fillRect).not.toHaveBeenCalled()
    expect(gone.stroke).not.toHaveBeenCalled()
  })

  it.each(['rockfall', 'avalanche'] as const)('draws a %s front only from a falling snapshot, using its exact bounds', kind => {
    const item = entity(kind), front = { left: 143, top: 231, right: 191, bottom: 257 }
    const source = { ...runtime, elapsedSeconds: 3, alpine: { ...alpine, hazards: [{ id: item.id, phase: 'falling' as const, front }] } }
    const before = JSON.stringify(source), falling = canvas(), warning = canvas(), dormant = canvas()
    drawPaperHazard(falling, item, wholeView, { runtime: source })
    drawPaperHazard(warning, item, wholeView, { runtime: { ...source, alpine: { ...source.alpine, hazards: [{ id: item.id, phase: 'warning', front: null }] } } })
    drawPaperHazard(dormant, item, wholeView)
    expect(falling.rect).toHaveBeenCalledWith(143, 231, 48, 26)
    expect(warning.rect).not.toHaveBeenCalledWith(143, 231, 48, 26)
    expect(dormant.fill).not.toHaveBeenCalled()
    expect(warning.fill).not.toHaveBeenCalled()
    expect(falling.fill).toHaveBeenCalled()
    expect(JSON.stringify(source)).toBe(before)
  })

  it('uses the configured wind direction without simulating a new storm state', () => {
    const left = canvas(), right = canvas(), item = entity('blizzard', { x: 0, y: 0, width: 2, height: 2 })
    drawPaperHazard(left, item, wholeView)
    drawPaperHazard(right, { ...item, parameters: { ...item.parameters, blowsLeft: false } }, wholeView)
    // The central ribbon tip is to the left/right of its stem in each case.
    expect(left.lineTo).toHaveBeenCalledWith(13, 27)
    expect(right.lineTo).toHaveBeenCalledWith(55, 27)
  })

  it.each(['crumblingLedge', 'lowArch', 'rockfall', 'avalanche', 'blizzard', 'fallZone'] as const)('culls offscreen %s and bounds details to a small viewport', kind => {
    const hidden = canvas(), visible = canvas()
    drawPaperHazard(hidden, entity(kind, { x: 200, y: 200 }), { left: 0, top: 0, right: 64, bottom: 64 })
    expect(hidden.stroke).not.toHaveBeenCalled()
    expect(drawPaperSprite).not.toHaveBeenCalled()
    drawPaperHazard(visible, entity(kind, { x: 0, y: kind === 'lowArch' ? 200 : 0, width: 128, height: 64 }), { left: 512, top: 512, right: 608, bottom: 608 })
    expect(vi.mocked(visible.stroke).mock.calls.length).toBeLessThan(70)
    expect(vi.mocked(drawPaperSprite).mock.calls.length).toBeLessThanOrEqual(9)
  })
})
