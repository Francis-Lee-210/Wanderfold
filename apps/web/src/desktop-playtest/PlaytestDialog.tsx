import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { createPortal } from 'react-dom'
import { CHANNELS, COMPONENTS } from '@journalocracy/contracts'
import type { LevelDocumentV2, LevelEntity } from '@journalocracy/contracts'
import { loadDesktopRuntime } from './runtime'
import { DesktopSession } from './session'
import { renderDesktopPlaytest } from './renderer'
import { TransportControls } from './TransportControls'
import type { DesktopCommand } from './types'
import './desktop-playtest.css'
import { GuideSidebar } from '../learn/GuideSidebar'
import { HelpButton } from '../learn/HelpButton'
import { topicForComponent } from '../learn/topics'
import { pauseForGuide } from '../learn/playtest-help'

export default function PlaytestDialog({ document: level, onClose }: { document: LevelDocumentV2; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [session, setSession] = useState<DesktopSession | null>(null)
  const [error, setError] = useState('')
  const [retry, setRetry] = useState(0)
  useEffect(() => {
    const previous = document.activeElement
    const node = dialog.current!
    node.showModal()
    return () => { node.close(); if (previous instanceof HTMLElement && previous.isConnected) previous.focus() }
  }, [])
  useEffect(() => {
    let cancelled = false
    let current: DesktopSession | undefined
    void loadDesktopRuntime().then(create => {
      if (cancelled) return
      current = new DesktopSession(create(level)); setSession(current)
    }).catch(failure => { if (!cancelled) setError(failure instanceof Error ? failure.message : 'The player could not start.') })
    return () => { cancelled = true; current?.dispose() }
  }, [level, retry])
  return createPortal(<dialog ref={dialog} className="desktop-playtest-dialog" aria-labelledby="desktop-playtest-title" onCancel={event => { event.preventDefault(); session?.command({ type: 'pause', paused: true }) }}>
    <header className="desktop-playtest-header"><div><span className="desktop-playtest-eyebrow">DESKTOP PLAYTEST · CURRENT DRAFT</span><h2 id="desktop-playtest-title">{level.title}</h2></div><button onClick={onClose}>Return to editor ↗</button></header>
    {session ? <PlaytestRun level={level} session={session} /> : <div className="desktop-playtest-loading" role={error ? 'alert' : 'status'}><p>{error || 'Preparing your stage…'}</p>{error && <button onClick={() => { setError(''); setRetry(value => value + 1) }}>Retry loading</button>}</div>}
    <footer className="desktop-playtest-footer">A / D or ← / → move · Space jumps{level.entities.some(e => e.kind === 'climbWall') && ' · W / S or ↑ / ↓ climb'} · R restarts · Escape pauses · E focuses sensor controls</footer>
  </dialog>, document.body)
}

function PlaytestRun({ level, session }: { level: LevelDocumentV2; session: DesktopSession }) {
  const state = useSyncExternalStore(session.subscribe, session.getSnapshot)
  const canvas = useRef<HTMLCanvasElement>(null)
  const controls = useRef<HTMLElement>(null)
  const [error, setError] = useState('')
  const [help, setHelp] = useState<string | null>(null)
  function openGuide(id: string) { pauseForGuide(session); setHelp(id) }
  const sources = [...new Set(level.channels.map(channel => channel.source))]
  const hasTransport = level.entities.some(entity => entity.kind === 'ferryPlatform' || entity.kind === 'tiltElevator')
  const otherSources = sources.filter(source => level.entities.some(entity => entity.kind !== 'ferryPlatform' && entity.kind !== 'tiltElevator' && level.channels.find(channel => channel.id === entity.binding)?.source === source))
  const activeEntity = level.entities.find(entity => entity.id === state.station?.id)
  function send(command: DesktopCommand, focus = false) {
    try { session.command(command); setError(''); if (focus) canvas.current?.focus() }
    catch (failure) { setError(failure instanceof Error ? failure.message : 'This action could not finish.') }
  }
  useEffect(() => {
    const node = canvas.current!
    const root = node.closest('dialog')!
    const ctx = node.getContext('2d')
    if (!ctx) return
    let size = { width: node.clientWidth || 768, height: node.clientHeight || 432 }
    let ratio = 1
    const resize = () => {
      size = { width: Math.max(1, node.clientWidth), height: Math.max(1, node.clientHeight) }
      ratio = Math.min(window.devicePixelRatio || 1, 2)
      node.width = Math.round(size.width * ratio); node.height = Math.round(size.height * ratio)
    }
    const observer = new ResizeObserver(resize); observer.observe(node); resize()
    let frame = 0; let last = 0; let published = 0; let failed = false
    const animate = (now: number) => {
      try {
        session.advance(last ? (now - last) / 1000 : 0)
        const current = session.getSnapshot()
        last = current.paused && !current.station ? 0 : now
        ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
        renderDesktopPlaytest(ctx, size, level, session.getSnapshot())
        if (now - published >= 100) { session.notify(); published = now }
        frame = requestAnimationFrame(animate)
      } catch (failure) {
        failed = true
        session.command({ type: 'pause', paused: true })
        setError(failure instanceof Error ? failure.message : 'The player stopped unexpectedly. Return to the editor and reopen it.')
      }
    }
    const pause = () => { last = 0; session.command({ type: 'pause', paused: true }) }
    const unsubscribeClock = session.subscribe(() => {
      const current = session.getSnapshot()
      if (current.paused && !current.station) last = 0
    })
    const visibility = () => { if (document.hidden) pause() }
    const keydown = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey || failed) return
      const target = event.target
      if (root.querySelector('.guide-sidebar')) return
      if (target instanceof HTMLElement && target.closest('input, select, textarea, button, a')) return
      if (session.key(event.code, true)) { event.preventDefault(); event.stopPropagation() }
      else if (!event.repeat && event.code === 'KeyR') { event.preventDefault(); event.stopPropagation(); session.command({ type: 'restart' }) }
      else if (!event.repeat && event.code === 'KeyE') {
        event.preventDefault(); event.stopPropagation(); controls.current?.focus()
      }
    }
    const keyup = (event: KeyboardEvent) => {
      const handled = session.key(event.code, false)
      const interactive = event.target instanceof HTMLElement && event.target.closest('input, select, textarea, button, a')
      if (handled && !interactive) { event.preventDefault(); event.stopPropagation() }
    }
    root.addEventListener('keydown', keydown); root.addEventListener('keyup', keyup)
    window.addEventListener('blur', pause); document.addEventListener('visibilitychange', visibility)
    node.focus()
    if (document.hidden || !document.hasFocus()) pause()
    frame = requestAnimationFrame(animate)
    return () => {
      cancelAnimationFrame(frame); observer.disconnect(); unsubscribeClock(); session.clearKeys()
      root.removeEventListener('keydown', keydown); root.removeEventListener('keyup', keyup)
      window.removeEventListener('blur', pause); document.removeEventListener('visibilitychange', visibility)
    }
  }, [level, session])
  const paused = state.paused && !state.station
  return <>
    {help && <GuideSidebar topicId={help} onTopic={setHelp} onClose={() => setHelp(null)} />}
    <div className="desktop-playtest-body">
      <section className="desktop-playtest-stage">
        <div className="desktop-playtest-runbar"><span role="status">{state.phase === 'completed' ? 'Light restored' : state.station ? 'Isolated sensor preview' : paused ? 'Paused' : state.phase === 'respawning' ? 'Returning to your checkpoint…' : 'Playing'} · Attempt {state.attempts} · {state.elapsedSeconds.toFixed(1)} s</span><div><HelpButton topic="playtest" label="Help: desktop playtest" onOpen={openGuide} /><button disabled={!!help || !!state.station || state.phase === 'completed'} onClick={() => send({ type: 'pause', paused: !state.paused }, state.paused)}>{paused ? 'Resume' : 'Pause'}</button><button disabled={!!help} onClick={() => send({ type: 'restart' }, true)}>Restart</button></div></div>
        <div className="desktop-playtest-scene"><canvas ref={canvas} tabIndex={0} aria-label={level.entities.some(e => e.kind === 'climbWall') ? 'Playable level. A or D to move, Space to jump. W or S to climb an alpine wall.' : 'Playable level. A or D to move, Space to jump.'} onPointerDown={() => canvas.current?.focus()} />
          {(paused || state.phase === 'completed') && <div className="desktop-playtest-overlay"><div><h3>{state.phase === 'completed' ? 'Light restored' : 'Paused'}</h3><p>{state.phase === 'completed' ? `${state.attempts} attempt${state.attempts === 1 ? '' : 's'} · ${state.deaths} deaths · ${state.elapsedSeconds.toFixed(1)} seconds` : 'Continue when you are ready.'}</p><button className="primary-button" disabled={!!help} onClick={() => send(state.phase === 'completed' ? { type: 'restart' } : { type: 'pause', paused: false }, true)}>{state.phase === 'completed' ? 'Play again' : 'Continue'}</button></div></div>}
        </div>
        <div className="desktop-playtest-caption"><span>{state.alpine?.ropeTaut ? 'Rope holding · Up to regain the wall' : state.alpine?.climbing ? 'Climbing · short sound sets the nearest piton' : state.alpine?.storm ? state.alpine.resisting ? 'Voice steady · walk uphill on the snow slope' : 'On the slope · sustain sound to resist downhill wind' : 'Playing the draft as it was when you opened this player.'}</span><span>{state.checkpoints.length} checkpoint{state.checkpoints.length === 1 ? '' : 's'} reached</span></div>
      </section>
      <aside ref={controls} tabIndex={-1} className="desktop-playtest-controls" aria-label="Author sensor controls">
        <div className="guide-heading"><h3>{activeEntity ? `Preview · ${COMPONENTS[activeEntity.kind].label}` : 'Author sensor controls'}</h3><HelpButton topic={activeEntity ? topicForComponent(activeEntity.kind) : 'activation'} onOpen={openGuide} /></div>
        <p>{activeEntity ? 'The traveller is paused. Only this mechanism and its linked response are previewed.' : 'Equivalent phone input, directly in the running stage.'}</p>
        {!state.station && state.riddenTransport && <TransportControls key={state.riddenTransport.id} transport={state.riddenTransport} disabled={paused || state.phase !== 'playing'} send={send} />}
        {!state.station && hasTransport && !state.riddenTransport && <p className="desktop-playtest-boarding">Board a ferry or elevator to use its live tilt controls.</p>}
        {activeEntity ? <section className="desktop-playtest-station"><p>{stationHint(activeEntity)}</p><div className="desktop-playtest-station-progress">{state.station?.ready ? 'Ready to keep' : 'Adjust the input and hold the target.'}</div><button className="primary-button" disabled={!state.station?.canConfirm} onClick={() => send({ type: 'confirm' }, true)}>Keep result & play</button><button onClick={() => send({ type: 'cancel' }, true)}>Cancel preview</button></section> : <>
          {!!otherSources.length && <div className="desktop-playtest-live-status">
            <strong>{state.nearbyStations.length ? 'Marked shore reached' : 'Find a gold Marked shore'}</strong>
            <p>{state.nearbyStations.length ? state.nearbyStations.map(id => { const entity = level.entities.find(item => item.id === id)!; return `${COMPONENTS[entity.kind].label} (${entity.x}, ${entity.y})` }).join(' · ') : 'Walk into the gold area on solid ground. Enabled inputs apply while you play.'}</p>
            <button disabled={paused || !state.inputs.some(input => input.enabled && otherSources.includes(input.source) && input.source !== state.riddenTransport?.source)} onClick={() => { for (const source of otherSources) if (source !== state.riddenTransport?.source) send({ type: 'input', source, enabled: false }) }}>Stop all sensor input</button>
          </div>}
        </>}
        {!sources.length && <p className="desktop-playtest-muted">This stage uses movement and jumping only.</p>}
        {(state.station ? [state.station.source] : otherSources.filter(source => source !== state.riddenTransport?.source)).map(source => {
          const input = state.inputs.find(item => item.source === source)
          const definition = CHANNELS[source]
          const disabled = paused || state.phase !== 'playing'
          return <fieldset key={source} className="desktop-playtest-channel" disabled={disabled}>
            <legend>{definition.label}</legend>
            <label className="desktop-playtest-enable"><input type="checkbox" checked={input?.enabled ?? false} onChange={event => send({ type: 'input', source, enabled: event.target.checked })} /> Enable {definition.label}</label>
            {definition.signal === 'pulse' ? <button disabled={!input?.enabled} onClick={() => send({ type: 'input', source, pulse: true })}>Send {definition.label}</button> : <>
              <label><span className="sr-only">{definition.label} value</span><input type="range" min={definition.min} max={definition.max} step={1} value={input?.value ?? 0} disabled={!input?.enabled} onChange={event => send({ type: 'input', source, value: Number(event.target.value) })} /></label>
              <div className="desktop-playtest-input-value"><span>{definition.min}</span><output aria-label={`${definition.label} value`}>{source === 'heading' ? `${Math.round((input?.value ?? 0) * .36)}°` : input?.value ?? 0}</output><span>{definition.max}</span></div>
              {source === 'heading' && <div className="desktop-playtest-cardinals">{(['N', 'E', 'S', 'W'] as const).map((label, index) => <button disabled={!input?.enabled} key={label} onClick={() => send({ type: 'input', source, value: index * 250 })}>{label}</button>)}</div>}
            </>}
          </fieldset>
        })}
        {!state.station && !!otherSources.length && <details className="desktop-playtest-inspect">
          <summary>Pause & inspect one mechanism</summary>
          <p>Optional author tool: freeze the traveller, inspect one mechanism, then keep or discard the result. Use the live controls above to test the normal journey.</p>
          {state.nearbyStations.length ? state.nearbyStations.map(id => { const entity = level.entities.find(item => item.id === id)!; return <button className="desktop-playtest-station-entry" key={id} disabled={paused || state.phase !== 'playing'} onClick={() => send({ type: 'station', id })}>Preview {COMPONENTS[entity.kind].label} ({entity.x}, {entity.y})</button> }) : <p className="desktop-playtest-muted">Stand inside a Marked shore to choose a mechanism.</p>}
        </details>}
        <p className="desktop-playtest-muted">Return to the editor to make changes, then choose Play here again to try the updated draft.</p>
      </aside>
    </div>
    {error && <p className="desktop-playtest-error" role="alert">{error}</p>}
  </>
}

