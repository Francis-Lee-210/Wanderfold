import { useEffect, useRef } from 'react'
import { CHANNELS, COMPONENTS, isMovingMarkedShore, markedShoreBounds } from '@journalocracy/contracts'
import type { ChannelSource, LevelDocumentV2 } from '@journalocracy/contracts'
import { HelpButton } from '../learn/HelpButton'
import { topicForComponent } from '../learn/topics'
import { headingDirection, requiredSensorAction, sensorFeedback, sensorResponders } from './sensor-feedback'
import type { DesktopCommand, DesktopState } from './types'
import './sensor-controls.css'

export function SensorControls({ level, state, disabled, send, onHelp }: {
  level: LevelDocumentV2; state: DesktopState; disabled: boolean
  send: (command: DesktopCommand) => void; onHelp?: (topic: string) => void
}) {
  const sources = state.station ? [state.station.source] : [...new Set(level.channels.map(channel => channel.source))].filter(source => sensorResponders(level, source).length)
  const enabled = state.inputs.filter(input => input.enabled && sources.includes(input.source))
  return <>
    {!state.station && !!sources.length && <div className="desktop-playtest-live-status">
      <strong>{state.nearbyStations.length || state.eligibleMovingIds?.length ? 'Marked shore reached' : 'Find a Marked shore'}</strong>
      <p>Controls start equivalent phone input immediately. Each object responds within its own Marked shore. Moving platforms keep responding while you jump inside their moving area.</p>
      <button type="button" disabled={disabled || !enabled.length} onClick={() => {
        // Keep aboard ownership: clearing it would automatically re-enable the
        // same vehicle on the next Dart tick. Centre, then disable its input.
        if (state.riddenTransport) send({ type: 'transport', id: state.riddenTransport.id, value: 0 })
        for (const input of enabled) send({ type: 'input', source: input.source, enabled: false, ...(CHANNELS[input.source].signal === 'pulse' ? {} : { value: 0 }) })
      }}>Stop all sensor input</button>
    </div>}
    {!sources.length && <p className="desktop-playtest-muted">This stage uses movement and jumping only.</p>}
    {sources.map(source => <SensorChannel key={source} source={source} level={level} state={state} disabled={disabled} send={send} onHelp={onHelp} />)}
  </>
}

function SensorChannel({ source, level, state, disabled, send, onHelp }: {
  source: ChannelSource; level: LevelDocumentV2; state: DesktopState; disabled: boolean
  send: (command: DesktopCommand) => void; onHelp?: (topic: string) => void
}) {
  const input = state.inputs.find(item => item.source === source)
  const definition = CHANNELS[source]
  const value = input?.value ?? 0
  const targets = sensorResponders(level, source)
  const riddenEntity = level.entities.find(entity => entity.id === state.riddenTransport?.id)
  const aboard = !state.station && state.riddenTransport?.source === source && !!riddenEntity && !isMovingMarkedShore(riddenEntity)
  const directControl = targets.some(entity => isMovingMarkedShore(entity) || (entity.kind !== 'ferryPlatform' && entity.kind !== 'tiltElevator'))
  const canOperate = !disabled && !aboard && (directControl || !!state.station)
  function setValue(next: number) { send({ type: 'input', source, enabled: true, value: next }) }
  const degrees = Math.round(value * .36) % 360
  return <section className="sensor-channel">
    <fieldset className="desktop-playtest-channel" disabled={!canOperate}>
      <legend>{definition.label}</legend>
      {aboard ? <p>The aboard tilt controls operate this shared input.</p> : !directControl && !state.station ? <p>Board a vehicle to use this input.</p> : <>
        {definition.signal === 'pulse' ? <button type="button" className="sensor-pulse-button" onClick={() => send({ type: 'input', source, enabled: true, pulse: true })}>Send {definition.label}</button> : <>
          {source === 'heading' && <div className="sensor-heading-dial" aria-hidden="true"><span className="sensor-heading-north">N</span><span className="sensor-heading-east">E</span><span className="sensor-heading-south">S</span><span className="sensor-heading-west">W</span><span className="sensor-heading-needle" style={{ transform: `rotate(${degrees}deg)` }}>↑</span></div>}
          <label><span>{source === 'heading' ? 'Heading angle' : `${definition.label} value`}</span><input aria-label={source === 'heading' ? 'Magnetic heading angle' : `${definition.label} value`} type="range" min={source === 'heading' ? 0 : definition.min} max={source === 'heading' ? 359 : definition.max} step={1} value={source === 'heading' ? degrees : value} onChange={event => setValue(source === 'heading' ? Math.round(Number(event.target.value) / .36) % 1000 : Number(event.target.value))} /></label>
          <div className="desktop-playtest-input-value"><span>{source === 'heading' ? '0°' : definition.min}</span><output aria-label={`${definition.label} current value`}>{source === 'heading' ? `${degrees}° · ${headingDirection(value)}` : value}</output><span>{source === 'heading' ? '359°' : definition.max}</span></div>
          {source === 'heading' && <div className="desktop-playtest-cardinals">{(['North', 'East', 'South', 'West'] as const).map((label, index) => <button type="button" key={label} onClick={() => setValue(index * 250)}>{label}</button>)}</div>}
          {(source === 'tiltX' || source === 'tiltY') && <TiltButtons source={source} value={value} enabled={input?.enabled ?? false} disabled={!canOperate} send={send} />}
        </>}
        <button type="button" className="sensor-stop-button" disabled={!input?.enabled} onClick={() => send({ type: 'input', source, enabled: false, ...(definition.signal === 'pulse' ? {} : { value: 0 }) })}>Stop {definition.label}</button>
        <p className="sensor-input-status">{input?.enabled ? 'Input running' : 'Input stopped · choose a control to start'}</p>
      </>}
    </fieldset>
    <div className="sensor-responders">
      <strong>{targets.length} responding object{targets.length === 1 ? '' : 's'}</strong>
      <ul>{targets.map(entity => {
        const feedback = sensorFeedback(entity, state)
        const shared = targets.filter(other => other.binding === entity.binding).length
        const mechanism = state.mechanisms.find(item => item.id === entity.id)
        const moving = isMovingMarkedShore(entity)
        const shore = moving && mechanism?.activationBounds ? {
          x: mechanism.activationBounds.x / 32, y: mechanism.activationBounds.y / 32,
          width: mechanism.activationBounds.width / 32, height: mechanism.activationBounds.height / 32,
        } : markedShoreBounds(entity)
        return <li key={entity.id} className="sensor-responder">
          <div className="sensor-responder-heading"><span>{COMPONENTS[entity.kind].label} ({entity.x}, {entity.y})</span>{onHelp && <HelpButton topic={topicForComponent(entity.kind)} onOpen={onHelp} />}</div>
          {shared > 1 && <span className="sensor-shared-binding">Shares this channel with {shared - 1} other object{shared === 2 ? '' : 's'}.</span>}
          <p>{requiredSensorAction(entity)}</p>
          {shore && <p className="sensor-location">{moving ? 'Moving Marked shore' : 'Marked shore'}: ({Number(shore.x.toFixed(1))}, {Number(shore.y.toFixed(1))}) · {shore.width} × {shore.height} tiles{moving && ' · follows the platform'}</p>}
          <div className="sensor-responder-status">
            <div className="sensor-responder-feedback">{feedback.text}</div>
            {feedback.progress != null && <progress aria-label={`${COMPONENTS[entity.kind].label} (${entity.x}, ${entity.y}) ${feedback.progressLabel}`} max={1} value={feedback.progress} />}
          </div>
        </li>
      })}</ul>
    </div>
  </section>
}

