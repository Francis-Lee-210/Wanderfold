import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { canonicalJson, upgradeV1ToV2 } from '@journalocracy/contracts'
import { useModalDialog } from '../dialog/use-modal-dialog'
import { DesktopPlaytest } from '../desktop-playtest'
import { MapPreview } from '../community/ui'
import { ACCESS_CHANGED_EVENT, errorMessage, localApi, RequestError } from '../projects/api'
import type { ServerDraft } from '../projects/api'
import type { RemoteDraft, SyncState } from '../projects/remote-draft'
import { SavedVersionsApi } from './api'
import type { SavedVersion, SavedVersionSummary } from './api'
import { VersionAttempts, versionTabStorage } from './attempts'
import { TileThumbnail } from './TileThumbnail'
import { HelpButton } from '../learn/HelpButton'
import { GuideSidebar } from '../learn/GuideSidebar'
import '../community/community.css'
import '../ui/dialog-layout.css'
import './saved-versions.css'
import { assertWebAvailable, getWebAvailability } from '../editor/web-availability'

function verifyCapturedHash(saved: SavedVersion, contentHash?: string) {
  if (contentHash && saved.contentHash !== contentHash) throw new Error('The Saved Version does not match the acknowledged saved map. The original request is preserved; retry to confirm its fixed content.')
}

