import { beforeEach, describe, expect, it, vi } from 'vitest'
import { COMPONENTS, componentDefaults, createLevelV2, type ComponentKind, type LevelEntity } from '@journalocracy/contracts'
import { gouacheEntity, gouacheSprite } from '../../art/gouache-pack'
import { drawGouacheTerrain } from '../../art/gouache-terrain'
import { drawPaperPlatform, drawPaperSprite } from '../../art/paper-atlas'
import { paperPack } from '../../art/paper-pack.generated'
import { PAPER, renderPaperMap } from './paper-renderer'

vi.mock('../../art/gouache-pack', () => ({ gouacheEntity: vi.fn(() => true), gouacheSprite: vi.fn(() => true) }))
vi.mock('../../art/gouache-terrain', () => ({ drawGouacheTerrain: vi.fn() }))
vi.mock('../../art/paper-atlas', () => ({
  drawPaperSprite: vi.fn(), drawPaperPlatform: vi.fn(), drawPaperSpike: vi.fn(),
  ledgeArtMask: () => 0, solidArtMask: () => 0, spikeHasSolidBacking: () => false,
}))

function item(kind: ComponentKind, x: number, y: number): LevelEntity {
  const def = COMPONENTS[kind]
  return { id: kind, kind, x, y, width: def.width[2], height: def.height[2], definitionVersion: def.version,
    rotation: 0, parameters: componentDefaults(kind), binding: null, activation: null, track: [] }
}
function canvas() {
  const methods = new Map<PropertyKey, unknown>([['createRadialGradient', vi.fn(() => ({ addColorStop: vi.fn() }))]])
  return new Proxy({}, {
    get: (_, key) => { if (!methods.has(key)) methods.set(key, vi.fn()); return methods.get(key) },
    set: (_, key, value) => { methods.set(key, value); return true },
  }) as CanvasRenderingContext2D
}
const overlay = { selectedIds: [], grid: false, back: false, front: false, links: false }
const size = { width: 1024, height: 576 }, view = { x: 0, y: 0, scale: 1 }
beforeEach(() => { vi.clearAllMocks(); vi.mocked(gouacheEntity).mockReturnValue(true) })

