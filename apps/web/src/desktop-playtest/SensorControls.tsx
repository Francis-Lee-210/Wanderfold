import { PaperSelect } from '../ui/PaperSelect'
import { useEffect, useRef } from 'react'
import { CHANNELS, COMPONENTS, isMovingMarkedShore, isWindFieldControl, markedShoreBounds } from '@journalocracy/contracts'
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
  const hasEnabledInputs = state.hasEnabledInputs ?? state.inputs.some(input => input.enabled)
  const winds = level.entities.filter(entity => isWindFieldControl(entity) && state.eligibleWindIds?.includes(entity.id))
  const controlledWind = winds.find(entity => entity.id === state.controlledWindId)
  const windSource = level.channels.find(channel => channel.id === controlledWind?.binding)?.source
  const aboardPlatform = !!state.riddenMovingId || !!state.riddenTransport
  function chooseWind(id: string | null) {
    // Release the previous target before changing ownership; a new target needs
    // its own action, including when both winds use the same source.
    if (controlledWind && windSource) send({ type: 'input', targetId: controlledWind.id, source: windSource, enabled: false, value: 0 })
    send({ type: 'selectWind', id })
  }
  return <>
    {!state.station && level.entities.some(isWindFieldControl) && <fieldset className="sensor-wind-target" disabled={disabled || aboardPlatform}>
      <legend>Wind field controls</legend>
      <label><span>Wind field to control</span><PaperSelect aria-label="Wind field to control" value={controlledWind?.id ?? ''} onChange={event => chooseWind(event.target.value || null)}><option value="">No wind selected</option>{winds.map(entity => <option key={entity.id} value={entity.id}>{COMPONENTS[entity.kind].label} ({entity.x}, {entity.y})</option>)}</PaperSelect></label>
      <p>{aboardPlatform ? 'The platform beneath you owns live control. Leave its deck to choose a wind field.' : controlledWind ? 'Controls address this wind only. Release to neutral, or choose another field.' : winds.length ? 'Choose a wind field, then use its input.' : 'Move into a wind field. Its entire rectangle accepts input, including while jumping.'}</p>
    </fieldset>}
    {!state.station && !!sources.length && <div className="desktop-playtest-live-status">
      <strong>{state.nearbyStations.length || state.eligibleMovingIds?.length || winds.length ? 'Marked shore reached' : 'Find a Marked shore'}</strong>
      <p>Controls start equivalent phone input immediately. Each object responds within its own Marked shore. Moving platforms and wind fields keep responding while you jump inside their area.</p>
      <button type="button" disabled={disabled || !hasEnabledInputs} onClick={() => {
        // Keep aboard ownership: clearing it would automatically re-enable the
        // same vehicle on the next Dart tick. Centre, then disable its input.
        if (state.riddenTransport) send({ type: 'transport', id: state.riddenTransport.id, value: 0 })
        if (controlledWind && windSource) send({ type: 'input', source: windSource, targetId: controlledWind.id, enabled: false, value: 0 })
        // The selected wind can hide an earlier broadcast in the snapshot.
        // This explicit all-input command also clears every ordinary source.
        for (const source of sources) send({ type: 'input', source, enabled: false, ...(CHANNELS[source].signal === 'pulse' ? {} : { value: 0 }) })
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
  const controlledWind = targets.find(entity => isWindFieldControl(entity) && entity.id === state.controlledWindId && state.eligibleWindIds?.includes(entity.id))
  const targetId = !state.station ? controlledWind?.id : undefined
  const addressed = targetId ? { targetId, fresh: true } : {}
  const riddenEntity = level.entities.find(entity => entity.id === state.riddenTransport?.id)
  const aboard = !state.station && state.riddenTransport?.source === source && !!riddenEntity && !isMovingMarkedShore(riddenEntity)
  const directControl = targets.some(entity => !isWindFieldControl(entity) && (isMovingMarkedShore(entity) || (entity.kind !== 'ferryPlatform' && entity.kind !== 'tiltElevator')))
  const canOperate = !disabled && !aboard && (!!targetId || directControl || !!state.station)
  function setValue(next: number) { send({ type: 'input', source, ...addressed, enabled: true, value: next }) }
  const degrees = Math.round(value * .36) % 360
  return <section className="sensor-channel">
    <fieldset className="desktop-playtest-channel" disabled={!canOperate}>
      <legend>{definition.label}</legend>
      {aboard ? <p>The aboard tilt controls operate this shared input.</p> : !targetId && !directControl && !state.station ? <p>{targets.some(isWindFieldControl) ? 'Choose an eligible wind field to use this input.' : 'Board a vehicle to use this input.'}</p> : <>
        {targetId && <p>Controlling {COMPONENTS.windField.label} ({controlledWind!.x}, {controlledWind!.y}) only.</p>}
        {definition.signal === 'pulse' ? <button type="button" className="sensor-pulse-button" onClick={() => send({ type: 'input', source, ...addressed, enabled: true, pulse: true })}>Send {definition.label}</button> : <>
          {source === 'heading' && <div className="sensor-heading-dial" aria-hidden="true"><span className="sensor-heading-north">N</span><span className="sensor-heading-east">E</span><span className="sensor-heading-south">S</span><span className="sensor-heading-west">W</span><span className="sensor-heading-needle" style={{ transform: `rotate(${degrees}deg)` }}>↑</span></div>}
          <label><span>{source === 'heading' ? 'Heading angle' : `${definition.label} value`}</span><input aria-label={source === 'heading' ? 'Magnetic heading angle' : `${definition.label} value`} type="range" min={source === 'heading' ? 0 : definition.min} max={source === 'heading' ? 359 : definition.max} step={1} value={source === 'heading' ? degrees : value} onChange={event => setValue(source === 'heading' ? Math.round(Number(event.target.value) / .36) % 1000 : Number(event.target.value))} /></label>
          <div className="desktop-playtest-input-value"><span>{source === 'heading' ? '0°' : definition.min}</span><output aria-label={`${definition.label} current value`}>{source === 'heading' ? `${degrees}° · ${headingDirection(value)}` : value}</output><span>{source === 'heading' ? '359°' : definition.max}</span></div>
          {source === 'heading' && <div className="desktop-playtest-cardinals">{(['North', 'East', 'South', 'West'] as const).map((label, index) => <button type="button" key={label} onClick={() => setValue(index * 250)}>{label}</button>)}</div>}
          {(source === 'tiltX' || source === 'tiltY') && <TiltButtons key={targetId ?? 'broadcast'} source={source} targetId={targetId} value={value} enabled={input?.enabled ?? false} disabled={!canOperate} send={send} />}
        </>}
        <button type="button" className="sensor-stop-button" disabled={!input?.enabled} onClick={() => send({ type: 'input', source, ...(targetId ? { targetId } : {}), enabled: false, ...(definition.signal === 'pulse' ? {} : { value: 0 }) })}>Stop {definition.label}</button>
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
          {shared > 1 && <span className="sensor-shared-binding">{targetId ? entity.id === targetId ? 'This control addresses only this wind.' : 'The selected wind’s input does not operate this object.' : `Shares this channel with ${shared - 1} other object${shared === 2 ? '' : 's'}.`}</span>}
          <p>{requiredSensorAction(entity, source)}</p>
          {shore && <p className="sensor-location">{isWindFieldControl(entity) ? 'Entire wind field / Marked shore' : moving ? 'Moving Marked shore' : 'Marked shore'}: ({Number(shore.x.toFixed(1))}, {Number(shore.y.toFixed(1))}) · {shore.width} × {shore.height} tiles{moving && ' · follows the platform'}</p>}
          <div className="sensor-responder-status">
            <div className="sensor-responder-feedback">{feedback.text}</div>
            {feedback.progress != null && <progress aria-label={`${COMPONENTS[entity.kind].label} (${entity.x}, ${entity.y}) ${feedback.progressLabel}`} max={1} value={feedback.progress} />}
          </div>
        </li>
      })}</ul>
    </div>
  </section>
}

