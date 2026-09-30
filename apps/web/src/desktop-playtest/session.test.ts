import { describe, expect, it, vi } from 'vitest'
import { DesktopSession } from './session'
import type { DesktopCommand, DesktopState } from './types'

function state(overrides: Partial<DesktopState> = {}): DesktopState {
  return {
    phase: 'playing', paused: false, tick: 0, fixedStep: 1 / 120,
    elapsedSeconds: 0, attempts: 1, deaths: 0,
    player: { x: 64, y: 512, velocityX: 0, velocityY: 0, grounded: true },
    checkpoints: [], mechanisms: [], nearbyStations: [], riddenTransport: null, station: null, inputs: [],
    ...overrides,
  }
}

function open(initial: Partial<DesktopState> = {}) {
  let current = state(initial)
  let nextAdvance: Partial<DesktopState> = {}
  const invoke = vi.fn((command: DesktopCommand): DesktopState => {
    if (command.type === 'advance') {
      current = { ...current, tick: current.tick + command.steps, ...nextAdvance }
      nextAdvance = {}
    }
    if (command.type === 'pause') current = { ...current, paused: command.paused }
    if (command.type === 'restart') current = state({ attempts: current.attempts + 1 })
    return current
  })
  const session = new DesktopSession({ invoke })
  const advances = () => invoke.mock.calls.map(([command]) => command).filter(command => command.type === 'advance')
  return { session, invoke, advances, transition: (next: Partial<DesktopState>) => { nextAdvance = next } }
}

