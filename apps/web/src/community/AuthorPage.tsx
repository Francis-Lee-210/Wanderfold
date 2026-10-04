import { Link } from 'react-router'
import { useState } from 'react'
import type { AuthorProfile, AvatarId } from '@journalocracy/contracts'
import type { CommunityApi, OwnPublication } from './api'
import { ProfileForm } from './ProfileForm'
import { Feedback } from './ui'
import { communityLabel } from './labels'
import { stageUrl } from './presentation'
import { useLoadTask } from './async-state'

export function AuthorPage({ api, avatarId }: { api: CommunityApi; avatarId?: AvatarId }) {
  const [profile, setProfile] = useState<AuthorProfile | null>(null); const [loaded, setLoaded] = useState(false)
  const [items, setItems] = useState<OwnPublication[]>([]); const [cursor, setCursor] = useState<string | null>(null)
  const load = async () => ({ profile: await api.profile(), publications: await api.own() })
  const accept = (result: Awaited<ReturnType<typeof load>>) => { setProfile(result.profile); setItems(result.publications.items); setCursor(result.publications.nextCursor); setLoaded(true) }
  const task = useLoadTask(load, accept, api)
  return <><section className="community-intro"><h1 data-page-focus tabIndex={-1}>Author’s desk</h1><p>Choose your public byline and follow each stage through review. Submit new versions from Publish in the map editor.</p></section><Feedback {...task} /><button disabled={task.busy} onClick={() => { void task.run(load, accept) }}>Refresh author desk</button>{!loaded && !task.error && <p role="status">Opening your publications…</p>}{loaded && <ProfileForm key={profile?.revision ?? 0} api={api} profile={profile} avatarId={avatarId} onSaved={value => { setProfile(value); task.setNotice('Your saved public profile is shown below.') }} />}
    <section className="community-grid" aria-label="Your publications">{items.map(item => <article key={item.id} className="community-card"><header><span className="eyebrow">{item.blockedAt ? 'Blocked' : item.hiddenAt ? 'Hidden' : item.currentVersionId ? 'Public stage' : item.latestSubmission?.status === 'pending' ? 'In review' : 'Unpublished'}</span>{item.latestSubmission && <span className="community-version-stamp">Version {item.latestSubmission.number}</span>}</header><h2>{item.latestSubmission?.snapshot.title ?? 'Publication'}</h2>{item.latestSubmission && <><span className={`community-status is-${item.latestSubmission.status}`}>{communityLabel(item.latestSubmission.status)}</span><p>{item.latestSubmission.description}</p></>}{item.currentVersionId && item.latestSubmission?.id !== item.currentVersionId && !item.hiddenAt && !item.blockedAt && <p className="community-warning">An earlier approved version is still public. See its Public stage link below.</p>}{item.blockedReason && <p className="review-note">{item.blockedReason}</p>}<footer><Link to={`/community/manage/${item.id}`}>Manage versions ↗</Link>{item.currentVersionId && !item.hiddenAt && !item.blockedAt && <Link to={stageUrl(item.id)}>Public stage ↗</Link>}</footer></article>)}</section>
    {loaded && !items.length && <div className="community-empty"><h2>No submissions yet.</h2><p>Open a saved stage in your workshop, choose Publish, and submit its fixed version for review.</p><Link to="/projects">Open My stages ↗</Link></div>}{cursor && <button className="community-more" disabled={task.busy} onClick={() => { void task.run(() => api.own(cursor), result => { setItems(previous => [...previous, ...result.items.filter(item => !previous.some(row => row.id === item.id))]); setCursor(result.nextCursor) }) }}>More publications</button>}
  </>
}
