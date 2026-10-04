import { beforeEach, expect, it, vi } from 'vitest'
import { componentDefaults, createLevelV2, type LevelEntity } from '@journalocracy/contracts'
import { renderDesktopPlaytest } from './renderer'
import { renderAlpineRuntime } from './alpine-renderer'
import { renderGouacheRuntime } from './gouache-renderer'
import { renderRoundDoorRuntime } from './round-door-renderer'
import { paintMovingMarkedShores } from './moving-shore'
import type { DesktopState } from './types'

vi.mock('./alpine-renderer', () => ({ renderAlpineRuntime: vi.fn() }))
vi.mock('./gouache-renderer', () => ({ renderGouacheRuntime: vi.fn() }))
vi.mock('./round-door-renderer', () => ({ renderRoundDoorRuntime: vi.fn() }))
const state: DesktopState = {
  phase: 'playing', paused: false, tick: 0, fixedStep: 1 / 60, elapsedSeconds: 0, attempts: 1, deaths: 0,
  player: { x: 160, y: 300, velocityX: 0, velocityY: 0, grounded: true }, checkpoints: [], mechanisms: [], nearbyStations: [], riddenTransport: null, station: null, inputs: [],
}
function canvas() {
  const values = new Map<PropertyKey, unknown>([['globalAlpha', 1]])
  return new Proxy({}, { get: (_, key) => { if (!values.has(key)) values.set(key, vi.fn()); return values.get(key) }, set: (_, key, value) => { values.set(key, value); return true } }) as CanvasRenderingContext2D
}
beforeEach(() => vi.clearAllMocks())

it.each(['glowworm-gouache-v1', 'alpine-gouache-v1', 'round-door-gouache-v1'] as const)('dispatches only the %s renderer and preserves its simulation snapshot', assetPackId => {
  const ctx = canvas(), level = { ...createLevelV2(), assetPackId }, size = { width: 768, height: 432 }, before = JSON.stringify({ level, state })
  renderDesktopPlaytest(ctx, size, level, state)
  const native = assetPackId === 'glowworm-gouache-v1' ? renderGouacheRuntime : assetPackId === 'alpine-gouache-v1' ? renderAlpineRuntime : renderRoundDoorRuntime
  expect(native).toHaveBeenCalledOnce()
  expect([renderGouacheRuntime, renderAlpineRuntime, renderRoundDoorRuntime].filter(fn => vi.mocked(fn).mock.calls.length)).toHaveLength(1)
  const call = vi.mocked(native).mock.calls[0]
  expect(call[0]).toBe(ctx); expect(call[1]).toBe(size); expect(call[2]).toBe(level); expect(call[3]).toBe(state)
  expect(JSON.stringify({ level, state })).toBe(before)
})

it.each(['paper-theatre-v1', 'pixel-ruins-v1'] as const)('labels unavailable %s without invoking a scene renderer or modifying data', assetPackId => {
  const ctx = canvas(), level = { ...createLevelV2(), assetPackId }, before = JSON.stringify({ level, state })
  renderDesktopPlaytest(ctx, { width: 768, height: 432 }, level, state)
  expect(ctx.fillText).toHaveBeenCalledWith('This appearance is available on Mobile only', 384, 216, 744)
  expect(renderGouacheRuntime).not.toHaveBeenCalled(); expect(renderAlpineRuntime).not.toHaveBeenCalled(); expect(renderRoundDoorRuntime).not.toHaveBeenCalled()
  expect(ctx.drawImage).not.toHaveBeenCalled()
  expect(JSON.stringify({ level, state })).toBe(before)
})

it('ignores an unmeasured canvas', () => {
  const ctx = canvas()
  renderDesktopPlaytest(ctx, { width: 0, height: 432 }, createLevelV2(), state)
  expect(ctx.fillRect).not.toHaveBeenCalled()
})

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
