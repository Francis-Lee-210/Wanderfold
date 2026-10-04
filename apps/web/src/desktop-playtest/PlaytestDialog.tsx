import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import type { RefObject } from 'react'
import { createPortal } from 'react-dom'
import { COMPONENTS, isMovingMarkedShore, isWindFieldControl } from '@journalocracy/contracts'
import type { LevelDocumentV2 } from '@journalocracy/contracts'
import { loadDesktopRuntime } from './runtime'
import { DesktopSession } from './session'
import { renderDesktopPlaytest } from './renderer'
import { TransportControls } from './TransportControls'
import { SensorControls } from './SensorControls'
import { requiredSensorAction, sensorResponders } from './sensor-feedback'
import type { DesktopCommand } from './types'
import '../ui/dialog-layout.css'
import './desktop-playtest.css'
import { GuideSidebar } from '../learn/GuideSidebar'
import { HelpButton } from '../learn/HelpButton'
import { topicForComponent } from '../learn/topics'
import { pauseForGuide } from '../learn/playtest-help'
import { getWebAvailability } from '../editor/web-availability'

type PlaytestProgress = 'loaded' | 'completed'

function usesSensorControls(level: LevelDocumentV2) {
  return level.entities.some(entity => entity.kind === 'tiltElevator') || level.channels.some(channel => sensorResponders(level, channel.source).length > 0)
}

export default function PlaytestDialog({ document: level, sourceLabel = 'Current draft', onClose, onProgress, initialFocusedEntityId, returnFocusRef }: { document: LevelDocumentV2; sourceLabel?: string; onClose: () => void; onProgress?: (status: PlaytestProgress) => void; initialFocusedEntityId?: string | null; returnFocusRef?: RefObject<HTMLElement | null> }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [session, setSession] = useState<DesktopSession | null>(null)
  const [error, setError] = useState('')
  const [retry, setRetry] = useState(0)
  const unavailableMessage = getWebAvailability(level).message
  const problem = unavailableMessage || error
  useEffect(() => {
    const previous = document.activeElement
    const returnTarget = returnFocusRef?.current ?? previous
    const node = dialog.current!
    node.showModal()
    return () => { node.close(); if (returnTarget instanceof HTMLElement && returnTarget.isConnected) returnTarget.focus() }
  }, [returnFocusRef])
  useEffect(() => {
    let cancelled = false
    let current: DesktopSession | undefined
    if (unavailableMessage) return
    void loadDesktopRuntime().then(create => {
      if (cancelled) return
      current = new DesktopSession(create(level)); setSession(current)
    }).catch(failure => { if (!cancelled) setError(failure instanceof Error ? failure.message : 'The player could not start.') })
    return () => { cancelled = true; current?.dispose() }
  }, [level, retry, unavailableMessage])
  return createPortal(<dialog ref={dialog} className="desktop-playtest-dialog paper-dialog" aria-labelledby="desktop-playtest-title" onCancel={event => { event.preventDefault(); session?.command({ type: 'pause', paused: true }) }}>
    <header className="desktop-playtest-header paper-dialog__header"><div><span className="desktop-playtest-eyebrow">Desktop playtest · {sourceLabel}</span><h2 id="desktop-playtest-title">{level.title}</h2></div><button onClick={onClose}>Return to editor</button></header>
    <div className="paper-dialog__body-shell">
    <div className="paper-dialog__body desktop-playtest-content">
    {session && !unavailableMessage ? <PlaytestRun level={level} session={session} onProgress={onProgress} initialFocusedEntityId={initialFocusedEntityId} /> : <div className="desktop-playtest-loading" role={problem ? 'alert' : 'status'}><p>{problem || 'Preparing your stage…'}</p>{error && !unavailableMessage && <button onClick={() => { setError(''); setRetry(value => value + 1) }}>Retry loading</button>}</div>}
    </div>
    </div>
    <footer className="desktop-playtest-footer">A / D or ← / → move · Space jumps{level.entities.some(e => e.kind === 'climbWall') && ' · W / S or ↑ / ↓ climb'} · R restarts · Escape pauses{usesSensorControls(level) && ' · E focuses sensor controls'}</footer>
  </dialog>, document.body)
}

