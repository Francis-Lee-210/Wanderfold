import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import type { Account } from '../projects/api'
import { CommunityApi } from './api'
import type { ForumComment, ForumPost } from './api'
import { Feedback } from './ui'
import { date, stageUrl } from './presentation'
import { useLoadTask, useTask } from './async-state'

function NewPostForm({ api, account, editId }: { api: CommunityApi; account: Account | null; editId?: string }) {
  const [title, setTitle] = useState(''); const [body, setBody] = useState(''); const [revision, setRevision] = useState(0); const [editLoaded, setEditLoaded] = useState(!editId); const [editable, setEditable] = useState(!editId); const [maps, setMaps] = useState<Array<{ id: string; versionId: string; number: number; title: string }>>([])
  const [linked, setLinked] = useState(''); const [attachedMap, setAttachedMap] = useState<ForumPost['linkedMap']>(null); const [post, setPost] = useState<ForumPost | null>(null)
  const [attempt, setAttempt] = useState<Parameters<CommunityApi['createForumPost']>[0] | null>(null)
  const task = useTask(api, account?.id); const { setError } = task
  useEffect(() => { if (editId) return; let current = true; void api.browse(new URLSearchParams()).then(result => { if (current) setMaps(result.items.map(item => ({ id: item.id, versionId: item.version.id, number: item.version.number, title: item.version.snapshot.title }))) }).catch(() => undefined); return () => { current = false } }, [api, editId])
  useEffect(() => {
    if (!editId) return
    let current = true
    void api.forumPost(editId, true).then(value => { if (current) { setTitle(value.title); setBody(value.body); setRevision(value.revision); setEditLoaded(true); setEditable(value.mine && !value.deleted); setAttachedMap(value.linkedMap); setLinked(value.linkedMap ? `${value.linkedMap.id}:${value.linkedMap.versionNumber}` : '') } }).catch(error => { if (current) setError(error instanceof Error ? error.message : 'Could not load this post.') })
    return () => { current = false }
  }, [api, editId, setError])
  if (!account) return <section className="community-empty"><h1>Join the discussion.</h1><p>Sign in to publish a community post.</p><Link to="/">Open your workshop account ↗</Link></section>
  if (post) return <section className="community-empty"><h1>Your post is live.</h1><p>Open it to join the discussion.</p><Link to={`/community/forum/posts/${post.id}`}>View post ↗</Link></section>
  if (editId && editLoaded && !editable) return <section className="community-empty"><h1>This post cannot be edited.</h1><p>Only the author can edit an available post.</p><Link to={`/community/forum/posts/${editId}`}>Return to post ↗</Link></section>
  const chosen = maps.find(item => `${item.id}:${item.number}` === linked)
  function submit(event: FormEvent) {
    event.preventDefault()
    if (!editable || !editLoaded) return
    if (editId) {
      void task.run(() => api.editForumPost(editId, revision, title.trim(), body.trim()), setPost)
      return
    }
    const payload = attempt ?? { requestId: crypto.randomUUID(), title: title.trim(), body: body.trim(), linkedPublicationId: chosen?.id ?? null, linkedVersionId: chosen?.versionId ?? null }
    if (!attempt) setAttempt(payload)
    void task.run(() => api.createForumPost(payload), result => setPost(result.post))
  }
  return <article className="community-post-editor"><header><p className="eyebrow">COMMUNITY FORUM</p><h1>{editId ? 'Edit your post.' : 'Start a conversation.'}</h1><Link to={editId ? `/community/forum/posts/${editId}` : '/community/forum'}>← Back to {editId ? 'post' : 'the forum'}</Link></header><Feedback {...task} />
    <form onSubmit={submit}><label>Post title<input required minLength={1} maxLength={120} value={title} onChange={event => setTitle(event.target.value)} disabled={task.busy || !editLoaded || attempt !== null} /></label><label>Post<textarea required minLength={1} maxLength={10000} rows={10} value={body} onChange={event => setBody(event.target.value)} disabled={task.busy || !editLoaded || attempt !== null} /></label>{editId ? <p>{attachedMap ? <>Attached map: <Link to={stageUrl(attachedMap.id, attachedMap.versionNumber)}>{attachedMap.title} · version {attachedMap.versionNumber}</Link>. The map link stays with this post.</> : linked ? 'The attached map is no longer publicly available. Its link stays with this post.' : 'Map links cannot be added while editing a post.'}</p> : <label>Connect a public map (optional)<select value={linked} onChange={event => setLinked(event.target.value)} disabled={task.busy || attempt !== null}><option value="">No map attached</option>{maps.map(item => <option key={item.versionId} value={`${item.id}:${item.number}`}>{item.title} · version {item.number}</option>)}</select></label>}{!editId && chosen && <p>Readers can open <Link to={stageUrl(chosen.id, chosen.number)}>{chosen.title} · version {chosen.number}</Link>.</p>}<div className="community-form-actions"><button className="primary-button" disabled={task.busy || !editLoaded || !title.trim() || !body.trim()}>{attempt ? 'Retry this post' : editId ? 'Save changes' : 'Publish post'}</button>{attempt && <button type="button" disabled={task.busy} onClick={() => { setAttempt(null); task.setError('') }}>Discard retry and edit</button>}</div></form>
  </article>
}

