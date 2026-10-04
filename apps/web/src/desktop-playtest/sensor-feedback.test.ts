import { describe, expect, it } from 'vitest'
import { COMPONENTS, componentDefaults } from '@journalocracy/contracts'
import type { ComponentKind, LevelEntity } from '@journalocracy/contracts'
import { headingDirection, nearbySensor, receivingSensorInput, reportsSensorInput, requiredSensorAction, sensorFeedback } from './sensor-feedback'
import type { DesktopState, MechanismState } from './types'

function entity(kind: ComponentKind): LevelEntity { const c = COMPONENTS[kind]; return { id: 'target', kind, definitionVersion: kind === 'windField' || c.track !== 'none' ? 1 : c.version, rotation: 0, track: [], x: 3, y: 5, width: c.width[2], height: c.height[2], parameters: componentDefaults(kind), binding: 'source', activation: { x: 2, y: 10, width: 3, height: 2 } } }
function current(patch: Partial<MechanismState> = {}, nearby = true): DesktopState {
  const mechanism: MechanismState = { id: 'target', x: 96, y: 160, active: false, enabled: true, progress: 0, blocked: false, seed: 0, windStrength: 0, inputValue: 0, remainingMs: 0, beats: 0, beatAgeMs: 0, materialized: false, foldProgress: 0, locked: false, bridgeAngle: 0, lockedAgeMs: 0, docked: false, departureReady: false, reboardRequired: false, activationBounds: null, ...patch }
  return { phase: 'playing', paused: false, tick: 1, fixedStep: 1 / 120, elapsedSeconds: 0, attempts: 1, deaths: 0, player: { x: 64, y: 512, velocityX: 0, velocityY: 0, grounded: true }, checkpoints: [], mechanisms: [mechanism], nearbyStations: nearby ? ['target'] : [], riddenTransport: null, station: null, inputs: [] }
}
describe('runtime-derived sensor feedback', () => {
  it('describes versioned slide directions and uses the actual drive owner separately from posture', () => {
    const slide: LevelEntity = { ...entity('slideZone'), definitionVersion: 2 }
    expect(requiredSensorAction(slide)).toMatch(/Tilt left or right/)
    expect(requiredSensorAction({ ...slide, parameters: { ...slide.parameters, direction: 'left' } })).toMatch(/Tilt left to slide/)
    expect(requiredSensorAction({ ...slide, definitionVersion: 1, parameters: componentDefaults('slideZone', 1) })).toMatch(/Tilt right to slide/)
    const s: DesktopState = { ...current(), player: { ...current().player, x: 110, y: 174 }, cavern: { sliding: true, slideOwnerId: slide.id, slideDriveDirection: -1, facing: -1, lampSeconds: 0, lampRadius: 0, cracks: {}, swarms: [] } }
    expect(sensorFeedback(slide, s).text).toBe('Sliding left · keep holding the direction')
    expect(sensorFeedback(slide, { ...s, cavern: { ...s.cavern!, slideDriveDirection: 1 } }).text).toBe('Sliding right · keep holding the direction')
    expect(sensorFeedback(slide, { ...s, cavern: { ...s.cavern!, slideOwnerId: 'another' } }).text).toBe('Crouched under a low ceiling · slide drive released')
    expect(sensorFeedback(slide, { ...s, paused: true }).text).toBe('Paused · slide input released')
    expect(sensorFeedback(slide, { ...s, cavern: { ...s.cavern!, slideDriveDirection: 0, slideOwnerId: null } }).text).toBe('Crouched under a low ceiling · slide drive released')
  })
  it.each(['railPlatform', 'pressureLift', 'ferryPlatform', 'tiltElevator'] as const)('describes %s automatic areas and distinguishes fresh input from airborne control', kind => {
    const moving: LevelEntity = { ...entity(kind), definitionVersion: 2, activation: null }
    const airborne = { ...current({ active: true, progress: .6 }), player: { ...current().player, grounded: false }, eligibleMovingIds: ['target'], needsFreshInputIds: [] }
    expect(sensorFeedback(moving, { ...airborne, eligibleMovingIds: [] }).text).toBe('Move into this platform’s moving Marked shore')
    expect(sensorFeedback(moving, { ...airborne, needsFreshInputIds: ['target'] }).text).toBe('Ready here · use a control again to start this platform')
    expect(sensorFeedback(moving, airborne).text).not.toMatch(/solid ground|Board this vehicle|authored reach/)
    expect(requiredSensorAction(moving)).toMatch(/jump/i)
  })
  it('never treats a linked enabled flag as neutral or calibrated readiness', () => {
    expect(sensorFeedback(entity('compassBeacon'), current({ inputValue: null }, false))).toEqual({ text: 'Move into the Marked shore on solid ground' })
    expect(sensorFeedback(entity('compassBeacon'), current({ enabled: false }))).toEqual({ text: 'Disabled by a linked signal' })
    expect(sensorFeedback(entity('compassBeacon'), current({ progress: .4 })).text).toBe('Hold steady · 40%')
    expect(sensorFeedback(entity('compassBeacon'), current({ inputValue: null })).text).toBe('Ready here · use the controls to start input')
  })
  it('shows blocking before a locked result, and rhythm progress as beats', () => {
    expect(sensorFeedback(entity('foldingBridge'), current({ locked: true, blocked: true }))).toEqual({ text: 'Blocked · move clear of the responding object' })
    expect(sensorFeedback(entity('rhythmLock'), current({ beats: 2, progress: 2 / 3 }))).toEqual({ text: 'Rhythm · 2 / 3 beats', progress: 2 / 3, progressLabel: 'Beats received' })
    expect(sensorFeedback(entity('resonanceSwitch'), current({ progress: .3 }))).toEqual({ text: 'Cooling down · wait before the next pulse' })
  })
  it('does not call track position or specialized reach state activation dwell', () => {
    expect(sensorFeedback(entity('railPlatform'), current({ active: true, progress: .6 }))).toEqual({ text: 'Track position · 60%' })
    expect(sensorFeedback(entity('pressureLift'), current({ active: true, progress: .0233 }))).toEqual({ text: 'Track position · 2%' })
    expect(sensorFeedback(entity('railPlatform'), current({ inputValue: null }, false))).toEqual({ text: 'Move into the Marked shore on solid ground' })
    const lamp = { ...entity('headlamp'), activation: null }
    expect(sensorFeedback(lamp, current({ progress: .8 }))).toEqual({ text: 'Use this input inside its authored reach' })
    expect(sensorFeedback(entity('compassBeacon'), { ...current(), station: { id: 'different', source: 'heading', tick: 0, canConfirm: false, ready: false } })).toEqual({ text: 'Paused outside this isolated preview' })
  })
  it('distinguishes wind input, bridge calibration and physical materialization', () => {
    expect(sensorFeedback(entity('windField'), current({ active: true, windStrength: 0 }))).toEqual({ text: 'Receiving neutral input · wind strength 0%' })
    expect(sensorFeedback(entity('windField'), current({ active: true, windStrength: -.7 }))).toEqual({ text: 'Wind left · intensity 70%' })
    expect(sensorFeedback(entity('prismBridge'), current({ locked: true, progress: 1, foldProgress: .02 }))).toEqual({ text: 'Calibrated · unfolding 2%' })
    expect(sensorFeedback(entity('stabilityBridge'), current({ active: true, remainingMs: 8000 }))).toEqual({ text: 'Charged · move clear so the bridge can appear' })
    for (const kind of ['stabilityBridge', 'foldingBridge', 'prismBridge', 'compassBridge'] as const) expect(sensorFeedback(entity(kind), current({ materialized: true }))).toEqual({ text: 'Activated' })
    expect(sensorFeedback(entity('quietCrystal'), current({ active: true, materialized: false }))).toEqual({ text: 'Activated' })
  })
  it('uses actual movement and docking observations for aboard feedback', () => {
    const aboard = { ...current(), riddenTransport: { id: 'target', kind: 'ferryPlatform' as const, source: 'tiltX' as const, docked: false, departureReady: true, reboardRequired: false, enabled: true, value: 0 } }
    expect(sensorFeedback(entity('ferryPlatform'), aboard)).toEqual({ text: 'Stopped along the route · hold a direction to continue' })
    expect(sensorFeedback(entity('ferryPlatform'), { ...aboard, mechanisms: current({ active: true }).mechanisms })).toEqual({ text: 'Moving · release to return to neutral' })
    expect(sensorFeedback(entity('ferryPlatform'), { ...aboard, riddenTransport: { ...aboard.riddenTransport, docked: true, departureReady: false } })).toEqual({ text: 'Waiting for neutral · keep the boarding input centred' })
  })
  it('uses real authored direction, hold and rhythm values', () => {
    expect(requiredSensorAction(entity('compassBridge'))).toBe('Face north; stay within ±30° for 1 s.')
    expect(requiredSensorAction(entity('foldingBridge'))).toBe('Tilt right at least 550; hold the lowered board for 0.5 s.')
    expect(requiredSensorAction(entity('rhythmLock'))).toBe('Send 3 beats, 0.6 s apart (±0.2 s).')
  })
  it('names heading direction across the wrap-around', () => {
    expect([0, 250, 500, 750, 999, 1000].map(headingDirection)).toEqual(['North', 'East', 'South', 'West', 'North', 'North'])
  })
})


