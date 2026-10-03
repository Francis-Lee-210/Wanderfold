import { beforeEach, describe, expect, it, vi } from 'vitest'
import { COMPONENTS, componentDefaults, type ComponentKind, type LevelEntity } from '@journalocracy/contracts'
import { drawPaperPlatform } from '../art/paper-atlas'
import { paintPaperPrefab, paintPaperTransportTrack, paperCompassPose, paperPrismBeam } from './paper-prefabs'
import type { MechanismState } from './types'

vi.mock('../art/paper-atlas', () => ({ drawPaperPlatform: vi.fn(), drawPaperSprite: vi.fn() }))

function entity(kind: ComponentKind, overrides: Partial<LevelEntity> = {}): LevelEntity {
  return {
    id: 'device', kind, definitionVersion: 1, rotation: 0, x: 4, y: 4,
    width: COMPONENTS[kind].width[2], height: COMPONENTS[kind].height[2],
    parameters: componentDefaults(kind), binding: null, activation: null, track: [],
    ...overrides,
  }
}
function view(overrides: Partial<MechanismState> = {}): MechanismState {
  return {
    id: 'device', x: 128, y: 128, active: false, enabled: true,
    progress: 0, blocked: false, seed: 0, windStrength: 0, inputValue: null,
    remainingMs: 0, beats: 0, beatAgeMs: 0, materialized: false,
    foldProgress: 0, locked: false, bridgeAngle: -.7, lockedAgeMs: 0,
    docked: false, departureReady: false, reboardRequired: false, activationBounds: null,
    ...overrides,
  }
}
function canvas() {
  const calls = {
    beginPath: vi.fn(), moveTo: vi.fn(), lineTo: vi.fn(), closePath: vi.fn(),
    fill: vi.fn(), stroke: vi.fn(), fillRect: vi.fn(), strokeRect: vi.fn(),
    arc: vi.fn(), translate: vi.fn(), rotate: vi.fn(), scale: vi.fn(),
    save: vi.fn(), restore: vi.fn(),
  }
  return { ctx: calls as unknown as CanvasRenderingContext2D, calls }
}

