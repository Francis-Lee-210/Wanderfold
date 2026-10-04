import { beforeEach, expect, it, vi } from 'vitest'
import { COMPONENTS, LEVEL_THEMES, componentDefaults, createLevelV2 } from '@journalocracy/contracts'
import type { ComponentKind, LevelDocumentV2, LevelEntity, LevelThemeId } from '@journalocracy/contracts'
import type { DesktopState, MechanismState } from '../desktop-playtest/types'
import { alpineSprite } from './alpine-pack'
import { gouacheSprite } from './gouache-pack'
import { roundSprite } from './round-door-pack'
import { drawThemedMechanism, sharedMechanismRoles, themedMechanismBounds } from './themed-mechanisms'
import { UNIVERSAL_TRAVERSAL_KINDS, drawThemedTraversalFeedback, slideDirections, slideStatus } from './themed-traversal'

vi.mock('./alpine-pack', () => ({ alpineSprite: vi.fn(() => true), alpineGateOpening: () => undefined }))
vi.mock('./gouache-pack', () => ({ gouacheSprite: vi.fn(() => true), gouacheGateOpening: () => undefined }))
vi.mock('./round-door-pack', () => ({ roundSprite: vi.fn(() => true) }))
beforeEach(() => vi.clearAllMocks())
function canvas() {
  const values = new Map<PropertyKey, unknown>([['globalAlpha', 1]]), saved: number[] = []
  values.set('save', vi.fn(() => saved.push(values.get('globalAlpha') as number)))
  values.set('restore', vi.fn(() => values.set('globalAlpha', saved.pop() ?? 1)))
  return new Proxy({}, { get: (_, k) => { if (!values.has(k)) values.set(k, vi.fn()); return values.get(k) }, set: (_, k, v) => { values.set(k, v); return true } }) as CanvasRenderingContext2D
}
function entity(kind: ComponentKind, overrides: Partial<LevelEntity> = {}): LevelEntity {
  const c = COMPONENTS[kind]
  return { id: kind, kind, definitionVersion: c.version, x: 4, y: 4, width: c.width[2], height: c.height[2], rotation: 0,
    parameters: componentDefaults(kind), binding: null, activation: null, track: kind === 'ferryPlatform' ? [{ x: 4, y: 4 }, { x: 15, y: 4 }] : kind === 'tiltElevator' ? [{ x: 4, y: 4 }, { x: 4, y: 12 }] : [], ...overrides }
}
function map(scene: LevelThemeId, e: LevelEntity): LevelDocumentV2 {
  const d = createLevelV2(); return { ...d, assetPackId: LEVEL_THEMES[scene].assetPackId, themeId: scene, terrain: d.terrain.map(() => 'empty'), entities: [e] }
}
function mechanism(e: LevelEntity, changes: Partial<MechanismState> = {}): MechanismState {
  return { id: e.id, x: e.x * 32, y: e.y * 32, active: false, enabled: true, progress: .4, blocked: false, seed: 0, windStrength: 0, inputValue: null,
    remainingMs: 0, beats: 0, beatAgeMs: 0, materialized: false, foldProgress: 0, locked: false, bridgeAngle: .4, lockedAgeMs: 0,
    docked: true, departureReady: false, reboardRequired: false, activationBounds: null, ...changes }
}
function state(e: LevelEntity, overrides: Partial<DesktopState> = {}): DesktopState {
  return { phase: 'playing', paused: false, tick: 20, fixedStep: 1 / 120, elapsedSeconds: 1, attempts: 1, deaths: 0,
    player: { x: e.x * 32 + 30, y: e.y * 32 + 30, velocityX: 0, velocityY: 0, grounded: true },
    cavern: { sliding: false, slideDriveDirection: 0, slideOwnerId: null, facing: 1, lampSeconds: 0, lampRadius: 0, cracks: {}, swarms: [] },
    checkpoints: [], mechanisms: [], nearbyStations: [], riddenTransport: null, station: null, inputs: [{ source: 'tiltX', enabled: true, value: 0 }], ...overrides }
}
const view = { left: 0, top: 0, right: 1024, bottom: 1024 }

