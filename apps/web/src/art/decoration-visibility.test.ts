import { beforeEach, describe, expect, it, vi } from 'vitest'
import { COMPONENTS, componentDefaults, createLevelV2, type ComponentKind, type LevelDocumentV2, type LevelEntity } from '@journalocracy/contracts'
import { drawPaperSprite } from './paper-atlas'
import { DecorationVisibility } from './decoration-visibility'
import { renderPaperMap } from '../editor/view/paper-renderer'
import { renderDesktopPlaytest } from '../desktop-playtest/renderer'
import type { DesktopState } from '../desktop-playtest/types'

vi.mock('./paper-atlas', () => ({
  drawPaperSprite: vi.fn(), drawPaperPlatform: vi.fn(), drawPaperSpike: vi.fn(),
  ledgeArtMask: () => 0, solidArtMask: () => 0, spikeHasSolidBacking: () => false,
}))

function entity(kind: ComponentKind, x: number, y: number, overrides: Partial<LevelEntity> = {}): LevelEntity {
  return {
    id: kind, kind, definitionVersion: COMPONENTS[kind].version, rotation: 0, x, y,
    width: COMPONENTS[kind].width[2], height: COMPONENTS[kind].height[2],
    parameters: componentDefaults(kind), binding: null, activation: null, track: [], ...overrides,
  }
}

function garden(): LevelDocumentV2 {
  const base = createLevelV2()
  const width = base.dimensions.width, cells = width * base.dimensions.height
  const terrain = Array<LevelDocumentV2['terrain'][number]>(cells).fill('empty')
  for (let x = 0; x < width; x++) terrain[10 * width + x] = 'solid'
  const back = Array<LevelDocumentV2['decorations']['back'][number]>(cells).fill('none')
  const front = [...back]
  back[5 * width + 5] = 'fan' // Unsupported old decorative coordinate.
  back[9 * width + 6] = 'grass' // Grounded, clear garden cell.
  back[9 * width + 9] = 'fan' // Beside a rest lantern.
  back[9 * width + 16] = 'fan' // Beside the marked shore.
  front[9 * width + 21] = 'grass' // Beside the mechanism itself.
  front[9 * width + 28] = 'grass' // Beside the exit artwork.
  back[5 * width + 7] = 'cloud' // Floating non-plant decoration is intentional.
  return {
    ...base, terrain, decorations: { back, front },
    entities: [entity('playerSpawn', 2, 9), entity('goal', 29, 9), entity('checkpoint', 10, 9),
      entity('resonanceSwitch', 22, 9, { activation: { x: 17, y: 8, width: 3, height: 2 } })],
  }
}

function canvas() {
  return new Proxy({}, { get: (target, key) => Reflect.get(target, key) ?? vi.fn(), set: (target, key, value) => Reflect.set(target, key, value) }) as CanvasRenderingContext2D
}

function plants() {
  return vi.mocked(drawPaperSprite).mock.calls.filter(call => call[1] === 'grass' || call[1] === 'fan').map(call => call.slice(1, 4))
}

beforeEach(() => vi.clearAllMocks())

describe('grounded readable paper decorations', () => {
  it('allows an exposed one-way ledge but rejects plants inside terrain or beyond the bottom', () => {
    const base = garden(), terrain = [...base.terrain], width = base.dimensions.width
    terrain[10 * width + 6] = 'oneWay'
    terrain[9 * width + 7] = 'solid'
    const policy = new DecorationVisibility({ ...base, terrain })
    expect(policy.hiddenReason('grass', 9 * width + 6)).toBeNull()
    expect(policy.hiddenReason('fan', 9 * width + 7)).toBe('needs-ground')
    expect(policy.hiddenReason('grass', terrain.length - 1)).toBe('needs-ground')
    for (const kind of ['cloud', 'gear', 'star'] as const) expect(policy.hiddenReason(kind, 5 * width + 5)).toBeNull()
  })

  it('keeps the entire vehicle route and travelling activation mark clear', () => {
    const base = garden(), width = base.dimensions.width, terrain = [...base.terrain]
    terrain[8 * width + 12] = 'solid'
    const document = { ...base, terrain, entities: [entity('ferryPlatform', 4, 10, {
      activation: { x: 4, y: 8, width: 4, height: 2 }, track: [{ x: 4, y: 10 }, { x: 14, y: 10 }],
    })] }
    const policy = new DecorationVisibility(document)
    expect(policy.hiddenReason('fan', 9 * width + 12)).toBe('keep-clear')
    expect(policy.hiddenReason('grass', 7 * width + 12)).toBe('keep-clear')
    expect(policy.hiddenReason('grass', 9 * width + 21)).toBeNull()
  })

  it('reserves the raised fold and full exit silhouette, including outside their collision cells', () => {
    const base = garden(), width = base.dimensions.width, terrain = [...base.terrain]
    terrain[7 * width + 22] = 'solid'
    terrain[9 * width + 29] = 'solid'
    const policy = new DecorationVisibility({ ...base, terrain, entities: [
      entity('foldingBridge', 20, 10, { width: 4 }), entity('goal', 29, 10),
    ] })
    expect(policy.hiddenReason('fan', 6 * width + 22)).toBe('keep-clear')
    expect(policy.hiddenReason('grass', 8 * width + 29)).toBe('keep-clear')
  })

  it('uses grounded, clear plants in the author canvas while retaining source cells', () => {
    const document = garden(), before = JSON.stringify(document)
    renderPaperMap(canvas(), { width: 1024, height: 576 }, { x: 0, y: 0, scale: 1 }, document,
      { selectedIds: [], grid: true, back: true, front: true, links: false })
    expect(plants()).toEqual([['grass', 192, 288]])
    expect(drawPaperSprite).toHaveBeenCalledWith(expect.anything(), 'cloud', 224, 160, 32, 32)
    expect(JSON.stringify(document)).toBe(before)
  })

  it('applies the same rule in running desktop play', () => {
    const state: DesktopState = {
      phase: 'playing', paused: false, tick: 0, fixedStep: 1 / 120, elapsedSeconds: 0, attempts: 1, deaths: 0,
      player: { x: 512, y: 288, velocityX: 0, velocityY: 0, grounded: true }, checkpoints: [], mechanisms: [],
      nearbyStations: [], riddenTransport: null, station: null, inputs: [],
    }
    renderDesktopPlaytest(canvas(), { width: 1024, height: 576 }, garden(), state)
    expect(plants()).toEqual([['grass', 192, 288]])
  })
})