function PlaytestRun({ level, session, onProgress, initialFocusedEntityId }: { level: LevelDocumentV2; session: DesktopSession; onProgress?: (status: PlaytestProgress) => void; initialFocusedEntityId?: string | null }) {
  const state = useSyncExternalStore(session.subscribe, session.getSnapshot)
  const canvas = useRef<HTMLCanvasElement>(null)
  const controls = useRef<HTMLElement>(null)
  const [error, setError] = useState('')
  const [help, setHelp] = useState<string | null>(null)
  const progressCallback = useRef(onProgress)
  useEffect(() => { progressCallback.current = onProgress }, [onProgress])
  function openGuide(id: string) { pauseForGuide(session); setHelp(id) }
  const hasLegacyTransport = level.entities.some(entity => !isMovingMarkedShore(entity) && entity.kind === 'tiltElevator')
  const hasStationarySensor = level.entities.some(entity => entity.binding && !isMovingMarkedShore(entity) && !isWindFieldControl(entity) && entity.kind !== 'tiltElevator')
  const ridden = state.riddenTransport
  const riddenEntity = level.entities.find(entity => entity.id === ridden?.id)
  const legacyTransport = ridden && riddenEntity && !isMovingMarkedShore(riddenEntity) ? ridden : null
  const hasSensors = usesSensorControls(level)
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
    let active = true; let loaded = false; let completed = false
    const animate = (now: number) => {
      if (!active) return
      try {
        session.advance(last ? (now - last) / 1000 : 0)
        const current = session.getSnapshot()
        last = current.paused && !current.station ? 0 : now
        ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
        renderDesktopPlaytest(ctx, size, level, session.getSnapshot())
        // Evidence is emitted only after a successful runtime/render frame.
        // Opening a dialog or loading its bundle is not a played route.
        if (!loaded) { loaded = true; progressCallback.current?.('loaded') }
        if (!completed && current.phase === 'completed' && !current.station) { completed = true; progressCallback.current?.('completed') }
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
      active = false
      cancelAnimationFrame(frame); observer.disconnect(); unsubscribeClock(); session.clearKeys()
      root.removeEventListener('keydown', keydown); root.removeEventListener('keyup', keyup)
      window.removeEventListener('blur', pause); document.removeEventListener('visibilitychange', visibility)
    }
  }, [level, session])
  const paused = state.paused && !state.station
  return <>
    {help && <GuideSidebar topicId={help} onTopic={setHelp} onClose={() => setHelp(null)} />}
    <div className={`desktop-playtest-body${hasSensors ? '' : ' desktop-playtest-body--movement'}`}>
      <section className="desktop-playtest-stage">
        <div className="desktop-playtest-runbar"><span role="status">{state.phase === 'completed' ? 'Light restored' : state.station ? 'Isolated sensor preview' : paused ? 'Paused' : state.phase === 'respawning' ? 'Returning to your checkpoint…' : 'Playing'} · Attempt {state.attempts} · {state.elapsedSeconds.toFixed(1)} s</span><div><HelpButton topic="playtest" label="Help: desktop playtest" onOpen={openGuide} /><button disabled={!!help || !!state.station || state.phase === 'completed'} onClick={() => send({ type: 'pause', paused: !state.paused }, state.paused)}>{paused ? 'Resume' : 'Pause'}</button><button disabled={!!help} onClick={() => send({ type: 'restart' }, true)}>Restart</button></div></div>
        <div className="desktop-playtest-scene"><canvas ref={canvas} tabIndex={0} aria-label={level.entities.some(e => e.kind === 'climbWall') ? 'Playable level. A or D to move, Space to jump. W or S to climb an alpine wall.' : 'Playable level. A or D to move, Space to jump.'} onPointerDown={() => canvas.current?.focus()} />
          {(paused || state.phase === 'completed') && <div className="desktop-playtest-overlay"><div><h3>{state.phase === 'completed' ? 'Light restored' : 'Paused'}</h3><p>{state.phase === 'completed' ? `${state.attempts} attempt${state.attempts === 1 ? '' : 's'} · ${state.deaths} deaths · ${state.elapsedSeconds.toFixed(1)} seconds` : 'Resume when you are ready.'}</p><button className="primary-button" aria-label={state.phase === 'completed' ? 'Play again' : 'Resume from pause'} disabled={!!help} onClick={() => send(state.phase === 'completed' ? { type: 'restart' } : { type: 'pause', paused: false }, true)}>{state.phase === 'completed' ? 'Play again' : 'Resume'}</button></div></div>}
        </div>
        <div className="desktop-playtest-caption"><span>{state.alpine?.ropeTaut ? 'Rope holding · Up to regain the wall' : state.alpine?.climbing ? 'Climbing · short sound sets the nearest piton' : state.alpine?.storm ? state.alpine.resisting ? 'Voice steady · walk uphill on the snow slope' : 'On the slope · sustain sound to resist downhill wind' : 'Playing the map as it was when you opened this player.'}</span><span>{state.checkpoints.length} checkpoint{state.checkpoints.length === 1 ? '' : 's'} reached</span></div>
        {!hasSensors && <p className="desktop-playtest-movement-note">This stage has no sensor controls. Use the movement keys below to play. Return to the editor to make changes.</p>}
      </section>
      {hasSensors && <aside ref={controls} tabIndex={-1} className="desktop-playtest-controls" aria-label="Sensor controls">
        <div className="guide-heading"><h3>{activeEntity ? `Preview · ${COMPONENTS[activeEntity.kind].label}` : 'Sensor controls'}</h3><HelpButton topic={activeEntity ? topicForComponent(activeEntity.kind) : 'activation'} onOpen={openGuide} /></div>
        <p>{activeEntity ? 'The traveller is paused. Only this mechanism and its linked response are previewed.' : 'Equivalent phone input, directly in the running stage.'}</p>
        {!state.station && legacyTransport && <TransportControls key={legacyTransport.id} transport={legacyTransport} disabled={paused || state.phase !== 'playing'} send={send} />}
        {!state.station && hasLegacyTransport && !legacyTransport && <p className="desktop-playtest-boarding">Board the elevator to use its live tilt controls.</p>}
        {activeEntity ? <section className="desktop-playtest-station"><p>{requiredSensorAction(activeEntity, state.station?.source)}</p><div className="desktop-playtest-station-progress">{state.station?.ready ? 'Ready to keep' : 'Adjust the input and hold the target.'}</div><button className="primary-button" disabled={!state.station?.canConfirm} onClick={() => send({ type: 'confirm' }, true)}>Keep result & play</button><button onClick={() => send({ type: 'cancel' }, true)}>Cancel preview</button></section> : null}
        <SensorControls level={level} state={state} disabled={paused || state.phase !== 'playing'} send={send} onHelp={openGuide} initialFocusedEntityId={initialFocusedEntityId} />
        {!state.station && hasStationarySensor && <details className="desktop-playtest-inspect">
          <summary>Advanced tools</summary>
          <h4>Inspect mechanism</h4>
          <p>Optional author tool: freeze the traveller, inspect one mechanism, then keep or discard the result. Use the live controls above to test the normal journey.</p>
          {state.nearbyStations.length ? state.nearbyStations.map(id => { const entity = level.entities.find(item => item.id === id)!; return <button className="desktop-playtest-station-entry" key={id} disabled={paused || state.phase !== 'playing'} onClick={() => send({ type: 'station', id })}>Inspect {COMPONENTS[entity.kind].label} ({entity.x}, {entity.y})</button> }) : <p className="desktop-playtest-muted">Stand inside a Marked shore to choose a mechanism.</p>}
        </details>}
        <p className="desktop-playtest-muted">Return to the editor to make changes, then start another playtest to try the updated draft.</p>
      </aside>}
    </div>
    {error && <p className="desktop-playtest-error" role="alert">{error}</p>}
  </>
}
