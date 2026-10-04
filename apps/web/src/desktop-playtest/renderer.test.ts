import { beforeEach, expect, it, vi } from 'vitest'
import { COMPONENTS, componentDefaults, createLevelV2, type ComponentKind, type LevelEntity } from '@journalocracy/contracts'
import { drawPaperPlatform, drawPaperSprite } from '../art/paper-atlas'
import { renderDesktopPlaytest } from './renderer'
import { paintMovingMarkedShores } from './moving-shore'
import type { DesktopState } from './types'

vi.mock('../art/paper-atlas', async importOriginal => ({ ...await importOriginal<typeof import('../art/paper-atlas')>(), drawPaperSprite: vi.fn(), drawPaperPlatform: vi.fn() }))
const state: DesktopState = {
  phase: 'playing', paused: false, tick: 0, fixedStep: 1 / 60, elapsedSeconds: 0, attempts: 1, deaths: 0,
  player: { x: 160, y: 300, velocityX: 0, velocityY: 0, grounded: true }, checkpoints: [], mechanisms: [], nearbyStations: [], riddenTransport: null, station: null, inputs: [],
}
function canvas() {
  return { globalAlpha: 1, save: vi.fn(), restore: vi.fn(), clearRect: vi.fn(), fillRect: vi.fn(), strokeRect: vi.fn(), setLineDash: vi.fn(), translate: vi.fn(), rotate: vi.fn(), scale: vi.fn(), beginPath: vi.fn(), rect: vi.fn(), clip: vi.fn(), moveTo: vi.fn(), lineTo: vi.fn(), quadraticCurveTo: vi.fn(), closePath: vi.fn(), transform: vi.fn(), ellipse: vi.fn(), arc: vi.fn(), roundRect: vi.fn(), fill: vi.fn(), stroke: vi.fn(), createRadialGradient: vi.fn(() => ({ addColorStop: vi.fn() })) } as unknown as CanvasRenderingContext2D
}
beforeEach(() => vi.clearAllMocks())

it('clips automatic Shore paint to the map while retaining the full moving runtime area above it', () => {
  const ctx = canvas(), original = createLevelV2()
  const board: LevelEntity = { id: 'rail', kind: 'railPlatform', definitionVersion: 2, rotation: 0, x: 4, y: 2, width: 3, height: 1,
    parameters: componentDefaults('railPlatform'), binding: 'tilt', activation: null, track: [{ x: 4, y: 2 }, { x: 14, y: 2 }] }
  const area = { x: 256, y: -96, width: 96, height: 160 }
  const runtime: DesktopState = { ...state, eligibleMovingIds: [board.id], mechanisms: [{ id: board.id, x: 256, y: 32, active: true, enabled: true,
    progress: .4, blocked: false, seed: 0, windStrength: 0, inputValue: 700, remainingMs: 0, beats: 0, beatAgeMs: 0,
    materialized: false, foldProgress: 0, locked: false, bridgeAngle: 0, lockedAgeMs: 0, docked: false, departureReady: false, reboardRequired: false, activationBounds: area }] }
  const level = { ...original, entities: [board] }, before = JSON.stringify({ level, runtime })
  paintMovingMarkedShores(ctx, level, runtime)
  expect(ctx.rect).toHaveBeenCalledWith(0, 0, 1024, 576)
  expect(ctx.clip).toHaveBeenCalledOnce()
  expect(ctx.fillRect).toHaveBeenCalledWith(256, -96, 96, 160)
  expect(ctx.strokeRect).toHaveBeenCalledWith(256, -96, 96, 160)
  expect(vi.mocked(ctx.clip).mock.invocationCallOrder[0]).toBeLessThan(vi.mocked(ctx.fillRect).mock.invocationCallOrder[0])
  expect(JSON.stringify({ level, runtime })).toBe(before)
  vi.clearAllMocks()
  paintMovingMarkedShores(ctx, { ...level, entities: [{ ...board, definitionVersion: 1, activation: { x: 2, y: 10, width: 3, height: 2 } }] }, runtime)
  expect(ctx.fillRect).not.toHaveBeenCalled()
})