function TiltButtons({ source, targetId, value, enabled, disabled, send }: { source: 'tiltX' | 'tiltY'; targetId?: string; value: number; enabled: boolean; disabled: boolean; send: (command: DesktopCommand) => void }) {
  const owner = useRef<string | null>(null)
  const latestSend = useRef(send)
  useEffect(() => { latestSend.current = send }, [send])
  useEffect(() => { if (!enabled) owner.current = null }, [enabled])
  const addressed = targetId ? { targetId, fresh: true } : {}
  function press(token: string, next: number) { owner.current = token; send({ type: 'input', source, ...addressed, enabled: true, value: next }) }
  function release(token: string) { if (owner.current === token) { owner.current = null; send({ type: 'input', source, ...addressed, enabled: true, value: 0 }) } }
  function stop() { if (owner.current) { owner.current = null; send({ type: 'input', source, ...(targetId ? { targetId } : {}), enabled: false, value: 0 }) } }
  useEffect(() => {
    if (disabled && owner.current) { owner.current = null; latestSend.current({ type: 'input', source, ...(targetId ? { targetId } : {}), enabled: false, value: 0 }) }
  }, [disabled, source, targetId])
  useEffect(() => () => { if (owner.current) { owner.current = null; latestSend.current({ type: 'input', source, ...(targetId ? { targetId } : {}), enabled: false, value: 0 }) } }, [source, targetId])
  useEffect(() => {
    const blur = () => { if (owner.current) { owner.current = null; latestSend.current({ type: 'input', source, ...(targetId ? { targetId } : {}), enabled: false, value: 0 }) } }
    window.addEventListener('blur', blur)
    return () => window.removeEventListener('blur', blur)
  }, [source, targetId])
  return <div className="sensor-tilt-buttons">
    {([-1, 0, 1] as const).map(direction => direction === 0 ? <button key={direction} type="button" aria-pressed={value === 0} onClick={() => { owner.current = null; send({ type: 'input', source, ...addressed, enabled: true, value: 0 }) }}>Neutral</button> : <button key={direction} type="button" aria-pressed={Math.sign(value) === direction}
      onPointerDown={event => { if (event.button !== 0) return; event.preventDefault(); event.currentTarget.setPointerCapture(event.pointerId); press(`${direction}:pointer:${event.pointerId}`, direction * 700) }}
      onPointerUp={event => release(`${direction}:pointer:${event.pointerId}`)} onPointerCancel={stop} onLostPointerCapture={stop}
      onKeyDown={event => { if (!['Space', 'Enter'].includes(event.code)) return; event.preventDefault(); if (!event.repeat) press(`${direction}:key:${event.code}`, direction * 700) }}
      onKeyUp={event => { if (!['Space', 'Enter'].includes(event.code)) return; event.preventDefault(); release(`${direction}:key:${event.code}`) }} onBlur={stop}>
      {source === 'tiltX' ? direction < 0 ? '← Tilt left' : 'Tilt right →' : direction < 0 ? '↓ Tilt back' : 'Tilt forward ↑'}
    </button>)}
    <p>Hold a direction with the pointer, Enter or Space. Release returns to neutral.</p>
  </div>
}
