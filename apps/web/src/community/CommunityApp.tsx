import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { communityRoute } from './navigation'
import { clearPlaytestAccess } from '../playtests/access-vault'
import { ACCESS_CHANGED_EVENT, errorMessage, localApi } from '../projects/api'
import type { Account } from '../projects/api'
import { CommunityApi } from './api'
import { AuthorPage } from './AuthorPage'
import { BrowsePage, MyReportsPage, StagePage } from './PublicPages'
import { ModerationPage, ReviewPage } from './ModerationPages'
import { PublicationHistory } from './PublicationHistory'
import { BlockedPublications } from './BlockedPublications'
import { ContentModerationPage, ForumPage, PostEditorPage, PostPage, RankingsPage } from './CommunityForum'
import './community.css'

export function CommunityApp() {
  const [route] = useState(() => communityRoute(location.pathname))
  const [api] = useState(() => new CommunityApi(localApi))
  const [account, setAccount] = useState<Account | null | undefined>(undefined); const [sessionValid, setSessionValid] = useState(false); const [error, setError] = useState('')
  const generation = useRef(0); const previous = useRef<string | null | undefined>(undefined)
  const refresh = useCallback(async () => {
    const ticket = ++generation.current
    try {
      const next = await localApi.me(); if (ticket !== generation.current) return
      if (previous.current !== undefined && previous.current !== (next?.id ?? null)) clearPlaytestAccess()
      previous.current = next?.id ?? null; setAccount(next); setSessionValid(true); setError('')
    } catch (failure) { if (ticket === generation.current) { setSessionValid(false); setError(errorMessage(failure)); setAccount(current => current === undefined ? null : current) } }
  }, [])
  useEffect(() => {
    // Account state changes only after the awaited session response.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void refresh()
    const focus = () => { void refresh() }; const interval = setInterval(focus, 30000)
    const channel = typeof BroadcastChannel === 'undefined' ? null : new BroadcastChannel('swaybound-session')
    if (channel) channel.onmessage = focus
    const accessChanged = () => { setSessionValid(false); void refresh() }
    window.addEventListener('focus', focus)
    window.addEventListener(ACCESS_CHANGED_EVENT, accessChanged)
    const invalidate = () => { generation.current++ }
    return () => { invalidate(); clearInterval(interval); window.removeEventListener('focus', focus); window.removeEventListener(ACCESS_CHANGED_EVENT, accessChanged); channel?.close() }
  }, [refresh])
  const accountId = account?.id
  const accountApi = useMemo(() => accountId ? new CommunityApi(localApi.forAccount(accountId)) : null, [accountId])
  const privateRoute = ['authoring', 'manage', 'moderation', 'review', 'reports', 'blocked', 'content-moderation', 'post-new', 'post-edit'].includes(route.kind)
  const moderatorRoute = ['moderation', 'review', 'blocked', 'content-moderation'].includes(route.kind)
  async function signOut() {
    setSessionValid(false)
    try { await localApi.auth('sign-out', {}); clearPlaytestAccess(); if (typeof BroadcastChannel !== 'undefined') { const channel = new BroadcastChannel('swaybound-session'); channel.postMessage('changed'); channel.close() } location.assign('/community') }
    catch (failure) { setError(errorMessage(failure)) }
  }
  let page
  if (privateRoute && (account === undefined || !account)) page = <section className="community-empty"><h1>Open your author’s desk.</h1><p>Sign in to your verified workshop account, then return here.</p><a href="/">Sign in at the workshop ↗</a></section>
  else if (moderatorRoute && account?.role !== 'admin') page = <section className="community-empty"><h1>Independent review</h1><p>This area is for configured moderators. Follow your own submissions from the author’s desk.</p><a href="/community/authoring">Your publications ↗</a></section>
  else if (route.kind === 'browse' || route.kind === 'author') page = <BrowsePage api={api} authorId={route.kind === 'author' ? route.id : undefined} account={account} accountApi={sessionValid ? accountApi : null} sessionValid={sessionValid} />
  else if (route.kind === 'stage') page = <StagePage api={api} accountApi={sessionValid ? accountApi : null} id={route.id} number={route.number} account={account} sessionValid={sessionValid} />
  else if (route.kind === 'forum') page = <ForumPage api={api} accountApi={sessionValid ? accountApi : null} />
  else if (route.kind === 'post') page = <PostPage id={route.id} api={api} account={account} accountApi={sessionValid ? accountApi : null} />
  else if (route.kind === 'post-edit' && accountApi) page = <PostEditorPage api={accountApi} account={account ?? null} editId={route.id} />
  else if (route.kind === 'post-new' && accountApi) page = <PostEditorPage api={accountApi} account={account ?? null} />
  else if (route.kind === 'rankings') page = <RankingsPage api={api} />
  else if (route.kind === 'content-moderation' && accountApi) page = <ContentModerationPage api={accountApi} />
  else if (route.kind === 'authoring' && accountApi) page = <AuthorPage key={account!.id} api={accountApi} />
  else if (route.kind === 'manage' && accountApi) page = <><section className="community-intro"><p className="eyebrow">AUTHOR PUBLICATION</p><h1>Follow every version.</h1><p><a href="/community/authoring">← Author’s desk</a></p></section><PublicationHistory key={account!.id} api={accountApi} publicationId={route.id} /></>
  else if (route.kind === 'moderation' && accountApi) page = <ModerationPage key={account!.id} api={accountApi} />
  else if (route.kind === 'blocked' && accountApi) page = <BlockedPublications key={account!.id} api={accountApi} />
  else if (route.kind === 'review' && accountApi) page = <ReviewPage key={account!.id} api={accountApi} id={route.id} />
  else if (route.kind === 'reports' && accountApi) page = <MyReportsPage key={account!.id} api={accountApi} />
  else page = <section className="community-empty"><h1>That stage link is incomplete.</h1><a href="/community">Return to published stages ↗</a></section>
  return <div className="community-page"><header className="community-header"><a href="/" className="account-wordmark">Swaybound<span>THE PAPER WORKSHOP</span></a><nav aria-label="Community navigation"><a href="/community" aria-current={route.kind === 'browse' ? 'page' : undefined}>Published stages</a><a href="/community/forum" aria-current={['forum','post','post-new','post-edit'].includes(route.kind) ? 'page' : undefined}>Game forum</a><a href="/community/rankings" aria-current={route.kind === 'rankings' ? 'page' : undefined}>Map rankings</a>{account && sessionValid ? <><a href="/community/authoring">Author’s desk</a><a href="/community/reports">Your reports</a>{account.role === 'admin' && <><a href="/community/moderation">Review table</a><a href="/community/moderation/content">Content reports</a></>}<span className="community-role" role="status">{account.role === 'admin' ? 'Administrator · author and independent review' : 'Author · your work and reports'}</span><button onClick={() => { void signOut() }}>Sign out</button></> : <a href="/">Workshop account</a>}</nav></header>{error && <p className="account-error" role="alert">{error}<button onClick={() => { void refresh() }}>Check connection / session</button></p>}<main className="community-main">{privateRoute ? <>{!sessionValid && <p role="status">Checking account access…</p>}<fieldset disabled={!sessionValid} hidden={!sessionValid} className="community-private-surface">{page}</fieldset></> : page}</main><footer className="community-page-footer">Local community · Each approved version retains its original map.<a href="/">Open My stages ↗</a></footer></div>
}
