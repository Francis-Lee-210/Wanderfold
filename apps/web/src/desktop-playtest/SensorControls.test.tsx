import { selectPaperOption, paperOptionLabels } from '../test/paper-select'
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { COMPONENTS, componentDefaults } from '@journalocracy/contracts'
import type { ComponentKind, LevelDocumentV2, LevelEntity } from '@journalocracy/contracts'
import { starterSheet } from '../editor/view/browser-draft'
import { SensorControls } from './SensorControls'
import type { DesktopState, MechanismState } from './types'

function entity(kind: ComponentKind, binding: string, x = 4): LevelEntity {
  const definition = COMPONENTS[kind]
  return { id: `${kind}-${x}`, kind, definitionVersion: definition.version, rotation: 0, track: [], x, y: 6, width: definition.width[2], height: definition.height[2], parameters: componentDefaults(kind), binding, activation: { x: 2, y: 12, width: 3, height: 2 } }
}
function level(entities: LevelEntity[], channels: LevelDocumentV2['channels']): LevelDocumentV2 { return { ...starterSheet(), entities, channels } }
function mechanism(id: string, patch: Partial<MechanismState> = {}): MechanismState {
  return { id, x: 128, y: 192, active: false, enabled: true, progress: 0, blocked: false, seed: 0, windStrength: 0, inputValue: null, remainingMs: 0, beats: 0, beatAgeMs: 0, materialized: false, foldProgress: 0, locked: false, bridgeAngle: 0, lockedAgeMs: 0, docked: false, departureReady: false, reboardRequired: false, activationBounds: null, ...patch }
}
function state(patch: Partial<DesktopState> = {}): DesktopState {
  return { phase: 'playing', paused: false, tick: 0, fixedStep: 1 / 120, elapsedSeconds: 0, attempts: 1, deaths: 0, player: { x: 64, y: 512, velocityX: 0, velocityY: 0, grounded: true }, checkpoints: [], mechanisms: [], nearbyStations: [], riddenTransport: null, station: null, inputs: [], ...patch }
}
beforeEach(() => {
  vi.stubGlobal('PointerEvent', class extends MouseEvent { pointerId: number; constructor(type: string, init: PointerEventInit = {}) { super(type, init); this.pointerId = init.pointerId ?? 1 } })
  HTMLButtonElement.prototype.setPointerCapture = vi.fn()
})
afterEach(() => { cleanup(); vi.unstubAllGlobals(); vi.restoreAllMocks() })