it.each([false, true])('shares Paper slope clipping and top material in desktop playtest for risesRight=%s', risesRight => {
  const ctx = canvas(), original = createLevelV2()
  const slope: LevelEntity = { id: 'slope', kind: 'slope', x: 4, y: 4, width: 4, height: 4, definitionVersion: COMPONENTS.slope.version,
    rotation: 0, parameters: { ...componentDefaults('slope'), risesRight }, binding: null, activation: null, track: [] }
  const level = { ...original, terrain: original.terrain.map(() => 'empty' as const), entities: [slope] }
  const runtime: DesktopState = { ...state, mechanisms: [{ id: slope.id, x: 128, y: 128, active: false, enabled: true,
    progress: 0, blocked: false, seed: 0, windStrength: 0, inputValue: null, remainingMs: 0, beats: 0, beatAgeMs: 0,
    materialized: false, foldProgress: 0, locked: false, bridgeAngle: 0, lockedAgeMs: 0, docked: false, departureReady: false, reboardRequired: false, activationBounds: null }] }
  const before = JSON.stringify(level), runtimeBefore = JSON.stringify(runtime)
  renderDesktopPlaytest(ctx, { width: 768, height: 432 }, level, runtime)
  expect(ctx.moveTo).toHaveBeenCalledWith(128, risesRight ? 256 : 128)
  expect(ctx.lineTo).toHaveBeenCalledWith(256, risesRight ? 128 : 256)
  expect(ctx.transform).toHaveBeenCalledWith(1, risesRight ? -1 : 1, 0, 1, 128, risesRight ? 256 : 128)
  expect(drawPaperSprite).toHaveBeenCalledWith(ctx, 'solid-14', 0, 0)
  expect(ctx.ellipse).not.toHaveBeenCalled()
  expect(ctx.arc).not.toHaveBeenCalled()
  expect(JSON.stringify(level)).toBe(before)
  expect(vi.mocked(drawPaperSprite).mock.calls.some(([, id]) => id === 'sign-slope')).toBe(false)
  expect(JSON.stringify(runtime)).toBe(runtimeBefore)
})

function hazard(kind: ComponentKind, index = 0): LevelEntity {
  const def = COMPONENTS[kind]
  return { id: kind, kind, x: index * 3 + 2, y: kind === 'lowArch' ? 12 : 3, width: def.width[2], height: def.height[2], definitionVersion: def.version,
    rotation: 0, parameters: componentDefaults(kind), binding: null, activation: null, track: [] }
}

