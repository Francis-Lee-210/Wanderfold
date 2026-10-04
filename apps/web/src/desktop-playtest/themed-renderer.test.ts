import { beforeEach, expect, it, vi } from 'vitest'
import { COMPONENTS, LEVEL_THEMES, componentDefaults, createLevelV2 } from '@journalocracy/contracts'
import { THEMED_MECHANISM_KINDS } from '../art/themed-mechanisms'
import type { LevelDocumentV2, LevelEntity, LevelThemeId } from '@journalocracy/contracts'
import type { DesktopState, MechanismState } from './types'
import { renderAlpineRuntime } from './alpine-renderer'
import { renderGouacheRuntime } from './gouache-renderer'
import { renderRoundDoorRuntime } from './round-door-renderer'
import { alpineEntity, alpineSprite } from '../art/alpine-pack'
import { gouacheEntity, gouacheSprite } from '../art/gouache-pack'
import { roundEntity, roundSprite } from '../art/round-door-pack'

vi.mock('../art/alpine-pack', () => ({ loadAlpinePack: vi.fn(async () => {}), alpineSprite: vi.fn(() => true), alpineGateOpening: () => undefined, alpineEntity: vi.fn(() => false), alpineHero: vi.fn(), drawAlpineTerrain: vi.fn() }))
vi.mock('../art/gouache-pack', () => ({ loadGouachePack: vi.fn(async () => {}), gouacheSprite: vi.fn(() => true), gouacheGateOpening: () => undefined, gouacheEntity: vi.fn(() => false) }))
vi.mock('../art/round-door-pack', () => ({ loadRoundDoorPack: vi.fn(async () => {}), roundSprite: vi.fn(() => true), roundEntity: vi.fn(() => false), roundActor: vi.fn(), roundTerrain: vi.fn() }))
vi.mock('../art/gouache-terrain', () => ({ drawGouacheTerrain: vi.fn() }))
vi.mock('../art/alpine-modules', () => ({ drawAlpineModules: vi.fn() }))
vi.mock('../art/alpine-weather', () => ({ alpineWeather: vi.fn() }))
vi.mock('./flame-renderer', () => ({ paintFlameVents: vi.fn() }))
beforeEach(() => vi.clearAllMocks())