function stationHint(entity: LevelEntity): string {
  const p = entity.parameters
  if (entity.kind === 'compassBridge') return `Face ${p.direction} and hold within ±${p.toleranceDegrees}° for ${Number(p.dwellMs) / 1000} seconds.`
  if (entity.kind === 'compassBeacon') return `Face ${Math.round(Number(p.target) * .36)}° (±${Math.round(Number(p.tolerance) * .36)}°) and hold for ${Number(p.dwellMs) / 1000} seconds.`
  if (entity.kind === 'foldingBridge') return `Align the tilt near ${p.foldDirection === 'left' ? -Number(p.target) : p.target} (±${p.tolerance}) and hold for ${Number(p.dwellMs) / 1000} seconds.`
  if (entity.kind === 'rhythmLock') return `Send ${p.beats} beats, about ${Number(p.intervalMs) / 1000} seconds apart.`
  if (entity.kind === 'resonanceSwitch') return 'Send a motion pulse to change the linked mechanism.'
  if ('target' in p) return `Target ${p.target} · tolerance ${p.tolerance ?? '—'} · hold ${Number(p.dwellMs ?? 0) / 1000} seconds.`
  if ('threshold' in p) return `Threshold ${p.threshold} · hold ${Number(p.dwellMs ?? p.chargeMs ?? 0) / 1000} seconds.`
  return 'Adjust the input until the mechanism is in the position you want, then keep the result.'
}