export function ForumPage({ api, accountApi }: { api: CommunityApi; accountApi: CommunityApi | null }) {
  const [posts, setPosts] = useState<ForumPost[]>([]); const [cursor, setCursor] = useState<string | null>(null)
  const accept = (result: Awaited<ReturnType<CommunityApi['forumPosts']>>) => { setPosts(result.items); setCursor(result.nextCursor) }
  const task = useLoadTask(() => api.forumPosts(), accept, api)
  return <><section className="community-intro"><p className="eyebrow">SWAYBOUND COMMUNITY</p><h1>Talk about the game.</h1><p>Share a discovery, ask about a stage, or help another player find their way.</p><div className="community-form-actions"><Link className="community-button primary-button" to="/community/forum/new">Write a post</Link><Link to="/community/rankings">Browse map rankings ↗</Link></div></section><Feedback {...task} /><div className="community-toolbar"><p>{posts.length} conversation{posts.length === 1 ? '' : 's'}</p><button disabled={task.busy} onClick={() => { void task.run(() => api.forumPosts(), accept) }}>Refresh forum</button></div><section className="community-post-list" aria-label="Forum posts" aria-busy={task.busy}>{posts.map(post => <article className="community-post-row" key={post.id}><p className="eyebrow">{post.author} · {date(post.createdAt)}</p><h2><Link to={`/community/forum/posts/${post.id}`}>{post.title}</Link></h2><p className="community-post-preview">{post.body}</p>{post.linkedMap && <Link className="community-post-map" to={stageUrl(post.linkedMap.id, post.linkedMap.versionNumber)}>Map: {post.linkedMap.title} · version {post.linkedMap.versionNumber} ↗</Link>}<footer><span>{post.replyCount} {post.replyCount === 1 ? 'reply' : 'replies'}</span><Link to={`/community/forum/posts/${post.id}`}>Open discussion ↗</Link></footer></article>)}</section>{!task.busy && !task.error && !posts.length && <section className="community-empty"><h2>Be the first to start a conversation.</h2><Link to={accountApi ? '/community/forum/new' : '/'}>{accountApi ? 'Write a post' : 'Sign in to join'}</Link></section>}{cursor && <button className="community-more" disabled={task.busy} onClick={() => { void task.run(() => api.forumPosts(cursor), result => { setPosts(previous => [...previous, ...result.items.filter(item => !previous.some(post => post.id === item.id))]); setCursor(result.nextCursor) }) }}>More conversations</button>}</>
}

export function PostEditorPage({ api, account, editId }: { api: CommunityApi; account: Account | null; editId?: string }) { return <NewPostForm key={`${account?.id ?? 'guest'}:${editId ?? 'new'}`} api={api} account={account} editId={editId} /> }

