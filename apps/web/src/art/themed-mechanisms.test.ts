import { beforeEach, describe, expect, it, vi } from 'vitest'
import { COMPONENTS, LEVEL_THEMES, componentDefaults, createLevelV2 } from '@journalocracy/contracts'
import type { ComponentKind, LevelDocumentV2, LevelEntity, LevelThemeId } from '@journalocracy/contracts'
import type { MechanismState } from '../desktop-playtest/types'
import { alpineGateOpening, alpineSprite } from './alpine-pack'
import { gouacheGateOpening, gouacheSprite } from './gouache-pack'
import { roundSprite } from './round-door-pack'
import { drawThemedMechanism, drawThemedMechanismFeedback, needsSharedMechanismArt, usesSharedMechanismAtlas, THEMED_MECHANISM_KINDS, themedMechanismBounds } from './themed-mechanisms'

vi.mock('./alpine-pack', () => ({ alpineSprite: vi.fn(() => true), alpineGateOpening: vi.fn(() => undefined) }))
vi.mock('./gouache-pack', () => ({ gouacheSprite: vi.fn(() => true), gouacheGateOpening: vi.fn(() => undefined) }))
vi.mock('./round-door-pack', () => ({ roundSprite: vi.fn(() => true) }))
beforeEach(() => {
  vi.clearAllMocks()
  vi.mocked(alpineGateOpening).mockReturnValue(undefined)
  vi.mocked(gouacheGateOpening).mockReturnValue(undefined)
  vi.mocked(alpineSprite).mockImplementation(() => true)
})

function canvas() {
  const values = new Map<PropertyKey, unknown>([['globalAlpha', 1]]), alpha: number[] = []
  values.set('save', vi.fn(() => alpha.push(values.get('globalAlpha') as number)))
  values.set('restore', vi.fn(() => values.set('globalAlpha', alpha.pop() ?? 1)))
  return new Proxy({}, { get: (_, key) => { if (!values.has(key)) values.set(key, vi.fn()); return values.get(key) }, set: (_, key, value) => { values.set(key, value); return true } }) as CanvasRenderingContext2D
}
function entity(kind: ComponentKind): LevelEntity {
  const c = COMPONENTS[kind]
  return { id: kind, kind, definitionVersion: c.version, x: 3, y: 4, width: c.width[2], height: c.height[2], rotation: 0,
    parameters: componentDefaults(kind), binding: null, activation: null, track: kind === 'railPlatform' ? [{ x: 3, y: 4 }, { x: 18, y: 4 }] : [] }
}
function mechanism(e: LevelEntity, changes: Partial<MechanismState> = {}): MechanismState {
  return { id: e.id, x: e.x * 32, y: e.y * 32, active: false, enabled: true, progress: .5, blocked: false, seed: 0,
    windStrength: .6, inputValue: 600, remainingMs: 4000, beats: 2, beatAgeMs: 300, materialized: true, foldProgress: 0, locked: false,
    bridgeAngle: 0, lockedAgeMs: 0, docked: false, departureReady: false, reboardRequired: false, activationBounds: null, ...changes }
}
function level(themeId: LevelThemeId, e: LevelEntity): LevelDocumentV2 { return { ...createLevelV2(), assetPackId: LEVEL_THEMES[themeId].assetPackId, themeId, entities: [e] } }
const scenes = Object.keys(LEVEL_THEMES) as LevelThemeId[]

