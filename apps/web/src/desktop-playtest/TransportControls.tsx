import { useRef } from 'react'
import type { DesktopCommand, RiddenTransport } from './types'

/** Held UI intent only. Boarding, neutral time and docking stay in Dart. */
export function TransportControls({ transport, disabled, send }: { transport: RiddenTransport; disabled: boolean; send: (command: DesktopCommand) => void }) {
  const owner = useRef<string | null>(null)
  const ferry = transport.kind === 'ferryPlatform'
  function set(value: number | null) { send({ type: 'transport', id: transport.id, value }) }
  function press(token: string, value: number) { owner.current = token; set(value) }
  function release(token: string) { if (owner.current === token) { owner.current = null; set(0) } }
  const status = transport.reboardRequired ? 'Docked. Step onto the shore, then board again to depart.'
    : transport.docked && !transport.departureReady ? 'Keep Neutral briefly to prepare departure.'
      : transport.docked ? 'Ready. Hold a direction to leave this stop.' : 'Release the direction to return to Neutral.'
  return <fieldset className="desktop-playtest-transport" disabled={disabled}>
    <legend>{ferry ? 'Aboard the ferry' : 'Aboard the elevator'}</legend>
    <p>{ferry ? 'Phone tilt left / right moves the ferry.' : 'Phone tilt forward moves up; tilt back moves down.'}</p>
    <p className="desktop-playtest-transport-status" role="status">{status}</p>
    <div className="desktop-playtest-transport-buttons">
      {([-1, 0, 1] as const).map(direction => direction === 0 ? <button key={direction} type="button" aria-pressed={!transport.value} onClick={() => { owner.current = null; set(0) }}>Neutral</button>
        : <button key={direction} type="button" aria-pressed={Math.sign(transport.value) === direction}
          onPointerDown={event => { if (event.button !== 0) return; event.preventDefault(); event.currentTarget.setPointerCapture(event.pointerId); press(`${direction}:pointer:${event.pointerId}`, direction * 700) }}
          onPointerUp={event => release(`${direction}:pointer:${event.pointerId}`)}
          onPointerCancel={event => release(`${direction}:pointer:${event.pointerId}`)}
          onLostPointerCapture={event => release(`${direction}:pointer:${event.pointerId}`)}
          onKeyDown={event => { if (!['Space', 'Enter'].includes(event.code)) return; event.preventDefault(); if (!event.repeat) press(`${direction}:key:${event.code}`, direction * 700) }}
          onKeyUp={event => { if (!['Space', 'Enter'].includes(event.code)) return; event.preventDefault(); release(`${direction}:key:${event.code}`) }}
          onBlur={() => { owner.current = null; set(null) }}>
          {ferry ? direction < 0 ? '← Tilt left' : 'Tilt right →' : direction < 0 ? '↓ Tilt back' : 'Tilt forward ↑'}
        </button>)}
    </div>
    <p className="desktop-playtest-muted">Hold a direction with the pointer or Enter. These are live equivalent controls; the level keeps running.</p>
  </fieldset>
}
