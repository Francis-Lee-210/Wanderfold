import { beforeEach, describe, expect, it, vi } from 'vitest'
import { COMPONENTS, componentDefaults, type ComponentKind, type LevelEntity } from '@journalocracy/contracts'
import type { DesktopState, MechanismState } from '../desktop-playtest/types'
import { drawPaperPlatform } from './paper-atlas'
import { drawPaperLightMaterial, drawPaperLightSwarms, paperLightMaterialBounds } from './paper-light-materials'

vi.mock('./paper-atlas', () => ({ drawPaperPlatform: vi.fn(), drawPaperSprite: vi.fn() }))
function entity(kind: ComponentKind, overrides: Partial<LevelEntity> = {}): LevelEntity {
  const def = COMPONENTS[kind]
  return { id: kind, kind, x: 4, y: 4, width: def.width[2], height: def.height[2], definitionVersion: def.version,
    rotation: 0, parameters: componentDefaults(kind), binding: null, activation: null, track: [], ...overrides }
}
function mechanism(overrides: Partial<MechanismState> = {}): MechanismState {
  return { id: 'bridge', x: 128, y: 128, active: false, enabled: true, progress: 0, blocked: false, seed: 0, windStrength: 0,
    inputValue: null, remainingMs: 0, beats: 0, beatAgeMs: 0, materialized: false, foldProgress: 0, locked: false,
    bridgeAngle: 0, lockedAgeMs: 0, docked: false, departureReady: false, reboardRequired: false, activationBounds: null, ...overrides }
}
function canvas() {
  return {
    globalAlpha: 1, createRadialGradient: vi.fn(() => ({ addColorStop: vi.fn() })),
    beginPath: vi.fn(), moveTo: vi.fn(), lineTo: vi.fn(), closePath: vi.fn(),
    fill: vi.fn(), stroke: vi.fn(), fillRect: vi.fn(), strokeRect: vi.fn(),
    arc: vi.fn(), rect: vi.fn(), clip: vi.fn(), setLineDash: vi.fn(),
    translate: vi.fn(), rotate: vi.fn(), save: vi.fn(), restore: vi.fn(),
    drawImage: vi.fn(), fillText: vi.fn(),
  } as unknown as CanvasRenderingContext2D
}
const whole = { left: 0, top: 0, right: 1024, bottom: 576 }
const runtime: Pick<DesktopState, 'elapsedSeconds' | 'cavern'> = {
  elapsedSeconds: 1, cavern: { sliding: false, slideDriveDirection: 0, slideOwnerId: null, facing: 1, lampSeconds: 0, lampRadius: 0, cracks: {}, swarms: [] },
}
beforeEach(() => vi.clearAllMocks())