export function SavedVersionsPanel({ remote, sync, sessionValid, onClose, onRestored, returnFocus }: { remote: RemoteDraft; sync: SyncState; sessionValid: boolean; onClose: () => void; onRestored: (draft: ServerDraft) => void; returnFocus: () => HTMLElement | null }) {
  const [api] = useState(() => new SavedVersionsApi(localApi.forAccount(remote.owner)))
  const [attempts] = useState(() => new VersionAttempts(remote.owner, remote.id, versionTabStorage()))
  const [items, setItems] = useState<SavedVersionSummary[]>([])
  const [documents, setDocuments] = useState<Record<string, SavedVersion>>({})
  const [selected, setSelected] = useState<SavedVersion | null>(null)
  const [cursor, setCursor] = useState<string | null>(null)
  const [loaded, setLoaded] = useState(false)
  const [name, setName] = useState(attempts.value?.kind === 'capture' ? attempts.value.input.name : '')
  const [notes, setNotes] = useState(attempts.value?.kind === 'capture' ? attempts.value.input.notes : '')
  const [captureOpen, setCaptureOpen] = useState(attempts.value?.kind === 'capture')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [confirm, setConfirm] = useState(false)
  const [accessLost, setAccessLost] = useState(false)
  const [help, setHelp] = useState<string | null>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  const restoreButton = useRef<HTMLButtonElement>(null), cancelRestore = useRef<HTMLButtonElement>(null)
  const restoreFocus = useRef<'confirm' | 'trigger' | null>(null)
  const errorNotice = useRef<HTMLParagraphElement>(null)
  const alive = useRef(false); const enabled = useRef(sessionValid); const generation = useRef(0); const running = useRef(false)
  // Once invalidated, this panel must be reopened even if /me later succeeds.
  if (!sessionValid && !accessLost) setAccessLost(true)
  useLayoutEffect(() => {
    enabled.current = sessionValid && !accessLost
    if (!enabled.current) { generation.current++; running.current = false }
  }, [sessionValid, accessLost])
  const invalidateLifetime = () => { generation.current++; running.current = false }
  const valid = (ticket: number) => alive.current && enabled.current && ticket === generation.current
  const modal = useModalDialog(onClose, busy && !accessLost, true, returnFocus, () => heading.current)
  useLayoutEffect(() => {
    if (restoreFocus.current === 'confirm' && confirm) cancelRestore.current?.focus()
    else if (restoreFocus.current === 'trigger' && !confirm) restoreButton.current?.focus()
    restoreFocus.current = null
  }, [confirm])
  useLayoutEffect(() => {
    if (error) errorNotice.current?.scrollIntoView?.({ block: 'nearest' })
  }, [error])

  async function run(work: (current: () => boolean) => Promise<void>) {
    if (running.current || !alive.current || !enabled.current) return
    running.current = true
    const ticket = generation.current
    setBusy(true); setError(''); setNotice('')
    try { await work(() => valid(ticket)) }
    catch (failure) { if (valid(ticket)) setError(errorMessage(failure)) }
    finally { if (ticket === generation.current) running.current = false; if (valid(ticket)) setBusy(false) }
  }
  async function load(current: () => boolean, next?: string) {
    const page = await api.list(remote.id, next)
    // At most ten bounded authoring documents per page. Thumbnails are derived
    // from these hash-checked fixed documents and cached for preview/play.
    const fixed = await Promise.all(page.versions.map(row => api.get(remote.id, row.id)))
    if (!current()) return
    const visible = fixed.filter(row => getWebAvailability(row.document).reason !== 'mobile-only-theme')
    const visibleIds = new Set(visible.map(row => row.id))
    const summaries = page.versions.filter(row => visibleIds.has(row.id))
    setItems(previous => next ? [...previous, ...summaries.filter(row => !previous.some(item => item.id === row.id))] : summaries)
    setDocuments(previous => ({ ...previous, ...Object.fromEntries(visible.map(row => [row.id, row])) }))
    setCursor(page.nextCursor); setLoaded(true)
    if (attempts.value && attempts.value.kind !== 'capture') {
      const versionId = attempts.value.versionId
      const saved = fixed.find(row => row.id === versionId) ?? await api.get(remote.id, versionId)
      assertWebAvailable(saved.document)
      if (current()) { setSelected(saved); setConfirm(attempts.value?.kind === 'restore') }
    } else setSelected(previous => previous && getWebAvailability(previous.document).reason !== 'mobile-only-theme' ? previous : visible[0] ?? null)
  }
  useEffect(() => {
    alive.current = true
    const invalidate = () => { enabled.current = false; generation.current++; running.current = false; setAccessLost(true); setBusy(false); setError('The account session changed. Return to account access before continuing.') }
    window.addEventListener(ACCESS_CHANGED_EVENT, invalidate)
    void run(current => load(current))
    return () => { alive.current = false; invalidateLifetime(); window.removeEventListener(ACCESS_CHANGED_EVENT, invalidate) }
    // One mounted owner/project lifetime; changing it requires a new panel.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  const pending = attempts.value
  const selectedAvailability = selected ? getWebAvailability(selected.document) : null
  const blocked = !sessionValid || accessLost || busy || !loaded
  const recovery = remote.draft.getSnapshot()
  const mayCaptureSaved = !blocked && (pending?.kind === 'capture' || (!pending && sync.kind === 'ready' && recovery.kind !== 'conflict' && name.trim().length > 0))
  const maySaveAndCapture = !blocked && !pending && !['saving', 'conflict'].includes(sync.kind) && recovery.kind !== 'conflict' && name.trim().length > 0
  const saveFirst = sync.dirty && !pending
  const mayCapture = saveFirst ? maySaveAndCapture : mayCaptureSaved

  function capture(includeEdits = saveFirst) {
    if (includeEdits ? !maySaveAndCapture : !mayCaptureSaved) return
    void run(async current => {
      let revision = remote.getSnapshot().revision
      let contentHash: string | undefined
      if (!attempts.value) {
        const acknowledged = includeEdits ? await remote.saveForContinuation() : remote.confirmedRevision()
        if (!current()) return
        if (!remote.matchesConfirmedRevision(acknowledged, includeEdits)) throw new Error('The draft changed before version creation. Your name, notes and edits are preserved; try again.')
        revision = acknowledged.revision
        contentHash = acknowledged.contentHash
      }
      const attempt = attempts.keep({ kind: 'capture', contentHash, input: { requestId: crypto.randomUUID(), expectedRevision: revision, name: name.trim(), notes: notes.trim() } })
      if (attempt.kind !== 'capture') throw new Error('Resolve the pending request first.')
      let saved: SavedVersion
      try { saved = await api.capture(remote.id, attempt.input) }
      catch (failure) {
        if (current() && failure instanceof RequestError && failure.status >= 400 && failure.status < 500 && failure.status !== 429) {
          attempts.clear()
          if (failure.status === 404 || failure.code === 'DRAFT_CONFLICT') remote.requireReload('The saved map changed. Your editor is preserved; reload the current database revision before capturing a version.')
        }
        throw failure
      }
      if (!current()) return
      verifyCapturedHash(saved, attempt.contentHash)
      attempts.clear(); setSelected(saved); setDocuments(previous => ({ ...previous, [saved.id]: saved })); setName(''); setNotes(''); setCaptureOpen(false)
      await load(current)
      if (current()) setNotice(`Saved “${saved.name}” from revision ${saved.sourceRevision}. Later edits cannot change it.`)
    })
  }
  async function restore(current: () => boolean, saveFirst: boolean) {
    if (!selected) return
    assertWebAvailable(selected.document)
    if (!await remote.draft.flush() || remote.draft.getSnapshot().kind === 'conflict') throw new Error('Browser recovery could not safely preserve your edits. Keep editing, export JSON, and resolve the storage conflict before restoring.')
    if (!current()) return
    if (saveFirst) {
      const acknowledged = await remote.saveForContinuation()
      if (!current()) return
      if (!remote.matchesConfirmedRevision(acknowledged)) throw new Error('The Working Draft was not saved. Your edits remain open; resolve the save error before restoring.')
      const localRevision = remote.draft.model.getSnapshot().revision
      // A mutable draft save would be overwritten by restore. Capture a named
      // backup as well, so choosing preservation really retains those edits.
      const backupAttempt = attempts.keep({ kind: 'capture', contentHash: acknowledged.contentHash, input: { requestId: crypto.randomUUID(), expectedRevision: acknowledged.revision, name: `Before restoring ${selected.name}`.slice(0, 80), notes: `Preserved the open edits before restoring Saved Version ${selected.id}.` } })
      if (backupAttempt.kind !== 'capture') throw new Error('Resolve the pending request first.')
      const backup = await api.capture(remote.id, backupAttempt.input)
      if (!current()) return
      verifyCapturedHash(backup, backupAttempt.contentHash)
      attempts.clear()
      setItems(previous => [backup, ...previous.filter(row => row.id !== backup.id)])
      setDocuments(previous => ({ ...previous, [backup.id]: backup }))
      if (remote.draft.model.getSnapshot().revision !== localRevision || !remote.matchesConfirmedRevision(acknowledged)) throw new Error('The draft changed while creating its backup. The backup is saved and your new edits are preserved; save a new backup before restoring.')
    }
    const state = remote.getSnapshot()
    if (state.kind !== 'ready' && attempts.value?.kind !== 'restore') throw new Error('Resolve the Working Draft save state before restoring.')
    const before = canonicalJson(remote.draft.model.getSnapshot().document)
    const attempt = attempts.keep({ kind: 'restore', versionId: selected.id, input: { requestId: crypto.randomUUID(), expectedRevision: state.revision } })
    if (attempt.kind !== 'restore' || attempt.versionId !== selected.id) throw new Error('Resolve the pending request first.')
    let restored: ServerDraft
    try { restored = await api.restore(remote.id, selected, attempt.input) }
    catch (failure) {
      if (current() && failure instanceof RequestError && failure.status >= 400 && failure.status < 500 && failure.status !== 429) {
        attempts.clear()
        if ([404, 409].includes(failure.status)) remote.requireReload('The saved map changed. Your editor and recovery are preserved; duplicate or reload before restoring.')
      }
      throw failure
    }
    if (!current()) return
    // A restore retry acknowledges its original result. A later save or archive
    // must never be silently replaced by that older acknowledgement in the UI.
    const latest = await api.current(remote.id)
    if (!current()) return
    if (latest.id !== remote.id || latest.archivedAt || latest.revision !== restored.revision || latest.contentHash !== restored.contentHash) {
      attempts.clear(); remote.requireReload('The restore completed, then the saved map changed again. Your editor is preserved. Reload the current database version.')
      throw new Error('The restore was acknowledged, but a newer database revision exists. Your open edits have been kept.')
    }
    const unchanged = () => current() && canonicalJson(remote.draft.model.getSnapshot().document) === before
    if (!unchanged() || !await remote.draft.clearForReload(unchanged)) {
      remote.requireReload('The server restored the version, but your local edits could not be safely replaced. Export JSON, then reload the database version.')
      throw new Error('The server restored the version. This editor and its recovery were kept because local storage or the open map changed. Export your edits before reloading.')
    }
    if (!current()) return
    attempts.clear(); onRestored(latest)
  }
  function duplicate() {
    if (!selected || blocked || (pending && pending.kind !== 'duplicate')) return
    const saved = selected
    void run(async current => {
      assertWebAvailable(saved.document)
      const attempt = attempts.keep({ kind: 'duplicate', versionId: saved.id, requestId: crypto.randomUUID() })
      if (attempt.kind !== 'duplicate' || attempt.versionId !== saved.id) throw new Error('Resolve the pending request first.')
      const copy = await api.duplicate(saved, attempt.requestId)
      if (!current()) return
      attempts.clear(); setNotice(`Duplicated “${copy.title || 'Untitled fold'}” as an independent level. Find it in My stages; your editor stays open.`)
    })
  }
  return <div className="community-backdrop"><section className="community-dialog saved-versions-dialog paper-dialog" role="dialog" aria-modal="true" aria-label="Saved Versions" {...modal}>
    <header className="paper-dialog__header"><div><p className="eyebrow">Working Draft</p><h2 ref={heading} tabIndex={-1}>Saved Versions</h2></div><div className="paper-dialog__header-actions"><HelpButton topic="save" label="Help: Saved Versions" onOpen={setHelp} /><button disabled={busy && !accessLost} aria-label="Close Saved Versions" onClick={onClose}>Close ×</button></div></header>
    <div className="paper-dialog__body-shell">
    <div className="paper-dialog__body saved-versions-content">
    <div className="saved-versions-intro"><p>Keep named, fixed copies of saved revisions. Preview, play, restore or duplicate them later.</p><button aria-expanded={captureOpen} aria-controls="saved-version-form" disabled={busy} onClick={() => setCaptureOpen(open => !open)}>{captureOpen ? 'Hide version form' : 'Save a named version'}</button></div>
    {error && <p ref={errorNotice} role="alert" className="account-error">{error}</p>}{notice && <p role="status">{notice}</p>}
    {!sessionValid && <p role="alert">Account access changed. Close this panel and check your session.</p>}
    {attempts.warning && <p className="community-warning">{attempts.warning}</p>}
    {(recovery.kind === 'conflict' || recovery.kind === 'error') && <p role="alert">Browser recovery needs attention. Export JSON and resolve the storage problem before restoring.</p>}
    <div className="saved-versions-draft"><p><strong>Working Draft · saved revision {sync.revision}</strong><span>{pending?.kind === 'capture' ? `The pending request keeps saved revision ${pending.input.expectedRevision}. Retry Save version to confirm the original copy.` : sync.dirty ? 'Include your unsaved edits with Save draft and create version, or explicitly use the current saved revision below.' : sync.kind !== 'ready' ? 'Resolve the database save state before saving a new version.' : 'This saved revision can be kept as a fixed version, including an unfinished map.'}</span></p></div>
    {captureOpen && <form id="saved-version-form" className="saved-version-form" onSubmit={event => { event.preventDefault(); capture() }}><fieldset disabled={blocked || !!pending}><legend>Save a named version</legend><label>Version name<input maxLength={80} required value={name} onChange={event => setName(event.target.value)} /></label><label>Notes (optional)<textarea rows={2} maxLength={1000} value={notes} onChange={event => setNotes(event.target.value)} /></label></fieldset><div className="saved-version-capture-actions"><button className="primary-button" disabled={!mayCapture}>{pending?.kind === 'capture' ? 'Retry Save version' : saveFirst ? 'Save draft and create version' : 'Save version'}</button>{saveFirst && <button type="button" disabled={!mayCaptureSaved} onClick={() => capture(false)}>Use saved revision {sync.revision}</button>}</div>{saveFirst && <p className="saved-version-capture-note">Using saved revision {sync.revision} keeps the server copy and excludes your unsaved edits.</p>}</form>}
    {pending && <div className="community-warning"><p>A {pending.kind} request is awaiting acknowledgement. Retry the original request; its request ID prevents duplicate writes.</p><button disabled={blocked} onClick={() => { attempts.clear(); setConfirm(false); setNotice('Retry cleared locally. Any completed server action remains in history; refresh before continuing.') }}>Clear pending retry</button></div>}
    <div className="saved-versions-layout"><section className="saved-versions-history" aria-label="Version history"><div className="saved-versions-section-heading"><h3>Version history</h3><button disabled={busy || !sessionValid || accessLost} onClick={() => { void run(current => load(current)) }}>Refresh history</button></div>{!loaded && !error && <p role="status">Loading Saved Versions…</p>}{loaded && !items.length && <p className="saved-versions-empty">No Saved Versions yet. Choose Save a named version to keep the current saved revision.</p>}
      <ul>{items.map(item => <li key={item.id}><button disabled={blocked || !!pending} aria-pressed={selected?.id === item.id} onClick={() => { setSelected(documents[item.id]); setConfirm(false) }}>{documents[item.id] && <TileThumbnail document={documents[item.id].document} title={item.name} />}<strong>{item.name}</strong><time dateTime={item.createdAt}>{new Date(item.createdAt).toLocaleString()}</time><span>From revision {item.sourceRevision}</span>{item.notes && <span>{item.notes}</span>}</button></li>)}</ul>
      {cursor && <button disabled={busy || !sessionValid || accessLost} onClick={() => { void run(current => load(current, cursor)) }}>Load older versions</button>}
    </section><section className="saved-versions-preview" aria-label="Saved Version preview">{selected ? <><h3>{selected.name}</h3><p className="saved-version-meta">From saved revision {selected.sourceRevision} · <time dateTime={selected.createdAt}>{new Date(selected.createdAt).toLocaleString()}</time></p>{selected.notes && <p>{selected.notes}</p>}<MapPreview key={selected.id} document={selected.document} title={selected.draftTitle} /><details className="saved-version-identity"><summary>Version identity</summary><p>Saved Version <code>{selected.id}</code></p><p>Content SHA-256 <code>{selected.contentHash}</code></p><p>Phone results and Approved Versions keep their original content when you restore this copy.</p></details>
    </> : <div className="saved-versions-empty"><h3>Fixed map preview</h3><p>{loaded && !items.length ? 'Your named versions will appear here after you save the first one.' : 'Select a version to inspect its fixed map.'}</p></div>}</section></div>
    </div>
    {help && <GuideSidebar topicId={help} onTopic={setHelp} onClose={() => setHelp(null)} />}
    </div>
    {selected && selectedAvailability?.available && <footer className="saved-versions-footer" role="region" aria-label="Saved Version actions">
      <p className="saved-version-target">Selected version<strong>{selected.name}</strong></p>
      <div className="saved-version-actions" hidden={confirm}>
        <div className="saved-version-playtest" inert={busy || !sessionValid || accessLost}><DesktopPlaytest sourceLabel="Saved Version" readDocument={() => selected.document.schemaVersion === 2 ? selected.document : upgradeV1ToV2(selected.document, selected.draftTitle)} /></div>
        <button ref={restoreButton} disabled={blocked || !!pending || sync.kind !== 'ready' || recovery.kind === 'conflict'} onClick={() => { restoreFocus.current = 'confirm'; setConfirm(true) }}>Restore to draft…</button>
        <button disabled={blocked || (!!pending && pending.kind !== 'duplicate')} onClick={duplicate}>{pending?.kind === 'duplicate' ? 'Retry Duplicate level' : 'Duplicate level'}</button>
      </div>
      {confirm && <section className="saved-version-confirm" aria-label="Confirm restore"><h4>Restore “{selected.name}” to the Working Draft?</h4><p>The saved draft advances to a new revision. All Saved Versions remain. {sync.dirty ? 'Your editor has unsaved changes. Save them as a named backup version first, or explicitly discard them.' : 'The current draft will be replaced.'}</p><div className="saved-version-actions"><button ref={cancelRestore} disabled={busy} onClick={() => { restoreFocus.current = 'trigger'; setConfirm(false) }}>Cancel restore</button>{sync.dirty && !pending && <button disabled={blocked} onClick={() => { void run(current => restore(current, true)) }}>Save backup version, then restore</button>}<button disabled={blocked || (!!pending && pending.kind !== 'restore')} onClick={() => { void run(current => restore(current, false)) }}>{pending?.kind === 'restore' ? 'Retry restore' : sync.dirty ? 'Discard unsaved edits and restore' : 'Confirm restore'}</button></div></section>}
    </footer>}
  </section></div>
}