function ReportForm({ api, type, id }: { api: CommunityApi; type: 'post' | 'comment' | 'review'; id: string }) {
  const [open, setOpen] = useState(false); const [reason, setReason] = useState('other'); const [details, setDetails] = useState('')
  const task = useTask(api, id)
  return <span className="community-report-action">{!open ? <button type="button" onClick={() => setOpen(true)}>Report</button> : <form onSubmit={event => { event.preventDefault(); void task.run(() => api.reportForumContent(type, id, reason, details.trim()), () => { task.setNotice('Thanks. A moderator will review this report.'); setOpen(false) }) }}><label>Reason<select value={reason} onChange={event => setReason(event.target.value)}><option value="spam">Spam</option><option value="harassment">Harassment</option><option value="inappropriate">Inappropriate content</option><option value="other">Other</option></select></label><label>Details<textarea required minLength={5} maxLength={1000} value={details} onChange={event => setDetails(event.target.value)} /></label><button disabled={task.busy}>Send report</button><button type="button" onClick={() => setOpen(false)}>Cancel</button><Feedback {...task} /></form>}{task.notice && <span role="status">{task.notice}</span>}</span>
}

function ReplyForm({ postId, api, account, reply, onCancel, onCreated }: { postId: string; api: CommunityApi | null; account: Account | null | undefined; reply: ForumComment | null; onCancel: () => void; onCreated: () => void }) {
  const [body, setBody] = useState(''); const [attempt, setAttempt] = useState<{ requestId: string; body: string; replyToCommentId: string | null } | null>(null)
  const task = useTask(api, account?.id)
  if (!api || !account) return <section className="community-reply-composer"><p><Link to="/">Sign in</Link> to comment or reply.</p></section>
  const send = (event: FormEvent) => {
    event.preventDefault(); const input = attempt ?? { requestId: crypto.randomUUID(), body: body.trim(), replyToCommentId: reply?.id ?? null }; if (!attempt) setAttempt(input)
    void task.run(() => api.createForumComment(postId, input), () => { setBody(''); setAttempt(null); onCancel(); onCreated(); task.setNotice('Your floor has been posted.') })
  }
  return <form className="community-reply-composer" onSubmit={send}><h2>{reply ? `Reply to floor #${reply.floorNumber}` : 'Add a floor'}</h2>{reply && <p>Replying to {reply.author}. Your reply will have its own floor.</p>}<label>Your comment<textarea required minLength={1} maxLength={3000} rows={4} value={attempt?.body ?? body} onChange={event => setBody(event.target.value)} disabled={task.busy || attempt !== null} /></label><div className="community-form-actions"><button className="primary-button" disabled={task.busy || !(attempt?.body ?? body).trim()}>{attempt ? 'Retry this floor' : 'Post reply'}</button>{reply && <button type="button" onClick={onCancel}>Reply to the post</button>}{attempt && <button type="button" disabled={task.busy} onClick={() => setAttempt(null)}>Discard retry and edit</button>}</div><Feedback {...task} /></form>
}

type PostPageProps = { id: string; api: CommunityApi; account: Account | null | undefined; accountApi: CommunityApi | null }

export function PostPage(props: PostPageProps) {
  const location = useLocation()
  return <PostDiscussion key={`${props.id}:${props.account?.id ?? 'guest'}:${location.search}`} {...props} />
}

