import { selectPaperOption, paperOptionLabels } from '../test/paper-select'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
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
    expect(screen.queryByRole('checkbox')).not.toBeInTheDocument()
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
    expect(screen.getByText('3 responding objects')).toBeInTheDocument()
    expect(screen.getAllByText('Shares this channel with 1 other object.')).toHaveLength(2)
    expect(screen.getByText('Compass windmill (4, 6)')).toBeInTheDocument()
    expect(screen.getByText('Compass windmill (10, 6)')).toBeInTheDocument()
    expect(screen.getByText('Compass windmill (18, 6)')).toBeInTheDocument()
    expect(screen.getByText('Hold steady · 38%')).toBeInTheDocument()
    expect(screen.getByRole('progressbar', { name: 'Compass windmill (4, 6) Activation progress' })).toHaveAttribute('value', '0.375')
    expect(screen.getByText('Move into the Marked shore on solid ground')).toBeInTheDocument()
    expect(screen.getByText('Activated')).toBeInTheDocument()
    expect(screen.getAllByText('Face 90° (±54°) for 0.8 s.')).toHaveLength(3)
    fireEvent.click(screen.getAllByRole('button', { name: 'Help: Compass windmill' })[0])
    expect(onHelp).toHaveBeenCalledWith('mechanism-compassBeacon')
  })

  it('uses the aboard control for a shared vehicle source and stops both owners explicitly', () => {
    const ferry: LevelEntity = { ...entity('ferryPlatform', 'shared'), definitionVersion: 1 }; const rail = entity('railPlatform', 'shared', 10)
    const send = vi.fn()
    render(<SensorControls level={level([ferry, rail], [{ id: 'shared', source: 'tiltX', fallback: 'slider' }])} state={state({ inputs: [{ source: 'tiltX', enabled: true, value: 0 }], riddenTransport: { id: ferry.id, kind: 'ferryPlatform', source: 'tiltX', docked: true, departureReady: false, reboardRequired: false, enabled: true, value: 0 } })} disabled={false} send={send} />)
    expect(within(screen.getByRole('group', { name: 'Left/right tilt' })).queryByRole('slider')).not.toBeInTheDocument()
    expect(screen.getByText('Waiting for neutral · keep the boarding input centred')).toBeInTheDocument()
    expect(screen.getByText('Tilt rail (10, 6)')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Stop all sensor input' }))
    expect(send).toHaveBeenCalledWith({ type: 'transport', id: ferry.id, value: 0 })
    expect(send).toHaveBeenLastCalledWith({ type: 'input', source: 'tiltX', enabled: false, value: 0 })
  })
  it('keeps a shared held source available when entering and jumping over an automatic ferry', () => {
    const ferry = { ...entity('ferryPlatform', 'shared'), activation: null }
    const rail = { ...entity('railPlatform', 'shared', 10), activation: null }
    const send = vi.fn()
    const document = level([ferry, rail], [{ id: 'shared', source: 'tiltX', fallback: 'slider' }])
    const current = state({ inputs: [{ source: 'tiltX', enabled: true, value: 700 }], eligibleMovingIds: [rail.id], needsFreshInputIds: [], mechanisms: [mechanism(rail.id)] })
    const { rerender, unmount } = render(<SensorControls level={document} state={current} disabled={false} send={send} />)
    const right = screen.getByRole('button', { name: /Tilt right/ })
    fireEvent.keyDown(right, { code: 'Enter' })
    const aboard = { id: ferry.id, kind: 'ferryPlatform' as const, source: 'tiltX' as const, docked: false, departureReady: true, reboardRequired: false, enabled: true, value: 700 }
    rerender(<SensorControls level={document} state={{ ...current, eligibleMovingIds: [rail.id, ferry.id], riddenTransport: aboard, controlledTransport: aboard, mechanisms: [mechanism(rail.id), mechanism(ferry.id, { active: true, activationBounds: { x: 144, y: 64, width: 96, height: 160 } })] }} disabled={false} send={send} />)
    expect(screen.getByRole('slider', { name: 'Left/right tilt value' })).toBeEnabled()
    expect(screen.getByText('Moving Marked shore: (4.5, 2) · 3 × 5 tiles · follows the platform')).toBeInTheDocument()
    expect(send).toHaveBeenCalledTimes(1)
    rerender(<SensorControls level={document} state={{ ...current, player: { ...current.player, grounded: false }, eligibleMovingIds: [ferry.id], controlledTransport: aboard, mechanisms: [mechanism(ferry.id, { active: true })] }} disabled={false} send={send} />)
    expect(right).toBeEnabled()
    fireEvent.keyDown(right, { code: 'Enter', repeat: true })
    expect(send).toHaveBeenCalledTimes(1)
    fireEvent.keyUp(right, { code: 'Enter' })
    expect(send).toHaveBeenLastCalledWith({ type: 'input', source: 'tiltX', enabled: true, value: 0 })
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
    const first = wind('sound'), bellows = entity('echoBellows', 'sound', 10), send = vi.fn()
    render(<SensorControls level={level([first, bellows], [{ id: 'sound', source: 'audioLevel', fallback: 'slider' }])} state={state({ eligibleWindIds: [first.id], controlledWindId: first.id, inputs: [{ source: 'audioLevel', enabled: true, value: 500 }] })} disabled={false} send={send} />)
    fireEvent.change(screen.getByRole('slider'), { target: { value: '750' } })
    expect(send).toHaveBeenLastCalledWith({ type: 'input', source: 'audioLevel', targetId: first.id, fresh: true, enabled: true, value: 750 })
    expect(screen.getByText(/Sustain sound to increase the wind/)).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Stop all sensor input' }))
    expect(send).toHaveBeenCalledWith({ type: 'input', source: 'audioLevel', targetId: first.id, enabled: false, value: 0 })
    expect(send).toHaveBeenLastCalledWith({ type: 'input', source: 'audioLevel', enabled: false, value: 0 })
  })
  it('can stop a hidden legacy broadcast even when the selected wind input is stopped', () => {
    const first = { ...wind('tilt'), parameters: { ...componentDefaults('windField'), axis: 'vertical' } }, legacy: LevelEntity = { ...entity('windField', 'tilt', 10), definitionVersion: 1 }, send = vi.fn()
    render(<SensorControls level={level([first, legacy], [{ id: 'tilt', source: 'tiltY', fallback: 'slider' }])} state={state({ eligibleWindIds: [first.id], controlledWindId: first.id, hasEnabledInputs: true, inputs: [{ source: 'tiltY', enabled: false, value: 0 }] })} disabled={false} send={send} />)
    expect(screen.getByRole('button', { name: 'Stop all sensor input' })).toBeEnabled()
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
