import { Link } from 'react-router'
import { useEffect, useRef, useState } from 'react'
import { LegacyDraftRecovery } from './LegacyDraftRecovery'
import { blankSheet } from '../editor/view/browser-draft'
import type { LevelDocumentV2 } from '@journalocracy/contracts'
import { errorMessage, localApi } from './api'
import type { Account, DraftSummary, ServerDraft } from './api'

export function ProjectLibrary({ account, accessAvailable, onOpen, onSignOut }: { account: Account; accessAvailable: boolean; onOpen: (record: ServerDraft) => boolean; onSignOut: () => Promise<void> }) {
  const [api] = useState(() => localApi.forAccount(account.id))
  const [archived, setArchived] = useState(false); const [rows, setRows] = useState<DraftSummary[]>([])
  const [cursor, setCursor] = useState<string | null>(null); const [busy, setBusy] = useState(true); const [error, setError] = useState('')
  const [title, setTitle] = useState(''); const [refresh, setRefresh] = useState(0); const [retryCreate, setRetryCreate] = useState(false)
  const lifetime = useRef(0); const creation = useRef<{ requestId: string; document: LevelDocumentV2 } | null>(null)
  useEffect(() => {
    const generation = ++lifetime.current
    void api.list(archived).then(result => { if (generation === lifetime.current) { setRows(result.drafts); setCursor(result.nextCursor); setBusy(false) } }).catch(failure => { if (generation === lifetime.current) { setError(errorMessage(failure)); setBusy(false) } })
    const invalidate = () => { lifetime.current++ }
    return invalidate
  }, [api, archived, refresh])
  async function run(action: () => Promise<void>) {
    if (busy) return
    const generation = lifetime.current; setBusy(true); setError('')
    try { await action() } catch (failure) { if (generation === lifetime.current) setError(errorMessage(failure)) }
    finally { if (generation === lifetime.current) setBusy(false) }
  }
  async function create() {
    if (!creation.current) { creation.current = { requestId: crypto.randomUUID(), document: blankSheet(title.trim() || 'Untitled fold') }; setRetryCreate(true) }
    const pending = creation.current; const generation = lifetime.current
    const record = await api.create(pending.document, pending.requestId)
    // Keep the idempotency key and payload until the editor actually opens. A response
    // that lands after access was lost, or after an account switch, must neither reveal
    // account-private state nor forget the retry that prevents a duplicate stage.
    if (generation !== lifetime.current || creation.current !== pending || !onOpen(record)) return
    creation.current = null; setRetryCreate(false)
  }
  async function open(id: string) { const generation = lifetime.current; const record = await api.get(id); if (generation === lifetime.current) onOpen(record) }
  function reload(nextArchived = archived) { lifetime.current++; setBusy(true); setError(''); setRows([]); setCursor(null); setArchived(nextArchived); setRefresh(value => value + 1) }
  return <main hidden={!accessAvailable} inert={!accessAvailable} aria-busy={!accessAvailable} className="library-page"><header className="library-header"><Link to="/" className="account-wordmark">Swaybound <span>THE PAPER WORKSHOP</span></Link><Link to="/community">Community</Link><Link to="/community/authoring">Author’s desk</Link><Link to="/account">Account settings</Link>{account.role === 'admin' && <Link to="/community/moderation">Review table</Link>}<div><span>{account.name}</span><small>{account.email ? `${account.email} · ${account.emailVerified ? 'Verified email' : 'Verification pending'}` : `${account.username || 'Account'} · No email added`} · Signed in · {account.role === 'admin' ? 'Administrator' : 'Author'}</small></div><button disabled={busy || !accessAvailable} onClick={() => { void run(onSignOut) }}>Sign out</button></header>
    <section className="library-intro"><p className="eyebrow">YOUR LOCAL COLLECTION</p><h1>Every journey begins<br/>with a blank stage.</h1><p>Your drafts and test results belong to this account. Use Author’s desk for submissions and your reports.{account.role === 'admin' ? ' Review table contains independent moderation; your own work needs another administrator.' : ''}</p></section>
    <LegacyDraftRecovery account={account} accessAvailable={accessAvailable} onOpen={onOpen} />
    <form className="new-stage" onSubmit={event => { event.preventDefault(); void run(create) }}><label>Name a new stage<input value={title} onChange={event => setTitle(event.target.value)} placeholder="The lantern garden" maxLength={80} disabled={busy || retryCreate} /></label><button className="primary-button" disabled={busy} type="submit">{retryCreate ? 'Retry creating stage' : 'Create stage'} <span aria-hidden="true">＋</span></button></form>
    <div className="collection-toolbar"><div role="group" aria-label="Project collection"><button disabled={busy} aria-pressed={!archived} onClick={() => reload(false)}>My stages</button><button disabled={busy} aria-pressed={archived} onClick={() => reload(true)}>Archived</button></div><button disabled={busy} onClick={() => reload()}>Refresh</button></div>
    {error && <p role="alert" className="account-error">{error}</p>}
    <section className="stage-collection" aria-label={archived ? 'Archived stages' : 'My stages'} aria-busy={busy}>{rows.map((row, index) => <article className="stage-card" key={row.id}><div className="stage-card-art" aria-hidden="true"><span>{String(index + 1).padStart(2, '0')}</span><b>✦</b><i/></div><div className="stage-card-content"><p className="eyebrow">{row.schemaVersion === 1 ? 'LEGACY V1' : 'PAPER THEATRE'} · REVISION {row.revision}</p><h2>{row.title || 'Untitled fold'}</h2><p>Saved {new Date(row.updatedAt).toLocaleString()}</p><div><button className="primary-button" disabled={busy} onClick={() => { void run(() => open(row.id)) }}>{archived ? 'Open archived map' : 'Open stage'} ↗</button><button disabled={busy} onClick={() => { void run(async () => { const generation = lifetime.current; await api.archive(row, !archived); if (generation === lifetime.current) reload() }) }}>{archived ? 'Restore' : 'Archive'}</button></div></div></article>)}</section>
    {!rows.length && !busy && !error && <div className="empty-collection"><span aria-hidden="true">✧</span><h2>{archived ? 'No archived stages.' : 'A place for your first idea.'}</h2><p>{archived ? 'Archived maps remain recoverable here.' : 'Name a stage above to start your account project.'}</p></div>}
    {busy && <p role="status" className="library-loading">Opening the local collection…</p>}{cursor && <button className="load-more" disabled={busy} onClick={() => { void run(async () => { const generation = lifetime.current; const result = await api.list(archived, cursor); if (generation === lifetime.current) { setRows(previous => [...previous, ...result.drafts.filter(row => !previous.some(item => item.id === row.id))]); setCursor(result.nextCursor) } }) }}>Load more stages</button>}
    <footer className="library-footer">Stages belong to this account.{!import.meta.env.PROD && <a href="http://127.0.0.1:8025/" target="_blank" rel="noreferrer">Local inbox ↗</a>}</footer>
  </main>
}