function FloorEditor({ item, postId, api, onSaved, onCancel }: { item: ForumComment; postId: string; api: CommunityApi; onSaved: (item: ForumComment) => void; onCancel: () => void }) {
  const [body, setBody] = useState(item.body)
  const task = useTask(api, item.id)
  function save(event: FormEvent) {
    event.preventDefault()
    if (!body.trim()) return
    void task.run(() => api.editForumComment(item.id, item.revision, body.trim()), value => { onSaved(value); onCancel() })
  }
  function reload() {
    void task.run(async () => {
      const result = await api.forumComments(postId, { aroundFloor: item.floorNumber, privateView: true })
      const latest = result.items.find(floor => floor.id === item.id)
      if (!latest) throw new Error('This floor is unavailable. Reload the discussion before editing.')
      return latest
    }, value => { onSaved(value); task.setNotice('Saved floor reloaded. Your edit is retained.') })
  }
  return <form className="community-reply-composer" onSubmit={save}><label>Edit floor #{item.floorNumber}<textarea required minLength={1} maxLength={3000} rows={4} value={body} onChange={event => setBody(event.target.value)} disabled={task.busy} /></label><div className="community-form-actions"><button className="primary-button" disabled={task.busy || !body.trim()}>{task.error ? 'Retry floor edit' : 'Save floor edit'}</button><button type="button" disabled={task.busy} onClick={onCancel}>Cancel edit</button>{task.error && <button type="button" disabled={task.busy} onClick={reload}>Reload saved floor</button>}</div><Feedback {...task} /></form>
}