function TiltButtons({ source, value, enabled, disabled, send }: { source: 'tiltX' | 'tiltY'; value: number; enabled: boolean; disabled: boolean; send: (command: DesktopCommand) => void }) {
  const owner = useRef<string | null>(null)
  const latestSend = useRef(send)
  useEffect(() => { latestSend.current = send }, [send])
  useEffect(() => { if (!enabled) owner.current = null }, [enabled])
  function press(token: string, next: number) { owner.current = token; send({ type: 'input', source, enabled: true, value: next }) }
  function release(token: string) { if (owner.current === token) { owner.current = null; send({ type: 'input', source, enabled: true, value: 0 }) } }
  function stop() { if (owner.current) { owner.current = null; send({ type: 'input', source, enabled: false, value: 0 }) } }
  useEffect(() => {
    if (disabled && owner.current) { owner.current = null; latestSend.current({ type: 'input', source, enabled: false, value: 0 }) }
  }, [disabled, source])
  useEffect(() => () => { if (owner.current) { owner.current = null; latestSend.current({ type: 'input', source, enabled: false, value: 0 }) } }, [source])
  return <div className="sensor-tilt-buttons">
    {([-1, 0, 1] as const).map(direction => direction === 0 ? <button key={direction} type="button" aria-pressed={value === 0} onClick={() => { owner.current = null; send({ type: 'input', source, enabled: true, value: 0 }) }}>Neutral</button> : <button key={direction} type="button" aria-pressed={Math.sign(value) === direction}
      onPointerDown={event => { if (event.button !== 0) return; event.preventDefault(); event.currentTarget.setPointerCapture(event.pointerId); press(`${direction}:pointer:${event.pointerId}`, direction * 700) }}
      onPointerUp={event => release(`${direction}:pointer:${event.pointerId}`)} onPointerCancel={stop} onLostPointerCapture={stop}
      onKeyDown={event => { if (!['Space', 'Enter'].includes(event.code)) return; event.preventDefault(); if (!event.repeat) press(`${direction}:key:${event.code}`, direction * 700) }}
      onKeyUp={event => { if (!['Space', 'Enter'].includes(event.code)) return; event.preventDefault(); release(`${direction}:key:${event.code}`) }} onBlur={stop}>
      {source === 'tiltX' ? direction < 0 ? '← Tilt left' : 'Tilt right →' : direction < 0 ? '↓ Tilt back' : 'Tilt forward ↑'}
    </button>)}
    <p>Hold a direction with the pointer, Enter or Space. Release returns to neutral.</p>
  </div>
}