describe('desktop movement input and clock boundaries', () => {
  it('retains character movement when a live vehicle direction changes', () => {
    const { session, advances, invoke } = open()
    session.key('KeyD', true)
    session.command({ type: 'transport', id: 'ferry', value: -700 })
    session.advance(1 / 120)
    expect(invoke).toHaveBeenCalledWith({ type: 'transport', id: 'ferry', value: -700 })
    expect(advances()[0].movement.horizontal).toBe(1)
    session.command({ type: 'pause', paused: true })
    session.command({ type: 'pause', paused: false })
    session.advance(1 / 120)
    expect(advances()[1].movement.horizontal).toBe(0)
  })
  it('jumps only with Space and resolves opposite movement keys without a stuck direction', () => {
    const { session, advances } = open()
    expect(session.key('ArrowUp', true)).toBe(false)
    expect(session.key('KeyW', true)).toBe(false)
    session.key('KeyA', true); session.key('ArrowRight', true)
    session.advance(1 / 120)
    expect(advances()[0].movement).toEqual({ horizontal: 0, jumpPressed: false, jumpHeld: false, jumpReleased: false })
    session.key('KeyA', false); session.key('Space', true)
    session.advance(1 / 120)
    expect(advances()[1].movement).toEqual({ horizontal: 1, jumpPressed: true, jumpHeld: true, jumpReleased: false })
  })

  it('retains a press and release before the next tick, then consumes each edge only once', () => {
    const { session, advances } = open()
    session.key('Space', true)
    session.advance(1 / 1000)
    session.key('Space', false)
    session.advance(1 / 1000)
    expect(advances()).toHaveLength(0)
    session.advance(1 / 30)
    expect(advances()).toHaveLength(1)
    expect(advances()[0]).toMatchObject({ steps: 4, movement: { jumpPressed: true, jumpHeld: false, jumpReleased: true } })
    session.advance(1 / 120)
    expect(advances()[1].movement).toMatchObject({ jumpPressed: false, jumpHeld: false, jumpReleased: false })
  })

  it('does not turn a repeated keydown into another jump press', () => {
    const { session, advances } = open()
    session.key('Space', true); session.advance(1 / 120)
    session.key('Space', true); session.advance(1 / 120)
    expect(advances()[1].movement).toMatchObject({ jumpPressed: false, jumpHeld: true })
  })

  it('clears keys and fractional time when focus pauses, and ignores keys pressed while paused', () => {
    const { session, advances } = open()
    session.key('KeyD', true); session.key('Space', true)
    session.advance(1 / 240)
    session.command({ type: 'pause', paused: true })
    session.key('KeyD', true); session.key('Space', true)
    session.advance(30)
    expect(advances()).toHaveLength(0)
    session.command({ type: 'pause', paused: false })
    session.advance(1 / 240)
    expect(advances()).toHaveLength(0)
    session.advance(1 / 240)
    expect(advances()[0]).toMatchObject({ steps: 1, movement: { horizontal: 0, jumpPressed: false, jumpHeld: false, jumpReleased: false } })
  })

  it('requires fresh input after restarting an attempt', () => {
    const { session, advances } = open()
    session.key('ArrowLeft', true); session.key('Space', true)
    session.command({ type: 'restart' })
    session.advance(1 / 120)
    expect(session.getSnapshot().attempts).toBe(2)
    expect(advances()[0].movement).toEqual({ horizontal: 0, jumpPressed: false, jumpHeld: false, jumpReleased: false })
  })

  it('caps a stalled frame at eight steps and discards its remaining catch-up time', () => {
    const { session, advances } = open()
    session.advance(-1)
    expect(advances()).toHaveLength(0)
    session.advance(60)
    expect(advances()[0].steps).toBe(8)
    session.advance(1 / 240)
    expect(advances()).toHaveLength(1)
    session.advance(1 / 240)
    expect(advances()[1].steps).toBe(1)
  })

  it('preserves a fractional tick after an eight-step frame', () => {
    const { session, advances } = open()
    session.advance(8.5 / 120)
    session.advance(.5 / 120)
    expect(advances().map(command => command.steps)).toEqual([8, 1])
    expect(session.getSnapshot().tick).toBe(9)
  })

  it('keeps station timing active while world movement is paused', () => {
    const { session, advances } = open({ paused: true, station: { id: 'bridge', source: 'heading', tick: 0, canConfirm: false, ready: false } })
    session.key('KeyD', true); session.key('Space', true)
    session.advance(1 / 60)
    expect(advances()[0]).toMatchObject({ steps: 2, movement: { horizontal: 0, jumpPressed: false, jumpHeld: false } })
  })

  it('does not carry held movement or jump input across death and checkpoint respawn', () => {
    const { session, advances, transition } = open()
    session.key('KeyD', true); session.key('Space', true)
    transition({ phase: 'respawning', deaths: 1 })
    session.advance(1 / 120)
    session.key('KeyD', true); session.key('Space', true)
    transition({ phase: 'playing' })
    session.advance(1 / 120)
    session.advance(1 / 120)
    expect(advances().slice(1).map(command => command.movement)).toEqual([
      { horizontal: 0, jumpPressed: false, jumpHeld: false, jumpReleased: false },
      { horizontal: 0, jumpPressed: false, jumpHeld: false, jumpReleased: false },
    ])
    session.key('KeyD', true)
    session.advance(1 / 120)
    expect(advances()[3].movement.horizontal).toBe(1)
  })

  it('stops time on completion and disposes exactly once without later runtime calls', () => {
    const { session, invoke, advances, transition } = open()
    const listener = vi.fn(); session.subscribe(listener)
    transition({ phase: 'completed' }); session.advance(1 / 120)
    session.advance(60)
    expect(advances()).toHaveLength(1)
    session.dispose(); session.dispose()
    const callsAtClose = invoke.mock.calls.length
    session.command({ type: 'restart' }); session.key('Space', true); session.advance(1); session.notify()
    expect(invoke.mock.calls.filter(([command]) => command.type === 'dispose')).toHaveLength(1)
    expect(invoke).toHaveBeenCalledTimes(callsAtClose)
    expect(listener).not.toHaveBeenCalled()
  })
})

describe('separate alpine climb intent', () => {
  it('combines Up and Down and clears them on pause without making a ground jump', () => {
    const alpine: NonNullable<DesktopState['alpine']> = { climbing:false,resisting:false,ropeTaut:false,hammerSeconds:0,confirmed:[],anchor:null,storm:null,hazards:[] }
    const { session, invoke } = open({alpine})
    expect(session.key('KeyW',true)).toBe(true)
    session.advance(1/120)
    expect(invoke).toHaveBeenLastCalledWith(expect.objectContaining({climbIntent:-1,movement:expect.objectContaining({jumpPressed:false})}))
    session.key('ArrowDown',true); session.advance(1/120)
    expect(invoke).toHaveBeenLastCalledWith(expect.objectContaining({climbIntent:0}))
    session.command({type:'pause',paused:true}); session.command({type:'pause',paused:false}); session.advance(1/120)
    expect(invoke).toHaveBeenLastCalledWith(expect.objectContaining({climbIntent:0}))
  })
})