it.each((Object.keys(LEVEL_THEMES) as LevelThemeId[]).flatMap(scene => UNIVERSAL_TRAVERSAL_KINDS.map(kind => [scene, kind] as const)))('paints %s/%s with its explicit scene material and leaves state unchanged', (scene, kind) => {
  const e = entity(kind), d = map(scene, e), m = mechanism(e), s = state(e), c = canvas(), before = JSON.stringify({ d, m, s })
  expect(drawThemedMechanism(c, d, e, { mechanism: m, runtime: s, view })).toBe(true)
  const sprite = d.assetPackId === 'alpine-gouache-v1' ? alpineSprite : d.assetPackId === 'round-door-gouache-v1' ? roundSprite : gouacheSprite
  const prefix = scene === 'alpine-rain' ? 'rain-' : scene === 'round-door-volcanic' ? 'volcanic-' : ''
  if (kind.startsWith('spike')) expect(vi.mocked(sprite).mock.calls.map(([, id]) => id)).toEqual([`${prefix}shared-spike`])
  else if (kind === 'compassBridge') expect(vi.mocked(sprite).mock.calls.map(([, id]) => id)).toEqual([`${prefix}shared-deck`, `${prefix}shared-compass-ring`])
  else if (kind === 'ferryPlatform') expect(vi.mocked(sprite).mock.calls.filter(([, id]) => id.endsWith('shared-ferry-middle'))).toHaveLength(1)
  else if (kind === 'tiltElevator') expect(vi.mocked(sprite).mock.calls.filter(([, id]) => id.endsWith('shared-deck'))).toHaveLength(1)
  else if (kind === 'flameVent') expect(sprite).not.toHaveBeenCalled() // The dedicated runtime flame phase painter owns its base.
  else { expect(c.stroke).toHaveBeenCalled(); expect(c.fillRect).not.toHaveBeenCalled(); expect(sprite).not.toHaveBeenCalled() }
  expect(JSON.stringify({ d, m, s })).toBe(before); expect(c.globalAlpha).toBe(1)
})

it.each([['spikeUp', 0, 144, 136], ['spikeDown', Math.PI, 144, 152], ['spikeLeft', -Math.PI / 2, 136, 144], ['spikeRight', Math.PI / 2, 152, 144]] as const)('preserves V1 %s half-cell orientation and neutral backing', (kind, angle, cx, cy) => {
  const e = entity(kind, { definitionVersion: 1 }), d = map('alpine-rain', e), c = canvas()
  const index = kind === 'spikeUp' ? 5 * 32 + 4 : kind === 'spikeDown' ? 3 * 32 + 4 : kind === 'spikeLeft' ? 4 * 32 + 5 : 4 * 32 + 3
  const withBacking = { ...d, terrain: d.terrain.map((t, i) => i === index ? 'solid' as const : t) }
  drawThemedMechanism(c, withBacking, e)
  expect(c.translate).toHaveBeenCalledWith(cx, cy); expect(c.rotate).toHaveBeenCalledWith(angle)
  expect(vi.mocked(alpineSprite).mock.calls.map(call => call.slice(1))).toContainEqual(['rain-shared-spike', -11, -8, 22, 16])
  expect(c.fillRect).toHaveBeenCalledWith(-11, 8, 22, 16)
})

it.each(['spikeUp', 'spikeDown', 'spikeLeft', 'spikeRight'] as const)('keeps V2 %s full-cell ink and embedded protrusion dimensions', kind => {
  const e = entity(kind, { definitionVersion: 2 }), d = map('round-door-pastoral', e), c = canvas()
  drawThemedMechanism(c, d, e)
  expect(vi.mocked(roundSprite).mock.calls.map(call => call.slice(1))).toContainEqual(['shared-spike', -11, -16, 22, 32])
  expect(c.fillRect).not.toHaveBeenCalled()
  vi.clearAllMocks()
  drawThemedMechanism(c, { ...d, terrain: d.terrain.map((t, i) => i === 4 * 32 + 4 ? 'solid' : t) }, e)
  expect(vi.mocked(roundSprite).mock.calls.map(call => call.slice(1))).toContainEqual(['shared-spike', -11, -13, 22, 26])
})