describe('direct sensor input', () => {
  it('starts heading from the first cardinal or angle operation without an enable checkbox', () => {
    const send = vi.fn()
    render(<SensorControls level={level([entity('compassBeacon', 'compass')], [{ id: 'compass', source: 'heading', fallback: 'dial' }])} state={state()} disabled={false} send={send} />)
    expect(screen.queryByRole('checkbox', { name: /^Enable / })).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: /Magnetic heading.*Elsewhere/ }))
    expect(screen.getByRole('button', { name: 'East' })).toBeEnabled()
    fireEvent.click(screen.getByRole('button', { name: 'East' }))
    expect(send).toHaveBeenLastCalledWith({ type: 'input', source: 'heading', enabled: true, value: 250 })
    fireEvent.change(screen.getByRole('slider', { name: 'Magnetic heading angle' }), { target: { value: '270' } })
    expect(send).toHaveBeenLastCalledWith({ type: 'input', source: 'heading', enabled: true, value: 750 })
  })

  it('starts a pulse in one action and stops pulse channels without an invalid value command', () => {
    const send = vi.fn()
    const document = level([entity('rhythmLock', 'beats')], [{ id: 'beats', source: 'audioPulse', fallback: 'pulse' }])
    render(<SensorControls level={document} state={state({ inputs: [{ source: 'audioPulse', enabled: true, value: 0 }] })} disabled={false} send={send} />)
    fireEvent.click(screen.getByRole('button', { name: 'Send Sound rhythm' }))
    expect(send).toHaveBeenLastCalledWith({ type: 'input', source: 'audioPulse', enabled: true, pulse: true })
    fireEvent.click(screen.getByRole('button', { name: 'Stop Sound rhythm' }))
    expect(send).toHaveBeenLastCalledWith({ type: 'input', source: 'audioPulse', enabled: false })
    fireEvent.click(screen.getByRole('button', { name: 'Stop all sensor input' }))
    expect(send).toHaveBeenLastCalledWith({ type: 'input', source: 'audioPulse', enabled: false })
  })

  it('holds tilt without pausing and releases, cancels or blurs only its own sensor intent', () => {
    const send = vi.fn()
    render(<SensorControls level={level([entity('railPlatform', 'rail')], [{ id: 'rail', source: 'tiltX', fallback: 'slider' }])} state={state({ inputs: [{ source: 'tiltX', enabled: true, value: 0 }] })} disabled={false} send={send} />)
    const left = screen.getByRole('button', { name: /Tilt left/ }); const right = screen.getByRole('button', { name: /Tilt right/ })
    fireEvent.pointerDown(left, { pointerId: 3, button: 0 })
    expect(send).toHaveBeenLastCalledWith({ type: 'input', source: 'tiltX', enabled: true, value: -700 })
    fireEvent.pointerUp(left, { pointerId: 3 })
    expect(send).toHaveBeenLastCalledWith({ type: 'input', source: 'tiltX', enabled: true, value: 0 })
    fireEvent.pointerDown(right, { pointerId: 4, button: 0 }); fireEvent.pointerCancel(right, { pointerId: 4 })
    expect(send).toHaveBeenLastCalledWith({ type: 'input', source: 'tiltX', enabled: false, value: 0 })
    fireEvent.keyDown(right, { code: 'Space' }); fireEvent.keyUp(right, { code: 'Space' })
    expect(send).toHaveBeenLastCalledWith({ type: 'input', source: 'tiltX', enabled: true, value: 0 })
    fireEvent.keyDown(left, { code: 'Enter' }); fireEvent.blur(left)
    expect(send).toHaveBeenLastCalledWith({ type: 'input', source: 'tiltX', enabled: false, value: 0 })
    expect(send.mock.calls.some(([command]) => command.type === 'pause' || command.type === 'advance')).toBe(false)
  })

  it('clears held tilt on pause and unmount, with no late release that re-enables input', () => {
    const send = vi.fn()
    const document = level([entity('railPlatform', 'rail')], [{ id: 'rail', source: 'tiltX', fallback: 'slider' }])
    const current = state({ inputs: [{ source: 'tiltX', enabled: true, value: 700 }] })
    const { rerender, unmount } = render(<SensorControls level={document} state={current} disabled={false} send={send} />)
    const right = screen.getByRole('button', { name: /Tilt right/ })
    fireEvent.keyDown(right, { code: 'Enter' })
    rerender(<SensorControls level={document} state={{ ...current, paused: true }} disabled={true} send={send} />)
    expect(send).toHaveBeenLastCalledWith({ type: 'input', source: 'tiltX', enabled: false, value: 0 })
    const calls = send.mock.calls.length
    fireEvent.keyUp(right, { code: 'Enter' })
    expect(send).toHaveBeenCalledTimes(calls)
    rerender(<SensorControls level={document} state={current} disabled={false} send={send} />)
    fireEvent.pointerDown(right, { pointerId: 8, button: 0 }); unmount()
    expect(send).toHaveBeenLastCalledWith({ type: 'input', source: 'tiltX', enabled: false, value: 0 })
  })

  it('lists every shared-channel target with its own action, location, feedback and help', () => {
    const first = entity('compassBeacon', 'shared'); const second = entity('compassBeacon', 'shared', 10)
    const third = entity('compassBeacon', 'other', 18)
    const onHelp = vi.fn()
    const current = state({ nearbyStations: [first.id], mechanisms: [mechanism(first.id, { inputValue: 250, progress: .375 }), mechanism(second.id), mechanism(third.id, { active: true, locked: true })] })
    render(<SensorControls level={level([first, second, third], [{ id: 'shared', source: 'heading', fallback: 'dial' }, { id: 'other', source: 'heading', fallback: 'dial' }])} state={current} disabled={false} send={vi.fn()} onHelp={onHelp} />)
    expect(screen.getByText('3 linked objects · 1 receiving input')).toBeInTheDocument()
    expect(screen.getAllByText('Shares this channel with 1 other object.')).toHaveLength(2)
    expect(screen.getByText('Compass windmill (4, 6)', { selector: '.sensor-responder-heading' })).toBeInTheDocument()
    expect(screen.getByText('Compass windmill (10, 6)', { selector: '.sensor-responder-heading' })).toBeInTheDocument()
    expect(screen.getByText('Compass windmill (18, 6)', { selector: '.sensor-responder-heading' })).toBeInTheDocument()
    expect(screen.getByText('Hold steady · 38%')).toBeInTheDocument()
    expect(screen.getByRole('progressbar', { name: 'Compass windmill (4, 6) Activation progress' })).toHaveAttribute('value', '0.375')
    expect(screen.getByText('Move into the Marked shore on solid ground', { selector: '.sensor-responder-summary' })).toBeVisible()
    expect(screen.getByText('Activated', { selector: '.sensor-responder-summary' })).toBeVisible()
    expect(screen.getAllByText('Face 90° (±54°) for 0.8 s.')).toHaveLength(3)
    fireEvent.click(screen.getAllByRole('button', { name: 'Help: Compass windmill' })[0])
    expect(onHelp).toHaveBeenCalledWith('mechanism-compassBeacon')
  })

  it('uses the aboard control for a shared vehicle source and stops both owners explicitly', () => {
    const elevator: LevelEntity = { ...entity('tiltElevator', 'shared'), definitionVersion: 1 }
    const legacyWind: LevelEntity = { ...entity('windField', 'shared', 10), definitionVersion: 1 }
    const send = vi.fn()
    render(<SensorControls level={level([elevator, legacyWind], [{ id: 'shared', source: 'tiltY', fallback: 'slider' }])} state={state({ inputs: [{ source: 'tiltY', enabled: true, value: 0 }], riddenTransport: { id: elevator.id, kind: 'tiltElevator', source: 'tiltY', docked: true, departureReady: false, reboardRequired: false, enabled: true, value: 0 } })} disabled={false} send={send} />)
    expect(within(screen.getByRole('group', { name: 'Forward/back tilt' })).queryByRole('slider')).not.toBeInTheDocument()
    expect(screen.getByText('Waiting for neutral · keep the boarding input centred')).toBeInTheDocument()
    expect(screen.getByText('Folded wind (10, 6)', { selector: '.sensor-responder-heading' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Stop all sensor input' }))
    expect(send).toHaveBeenCalledWith({ type: 'transport', id: elevator.id, value: 0 })
    expect(send).toHaveBeenLastCalledWith({ type: 'input', source: 'tiltY', enabled: false, value: 0 })
  })
  it('keeps a shared held source available when entering and jumping over an automatic elevator', () => {
    const elevator = { ...entity('tiltElevator', 'shared'), activation: null }
    const otherElevator = { ...entity('tiltElevator', 'shared', 10), activation: null }
    const send = vi.fn()
    const document = level([elevator, otherElevator], [{ id: 'shared', source: 'tiltY', fallback: 'slider' }])
    const current = state({ inputs: [{ source: 'tiltY', enabled: true, value: 700 }], eligibleMovingIds: [otherElevator.id], needsFreshInputIds: [], mechanisms: [mechanism(otherElevator.id)] })
    const { rerender, unmount } = render(<SensorControls level={document} state={current} disabled={false} send={send} />)
    const right = screen.getByRole('button', { name: /Tilt forward/ })
    fireEvent.keyDown(right, { code: 'Enter' })
    const aboard = { id: elevator.id, kind: 'tiltElevator' as const, source: 'tiltY' as const, docked: false, departureReady: true, reboardRequired: false, enabled: true, value: 700 }
    rerender(<SensorControls level={document} state={{ ...current, eligibleMovingIds: [otherElevator.id, elevator.id], riddenTransport: aboard, controlledTransport: aboard, mechanisms: [mechanism(otherElevator.id), mechanism(elevator.id, { active: true, activationBounds: { x: 144, y: 64, width: 96, height: 160 } })] }} disabled={false} send={send} />)
    expect(screen.getByRole('slider', { name: 'Forward/back tilt value' })).toBeEnabled()
    expect(screen.getByText('Moving Marked shore: (4.5, 2) · 3 × 5 tiles · follows the platform')).toBeInTheDocument()
    expect(send).toHaveBeenCalledTimes(1)
    rerender(<SensorControls level={document} state={{ ...current, player: { ...current.player, grounded: false }, eligibleMovingIds: [elevator.id], controlledTransport: aboard, mechanisms: [mechanism(elevator.id, { active: true })] }} disabled={false} send={send} />)
    expect(right).toBeEnabled()
    fireEvent.keyDown(right, { code: 'Enter', repeat: true })
    expect(send).toHaveBeenCalledTimes(1)
    fireEvent.keyUp(right, { code: 'Enter' })
    expect(send).toHaveBeenLastCalledWith({ type: 'input', source: 'tiltY', enabled: true, value: 0 })
    unmount()
  })
})


describe('targeted Folded wind controls', () => {
  const wind = (binding: string, x = 4): LevelEntity => ({ ...entity('windField', binding, x), definitionVersion: 2, activation: null })
  it('addresses only the selected eligible wind and releases it before switching', () => {
    const first = wind('shared'), second = wind('shared', 10), outside = wind('shared', 18), rail = entity('railPlatform', 'shared', 24)
    const document = level([first, second, outside, rail], [{ id: 'shared', source: 'tiltX', fallback: 'slider' }]), send = vi.fn()
    const current = state({ eligibleWindIds: [first.id, second.id], controlledWindId: first.id, inputs: [{ source: 'tiltX', enabled: true, value: 0 }], mechanisms: [mechanism(first.id, { inputValue: 0 })] })
    const { rerender, unmount } = render(<SensorControls level={document} state={{ ...current, player: { ...current.player, grounded: false } }} disabled={false} send={send} />)
    const select = screen.getByRole('combobox', { name: 'Wind field to control' }), right = screen.getByRole('button', { name: /Tilt right/ })
    expect(paperOptionLabels(select)).toHaveLength(3)
    expect(paperOptionLabels(select)).not.toContain('Folded wind (18, 6)')
    expect(screen.getByText('Entire wind field / Marked shore: (4, 6) · 4 × 3 tiles')).toBeInTheDocument()
    expect(right).toBeEnabled()
    fireEvent.keyDown(right, { code: 'Enter' })
    expect(send).toHaveBeenLastCalledWith({ type: 'input', source: 'tiltX', targetId: first.id, fresh: true, enabled: true, value: 700 })
    send.mockClear()
    selectPaperOption(select, second.id)
    expect(send.mock.calls.map(([command]) => command)).toEqual([{ type: 'input', targetId: first.id, source: 'tiltX', enabled: false, value: 0 }, { type: 'selectWind', id: second.id }])
    rerender(<SensorControls level={document} state={{ ...current, controlledWindId: second.id, inputs: [{ source: 'tiltX', enabled: false, value: 0 }] }} disabled={false} send={send} />)
    const secondRight = screen.getByRole('button', { name: /Tilt right/ })
    const calls = send.mock.calls.length
    fireEvent.keyUp(right, { code: 'Enter' }); expect(send).toHaveBeenCalledTimes(calls)
    fireEvent.pointerDown(secondRight, { pointerId: 20, button: 0 })
    expect(send).toHaveBeenLastCalledWith({ type: 'input', source: 'tiltX', targetId: second.id, fresh: true, enabled: true, value: 700 })
    unmount(); expect(send).toHaveBeenLastCalledWith({ type: 'input', source: 'tiltX', targetId: second.id, enabled: false, value: 0 })
  })
  it('keeps ordinary source broadcasts but requires a selected owner for wind-only sources', () => {
    const first = wind('shared'), rail = entity('railPlatform', 'shared', 10), send = vi.fn()
    const channels: LevelDocumentV2['channels'] = [{ id: 'shared', source: 'tiltX', fallback: 'slider' }]
    const { rerender } = render(<SensorControls level={level([first], channels)} state={state({ eligibleWindIds: [first.id], controlledWindId: null })} disabled={false} send={send} />)
    expect(screen.queryByRole('slider')).not.toBeInTheDocument()
    rerender(<SensorControls level={level([first, rail], channels)} state={state({ eligibleWindIds: [first.id], controlledWindId: null })} disabled={false} send={send} />)
    fireEvent.change(screen.getByRole('slider'), { target: { value: '-450' } })
    expect(send).toHaveBeenLastCalledWith({ type: 'input', source: 'tiltX', enabled: true, value: -450 })
  })
  it('disables wind selection while a supported rail owns live control, then enables it after departure', () => {
    const first = wind('tilt'), document = level([first], [{ id: 'tilt', source: 'tiltX', fallback: 'slider' }])
    const current = state({ eligibleWindIds: [first.id], controlledWindId: null, riddenMovingId: 'rail-platform' })
    const { rerender } = render(<SensorControls level={document} state={current} disabled={false} send={vi.fn()} />)
    expect(screen.getByRole('combobox', { name: 'Wind field to control' })).toBeDisabled()
    expect(screen.getByText(/The platform beneath you owns live control/)).toBeInTheDocument()
    rerender(<SensorControls level={document} state={{ ...current, riddenMovingId: null }} disabled={false} send={vi.fn()} />)
    expect(screen.getByRole('combobox', { name: 'Wind field to control' })).toBeEnabled()
  })
  it('targets sustained sound and stops the same wind without broadcasting to other sound responders', () => {
    const first = wind('sound'), legacyWind: LevelEntity = { ...entity('windField', 'sound', 10), definitionVersion: 1 }, send = vi.fn()
    render(<SensorControls level={level([first, legacyWind], [{ id: 'sound', source: 'audioLevel', fallback: 'slider' }])} state={state({ eligibleWindIds: [first.id], controlledWindId: first.id, inputs: [{ source: 'audioLevel', enabled: true, value: 500 }] })} disabled={false} send={send} />)
    fireEvent.change(screen.getByRole('slider'), { target: { value: '750' } })
    expect(send).toHaveBeenLastCalledWith({ type: 'input', source: 'audioLevel', targetId: first.id, fresh: true, enabled: true, value: 750 })
    expect(screen.getAllByText(/Sustain sound to increase the wind/)).toHaveLength(2)
    fireEvent.click(screen.getByRole('button', { name: 'Stop all sensor input' }))
    expect(send).toHaveBeenCalledWith({ type: 'input', source: 'audioLevel', targetId: first.id, enabled: false, value: 0 })
    expect(send).toHaveBeenLastCalledWith({ type: 'input', source: 'audioLevel', enabled: false, value: 0 })
  })
  it('can stop a hidden legacy broadcast even when the selected wind input is stopped', () => {
    const first = { ...wind('tilt'), parameters: { ...componentDefaults('windField'), axis: 'vertical' } }, legacy: LevelEntity = { ...entity('windField', 'tilt', 10), definitionVersion: 1 }, send = vi.fn()
    render(<SensorControls level={level([first, legacy], [{ id: 'tilt', source: 'tiltY', fallback: 'slider' }])} state={state({ eligibleWindIds: [first.id], controlledWindId: first.id, hasEnabledInputs: true, inputs: [{ source: 'tiltY', enabled: false, value: 0 }] })} disabled={false} send={send} />)
    expect(screen.getByRole('button', { name: 'Stop all sensor input' })).toBeEnabled()
    expect(screen.getByRole('button', { name: /Forward\/back tilt.*Nearby/ })).toBeDisabled()
    fireEvent.click(screen.getByRole('button', { name: 'Stop all sensor input' }))
    expect(send.mock.calls.map(([command]) => command)).toEqual([{ type: 'input', source: 'tiltY', targetId: first.id, enabled: false, value: 0 }, { type: 'input', source: 'tiltY', enabled: false, value: 0 }])
  })
  it('releases the targeted held input on pause and window blur, with no late keyup rearm', () => {
    const first = wind('tilt'), document = level([first], [{ id: 'tilt', source: 'tiltX', fallback: 'slider' }]), send = vi.fn()
    const current = state({ eligibleWindIds: [first.id], controlledWindId: first.id, inputs: [{ source: 'tiltX', enabled: true, value: 700 }] })
    const { rerender } = render(<SensorControls level={document} state={current} disabled={false} send={send} />)
    let right = screen.getByRole('button', { name: /Tilt right/ })
    fireEvent.keyDown(right, { code: 'Space' })
    fireEvent(window, new Event('blur'))
    expect(send).toHaveBeenLastCalledWith({ type: 'input', source: 'tiltX', targetId: first.id, enabled: false, value: 0 })
    let calls = send.mock.calls.length
    fireEvent.keyUp(right, { code: 'Space' }); expect(send).toHaveBeenCalledTimes(calls)
    fireEvent.keyDown(right, { code: 'Enter' })
    rerender(<SensorControls level={document} state={{ ...current, paused: true }} disabled={true} send={send} />)
    expect(send).toHaveBeenLastCalledWith({ type: 'input', source: 'tiltX', targetId: first.id, enabled: false, value: 0 })
    calls = send.mock.calls.length
    right = screen.getByRole('button', { name: /Tilt right/ })
    fireEvent.keyUp(right, { code: 'Enter' }); expect(send).toHaveBeenCalledTimes(calls)
  })
})

describe('contextual sensor controls', () => {
  function fixture() {
    const rail = entity('railPlatform', 'tilt'), compass = entity('compassBeacon', 'heading', 10)
    const motion = entity('resonanceSwitch', 'motion', 16), rhythm = entity('rhythmLock', 'beats', 22)
    const document = level([rail, compass, motion, rhythm], [
      { id: 'tilt', source: 'tiltX', fallback: 'slider' }, { id: 'heading', source: 'heading', fallback: 'dial' },
      { id: 'motion', source: 'motionPulse', fallback: 'pulse' }, { id: 'beats', source: 'audioPulse', fallback: 'pulse' },
    ])
    return { document, rail, compass, motion, rhythm }
  }
  const order = (container: HTMLElement) => [...container.querySelectorAll('[data-sensor-source]')].map(node => node.getAttribute('data-sensor-source'))

  it('opens nearby shake controls first and keeps distant controls mounted but hidden', () => {
    const { document, motion } = fixture(), send = vi.fn()
    const { container } = render(<SensorControls level={document} state={state({ nearbyStations: [motion.id] })} disabled={false} send={send} />)
    expect(order(container)).toEqual(['motionPulse', 'tiltX', 'heading', 'audioPulse'])
    expect(screen.getByRole('button', { name: 'Send Gentle motion pulse' })).toBeVisible()
    expect(screen.queryByRole('slider', { name: 'Left/right tilt value' })).not.toBeInTheDocument()
    const slider = screen.getByRole('slider', { name: 'Left/right tilt value', hidden: true })
    expect(slider).not.toBeVisible()
    fireEvent.click(screen.getByRole('button', { name: 'Pin Left/right tilt' }))
    expect(screen.getByRole('slider', { name: 'Left/right tilt value' })).toBe(slider)
    expect(screen.getByRole('button', { name: 'Pin Left/right tilt' })).toHaveAttribute('aria-pressed', 'true')
    expect(send).not.toHaveBeenCalled()
  })

  it('focuses a chosen distant mechanism and pins independent controls without changing input ownership', () => {
    const { document, rhythm, motion } = fixture(), send = vi.fn()
    const { container, rerender } = render(<SensorControls level={document} state={state({ nearbyStations: [motion.id] })} disabled={false} send={send} initialFocusedEntityId={rhythm.id} />)
    expect(order(container)[0]).toBe('audioPulse')
    expect(screen.getByRole('combobox', { name: 'Focus mechanism' })).toHaveValue(rhythm.id)
    expect(screen.getByRole('button', { name: 'Send Sound rhythm' })).toBeVisible()
    fireEvent.click(screen.getByRole('button', { name: 'Pin Left/right tilt' }))
    selectPaperOption(screen.getByRole('combobox', { name: 'Focus mechanism' }), '')
    rerender(<SensorControls level={document} state={state()} disabled={false} send={send} />)
    expect(order(container)[0]).toBe('tiltX')
    expect(screen.getByRole('slider', { name: 'Left/right tilt value' })).toBeVisible()
    expect(screen.queryByRole('button', { name: 'Send Sound rhythm' })).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('checkbox', { name: 'Show all controls' }))
    expect(screen.getByRole('button', { name: 'Send Sound rhythm' })).toBeVisible()
    expect(screen.getByRole('slider', { name: 'Magnetic heading angle' })).toBeVisible()
    expect(send).not.toHaveBeenCalled()
  })

  it.each(['pointer', 'keyboard'] as const)('retains channel identity and order while %s tilt is held and nearby mechanisms change', gesture => {
    const { document, rail, motion } = fixture(), send = vi.fn()
    const current = state({ eligibleMovingIds: [rail.id], inputs: [{ source: 'tiltX', enabled: true, value: 700 }] })
    const { container, rerender } = render(<SensorControls level={document} state={current} disabled={false} send={send} />)
    const right = screen.getByRole('button', { name: /Tilt right/ }), originalOrder = order(container)
    if (gesture === 'pointer') fireEvent.pointerDown(right, { pointerId: 51, button: 0 })
    else fireEvent.keyDown(right, { code: 'Space' })
    const callCount = send.mock.calls.length
    rerender(<SensorControls level={document} state={{ ...current, eligibleMovingIds: [], nearbyStations: [motion.id] }} disabled={false} send={send} />)
    expect(order(container)).toEqual(originalOrder)
    expect(screen.getByRole('button', { name: /Tilt right/ })).toBe(right)
    expect(send).toHaveBeenCalledTimes(callCount)
    if (gesture === 'pointer') fireEvent.pointerUp(right, { pointerId: 51 })
    else fireEvent.keyUp(right, { code: 'Space' })
    expect(send).toHaveBeenLastCalledWith({ type: 'input', source: 'tiltX', enabled: true, value: 0 })
  })

  it('does not collapse or reorder keyboard-focused controls when the traveller leaves their area', () => {
    const { document, rail, motion } = fixture()
    const { container, rerender } = render(<SensorControls level={document} state={state({ eligibleMovingIds: [rail.id] })} disabled={false} send={vi.fn()} />)
    const slider = screen.getByRole('slider', { name: 'Left/right tilt value' }), originalOrder = order(container)
    act(() => slider.focus())
    rerender(<SensorControls level={document} state={state({ nearbyStations: [motion.id] })} disabled={false} send={vi.fn()} />)
    expect(slider).toHaveFocus()
    expect(slider).toBeVisible()
    expect(order(container)).toEqual(originalOrder)
    act(() => screen.getByRole('combobox', { name: 'Focus mechanism' }).focus())
    expect(slider).not.toBeVisible()
    expect(order(container)[0]).toBe('motionPulse')
  })

  it('focuses a pointer action and preserves its click target through pointerup on browsers that do not focus buttons', () => {
    const { document, compass, motion } = fixture(), send = vi.fn()
    const current = state({ nearbyStations: [motion.id], inputs: [{ source: 'heading', enabled: true, value: 250 }] })
    const { container, rerender } = render(<SensorControls level={document} state={current} disabled={false} send={send} />)
    act(() => screen.getByRole('slider', { name: 'Magnetic heading angle' }).focus())
    const pulse = screen.getByRole('button', { name: 'Send Gentle motion pulse' }), originalOrder = order(container)
    const pointer = new PointerEvent('pointerdown', { pointerId: 60, button: 0, bubbles: true, cancelable: true })
    fireEvent(pulse, pointer)
    expect(pointer.defaultPrevented).toBe(true)
    expect(pulse).toHaveFocus()
    rerender(<SensorControls level={document} state={state({ nearbyStations: [compass.id] })} disabled={false} send={send} />)
    fireEvent.pointerUp(pulse, { pointerId: 60 })
    expect(order(container)).toEqual(originalOrder)
    expect(pulse).toBeVisible()
    fireEvent.click(pulse)
    expect(send).toHaveBeenCalledExactlyOnceWith({ type: 'input', source: 'motionPulse', enabled: true, pulse: true })
    act(() => screen.getByRole('combobox', { name: 'Focus mechanism' }).focus())
    expect(order(container)[0]).toBe('heading')
  })

  it('protects a collapsed Pin action across pending reprioritization without opening it before click', () => {
    const { document, motion } = fixture(), send = vi.fn()
    const current = state({ nearbyStations: [motion.id], inputs: [{ source: 'heading', enabled: true, value: 250 }] })
    const { container, rerender } = render(<SensorControls level={document} state={current} disabled={false} send={send} />)
    act(() => screen.getByRole('slider', { name: 'Magnetic heading angle' }).focus())
    const originalOrder = order(container)
    rerender(<SensorControls level={document} state={state({ inputs: [{ source: 'tiltX', enabled: true, value: 700 }] })} disabled={false} send={send} />)
    const pin = screen.getByRole('button', { name: 'Pin Sound rhythm' })
    const pointer = new PointerEvent('pointerdown', { pointerId: 61, button: 0, bubbles: true, cancelable: true })
    fireEvent(pin, pointer)
    expect(pointer.defaultPrevented).toBe(true)
    expect(pin).toHaveFocus()
    expect(screen.queryByRole('button', { name: 'Send Sound rhythm' })).not.toBeInTheDocument()
    fireEvent.pointerUp(pin, { pointerId: 61 })
    expect(order(container)).toEqual(originalOrder)
    fireEvent.click(pin)
    expect(pin).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('button', { name: 'Send Sound rhythm' })).toBeVisible()
    expect(send).not.toHaveBeenCalled()
  })

  it('does not send pulse input on pointer cancellation or a secondary pointer action', () => {
    const { document, motion } = fixture(), send = vi.fn()
    render(<SensorControls level={document} state={state({ nearbyStations: [motion.id] })} disabled={false} send={send} />)
    const pulse = screen.getByRole('button', { name: 'Send Gentle motion pulse' })
    fireEvent.pointerDown(pulse, { pointerId: 62, button: 0 })
    fireEvent.pointerCancel(pulse, { pointerId: 62 })
    expect(send).not.toHaveBeenCalled()
    act(() => screen.getByRole('combobox', { name: 'Focus mechanism' }).focus())
    const secondary = new PointerEvent('pointerdown', { pointerId: 63, button: 2, bubbles: true, cancelable: true })
    fireEvent(pulse, secondary)
    expect(secondary.defaultPrevented).toBe(false)
    expect(pulse).not.toHaveFocus()
    expect(send).not.toHaveBeenCalled()
  })

  it('keeps simultaneous running controls visible and stops all sources even when others are collapsed', () => {
    const { document } = fixture(), send = vi.fn()
    render(<SensorControls level={document} state={state({ inputs: [{ source: 'tiltX', enabled: true, value: 700 }, { source: 'heading', enabled: true, value: 250 }] })} disabled={false} send={send} />)
    expect(screen.getByRole('slider', { name: 'Left/right tilt value' })).toBeVisible()
    expect(screen.getByRole('slider', { name: 'Magnetic heading angle' })).toBeVisible()
    expect(screen.queryByRole('button', { name: 'Send Sound rhythm' })).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Stop all sensor input' }))
    expect(send.mock.calls.map(([command]) => command)).toEqual([
      { type: 'input', source: 'tiltX', enabled: false, value: 0 }, { type: 'input', source: 'heading', enabled: false, value: 0 },
      { type: 'input', source: 'motionPulse', enabled: false }, { type: 'input', source: 'audioPulse', enabled: false },
    ])
  })

  it('keeps isolated previews restricted to their source and hides live layout tools', () => {
    const { document, rhythm } = fixture()
    const { container } = render(<SensorControls level={document} state={state({ paused: true, station: { id: rhythm.id, source: 'audioPulse', tick: 1, canConfirm: false, ready: false } })} disabled={false} send={vi.fn()} />)
    expect(order(container)).toEqual(['audioPulse'])
    expect(screen.getByRole('button', { name: 'Send Sound rhythm' })).toBeEnabled()
    expect(screen.queryByRole('combobox', { name: 'Focus mechanism' })).not.toBeInTheDocument()
    expect(screen.queryByRole('checkbox', { name: 'Show all controls' })).not.toBeInTheDocument()
  })
})