describe('full-field wind feedback', () => {
  const wind: LevelEntity = { ...entity('windField'), definitionVersion: 2, activation: null }
  const selected = () => ({ ...current({ inputValue: 700, windStrength: .7 }), eligibleWindIds: ['target'], controlledWindId: 'target', needsFreshInputIds: [] })
  it('describes the actual source and each supported direction with absolute intensity', () => {
    expect(requiredSensorAction(wind, 'tiltX')).toMatch(/Tilt left or right/)
    expect(requiredSensorAction({ ...wind, parameters: { ...wind.parameters, axis: 'vertical' } }, 'tiltY')).toMatch(/Tilt forward or back/)
    expect(requiredSensorAction(wind, 'audioLevel')).toMatch(/Sustain sound/)
    expect(requiredSensorAction(entity('windField'), 'tiltY')).toMatch(/separate fixed Marked shore/)
    expect(sensorFeedback(wind, selected()).text).toBe('Wind right · intensity 70%')
    expect(sensorFeedback(wind, { ...selected(), mechanisms: current({ windStrength: -.45 }).mechanisms }).text).toBe('Wind left · intensity 45%')
    const vertical = { ...wind, parameters: { ...wind.parameters, axis: 'vertical' } }
    expect(sensorFeedback(vertical, selected()).text).toBe('Wind up · intensity 70%')
    expect(sensorFeedback(vertical, { ...selected(), mechanisms: current({ windStrength: -.2 }).mechanisms }).text).toBe('Wind down · intensity 20%')
  })
  it('distinguishes neutral, missing or invalid input, disabled links and target ownership', () => {
    expect(sensorFeedback(wind, { ...selected(), mechanisms: current({ inputValue: 0, windStrength: 0 }).mechanisms }).text).toBe('Receiving neutral input · wind strength 0%')
    for (const value of [null, NaN]) expect(sensorFeedback(wind, { ...selected(), mechanisms: current({ inputValue: value }).mechanisms }).text).toMatch(/Missing or invalid input/)
    expect(sensorFeedback(wind, { ...selected(), mechanisms: current({ enabled: false, inputValue: null }).mechanisms }).text).toBe('Disabled by a linked signal')
    expect(sensorFeedback(wind, { ...selected(), controlledWindId: 'another' }).text).toBe('Choose this wind field to control it')
    expect(sensorFeedback(wind, { ...selected(), eligibleWindIds: [] }).text).toBe('Move into this wind field to control it')
    expect(sensorFeedback(wind, { ...selected(), needsFreshInputIds: ['target'] }).text).toMatch(/use a control again/)
    expect(sensorFeedback(wind, { ...selected(), paused: true }).text).toBe('Paused · wind input released')
    expect(sensorFeedback(wind, { ...selected(), player: { ...selected().player, grounded: false } }).text).toBe('Wind right · intensity 70%')
  })
})

