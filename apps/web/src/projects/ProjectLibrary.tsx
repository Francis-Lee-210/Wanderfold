import { useCallback, useEffect, useRef, useState } from 'react'
import { SiteHeader } from '../ui/SiteHeader'
import { LegacyDraftRecovery } from './LegacyDraftRecovery'
import { blankThemeSheet, defaultThemeProfile } from '../editor/authoring-policy'
import { ThemeFields } from '../editor/view/ThemeFields'
import type { LevelDocumentV2 } from '@journalocracy/contracts'
import { errorMessage, localApi } from './api'
import type { Account, DraftSummary, ServerDraft } from './api'
import { StageCard } from './StageCard'
import { SavedPreviewCache } from './saved-preview-cache'
import './library-previews.css'
import { getWebAvailability } from '../editor/web-availability'

export function ProjectLibrary({ account, accessAvailable, onOpen, onSignOut }: { account: Account; accessAvailable: boolean; onOpen: (record: ServerDraft) => boolean; onSignOut: () => Promise<void> }) {
  const [api] = useState(() => localApi.forAccount(account.id))
  const [previews] = useState(() => new SavedPreviewCache(account.id, (id, signal) => api.get(id, signal)))
  const [archived, setArchived] = useState(false); const [rows, setRows] = useState<DraftSummary[]>([])
  const [cursor, setCursor] = useState<string | null>(null); const [busy, setBusy] = useState(true); const [error, setError] = useState('')
  const [activity, setActivity] = useState<{ kind: 'loading' | 'creating' | 'opening' | 'archiving' | 'restoring' | 'signout'; id?: string } | null>({ kind: 'loading' })
  const [title, setTitle] = useState(''); const [refresh, setRefresh] = useState(0); const [retryCreate, setRetryCreate] = useState(false)
  const [profile, setProfile] = useState(() => defaultThemeProfile('glowworm-gouache-v1'))
  const lifetime = useRef(0); const creation = useRef<{ requestId: string; document: LevelDocumentV2 } | null>(null)
  useEffect(() => {
    if (!accessAvailable) previews.clear()
    return () => previews.clear()
  }, [previews, accessAvailable, archived, refresh])
  const acceptPreviewRecord = useCallback((summary: DraftSummary, record: ServerDraft) => {
    if (!accessAvailable) return
    setRows(previous => {
      const current = previous.find(row => row.id === summary.id)
      if (!current || current.revision !== summary.revision || current.contentHash !== summary.contentHash) return previous
      if (getWebAvailability(record.document).reason === 'mobile-only-theme') return previous.filter(row => row.id !== record.id)
      if (Boolean(record.archivedAt) !== archived) return previous.filter(row => row.id !== record.id)
      if (record.revision === current.revision) return previous
      // A save in another tab may land between list and GET. Update text and image
      // together from the same hash-checked server read, never from browser recovery.
      const metadata: DraftSummary = { id: record.id, title: record.title, schemaVersion: record.schemaVersion, revision: record.revision, contentHash: record.contentHash, archivedAt: record.archivedAt, createdAt: record.createdAt, updatedAt: record.updatedAt }
      return previous.map(row => row.id === metadata.id ? metadata : row)
    })
  }, [accessAvailable, archived])
  useEffect(() => {
    const generation = ++lifetime.current
    void api.list(archived).then(result => { if (generation === lifetime.current) { setRows(result.drafts); setCursor(result.nextCursor); setBusy(false); setActivity(null) } }).catch(failure => { if (generation === lifetime.current) { setError(errorMessage(failure)); setBusy(false); setActivity(null) } })
    const invalidate = () => { lifetime.current++ }
    return invalidate
  }, [api, archived, refresh])
  async function run(kind: NonNullable<typeof activity>['kind'], action: () => Promise<void>, id?: string) {
    if (busy) return
    const generation = lifetime.current; setBusy(true); setActivity({ kind, id }); setError('')
    try { await action() } catch (failure) { if (generation === lifetime.current) setError(errorMessage(failure)) }
    finally { if (generation === lifetime.current) { setBusy(false); setActivity(null) } }
  }
  async function create() {
    if (!creation.current) { creation.current = { requestId: crypto.randomUUID(), document: blankThemeSheet(title.trim() || 'Untitled fold', profile) }; setRetryCreate(true) }
    const pending = creation.current; const generation = lifetime.current
    const record = await api.create(pending.document, pending.requestId)
    // Keep the idempotency key and payload until the editor actually opens. A response
    // that lands after access was lost, or after an account switch, must neither reveal
    // account-private state nor forget the retry that prevents a duplicate stage.
    if (generation !== lifetime.current || creation.current !== pending || !onOpen(record)) return
    creation.current = null; setRetryCreate(false)
  }
  async function open(id: string) { const generation = lifetime.current; const record = await api.get(id); if (generation === lifetime.current) onOpen(record) }
  function reload(nextArchived = archived) { lifetime.current++; setBusy(true); setActivity({ kind: 'loading' }); setError(''); setRows([]); setCursor(null); setArchived(nextArchived); setRefresh(value => value + 1) }
  const busyMessage = activity?.kind === 'creating' ? 'Creating your stage…' : activity?.kind === 'opening' ? 'Opening your stage…' : activity?.kind === 'archiving' ? 'Archiving your stage…' : activity?.kind === 'restoring' ? 'Restoring your stage…' : activity?.kind === 'signout' ? 'Signing out…' : 'Loading your stages…'
  return <main hidden={!accessAvailable} inert={!accessAvailable} aria-busy={!accessAvailable} className="library-page">
    <SiteHeader active="stages" account={account} disabled={busy || !accessAvailable} signingOut={activity?.kind === 'signout'} onSignOut={() => { void run('signout', onSignOut) }} />
    <section className="library-intro"><p className="eyebrow">YOUR LOCAL COLLECTION</p><h1 data-page-focus tabIndex={-1}>Every journey begins<br/>with a blank stage.</h1><p>Your drafts and test results belong to this account. Use Author’s desk for submissions and your reports.</p><p className="library-account-summary">{account.email ? `${account.email} · ${account.emailVerified ? 'Verified email' : 'Verification pending'}` : `${account.username || 'Account'} · No email added`} · Signed in · {account.role === 'admin' ? 'Administrator' : 'Author'}</p></section>
    <LegacyDraftRecovery account={account} accessAvailable={accessAvailable} onOpen={onOpen} />
    <form className="new-stage" onSubmit={event => { event.preventDefault(); void run('creating', create) }}><div className="new-stage-profile"><label>Name a new stage<input value={title} onChange={event => setTitle(event.target.value)} placeholder="The lantern garden" maxLength={80} disabled={busy || retryCreate} /></label><ThemeFields profile={profile} onChange={setProfile} disabled={busy || retryCreate} showPreview /><p className="micro-copy">{profile.assetPackId === 'alpine-gouache-v1' ? 'Starts at 32 × 64 with an extending mountain background. Extend its height as you build.' : 'Starts at 32 × 18. Resize within the shared map budget.'}{retryCreate ? ' The theme, scene and title are held for this retry.' : ''}</p></div><button className="primary-button" disabled={busy} type="submit">{activity?.kind === 'creating' ? 'Creating stage…' : retryCreate ? 'Retry creating stage' : 'Create stage'}</button></form>
    <div className="collection-toolbar"><div role="group" aria-label="Project collection"><button disabled={busy} aria-pressed={!archived} onClick={() => reload(false)}>Active stages</button><button disabled={busy} aria-pressed={archived} onClick={() => reload(true)}>Archived</button></div><button disabled={busy} onClick={() => reload()}>Refresh</button></div>
    {error && <p role="alert" className="account-error">{error}</p>}
    {busy && <p role="status" className="library-loading">{busyMessage}</p>}
    <section className="stage-collection" aria-label={archived ? 'Archived stages' : 'My stages'} aria-busy={busy}>{accessAvailable && rows.map(row => <StageCard key={row.id} row={row} cache={previews} enabled={accessAvailable} busy={busy} archived={archived} activity={activity} onRecord={acceptPreviewRecord} onOpen={() => { void run('opening', () => open(row.id), row.id) }} onArchive={() => { void run(archived ? 'restoring' : 'archiving', async () => { const generation = lifetime.current; await api.archive(row, !archived); if (generation === lifetime.current) reload() }, row.id) }} />)}</section>
    {!rows.length && !busy && !error && <div className="empty-collection"><h2>{archived ? 'No archived stages.' : 'Create your first stage.'}</h2><p>{archived ? 'Stages you archive remain recoverable here.' : 'Give it a name above, then start building in the editor.'}</p></div>}
    {cursor && <button className="load-more" disabled={busy} onClick={() => { void run('loading', async () => { const generation = lifetime.current; const result = await api.list(archived, cursor); if (generation === lifetime.current) { setRows(previous => [...previous, ...result.drafts.filter(row => !previous.some(item => item.id === row.id))]); setCursor(result.nextCursor) } }) }}>Load more stages</button>}
    <footer className="library-footer">Stages belong to this account.</footer>
  </main>
}
