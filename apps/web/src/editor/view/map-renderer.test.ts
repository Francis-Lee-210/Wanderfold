import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { COMPONENTS, LEVEL_THEMES, componentDefaults, createLevelV2 } from '@journalocracy/contracts'
import type { ComponentKind, LevelEntity, LevelThemeId } from '@journalocracy/contracts'
import { alpineEntity, alpineSprite } from '../../art/alpine-pack'
import { gouacheEntity, gouacheSprite } from '../../art/gouache-pack'
import { roundEntity, roundSprite } from '../../art/round-door-pack'
import { renderMap } from './map-renderer'
import { staticPreviewView } from './static-map-preview'

vi.mock('../../art/alpine-pack', () => ({ alpineSprite: vi.fn(() => true), alpineEntity: vi.fn(() => true), drawAlpineTerrain: vi.fn() }))
vi.mock('../../art/gouache-pack', () => ({ gouacheSprite: vi.fn(() => true), gouacheEntity: vi.fn(() => true) }))
vi.mock('../../art/round-door-pack', () => ({ roundSprite: vi.fn(() => true), roundEntity: vi.fn(() => true), roundTerrain: vi.fn() }))
vi.mock('../../art/gouache-terrain', () => ({ drawGouacheTerrain: vi.fn() }))
beforeEach(() => vi.clearAllMocks())
afterEach(() => vi.restoreAllMocks())
const overlay = { selectedIds: [], grid: false, back: true, front: true, links: false }
const size = { width: 1024, height: 576 }, view = { x: 0, y: 0, scale: 1 }
function context() {
  const values = new Map<PropertyKey, unknown>([['globalAlpha', 1]])
  return new Proxy({}, { get: (_, key) => { if (!values.has(key)) values.set(key, vi.fn()); return values.get(key) }, set: (_, key, value) => { values.set(key, value); return true } }) as CanvasRenderingContext2D
}
function entity(kind: ComponentKind): LevelEntity {
  const c = COMPONENTS[kind]
  return { id: kind, kind, definitionVersion: c.version, x: 4, y: 4, width: c.width[2], height: c.height[2], rotation: 0, parameters: componentDefaults(kind), binding: null, activation: null, track: [] }
}

it('keeps Paper unavailable without borrowing a supported scene', () => {
  const c = context(), level = createLevelV2(), before = JSON.stringify(level)
  renderMap(c, size, view, level, overlay)
  expect(c.fillText).toHaveBeenCalledWith('This appearance is available on Mobile only', 512, 288, 1000)
  for (const painter of [alpineEntity, alpineSprite, gouacheEntity, gouacheSprite, roundEntity, roundSprite]) expect(painter).not.toHaveBeenCalled()
  expect(c.drawImage).not.toHaveBeenCalled()
  expect(JSON.stringify(level)).toBe(before)
})

it('draws legacy Pixel geometry with terrain, tracks, selection, move and connection overlays', () => {
  const original = createLevelV2(), slope = { ...entity('slope'), x: 6, y: 6, width: 4, height: 2, parameters: { ...componentDefaults('slope'), risesRight: true } }
  const rail = { ...entity('railPlatform'), x: 12, y: 6, width: 3, height: 1, track: [{ x: 12, y: 6 }, { x: 20, y: 6 }] }
  const source = { ...entity('resonanceSwitch'), x: 4, y: 6 }, target = { ...entity('gate'), x: 24, y: 6 }
  const level = { ...original, assetPackId: 'pixel-ruins-v1' as const, entities: [source, slope, rail, target], terrain: original.terrain.map((_, index) => index === 320 ? 'solid' as const : index === 321 ? 'oneWay' as const : 'empty' as const), links: [{ id: 'link', from: source.id, output: 'pulse', to: target.id, input: 'toggle' }] }
  const c = context(), before = JSON.stringify(level)
  renderMap(c, size, view, level, { ...overlay, grid: true, links: true, selectedIds: [rail.id],
    move: { ids: [rail.id], dx: 2, dy: 0, valid: true },
    connection: { sourceId: source.id, targetIds: [target.id], targetId: target.id, valid: true } })
  expect(c.fillRect).toHaveBeenCalledWith(0, 320, 32, 32)
  expect(c.fillRect).toHaveBeenCalledWith(32, 320, 32, 32)
  expect(c.moveTo).toHaveBeenCalledWith(192, 256)
  expect(c.lineTo).toHaveBeenCalledWith(320, 192)
  expect(c.fillRect).toHaveBeenCalledWith(384, 192, 96, 32)
  expect(c.fillRect).toHaveBeenCalledWith(448, 192, 96, 32)
  expect(c.strokeRect).toHaveBeenCalledWith(382, 190, 100, 36)
  expect(c.setLineDash).toHaveBeenCalledWith([3, 5])
  expect(c.bezierCurveTo).toHaveBeenCalled()
  expect(c.moveTo).toHaveBeenCalledWith(0, 0)
  expect(c.fillText).not.toHaveBeenCalledWith('This appearance is available on Mobile only', 512, 288, 1000)
  for (const painter of [alpineEntity, alpineSprite, gouacheEntity, gouacheSprite, roundEntity, roundSprite]) expect(painter).not.toHaveBeenCalled()
  expect(JSON.stringify(level)).toBe(before)
})