describe('control context and receiving counts', () => {
  it('counts real enabled finite samples instead of active or materialized results', () => {
    const bridge = entity('stabilityBridge')
    expect(receivingSensorInput(bridge, current({ inputValue: 0, active: false }))).toBe(true)
    expect(receivingSensorInput(bridge, current({ inputValue: null, active: true, materialized: true }))).toBe(false)
    expect(receivingSensorInput(bridge, current({ inputValue: 750, enabled: false }))).toBe(false)
    expect(receivingSensorInput(bridge, current({ inputValue: NaN }))).toBe(false)
    expect(receivingSensorInput(bridge, { ...current(), paused: true })).toBe(false)
    expect(receivingSensorInput(bridge, { ...current(), phase: 'completed' })).toBe(false)
    expect(receivingSensorInput(bridge, { ...current(), station: { id: 'other', source: 'stability', tick: 0, canConfirm: false, ready: false } })).toBe(false)
  })

  it('requires eligible fresh moving and selected wind ownership before counting input', () => {
    const rail: LevelEntity = { ...entity('railPlatform'), definitionVersion: 2, activation: null }
    const moving = { ...current(), eligibleMovingIds: ['target'] }
    expect(receivingSensorInput(rail, moving)).toBe(true)
    expect(receivingSensorInput(rail, { ...moving, eligibleMovingIds: [] })).toBe(false)
    expect(receivingSensorInput(rail, { ...moving, needsFreshInputIds: ['target'] })).toBe(false)
    const wind: LevelEntity = { ...entity('windField'), definitionVersion: 2, activation: null }
    const selected = { ...current(), eligibleWindIds: ['target'], controlledWindId: 'target' }
    expect(receivingSensorInput(wind, selected)).toBe(true)
    expect(receivingSensorInput(wind, { ...selected, controlledWindId: 'other' })).toBe(false)
  })

  it('prioritizes specialized authored reaches without inventing receiving input', () => {
    const lamp = { ...entity('headlamp'), activation: null }
    const near = { ...current({ inputValue: 700 }, false), player: { ...current().player, x: 100, y: 170 } }
    expect(nearbySensor(lamp, near)).toBe(true)
    expect(nearbySensor(lamp, { ...near, player: { ...near.player, x: 10000 } })).toBe(false)
    expect(reportsSensorInput(lamp)).toBe(false)
    expect(receivingSensorInput(lamp, near)).toBe(false)
    expect(sensorFeedback(lamp, near).text).toBe('Use this input inside its authored reach')
  })
})
