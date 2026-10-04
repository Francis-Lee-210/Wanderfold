import { AvatarName } from '../ui/Avatar'
import { PaperSelect } from '../ui/PaperSelect'
import { useState } from 'react'
import { PUBLICATION_DIFFICULTIES } from '@journalocracy/contracts'
import type { AuthorProfile, AvatarId, ManagedPublication, PublicVersion } from '@journalocracy/contracts'
import type { SyncState } from '../projects/remote-draft'
import { localApi } from '../projects/api'
import { CommunityApi } from './api'
import { SubmissionAttempt, tabStorage } from './attempt'
import { Dialog, Feedback } from './ui'
import { useLoadTask } from './async-state'
import { ProfileForm } from './ProfileForm'
import { PublicationHistory } from './PublicationHistory'
import './community.css'
import './publication-dialog.css'

export function PublicationPanel({ owner, avatarId, draftId, sync, recoveryFailed = false, recoveryConflict = false, sessionValid = true, returnFocus, onClose }: { owner: string; avatarId?: AvatarId; draftId: string; sync: SyncState; recoveryFailed?: boolean; recoveryConflict?: boolean; sessionValid?: boolean; returnFocus?: () => HTMLElement | null; onClose: () => void }) {
  const [api] = useState(() => new CommunityApi(localApi.forAccount(owner)))
  const [attempt] = useState(() => new SubmissionAttempt(owner, draftId, tabStorage()))
  const [profile, setProfile] = useState<AuthorProfile | null>(null); const [publication, setPublication] = useState<ManagedPublication | null>(null)
  const [loaded, setLoaded] = useState(false); const [historyKey, setHistoryKey] = useState(0)
  const [hasPending, setHasPending] = useState(false); const [historyReady, setHistoryReady] = useState(false)
  const [description, setDescription] = useState(attempt.value?.description ?? '')
  const [difficulty, setDifficulty] = useState<PublicVersion['difficulty']>(attempt.value?.difficulty ?? 'gentle')
  const load = async () => ({ profile: await api.profile(), publication: await api.forDraft(draftId) })
  const accept = (value: Awaited<ReturnType<typeof load>>) => { setProfile(value.profile); setPublication(value.publication); setLoaded(true); setHistoryReady(value.publication === null); setHistoryKey(key => key + 1) }
  const task = useLoadTask(load, accept, api, draftId)
  const creationAllowed = sessionValid && loaded && profile !== null && !task.busy && (attempt.value !== null || (!recoveryConflict && historyReady && !hasPending && !sync.dirty && sync.kind === 'ready' && description.trim().length > 0))
  function submit() {
    if (!creationAllowed) return
    const request = attempt.keep({ requestId: crypto.randomUUID(), expectedRevision: sync.revision, description: description.trim(), difficulty })
    void task.run(() => api.submit(draftId, request), result => {
      attempt.clear(); setPublication(result.publication); setHasPending(result.submission.status === 'pending'); setHistoryReady(false); setHistoryKey(key => key + 1)
      task.setNotice(`Submission version ${result.submission.number} is ${result.submission.status}. It contains fixed saved revision ${result.submission.snapshot.draftRevision}; later Working Draft edits cannot change it.`)
    })
  }
  return <Dialog title="Publish your stage" busy={task.busy} returnFocus={returnFocus} onClose={onClose}><div className="publication-dialog-content"><Feedback {...task} />{recoveryFailed && <p className="community-warning" role="alert">Local recovery failed. Your current edits may not survive closing this tab. Close this panel and export JSON or retry browser recovery. Previously saved publication history remains available below.</p>}{recoveryConflict && <p className="community-warning" role="alert">Another tab changed this map’s browser recovery. Export your current edits and resolve the conflict before making a new submission. Saved history remains available below.</p>}{attempt.warning && <p className="community-warning">{attempt.warning}</p>}{!loaded && !task.error && <p role="status">Opening publication details…</p>}{task.error && <button disabled={task.busy} onClick={() => { void task.run(load, accept) }}>Refresh publication</button>}
    {loaded && !profile && <section className="publication-prerequisite" aria-label="Author profile prerequisite"><p className="publication-current-step">Current step: Author profile</p><ProfileForm key="new-profile" api={api} profile={null} onSaved={setProfile} /><p className="publication-next-step">Next: add a stage description and submit a saved revision for review.</p></section>}
    {loaded && profile && <section className="publication-submit"><p className="publication-author">Publishing as <strong><AvatarName name={profile.displayName} avatarId={avatarId ?? profile.avatarId} /></strong></p><h3>Submit a saved revision</h3><p>A Submission keeps a fixed copy of the saved map, description and difficulty. An independent moderator reviews it before it can become an Approved Version.</p><div className="publication-draft-state"><p><strong>Working Draft · saved revision {sync.revision}</strong><span>{attempt.value ? `The retry keeps original saved revision ${attempt.value.expectedRevision}.` : sync.dirty ? 'Unsaved edits are in the editor. Save draft first to include them in a new submission.' : sync.kind !== 'ready' ? 'Resolve the database save state before a new submission.' : 'Ready to capture this saved revision.'}</span></p>{sync.dirty && <button disabled={task.busy} onClick={onClose}>Return to editor to save</button>}</div><form onSubmit={event => { event.preventDefault(); submit() }}><fieldset disabled={task.busy || attempt.value !== null}><label>Stage description<textarea rows={3} required maxLength={1200} value={description} onChange={event => setDescription(event.target.value)} placeholder="Describe the journey and its main interactions." /></label><label>Difficulty<PaperSelect aria-label="Difficulty" value={difficulty} onChange={event => setDifficulty(event.target.value as PublicVersion['difficulty'])}>{PUBLICATION_DIFFICULTIES.map(value => <option key={value} value={value}>{value[0].toUpperCase() + value.slice(1)}</option>)}</PaperSelect></label></fieldset><button type="submit" className="primary-button" disabled={!creationAllowed}>{attempt.value ? `Retry submission · revision ${attempt.value.expectedRevision}` : `Submit saved revision ${sync.revision}`}</button></form>{attempt.value && <div className="community-warning"><p>This tab retains the original request until acknowledged. Refresh version history before discarding a retry.</p><button disabled={task.busy} onClick={() => { attempt.clear(); task.setNotice('This tab’s retry was cleared. Any server submission remains in version history.') }}>Discard this retry</button></div>}<a href="/community/authoring" target="_blank" rel="noreferrer">Author profile and publications ↗</a></section>}
    {hasPending && <p className="community-warning">A version is awaiting review. Withdraw it below before submitting another version.</p>}
    {publication && <PublicationHistory key={`${publication.id}:${historyKey}`} api={api} publicationId={publication.id} onPendingChange={pending => { setHasPending(pending); setHistoryReady(true); if (!pending) task.setNotice('') }} />}
    </div></Dialog>
}