it.each(['paper-theatre-v1', 'pixel-ruins-v1'] as const)('uses native %s hazard art without generic devices or duplicate Alpine fronts', assetPackId => {
  const kinds = ['crumblingLedge', 'lowArch', 'rockfall', 'avalanche', 'blizzard', 'fallZone'] as const
  const entities = kinds.map((kind, index) => hazard(kind, index)), original = createLevelV2(), ctx = canvas()
  const level = { ...original, assetPackId, terrain: original.terrain.map(() => 'empty' as const), entities }
  const runtime: DesktopState = { ...state,
    cavern: { sliding: false, slideDriveDirection: 0, slideOwnerId: null, facing: 1, lampSeconds: 0, lampRadius: 0, cracks: { crumblingLedge: .5 }, swarms: [] },
    alpine: { climbing: false, resisting: false, ropeTaut: false, hammerSeconds: 0, confirmed: [], anchor: null, storm: 'blizzard',
      hazards: [{ id: 'rockfall', phase: 'falling', front: { left: 265, top: 195, right: 290, bottom: 220 } }, { id: 'avalanche', phase: 'warning', front: null }] },
    mechanisms: entities.map(entity => ({ id: entity.id, x: entity.x * 32, y: entity.y * 32, active: false, enabled: true,
      progress: 0, blocked: false, seed: 0, windStrength: 0, inputValue: null, remainingMs: 0, beats: 0, beatAgeMs: 0,
      materialized: false, foldProgress: 0, locked: false, bridgeAngle: 0, lockedAgeMs: 0, docked: false, departureReady: false, reboardRequired: false, activationBounds: null })) }
  const before = JSON.stringify({ level, runtime })
  renderDesktopPlaytest(ctx, { width: 768, height: 432 }, level, runtime)
  expect(ctx.fillRect).toHaveBeenCalledWith(64, 96, 96, 8)
  expect(ctx.rect).toHaveBeenCalledWith(265, 195, 25, 25)
  expect(vi.mocked(ctx.rect).mock.calls.filter(call => call.join(',') === '265,195,25,25')).toHaveLength(1)
  expect(ctx.arc).toHaveBeenCalled()
  expect(vi.mocked(ctx.arc).mock.calls.every(([, , radius]) => radius <= 1.1)).toBe(true)
  expect(ctx.roundRect).not.toHaveBeenCalled()
  expect(JSON.stringify({ level, runtime })).toBe(before)
})

it('draws a low arch ceiling and removes a collapsed shelf even without mechanism views', () => {
  const original = createLevelV2(), arch = hazard('lowArch'), shelf = hazard('crumblingLedge'), ctx = canvas()
  const level = { ...original, terrain: original.terrain.map(() => 'empty' as const), entities: [arch, shelf] }
  renderDesktopPlaytest(ctx, { width: 768, height: 432 }, level, { ...state, player: { ...state.player, y: 64 }, cavern: {
    sliding: false, slideDriveDirection: 0, slideOwnerId: null, facing: 1, lampSeconds: 0, lampRadius: 0, cracks: { [shelf.id]: 1 }, swarms: [],
  } })
  expect(ctx.fillRect).toHaveBeenCalledWith(64, 0, 160, 428)
  expect(ctx.fillRect).not.toHaveBeenCalledWith(shelf.x * 32, shelf.y * 32, shelf.width * 32, 8)
})

it.each(['paper-theatre-v1', 'pixel-ruins-v1'] as const)('uses native %s journey artwork and preserves slide activation logically without generic gold paint', assetPackId => {
  const entities = (['slideZone', 'fixedLamp', 'climbWall'] as const).map((kind, index) => hazard(kind, index))
  const original = createLevelV2(), ctx = canvas(), colours: unknown[] = []
  vi.mocked(ctx.fillRect).mockImplementation(() => { colours.push(ctx.fillStyle) })
  const level = { ...original, assetPackId, terrain: original.terrain.map(() => 'empty' as const), entities }
  const runtime: DesktopState = { ...state,
    alpine: { climbing: true, resisting: false, ropeTaut: false, hammerSeconds: 0, confirmed: [], anchor: null, storm: null, hazards: [] },
    station: { id: 'slideZone', source: 'tiltX', tick: 0, canConfirm: false, ready: true },
    mechanisms: entities.map(entity => ({ id: entity.id, x: entity.x * 32, y: entity.y * 32, active: false, enabled: true,
      progress: 0, blocked: false, seed: 0, windStrength: 0, inputValue: null, remainingMs: 0, beats: 0, beatAgeMs: 0,
      materialized: false, foldProgress: 0, locked: false, bridgeAngle: 0, lockedAgeMs: 0, docked: false, departureReady: false, reboardRequired: false,
      activationBounds: entity.kind === 'slideZone' ? { x: 51, y: 73, width: 181, height: 91 } : null })) }
  const before = JSON.stringify({ level, runtime })
  renderDesktopPlaytest(ctx, { width: 768, height: 432 }, level, runtime)
  expect(ctx.createRadialGradient).toHaveBeenCalledWith(176, 84, 0, 176, 84, 240)
  expect(ctx.fillRect).not.toHaveBeenCalledWith(51, 73, 181, 91)
  expect(ctx.fillRect).toHaveBeenCalledWith(256, 96, 64, 448)
  expect(colours).not.toContain('#698a9655')
  expect(ctx.ellipse).not.toHaveBeenCalled()
  expect(vi.mocked(ctx.arc).mock.calls.some(([, , radius]) => radius === 12)).toBe(false)
  expect(ctx.setLineDash).not.toHaveBeenCalledWith([3, 7])
  expect(JSON.stringify({ level, runtime })).toBe(before)
})