it('culls the live elevator carriage independently of its distant authored starting point', () => {
  const e = entity('tiltElevator', { y: 70, track: [{ x: 4, y: 70 }, { x: 4, y: 4 }] }), d = map('alpine-snow', e), m = mechanism(e, { x: 128, y: 128 }), c = canvas()
  expect(themedMechanismBounds(d, e, m).top).toBe(94)
  drawThemedMechanism(c, d, e, { mechanism: m, view: { left: 0, top: 64, right: 500, bottom: 400 } })
  expect(vi.mocked(alpineSprite).mock.calls.map(call => call.slice(1))).toContainEqual(['shared-deck', 128, 128, e.width * 32, 24])
})

it('reads compass angle, charge, sample validity, lock and materialization separately', () => {
  const e = entity('compassBridge', { definitionVersion: 2 }), d = map('glowworm-cave', e), m = mechanism(e, { bridgeAngle: -.8, progress: .6 }), c = canvas()
  drawThemedMechanism(c, d, e, { mechanism: m })
  expect(c.rotate).toHaveBeenCalledWith(-.8)
  expect(c.arc).toHaveBeenCalledWith(256, 262, 121 * .72, -Math.PI / 2, -Math.PI / 2 + .6 * Math.PI * 2)
  const invalid = canvas(), legacy = { ...e, definitionVersion: 1 as const, parameters: { ...e.parameters, direction: 'east' } }
  drawThemedTraversalFeedback(invalid, d, legacy, { ...m, inputValue: null })
  expect(invalid.rotate).not.toHaveBeenCalled()
  const locked = canvas(); drawThemedTraversalFeedback(locked, d, legacy, { ...m, locked: true, materialized: true, lockedAgeMs: 240 })
  expect(locked.rotate).toHaveBeenCalledWith(Math.PI / 2)
  expect(locked.lineTo).toHaveBeenCalledWith(132, 282)
})

it('uses versioned left/right/both flow and authoritative valid drive and actual owner rather than global crouch posture', () => {
  const e = entity('slideZone'), s = state(e)
  expect(slideDirections({ ...e, definitionVersion: 1 })).toEqual([1])
  expect(slideDirections({ ...e, parameters: { ...e.parameters, direction: 'left' } })).toEqual([-1])
  expect(slideDirections(e)).toEqual([-1, 1])
  expect(slideStatus(e, s)).toEqual({ owner: false, drive: 0, inputAvailable: true })
  const active = { ...s, inputs: [{ source: 'tiltX' as const, enabled: true, value: -500 }], cavern: { ...s.cavern!, sliding: true, slideOwnerId: e.id, slideDriveDirection: -1 as const } }
  expect(slideStatus(e, active)).toEqual({ owner: true, drive: -1, inputAvailable: false })
  expect(slideStatus({ ...e, id: 'overlapping-other-reach' }, active).drive).toBe(0)
  expect(slideStatus(e, { ...s, player: { ...s.player, x: 950 } }).inputAvailable).toBe(false)
  expect(slideStatus({ ...e, id: 'overlapping-other-reach' }, active).inputAvailable).toBe(false)
  expect(slideStatus(e, { ...s, station: { id: 'other', source: 'tiltX', tick: 0, canConfirm: false, ready: false } }).inputAvailable).toBe(false)
  for (const value of [NaN, Infinity]) expect(slideStatus(e, { ...s, inputs: [{ source: 'tiltX', enabled: true, value }] }).inputAvailable).toBe(false)
  expect(slideStatus(e, { ...s, paused: true }).inputAvailable).toBe(false)
  for (const value of [0, NaN, Infinity, 500]) expect(slideStatus(e, { ...active, cavern: { ...active.cavern, slideDriveDirection: 0 }, inputs: [{ source: 'tiltX', enabled: true, value }] }).drive).toBe(0)
  expect(slideStatus(e, { ...active, paused: true }).drive).toBe(0)
})