describe('paper prefab presentation', () => {
  beforeEach(() => vi.clearAllMocks())

  it('keeps the north needle perpendicular to the board and snaps them together', () => {
    const e = entity('compassBridge')
    for (const heading of [250, 900]) {
      const pose = paperCompassPose(e, view({ inputValue: heading, bridgeAngle: .45 }))
      expect(pose.deck).toBe(.45)
      expect(Math.sin(pose.needle) * Math.cos(pose.deck) - Math.cos(pose.needle) * Math.sin(pose.deck)).toBeCloseTo(0)
    }
    for (const heading of [0, 60, 940]) {
      expect(paperCompassPose(e, view({ inputValue: heading, bridgeAngle: .45 }))).toMatchObject({ deck: 0, needle: 0 })
    }
    expect(paperCompassPose(e, view({ locked: true, inputValue: 500 }))).toMatchObject({ deck: 0, needle: 0 })
  })

  it('retains east, south and west headings in older maps', () => {
    for (const [direction, angle] of [['east', Math.PI / 2], ['south', Math.PI], ['west', Math.PI * 1.5]] as const) {
      const e = entity('compassBridge', { parameters: { ...componentDefaults('compassBridge'), direction } })
      const pose = paperCompassPose(e, view({ locked: true, bridgeAngle: 0 }))
      expect(pose.needle).toBeCloseTo(angle)
      expect(pose.deck).toBe(0)
    }
  })

  it('shows the v2 physical board and needle through a complete turn, including the target arc', () => {
    const e = entity('compassBridge', { definitionVersion: 2 })
    for (const bridgeAngle of [-.3, Math.PI / 2, Math.PI, Math.PI * 1.5, Math.PI * 2 + .4]) {
      for (const inputValue of [0, 60, 940]) {
        expect(paperCompassPose(e, view({ inputValue, bridgeAngle }))).toMatchObject({
          target: 0, deck: bridgeAngle, needle: bridgeAngle, showNeedle: true,
        })
      }
    }
    expect(paperCompassPose(e, view({ locked: true, inputValue: 500, bridgeAngle: Math.PI * 2 })))
      .toMatchObject({ deck: Math.PI * 2, needle: Math.PI * 2 })
  })

  it('reflects off the visible mirror and retains the receiver after locking', () => {
    const e = entity('prismBridge'), target = Number(e.parameters.target)
    const missed = paperPrismBeam(e, view({ inputValue: target - 400 }))
    expect(missed.aimed).toBe(false)
    expect(Math.atan2(missed.end[1] - missed.mirror[1], missed.end[0] - missed.mirror[0])).toBeCloseTo(2 * missed.rotation - Math.PI / 2)
    const locked = paperPrismBeam(e, view({ locked: true }))
    expect(locked.aimed).toBe(true)
    expect(locked.end).toEqual(locked.receiver)
  })

  it('draws a continuous bottom-row bridge only after the runtime materializes it', () => {
    const e = entity('prismBridge'), { ctx } = canvas()
    paintPaperPrefab(ctx, e, view({ locked: true, progress: 1, foldProgress: 1, blocked: true }))
    expect(drawPaperPlatform).not.toHaveBeenCalled()
    paintPaperPrefab(ctx, e, view({ locked: true, active: true, materialized: true, progress: 1, foldProgress: 1 }))
    expect(drawPaperPlatform).toHaveBeenCalledWith(ctx, 128, 192, e.width * 32)
  })

  it('projects v2 prism light around the complete circle to each viewport edge', () => {
    const e = entity('prismBridge', { definitionVersion: 2, parameters: { ...componentDefaults('prismBridge'), target: 0, tolerance: 20 } })
    const visible = { x: 0, y: 0, width: 1024, height: 576 }
    for (const [input, axis, edge] of [[-500, 1, 0], [500, 1, 576], [1000, 0, 0], [250, 1, 576]]) {
      const beam = paperPrismBeam(e, view({ inputValue: input }), visible)
      const dx = beam.end[0] - beam.mirror[0], dy = beam.end[1] - beam.mirror[1]
      const length = Math.hypot(dx, dy), angle = input * Math.PI / 1000
      expect(beam.aimed).toBe(false)
      expect(dx / length).toBeCloseTo(Math.cos(angle), 8)
      expect(dy / length).toBeCloseTo(Math.sin(angle), 8)
      expect(beam.end[axis]).toBeCloseTo(edge, 8)
      expect(length).toBeGreaterThan(100)
    }
  })

  it('keeps prism v1 linear tolerance while v2 joins the full-circle seam', () => {
    const parameters = { ...componentDefaults('prismBridge'), target: 990, tolerance: 20 }
    const old = paperPrismBeam(entity('prismBridge', { parameters }), view({ inputValue: -995 }))
    const current = paperPrismBeam(entity('prismBridge', { parameters, definitionVersion: 2 }), view({ inputValue: -995 }))
    expect(old.aimed).toBe(false)
    expect(current.aimed).toBe(true)
    expect(current.end).toEqual(current.receiver)
  })

  it.each([1, 2] as const)('retains v%s prism alignment and reflection angles when its devices move to the banks', definitionVersion => {
    const e = entity('prismBridge', { definitionVersion, parameters: { ...componentDefaults('prismBridge'), target: 990, tolerance: 20 } })
    for (const inputValue of [-995, -500, 0, 500, 990]) {
      const original = paperPrismBeam(e, view({ inputValue })), banks = paperPrismBeam(e, view({ inputValue }), { x: 0, y: 0, width: 1024, height: 576 }, true)
      expect(banks.aimed).toBe(original.aimed)
      expect(banks.rotation).toBe(original.rotation)
      expect(banks.mirror).toEqual([106, 162])
      expect(banks.receiver).toEqual([342, 162])
      if (banks.aimed) expect(banks.end).toEqual(banks.receiver)
    }
  })

  it('passes viewport bounds to the prism painter and accepts an offscreen source', () => {
    const e = entity('prismBridge', { definitionVersion: 2, parameters: { ...componentDefaults('prismBridge'), target: 0, tolerance: 20 } })
    const visible = { x: -400, y: 0, width: 100, height: 576 }
    const v = view({ inputValue: 1000 }), { ctx, calls } = canvas()
    paintPaperPrefab(ctx, e, v, visible)
    expect(calls.lineTo.mock.calls.some(([x, y]) => Math.abs(x + 400) < 1e-7 && Math.abs(y - 162) < 1e-7)).toBe(true)
    const away = paperPrismBeam(e, view({ inputValue: 500 }), visible)
    expect(away.end).toEqual(away.mirror)
  })

  it('renders moving bodies at their current position while their docks stay fixed', () => {
    for (const kind of ['ferryPlatform', 'tiltElevator'] as const) {
      const e = entity(kind, { track: kind === 'ferryPlatform' ? [{ x: 4, y: 4 }, { x: 10, y: 4 }] : [{ x: 4, y: 4 }, { x: 4, y: 7 }, { x: 4, y: 10 }] })
      const a = canvas(), b = canvas(), visible = { x: 0, y: 0, width: 1024, height: 576 }
      paintPaperTransportTrack(a.ctx, e, view({ docked: true }), visible)
      paintPaperTransportTrack(b.ctx, e, view({ x: 160, y: 160 }), visible)
      expect(a.calls.fillRect.mock.calls).toEqual(b.calls.fillRect.mock.calls)
      expect(a.calls.fillRect).toHaveBeenCalledWith(118, 124, 6, 28)
      paintPaperPrefab(b.ctx, e, view({ x: 160, y: 160, inputValue: 700 }))
      expect(drawPaperPlatform).toHaveBeenLastCalledWith(b.ctx, 160, 160, e.width * 32)
    }
  })
})
