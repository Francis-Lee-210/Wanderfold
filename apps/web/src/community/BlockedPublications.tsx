import { AvatarName } from '../ui/Avatar'
import { Link } from 'react-router'
import { useState } from 'react'
import type { BlockedPublication, CommunityApi } from './api'
import { useLoadTask } from './async-state'
import { date } from './presentation'
import { Feedback, Sources } from './ui'

export function BlockedPublications({ api }: { api: CommunityApi }) {
  const [items, setItems] = useState<BlockedPublication[]>([])
  const [cursor, setCursor] = useState<string | null>(null)
  const [loaded, setLoaded] = useState(false)
  const accept = (page: Awaited<ReturnType<CommunityApi['blocked']>>) => {
    setItems(page.items); setCursor(page.nextCursor); setLoaded(true)
  }
  const task = useLoadTask(() => api.blocked(), accept, api)
  return <>
    <section className="community-intro">
      <p className="eyebrow">PUBLICATION MODERATION</p>
      <h1>Revisit a closed stage.</h1>
      <p>Blocked stages remain here after a report is resolved. Inspect the map before removing a block; the author’s own hiding choice is retained.</p>
      <Link to="/community/moderation">← Review queue</Link>
    </section>
    <Feedback {...task} />
    <button disabled={task.busy} onClick={() => { void task.run(() => api.blocked(), accept) }}>Refresh blocked stages</button>
    {!loaded && !task.error && <p role="status">Opening blocked stages…</p>}
    <section className="community-grid" aria-label="Blocked stages">{items.map(item => <article key={item.id} className="community-card">
      <header><p className="eyebrow"><AvatarName name={item.author.displayName} avatarId={item.author.avatarId} /></p><span className="community-status is-rejected">Blocked</span></header>
      <h2>{item.latestSubmission?.snapshot.title ?? 'Publication'}</h2>
      <p className="review-note">{item.blockedReason}</p>
      <p><small>Blocked {date(item.blockedAt!)}</small></p>
      {item.hiddenAt && <p className="community-warning">Also hidden by its author.</p>}
      {item.latestSubmission && <Sources sources={item.latestSubmission.sources} />}
      {!item.canModerate && <p className="community-warning">Your publication requires another moderator.</p>}
      {item.latestSubmission && <footer><Link to={`/community/review/${item.latestSubmission.id}`}>Inspect publication and block ↗</Link></footer>}
    </article>)}</section>
    {loaded && !items.length && <p className="community-empty">No blocked stages.</p>}
    {cursor && <button disabled={task.busy} onClick={() => { void task.run(() => api.blocked(cursor), page => {
      setItems(previous => [...previous, ...page.items.filter(item => !previous.some(row => row.id === item.id))]); setCursor(page.nextCursor)
    }) }}>More blocked stages</button>}
  </>
}
