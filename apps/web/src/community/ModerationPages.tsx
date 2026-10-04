import { AvatarName } from '../ui/Avatar'
import { Link } from 'react-router'
import { useState } from 'react'
import type { AuthorProfile, CommunityReport } from '@journalocracy/contracts'
import type { CommunityApi, Inspection, ReviewItem } from './api'
import { Feedback, MapPreview, Sources, VersionIdentity } from './ui'
import { communityLabel } from './labels'
import { date, downloadMap, stageUrl } from './presentation'
import { useLoadTask } from './async-state'
import { getWebAvailability } from '../editor/web-availability'

export function ReviewPage({ api, id }: { api: CommunityApi; id: string }) {
  const [moderationReason, setModerationReason] = useState('')
  const [inspection, setInspection] = useState<Inspection | null>(null); const [mine, setMine] = useState<AuthorProfile | null>(null); const [reason, setReason] = useState('')
  const load = async () => ({ inspection: await api.inspect(id), mine: await api.profile() })
  const accept = (result: Awaited<ReturnType<typeof load>>) => { setInspection(result.inspection); setMine(result.mine) }
  const task = useLoadTask(load, accept, api, id)
  const independent = inspection !== null && mine?.id !== inspection.publication.author.id
  function decide(decision: 'approved' | 'rejected') {
    if (!inspection) return
    void task.run(() => api.decide(id, decision, reason.trim()), result => { setInspection({ ...inspection, ...result }); task.setNotice(`Version ${result.submission.number} is ${communityLabel(result.submission.status).toLowerCase()}.`) })
  }
  function changeBlock() {
    if (!inspection) return
    const blocked = inspection.publication.blockedAt === null
    void task.run(() => api.visibility(inspection.publication, blocked, true, moderationReason.trim()), publication => {
      setInspection({ ...inspection, publication })
      task.setNotice(blocked ? 'Publication blocked. Its approved versions are unavailable publicly.' : 'Moderator block removed. The author’s own hiding choice is retained.')
    })
  }
  if (inspection && !getWebAvailability(inspection.document).available) return <section className="community-detail"><h1 data-page-focus tabIndex={-1}>Stage unavailable on Web</h1><p><Link to="/community/moderation">← Review queue</Link></p><p role="status" className="community-warning">{getWebAvailability(inspection.document).message}</p></section>
  return <><section className="community-intro"><h1 data-page-focus tabIndex={-1}>Review stage</h1><p><Link to="/community/moderation">← Review queue</Link></p></section><Feedback {...task} /><button disabled={task.busy} onClick={() => { void task.run(load, accept) }}>Refresh review</button>{!inspection && !task.error && <p role="status">Checking snapshot identity…</p>}{inspection && <section className="community-detail"><header><p className="eyebrow">Version {inspection.submission.number} · Saved revision {inspection.submission.snapshot.draftRevision}</p><h2>{inspection.submission.snapshot.title}</h2><p>By <AvatarName name={inspection.publication.author.displayName} avatarId={inspection.publication.author.avatarId} /> · <span className={`community-status is-${inspection.submission.status}`}>{communityLabel(inspection.submission.status)}</span></p></header><p className="community-detail-description">{inspection.submission.description}</p><Sources sources={inspection.submission.sources} /><MapPreview document={inspection.document} title={inspection.submission.snapshot.title} /><VersionIdentity {...inspection.submission.snapshot} /><button onClick={() => downloadMap(inspection.document, `wanderfold-review-v${inspection.submission.number}.json`)}>Download fixed map JSON</button>{inspection.submission.reviewReason && <p className="review-note">Review: {inspection.submission.reviewReason}</p>}
      {!independent && <p className="community-warning">This is your own publication. Another moderator must review and moderate it.</p>}
      {inspection.submission.status === 'pending' && <div className="community-report-form"><label>Review note<textarea value={reason} onChange={event => setReason(event.target.value)} maxLength={1000} rows={3} disabled={task.busy || !independent} placeholder="For rejection, explain what the author should change." /></label><div className="moderation-actions"><button className="primary-button" disabled={task.busy || !independent} onClick={() => decide('approved')}>Approve version {inspection.submission.number}</button><button disabled={task.busy || !independent || reason.trim().length < 5} onClick={() => decide('rejected')}>Reject with feedback</button></div></div>}
      {inspection.submission.status === 'approved' && <p><Link to={stageUrl(inspection.publication.id, inspection.submission.number)}>Open approved version ↗</Link></p>}
      <section className="community-report-form">
        <h2>Publication visibility</h2>
        <p>{inspection.publication.blockedAt ? `Moderator block: ${inspection.publication.blockedReason}` : 'This publication has no moderator block.'}{inspection.publication.hiddenAt ? ' The author has also hidden this stage.' : ''}</p>
        <label>Publication moderation reason<textarea rows={3} maxLength={1000} value={moderationReason} onChange={event => setModerationReason(event.target.value)} disabled={task.busy || !independent} /></label>
        <button disabled={task.busy || !independent || moderationReason.trim().length < 5} onClick={changeBlock}>{inspection.publication.blockedAt ? 'Remove moderator block' : 'Block publication'}</button>
        <p><small>This changes access to every approved version. It does not rewrite a review or report decision.</small></p>
        <Link to="/community/blocked">Blocked stages ↗</Link>
      </section>
    </section>}</>
}