function context() {
  const values = new Map<PropertyKey, unknown>([['globalAlpha', 1], ['createRadialGradient', vi.fn(() => ({ addColorStop: vi.fn() }))]])
  return new Proxy({}, { get: (_, key) => { if (!values.has(key)) values.set(key, vi.fn()); return values.get(key) }, set: (_, key, value) => { values.set(key, value); return true } }) as CanvasRenderingContext2D
}
function map(scene: LevelThemeId) {
  const original = createLevelV2(), entities: LevelEntity[] = THEMED_MECHANISM_KINDS.map((kind, i) => {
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

it.each(Object.keys(LEVEL_THEMES) as LevelThemeId[])('renders the six shared mechanisms once in %s, including a carriage whose starting point is offscreen', scene => {
  const { d, s } = map(scene), ctx = context(), fallback = vi.fn(), before = JSON.stringify({ d, s })
  if (d.assetPackId === 'glowworm-gouache-v1') renderGouacheRuntime(ctx, { width: 800, height: 432 }, d, s)
  else if (d.assetPackId === 'alpine-gouache-v1') renderAlpineRuntime(ctx, { width: 800, height: 432 }, d, s, fallback)
  else renderRoundDoorRuntime(ctx, { width: 800, height: 432 }, d, s, fallback)
  expect(fallback).not.toHaveBeenCalled()
  expect(gouacheEntity).not.toHaveBeenCalled(); expect(alpineEntity).not.toHaveBeenCalled(); expect(roundEntity).not.toHaveBeenCalled()
  const sprite = d.assetPackId === 'glowworm-gouache-v1' ? gouacheSprite : d.assetPackId === 'alpine-gouache-v1' ? alpineSprite : roundSprite
  const calls = vi.mocked(sprite).mock.calls
  expect(calls.filter(([, id]) => id.endsWith('shared-deck'))).toHaveLength(2)
  expect(calls.some(([, id, x, y]) => id.endsWith('shared-deck') && x === 1152 && y === 256)).toBe(true)
  expect(calls.filter(([, id]) => id.endsWith('gate-leaf'))).toHaveLength(1)
  expect(calls.filter(([, id]) => id.endsWith('shared-resonance'))).toHaveLength(1)
  expect(calls.filter(([, id]) => id.endsWith('shared-rhythm'))).toHaveLength(1)
  expect(JSON.stringify({ d, s })).toBe(before)
})

it.each(Object.keys(LEVEL_THEMES) as LevelThemeId[])('anchors %s crouch artwork to eight-pixel feet and preserves left-facing posture after drive release', scene => {
  const { d, s } = map(scene), ctx = context(), runtime: DesktopState = { ...s, cavern: { sliding: true, slideDriveDirection: 0, slideOwnerId: null, facing: -1, lampSeconds: 0, lampRadius: 0, cracks: {}, swarms: [] } }
  if (d.assetPackId === 'glowworm-gouache-v1') renderGouacheRuntime(ctx, { width: 800, height: 432 }, d, runtime)
  else if (d.assetPackId === 'alpine-gouache-v1') renderAlpineRuntime(ctx, { width: 800, height: 432 }, d, runtime, vi.fn())
  else renderRoundDoorRuntime(ctx, { width: 800, height: 432 }, d, runtime, vi.fn())
  const sprite = d.assetPackId === 'glowworm-gouache-v1' ? gouacheSprite : d.assetPackId === 'alpine-gouache-v1' ? alpineSprite : roundSprite
  expect(vi.mocked(sprite).mock.calls.filter(([, role]) => role.endsWith('shared-slide-hero')).map(call => call.slice(1))).toEqual([[`${scene === 'alpine-rain' ? 'rain-' : scene === 'round-door-volcanic' ? 'volcanic-' : ''}shared-slide-hero`, -18, -24, 36, 24]])
  expect(ctx.translate).toHaveBeenCalledWith(runtime.player.x, runtime.player.y + 8)
  expect(ctx.scale).toHaveBeenCalledWith(-1, 1)
})

it('keeps cave compass feedback readable after the darkness layer without redrawing its ring or deck', () => {
  const { d, s } = map('glowworm-cave'), ctx = context(), light = context()
  const c = COMPONENTS.compassBridge, compass: LevelEntity = { id: 'compass', kind: 'compassBridge', definitionVersion: 2, x: 35, y: 5, width: c.width[2], height: c.height[2], rotation: 0, parameters: componentDefaults('compassBridge'), binding: null, activation: null, track: [] }
  const lamp: LevelEntity = { id: 'lamp', kind: 'headlamp', definitionVersion: COMPONENTS.headlamp.version, x: 1, y: 1, width: 3, height: 2, rotation: 0, parameters: componentDefaults('headlamp'), binding: null, activation: null, track: [] }
  const runtime: DesktopState = { ...s, mechanisms: [{ ...s.mechanisms[0], id: compass.id, x: compass.x * 32, y: compass.y * 32, progress: .4, bridgeAngle: .6, materialized: false }], cavern: { sliding: false, slideDriveDirection: 0, slideOwnerId: null, facing: 1, lampSeconds: 0, lampRadius: 0, cracks: {}, swarms: [] } }
  const getContext = vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(light)
  vi.stubGlobal('Path2D', class { moveTo() {} lineTo() {} closePath() {} })
  try {
    renderGouacheRuntime(ctx, { width: 800, height: 432 }, { ...d, entities: [compass, lamp] }, runtime)
    expect(ctx.drawImage).toHaveBeenCalledOnce()
    expect(vi.mocked(ctx.arc).mock.invocationCallOrder.at(-1)).toBeGreaterThan(vi.mocked(ctx.drawImage).mock.invocationCallOrder[0])
    const roles = vi.mocked(gouacheSprite).mock.calls.map(([, role]) => role)
    expect(roles.filter(role => role === 'shared-compass-ring')).toHaveLength(1)
    expect(roles.filter(role => role === 'shared-deck')).toHaveLength(1)
  } finally { getContext.mockRestore(); vi.unstubAllGlobals() }
})

it.each((['alpine-rain', 'alpine-snow', 'alpine-storm', 'alpine-cliff'] as const).flatMap(scene => [-1, 0, 1].map(drive => [scene, drive] as const)))('preserves %s authoritative crouch facing in a blizzard with drive %s', (scene, drive) => {
  const { d, s } = map(scene), ctx = context(), facing = drive === 1 ? 1 : -1
  const blizzard: LevelEntity = { id: 'storm', kind: 'blizzard', definitionVersion: COMPONENTS.blizzard.version, x: 30, y: 8, width: 12, height: 8, rotation: 0, parameters: { ...componentDefaults('blizzard'), blowsLeft: facing < 0 }, binding: null, activation: null, track: [] }
  const runtime: DesktopState = { ...s, cavern: { sliding: true, slideDriveDirection: drive as -1 | 0 | 1, slideOwnerId: drive ? 'slide' : null, facing, lampSeconds: 0, lampRadius: 0, cracks: {}, swarms: [] }, alpine: { climbing: false, resisting: true, ropeTaut: false, hammerSeconds: 0, confirmed: [], anchor: null, storm: blizzard.id, hazards: [] } }
  renderAlpineRuntime(ctx, { width: 800, height: 432 }, { ...d, entities: [blizzard] }, runtime, vi.fn())
  expect(ctx.scale).toHaveBeenCalledWith(facing, 1)
  expect(ctx.scale).not.toHaveBeenCalledWith(-facing, 1)
  expect(vi.mocked(alpineSprite).mock.calls.some(([, role]) => role.endsWith('shared-slide-hero'))).toBe(true)
})

it.each(Object.keys(LEVEL_THEMES) as LevelThemeId[])('uses only native themed ferry art in %s at the live position with visible distant berths', scene => {
  const { d, s } = map(scene), ctx = context(), fallback = vi.fn(), c = COMPONENTS.ferryPlatform
  const e: LevelEntity = { id: 'ferry', kind: 'ferryPlatform', definitionVersion: c.version, x: 70, y: 8, width: 3, height: 1, rotation: 0,
    parameters: componentDefaults('ferryPlatform'), binding: null, activation: null, track: [{ x: 70, y: 8 }, { x: 30, y: 8 }] }
  const runtime = { ...s, mechanisms: [{ ...s.mechanisms[0], id: e.id, x: 1152, y: 256 }] }, document = { ...d, entities: [e] }
  if (d.assetPackId === 'glowworm-gouache-v1') renderGouacheRuntime(ctx, { width: 800, height: 432 }, document, runtime)
  else if (d.assetPackId === 'alpine-gouache-v1') renderAlpineRuntime(ctx, { width: 800, height: 432 }, document, runtime, fallback)
  else renderRoundDoorRuntime(ctx, { width: 800, height: 432 }, document, runtime, fallback)
  const sprite = d.assetPackId === 'glowworm-gouache-v1' ? gouacheSprite : d.assetPackId === 'alpine-gouache-v1' ? alpineSprite : roundSprite
  expect(vi.mocked(sprite).mock.calls.filter(([, id]) => id.endsWith('shared-ferry-middle')).map(call => call.slice(2))).toEqual([[1176, 256, 48, 28]])
  expect(vi.mocked(sprite).mock.calls.filter(([, id]) => id.endsWith('shared-ferry-dock'))).toHaveLength(2)
  expect(fallback).not.toHaveBeenCalled()
  expect(gouacheEntity).not.toHaveBeenCalled(); expect(alpineEntity).not.toHaveBeenCalled(); expect(roundEntity).not.toHaveBeenCalled()
})

it('paints complete cave slide and fall cues after darkness without duplicating them', () => {
  const { d, s } = map('glowworm-cave'), ctx = context(), light = context()
  const entities: LevelEntity[] = (['slideZone', 'fallZone', 'headlamp'] as const).map((kind, i) => ({ id: kind, kind, definitionVersion: COMPONENTS[kind].version, x: 30 + i * 3, y: 8, width: 2, height: 1, rotation: 0, parameters: componentDefaults(kind), binding: null, activation: null, track: [] }))
  const runtime = { ...s, cavern: { sliding: false, slideDriveDirection: 0 as const, slideOwnerId: null, facing: 1, lampSeconds: 0, lampRadius: 0, cracks: {}, swarms: [] } }
  const getContext = vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(light)
  vi.stubGlobal('Path2D', class { moveTo() {} lineTo() {} closePath() {} })
  try {
    renderGouacheRuntime(ctx, { width: 800, height: 432 }, { ...d, entities }, runtime)
    const maskOrder = vi.mocked(ctx.drawImage).mock.invocationCallOrder[0]
    for (const e of entities.slice(0, 2)) {
      const calls = vi.mocked(ctx.strokeRect).mock.calls, index = calls.findIndex(([x, y, w, h]) => x === e.x * 32 + .5 && y === 256.5 && w === 63 && h === 31)
      expect(index).toBeGreaterThanOrEqual(0)
      expect(vi.mocked(ctx.strokeRect).mock.invocationCallOrder[index]).toBeGreaterThan(maskOrder)
      expect(calls.filter(([x, y]) => x === e.x * 32 + .5 && y === 256.5)).toHaveLength(1)
    }
  } finally { getContext.mockRestore(); vi.unstubAllGlobals() }
})

it.each(Object.keys(LEVEL_THEMES) as LevelThemeId[])('labels missing %s background artwork until the native frame can draw again', scene => {
  const { d, s } = map(scene), ctx = context(), before = JSON.stringify({ d, s })
  const sprite = d.assetPackId === 'glowworm-gouache-v1' ? gouacheSprite : d.assetPackId === 'alpine-gouache-v1' ? alpineSprite : roundSprite
  vi.mocked(sprite).mockReturnValueOnce(false)
  const draw = () => {
    if (d.assetPackId === 'glowworm-gouache-v1') renderGouacheRuntime(ctx, { width: 800, height: 432 }, d, s)
    else if (d.assetPackId === 'alpine-gouache-v1') renderAlpineRuntime(ctx, { width: 800, height: 432 }, d, s, vi.fn())
    else renderRoundDoorRuntime(ctx, { width: 800, height: 432 }, d, s, vi.fn())
  }
  draw()
  expect(ctx.fillText).toHaveBeenCalledWith('Artwork unavailable · retrying', 400, 216, 776)
  vi.mocked(ctx.fillText).mockClear()
  draw()
  expect(vi.mocked(sprite).mock.calls.some(([, role]) => role.endsWith('shared-deck'))).toBe(true)
  expect(vi.mocked(ctx.fillText).mock.calls.some(([label]) => label === 'Artwork unavailable · retrying')).toBe(false)
  expect(JSON.stringify({ d, s })).toBe(before)
})
