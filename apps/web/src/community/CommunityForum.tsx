import { AvatarName } from '../ui/Avatar'
import { PaperSelect } from '../ui/PaperSelect'
import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import type { Account } from '../projects/api'
import { CommunityApi } from './api'
import type { ContentReport, ForumComment, ForumPost } from './api'
import { Feedback } from './ui'
import { date, stageUrl } from './presentation'
import { useLoadTask, useTask } from './async-state'
import { useCommunityDirty, useCommunityLeave } from './leave-guard'
import { PublicMapPicker } from './PublicMapPicker'
import type { PublicMapChoice } from './PublicMapPicker'
import { useCommunitySignIn } from './signin-return'

function NewPostForm({ api, account, editId }: { api: CommunityApi; account: Account | null; editId?: string }) {
  const [title, setTitle] = useState('')
  const [body, setBody] = useState('')
  const [revision, setRevision] = useState(0)
  const [editLoaded, setEditLoaded] = useState(!editId)
  const [editable, setEditable] = useState(!editId)
  const [chosen, setChosen] = useState<PublicMapChoice | null>(null)
  const [attachedMap, setAttachedMap] = useState<ForumPost['linkedMap']>(null)
  const [post, setPost] = useState<ForumPost | null>(null)
  const [attempt, setAttempt] = useState<Parameters<CommunityApi['createForumPost']>[0] | null>(null)
  const [savedText, setSavedText] = useState({ title: '', body: '' })
  const signIn = useCommunitySignIn()
  useCommunityDirty(!post && editable && editLoaded && (title !== savedText.title || body !== savedText.body || (!editId && chosen !== null)))
  const task = useTask(api, account?.id)
  const { setError } = task
  useEffect(() => {
    if (!editId) return
    let current = true
    void api.forumPost(editId, true).then(value => {
      if (!current) return
      setTitle(value.title); setBody(value.body); setSavedText({ title: value.title, body: value.body })
      setRevision(value.revision); setEditLoaded(true); setEditable(value.mine && !value.deleted); setAttachedMap(value.linkedMap)
    }).catch(error => { if (current) setError(error instanceof Error ? error.message : 'Could not load this post.') })
    return () => { current = false }
  }, [api, editId, setError])
  if (!account) return <section className="community-empty"><h1>Join the discussion.</h1><p>Sign in to publish a community post.</p><Link to={signIn}>Open your workshop account ↗</Link></section>
  if (post) return <section className="community-empty"><h1>Your post is live.</h1><p>Open it to join the discussion.</p><Link to={`/community/forum/posts/${post.id}`}>View post ↗</Link></section>
  if (editId && editLoaded && !editable) return <section className="community-empty"><h1>This post cannot be edited.</h1><p>Only the author can edit an available post.</p><Link to={`/community/forum/posts/${editId}`}>Return to post ↗</Link></section>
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
  function reload() {
    if (!editId) return
    void task.run(() => api.forumPost(editId, true), value => {
      if (!editLoaded) { setTitle(value.title); setBody(value.body) }
      setSavedText({ title: value.title, body: value.body }); setRevision(value.revision)
      setEditLoaded(true); setEditable(value.mine && !value.deleted); setAttachedMap(value.linkedMap)
      task.setNotice('Saved post reloaded. Your edit is retained.')
    })
  }
  return <article className="community-post-editor">
    <header><p className="eyebrow">COMMUNITY FORUM</p><h1>{editId ? 'Edit your post.' : 'Start a conversation.'}</h1><Link to={editId ? `/community/forum/posts/${editId}` : '/community/forum'}>← Back to {editId ? 'post' : 'the forum'}</Link></header>
    <Feedback {...task} />
    {editId && task.error && <button type="button" disabled={task.busy} onClick={reload}>Reload saved post</button>}
    <form onSubmit={submit}>
      <label>Post title<input required minLength={1} maxLength={120} value={title} onChange={event => setTitle(event.target.value)} disabled={task.busy || !editLoaded || attempt !== null} /></label>
      <label>Post<textarea required minLength={1} maxLength={10000} rows={10} value={body} onChange={event => setBody(event.target.value)} disabled={task.busy || !editLoaded || attempt !== null} /></label>
      {editId ? <p>{attachedMap ? <>Attached map: <Link to={stageUrl(attachedMap.id, attachedMap.versionNumber)}>{attachedMap.title} · version {attachedMap.versionNumber}</Link>. The map link stays with this post.</> : 'Map links cannot be added while editing a post.'}</p>
        : <PublicMapPicker api={api} value={chosen} onChange={setChosen} disabled={task.busy || attempt !== null} />}
      {!editId && chosen && <p>Readers can open <Link to={stageUrl(chosen.id, chosen.number)}>{chosen.title} · version {chosen.number}</Link>.</p>}
      <div className="community-form-actions"><button className="primary-button" disabled={task.busy || !editLoaded || !title.trim() || !body.trim()}>{attempt ? 'Retry this post' : editId ? 'Save changes' : 'Publish post'}</button>{attempt && <button type="button" disabled={task.busy} onClick={() => { setAttempt(null); task.setError('') }}>Discard retry and edit</button>}</div>
    </form>
  </article>
}