it('requests only required atlas roles, keeping flame animation out of static previews', () => {
  const e = entity('flameVent'), d = map('alpine-rain', e)
  expect(sharedMechanismRoles(d)).toEqual(['rain-shared-vent'])
  expect(sharedMechanismRoles(d, true)).toEqual(['rain-shared-vent', ...Array.from({ length: 6 }, (_, i) => `rain-shared-flame-${i}`)])
  expect(sharedMechanismRoles(map('glowworm-cave', entity('slideZone')))).toEqual([])
  expect(sharedMechanismRoles(map('glowworm-cave', entity('slideZone')), true)).toEqual(['shared-slide-hero'])
  expect(sharedMechanismRoles(map('alpine-rain', entity('ferryPlatform')))).toEqual(['rain-shared-ferry-left', 'rain-shared-ferry-middle', 'rain-shared-ferry-right', 'rain-shared-ferry-dock'])
  expect(sharedMechanismRoles(map('glowworm-cave', entity('railPlatform')))).toEqual(['shared-deck', 'shared-rail-fitting'])
})

it.each([2, 3, 8])('keeps ferry caps at24px, body at28px, and the live collision top for width%s', width => {
  const e = entity('ferryPlatform', { width, x: 70, track: [{ x: 70, y: 4 }, { x: 4, y: 4 }] }), d = map('alpine-rain', e), c = canvas()
  const m = mechanism(e, { x: 128, y: 128 })
  expect(themedMechanismBounds(d, e, m)).toEqual({ left: 118, top: 124, right: 128 + width * 32 + 10, bottom: 156 })
  drawThemedMechanism(c, d, e, { mechanism: m, view: { left: 0, top: 64, right: 500, bottom: 400 } })
  const calls = vi.mocked(alpineSprite).mock.calls.map(call => call.slice(1))
  expect(calls).toContainEqual(['rain-shared-ferry-left', 128, 128, 24, 28])
  expect(calls).toContainEqual(['rain-shared-ferry-middle', 152, 128, width * 32 - 48, 28])
  expect(calls).toContainEqual(['rain-shared-ferry-right', 128 + width * 32 - 24, 128, 24, 28])
  expect(calls.filter(([role]) => String(role).endsWith('shared-ferry-dock'))).toHaveLength(2)
  expect(c.lineTo).toHaveBeenCalledWith(128 + width * 32 - 1, 128.5)
})

it('paints a visible ferry route and endpoint berths when the live body is offscreen', () => {
  const e = entity('ferryPlatform', { x: 70, track: [{ x: 70, y: 4 }, { x: 4, y: 4 }] }), d = map('round-door-volcanic', e), c = canvas()
  drawThemedMechanism(c, d, e, { mechanism: mechanism(e), view: { left: 0, top: 64, right: 500, bottom: 400 } })
  const roles = vi.mocked(roundSprite).mock.calls.map(([, role]) => role)
  expect(roles).toEqual(['volcanic-shared-ferry-dock', 'volcanic-shared-ferry-dock'])
  expect(c.setLineDash).toHaveBeenCalledWith([3, 8])
})

it('distinguishes ferry neutral readiness, reboard, docking and blocked feedback', () => {
  const e = entity('ferryPlatform'), d = map('glowworm-cave', e), ready = canvas(), reboard = canvas(), blocked = canvas(), neutral = canvas()
  drawThemedTraversalFeedback(ready, d, e, mechanism(e, { departureReady: true }))
  drawThemedTraversalFeedback(neutral, d, e, mechanism(e))
  drawThemedTraversalFeedback(reboard, d, e, mechanism(e, { reboardRequired: true }))
  drawThemedTraversalFeedback(blocked, d, e, mechanism(e, { blocked: true }))
  expect(ready.fill).toHaveBeenCalledOnce(); expect(neutral.fill).not.toHaveBeenCalled()
  expect(reboard.arc).toHaveBeenCalledWith(128 + e.width * 16, 145, 8, -.2, Math.PI * 1.55)
  expect(blocked.strokeRect).toHaveBeenCalledWith(126, 126, e.width * 32 + 4, 28)
})
