import { AvatarName } from '../ui/Avatar'
import { PaperSelect } from '../ui/PaperSelect'
import { Link, useNavigate, useLocation } from 'react-router'
import { useState } from 'react'
import { CHANNELS, COMMUNITY_REPORT_CATEGORIES, PUBLICATION_DIFFICULTIES } from '@journalocracy/contracts'
import type { CommunityReport, PublicAuthor, PublicPublication, PublicVersion } from '@journalocracy/contracts'
import type { Account } from '../projects/api'
import { CommunityApi } from './api'
import type { PublicDetail } from './api'
import { Feedback, MapPreview, Sources, VersionIdentity } from './ui'
import { communityLabel } from './labels'
import { date, downloadMap, stageUrl } from './presentation'
import { useTask, useLoadTask } from './async-state'
import { MapFeedbackPanel, MapVoteCardButton } from './CommunityFeedback'
import { useCommunitySignIn } from './signin-return'
import { getWebAvailability } from '../editor/web-availability'

export function BrowsePage({ api, authorId, account, accountApi, sessionValid }: { api: CommunityApi; authorId?: string; account?: Account | null; accountApi?: CommunityApi | null; sessionValid?: boolean }) {
  const navigate = useNavigate()
  const location = useLocation()
  const [items, setItems] = useState<PublicPublication[]>([]); const [cursor, setCursor] = useState<string | null>(null)
  const [loaded, setLoaded] = useState(false); const [author, setAuthor] = useState<PublicAuthor | null>(null)
  const [query] = useState(() => new URLSearchParams(location.search))
  const [search, setSearch] = useState(query.get('q') ?? ''); const [difficulty, setDifficulty] = useState(query.get('difficulty') ?? ''); const [source, setSource] = useState(query.get('source') ?? '')
  const parameters = (nextCursor?: string | null) => { const value = new URLSearchParams(query); if (authorId) value.set('author', authorId); if (nextCursor) value.set('cursor', nextCursor); else value.delete('cursor'); return value }
  const load = async () => ({ page: await api.browse(parameters()), author: authorId ? await api.author(authorId) : null })
  const accept = (value: Awaited<ReturnType<typeof load>>) => { setItems(value.page.items); setCursor(value.page.nextCursor); setAuthor(value.author); setLoaded(true) }
  const task = useLoadTask(load, accept, api, `${authorId ?? ''}:${query}`)
  return <><section className="community-intro"><h1 data-page-focus tabIndex={-1}>{author ? <AvatarName name={author.displayName} avatarId={author.avatarId} size={56} /> : authorId ? 'An author’s stages' : 'Community'}</h1><p>{author ? author.bio || 'Explore this author’s approved stages.' : 'Browse reviewed stages and explore their mechanisms. Each link opens a fixed approved version.'}</p></section>
    <form className="community-filter" onSubmit={event => { event.preventDefault(); const next = new URLSearchParams(); if (search.trim()) next.set('q', search.trim()); if (difficulty) next.set('difficulty', difficulty); if (source) next.set('source', source); void navigate(`${authorId ? `/community/authors/${authorId}` : '/community'}${next.size ? `?${next}` : ''}`) }}><label>Search stages<input type="search" maxLength={80} value={search} onChange={event => setSearch(event.target.value)} placeholder="Title or description" /></label><label>Difficulty<PaperSelect aria-label="Difficulty" value={difficulty} onChange={event => setDifficulty(event.target.value)}><option value="">All difficulties</option>{PUBLICATION_DIFFICULTIES.map(value => <option key={value} value={value}>{communityLabel(value)}</option>)}</PaperSelect></label><label>Map interaction<PaperSelect aria-label="Map interaction" value={source} onChange={event => setSource(event.target.value)}><option value="">All interactions</option>{Object.entries(CHANNELS).map(([source, definition]) => <option key={source} value={source}>{definition.label}</option>)}</PaperSelect></label><button type="submit" className="primary-button">Find stages</button></form>
    <Feedback {...task} /><div className="community-toolbar"><p>{loaded ? `${items.length} stage${items.length === 1 ? '' : 's'} loaded` : 'Opening the community…'}</p><button disabled={task.busy} onClick={() => { void task.run(load, accept) }}>Refresh stages</button></div>
    <section className="community-grid" aria-label="Published stages" aria-busy={task.busy}>{items.map(item => <article className="community-card" key={item.id}><header><span className="eyebrow">{communityLabel(item.version.difficulty)}</span><span className="community-version-stamp">Version {item.version.number}</span></header><h2><Link to={stageUrl(item.id, item.version.number)}>{item.version.snapshot.title}</Link></h2><p className="byline">By <Link to={`/community/authors/${item.author.id}`}><AvatarName name={item.author.displayName} avatarId={item.author.avatarId} /></Link></p><p className="community-card-description">{item.version.description}</p><Sources sources={item.version.sources} /><MapVoteCardButton publicationId={item.id} publicApi={api} accountApi={accountApi ?? null} account={account} sessionValid={sessionValid ?? false} /><footer><small>Reviewed {new Date(item.version.approvedAt).toLocaleDateString()}</small><Link to={stageUrl(item.id, item.version.number)}>Explore stage ↗</Link></footer></article>)}</section>
    {loaded && !items.length && !task.error && <div className="community-empty"><h2>No stages here yet.</h2><p>{query.size || authorId ? 'Try another search or return to all published stages.' : 'A stage appears here after an independent review. Create and save a map in the workshop, then open Publish.'}</p><Link to={query.size || authorId ? '/community' : '/'}>{query.size || authorId ? 'All published stages' : 'Open the workshop'} ↗</Link></div>}
    {cursor && <button className="community-more" disabled={task.busy} onClick={() => { void task.run(() => api.browse(parameters(cursor)), result => { setItems(previous => [...previous, ...result.items.filter(item => !previous.some(row => row.id === item.id))]); setCursor(result.nextCursor) }) }}>More stages</button>}
  </>
}

