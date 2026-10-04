import { useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import { CHANNELS } from '@journalocracy/contracts'
import { useModalDialog } from '../dialog/use-modal-dialog'
import { PlaytestApi } from './api'
import type { Session } from './api'
import { AccessVault } from './access-vault'
import { PlaytestPanelModel } from './panel-model'
import { playtestQr } from './qr'
import { ACCESS_CHANGED_EVENT, localApi } from '../projects/api'
import type { SavedDraftRevision, SyncState } from '../projects/remote-draft'
import '../ui/dialog-layout.css'
import './playtests.css'

const date = (value: string) => new Date(value).toLocaleString()
const status = (session: Session) => session.state === 'active' && Date.parse(session.expiresAt) <= Date.now() ? 'expired' : session.state
function QrTicket({ url }: { url: string }) {
  const qr = useMemo(() => playtestQr(url), [url])
  return <svg role="img" aria-label="Playtest QR code" viewBox={`0 0 ${qr.size} ${qr.size}`} shapeRendering="crispEdges"><rect width={qr.size} height={qr.size} fill="#fff" /><path d={qr.path} fill="#152c32" /></svg>
}
export function PlaytestPanel({ owner, draftId, sync, recoveryFailed = false, recoveryConflict = false, sessionValid = true, returnFocus, onClose, onSaveForContinuation, readConfirmedRevision, matchesConfirmedRevision }: { owner: string; draftId: string; sync: SyncState; recoveryFailed?: boolean; recoveryConflict?: boolean; sessionValid?: boolean; returnFocus?: () => HTMLElement | null; onClose: () => void; onSaveForContinuation?: () => Promise<SavedDraftRevision>; readConfirmedRevision?: () => SavedDraftRevision; matchesConfirmedRevision?: (saved: SavedDraftRevision, requireClean: boolean) => boolean }) {
  const [model] = useState(() => new PlaytestPanelModel(draftId, new PlaytestApi(localApi.forAccount(owner)), new AccessVault(owner, draftId)))
  const state = useSyncExternalStore(model.subscribe, model.getSnapshot)
  const [replace, setReplace] = useState<'edits' | 'saved' | null>(null); const [copied, setCopied] = useState('')
  const [accessLost, setAccessLost] = useState(false)
  const enabled = useRef(sessionValid), stopModel = useRef<(() => void) | null>(null)
  if (!sessionValid && !accessLost) setAccessLost(true)
  const operable = sessionValid && !accessLost
  useLayoutEffect(() => { enabled.current = operable; if (!operable) stopModel.current?.() }, [operable])
  const modal = useModalDialog(onClose, state.busy && operable, true, returnFocus)
  useEffect(() => {
    if (!enabled.current) return
    const stop = model.start()
    stopModel.current = stop
    const invalidate = () => { enabled.current = false; stop(); setAccessLost(true) }
    const poll = setInterval(() => { if (document.visibilityState === 'visible') void model.refresh() }, 5000)
    const tick = setInterval(() => model.tick(), 1000)
    const focus = () => { void model.refresh() }
    window.addEventListener('focus', focus)
    window.addEventListener(ACCESS_CHANGED_EVENT, invalidate)
    return () => { enabled.current = false; stop(); stopModel.current = null; clearInterval(poll); clearInterval(tick); window.removeEventListener('focus', focus); window.removeEventListener(ACCESS_CHANGED_EVENT, invalidate) }
  }, [model])
  const detail = state.detail; const session = detail?.session
  const active = state.sessions.some(item => status(item) === 'active')
  const creationAllowed = operable && state.loaded && !state.busy && (state.pendingRevision !== null || (!recoveryConflict && sync.kind === 'ready' && (!sync.dirty || !!readConfirmedRevision)))
  const continuationAllowed = operable && state.loaded && !state.busy && state.pendingRevision === null && !!onSaveForContinuation && !recoveryConflict && !['saving', 'conflict'].includes(sync.kind)
  const includeEdits = sync.dirty && !!onSaveForContinuation && state.pendingRevision === null
  const primaryAllowed = includeEdits ? continuationAllowed : creationAllowed
  function create(withEdits = includeEdits, confirmedReplacement = false) {
    if (withEdits ? !continuationAllowed : !creationAllowed) return
    if (state.pendingRevision === null && !confirmedReplacement) { setReplace(withEdits ? 'edits' : 'saved'); return }
    setReplace(null); setCopied('')
    void model.create(withEdits || readConfirmedRevision ? async current => {
      const saved = withEdits ? await onSaveForContinuation!() : readConfirmedRevision!()
      if (!current() || !enabled.current) throw new Error('The account or panel changed. Reopen phone playtest before continuing.')
      if (matchesConfirmedRevision && !matchesConfirmedRevision(saved, withEdits)) throw new Error('The draft changed before phone playtest creation. Your edits are preserved; save again to continue.')
      return saved
    } : sync.revision)
  }
  async function copy() {
    if (!state.access) return
    try { await navigator.clipboard.writeText(state.access.qrUrl); setCopied('Link copied.') }
    catch { setCopied('Copy is unavailable. Select the link below to copy it manually.') }
  }
  return <div className="playtest-backdrop"><section className="playtest-panel paper-dialog" role="dialog" aria-modal="true" aria-labelledby="playtest-heading" {...modal}>
    <header className="playtest-heading paper-dialog__header"><div><p className="eyebrow">Saved revision</p><h2 id="playtest-heading">Phone playtest & results</h2></div><button disabled={state.busy && operable} onClick={onClose} aria-label="Close playtest">Close ×</button></header>
    <div className="paper-dialog__body playtest-content">
    {!operable ? <p className="account-error" role="alert">The account session changed. Close this panel and check account access before continuing.</p> : <>
    {recoveryFailed && <p className="playtest-warning" role="alert">Local recovery failed. Your current edits may not survive closing this tab. Close this panel and export JSON or retry browser recovery. Previously saved playtests remain available below.</p>}
    {recoveryConflict && <p className="playtest-warning" role="alert">Another tab changed this map’s browser recovery. Export your current edits and resolve the conflict before creating a playtest. Saved history remains available below.</p>}
    <div className="playtest-create"><p><strong>Working Draft · saved revision {sync.revision}</strong><span>{state.pendingRevision !== null ? `The pending request keeps saved revision ${state.pendingRevision}. Retry it to confirm the original playtest.` : sync.dirty ? onSaveForContinuation ? 'Save and include your current edits here, or explicitly use the saved server revision without those edits.' : 'Unsaved edits are in the editor. Save draft first to include them in a new phone playtest.' : sync.kind !== 'ready' ? 'Resolve the database save state before creating a playtest.' : 'Create a fixed snapshot of this saved revision for the mobile app.'}</span></p><div className="playtest-create-actions">{sync.dirty && !onSaveForContinuation && <button disabled={state.busy} onClick={onClose}>Return to editor to save</button>}<button className="primary-button" disabled={!primaryAllowed} onClick={() => create()}>{state.pendingRevision !== null ? `Retry creation · revision ${state.pendingRevision}` : includeEdits ? 'Save draft and create phone playtest' : active ? 'Create replacement' : 'Create playtest'}</button>{includeEdits && readConfirmedRevision && <button disabled={!creationAllowed} onClick={() => create(false)}>Use saved revision {sync.revision}</button>}</div></div>
    {replace && <div className="playtest-confirm"><p>Creating a new playtest replaces any active phone playtest for this stage. Its old QR code, PIN and result credentials will stop working. Existing results remain in history. {replace === 'edits' ? 'Your current edits will be saved before creating it.' : `It will use saved revision ${sync.revision}.`}</p><button disabled={state.busy} onClick={() => setReplace(null)}>Cancel creation</button><button className="primary-button" disabled={replace === 'edits' ? !continuationAllowed : !creationAllowed} onClick={() => create(replace === 'edits', true)}>Create phone playtest</button></div>}
    {state.error && <p className="account-error" role="alert">{state.error} <button disabled={state.busy} onClick={() => { void model.refresh() }}>Refresh playtests</button></p>}
    {state.notice && <p className="account-notice" role="status">{state.notice}</p>}
    {!state.storageAvailable && <p className="playtest-warning">Tab storage is unavailable. Keep this panel open: access may be lost when you leave or reload.</p>}
    {!state.loaded && !state.error && <p role="status">Loading playtests…</p>}
    {state.loaded && !session && <section className="playtest-empty" aria-label="No phone playtests"><h3>No phone playtests yet</h3><p>Save a map with a starting point and an exit, then choose Create playtest. Its QR code, PIN and results will appear here.</p></section>}
    {session && detail && <>
      <div className="playtest-ticket">
        <div className="playtest-code">{state.access ? <><QrTicket url={state.access.qrUrl} /><label>Playtest PIN<output aria-label="Playtest PIN">{state.access.pin}</output></label><button onClick={() => { void copy() }}>Copy playtest link</button><input aria-label="Playtest link" readOnly value={state.access.qrUrl} onFocus={event => event.target.select()} />{copied && <small role="status">{copied}</small>}</> : <div className="playtest-no-code"><h3>{status(session) === 'active' ? 'Access is unavailable in this tab.' : `This playtest is ${status(session)}.`}</h3><p>{status(session) === 'active' ? 'Create a replacement to receive a fresh QR code and PIN. Existing results stay in history.' : 'Select another playtest or create a new one to continue.'}</p></div>}</div>
        <div className="playtest-version"><p className="eyebrow">FIXED PHONE PLAYTEST SNAPSHOT</p><h3>{session.snapshot.title}</h3><p className="playtest-revision">Tested saved revision {session.snapshot.draftRevision} <span className={`playtest-badge is-${status(session)}`}>{status(session)}</span></p>
          {Math.max(sync.revision, detail.currentDraftRevision) > session.snapshot.draftRevision && <p className="playtest-warning">A newer saved draft exists (revision {Math.max(sync.revision, detail.currentDraftRevision)}). These results belong to revision {session.snapshot.draftRevision}.</p>}
          <dl><div><dt>Created</dt><dd>{date(session.createdAt)}</dd></div><div><dt>Expires</dt><dd>{date(session.expiresAt)}</dd></div></dl>
          <p>{status(session) === 'active' ? 'Open Wanderfold on a device or simulator and enter the PIN or playtest link. The app must reach this local API.' : 'This saved version and its reports remain available for review.'}</p>
          <details><summary>Version identity</summary><p>Snapshot <code>{session.snapshot.id}</code></p><p>Content SHA-256 <code>{session.snapshot.contentHash}</code></p><p>Rules {session.snapshot.rulesVersion} · {session.snapshot.assetPackId}</p></details>
          {status(session) === 'active' && <button disabled={state.busy} className="playtest-revoke" onClick={() => { setCopied(''); void model.revoke() }}>Revoke this playtest</button>}
        </div>
      </div>
      <section className="playtest-results" aria-labelledby="playtest-results-heading"><header><div><h3 id="playtest-results-heading">Results for revision {session.snapshot.draftRevision}</h3><p>Client-reported completion for this fixed snapshot. Reports describe the app's claim and input modes; they do not prove physical sensor use or prevent cheating.</p></div><button disabled={state.busy} onClick={() => { void model.refresh() }}>Refresh results</button></header>
        {detail.results.length ? <div className="playtest-results-scroll"><table><thead><tr><th scope="col">Received</th><th scope="col">Attempts</th><th scope="col">Duration</th><th scope="col">Controls / world inputs</th><th scope="col">Evidence</th></tr></thead><tbody>{detail.results.map(result => <tr key={result.id}><td>{date(result.receivedAt)}</td><td>{result.attempts}</td><td>{(result.durationMs / 1000).toFixed(1)} s</td><td>{result.inputUsage.movement.map(mode => mode === 'replay' ? 'Run replay' : mode === 'tapHold' ? 'Tap to hold' : mode === 'touch' ? 'Touch' : 'Keyboard').join(', ') || 'No movement inputs'}{result.inputUsage.world.map(input => <span key={input.source}>{CHANNELS[input.source].label}: {input.origins.join(', ')}</span>)}</td><td>Client-reported pass</td></tr>)}</tbody></table></div> : <p className="playtest-empty-results">{status(session) === 'active' ? 'No completion reports yet. Finish this exact playtest in the app, then return here.' : 'No completion reports were received for this playtest.'}</p>}
      </section>
    </>}
    {state.sessions.length > 0 && <footer className="playtest-history"><h3>Playtest history</h3><div>{state.sessions.map(item => <button key={item.id} disabled={state.busy} aria-pressed={item.id === session?.id} onClick={() => { setCopied(''); setReplace(null); void model.select(item.id) }}><strong>Revision {item.snapshot.draftRevision}</strong><span>{status(item)} · {date(item.createdAt)}</span></button>)}</div>{state.nextCursor && <button disabled={state.busy} onClick={() => { void model.more() }}>Older playtests</button>}</footer>}
    </>}
    </div>
  </section></div>
}