it('anchors real sliding artwork at the eight-pixel feet and restores the normal body after stopping', () => {
  const original = createLevelV2(), level = { ...original, terrain: original.terrain.map(() => 'empty' as const), entities: [] }
  const cavern = { sliding: true, slideDriveDirection: 1 as const, slideOwnerId: 'slide', facing: 1, lampSeconds: 0, lampRadius: 0, cracks: {}, swarms: [] }
  const sliding: DesktopState = { ...state, player: { ...state.player, velocityX: 360 }, cavern }
  const before = JSON.stringify(sliding), ctx = canvas()
  renderDesktopPlaytest(ctx, { width: 768, height: 432 }, level, sliding)
  expect(ctx.translate).toHaveBeenCalledWith(160, 308)
  expect(drawPaperSprite).toHaveBeenCalledWith(ctx, 'traveller-idle-0', -16, -22.8, 40, 24)
  expect(ctx.scale).not.toHaveBeenCalledWith(-1, 1)
  expect(JSON.stringify(sliding)).toBe(before)

  const left = canvas()
  renderDesktopPlaytest(left, { width: 768, height: 432 }, level, { ...sliding, player: { ...sliding.player, velocityX: 0 }, cavern: { ...cavern, facing: -1, slideDriveDirection: -1 } })
  expect(left.translate).toHaveBeenCalledWith(160, 308)
  expect(left.scale).toHaveBeenCalledWith(-1, 1)

  const stopped = canvas()
  renderDesktopPlaytest(stopped, { width: 768, height: 432 }, level, { ...state, cavern: { ...cavern, sliding: false } })
  expect(stopped.translate).toHaveBeenCalledWith(160, 314)
  expect(drawPaperSprite).toHaveBeenCalledWith(stopped, 'traveller-idle-0', -16, -38, 40, 40)
})

it.each(['paper-theatre-v1', 'pixel-ruins-v1'] as const)('uses real timed support, bank-mounted prisms and moving swarm snapshots in %s', assetPackId => {
  const steady = { ...hazard('stabilityBridge'), x: 2, y: 8 }, prism = { ...hazard('prismBridge'), x: 10, y: 6 }, colony = { ...hazard('lightSwarm'), x: 22, y: 7 }
  const original = createLevelV2(), ctx = canvas(), entities = [steady, prism, colony]
  const level = { ...original, assetPackId, terrain: original.terrain.map(() => 'empty' as const), entities }
  const runtime: DesktopState = { ...state,
    cavern: { sliding: false, slideDriveDirection: 0, slideOwnerId: null, facing: 1, lampSeconds: 0, lampRadius: 0, cracks: {}, swarms: [{ x: 800, y: 240, radius: 320, remaining: 12 }] },
    mechanisms: entities.map(entity => ({ id: entity.id, x: entity.x * 32, y: entity.y * 32, active: entity.kind !== 'lightSwarm', enabled: true,
      progress: 1, blocked: false, seed: 0, windStrength: 0, inputValue: 0, remainingMs: 400, beats: 0, beatAgeMs: 0,
      materialized: entity.kind !== 'lightSwarm', foldProgress: 1, locked: true, bridgeAngle: 0, lockedAgeMs: 0, docked: false,
      departureReady: false, reboardRequired: false, activationBounds: null })) }
  const before = JSON.stringify({ level, runtime })
  renderDesktopPlaytest(ctx, { width: 768, height: 432 }, level, runtime)
  expect(ctx.moveTo).toHaveBeenCalledWith(64, 256)
  expect(ctx.lineTo).toHaveBeenCalledWith(192, 256)
  expect(ctx.arc).toHaveBeenCalledWith(298, 226, 13, 0, Math.PI * 2)
  expect(drawPaperPlatform).toHaveBeenCalledTimes(1)
  expect(drawPaperPlatform).toHaveBeenCalledWith(ctx, 320, 256, 192)
  expect(ctx.createRadialGradient).toHaveBeenCalledTimes(1)
  expect(ctx.createRadialGradient).toHaveBeenCalledWith(800, 240, 0, 800, 240, 320)
  expect(ctx.ellipse).not.toHaveBeenCalled()
  expect(JSON.stringify({ level, runtime })).toBe(before)
})