export function ForumPage({ api, accountApi }: { api: CommunityApi; accountApi: CommunityApi | null }) {
  const location = useLocation()
  return <ForumSearch key={location.search} api={api} accountApi={accountApi} />
}

function ForumSearch({ api, accountApi }: { api: CommunityApi; accountApi: CommunityApi | null }) {
  const location = useLocation()
  const navigate = useNavigate()
  const params = new URLSearchParams(location.search)
  const filters = { q: params.get('q')?.trim() ?? '', author: params.get('author')?.trim() ?? '', publication: params.get('publication') ?? '' }
  const scope = JSON.stringify(filters)
  const [query, setQuery] = useState(filters.q)
  const [author, setAuthor] = useState(filters.author)
  const [mapId, setMapId] = useState(filters.publication)
  const [chosen, setChosen] = useState<PublicMapChoice | null>(null)
  const [posts, setPosts] = useState<ForumPost[]>([])
  const [cursor, setCursor] = useState<string | null>(null)
  const signIn = useCommunitySignIn()
  const accept = (result: Awaited<ReturnType<CommunityApi['forumPosts']>>) => { setPosts(result.items); setCursor(result.nextCursor) }
  const task = useLoadTask(() => api.forumPosts(null, filters), accept, api, scope)
  const moreTask = useTask(api, scope)
  const busy = task.busy || moreTask.busy
  function search(event: FormEvent) {
    event.preventDefault()
    const next = new URLSearchParams()
    if (query.trim()) next.set('q', query.trim())
    if (author.trim()) next.set('author', author.trim())
    if (mapId) next.set('publication', mapId)
    if (next.toString() === params.toString()) void task.run(() => api.forumPosts(null, filters), accept)
    else { setCursor(null); void navigate({ pathname: location.pathname, search: next.size ? `?${next}` : '' }) }
  }
  function more() {
    void moreTask.run(() => api.forumPosts(cursor, filters), result => {
      setPosts(previous => [...previous, ...result.items.filter(item => !previous.some(post => post.id === item.id))]); setCursor(result.nextCursor)
    })
  }
  return <>
    <section className="community-intro"><p className="eyebrow">WANDERFOLD COMMUNITY</p><h1>Talk about the game.</h1><p>Share a discovery, ask about a stage, or help another player find their way.</p><div className="community-form-actions"><Link className="community-button primary-button" to="/community/forum/new">Write a post</Link><Link to="/community/rankings">Browse map rankings ↗</Link></div></section>
    <form className="community-forum-search" onSubmit={search} aria-label="Search and filter conversations">
      <div className="community-search-fields"><label>Search conversations<input type="search" maxLength={80} value={query} onChange={event => setQuery(event.target.value)} placeholder="Title or post text" /></label><label>Public author name<input type="search" maxLength={60} value={author} onChange={event => setAuthor(event.target.value)} placeholder="Name shown on a post" /></label></div>
      <PublicMapPicker api={api} value={chosen} selectedPublicationId={mapId || undefined} onChange={value => { setChosen(value); setMapId(value?.id ?? '') }} label="Filter by public map" emptyLabel="All public maps" />
      <div className="community-form-actions"><button className="primary-button" disabled={busy}>Search forum</button>{(filters.q || filters.author || filters.publication) && <Link to="/community/forum">Clear filters</Link>}</div>
      {filters.publication && <p className="community-warning">Map results include discussions linked to any approved version of the selected publication.</p>}
    </form>
    <Feedback {...task} /><Feedback {...moreTask} />
    <div className="community-toolbar"><p>{posts.length} conversation{posts.length === 1 ? '' : 's'}</p><button disabled={busy} onClick={() => { moreTask.setError(''); void task.run(() => api.forumPosts(null, filters), accept) }}>{task.error ? 'Retry loading forum' : 'Refresh forum'}</button></div>
    <section className="community-post-list" aria-label="Forum posts" aria-busy={busy}>{posts.map(post => <article className="community-post-row" key={post.id}><p className="eyebrow"><AvatarName name={post.author} avatarId={post.avatarId} /> · {date(post.createdAt)}</p><h2><Link to={`/community/forum/posts/${post.id}`}>{post.title}</Link></h2><p className="community-post-preview">{post.body}</p>{post.linkedMap && <Link className="community-post-map" to={stageUrl(post.linkedMap.id, post.linkedMap.versionNumber)}>Map: {post.linkedMap.title} · version {post.linkedMap.versionNumber} ↗</Link>}<footer><span>{post.replyCount} {post.replyCount === 1 ? 'reply' : 'replies'}</span><Link to={`/community/forum/posts/${post.id}`}>Open discussion ↗</Link></footer></article>)}</section>
    {!busy && !task.error && !posts.length && <section className="community-empty"><h2>{filters.q || filters.author || filters.publication ? 'No conversations match these filters.' : 'Be the first to start a conversation.'}</h2><Link to={accountApi ? '/community/forum/new' : signIn}>{accountApi ? 'Write a post' : 'Sign in to join'}</Link></section>}
    {cursor && <button className="community-more" disabled={busy || Boolean(task.error)} onClick={more}>{moreTask.error ? 'Retry more conversations' : 'More conversations'}</button>}
  </>
}

