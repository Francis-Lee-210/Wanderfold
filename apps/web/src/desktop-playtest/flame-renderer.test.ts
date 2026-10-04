import { beforeEach, expect, it, vi } from 'vitest'
import { LEVEL_THEMES, componentDefaults, createLevelV2 } from '@journalocracy/contracts'
import type { LevelDocumentV2, LevelEntity, LevelThemeId } from '@journalocracy/contracts'
import type { DesktopState } from './types'
import { alpineInkSprite, alpineSprite } from '../art/alpine-pack'
import { gouacheInkSprite, gouacheSprite } from '../art/gouache-pack'
import { loadRoundDoorFlames, roundInkSprite, roundSprite } from '../art/round-door-pack'
import { drawThemedMechanism } from '../art/themed-mechanisms'
import { paintFlameVents } from './flame-renderer'

vi.mock('../art/alpine-pack', () => ({ alpineSprite: vi.fn(() => true), alpineInkSprite: vi.fn(() => true) }))
vi.mock('../art/gouache-pack', () => ({ gouacheSprite: vi.fn(() => true), gouacheInkSprite: vi.fn(() => true) }))
vi.mock('../art/round-door-pack', () => ({ roundSprite: vi.fn(() => true), roundInkSprite: vi.fn(() => true), loadRoundDoorFlames: vi.fn(async () => {}) }))
beforeEach(() => vi.clearAllMocks())
function context() {
  const values = new Map<PropertyKey, unknown>([['globalAlpha', 1]])
  return new Proxy({}, { get: (_, k) => { if (!values.has(k)) values.set(k, vi.fn()); return values.get(k) }, set: (_, k, v) => { values.set(k, v); return true } }) as CanvasRenderingContext2D
}
const entity: LevelEntity = { id: 'vent', kind: 'flameVent', definitionVersion: 1, x: 4, y: 4, width: 1, height: 3, rotation: 0,
  parameters: componentDefaults('flameVent'), binding: null, activation: null, track: [] }
function state(phase: 'dormant' | 'warning' | 'active' | 'cooling'): DesktopState {
  return { phase: 'playing', paused: false, tick: 14, fixedStep: 1 / 120, elapsedSeconds: 1, attempts: 1, deaths: 0,
    player: { x: 60, y: 200, velocityX: 0, velocityY: 0, grounded: true }, checkpoints: [], mechanisms: [], nearbyStations: [], riddenTransport: null, station: null, inputs: [],
    flames: [{ id: entity.id, phase, progress: .5, bounds: { left: 128, top: 128, right: 160, bottom: 224 } }] }
}
it.each((Object.keys(LEVEL_THEMES) as LevelThemeId[]).flatMap(scene => (['dormant', 'warning', 'active', 'cooling'] as const).map(phase => [scene, phase] as const)))('draws one %s vent using the runtime %s phase', (scene, phase) => {
  const c = context(), s = state(phase), d: LevelDocumentV2 = { ...createLevelV2(), assetPackId: LEVEL_THEMES[scene].assetPackId, themeId: scene, entities: [entity] }, before = JSON.stringify({ d, s })
  drawThemedMechanism(c, d, entity, { runtime: s }); paintFlameVents(c, s, d)
  const sprite = d.assetPackId === 'alpine-gouache-v1' ? alpineSprite : d.assetPackId === 'round-door-gouache-v1' ? roundSprite : gouacheSprite
  const ink = d.assetPackId === 'alpine-gouache-v1' ? alpineInkSprite : d.assetPackId === 'round-door-gouache-v1' ? roundInkSprite : gouacheInkSprite
  const prefix = scene === 'alpine-rain' ? 'rain-' : scene === 'round-door-volcanic' ? 'volcanic-' : ''
  expect(sprite).toHaveBeenCalledOnce(); expect(vi.mocked(sprite).mock.calls.map(call => call.slice(1))).toEqual([[`${prefix}shared-vent`, 124, 214, 40, 22]])
  if (phase === 'active') expect(vi.mocked(ink).mock.calls.map(call => call.slice(1))).toEqual([[`${prefix}shared-flame-2`, 128, 128, 32, 96]])
  else expect(ink).not.toHaveBeenCalled()
  if (phase === 'warning') { expect(c.ellipse).toHaveBeenCalledWith(144, 221, 12, 3, 0, 0, Math.PI * 2); expect(c.moveTo).toHaveBeenCalledWith(144, 200) }
  if (phase === 'cooling') expect(c.arc).toHaveBeenCalledWith(144, 207, 5, 0, Math.PI * 2)
  expect(c.fillText).not.toHaveBeenCalled(); expect(loadRoundDoorFlames).not.toHaveBeenCalled(); expect(JSON.stringify({ d, s })).toBe(before)
})

it('uses Paper hearth artwork and the dedicated flame subset loader', () => {
  const c = context(); paintFlameVents(c, state('active'), createLevelV2())
  expect(loadRoundDoorFlames).toHaveBeenCalledOnce(); expect(roundSprite).not.toHaveBeenCalled()
  expect(vi.mocked(roundInkSprite).mock.calls.map(call => call.slice(1))).toEqual([['flame-3', 128, 128, 32, 96]])
  expect(c.lineTo).toHaveBeenCalledWith(159, 218)
})

it('keeps the runtime flame bounds visible if frame pixels fail to decode', () => {
  vi.mocked(gouacheInkSprite).mockReturnValueOnce(false)
  const c = context(), d: LevelDocumentV2 = { ...createLevelV2(), assetPackId: 'glowworm-gouache-v1', themeId: 'glowworm-cave', entities: [entity] }
  paintFlameVents(c, state('active'), d)
  expect(c.moveTo).toHaveBeenCalledWith(128, 224); expect(c.lineTo).toHaveBeenCalledWith(144, 128); expect(c.lineTo).toHaveBeenCalledWith(160, 224)
})
