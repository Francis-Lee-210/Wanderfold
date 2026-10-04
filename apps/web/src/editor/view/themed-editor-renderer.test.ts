import { beforeEach, expect, it, vi } from 'vitest'
import { COMPONENTS, LEVEL_THEMES, SHARED_THEME_COMPONENTS, UNIVERSAL_TRAVERSAL_COMPONENTS, componentDefaults, createLevelV2 } from '@journalocracy/contracts'
import type { LevelDocumentV2, LevelEntity, LevelThemeId } from '@journalocracy/contracts'
import { alpineEntity, alpineSprite } from '../../art/alpine-pack'
import { gouacheEntity, gouacheSprite } from '../../art/gouache-pack'
import { roundEntity, roundSprite } from '../../art/round-door-pack'
import { drawPaperSprite } from '../../art/paper-atlas'
import { renderPaperMap } from './paper-renderer'

vi.mock('../../art/alpine-pack', () => ({ alpineSprite: vi.fn(() => true), alpineGateOpening: () => undefined, alpineEntity: vi.fn(() => false), drawAlpineTerrain: vi.fn() }))
vi.mock('../../art/gouache-pack', () => ({ gouacheSprite: vi.fn(() => true), gouacheGateOpening: () => undefined, gouacheEntity: vi.fn(() => false) }))
vi.mock('../../art/round-door-pack', () => ({ roundSprite: vi.fn(() => true), roundEntity: vi.fn(() => false), roundTerrain: vi.fn() }))
vi.mock('../../art/gouache-terrain', () => ({ drawGouacheTerrain: vi.fn() }))
vi.mock('../../art/alpine-modules', () => ({ drawAlpineModules: vi.fn() }))
vi.mock('../../art/paper-atlas', () => ({ drawPaperSprite: vi.fn(), spikeHasSolidBacking: () => false }))
beforeEach(() => vi.clearAllMocks())

function context() {
  const values = new Map<PropertyKey, unknown>([['globalAlpha', 1]])
  return new Proxy({}, { get: (_, key) => { if (!values.has(key)) values.set(key, vi.fn()); return values.get(key) }, set: (_, key, value) => { values.set(key, value); return true } }) as CanvasRenderingContext2D
}
it.each((Object.keys(LEVEL_THEMES) as LevelThemeId[]).flatMap(scene => [...new Set([...SHARED_THEME_COMPONENTS, ...UNIVERSAL_TRAVERSAL_COMPONENTS, 'ferryPlatform' as const])].map(kind => [scene, kind] as const)))('shares %s / %s theme art across selected, moved and invalid placement previews', (scene, kind) => {
  const c = COMPONENTS[kind], e: LevelEntity = { id: kind, kind, definitionVersion: c.version, x: 3, y: 5, width: c.width[2], height: c.height[2], rotation: 0,
    parameters: componentDefaults(kind), binding: null, activation: null, track: kind === 'railPlatform' || kind === 'ferryPlatform' ? [{ x: 3, y: 5 }, { x: 14, y: 5 }] : kind === 'tiltElevator' ? [{ x: 3, y: 5 }, { x: 3, y: 14 }] : [] }
  const original = createLevelV2(), d: LevelDocumentV2 = { ...original, themeId: scene, assetPackId: LEVEL_THEMES[scene].assetPackId, terrain: original.terrain.map(() => 'empty'), entities: [e] }
  const moved = { ...e, x: 10, y: 7 }, ghost = { ...e, id: 'ghost', x: 20, y: 10 }, ctx = context(), before = JSON.stringify(d)
  renderPaperMap(ctx, { width: 1024, height: 576 }, { x: 0, y: 0, scale: 1 }, d, {
    selectedIds: [e.id], grid: false, back: false, front: false, links: false,
    move: { ids: [e.id], dx: 7, dy: 2, entities: [moved], valid: true }, placement: { entity: ghost, valid: false },
  })
  expect(gouacheEntity).not.toHaveBeenCalled(); expect(alpineEntity).not.toHaveBeenCalled(); expect(roundEntity).not.toHaveBeenCalled()
  expect(drawPaperSprite).not.toHaveBeenCalled()
  const sprite = d.assetPackId === 'glowworm-gouache-v1' ? gouacheSprite : d.assetPackId === 'alpine-gouache-v1' ? alpineSprite : roundSprite
  if (kind === 'windField') expect(ctx.quadraticCurveTo).toHaveBeenCalled()
  else if (kind === 'slideZone' || kind === 'fallZone') { expect(ctx.stroke).toHaveBeenCalled(); expect(vi.mocked(sprite).mock.calls.some(([, id]) => id.includes('shared-'))).toBe(false) }
  else {
    const role = kind === 'ferryPlatform' ? 'shared-ferry-middle' : kind === 'gate' ? 'gate-leaf' : kind === 'railPlatform' || kind === 'tiltElevator' || kind === 'stabilityBridge' ? 'shared-deck' : kind === 'resonanceSwitch' ? 'shared-resonance' : kind === 'compassBridge' ? 'shared-compass-ring' : kind.startsWith('spike') ? 'shared-spike' : kind === 'flameVent' ? 'shared-vent' : 'shared-rhythm'
    expect(vi.mocked(sprite).mock.calls.filter(([, id]) => id.endsWith(role))).toHaveLength(3)
  }
  expect(ctx.strokeRect).toHaveBeenCalledWith(20 * 32 - 2, 10 * 32 - 2, e.width * 32 + 4, e.height * 32 + 4)
  expect(JSON.stringify(d)).toBe(before)
})