export function PostEditorPage({ api, account, editId }: { api: CommunityApi; account: Account | null; editId?: string }) { return <NewPostForm key={`${account?.id ?? 'guest'}:${editId ?? 'new'}`} api={api} account={account} editId={editId} /> }

function ReportForm({ api, type, id }: { api: CommunityApi; type: 'post' | 'comment' | 'review'; id: string }) {
  const [open, setOpen] = useState(false); const [reason, setReason] = useState('other'); const [details, setDetails] = useState('')
  const task = useTask(api, id)
  return <span className="community-report-action">{!open ? <button type="button" onClick={() => setOpen(true)}>Report</button> : <form onSubmit={event => { event.preventDefault(); void task.run(() => api.reportForumContent(type, id, reason, details.trim()), () => { task.setNotice('Thanks. A moderator will review this report.'); setOpen(false) }) }}><label>Reason<PaperSelect aria-label="Reason" value={reason} onChange={event => setReason(event.target.value)}><option value="spam">Spam</option><option value="harassment">Harassment</option><option value="inappropriate">Inappropriate content</option><option value="other">Other</option></PaperSelect></label><label>Details<textarea required minLength={5} maxLength={1000} value={details} onChange={event => setDetails(event.target.value)} /></label><button disabled={task.busy}>Send report</button><button type="button" onClick={() => setOpen(false)}>Cancel</button><Feedback {...task} /></form>}{task.notice && <span role="status">{task.notice}</span>}</span>
}

