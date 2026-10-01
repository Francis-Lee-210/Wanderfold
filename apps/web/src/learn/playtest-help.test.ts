import { describe, expect, it, vi } from 'vitest'
import { DesktopSession } from '../desktop-playtest/session'
import type { DesktopCommand, DesktopState } from '../desktop-playtest/types'
import { pauseForGuide } from './playtest-help'

function state(): DesktopState { return { phase: 'playing', paused: false, tick: 0, fixedStep: 1 / 120, elapsedSeconds: 0, attempts: 1, deaths: 0, player: { x: 0, y: 0, velocityX: 0, velocityY: 0, grounded: true }, checkpoints: [], mechanisms: [], nearbyStations: [], riddenTransport: null, station: { id: 'prism', source: 'relativeRotation', tick: 0, canConfirm: false, ready: false }, inputs: [{ source: 'relativeRotation', enabled: true, value: 250 }, { source: 'tiltX', enabled: true, value: 700 }] } }
describe('playtest help owns pause and input release', () => {
  it('cancels an unconfirmed station, disables inputs, clears held keys and never resumes', () => {
    let current = state()
    const invoke = vi.fn((command: DesktopCommand) => {
      if (command.type === 'cancel') current = { ...current, station: null }
      if (command.type === 'pause') current = { ...current, paused: command.paused }
      if (command.type === 'input') current = { ...current, inputs: current.inputs.map(input => input.source === command.source ? { ...input, enabled: command.enabled ?? input.enabled } : input) }
      return current
    })
    const session = new DesktopSession({ invoke }); session.key('KeyD', true); session.key('Space', true)
    pauseForGuide(session)
    expect(invoke.mock.calls.slice(1).map(([command]) => command)).toEqual([{ type: 'cancel' }, { type: 'pause', paused: true }, { type: 'input', source: 'relativeRotation', enabled: false }, { type: 'input', source: 'tiltX', enabled: false }])
    expect(session.getSnapshot().paused).toBe(true); expect(session.getSnapshot().station).toBeNull()
    expect(session.getSnapshot().inputs.every(input => !input.enabled)).toBe(true)
    session.command({ type: 'pause', paused: false }); session.advance(1 / 120)
    expect(invoke).toHaveBeenLastCalledWith(expect.objectContaining({ type: 'advance', movement: { horizontal: 0, jumpPressed: false, jumpHeld: false, jumpReleased: false } }))
  })
})