function ReportReview({ api, report, onResolved }: { api: CommunityApi; report: CommunityReport & { canResolve?: boolean }; onResolved: (report: CommunityReport) => void }) {
  const [inspection, setInspection] = useState<Inspection | null>(null); const [reason, setReason] = useState('')
  const load = async () => { const result = await api.inspect(report.versionId); if (result.publication.id !== report.publicationId || result.submission.status !== 'approved') throw new Error('The report does not match this approved publication.'); return result }
  const task = useLoadTask(load, setInspection, api, `${report.publicationId}:${report.versionId}`)
  const ready = inspection !== null && report.canResolve === true && !task.busy && reason.trim().length >= 5
  function visibility(blocked: boolean) {
    if (!inspection) return
    void task.run(() => api.visibility(inspection.publication, blocked, true, reason.trim()), publication => { setInspection({ ...inspection, publication }); task.setNotice(blocked ? 'Publication blocked. You can now record the action taken.' : 'Moderator block removed. Author hiding, if any, is retained.') })
  }
  function resolve(status: 'dismissed' | 'action_taken') { void task.run(() => api.resolveReport(report.id, status, reason.trim()), onResolved) }
  if (inspection && !getWebAvailability(inspection.document).available) return <p role="status" className="community-warning">{getWebAvailability(inspection.document).message}</p>
  return <section className="community-inspection"><Feedback {...task} /><button disabled={task.busy} onClick={() => { void task.run(load, setInspection) }}>Refresh reported map</button>{!inspection && !task.error && <p role="status">Checking reported version…</p>}{inspection && <><p className="eyebrow">Reported version {inspection.submission.number}</p><h3>{inspection.submission.snapshot.title}</h3><p>By <AvatarName name={inspection.publication.author.displayName} avatarId={inspection.publication.author.avatarId} /></p><MapPreview document={inspection.document} title={inspection.submission.snapshot.title} /><VersionIdentity {...inspection.submission.snapshot} /><p className="community-warning">{inspection.publication.blockedAt ? `Moderator block: ${inspection.publication.blockedReason}` : 'This publication has no moderator block.'}{inspection.publication.hiddenAt ? ' The author has also hidden this stage.' : ''}</p>{report.canResolve === false && <p>Another moderator must handle this report because you authored the publication or the report.</p>}<label>Response and moderation reason<textarea rows={3} maxLength={1000} value={reason} onChange={event => setReason(event.target.value)} disabled={task.busy || report.canResolve !== true} /></label><div className="moderation-actions"><button disabled={!ready} onClick={() => visibility(inspection.publication.blockedAt === null)}>{inspection.publication.blockedAt ? 'Remove moderator block' : 'Block publication'}</button><button disabled={!ready || !inspection.publication.blockedAt} className="primary-button" onClick={() => resolve('action_taken')}>Resolve: action taken</button><button disabled={!ready} onClick={() => resolve('dismissed')}>Dismiss with response</button></div><p><small>Blocking and resolving are separate actions. A resolved report keeps its original response.</small></p></>}</section>
}