function ReplyForm({ postId, api, account, reply, available, onCancel, onCreated }: { postId: string; api: CommunityApi | null; account: Account | null | undefined; reply: ForumComment | null; available: boolean; onCancel: () => void; onCreated: () => void }) {
  const [body, setBody] = useState('')
  const [attempt, setAttempt] = useState<{ requestId: string; body: string; replyToCommentId: string | null } | null>(null)
  const task = useTask(api, account?.id)
  const { confirmDiscard } = useCommunityLeave()
  const signIn = useCommunitySignIn()
  useCommunityDirty(Boolean(body.trim() || attempt))
  if (!account) return <section className="community-reply-composer"><p><Link to={signIn}>Sign in</Link> to comment or reply.</p></section>
  if (!api) return <section className="community-reply-composer"><p role="status">Confirm your account to continue this draft.</p></section>
  if (!available) return <section className="community-reply-composer"><p>This discussion is closed. Your unsent draft is retained until you leave.</p></section>
  const send = (event: FormEvent) => {
    event.preventDefault()
    const input = attempt ?? { requestId: crypto.randomUUID(), body: body.trim(), replyToCommentId: reply?.id ?? null }
    if (!attempt) setAttempt(input)
    void task.run(() => api.createForumComment(postId, input), () => { setBody(''); setAttempt(null); onCancel(); onCreated() })
  }
  return <form className="community-reply-composer" onSubmit={send}>
    <h2>{reply ? `Reply to floor #${reply.floorNumber}` : 'Add a floor'}</h2>
    {reply && <p>Replying to {reply.author}. Your reply will have its own floor.</p>}
    <label>Your comment<textarea required minLength={1} maxLength={3000} rows={4} value={attempt?.body ?? body} onChange={event => setBody(event.target.value)} disabled={task.busy || attempt !== null} /></label>
    <div className="community-form-actions"><button className="primary-button" disabled={task.busy || !(attempt?.body ?? body).trim()}>{attempt ? 'Retry this floor' : 'Post reply'}</button>{reply && <button type="button" onClick={() => confirmDiscard(onCancel)}>Reply to the post</button>}{attempt && <button type="button" disabled={task.busy} onClick={() => { setAttempt(null); task.setError('') }}>Discard retry and edit</button>}</div>
    {attempt && !task.busy && <p className="community-warning">The previous request may already have arrived. Retry this floor to check the same request; it will not create a second floor.</p>}
    <Feedback {...task} />
  </form>
}

type PostPageProps = { id: string; api: CommunityApi; account: Account | null | undefined; accountApi: CommunityApi | null }

export function PostPage(props: PostPageProps) {
  const location = useLocation()
  return <PostDiscussion key={`${props.id}:${props.account?.id ?? 'guest'}:${location.search}`} {...props} />
}

function FloorEditor({ item, postId, api, available, onSaved, onCancel }: { item: ForumComment; postId: string; api: CommunityApi | null; available: boolean; onSaved: (item: ForumComment) => void; onCancel: () => void }) {
  const [body, setBody] = useState(item.body)
  const [baseline, setBaseline] = useState(item.body)
  const input = useRef<HTMLTextAreaElement>(null)
  const focused = useRef(false)
  const task = useTask(api, item.id)
  const { confirmDiscard } = useCommunityLeave()
  useCommunityDirty(body !== baseline)
  useEffect(() => {
    // The retained editor lives below the floors; reveal it once without moving
    // focus again when the same draft survives a session check or reload.
    if (!input.current || focused.current) return
    focused.current = true
    input.current.focus({ preventScroll: true })
    input.current.scrollIntoView?.({ block: 'center' })
  }, [api, available, item.deleted, item.hidden, item.mine])
  if (!api) return <section className="community-reply-composer"><p role="status">Confirm your account to continue this floor edit.</p></section>
  if (!available || item.deleted || item.hidden || !item.mine) return <section className="community-reply-composer"><p>This floor can no longer be edited. Your unsaved text is retained until you leave.</p><button type="button" onClick={() => confirmDiscard(onCancel)}>Close floor edit</button></section>
  function save(event: FormEvent) {
    event.preventDefault()
    if (!body.trim() || !api) return
    void task.run(() => api.editForumComment(item.id, item.revision, body.trim()), value => { setBaseline(value.body); onSaved(value); onCancel() })
  }
  function reload() {
    if (!api) return
    void task.run(async () => {
      const result = await api.forumComments(postId, { aroundFloor: item.floorNumber, privateView: true })
      const latest = result.items.find(floor => floor.id === item.id)
      if (!latest) throw new Error('This floor is unavailable. Reload the discussion before editing.')
      return latest
    }, value => { setBaseline(value.body); onSaved(value); task.setNotice('Saved floor reloaded. Your edit is retained.') })
  }
  return <form className="community-reply-composer" onSubmit={save}>
    <label>Edit floor #{item.floorNumber}<textarea ref={input} required minLength={1} maxLength={3000} rows={4} value={body} onChange={event => setBody(event.target.value)} disabled={task.busy} /></label>
    <div className="community-form-actions"><button className="primary-button" disabled={task.busy || !body.trim()}>{task.error ? 'Retry floor edit' : 'Save floor edit'}</button><button type="button" disabled={task.busy} onClick={() => confirmDiscard(onCancel)}>Cancel edit</button>{task.error && <button type="button" disabled={task.busy} onClick={reload}>Reload saved floor</button>}</div>
    <Feedback {...task} />
  </form>
}