function PostDiscussion({ id, api: publicApi, account, accountApi }: PostPageProps) {
  const api = accountApi ?? publicApi
  const location = useLocation()
  const [post, setPost] = useState<ForumPost | null>(null); const [floors, setFloors] = useState<ForumComment[]>([]); const [cursor, setCursor] = useState<string | null>(null); const [reply, setReply] = useState<ForumComment | null>(null)
  const [editing, setEditing] = useState<string | null>(null)
  const around = new URLSearchParams(location.search).get('floor'); const floor = around && /^\d+$/.test(around) ? Number(around) : undefined
  const load = async () => {
    const content = await api.forumPost(id, Boolean(accountApi))
    if (content.deleted) return { content, comments: { items: [] as ForumComment[], nextCursor: null } }
    const comments = await api.forumComments(id, { ...(floor ? { aroundFloor: floor } : {}), privateView: Boolean(accountApi) })
    return { content, comments }
  }
  const accept = (result: Awaited<ReturnType<typeof load>>) => { setPost(result.content); setFloors(result.comments.items); setCursor(result.comments.nextCursor) }
  const task = useLoadTask(load, accept, accountApi ?? api, `${id}:${floor ?? ''}`)
  useEffect(() => { if (floor && floors.length) { const target = document.getElementById(`floor-${floor}`) as HTMLElement | null; target?.scrollIntoView?.({ block: 'start' }) } }, [floor, floors])
  const refresh = () => { void task.run(load, accept) }
  const saveFloor = (value: ForumComment) => setFloors(previous => previous.map(floor => floor.id === value.id ? value : floor))
  async function removePost() {
    if (!post || !accountApi || !window.confirm('Delete this post? The discussion will close and its public link will show a removal notice.')) return
    void task.run(() => accountApi.deleteForumPost(post.id, post.revision), value => setPost(value))
  }
  return <article className="community-forum-detail"><header className="community-detail"><Link to="/community/forum">← Community forum</Link>{!post && !task.error && <p role="status">Loading discussion…</p>}{task.error && <button disabled={task.busy} onClick={refresh}>Retry discussion</button>}{post && <><p className="eyebrow">COMMUNITY DISCUSSION</p><h1>{post.title}</h1><p className="byline">{post.author} · {date(post.createdAt)}</p>{post.mine && !post.deleted && <div className="community-form-actions"><Link to={`/community/forum/posts/${post.id}/edit`}>Edit post</Link><button onClick={() => { void removePost() }}>Delete post</button></div>}</>}</header>
    {post && <>{post.deleted ? <p className="community-deleted-floor">This post was deleted. The original floor numbers remain in place.</p> : <><p className="community-post-body">{post.body}</p>{post.linkedMap && <p><Link to={stageUrl(post.linkedMap.id, post.linkedMap.versionNumber)}>Open {post.linkedMap.title} · version {post.linkedMap.versionNumber} ↗</Link></p>}</>}
      <section className="community-floor-list" aria-label="Post replies" aria-busy={task.busy}><h2>Floors · {post.replyCount} replies</h2>{floors.map(item => <article id={`floor-${item.floorNumber}`} className="community-floor" key={item.id}><header><strong>#{item.floorNumber}</strong><span>{item.author} · {date(item.createdAt)}</span>{!post.deleted && item.mine && !item.deleted && !item.hidden && accountApi && <span className="community-floor-actions"><button disabled={task.busy} onClick={() => setEditing(item.id)}>Edit</button><button disabled={task.busy} onClick={() => { if (window.confirm(`Delete floor #${item.floorNumber}?`)) void task.run(() => accountApi.deleteForumComment(item.id, item.revision), value => { saveFloor(value); setPost(current => current ? { ...current, replyCount: Math.max(0,current.replyCount-1) } : current) }) }}>Delete</button></span>}</header>{item.replyTo && <blockquote className="community-floor-quote">Reply to <Link to={`/community/forum/posts/${id}?floor=${item.replyTo.floorNumber}#floor-${item.replyTo.floorNumber}`}>#{item.replyTo.floorNumber} · {item.replyTo.author}</Link>{item.replyTo.visible && item.replyTo.excerpt && <p>{item.replyTo.excerpt}</p>}{!item.replyTo.visible && <p>That floor is no longer available.</p>}</blockquote>}{item.deleted ? <p className="community-deleted-floor">This floor was deleted. Its number remains in place.</p> : item.hidden ? <p className="community-deleted-floor">This floor was hidden by a moderator. Its number remains in place.</p> : <p className="community-floor-body">{item.body}</p>}{!post.deleted && item.mine && !item.deleted && !item.hidden && editing === item.id && accountApi && <FloorEditor item={item} postId={id} api={accountApi} onSaved={saveFloor} onCancel={() => setEditing(null)} />}<footer><button disabled={post.deleted || item.deleted || item.hidden} onClick={() => setReply(item)}>Reply to this floor</button>{!item.mine && !item.deleted && !item.hidden && accountApi && <ReportForm api={accountApi} type="comment" id={item.id} />}</footer></article>)}{!floors.length && !post.deleted && <p className="community-empty">No replies yet. Start the conversation with the first floor.</p>}</section>
      {cursor && <button disabled={task.busy} onClick={() => { void task.run(() => api.forumComments(id, { afterFloor: Number(cursor), privateView: Boolean(accountApi) }), result => { setFloors(previous => [...previous, ...result.items.filter(item => !previous.some(floor => floor.id === item.id))]); setCursor(result.nextCursor) }) }}>Show later floors</button>}
      {!post.deleted && <ReplyForm key={reply?.id ?? 'post'} postId={id} api={accountApi} account={account} reply={reply} onCancel={() => setReply(null)} onCreated={refresh} />}
      {!post.mine && !post.deleted && accountApi && <ReportForm api={accountApi} type="post" id={post.id} />}
    </>}</article>
}

export function RankingsPage({ api }: { api: CommunityApi }) {
  const location = useLocation()
  const navigate = useNavigate()
  const [sort] = useState<'votes' | 'rating'>(() => new URLSearchParams(location.search).get('sort') === 'rating' ? 'rating' : 'votes')
  const [items, setItems] = useState<Awaited<ReturnType<CommunityApi['rankings']>>['items']>([]); const [cursor, setCursor] = useState<string | null>(null)
  const accept = (result: Awaited<ReturnType<CommunityApi['rankings']>>) => { setItems(result.items); setCursor(result.nextCursor) }
  const task = useLoadTask(() => api.rankings(sort), accept, api, sort)
  function choose(value: 'votes' | 'rating') { void navigate({ pathname: location.pathname, search: `?sort=${value}` }, { replace: true }) }
  return <><section className="community-intro"><p className="eyebrow">COMMUNITY MAPS</p><h1>Find a stage to play.</h1><p>Explore player recommendations and reviews of fixed approved versions.</p></section><div className="community-filter" role="group" aria-label="Ranking order"><button aria-pressed={sort === 'votes'} onClick={() => choose('votes')}>Most recommended</button><button aria-pressed={sort === 'rating'} onClick={() => choose('rating')}>Best reviewed</button><button disabled={task.busy} onClick={() => { void task.run(() => api.rankings(sort), accept) }}>Refresh rankings</button></div>{sort === 'rating' && <p className="community-warning">Ratings use a Bayesian average with a neutral 3-star prior and require at least 5 reviews. Each score applies to the displayed version.</p>}<Feedback {...task} /><ol className="community-ranking-list" aria-label={sort === 'votes' ? 'Maps ranked by votes' : 'Maps ranked by player reviews'}>{items.map((item,index) => <li key={item.id}><span className="community-ranking-position">{index + 1}</span><div><h2><Link to={stageUrl(item.id,item.versionNumber)}>{item.title}</Link></h2><p>By {item.author} · version {item.versionNumber}</p></div><div className="community-ranking-stats"><strong>{sort === 'votes' ? `${item.votes} recommendations` : `${item.averageRating?.toFixed(1)} / 5`}</strong><span>{item.reviewCount} player reviews</span>{sort === 'rating' && <small>Ranking score {item.rankingScore.toFixed(2)}</small>}</div></li>)}</ol>{!task.busy && !task.error && !items.length && <p className="community-empty">{sort === 'rating' ? 'No stage has 5 public reviews yet.' : 'No community stages are available yet.'}</p>}{cursor && <button className="community-more" disabled={task.busy} onClick={() => { void task.run(() => api.rankings(sort,cursor), result => { setItems(previous => [...previous,...result.items.filter(item => !previous.some(old => old.id === item.id))]); setCursor(result.nextCursor) }) }}>More ranked stages</button>}</>
}

export function ContentModerationPage({ api }: { api: CommunityApi }) {
  const [items, setItems] = useState<Array<{ id: string; type: 'post' | 'comment' | 'review'; targetId: string; reporter: string; reason: string; details: string; createdAt: string; target: unknown }>>([])
  const [reasons, setReasons] = useState<Record<string, string>>({})
  const accept = (result: Awaited<ReturnType<CommunityApi['contentReports']>>) => setItems(result.items)
  const task = useLoadTask(() => api.contentReports(), accept, api)
  async function handle(item: (typeof items)[number], hide: boolean) {
    const reason = reasons[item.id]?.trim() ?? ''
    if (reason.length < 5) { task.setError('Enter at least five characters describing the moderation decision.'); return }
    void task.run(async () => {
      if (hide) await api.moderateForumContent(item.type,item.targetId,true,reason)
      return api.resolveContentReport(item.id,hide ? 'action_taken' : 'dismissed',reason)
    }, () => setItems(previous => previous.filter(report => report.id !== item.id)))
  }
  return <><section className="community-intro"><p className="eyebrow">COMMUNITY SAFETY</p><h1>Content reports.</h1><p>Review player reports and record each moderation decision.</p></section><Feedback {...task} /><button disabled={task.busy} onClick={() => { void task.run(() => api.contentReports(), accept) }}>Refresh reports</button><section className="community-report-queue">{items.map(item => <article className="community-card" key={item.id}><p className="eyebrow">{item.type.toUpperCase()} · reported by {item.reporter} · {date(item.createdAt)}</p><h2>{item.reason.replace('_',' ')}</h2><p>{item.details}</p><pre>{JSON.stringify(item.target,null,2)}</pre><label>Decision note<textarea minLength={5} maxLength={1000} value={reasons[item.id] ?? ''} onChange={event => setReasons(previous => ({ ...previous,[item.id]:event.target.value }))} /></label><div className="community-form-actions"><button disabled={task.busy} onClick={() => { void handle(item,true) }}>Hide content and resolve</button><button disabled={task.busy} onClick={() => { void handle(item,false) }}>Dismiss report</button></div></article>)}</section>{!task.busy && !task.error && !items.length && <p className="community-empty">There are no open community content reports.</p>}</>
}
