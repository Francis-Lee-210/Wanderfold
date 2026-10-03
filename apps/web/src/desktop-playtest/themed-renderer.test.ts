import { beforeEach, expect, it, vi } from 'vitest'
import { COMPONENTS, LEVEL_THEMES, SHARED_THEME_COMPONENTS, componentDefaults, createLevelV2 } from '@journalocracy/contracts'
import type { LevelDocumentV2, LevelEntity, LevelThemeId } from '@journalocracy/contracts'
import type { DesktopState, MechanismState } from './types'
import { renderAlpineRuntime } from './alpine-renderer'
import { renderGouacheRuntime } from './gouache-renderer'
import { renderRoundDoorRuntime } from './round-door-renderer'
import { alpineEntity, alpineSprite } from '../art/alpine-pack'
import { gouacheEntity, gouacheSprite } from '../art/gouache-pack'
import { roundEntity, roundSprite } from '../art/round-door-pack'
import { drawPaperSprite } from '../art/paper-atlas'

vi.mock('../art/alpine-pack', () => ({ loadAlpinePack: vi.fn(async () => {}), alpineSprite: vi.fn(() => true), alpineGateOpening: () => undefined, alpineEntity: vi.fn(() => false), alpineHero: vi.fn(), drawAlpineTerrain: vi.fn() }))
vi.mock('../art/gouache-pack', () => ({ loadGouachePack: vi.fn(async () => {}), gouacheSprite: vi.fn(() => true), gouacheGateOpening: () => undefined, gouacheEntity: vi.fn(() => false) }))
vi.mock('../art/round-door-pack', () => ({ loadRoundDoorPack: vi.fn(async () => {}), roundSprite: vi.fn(() => true), roundEntity: vi.fn(() => false), roundActor: vi.fn(), roundTerrain: vi.fn() }))
vi.mock('../art/gouache-terrain', () => ({ drawGouacheTerrain: vi.fn() }))
vi.mock('../art/alpine-modules', () => ({ drawAlpineModules: vi.fn() }))
vi.mock('../art/alpine-weather', () => ({ alpineWeather: vi.fn() }))
vi.mock('../art/paper-atlas', () => ({ drawPaperSprite: vi.fn() }))
vi.mock('./flame-renderer', () => ({ paintFlameVents: vi.fn() }))
beforeEach(() => vi.clearAllMocks())

function context() {
  const values = new Map<PropertyKey, unknown>([['globalAlpha', 1], ['createRadialGradient', vi.fn(() => ({ addColorStop: vi.fn() }))]])
  return new Proxy({}, { get: (_, key) => { if (!values.has(key)) values.set(key, vi.fn()); return values.get(key) }, set: (_, key, value) => { values.set(key, value); return true } }) as CanvasRenderingContext2D
}
function map(scene: LevelThemeId) {
  const original = createLevelV2(), entities: LevelEntity[] = SHARED_THEME_COMPONENTS.map((kind, i) => {
    const c = COMPONENTS[kind], x = kind === 'railPlatform' ? 70 : 30 + i * 3
    return { id: kind, kind, definitionVersion: c.version, x, y: 8, width: c.width[2], height: c.height[2], rotation: 0,
      parameters: componentDefaults(kind), binding: null, activation: null, track: kind === 'railPlatform' ? [{ x: 70, y: 8 }, { x: 5, y: 8 }] : [] }
  })
  const d: LevelDocumentV2 = { ...original, assetPackId: LEVEL_THEMES[scene].assetPackId, themeId: scene, dimensions: { width: 80, height: 18, tileSize: 32 },
    terrain: Array(80 * 18).fill('empty'), decorations: { back: Array(80 * 18).fill('none'), front: Array(80 * 18).fill('none') }, entities }
  const mechanisms: MechanismState[] = entities.map(e => ({ id: e.id, x: e.kind === 'railPlatform' ? 1152 : e.x * 32, y: 256,
    active: false, enabled: true, progress: .5, blocked: false, seed: 0, windStrength: .5, inputValue: 500, remainingMs: 4000,
    beats: 2, beatAgeMs: 200, materialized: true, foldProgress: 0, locked: false, bridgeAngle: 0, lockedAgeMs: 0,
    docked: false, departureReady: false, reboardRequired: false, activationBounds: null }))
  const s: DesktopState = { phase: 'playing', paused: false, tick: 120, fixedStep: 1 / 120, elapsedSeconds: 1, attempts: 1, deaths: 0,
    player: { x: 1200, y: 300, velocityX: 0, velocityY: 0, grounded: true }, checkpoints: [], mechanisms, nearbyStations: [], riddenTransport: null, station: null, inputs: [] }
  return { d, s }
}

it.each(Object.keys(LEVEL_THEMES) as LevelThemeId[])('renders six components once in %s, including a carriage whose starting point is offscreen', scene => {
  const { d, s } = map(scene), ctx = context(), fallback = vi.fn(), before = JSON.stringify({ d, s })
  if (d.assetPackId === 'glowworm-gouache-v1') renderGouacheRuntime(ctx, { width: 800, height: 432 }, d, s)
  else if (d.assetPackId === 'alpine-gouache-v1') renderAlpineRuntime(ctx, { width: 800, height: 432 }, d, s, fallback)
  else renderRoundDoorRuntime(ctx, { width: 800, height: 432 }, d, s, fallback)
  expect(gouacheEntity).not.toHaveBeenCalled(); expect(alpineEntity).not.toHaveBeenCalled(); expect(roundEntity).not.toHaveBeenCalled()
  expect(fallback).not.toHaveBeenCalled(); expect(drawPaperSprite).not.toHaveBeenCalled()
  const sprite = d.assetPackId === 'glowworm-gouache-v1' ? gouacheSprite : d.assetPackId === 'alpine-gouache-v1' ? alpineSprite : roundSprite
  const calls = vi.mocked(sprite).mock.calls
  expect(calls.filter(([, id]) => id.endsWith('shared-deck'))).toHaveLength(2)
  expect(calls.some(([, id, x, y]) => id.endsWith('shared-deck') && x === 1152 && y === 256)).toBe(true)
  expect(calls.filter(([, id]) => id.endsWith('gate-leaf'))).toHaveLength(1)
  expect(calls.filter(([, id]) => id.endsWith('shared-resonance'))).toHaveLength(1)
  expect(calls.filter(([, id]) => id.endsWith('shared-rhythm'))).toHaveLength(1)
  expect(JSON.stringify({ d, s })).toBe(before)
})
