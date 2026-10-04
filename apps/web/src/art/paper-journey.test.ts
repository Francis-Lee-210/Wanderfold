import { describe, expect, it, vi } from 'vitest'
import { COMPONENTS, componentDefaults, type ComponentKind, type LevelEntity } from '@journalocracy/contracts'
import type { DesktopState } from '../desktop-playtest/types'
import { drawPaperJourney, isPaperJourneyKind, paperJourneyVisible } from './paper-journey'
import { paperPack } from './paper-pack.generated'

function entity(kind: ComponentKind, overrides: Partial<LevelEntity> = {}): LevelEntity {
  const def = COMPONENTS[kind]
  return { id: kind, kind, x: 4, y: 4, width: def.width[2], height: def.height[2], definitionVersion: def.version,
    rotation: 0, parameters: componentDefaults(kind), binding: null, activation: null, track: [], ...overrides }
}
function canvas() {
  const methods = new Map<PropertyKey, unknown>([['globalAlpha', 1], ['createRadialGradient', vi.fn(() => ({ addColorStop: vi.fn() }))]])
  return new Proxy({}, {
    get: (_, key) => { if (!methods.has(key)) methods.set(key, vi.fn()); return methods.get(key) },
    set: (_, key, value) => { methods.set(key, value); return true },
  }) as CanvasRenderingContext2D
}
const wholeView = { left: 0, top: 0, right: 1024, bottom: 1024 }
const runtime: Pick<DesktopState, 'player' | 'cavern' | 'alpine'> = {
  player: { x: 164, y: 168, velocityX: 360, velocityY: 0, grounded: true },
  cavern: { sliding: false, slideDriveDirection: 0, slideOwnerId: null, facing: 1, lampSeconds: 0, lampRadius: 0, cracks: {}, swarms: [] },
  alpine: { climbing: false, resisting: false, ropeTaut: false, hammerSeconds: 0, confirmed: [], anchor: null, storm: null, hazards: [] },
}