export function ModerationPage({ api }: { api: CommunityApi }) {
  const [tab, setTab] = useState<'submissions' | 'reports'>(() => new URLSearchParams(location.search).get('tab') === 'reports' ? 'reports' : 'submissions')
  const [reviews, setReviews] = useState<ReviewItem[]>([]); const [reports, setReports] = useState<(CommunityReport & { canResolve?: boolean })[]>([])
  const [cursor, setCursor] = useState<string | null>(null); const [loaded, setLoaded] = useState(false); const [selected, setSelected] = useState<string | null>(null)
  async function load(kind = tab, next?: string | null) { return kind === 'submissions' ? { kind, page: await api.reviews(next) } as const : { kind, page: await api.reports(true, next) } as const }
  const accept = (value: Awaited<ReturnType<typeof load>>) => { if (value.kind === 'submissions') setReviews(value.page.items); else setReports(value.page.items); setCursor(value.page.nextCursor); setLoaded(true); setSelected(null) }
  const task = useLoadTask(() => load(tab), accept, api, tab)
  function switchTab(next: typeof tab) { if (task.busy) return; setLoaded(false); setCursor(null); setTab(next); setSelected(null) }
  return <><section className="community-intro"><h1 data-page-focus tabIndex={-1}>Review table</h1><p>Inspect each fixed map and give its author a clear decision. Handle reader reports independently.</p><Link to="/community/blocked">Blocked stages ↗</Link></section><div className="community-toolbar"><div role="group" aria-label="Moderation queue"><button disabled={task.busy} aria-pressed={tab === 'submissions'} onClick={() => switchTab('submissions')}>Pending submissions</button><button disabled={task.busy} aria-pressed={tab === 'reports'} onClick={() => switchTab('reports')}>Open reports</button></div><button disabled={task.busy} onClick={() => { void task.run(() => load(tab), accept) }}>Refresh queue</button></div><Feedback {...task} />{!loaded && !task.error && <p role="status">Opening review queue…</p>}
    {tab === 'submissions' ? <section className="community-grid" aria-label="Pending submissions">{reviews.map(item => <article key={item.submission.id} className="community-card"><header><p className="eyebrow"><AvatarName name={item.publication.author.displayName} avatarId={item.publication.author.avatarId} /></p><span className="community-version-stamp">Version {item.submission.number}</span></header><h2>{item.submission.snapshot.title}</h2><p>{item.submission.description}</p><Sources sources={item.submission.sources} /><p><small>Submitted {date(item.submission.createdAt)}</small></p>{!item.canReview && <p className="community-warning">Your publication needs another moderator.</p>}<footer><Link to={`/community/review/${item.submission.id}`}>{item.canReview ? 'Inspect and review' : 'Inspect own submission'} ↗</Link></footer></article>)}</section> : <section className="submission-list" aria-label="Open reports">{reports.map(item => <article key={item.id}><div><p className="eyebrow">{communityLabel(item.category)} · {date(item.createdAt)}</p><h3>Reader report</h3><p>{item.details}</p>{item.canResolve === false && <p className="community-warning">Independent handling required.</p>}</div><div className="submission-actions"><button aria-pressed={selected === item.id} onClick={() => setSelected(selected === item.id ? null : item.id)}>Inspect report and map</button></div>{selected === item.id && <ReportReview key={item.id} api={api} report={item} onResolved={value => { setReports(current => current.filter(item => item.id !== value.id)); setSelected(null); task.setNotice(`Report ${communityLabel(value.status).toLowerCase()}. Its response is retained for the reader.`) }} />}</article>)}</section>}
    {loaded && (tab === 'submissions' ? !reviews.length : !reports.length) && <p className="community-empty">No {tab === 'submissions' ? 'pending submissions' : 'open reports'} in this queue.</p>}{cursor && <button className="community-more" disabled={task.busy} onClick={() => { void task.run(() => load(tab, cursor), value => { if (value.kind === 'submissions') setReviews(current => [...current, ...value.page.items.filter(item => !current.some(row => row.submission.id === item.submission.id))]); else setReports(current => [...current, ...value.page.items.filter(item => !current.some(row => row.id === item.id))]); setCursor(value.page.nextCursor) }) }}>More queue items</button>}
  </>
}