function PostDiscussion({ id, api: publicApi, account, accountApi }: PostPageProps) {
  const api = accountApi ?? publicApi
  const location = useLocation()
  const { confirmDiscard } = useCommunityLeave()
  const [post, setPost] = useState<ForumPost | null>(null)
  const [floors, setFloors] = useState<ForumComment[]>([])
  const [cursor, setCursor] = useState<string | null>(null)
  const [reply, setReply] = useState<ForumComment | null>(null)
  const [editing, setEditing] = useState<ForumComment | null>(null)
  const [replyNotice, setReplyNotice] = useState('')
  const [readGeneration, setReadGeneration] = useState(0)
  const [deletion, setDeletion] = useState<{ type: 'post'; item: ForumPost } | { type: 'comment'; item: ForumComment } | null>(null)
  const around = new URLSearchParams(location.search).get('floor')
  const floor = around && /^\d+$/.test(around) ? Number(around) : undefined
  const load = async () => {
    const content = await api.forumPost(id, Boolean(accountApi))
    if (content.deleted) return { content, comments: { items: [] as ForumComment[], nextCursor: null } }
    const comments = await api.forumComments(id, { ...(floor ? { aroundFloor: floor } : {}), privateView: Boolean(accountApi) })
    return { content, comments }
  }
  const accept = (result: Awaited<ReturnType<typeof load>>) => {
    setPost(result.content); setFloors(result.comments.items); setCursor(result.comments.nextCursor)
    if (accountApi) setEditing(previous => previous ? result.comments.items.find(item => item.id === previous.id) ?? previous : null)
  }
  const task = useLoadTask(load, accept, api, `${id}:${floor ?? ''}:${readGeneration}:${account?.avatarId ?? 'app-icon'}`)
  const moreTask = useTask(api, id)
  const deleteTask = useTask(accountApi, id)
  const busy = task.busy || moreTask.busy || deleteTask.busy
  useEffect(() => { if (floor && floors.length) { const target = document.getElementById(`floor-${floor}`) as HTMLElement | null; target?.scrollIntoView?.({ block: 'start' }) } }, [floor, floors])
  const refresh = () => { moreTask.setError(''); setReadGeneration(value => value + 1) }
  const saveFloor = (value: ForumComment) => {
    setFloors(previous => previous.map(floor => floor.id === value.id ? value : floor))
    setEditing(previous => previous?.id === value.id ? value : previous)
  }
  function remove(target: NonNullable<typeof deletion>, confirm = true) {
    if (!accountApi) return
    if (confirm && !window.confirm(target.type === 'post' ? 'Delete this post? The discussion will close and its public link will show a removal notice.' : `Delete floor #${target.item.floorNumber}?`)) return
    const execute = () => {
      setDeletion(target)
      if (target.type === 'post') void deleteTask.run(() => accountApi.deleteForumPost(target.item.id, target.item.revision), value => { setPost(value); setDeletion(null); refresh() })
      else void deleteTask.run(() => accountApi.deleteForumComment(target.item.id, target.item.revision), value => { saveFloor(value); setDeletion(null); refresh() })
    }
    confirmDiscard(execute)
  }
  function more() {
    void moreTask.run(() => api.forumComments(id, { afterFloor: Number(cursor), privateView: Boolean(accountApi) }), result => {
      setFloors(previous => [...previous, ...result.items.filter(item => !previous.some(floor => floor.id === item.id))]); setCursor(result.nextCursor)
    })
  }
  return <article className="community-forum-detail">
    <header className="community-detail"><Link to="/community/forum">← Community forum</Link>{!post && !task.error && <p role="status">Loading discussion…</p>}
      <Feedback {...task} /><Feedback {...deleteTask} /><Feedback error="" notice={replyNotice} />
      {task.error && <button disabled={busy} onClick={refresh}>Retry discussion</button>}
      {deleteTask.error && deletion && <div className="community-form-actions"><button disabled={busy || !accountApi} onClick={() => remove(deletion, false)}>{deletion.type === 'post' ? 'Retry delete post' : `Retry delete floor #${deletion.item.floorNumber}`}</button><button disabled={busy} onClick={refresh}>Reload discussion</button></div>}
      {post && <><p className="eyebrow">COMMUNITY DISCUSSION</p><h1>{post.title}</h1><p className="byline"><AvatarName name={post.author} avatarId={post.avatarId} /> · {date(post.createdAt)}</p>{post.mine && !post.deleted && accountApi && <div className="community-form-actions"><Link to={`/community/forum/posts/${post.id}/edit`}>Edit post</Link><button disabled={busy} onClick={() => remove({ type: 'post', item: post })}>Delete post</button></div>}</>}
    </header>
    {post && <>
      {post.deleted ? <p className="community-deleted-floor">This post was deleted. The original floor numbers remain in place.</p> : <><p className="community-post-body">{post.body}</p>{post.linkedMap && <p><Link to={stageUrl(post.linkedMap.id, post.linkedMap.versionNumber)}>Open {post.linkedMap.title} · version {post.linkedMap.versionNumber} ↗</Link></p>}</>}
      <section className="community-floor-list" aria-label="Post replies" aria-busy={busy}><h2>Floors · {post.replyCount} replies</h2>
        {floors.map(item => <article id={`floor-${item.floorNumber}`} className="community-floor" key={item.id}>
          <header><strong>#{item.floorNumber}</strong><span><AvatarName name={item.author} avatarId={item.avatarId} /> · {date(item.createdAt)}</span>{!post.deleted && item.mine && !item.deleted && !item.hidden && accountApi && <span className="community-floor-actions"><button disabled={busy} onClick={() => { if (editing?.id !== item.id) confirmDiscard(() => setEditing(item)) }}>Edit</button><button disabled={busy} onClick={() => remove({ type: 'comment', item })}>Delete</button></span>}</header>
          {item.replyTo && <blockquote className="community-floor-quote">Reply to <Link to={`/community/forum/posts/${id}?floor=${item.replyTo.floorNumber}#floor-${item.replyTo.floorNumber}`}>#{item.replyTo.floorNumber} · <AvatarName name={item.replyTo.author} avatarId={item.replyTo.avatarId} size={20} /></Link>{item.replyTo.visible && item.replyTo.excerpt && <p>{item.replyTo.excerpt}</p>}{!item.replyTo.visible && <p>That floor is no longer available.</p>}</blockquote>}
          {item.deleted ? <p className="community-deleted-floor">This floor was deleted. Its number remains in place.</p> : item.hidden ? <p className="community-deleted-floor">This floor was hidden by a moderator. Its number remains in place.</p> : <p className="community-floor-body">{item.body}</p>}
          <footer><button disabled={post.deleted || item.deleted || item.hidden} onClick={() => { if (reply?.id !== item.id) confirmDiscard(() => setReply(item)) }}>Reply to this floor</button>{!item.mine && !item.deleted && !item.hidden && accountApi && <ReportForm api={accountApi} type="comment" id={item.id} />}</footer>
        </article>)}
        {!floors.length && !post.deleted && !task.busy && !task.error && <p className="community-empty">No replies yet. Start the conversation with the first floor.</p>}
      </section>
      <Feedback {...moreTask} />
      {cursor && <button disabled={busy || Boolean(task.error)} onClick={more}>{moreTask.error ? 'Retry later floors' : 'Show later floors'}</button>}
      {editing && <FloorEditor key={editing.id} item={editing} postId={id} api={accountApi} available={!post.deleted} onSaved={saveFloor} onCancel={() => setEditing(null)} />}
      <ReplyForm key={reply?.id ?? 'post'} postId={id} api={accountApi} account={account} available={!post.deleted} reply={reply} onCancel={() => setReply(null)} onCreated={() => { setReplyNotice('Your floor has been posted.'); refresh() }} />
      {!post.mine && !post.deleted && accountApi && <ReportForm api={accountApi} type="post" id={post.id} />}
    </>}
  </article>
}

export function RankingsPage({ api }: { api: CommunityApi }) {
  const location = useLocation()
  const navigate = useNavigate()
  const [sort] = useState<'votes' | 'rating'>(() => new URLSearchParams(location.search).get('sort') === 'rating' ? 'rating' : 'votes')
  const [items, setItems] = useState<Awaited<ReturnType<CommunityApi['rankings']>>['items']>([]); const [cursor, setCursor] = useState<string | null>(null)
  const accept = (result: Awaited<ReturnType<CommunityApi['rankings']>>) => { setItems(result.items); setCursor(result.nextCursor) }
  const task = useLoadTask(() => api.rankings(sort), accept, api, sort)
  function choose(value: 'votes' | 'rating') { void navigate({ pathname: location.pathname, search: `?sort=${value}` }, { replace: true }) }
  return <><section className="community-intro"><p className="eyebrow">COMMUNITY MAPS</p><h1>Find a stage to play.</h1><p>Explore player recommendations and reviews of fixed approved versions.</p></section><div className="community-filter" role="group" aria-label="Ranking order"><button aria-pressed={sort === 'votes'} onClick={() => choose('votes')}>Most recommended</button><button aria-pressed={sort === 'rating'} onClick={() => choose('rating')}>Best reviewed</button><button disabled={task.busy} onClick={() => { void task.run(() => api.rankings(sort), accept) }}>Refresh rankings</button></div>{sort === 'rating' && <p className="community-warning">Ratings use a Bayesian average with a neutral 3-star prior and require at least 5 reviews. Each score applies to the displayed version.</p>}<Feedback {...task} /><ol className="community-ranking-list" aria-label={sort === 'votes' ? 'Maps ranked by votes' : 'Maps ranked by player reviews'}>{items.map((item,index) => <li key={item.id}><span className="community-ranking-position">{index + 1}</span><div><h2><Link to={stageUrl(item.id,item.versionNumber)}>{item.title}</Link></h2><p>By <AvatarName name={item.author} avatarId={item.avatarId} /> · version {item.versionNumber}</p></div><div className="community-ranking-stats"><strong>{sort === 'votes' ? `${item.votes} recommendations` : `${item.averageRating?.toFixed(1)} / 5`}</strong><span>{item.reviewCount} player reviews</span>{sort === 'rating' && <small>Ranking score {item.rankingScore.toFixed(2)}</small>}</div></li>)}</ol>{!task.busy && !task.error && !items.length && <p className="community-empty">{sort === 'rating' ? 'No stage has 5 public reviews yet.' : 'No community stages are available yet.'}</p>}{cursor && <button className="community-more" disabled={task.busy} onClick={() => { void task.run(() => api.rankings(sort,cursor), result => { setItems(previous => [...previous,...result.items.filter(item => !previous.some(old => old.id === item.id))]); setCursor(result.nextCursor) }) }}>More ranked stages</button>}</>
}

function ReportContentPreview({ item }: { item: ContentReport }) {
  const saved = item.reportedContent
  const target = item.target
  const currentLink = item.type === 'post' ? `/community/forum/posts/${target.id}` : item.type === 'comment' ? `/community/forum/posts/${item.target.postId}?floor=${item.target.floorNumber}#floor-${item.target.floorNumber}` : stageUrl(item.target.publicationId, item.target.version.number)
  return <div className="community-report-previews">
    <section className="community-report-preview"><h3>Reported content</h3>
      {saved ? <><p className="community-report-state">At report time · revision {saved.revision}</p>{saved.type === 'post' && <h4>{saved.title}</h4>}{saved.type === 'review' && <p><strong>{saved.rating} / 5 stars</strong></p>}<p className="community-report-body">{saved.body}</p></> : <p className="community-warning">Historical report: the text at report time was not saved.</p>}
    </section>
    <section className="community-report-preview"><h3>Current content</h3>
      <p className="community-report-state">Revision {target.revision} · {target.deleted ? 'Deleted' : 'Available'}{target.hidden ? ' · Hidden by a moderator' : ''}</p>
      {item.type === 'post' && <h4>{item.target.title}</h4>}{item.type === 'comment' && <p>Floor #{item.target.floorNumber}</p>}{item.type === 'review' && <p><strong>{item.target.rating} / 5 stars</strong> · version {item.target.version.number}</p>}
      <p className="community-report-body">{target.body || 'No current text remains.'}</p><Link to={currentLink}>Open current content ↗</Link>
    </section>
  </div>
}

export function ContentModerationPage({ api }: { api: CommunityApi }) {
  const [items, setItems] = useState<ContentReport[]>([])
  const [cursor, setCursor] = useState<string | null>(null)
  const [reasons, setReasons] = useState<Record<string, string>>({})
  const accept = (result: Awaited<ReturnType<CommunityApi['contentReports']>>) => { setItems(result.items); setCursor(result.nextCursor) }
  const task = useLoadTask(() => api.contentReports(), accept, api)
  const moreTask = useTask(api)
  const decisionTask = useTask(api)
  const busy = task.busy || moreTask.busy || decisionTask.busy
  function more() {
    if (!cursor) return
    void moreTask.run(() => api.contentReports(cursor), result => {
      setItems(previous => [...previous, ...result.items.filter(item => !previous.some(report => report.id === item.id))]); setCursor(result.nextCursor)
    })
  }
  function handle(item: ContentReport, hide: boolean) {
    const reason = reasons[item.id]?.trim() ?? ''
    if (reason.length < 5) { decisionTask.setError('Enter at least five characters describing the moderation decision.'); return }
    void decisionTask.run(async () => {
      if (hide && !item.target.hidden) {
        await api.moderateForumContent(item.type, item.targetId, true, reason)
        setItems(previous => previous.map(row => row.id === item.id ? { ...row, target: { ...row.target, hidden: true } } as ContentReport : row))
      }
      return api.resolveContentReport(item.id, hide ? 'action_taken' : 'dismissed', reason)
    }, () => {
      setItems(previous => previous.filter(report => report.id !== item.id))
      setReasons(previous => { const remaining = { ...previous }; delete remaining[item.id]; return remaining })
      if (items.length === 1 && cursor) more()
    })
  }
  return <>
    <section className="community-intro"><p className="eyebrow">COMMUNITY SAFETY</p><h1>Content reports.</h1><p>Compare the text accepted with each report to the current content, then record a moderation decision.</p></section>
    <Feedback {...task} /><Feedback {...moreTask} /><Feedback {...decisionTask} />
    <button disabled={busy} onClick={() => { moreTask.setError(''); decisionTask.setError(''); void task.run(() => api.contentReports(), accept) }}>{task.error ? 'Retry reports' : 'Refresh reports'}</button>
    <section className="community-report-queue" aria-label="Open content reports" aria-busy={busy}>{items.map(item => <article className="community-card" key={item.id}>
      <p className="eyebrow">{item.type.toUpperCase()} · reported by <AvatarName name={item.reporter} avatarId={item.avatarId} /> · {date(item.createdAt)}</p><h2>{item.reason.replace('_', ' ')}</h2><p>{item.details}</p>
      <ReportContentPreview item={item} />
      <label>Decision note<textarea minLength={5} maxLength={1000} value={reasons[item.id] ?? ''} disabled={busy} onChange={event => setReasons(previous => ({ ...previous, [item.id]: event.target.value }))} /></label>
      <div className="community-form-actions"><button disabled={busy} onClick={() => handle(item, true)}>{item.target.hidden ? 'Resolve hidden content' : 'Hide content and resolve'}</button><button disabled={busy} onClick={() => handle(item, false)}>Dismiss report</button></div>
    </article>)}</section>
    {cursor && <button className="community-more" disabled={busy || Boolean(task.error)} onClick={more}>{moreTask.error ? 'Retry more reports' : 'Load more reports'}</button>}
    {!busy && !task.error && !moreTask.error && !decisionTask.error && !items.length && !cursor && <p className="community-empty">There are no open community content reports.</p>}
  </>
}