function ReportForm({ api, detail, disabled }: { api: CommunityApi; detail: PublicDetail; disabled: boolean }) {
  const task = useTask(api); const [category, setCategory] = useState<CommunityReport['category']>('unplayable'); const [details, setDetails] = useState('')
  const [attempt, setAttempt] = useState<{ category: CommunityReport['category']; details: string } | null>(null); const [sent, setSent] = useState<CommunityReport | null>(null)
  return <section className="community-report-form"><h2>Report this version</h2><p>Explain an issue with version {detail.version.number}. Your report and its response are visible to you and moderators.</p>{sent ? <p role="status" className="account-notice">Your report is {communityLabel(sent.status).toLowerCase()}. <Link to="/community/reports">View your reports</Link>.</p> : <form onSubmit={event => { event.preventDefault(); const body = attempt ?? { category, details: details.trim() }; setAttempt(body); void task.run(() => api.report(detail.id, detail.version, body.category, body.details), setSent) }}><fieldset disabled={disabled || task.busy || attempt !== null}><label>Issue category<PaperSelect aria-label="Issue category" value={category} onChange={event => setCategory(event.target.value as CommunityReport['category'])}>{COMMUNITY_REPORT_CATEGORIES.map(value => <option key={value} value={value}>{communityLabel(value)}</option>)}</PaperSelect></label><label>What happened?<textarea rows={3} required minLength={5} maxLength={1000} value={details} onChange={event => setDetails(event.target.value)} /></label></fieldset><button disabled={disabled || task.busy || (attempt === null && details.trim().length < 5)}>{attempt ? 'Retry this report' : `Send report for version ${detail.version.number}`}</button></form>}<Feedback {...task} />{task.error && <p>Already reported this version? <Link to="/community/reports">Check your original report</Link> before trying again.</p>}</section>
}