describe('theme artwork with workshop placement previews', () => {
  it.each([true, false])('draws connection targets and a pending link independently of saved-link visibility, valid=%s', valid => {
    const ctx = canvas(), source = item('resonanceSwitch', 3, 6), chosen = { ...item('gate', 18, 6), id: 'chosen' }, other = { ...item('gate', 24, 6), id: 'other' }
    const level = { ...createLevelV2(), entities: [source, chosen, other], links: [] }, before = JSON.stringify(level)
    const rectangles: { colour: unknown; bounds: number[] }[] = []
    vi.mocked(ctx.strokeRect).mockImplementation((...bounds) => { rectangles.push({ colour: ctx.strokeStyle, bounds }) })
    renderPaperMap(ctx, size, view, level, { ...overlay, connection: { sourceId: source.id, targetIds: [chosen.id, other.id], targetId: chosen.id, valid } })
    expect(rectangles).toContainEqual({ colour: PAPER.paper, bounds: [573, 189, 38, 102] })
    expect(rectangles).toContainEqual({ colour: valid ? PAPER.moss : PAPER.danger, bounds: [573, 189, 38, 102] })
    expect(rectangles).toContainEqual({ colour: PAPER.moss, bounds: [765, 189, 38, 102] })
    expect(ctx.bezierCurveTo).toHaveBeenCalledWith(112, 158, 592, 190, 592, 240)
    expect(ctx.setLineDash).toHaveBeenCalledWith([6, 4])
    expect(JSON.stringify(level)).toBe(before)
  })
  it.each(['paper-theatre-v1', 'pixel-ruins-v1', 'glowworm-gouache-v1'] as const)('draws the five confirmed material marks in %s for selected entities, movement and invalid previews', assetPackId => {
    vi.mocked(gouacheEntity).mockReturnValue(false)
    const ctx = canvas(), kinds = ['rockfall', 'blizzard', 'climbWall', 'piton', 'fallZone'] as const
    vi.mocked(drawPaperSprite).mockImplementation((_, id) => { if (kinds.some(kind => id === `sign-${kind}`)) throw new Error(`Missing ${id}`) })
    for (const kind of kinds) {
      const placed = { ...item(kind, 1, 1), height: COMPONENTS[kind].height[0] }, ghost = item(kind, 31, 17)
      expect(() => renderPaperMap(ctx, size, view, { ...createLevelV2(), assetPackId, entities: [placed] }, {
        ...overlay, selectedIds: [placed.id], move: { ids: [placed.id], dx: 1, dy: 1 }, placement: { entity: ghost, valid: false },
      })).not.toThrow()
    }
    expect(vi.mocked(drawPaperSprite).mock.calls.some(([, id]) => kinds.some(kind => id === `sign-${kind}`))).toBe(false)
    expect(ctx.scale).toHaveBeenCalledWith(1, 1)
    expect(ctx.strokeRect).toHaveBeenCalledWith(31 * 32, 17 * 32, COMPONENTS.fallZone.width[2] * 32, COMPONENTS.fallZone.height[2] * 32)
    vi.mocked(drawPaperSprite).mockReset()
  })

  it('draws an avalanche placement with its native hazard art without requesting an absent sprite', () => {
    vi.mocked(drawPaperSprite).mockImplementation((_, id) => { if (id === 'sign-avalanche') throw new Error('Unknown Paper Theatre sprite: sign-avalanche') })
    expect(() => renderPaperMap(canvas(), size, view, createLevelV2(), { ...overlay, placement: { entity: item('avalanche', 1, 1), valid: false } })).not.toThrow()
    expect(vi.mocked(drawPaperSprite).mock.calls.some(([, id]) => id === 'sign-avalanche')).toBe(false)
    vi.mocked(drawPaperSprite).mockReset()
  })
  it.each([['glowworm-cave',false,'cave-background','limestone'],['glowworm-outdoor',true,'pasture-background','pasture']] as const)('uses explicit %s even when headlamp presence disagrees', (themeId,lamp,background,material) => {
    const level={...createLevelV2(),assetPackId:'glowworm-gouache-v1' as const,themeId,entities:lamp?[item('headlamp',0,0)]:[]}
    renderPaperMap(canvas(),size,view,level,overlay)
    expect(gouacheSprite).toHaveBeenCalledWith(expect.anything(),background,0,0,1024,576)
    expect(drawGouacheTerrain).toHaveBeenCalledWith(expect.anything(),level,material,expect.anything())
  })
  it.each([[false,'pasture-background','pasture'],[true,'cave-background','limestone']] as const)('infers the scene for a legacy map without an explicit theme when headlamp=%s', (hasHeadlamp,background,material) => {
    const level={...createLevelV2(),assetPackId:'glowworm-gouache-v1' as const,entities:hasHeadlamp?[item('headlamp',0,0)]:[]}
    renderPaperMap(canvas(),size,view,level,overlay)
    expect(gouacheSprite).toHaveBeenCalledWith(expect.anything(),background,0,0,1024,576)
    expect(drawGouacheTerrain).toHaveBeenCalledWith(expect.anything(),level,material,expect.anything())
  })
  it.each(['paper-theatre-v1', 'pixel-ruins-v1'] as const)('renders Flame vent body and resized/moved previews without a missing sign in %s', assetPackId => {
    const ctx = canvas(), placed = item('flameVent', 4, 8), moved = { ...placed, x: 8, width: 2, height: 4 }, ghost = { ...placed, id: 'new-flame', x: 12 }
    renderPaperMap(ctx, size, view, { ...createLevelV2(), assetPackId, entities: [placed] }, { ...overlay, move: { ids: [placed.id], dx: 0, dy: 0, entities: [moved], valid: true }, placement: { entity: ghost, valid: true } })
    expect(ctx.strokeRect).toHaveBeenCalledWith(131, 256, 26, 96)
    expect(ctx.strokeRect).toHaveBeenCalledWith(259, 256, 58, 128)
    expect(ctx.strokeRect).toHaveBeenCalledWith(387, 256, 26, 96)
    expect(vi.mocked(drawPaperSprite).mock.calls.every(([, id]) => !!paperPack.sprites[id])).toBe(true)
    expect(vi.mocked(drawPaperSprite).mock.calls.some(([, id]) => id === 'sign-flameVent')).toBe(false)
  })
  it.each(['paper-theatre-v1', 'pixel-ruins-v1'] as const)('shares native light materials across placed, moved and placement previews in %s', assetPackId => {
    const original = createLevelV2()
    for (const kind of ['stabilityBridge', 'prismBridge', 'lightSwarm'] as const) {
      const ctx = canvas(), placed = item(kind, 4, 8), moved = { ...placed, x: 12 }, ghost = { ...placed, id: 'new-light', x: 20 }
      const level = { ...original, assetPackId, terrain: original.terrain.map(() => 'empty' as const), entities: [placed] }
      const before = JSON.stringify(level)
      renderPaperMap(ctx, size, view, level, { ...overlay,
        move: { ids: [placed.id], dx: 8, dy: 0, entities: [moved], valid: true }, placement: { entity: ghost, valid: false },
      })
      for (const x of [128, 384, 640]) {
        if (kind === 'prismBridge') expect(ctx.arc).toHaveBeenCalledWith(x - 22, 290, 13, 0, Math.PI * 2)
        else if (kind === 'lightSwarm') expect(ctx.createRadialGradient).toHaveBeenCalledWith(x + 16, 272, 0, x + 16, 272, 50)
        else expect(ctx.moveTo).toHaveBeenCalledWith(x, 256)
      }
      expect(ctx.fillText).not.toHaveBeenCalled()
      expect(JSON.stringify(level)).toBe(before)
    }
    expect(gouacheEntity).not.toHaveBeenCalled()
    expect(gouacheSprite).not.toHaveBeenCalled()
    expect(drawPaperPlatform).not.toHaveBeenCalled()
  })

  it('keeps the prism bank device visible when its authored gap begins beyond the viewport', () => {
    const ctx = canvas(), prism = item('prismBridge', 8, 4)
    renderPaperMap(ctx, { width: 224, height: 256 }, view, { ...createLevelV2(), entities: [prism] }, overlay)
    expect(ctx.arc).toHaveBeenCalledWith(234, 162, 13, 0, Math.PI * 2)
  })

  it.each(['paper-theatre-v1', 'pixel-ruins-v1'] as const)('renders journey materials in %s through the same native path for placement and movement', assetPackId => {
    const original = createLevelV2()
    for (const kind of ['slideZone', 'fixedLamp', 'climbWall'] as const) {
      const ctx = canvas(), placed = item(kind, 2, 4), moved = { ...placed, x: 8 }, ghost = { ...placed, id: 'new-material', x: 16 }
      const level = { ...original, assetPackId, terrain: original.terrain.map(() => 'empty' as const), entities: [placed] }
      const before = JSON.stringify(level)
      renderPaperMap(ctx, size, view, level, { ...overlay,
        move: { ids: [placed.id], dx: 6, dy: 0, entities: [moved], valid: true }, placement: { entity: ghost, valid: false },
      })
      if (kind === 'fixedLamp') {
        for (const x of [80, 272, 528]) expect(ctx.createRadialGradient).toHaveBeenCalledWith(x, 116, 0, x, 116, 240)
        expect(vi.mocked(ctx.setLineDash).mock.calls.filter(([dash]) => Array.from(dash).join(',') === '3,7')).toHaveLength(2)
      } else if (kind === 'slideZone') {
        for (const x of [64, 256, 512]) {
          expect(ctx.strokeRect).toHaveBeenCalledWith(x + .5, 128.5, placed.width * 32 - 1, placed.height * 32 - 1)
          expect(ctx.fillRect).not.toHaveBeenCalledWith(x, 128, placed.width * 32, placed.height * 32)
        }
        expect(ctx.quadraticCurveTo).toHaveBeenCalled()
      } else for (const x of [64, 256, 512]) expect(ctx.fillRect).toHaveBeenCalledWith(x, 128, placed.width * 32, placed.height * 32)
      expect(ctx.fillText).not.toHaveBeenCalled()
      expect(JSON.stringify(level)).toBe(before)
    }
    expect(gouacheEntity).not.toHaveBeenCalled()
    expect(gouacheSprite).not.toHaveBeenCalled()
    expect(vi.mocked(drawPaperSprite).mock.calls.every(([, id]) => !!paperPack.sprites[id])).toBe(true)
  })

  it('shows the light from an offscreen lamp anchor and updates selection reach for the authored radius', () => {
    const ctx = canvas(), lamp = { ...item('fixedLamp', 8, 4), parameters: { radius: 96 } }
    renderPaperMap(ctx, { width: 224, height: 256 }, view, { ...createLevelV2(), entities: [lamp] }, { ...overlay, selectedIds: [lamp.id] })
    expect(ctx.createRadialGradient).toHaveBeenCalledWith(272, 116, 0, 272, 116, 96)
    expect(ctx.arc).toHaveBeenCalledWith(272, 116, 96, 0, Math.PI * 2)
    expect(ctx.setLineDash).toHaveBeenCalledWith([3, 7])
  })

  it.each(['paper-theatre-v1', 'pixel-ruins-v1'] as const)('renders all six native hazards in %s without borrowed textures or missing signs', assetPackId => {
    for (const kind of ['crumblingLedge', 'lowArch', 'rockfall', 'avalanche', 'blizzard', 'fallZone'] as const) {
      const ctx = canvas(), hazard = item(kind, 4, kind === 'lowArch' ? 12 : 4)
      renderPaperMap(ctx, size, view, { ...createLevelV2(), assetPackId, entities: [hazard] }, overlay)
      expect(ctx.fillText).not.toHaveBeenCalled()
    }
    expect(gouacheEntity).not.toHaveBeenCalled()
    expect(gouacheSprite).not.toHaveBeenCalled()
    expect(vi.mocked(drawPaperSprite).mock.calls.every(([, id]) => !!paperPack.sprites[id])).toBe(true)
  })

  it('retains the native thin crumble shelf in placed, moved and placement previews', () => {
    const ctx = canvas(), placed = item('crumblingLedge', 4, 8), moved = { ...placed, x: 8 }, ghost = { ...placed, id: 'new-ledge', x: 12 }
    renderPaperMap(ctx, size, view, { ...createLevelV2(), entities: [placed] }, {
      ...overlay, move: { ids: [placed.id], dx: 4, dy: 0, entities: [moved], valid: true }, placement: { entity: ghost, valid: true },
    })
    for (const x of [128, 256, 384]) expect(ctx.fillRect).toHaveBeenCalledWith(x, 256, 96, 8)
    expect(gouacheEntity).not.toHaveBeenCalled()
    expect(gouacheSprite).not.toHaveBeenCalled()
  })

  it('shows the physical rock face when its authored anchor is below the viewport', () => {
    const ctx = canvas(), arch = item('lowArch', 8, 12)
    renderPaperMap(ctx, { width: 1024, height: 192 }, view, { ...createLevelV2(), assetPackId: 'glowworm-gouache-v1', entities: [arch] }, overlay)
    // Literal runtime geometry: root=4 cells, height=9.375 cells, first depth=.18.
    expect(ctx.rect).toHaveBeenCalledWith(256, 0, expect.closeTo(160 / 12), 182)
    expect(vi.mocked(gouacheSprite).mock.calls.filter(([, name]) => name === 'cave-fill').map(([, , ...bounds]) => bounds)).toEqual([[256, 0, 160, 428]])
    expect(vi.mocked(gouacheEntity).mock.calls.some(([, entity]) => entity.kind === 'lowArch')).toBe(false)
  })

  it('keeps the ceiling-root silhouette in placed, moved and new rock previews', () => {
    const ctx = canvas(), arch = item('lowArch', 8, 12), moved = { ...arch, x: 10 }, ghost = { ...arch, id: 'new-rock', x: 16 }
    renderPaperMap(ctx, size, view, { ...createLevelV2(), assetPackId: 'glowworm-gouache-v1', entities: [arch] }, {
      ...overlay, move: { ids: [arch.id], dx: 2, dy: 0, entities: [moved], valid: true }, placement: { entity: ghost, valid: true },
    })
    expect(vi.mocked(gouacheSprite).mock.calls.filter(([, name]) => name === 'cave-fill').map(([, , x, y, w, h]) => [x, y, w, h])).toEqual([
      [256, 0, 160, 428], [320, 0, 160, 428], [512, 0, 160, 428],
    ])
  })

  it('shows a solid rock silhouette before its texture is available', () => {
    const ctx = canvas()
    renderPaperMap(ctx, size, view, { ...createLevelV2(), entities: [item('lowArch', 8, 12)] }, overlay)
    expect(ctx.fillRect).toHaveBeenCalledWith(256, 0, 160, 428)
    expect(ctx.lineTo).toHaveBeenCalledWith(256, 182)
  })

  it.each(['move', 'placement'] as const)('marks the visible rock silhouette red for an invalid %s with an offscreen anchor', preview => {
    const ctx = canvas(), colours: unknown[] = [], arch = item('lowArch', 8, 12)
    vi.mocked(ctx.stroke).mockImplementation(() => { colours.push(ctx.strokeStyle) })
    renderPaperMap(ctx, { width: 1024, height: 192 }, view, { ...createLevelV2(), entities: preview === 'move' ? [arch] : [] }, {
      ...overlay, ...(preview === 'move' ? { move: { ids: [arch.id], dx: 1, dy: 0, valid: false } } : { placement: { entity: arch, valid: false } }),
    })
    expect(colours).toContain(PAPER.danger)
  })

  it('draws a moved spike at its resolved attachment instead of the raw pointer offset', () => {
    const placed = item('spikeLeft', 9, 8), resolved = { ...placed, x: 9, y: 7 }, ctx = canvas()
    renderPaperMap(ctx, size, view, { ...createLevelV2(), assetPackId: 'glowworm-gouache-v1', entities: [placed] }, {
      ...overlay, move: { ids: [placed.id], dx: 1, dy: -1, entities: [resolved], valid: true },
    })
    expect(gouacheEntity).not.toHaveBeenCalled()
    expect(vi.mocked(gouacheSprite).mock.calls.filter(([, role]) => role === 'shared-spike')).toHaveLength(2)
    expect(ctx.translate).toHaveBeenCalledWith(9 * 32 + 16, 8 * 32 + 16)
    expect(ctx.translate).toHaveBeenCalledWith(9 * 32 + 16, 7 * 32 + 16)
    expect(ctx.strokeRect).toHaveBeenCalledWith(9 * 32, 7 * 32, 32, 32)
  })

  it.each(['playerSpawn', 'foldingBridge', 'checkpoint'] as const)('keeps %s artwork consistent when placed, moved and previewed', kind => {
    const placed = item(kind, 2, 8), ghost = item(kind, 12, 8), ctx = canvas()
    renderPaperMap(ctx, size, view, { ...createLevelV2(), assetPackId: 'glowworm-gouache-v1', entities: [placed] }, {
      ...overlay, move: { ids: [placed.id], dx: 3, dy: -1 }, placement: { entity: ghost, valid: true },
    })
    expect(vi.mocked(gouacheEntity).mock.calls.map(([, entity]) => [entity.kind, entity.x, entity.y])).toEqual([
      [kind, 2, 8], [kind, 5, 7], [kind, 12, 8],
    ])
    expect(drawPaperSprite).not.toHaveBeenCalled()
    expect(ctx.strokeRect).toHaveBeenCalledWith(ghost.x * 32, ghost.y * 32, ghost.width * 32, ghost.height * 32)
  })

  it('keeps ordinary paper previews and full travelling activation geometry', () => {
    const ctx = canvas(), ghost = { ...item('ferryPlatform', 4, 8), definitionVersion: 1 as const, activation: { x: 4, y: 6, width: 3, height: 2 }, track: [{ x: 4, y: 8 }, { x: 10, y: 8 }] }
    renderPaperMap(ctx, size, view, { ...createLevelV2(), entities: [] }, { ...overlay, placement: { entity: ghost, valid: false } })
    expect(gouacheEntity).not.toHaveBeenCalled()
    expect(drawGouacheTerrain).not.toHaveBeenCalled()
    expect(ctx.strokeRect).toHaveBeenCalledWith(4 * 32, 6 * 32, 3 * 32, 2 * 32)
    expect(ctx.strokeRect).toHaveBeenCalledWith(10 * 32, 6 * 32, 3 * 32, 2 * 32)
    expect(ctx.strokeRect).toHaveBeenCalledWith(ghost.x * 32, ghost.y * 32, ghost.width * 32, ghost.height * 32)
  })

  it.each([false, true])('draws each slope once using terrain surfaces, including cave=%s ghosts', cave => {
    const placed = item('slope', 2, 8), ghost = { ...item('slope', 14, 7), parameters: { risesRight: false } }
    const level = { ...createLevelV2(), assetPackId: 'glowworm-gouache-v1' as const, entities: [placed, ...(cave ? [item('headlamp', 0, 0)] : [])] }
    renderPaperMap(canvas(), size, view, level, { ...overlay, placement: { entity: ghost, valid: true } })
    const calls = vi.mocked(drawGouacheTerrain).mock.calls
    expect(calls).toHaveLength(2)
    expect(calls[0][1]).toBe(level)
    expect(calls[1][1].entities).toEqual([ghost])
    expect(calls[1][1].terrain.every(cell => cell === 'empty')).toBe(true)
    expect(calls[1][2]).toBe(cave ? 'limestone' : 'pasture')
    expect(vi.mocked(gouacheEntity).mock.calls.some(([, entity]) => entity.kind === 'slope')).toBe(false)
  })

  it('uses paper terrain for placed slopes, selection moves and placement ghosts in both directions', () => {
    const ctx = canvas(), placed = { ...item('slope', 2, 8), width: 4, height: 2, parameters: { risesRight: true } }
    const moved = { ...placed, x: 8 }, ghost = { ...placed, id: 'new-slope', x: 14, parameters: { risesRight: false } }
    renderPaperMap(ctx, size, view, { ...createLevelV2(), entities: [placed] }, {
      ...overlay, selectedIds: [placed.id], move: { ids: [placed.id], dx: 6, dy: 0, entities: [moved], valid: true }, placement: { entity: ghost, valid: true },
    })
    expect(ctx.moveTo).toHaveBeenCalledWith(64, 320)
    expect(ctx.moveTo).toHaveBeenCalledWith(256, 320)
    expect(ctx.moveTo).toHaveBeenCalledWith(448, 256)
    expect(ctx.transform).toHaveBeenCalledWith(1, -.5, 0, 1, 64, 320)
    expect(ctx.transform).toHaveBeenCalledWith(1, -.5, 0, 1, 256, 320)
    expect(ctx.transform).toHaveBeenCalledWith(1, .5, 0, 1, 448, 256)
    expect(gouacheEntity).not.toHaveBeenCalled()
    expect(drawGouacheTerrain).not.toHaveBeenCalled()
    expect(ctx.strokeRect).toHaveBeenCalledWith(62, 254, 132, 68)
  })

  it.each([false, true])('matches moved and committed slope edge masks without backing from its old position, risesRight=%s', risesRight => {
    const placed = { ...item('slope', 4, 2), width: 4, height: 4, parameters: { risesRight } }, ghost = { ...placed, y: 3 }
    const original = createLevelV2(), level = { ...original, terrain: original.terrain.map(() => 'empty' as const), entities: [placed] }
    const before = JSON.stringify(level), edgeX = risesRight ? 7 : 4
    const edgeMask = () => vi.mocked(drawPaperSprite).mock.calls.filter(([, id, x, y]) => id.startsWith('solid-') && x === edgeX * 32 && y === 4 * 32).at(-1)?.[1]
    renderPaperMap(canvas(), size, view, level, { ...overlay, move: { ids: [placed.id], dx: 0, dy: 1, entities: [ghost], valid: true } })
    const previewMask = edgeMask()
    expect(previewMask).toBe(risesRight ? 'solid-13' : 'solid-7')
    expect(JSON.stringify(level)).toBe(before)
    vi.mocked(drawPaperSprite).mockClear()
    renderPaperMap(canvas(), size, view, { ...level, entities: [ghost] }, overlay)
    expect(edgeMask()).toBe(previewMask)
  })

  it('matches committed joins when both connected slopes move together', () => {
    const left = { ...item('slope', 4, 2), id: 'left', width: 4, height: 4, parameters: { risesRight: true } }
    const right = { ...left, id: 'right', x: 8, parameters: { risesRight: false } }
    const ghosts = [left, right].map(entity => ({ ...entity, x: entity.x + 6, y: entity.y + 1 }))
    const original = createLevelV2(), level = { ...original, terrain: original.terrain.map(() => 'empty' as const), entities: [left, right] }
    const masks = () => [13, 14].map(edgeX => vi.mocked(drawPaperSprite).mock.calls.filter(([, id, x, y]) => id.startsWith('solid-') && x === edgeX * 32 && y === 4 * 32).at(-1)?.[1])
    renderPaperMap(canvas(), size, view, level, { ...overlay, move: { ids: [left.id, right.id], dx: 6, dy: 1, entities: ghosts, valid: true } })
    const previewMasks = masks()
    expect(previewMasks).toEqual(['solid-15', 'solid-15'])
    vi.mocked(drawPaperSprite).mockClear()
    renderPaperMap(canvas(), size, view, { ...level, entities: ghosts }, overlay)
    expect(masks()).toEqual(previewMasks)
  })

  it('keeps legitimate slope backing in a new placement preview', () => {
    const existing = { ...item('slope', 8, 3), id: 'existing', width: 4, height: 4, parameters: { risesRight: false } }
    const ghost = { ...existing, id: 'new-slope', x: 4, parameters: { risesRight: true } }
    const original = createLevelV2(), level = { ...original, terrain: original.terrain.map(() => 'empty' as const), entities: [existing] }
    renderPaperMap(canvas(), size, view, level, { ...overlay, placement: { entity: ghost, valid: true } })
    expect(drawPaperSprite).toHaveBeenCalledWith(expect.anything(), 'solid-15', 7 * 32, 4 * 32)
  })
})
