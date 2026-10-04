import { beforeEach, expect, it, vi } from 'vitest'
import { componentDefaults, createLevelV2 } from '@journalocracy/contracts'
import { renderRoundDoorRuntime } from './round-door-renderer'
import { renderGouacheRuntime } from './gouache-renderer'
import { roundSprite } from '../art/round-door-pack'
import { gouacheSprite } from '../art/gouache-pack'
import type { DesktopState } from './types'

vi.mock('../art/round-door-pack', () => ({
  loadRoundDoorPack: async () => ({}), roundActor: vi.fn(), roundEntity: () => true,
  roundSprite: vi.fn(), roundTerrain: vi.fn(),
}))
vi.mock('./flame-renderer', () => ({ paintFlameVents: vi.fn() }))
vi.mock('../art/gouache-pack', () => ({ loadGouachePack: async () => ({}), gouacheSprite: vi.fn(), gouacheEntity: () => true }))
vi.mock('../art/gouache-terrain', () => ({ drawGouacheTerrain: vi.fn() }))

beforeEach(() => vi.clearAllMocks())
function context() {
  const methods = new Map<PropertyKey, unknown>()
  return new Proxy({}, {
    get: (_, key) => { if (!methods.has(key)) methods.set(key, vi.fn()); return methods.get(key) },
    set: (_, key, value) => { methods.set(key, value); return true },
  }) as CanvasRenderingContext2D
}
function runtimeState(): DesktopState {
  return {
    phase: 'playing', paused: false, tick: 0, fixedStep: 1 / 120, elapsedSeconds: 0,
    attempts: 1, deaths: 0, player: { x: 64, y: 512, velocityX: 0, velocityY: 0, grounded: true },
    checkpoints: [], mechanisms: [], nearbyStations: [], riddenTransport: null, station: null, inputs: [],
  }
}
it.each(['round-door', 'cave'] as const)('suppresses historical decoration art without rewriting stored arrays in ordinary %s play', theme => {
  const original = createLevelV2()
  const level = { ...original, decorations:{back:[...original.decorations.back],front:[...original.decorations.front]}, ...(theme==='round-door'?{assetPackId:'round-door-gouache-v1' as const,themeId:'round-door-pastoral' as const}:{assetPackId:'glowworm-gouache-v1' as const,themeId:'glowworm-outdoor' as const}) }
  level.decorations.back[12 * 32 + 8] = 'star'
  level.decorations.front[12 * 32 + 9] = 'cloud'
  level.decorations.front[30] = 'star' // outside the current camera
  level.decorations.front[11 * 32 + 10] = 'grass' // no ground below it
  const canvas = context(), state = runtimeState(), before = JSON.stringify(level)
  if(theme==='round-door')renderRoundDoorRuntime(canvas, { width: 800, height: 432 }, level, state, vi.fn())
  else renderGouacheRuntime(canvas,{width:800,height:432},level,state)
  const sprite = theme === 'round-door' ? roundSprite : gouacheSprite
  expect(vi.mocked(sprite).mock.calls.some(([, role]) => ['star', 'cloud', 'grass', 'gear', 'fan'].includes(role))).toBe(false)
  expect(JSON.stringify(level)).toBe(before)
})
it('draws the active physical rockfall body in ordinary Round Door play', () => {
  const original = createLevelV2()
  const level = { ...original, entities:[...original.entities], assetPackId: 'round-door-gouache-v1' as const, themeId: 'round-door-pastoral' as const }
  level.entities.push({ id: 'rock', kind: 'rockfall', definitionVersion: 1, x: 1, y: 0, width: 3, height: 13,
    rotation: 0, parameters: componentDefaults('rockfall'), binding: null, activation: null, track: [] })
  const canvas = context(), state = runtimeState()
  state.alpine = { climbing: false, resisting: false, ropeTaut: false, hammerSeconds: 0,
    confirmed: [], anchor: null, storm: null,
    hazards: [{ id: 'rock', phase: 'falling', front: { left: 66, top: 274, right: 94, bottom: 302 } }],
  }
  renderRoundDoorRuntime(canvas, { width: 800, height: 432 }, level, state, vi.fn())
  expect(canvas.roundRect).toHaveBeenCalledWith(66, 274, 28, 28, 9)
})