export function StagePage({ api, accountApi, id, number, account, sessionValid }: { api: CommunityApi; accountApi: CommunityApi | null; id: string; number?: number; account: Account | null | undefined; sessionValid: boolean }) {
  const signIn = useCommunitySignIn()
  const [detail, setDetail] = useState<PublicDetail | null>(null); const [versions, setVersions] = useState<PublicVersion[]>([]); const [cursor, setCursor] = useState<string | null>(null)
  const load = async () => {
    const detail = await api.publicDetail(id, number)
    return { detail, history: getWebAvailability(detail.document).available ? await api.publicHistory(id) : { items: [], nextCursor: null } }
  }
  const accept = (value: Awaited<ReturnType<typeof load>>) => { setDetail(value.detail); setVersions(value.history.items); setCursor(value.history.nextCursor) }
  const task = useLoadTask(load, accept, api, `${id}:${number ?? "current"}`)
  async function copy() {
    if (!detail) return
    await task.run(() => navigator.clipboard.writeText(`${location.origin}${stageUrl(id, detail.version.number)}`), () => task.setNotice('Fixed version link copied.'))
  }
  if (detail && !getWebAvailability(detail.document).available) return <article className="community-detail"><header><Link to="/community">← Published stages</Link><h1 data-page-focus tabIndex={-1}>Stage unavailable on Web</h1></header><p role="status" className="community-warning">{getWebAvailability(detail.document).message}</p></article>
  return <article className="community-detail"><header><Link to="/community">← Published stages</Link></header><Feedback {...task} />{!detail && !task.error && <p role="status">Checking this fixed map…</p>}{task.error && <button disabled={task.busy} onClick={() => { void task.run(load, accept) }}>Retry stage</button>}{detail && <>
    <header><p className="eyebrow">Approved version {detail.version.number} · {communityLabel(detail.version.difficulty)}</p><h1 data-page-focus tabIndex={-1}>{detail.version.snapshot.title}</h1><p>By <Link to={`/community/authors/${detail.author.id}`}><AvatarName name={detail.author.displayName} avatarId={detail.author.avatarId} /></Link> · Reviewed {date(detail.version.approvedAt)}</p></header><p className="community-detail-description">{detail.version.description}</p><Sources sources={detail.version.sources} /><MapPreview key={detail.version.id} document={detail.document} title={detail.version.snapshot.title} />
    <div className="community-share"><button className="primary-button" onClick={() => downloadMap(detail.document, `wanderfold-${id}-v${detail.version.number}.json`)}>Download stage JSON</button><button disabled={task.busy} onClick={() => { void copy() }}>Copy version link</button><input aria-label="Fixed public version link" readOnly value={`${location.origin}${stageUrl(id, detail.version.number)}`} onFocus={event => event.target.select()} /></div><VersionIdentity {...detail.version.snapshot} />
    <section><h2>Approved versions</h2><p>Each version keeps its original map and description.</p><div className="community-version-links">{versions.map(version => <Link key={version.id} to={stageUrl(id, version.number)} aria-current={version.id === detail.version.id ? 'page' : undefined}>Version {version.number}{version.id === detail.version.id ? ' · viewing' : ''}</Link>)}</div>{cursor && <button disabled={task.busy} onClick={() => { void task.run(() => api.publicHistory(id, cursor), result => { setVersions(previous => [...previous, ...result.items.filter(item => !previous.some(row => row.id === item.id))]); setCursor(result.nextCursor) }) }}>Older approved versions</button>}</section>
    <MapFeedbackPanel key={`${id}:${detail.version.number}`} publicationId={id} versionNumber={detail.version.number} account={account} sessionValid={sessionValid} publicApi={api} accountApi={accountApi} />
    {account?.role === 'admin' && sessionValid && <p><Link to={`/community/review/${detail.version.id}`}>Moderate this publication ↗</Link></p>}
    {account && accountApi ? <ReportForm key={`${account.id}:${detail.version.id}`} api={accountApi} detail={detail} disabled={!sessionValid} /> : <p className="community-report-form">{account !== null ? 'Checking account access…' : <><Link to={signIn}>Sign in to your workshop account</Link> to report an issue with this version.</>}</p>}
  </>}</article>
}

export function MyReportsPage({ api }: { api: CommunityApi }) {
  const [items, setItems] = useState<CommunityReport[]>([]); const [cursor, setCursor] = useState<string | null>(null); const [loaded, setLoaded] = useState(false)
  const accept = (result: Awaited<ReturnType<CommunityApi['reports']>>) => { setItems(result.items); setCursor(result.nextCursor); setLoaded(true) }
  const task = useLoadTask(() => api.reports(), accept, api)
  return <><section className="community-intro"><h1 data-page-focus tabIndex={-1}>Your reports</h1><p>Follow issues you reported and the moderators’ responses.</p></section><Feedback {...task} /><button disabled={task.busy} onClick={() => { void task.run(() => api.reports(), accept) }}>Refresh reports</button><div className="submission-list">{items.map(item => <article key={item.id}><div><p className="eyebrow">{communityLabel(item.category)} · {date(item.createdAt)}</p><h3>{communityLabel(item.status)}</h3><p>{item.details}</p>{item.resolution && <p className="review-note">Response: {item.resolution}</p>}<Link to={stageUrl(item.publicationId)}>Open publication ↗</Link><p><small>The publication may be unavailable while hidden or under review.</small></p></div></article>)}</div>{loaded && !items.length && <p className="community-empty">You haven’t reported a stage. Use Report this version on a stage’s detail page when something needs attention.</p>}{cursor && <button disabled={task.busy} onClick={() => { void task.run(() => api.reports(false, cursor), result => { setItems(previous => [...previous, ...result.items.filter(item => !previous.some(row => row.id === item.id))]); setCursor(result.nextCursor) }) }}>Older reports</button>}</>
}