describe('Paper light materials', () => {
  it.each(['stabilityBridge', 'prismBridge', 'lightSwarm'] as const)('renders authored %s without borrowed art, text or input mutation', kind => {
    const ctx = canvas(), item = entity(kind), before = JSON.stringify(item)
    expect(drawPaperLightMaterial(ctx, item, whole)).toBe(true)
    expect(ctx.stroke).toHaveBeenCalled()
    expect(ctx.drawImage).not.toHaveBeenCalled()
    expect(ctx.fillText).not.toHaveBeenCalled()
    expect(JSON.stringify(item)).toBe(before)
    expect(drawPaperPlatform).not.toHaveBeenCalled()
  })

  it('shows steady support only while materialized and fades its body with actual remaining time', () => {
    const item = entity('stabilityBridge'), early = canvas(), late = canvas(), charging = canvas(), expired = canvas()
    const earlyOpacity: number[] = [], lateOpacity: number[] = []
    vi.mocked(early.fill).mockImplementation(() => { earlyOpacity.push(early.globalAlpha) })
    vi.mocked(late.fill).mockImplementation(() => { lateOpacity.push(late.globalAlpha) })
    const live = mechanism({ active: true, materialized: true, progress: 1, remainingMs: 7000 }), before = JSON.stringify(live)
    drawPaperLightMaterial(early, item, whole, { runtime, mechanism: live })
    drawPaperLightMaterial(late, item, whole, { runtime, mechanism: { ...live, remainingMs: 400 } })
    drawPaperLightMaterial(charging, item, whole, { runtime, mechanism: mechanism({ progress: 1 }) })
    drawPaperLightMaterial(expired, item, whole, { runtime, mechanism: mechanism() })
    for (const ctx of [early, late]) {
      expect(ctx.moveTo).toHaveBeenCalledWith(128, 128)
      expect(ctx.lineTo).toHaveBeenCalledWith(256, 128)
    }
    expect(lateOpacity[0]).toBeLessThan(earlyOpacity[0])
    expect(lateOpacity.length).toBeGreaterThan(earlyOpacity.length)
    for (const ctx of [charging, expired]) {
      expect(ctx.lineTo).not.toHaveBeenCalledWith(256, 128)
      expect(ctx.fill).not.toHaveBeenCalled()
    }
    expect(drawPaperPlatform).not.toHaveBeenCalled()
    expect(JSON.stringify(live)).toBe(before)
  })

  it.each([1, 2] as const)('places both v%s prism devices on the banks and retains the exact supported deck', definitionVersion => {
    const item = entity('prismBridge', { definitionVersion }), ctx = canvas(), view = mechanism({ active: true, materialized: true, locked: true })
    const before = JSON.stringify({ item, view })
    drawPaperLightMaterial(ctx, item, whole, { runtime, mechanism: view })
    expect(ctx.arc).toHaveBeenCalledWith(106, 162, 13, 0, Math.PI * 2)
    expect(ctx.fillRect).toHaveBeenCalledWith(333.5, 150, 17, 24)
    expect(ctx.moveTo).toHaveBeenCalledWith(92, 192)
    expect(ctx.moveTo).toHaveBeenCalledWith(328, 192)
    expect(drawPaperPlatform).toHaveBeenCalledWith(ctx, 128, 192, 192)
    expect(JSON.stringify({ item, view })).toBe(before)
  })

  it('draws bank furniture when the authored prism footprint is outside the viewport and preserves invalid-preview outlines', () => {
    const item = entity('prismBridge'), ctx = canvas()
    expect(paperLightMaterialBounds(item)).toEqual({ left: 88, top: 128, right: 360, bottom: 226 })
    drawPaperLightMaterial(ctx, item, { left: 80, top: 128, right: 120, bottom: 210 }, { outline: '#aa5250' })
    expect(ctx.arc).toHaveBeenCalledWith(106, 162, 13, 0, Math.PI * 2)
    expect(ctx.strokeRect).toHaveBeenCalledWith(88, 128, 272, 98)
    expect(ctx.strokeStyle).toBe('#aa5250')
  })

  it('keeps an inactive v1 prism visible when only its hanging folds intersect the viewport', () => {
    const ctx = canvas()
    drawPaperLightMaterial(ctx, entity('prismBridge', { definitionVersion: 1 }), { left: 128, top: 214, right: 160, bottom: 224 }, { runtime, mechanism: mechanism() })
    expect(ctx.translate).toHaveBeenCalledWith(129, 194)
    expect(ctx.rotate).toHaveBeenCalledWith(Math.PI / 2)
    expect(drawPaperPlatform).not.toHaveBeenCalled()
  })

  it('centres the authored colony on the real first-cell origin, regardless of region size', () => {
    const ctx = canvas()
    drawPaperLightMaterial(ctx, entity('lightSwarm', { width: 4, height: 3 }), whole)
    expect(ctx.createRadialGradient).toHaveBeenCalledWith(144, 144, 0, 144, 144, 50)
    expect(ctx.createRadialGradient).not.toHaveBeenCalledWith(192, 176, 0, 192, 176, 50)
  })

  it('uses raw live swarm coordinates and expiry light radius without leaving a second colony at the authored source', () => {
    const ctx = canvas(), swarms = [{ x: 501.25, y: 145.5, radius: 320, remaining: 17.2 }, { x: 77.5, y: 200, radius: 400, remaining: 0 }]
    const playing = { ...runtime, cavern: { ...runtime.cavern!, swarms } }, before = JSON.stringify(playing)
    drawPaperLightMaterial(ctx, entity('lightSwarm'), whole, { runtime: playing })
    expect(ctx.fill).not.toHaveBeenCalled()
    drawPaperLightSwarms(ctx, swarms, whole, playing.elapsedSeconds)
    expect(ctx.createRadialGradient).toHaveBeenCalledTimes(2)
    expect(ctx.createRadialGradient).toHaveBeenCalledWith(501.25, 145.5, 0, 501.25, 145.5, 320)
    expect(ctx.createRadialGradient).toHaveBeenCalledWith(77.5, 200, 0, 77.5, 200, 50)
    expect(ctx.createRadialGradient).not.toHaveBeenCalledWith(144, 144, 0, 144, 144, 50)
    expect(ctx.stroke).toHaveBeenCalled()
    expect(JSON.stringify(playing)).toBe(before)
  })

  it('culls distant artwork but keeps light whose source is just outside the view', () => {
    const ctx = canvas(), view = { left: 0, top: 0, right: 64, bottom: 64 }
    for (const kind of ['stabilityBridge', 'prismBridge', 'lightSwarm'] as const) drawPaperLightMaterial(ctx, entity(kind, { x: 200, y: 200 }), view)
    drawPaperLightSwarms(ctx, [{ x: 1000, y: 1000, radius: 320, remaining: 1 }], view, 0)
    expect(ctx.fill).not.toHaveBeenCalled()
    drawPaperLightSwarms(ctx, [{ x: 100, y: 30, radius: 320, remaining: 0 }], view, 0)
    expect(ctx.createRadialGradient).toHaveBeenCalledWith(100, 30, 0, 100, 30, 50)
  })
})