describe('native Paper journey artwork', () => {
  it.each(['slideZone', 'fixedLamp', 'climbWall'] as const)('renders %s without text, sprites or changes to the document and runtime', kind => {
    const ctx = canvas(), item = entity(kind), before = JSON.stringify({ item, runtime })
    expect(drawPaperJourney(ctx, item, wholeView, { runtime })).toBe(true)
    expect(ctx.stroke).toHaveBeenCalled()
    expect(ctx.fillText).not.toHaveBeenCalled()
    expect(ctx.drawImage).not.toHaveBeenCalled()
    expect(JSON.stringify({ item, runtime })).toBe(before)
  })

  it('leaves existing hazards and other materials to their renderers', () => {
    const ctx = canvas()
    for (const kind of ['spikeUp', 'lowArch', 'glowThread', 'headlamp', 'slope', 'piton'] as const) {
      expect(isPaperJourneyKind(kind)).toBe(false)
      expect(drawPaperJourney(ctx, entity(kind), wholeView)).toBe(false)
    }
    expect(ctx.save).not.toHaveBeenCalled()
  })

  it.each([96, 240, 480])('centres the lamp at the cave light source and respects its %spx parameter', radius => {
    const ctx = canvas(), item = entity('fixedLamp', { parameters: { radius } })
    drawPaperJourney(ctx, item, wholeView)
    expect(ctx.createRadialGradient).toHaveBeenCalledWith(144, 116, 0, 144, 116, radius)
    expect(ctx.arc).toHaveBeenCalledWith(144, 116, radius, 0, Math.PI * 2)
    expect(ctx.setLineDash).not.toHaveBeenCalledWith([3, 7])
  })

  it('exposes a lamp radius only for authoring selection or preview, without a runtime shield rim', () => {
    const preview = canvas(), playing = canvas(), lamp = entity('fixedLamp')
    drawPaperJourney(preview, lamp, wholeView, { showReach: true, outline: '#aa5250' })
    drawPaperJourney(playing, lamp, wholeView, { runtime })
    expect(preview.setLineDash).toHaveBeenCalledWith([3, 7])
    expect(playing.setLineDash).not.toHaveBeenCalledWith([3, 7])
  })

  it('keeps an offscreen lamp light visible at its true radius but culls its furniture and distant lamps', () => {
    const ctx = canvas(), lamp = entity('fixedLamp', { x: 10, y: 10 }), view = { left: 100, top: 290, right: 150, bottom: 340 }
    expect(paperJourneyVisible(lamp, view)).toBe(true)
    drawPaperJourney(ctx, lamp, view)
    expect(ctx.createRadialGradient).toHaveBeenCalledWith(336, 308, 0, 336, 308, 240)
    expect(ctx.stroke).not.toHaveBeenCalled()
    expect(ctx.moveTo).not.toHaveBeenCalled()
    const distant = canvas(), beyondReach = { ...view, left: 0, right: 90 }
    expect(paperJourneyVisible(lamp, beyondReach)).toBe(false)
    drawPaperJourney(distant, lamp, beyondReach)
    expect(distant.createRadialGradient).not.toHaveBeenCalled()
  })

  it.each(['slideZone', 'climbWall'] as const)('keeps %s transparent and highlights only near the real active player', kind => {
    const item = entity(kind), colours = (snapshot: typeof runtime) => {
      const ctx = canvas(), strokes: unknown[] = [], fills: unknown[] = []
      vi.mocked(ctx.stroke).mockImplementation(() => { strokes.push(ctx.strokeStyle) })
      vi.mocked(ctx.fillRect).mockImplementation(() => { fills.push(ctx.fillStyle) })
      drawPaperJourney(ctx, item, wholeView, { runtime: snapshot })
      expect(ctx.rect).toHaveBeenCalledWith(128, 128, item.width * 32, item.height * 32)
      expect(fills).toEqual([`${paperPack.palette.teal}0C`])
      return strokes
    }
    const active = { ...runtime, cavern: { ...runtime.cavern!, sliding: kind === 'slideZone', slideDriveDirection: 1 as const, slideOwnerId: kind }, alpine: { ...runtime.alpine!, climbing: kind === 'climbWall' } }
    expect(colours(runtime)).not.toContain(paperPack.palette.gold)
    expect(colours(active)).toContain(paperPack.palette.gold)
    expect(colours({ ...active, player: { ...active.player, x: 950, y: 950 }, cavern: { ...active.cavern, slideDriveDirection: 0, slideOwnerId: null } })).not.toContain(paperPack.palette.gold)
  })

  it('points slide chevrons forward/right and draws no sloped supporting surface', () => {
    const ctx = canvas(), polygons: number[][][] = []
    let points: number[][] = []
    vi.mocked(ctx.beginPath).mockImplementation(() => { points = [] })
    vi.mocked(ctx.moveTo).mockImplementation((x, y) => { points.push([x, y]) })
    vi.mocked(ctx.lineTo).mockImplementation((x, y) => { points.push([x, y]) })
    vi.mocked(ctx.fill).mockImplementation(() => { polygons.push(points) })
    drawPaperJourney(ctx, entity('slideZone', { definitionVersion: 1, parameters: componentDefaults('slideZone', 1) }), wholeView)
    expect(polygons.length).toBeGreaterThan(1)
    for (const polygon of polygons) {
      expect(polygon).toHaveLength(4)
      expect(polygon[1][0]).toBeGreaterThan(Math.max(polygon[0][0], polygon[2][0], polygon[3][0]))
    }
  })

  it.each(['slideZone', 'climbWall'] as const)('culls offscreen %s and bounds repeated details to a small viewport', kind => {
    const hidden = canvas(), visible = canvas()
    drawPaperJourney(hidden, entity(kind, { x: 200, y: 200 }), { left: 0, top: 0, right: 64, bottom: 64 })
    expect(hidden.stroke).not.toHaveBeenCalled()
    drawPaperJourney(visible, entity(kind, { x: 0, y: 0, width: kind === 'slideZone' ? 128 : 8, height: 64 }), { left: 64, top: 512, right: 160, bottom: 608 })
    expect(vi.mocked(visible.stroke).mock.calls.length).toBeGreaterThan(4)
    expect(vi.mocked(visible.stroke).mock.calls.length).toBeLessThan(50)
  })
})