it.each([{ width: 800, height: 450 }, { width: 128, height: 72 }])('shows Pixel preview geometry at $width × $height without artwork or document changes', previewSize => {
  const level = { ...createLevelV2(), assetPackId: 'pixel-ruins-v1' as const, entities: [entity('playerSpawn')] }, c = context(), overviewContext = context()
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(overviewContext)
  const before = JSON.stringify(level), previewView = staticPreviewView(previewSize, level)
  renderMap(c, previewSize, previewView, level, { ...overlay, selectedIds: ['playerSpawn'] })
  if (previewSize.width === 128) {
    expect(c.drawImage).toHaveBeenCalled()
    expect(overviewContext.fillRect).toHaveBeenCalledWith(4, 4, 1, 1)
    expect(c.strokeRect).toHaveBeenCalledWith(128, 128, 32, 32)
  } else expect(c.fillRect).toHaveBeenCalledWith(128, 128, 32, 32)
  expect(c.fillText).not.toHaveBeenCalled()
  for (const painter of [alpineEntity, alpineSprite, gouacheEntity, gouacheSprite, roundEntity, roundSprite]) expect(painter).not.toHaveBeenCalled()
  expect(JSON.stringify(level)).toBe(before)
})

it.each(Object.keys(LEVEL_THEMES) as LevelThemeId[])('omits historical decorations from detailed %s rendering while preserving both arrays', scene => {
  const original = createLevelV2(), level = { ...original, themeId: scene, assetPackId: LEVEL_THEMES[scene].assetPackId, entities: [], terrain: original.terrain.map(() => 'empty' as const), decorations: { back: [...original.decorations.back], front: [...original.decorations.front] } }
  for (const [i, kind] of (['grass', 'fan', 'cloud', 'gear', 'star'] as const).entries()) { level.decorations.back[i] = kind; level.decorations.front[i + 32] = kind }
  const c = context(), before = JSON.stringify(level)
  renderMap(c, size, view, level, overlay)
  const sprite = level.assetPackId === 'glowworm-gouache-v1' ? gouacheSprite : level.assetPackId === 'alpine-gouache-v1' ? alpineSprite : roundSprite
  expect(vi.mocked(sprite).mock.calls.some(([, role]) => ['grass', 'fan', 'cloud', 'gear', 'star'].includes(role))).toBe(false)
  expect(c.fillText).not.toHaveBeenCalled()
  expect(JSON.stringify(level)).toBe(before)
})

const retired = ['prismWheel', 'compassBeacon', 'echoBellows', 'pitchBloom', 'colourLens', 'shadowGate', 'proximityWard', 'ambientBloom', 'pressureLift', 'regionStar', 'sideCurrent', 'quietCrystal'] as const
it.each(['glowworm-gouache-v1', 'alpine-gouache-v1', 'round-door-gouache-v1'] as const)('labels all retired entities in legacy %s documents without invoking entity artwork', assetPackId => {
  const original = createLevelV2(), level = { ...original, assetPackId, terrain: original.terrain.map(() => 'empty' as const), entities: retired.map(entity) }, c = context(), before = JSON.stringify(level)
  renderMap(c, size, view, level, overlay)
  expect(c.fillText).toHaveBeenCalledTimes(retired.length)
  for (const kind of retired) expect(c.fillText).toHaveBeenCalledWith(`Mobile-only component: ${COMPONENTS[kind].label}`, 132, 132, Math.max(24, COMPONENTS[kind].width[2] * 32 - 8))
  expect(alpineEntity).not.toHaveBeenCalled(); expect(gouacheEntity).not.toHaveBeenCalled(); expect(roundEntity).not.toHaveBeenCalled()
  expect(JSON.stringify(level)).toBe(before)
})

