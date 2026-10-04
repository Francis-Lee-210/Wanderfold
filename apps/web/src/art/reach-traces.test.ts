import { expect, it, vi } from 'vitest'
import { COMPONENTS, componentDefaults } from '@journalocracy/contracts'
import type { LevelEntity } from '@journalocracy/contracts'
import type { DesktopState } from '../desktop-playtest/types'
import { drawReachTraces } from './reach-traces'

function entity(kind: 'slideZone' | 'fallZone', width: number, height: number): LevelEntity {
  return { id: kind, kind, definitionVersion: COMPONENTS[kind].version, x: 4, y: 6, width, height, rotation: 0, parameters: componentDefaults(kind), binding: null, activation: null, track: [] }
}
function canvas() {
  const values = new Map<PropertyKey, unknown>([['globalAlpha', 1]]), saves: number[] = []
  values.set('save', vi.fn(() => saves.push(values.get('globalAlpha') as number)))
  values.set('restore', vi.fn(() => values.set('globalAlpha', saves.pop() ?? 1)))
  return new Proxy({}, { get: (_, key) => { if (!values.has(key)) values.set(key, vi.fn()); return values.get(key) }, set: (_, key, value) => { values.set(key, value); return true } }) as CanvasRenderingContext2D
}
const view = { left: 0, top: 0, right: 1024, bottom: 1024 }, color = '#83b6ab', gold = '#e4c58c'
function runtime(e: LevelEntity): DesktopState {
  return { phase: 'playing', paused: false, tick: 1, fixedStep: 1 / 120, elapsedSeconds: 1, attempts: 1, deaths: 0,
    player: { x: e.x * 32 + 20, y: e.y * 32 + 16, velocityX: 180, velocityY: 0, grounded: true },
    cavern: { sliding: true, slideOwnerId: e.id, slideDriveDirection: 1, facing: 1, lampSeconds: 0, lampRadius: 0, cracks: {}, swarms: [] },
    inputs: [{ source: 'tiltX', enabled: true, value: 500 }], checkpoints: [], mechanisms: [], nearbyStations: [], riddenTransport: null, station: null }
}

it.each([['slideZone', 2, 1], ['fallZone', 1, 1]] as const)('keeps %s minimum geometry and a complete clipped boundary in play', (kind, width, height) => {
  const e = entity(kind, width, height), c = canvas(), before = JSON.stringify(e)
  drawReachTraces(c, e, view, { color, runtime: runtime(e), gold })
  expect(c.rect).toHaveBeenCalledWith(128, 192, width * 32, height * 32)
  expect(c.clip).toHaveBeenCalledOnce()
  expect(c.strokeRect).toHaveBeenCalledWith(128.5, 192.5, width * 32 - 1, height * 32 - 1)
  expect(c.setLineDash).toHaveBeenCalledWith([])
  expect(c.quadraticCurveTo).toHaveBeenCalled()
  expect(c.fillRect).not.toHaveBeenCalled()
  expect(c.globalAlpha).toBe(1); expect(JSON.stringify(e)).toBe(before)
})

it('brightens only the actual eligible drive direction and leaves overlapping reaches muted', () => {
  const e = entity('slideZone', 10, 4), state = runtime(e)
  const fills = (item: LevelEntity, s: DesktopState) => {
    const c = canvas(), colors: string[] = []
    vi.mocked(c.fill).mockImplementation(() => { colors.push(c.fillStyle as string) })
    drawReachTraces(c, item, view, { color, gold, runtime: s }); return colors
  }
  expect(fills(e, state)).toContain(gold)
  expect(fills({ ...e, id: 'other' }, state)).not.toContain(gold)
  for (const value of [0, -500, NaN, Infinity]) expect(fills(e, { ...state, cavern: { ...state.cavern!, slideDriveDirection: 0 }, inputs: [{ source: 'tiltX', enabled: true, value }] })).not.toContain(gold)
  expect(fills(e, { ...state, paused: true })).not.toContain(gold)
  expect(fills(e, { ...state, phase: 'respawning' })).not.toContain(gold)
})

it('anchors patterns to world coordinates across camera changes and bounds work to visible cells', () => {
  const e = entity('slideZone', 128, 512), a = canvas(), b = canvas()
  drawReachTraces(a, e, { left: 160, top: 600, right: 960, bottom: 1032 }, { color })
  drawReachTraces(b, e, { left: 192, top: 640, right: 960, bottom: 1032 }, { color })
  const anchorsA = vi.mocked(a.translate).mock.calls, anchorsB = vi.mocked(b.translate).mock.calls
  const shared = anchorsA.filter(([x, y]) => x > 240 && y > 690 && x < 900 && y < 1000)
  for (const point of shared) expect(anchorsB).toContainEqual(point)
  expect(shared.length).toBeGreaterThan(10)
  expect(anchorsA.length).toBeLessThan(180)
  expect(anchorsB.length).toBeLessThan(180)
})