it.each([['horizontal', .25, 'wind-right', 0], ['horizontal', -.8, 'wind-right', Math.PI], ['vertical', .6, 'wind-up', 0], ['vertical', -.4, 'wind-up', Math.PI]] as const)('draws %s wind with signed direction and strength opacity %s', (axis, strength, sprite, rotation) => {
  const ctx = canvas(), original = createLevelV2(), alphas: number[] = []
  const wind: LevelEntity = { id: 'wind', kind: 'windField', definitionVersion: 2, rotation: 0, x: 4, y: 4, width: 1, height: 1,
    parameters: { ...componentDefaults('windField'), axis }, binding: 'tilt', activation: null, track: [] }
  vi.mocked(drawPaperSprite).mockImplementation((context, id) => { if (id === sprite) alphas.push(context.globalAlpha); return true })
  renderDesktopPlaytest(ctx, { width: 768, height: 432 }, { ...original, terrain: original.terrain.map(() => 'empty' as const), entities: [wind] }, { ...state,
    mechanisms: [{ id: wind.id, x: 128, y: 128, active: true, enabled: true, progress: 0, blocked: false, seed: 0, windStrength: strength, inputValue: strength * 1000,
      remainingMs: 0, beats: 0, beatAgeMs: 0, materialized: false, foldProgress: 0, locked: false, bridgeAngle: 0, lockedAgeMs: 0, docked: false, departureReady: false, reboardRequired: false, activationBounds: null }] })
  expect(drawPaperSprite).toHaveBeenCalledWith(ctx, sprite, -16, -16)
  if (rotation) expect(ctx.rotate).toHaveBeenCalledWith(rotation)
  else expect(ctx.rotate).not.toHaveBeenCalledWith(Math.PI)
  expect(alphas).toEqual([.18 + .82 * Math.abs(strength)])
})

it('retains a faint wind footprint with no directional sprites at neutral', () => {
  const ctx = canvas(), original = createLevelV2(), wind = { ...hazard('windField'), width: 1, height: 1 }
  renderDesktopPlaytest(ctx, { width: 768, height: 432 }, { ...original, terrain: original.terrain.map(() => 'empty' as const), entities: [wind] }, { ...state,
    mechanisms: [{ id: wind.id, x: wind.x * 32, y: wind.y * 32, active: false, enabled: true, progress: 0, blocked: false, seed: 0, windStrength: 0, inputValue: 0,
      remainingMs: 0, beats: 0, beatAgeMs: 0, materialized: false, foldProgress: 0, locked: false, bridgeAngle: 0, lockedAgeMs: 0, docked: false, departureReady: false, reboardRequired: false, activationBounds: null }] })
  expect(ctx.strokeRect).toHaveBeenCalledWith(wind.x * 32, wind.y * 32, 32, 32)
  expect(vi.mocked(drawPaperSprite).mock.calls.filter(([, id]) => id === 'wind-up' || id === 'wind-right')).toEqual([])
})