it('keeps missing retained entity artwork neutral and preserves selection', () => {
  vi.mocked(gouacheEntity).mockReturnValueOnce(false)
  const original = createLevelV2(), spawn = entity('playerSpawn'), level = { ...original, assetPackId: 'glowworm-gouache-v1' as const, entities: [spawn] }, c = context()
  renderMap(c, size, view, level, { ...overlay, selectedIds: [spawn.id] })
  expect(c.fillText).toHaveBeenCalledWith(`Artwork unavailable: ${COMPONENTS.playerSpawn.label}`, 132, 132, 24)
  expect(c.strokeRect).toHaveBeenCalledWith(126, 126, 36, 36)
})


it.each((Object.keys(LEVEL_THEMES) as LevelThemeId[]).flatMap(scene => ['ferryPlatform', 'tiltElevator'].map(kind => [scene, kind] as const)))('keeps %s / %s endpoint artwork visible beyond an offscreen authored start without a duplicate generic track', (scene, kind) => {
  const c = context(), original = createLevelV2(), e: LevelEntity = { ...entity(kind as ComponentKind), x: kind === 'ferryPlatform' ? 70 : 4, y: kind === 'ferryPlatform' ? 8 : 70, width: 3, height: 1,
    track: kind === 'ferryPlatform' ? [{ x: 70, y: 8 }, { x: 4, y: 8 }] : [{ x: 4, y: 70 }, { x: 4, y: 8 }] }
  const level = { ...original, themeId: scene, assetPackId: LEVEL_THEMES[scene].assetPackId, dimensions: { width: 80, height: 80, tileSize: 32 as const }, terrain: Array(80 * 80).fill('empty' as const), entities: [e] }
  const before = JSON.stringify(level)
  renderMap(c, size, view, level, overlay)
  const sprite = level.assetPackId === 'glowworm-gouache-v1' ? gouacheSprite : level.assetPackId === 'alpine-gouache-v1' ? alpineSprite : roundSprite
  const roles = vi.mocked(sprite).mock.calls.map(([, role]) => role)
  expect(roles.filter(role => role.endsWith(kind === 'ferryPlatform' ? 'shared-ferry-dock' : 'shared-rail-fitting'))).toHaveLength(2)
  expect(roles.some(role => role.endsWith(kind === 'ferryPlatform' ? 'shared-ferry-middle' : 'shared-deck'))).toBe(false)
  expect(c.setLineDash).not.toHaveBeenCalledWith([3, 5])
  expect(c.fillText).not.toHaveBeenCalled()
  expect(JSON.stringify(level)).toBe(before)
})

it.each(Object.keys(LEVEL_THEMES) as LevelThemeId[])('keeps %s slide selection and invalid preview as clipped reach traces without gold activation paint', scene => {
  const c = context(), original = createLevelV2(), e = { ...entity('slideZone'), width: 2, height: 1, activation: { x: 4, y: 4, width: 2, height: 1 } }, ghost = { ...e, id: 'ghost', x: 10, activation: { x: 10, y: 4, width: 2, height: 1 } }
  const level = { ...original, themeId: scene, assetPackId: LEVEL_THEMES[scene].assetPackId, entities: [e] }, before = JSON.stringify(level)
  renderMap(c, size, view, level, { ...overlay, selectedIds: [e.id], activation: true, placement: { entity: ghost, valid: false } })
  expect(c.strokeRect).toHaveBeenCalledWith(128.5, 128.5, 63, 31)
  expect(c.strokeRect).toHaveBeenCalledWith(320.5, 128.5, 63, 31)
  expect(c.fillRect).not.toHaveBeenCalledWith(128, 128, 64, 32)
  expect(c.fillRect).not.toHaveBeenCalledWith(320, 128, 64, 32)
  expect(c.quadraticCurveTo).toHaveBeenCalled()
  expect(JSON.stringify(level)).toBe(before)
})
