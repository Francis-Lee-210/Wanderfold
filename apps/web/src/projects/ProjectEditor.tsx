import { SavedVersionsPanel } from '../versions/SavedVersionsPanel'
import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import type { MutableRefObject } from 'react'
import { useModalDialog } from '../dialog/use-modal-dialog'
import { PlaytestPanel } from '../playtests/PlaytestPanel'
import { PublicationPanel } from '../community/PublicationPanel'
import { Workshop } from '../editor/Workshop'
import { openBrowserDraft } from '../editor/view/browser-draft'
import { RemoteDraft } from './remote-draft'
import { errorMessage, localApi } from './api'
import type { Account, ServerDraft } from './api'
import './save-status.css'
import { assertWebAvailable, getWebAvailability } from '../editor/web-availability'
import { WebUnavailableNotice } from '../editor/WebUnavailableNotice'

export type LeaveGuard = MutableRefObject<(() => Promise<boolean>) | null>
interface ProjectEditorProps { account: Account | null; record: ServerDraft | null; onBack: (discardRecovery?: boolean) => void; onOpen: (record: ServerDraft) => void; leaveGuardRef: LeaveGuard; sessionValid: boolean }
export function ProjectEditor(props: ProjectEditorProps) {
  const availability = props.record && getWebAvailability(props.record.document)
  return availability && !availability.available ? <WebUnavailableNotice availability={availability} onBack={props.onBack} /> : <AvailableProjectEditor {...props} />
}
function AvailableProjectEditor({ account, record, onBack, onOpen, leaveGuardRef, sessionValid }: ProjectEditorProps) {
  const [remote] = useState(() => account && record ? new RemoteDraft(account.id, record, localApi.forAccount(account.id)) : null)
  const [draft] = useState(() => remote?.draft ?? openBrowserDraft())
  const state = useSyncExternalStore(remote?.subscribe ?? (() => () => {}), remote?.getSnapshot ?? (() => null))
  const recovery = useSyncExternalStore(draft.subscribe, draft.getSnapshot)
  const [busy, setBusy] = useState(false); const [error, setError] = useState(''); const [success, setSuccess] = useState(''); const [discard, setDiscard] = useState(false)
  const [playtest, setPlaytest] = useState(false)
  const [publication, setPublication] = useState(false)
  const [versions, setVersions] = useState(false)
  const [leaveFailed, setLeaveFailed] = useState(false)
  const [recoveryFailed, setRecoveryFailed] = useState(false)
  const modalTrigger = useRef<HTMLElement | null>(null)
  const opening = useRef(false)
  const actionRunning = useRef(false)
  const session = useRef(sessionValid)
  useEffect(() => { session.current = sessionValid }, [sessionValid])
  const discardDialog = useModalDialog(() => setDiscard(false), busy, discard, () => modalTrigger.current)
  useEffect(() => { if (sessionValid && (!remote || account?.id === remote.owner)) return remote?.start() }, [remote, sessionValid, account?.id])
  useEffect(() => { const guard = () => draft.flush(); leaveGuardRef.current = guard; return () => { if (leaveGuardRef.current === guard) leaveGuardRef.current = null } }, [draft, leaveGuardRef])
  useEffect(() => {
    const unload = (event: BeforeUnloadEvent) => { if (state?.kind === 'saving') { event.preventDefault(); event.returnValue = '' } }
    window.addEventListener('beforeunload', unload); return () => window.removeEventListener('beforeunload', unload)
  }, [state])
  async function back() {
    if (await draft.flush()) onBack()
    else { setLeaveFailed(true); setError('The latest changes are not safely stored in browser recovery. Use a wider window if needed to export JSON before leaving, or explicitly leave without those changes.') }
  }
  async function openPanel(panel: 'playtest' | 'publication' | 'versions', trigger: HTMLElement) {
    if (opening.current || playtest || publication || versions) return
    opening.current = true
    const group = trigger.closest('details.editor-action-group')
    const summary = group?.querySelector<HTMLElement>('summary')
    modalTrigger.current = summary ?? trigger
    if (group?.hasAttribute('open')) summary?.click()
    try {
      const recovered = await draft.flush()
      if (!session.current) return
      setRecoveryFailed(!recovered)
      if (panel === 'playtest') setPlaytest(true)
      else if (panel === 'publication') setPublication(true)
      else setVersions(true)
    } finally { opening.current = false }
  }
  async function action(work: () => Promise<void>) {
    if (actionRunning.current) return
    actionRunning.current = true
    setBusy(true); setError(''); setSuccess('')
    try { await work() } catch (failure) { setError(errorMessage(failure)) } finally { actionRunning.current = false; setBusy(false) }
  }
  async function copy() {
    if (!account || !sessionValid) return
    // Keep this map open after creating a copy, so edits made before a failed
    // create are never replaced by an older retried request's document.
    if (remote) {
      const result = await remote.saveCopy()
      setSuccess(`A separate database copy was saved as “${result.title || 'Untitled fold'}” (revision ${result.revision}). Your current editor remains open; find the copy in My stages.`)
    } else {
      throw new Error('Return to My stages and create a project, then import your exported sketchbook JSON.')
    }
  }
  async function copyProjectLink() {
    if (!remote) return
    await navigator.clipboard.writeText(`${location.origin}/projects/${remote.id}`)
    setSuccess('Project link copied. It opens this Working Draft after the account is confirmed.')
  }
  function saveDraft() {
    if (!remote || !session.current || account?.id !== remote.owner) return
    draft.commitPendingInputs()
    void remote.save()
  }
  async function saveForContinuation() {
    if (!remote || !session.current || account?.id !== remote.owner) throw new Error('Check account access before saving and continuing.')
    const saved = await remote.saveForContinuation()
    if (!session.current || account?.id !== remote.owner) throw new Error('The account changed. Reopen this panel before continuing.')
    return saved
  }
  const saveLabel = state?.kind === 'saving' ? 'Saving draft…' : state?.kind === 'conflict' ? 'Save conflict' : state?.kind === 'error' ? 'Save failed' : state?.dirty ? `Unsaved edits · revision ${state.revision} saved` : `Saved · revision ${state?.revision}`
  return <div className="project-editor" aria-busy={busy}>
    <div inert={busy && !discard && !playtest && !publication && !versions} className="editor-surface"><Workshop draft={draft}
      saveState={state ? { ...state, sessionValid: sessionValid && account?.id === remote?.owner } : undefined}
      onSave={remote ? saveDraft : undefined}
      syncStatus={state ? `Working Draft · ${state.dirty ? 'unsaved edits · ' : ''}saved revision ${state.revision}${state.kind === 'conflict' ? ' · conflict' : ''}` : undefined}
      navigation={<div className="project-bar"><button className="project-back" disabled={state?.kind === 'saving'} onClick={() => { void back() }}>← {account ? 'My stages' : 'Account access'}</button><span className="project-identity">{remote ? account?.email || account?.name : 'Browser-only sketchbook'}</span>{remote && <div className="editor-save-group editor-save"><button disabled={!sessionValid || state?.kind === 'saving' || state?.kind === 'conflict'} className="primary-button" data-save-draft onClick={saveDraft}>Save draft</button><div className={`editor-save-state is-${state?.kind}`} role={state?.kind === 'error' || state?.kind === 'conflict' ? 'alert' : 'status'}><span>{saveLabel}</span>{(state?.kind === 'error' || state?.kind === 'conflict') && <details><summary>Save details</summary><div className="editor-save-details"><p>{state.text}</p>{state.kind === 'conflict' && <button disabled={!sessionValid} onClick={event => { modalTrigger.current = event.currentTarget.closest('details')?.querySelector('summary') ?? event.currentTarget; setDiscard(true) }}>Reload database version</button>}</div></details>}</div></div>}</div>}
      primaryActions={remote && <><button className="editor-versions" disabled={!sessionValid || state?.kind === 'saving'} onClick={event => { void openPanel('versions', event.currentTarget) }}>Saved Versions</button></>}
      fileActions={remote && <button disabled={!sessionValid || state?.kind === 'saving'} onClick={() => { void action(copy) }}>Duplicate level</button>}
      playActions={remote ? <button disabled={!sessionValid || state?.kind === 'saving'} onClick={event => { void openPanel('playtest', event.currentTarget) }}>On phone</button> : <button onClick={() => setSuccess('Sign in and create a saved stage in My stages to test on a phone.')}>On phone</button>}
      shareActions={remote && <><button disabled={!sessionValid || state?.kind === 'saving'} onClick={event => { void openPanel('publication', event.currentTarget) }}>Publish</button><button disabled={!sessionValid} onClick={() => { void action(copyProjectLink) }}>Copy project link</button></>}
    /></div>
    {error && <div className="project-message" role="alert"><p>{error}</p>{leaveFailed && <button onClick={() => onBack(true)}>Leave without saving browser recovery</button>}<button onClick={() => { setError(''); setLeaveFailed(false) }}>Keep editing</button></div>}
    {success && <div className="project-message project-success" role="status"><p>{success}</p><button onClick={() => setSuccess('')}>Dismiss</button></div>}
    {playtest && account && remote && state && <PlaytestPanel key={`${remote.owner}:${remote.id}`} owner={remote.owner} draftId={remote.id} sync={state} recoveryFailed={recoveryFailed} recoveryConflict={recovery.kind === 'conflict'} sessionValid={sessionValid && account.id === remote.owner} returnFocus={() => modalTrigger.current} onClose={() => setPlaytest(false)} onSaveForContinuation={saveForContinuation} readConfirmedRevision={() => remote.confirmedRevision()} matchesConfirmedRevision={(saved, clean) => remote.matchesConfirmedRevision(saved, clean)} />}
    {versions && account && remote && state && <SavedVersionsPanel key={`${remote.owner}:${remote.id}`} remote={remote} sync={state} sessionValid={sessionValid && account.id === remote.owner} returnFocus={() => modalTrigger.current} onClose={() => setVersions(false)} onRestored={onOpen} />}
    {publication && account && remote && state && <PublicationPanel owner={remote.owner} avatarId={account.avatarId} draftId={remote.id} sync={state} recoveryFailed={recoveryFailed} recoveryConflict={recovery.kind === 'conflict'} sessionValid={sessionValid && account.id === remote.owner} returnFocus={() => modalTrigger.current} onClose={() => setPublication(false)} />}
    {discard && <div className="decision-backdrop"><section role="dialog" {...discardDialog} aria-modal="true" aria-labelledby="discard-title"><h2 id="discard-title">Replace the open map?</h2><p>Reloading discards this editor’s changes. Export JSON or duplicate this level first if you want to keep them.</p><button disabled={busy} onClick={() => setDiscard(false)}>Keep editing</button><button className="primary-button" disabled={busy} onClick={() => { void action(async () => {
      if (!remote) return
      const latest = await localApi.forAccount(remote.owner).get(remote.id)
      assertWebAvailable(latest.document)
      if (!session.current || account?.id !== remote.owner) throw new Error('The account session changed. Check your session before reloading.')
      if (!await draft.clearForReload(() => session.current && account?.id === remote.owner)) throw new Error('Another tab or a storage error prevented replacement. Export your copy and close the other tab, then reopen this project.')
      onOpen(latest)
    }) }}>Discard changes and reload</button></section></div>}
  </div>
}