describe('shared mechanisms use their scene materials and authoritative state', () => {
  it.each(scenes.flatMap(scene => THEMED_MECHANISM_KINDS.map(kind => [scene, kind] as const)))('draws %s / %s without mutating the map or snapshot', (scene, kind) => {
    const e = entity(kind), d = level(scene, e), m = mechanism(e), ctx = canvas(), before = JSON.stringify({ d, m })
    const needsAtlas = kind !== 'windField' && !(d.assetPackId === 'round-door-gouache-v1' && kind === 'gate')
    expect(needsSharedMechanismArt(d)).toBe(needsAtlas)
    expect(usesSharedMechanismAtlas(d.assetPackId, kind)).toBe(needsAtlas)
    expect(drawThemedMechanism(ctx, d, e, { mechanism: m, elapsedSeconds: 2 })).toBe(true)
    const sprite = d.assetPackId === 'alpine-gouache-v1' ? alpineSprite : d.assetPackId === 'round-door-gouache-v1' ? roundSprite : gouacheSprite
    const prefix = scene === 'alpine-rain' ? 'rain-' : scene === 'round-door-volcanic' ? 'volcanic-' : ''
    if (kind === 'windField') { expect(ctx.quadraticCurveTo).toHaveBeenCalled(); expect(sprite).not.toHaveBeenCalled() }
    else {
      const role = kind === 'gate' ? d.assetPackId === 'round-door-gouache-v1' ? 'gate-leaf' : `${prefix}shared-gate-leaf` : `${prefix}shared-${kind === 'railPlatform' || kind === 'stabilityBridge' ? 'deck' : kind === 'resonanceSwitch' ? 'resonance' : 'rhythm'}`
      expect(vi.mocked(sprite).mock.calls.some(([, id]) => id === role)).toBe(true)
    }
    expect(JSON.stringify({ d, m })).toBe(before)
    expect(ctx.globalAlpha).toBe(1)
  })

  it('keeps the original Round Door gate artwork and uses the authored initial opening for editor previews', () => {
    const e = entity('gate'), d = level('round-door-volcanic', e), ctx = canvas()
    drawThemedMechanism(ctx, d, e, { mechanism: mechanism(e) })
    expect(vi.mocked(roundSprite).mock.calls.map(([, id]) => id)).toEqual(['gate-frame', 'gate-leaf'])
    expect(vi.mocked(roundSprite).mock.calls.map(call => call.slice(1))).toContainEqual(['gate-frame', 64, 74, 96, 150])
    expect(vi.mocked(roundSprite).mock.calls.map(call => call.slice(1))).toContainEqual(['gate-leaf', 96, 128, 32, 96])
    vi.clearAllMocks()
    drawThemedMechanism(ctx, d, { ...e, parameters: { initiallyOpen: true } })
    expect(roundSprite).toHaveBeenCalledOnce()
    expect(vi.mocked(roundSprite).mock.calls[0][1]).toBe('gate-frame')
  })

  it('fits new gate leaves inside the painted aperture at exactly the authored footprint', () => {
    for (const scene of ['glowworm-cave', 'alpine-rain'] as const) {
      const e = entity('gate'), d = level(scene, e), ctx = canvas(), sprite = scene === 'alpine-rain' ? alpineSprite : gouacheSprite
      drawThemedMechanism(ctx, d, e)
      const frame = vi.mocked(sprite).mock.calls.find(([, id]) => id.endsWith('shared-gate-frame'))!
      const leaf = vi.mocked(sprite).mock.calls.find(([, id]) => id.endsWith('shared-gate-leaf'))!
      expect(vi.mocked(sprite).mock.calls.findIndex(([, id]) => id.endsWith('shared-gate-leaf'))).toBeLessThan(vi.mocked(sprite).mock.calls.findIndex(([, id]) => id.endsWith('shared-gate-frame')))
      expect(leaf.slice(2)).toEqual([96, 128, 32, 96])
      expect(frame[2]).toBeLessThan(leaf[2]); expect(frame[3]).toBeLessThan(leaf[3])
      expect(frame[2] + frame[4]).toBeGreaterThan(leaf[2] + leaf[4])
    }
  })

  it.each([1, 2] as const)('culls the current v%s carriage independently of its offscreen authored start', definitionVersion => {
    const e = { ...entity('railPlatform'), definitionVersion, x: 60, track: [{ x: 60, y: 4 }, { x: 3, y: 4 }] }, d = level('glowworm-outdoor', e)
    const m = mechanism(e, { x: 320 }), view = { left: 256, top: 64, right: 768, bottom: 320 }, ctx = canvas()
    expect(themedMechanismBounds(d, e, m).left).toBe(312)
    drawThemedMechanism(ctx, d, e, { mechanism: m, view })
    expect(vi.mocked(gouacheSprite).mock.calls.map(call => call.slice(1))).toContainEqual(['shared-deck', 320, 128, 96, 24])
    vi.clearAllMocks()
    drawThemedMechanism(ctx, d, e, { mechanism: mechanism(e), view })
    expect(vi.mocked(gouacheSprite).mock.calls.some(([, id]) => id === 'shared-deck')).toBe(false)
    expect(ctx.lineTo).toHaveBeenCalled() // The visible route remains even with the carriage offscreen.
  })

  it('uses reviewed aperture metadata to align source frame bays to the authored gate', () => {
    const opening = [.31, .20, .394, .775] as const
    vi.mocked(gouacheGateOpening).mockReturnValue(opening)
    const e = entity('gate'), ctx = canvas()
    drawThemedMechanism(ctx, level('glowworm-cave', e), e)
    const frame = vi.mocked(gouacheSprite).mock.calls.find(([, id]) => id === 'shared-gate-frame')!
    expect(frame[2] + frame[4] * opening[0]).toBeCloseTo(96)
    expect(frame[3] + frame[5] * opening[1]).toBeCloseTo(128)
    expect(frame[4] * opening[2]).toBeCloseTo(32)
    expect(frame[5] * opening[3]).toBeCloseTo(96)
    drawThemedMechanism(ctx, level('alpine-rain', e), e)
    expect(alpineGateOpening).toHaveBeenCalledWith(true)
  })

  it.each([['horizontal', .6, 0], ['horizontal', -.6, Math.PI], ['vertical', .6, -Math.PI / 2], ['vertical', -.6, Math.PI / 2]] as const)('shows the applied %s wind direction %s', (axis, strength, angle) => {
    const e = { ...entity('windField'), parameters: { ...componentDefaults('windField'), axis } }, ctx = canvas()
    drawThemedMechanism(ctx, level('alpine-snow', e), e, { mechanism: mechanism(e, { windStrength: strength }), elapsedSeconds: 2 })
    expect(ctx.rotate).toHaveBeenCalledWith(angle)
  })

  it.each([{ inputValue: null, windStrength: 0 }, { inputValue: 0, windStrength: 0 }, { inputValue: 600, windStrength: .6, enabled: false }])('does not invent wind from zero applied force or disabled state %j', changes => {
    const e = entity('windField'), ctx = canvas()
    drawThemedMechanism(ctx, level('glowworm-cave', e), e, { mechanism: mechanism(e, changes) })
    expect(ctx.quadraticCurveTo).not.toHaveBeenCalled()
    expect(ctx.rotate).not.toHaveBeenCalled()
  })

  it.each(['glowworm-cave', 'alpine-rain', 'round-door-pastoral'] as const)('shows authoritative V1 held wind after capture closes in %s', scene => {
    const e = { ...entity('windField'), definitionVersion: 1 as const }, ctx = canvas()
    const m = mechanism(e, { enabled: true, inputValue: null, windStrength: -.6 }), d = level(scene, e), before = JSON.stringify({ d, m })
    drawThemedMechanism(ctx, d, e, { mechanism: m, elapsedSeconds: 2 })
    expect(ctx.quadraticCurveTo).toHaveBeenCalled()
    expect(ctx.rotate).toHaveBeenCalledWith(Math.PI)
    expect(ctx.translate).toHaveBeenCalledWith(120, 140) // Applied-force arrow in the feedback pass.
    expect(ctx.arc).toHaveBeenCalledWith(105, 137, 3, 0, Math.PI * 2) // Capture remains unavailable.
    expect(ctx.fill).not.toHaveBeenCalled()
    expect(JSON.stringify({ d, m })).toBe(before)
  })

  it.each(['glowworm-cave', 'alpine-rain', 'round-door-pastoral'] as const)('keeps missing V2 input with zero applied wind still in %s', scene => {
    const e = { ...entity('windField'), definitionVersion: 2 as const }, ctx = canvas()
    drawThemedMechanism(ctx, level(scene, e), e, { mechanism: mechanism(e, { enabled: true, inputValue: null, windStrength: 0 }) })
    expect(ctx.quadraticCurveTo).not.toHaveBeenCalled()
    expect(ctx.rotate).not.toHaveBeenCalled()
    expect(ctx.fill).not.toHaveBeenCalled()
  })

  it('distinguishes unavailable input from a valid neutral wind sample', () => {
    const e = entity('windField'), d = level('round-door-pastoral', e), missing = canvas(), neutral = canvas()
    drawThemedMechanism(missing, d, e, { mechanism: mechanism(e, { inputValue: null, windStrength: 0 }) })
    drawThemedMechanism(neutral, d, e, { mechanism: mechanism(e, { inputValue: 0, windStrength: 0 }) })
    expect(missing.fill).not.toHaveBeenCalled(); expect(neutral.fill).toHaveBeenCalledOnce()
  })

  it('keeps applied wind direction and bridge duration legible in the Cave feedback pass without redrawing bodies', () => {
    const field = { ...entity('windField'), parameters: { ...componentDefaults('windField'), axis: 'vertical' } }, bridge = entity('stabilityBridge'), ctx = canvas()
    drawThemedMechanismFeedback(ctx, level('glowworm-cave', field), field, mechanism(field, { windStrength: -.6 }))
    expect(ctx.rotate).toHaveBeenCalledWith(Math.PI / 2)
    expect(ctx.quadraticCurveTo).not.toHaveBeenCalled()
    drawThemedMechanismFeedback(ctx, level('glowworm-cave', bridge), bridge, mechanism(bridge, { remainingMs: 300 }))
    expect(ctx.lineTo).toHaveBeenCalledWith(224, 128) // The actual materialized support edge.
    expect(vi.mocked(ctx.lineTo).mock.calls.some(([, y]) => y === 156)).toBe(true) // Remaining-duration ticks.
    expect(gouacheSprite).not.toHaveBeenCalled()
  })

  it.each(['glowworm-cave', 'alpine-rain', 'round-door-pastoral'] as const)('culls detached static Marked shores independently from offscreen devices in %s', scene => {
    const e = { ...entity('resonanceSwitch'), x: 25 }, ctx = canvas()
    const m = mechanism(e, { activationBounds: { x: 128, y: 128, width: 96, height: 32 } })
    const view = { left: 64, top: 96, right: 320, bottom: 256 }
    drawThemedMechanismFeedback(ctx, level(scene, e), e, m, view)
    expect(ctx.strokeRect).toHaveBeenCalledExactlyOnceWith(128, 157, 96, 3)
    expect(ctx.arc).not.toHaveBeenCalled() // Offscreen device rings remain culled.
    vi.clearAllMocks()
    drawThemedMechanismFeedback(ctx, level(scene, e), e, { ...m, activationBounds: { x: 640, y: 128, width: 96, height: 32 } }, view)
    expect(ctx.strokeRect).not.toHaveBeenCalled()
    vi.clearAllMocks()
    const onscreen = entity('resonanceSwitch')
    drawThemedMechanismFeedback(ctx, level(scene, onscreen), onscreen, mechanism(onscreen, { activationBounds: { x: 640, y: 128, width: 96, height: 32 } }), view)
    expect(ctx.arc).toHaveBeenCalled()
    expect(ctx.strokeRect).not.toHaveBeenCalled()
  })

  it('leaves moving V2 rail Marked shores to the existing moving-shore renderer', () => {
    const e = { ...entity('railPlatform'), definitionVersion: 2 as const, x: 25 }, ctx = canvas()
    drawThemedMechanismFeedback(ctx, level('round-door-pastoral', e), e, mechanism(e, { activationBounds: { x: 128, y: 128, width: 96, height: 32 } }), { left: 64, top: 96, right: 320, bottom: 256 })
    expect(ctx.strokeRect).not.toHaveBeenCalled()
  })

  it('shows support only when the bridge materializes and fades its actual remaining duration', () => {
    const e = entity('stabilityBridge'), d = level('alpine-cliff', e), early = canvas(), late = canvas(), pending = canvas(), expired = canvas(), alphas: number[] = []
    vi.mocked(alpineSprite).mockImplementation(ctx => { alphas.push(ctx.globalAlpha); return true })
    drawThemedMechanism(early, d, e, { mechanism: mechanism(e, { remainingMs: 7000 }) })
    drawThemedMechanism(late, d, e, { mechanism: mechanism(e, { remainingMs: 300 }) })
    expect(alphas[1]).toBeLessThan(alphas[0])
    vi.mocked(alpineSprite).mockClear()
    drawThemedMechanism(pending, d, e, { mechanism: mechanism(e, { materialized: false, active: true, progress: 1 }) })
    drawThemedMechanism(expired, d, e, { mechanism: mechanism(e, { materialized: false, active: false, progress: 0 }) })
    expect(alpineSprite).not.toHaveBeenCalled()
    expect(pending.lineTo).not.toHaveBeenCalledWith(224, 128)
    expect(expired.lineTo).not.toHaveBeenCalledWith(224, 128)
  })

  it('retains cooldown, rhythm timing, disabled and blocked markings from mechanism snapshots', () => {
    const resonance = entity('resonanceSwitch'), rhythm = entity('rhythmLock'), cooldown = canvas(), ready = canvas(), beats = canvas(), disabled = canvas()
    drawThemedMechanism(cooldown, level('alpine-storm', resonance), resonance, { mechanism: mechanism(resonance, { progress: .25, active: false }) })
    drawThemedMechanism(ready, level('alpine-storm', resonance), resonance, { mechanism: mechanism(resonance, { progress: 1, active: false, inputValue: null }) })
    expect(vi.mocked(cooldown.arc).mock.calls.length).toBeGreaterThan(vi.mocked(ready.arc).mock.calls.length)
    drawThemedMechanism(beats, level('round-door-volcanic', rhythm), rhythm, { mechanism: mechanism(rhythm, { beats: 2, beatAgeMs: 600 }) })
    expect(beats.lineTo).toHaveBeenCalledWith(128, 120)
    drawThemedMechanism(disabled, level('round-door-pastoral', resonance), resonance, { mechanism: mechanism(resonance, { enabled: false, blocked: true }) })
    expect(disabled.strokeRect).toHaveBeenCalledWith(94, 126, 36, 36)
  })

  it('leaves unrelated components and the existing Paper renderer outside this route', () => {
    const e = entity('prismBridge'), paper = createLevelV2(), ctx = canvas()
    expect(drawThemedMechanism(ctx, level('glowworm-cave', e), e)).toBe(false)
    expect(drawThemedMechanism(ctx, paper, entity('gate'))).toBe(false)
    expect(needsSharedMechanismArt({ ...paper, entities: [entity('gate')] })).toBe(false)
    expect(ctx.save).not.toHaveBeenCalled()
  })
})

it('keeps slide Marked-shore state logical without painting a generic gold bar or badge', () => {
  const e = entity('slideZone'), ctx = canvas(), m = mechanism(e, { activationBounds: { x: 128, y: 128, width: 96, height: 64 } })
  drawThemedMechanismFeedback(ctx, level('alpine-rain', e), e, m)
  expect(ctx.strokeRect).not.toHaveBeenCalled(); expect(ctx.arc).not.toHaveBeenCalled()
})
