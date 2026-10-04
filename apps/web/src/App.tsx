import './App.css'
import { JourneyHome } from './home/JourneyHome'
import { clearPlaytestAccess, retainPlaytestOwner } from './playtests/access-vault'
import './account/account.css'
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { AuthGate } from './account/AuthGate'
import { AccountSettings } from './account/AccountSettings'
import { ProjectLibrary } from './projects/ProjectLibrary'
import { ProjectEditor } from './projects/ProjectEditor'
import { ACCESS_CHANGED_EVENT, errorMessage, localApi } from './projects/api'
import type { Account, ServerDraft } from './projects/api'
import { useBlocker, useLocation, useNavigate } from 'react-router'
import { appPathForView, appViewFromPath } from './app-navigation'
import type { AppView } from './app-navigation'
import { communityReturnTo } from './community/signin-return'
import { getWebAvailability } from './editor/web-availability'
import { WebUnavailableNotice } from './editor/WebUnavailableNotice'

export default function WorkshopApp() {
  const location = useLocation()
  const routerNavigate = useNavigate()
  const [account, setAccount] = useState<Account | null | undefined>(undefined)
  const [loaded, setLoaded] = useState<{ key: string; owner: string; record: ServerDraft } | null>(null)
  const [opened, setOpened] = useState<{ token: string; owner: string; record: ServerDraft; key?: string } | null>(null)
  const [visit, setVisit] = useState({ pathname: location.pathname, key: location.key, openedProject: location.state?.openedProject })
  // Hash/query navigation within an editor must not recreate its model/history.
  // Explicit reload/restore still gets a fresh lifetime through its unique token.
  const nextView = appViewFromPath(location.pathname, location.key)
  const visitChanged = visit.pathname !== location.pathname || (nextView.type !== 'project' && visit.key !== location.key) || (opened && opened.token === location.state?.openedProject && opened.token !== visit.openedProject)
  if (visitChanged) {
    setVisit({ pathname: location.pathname, key: location.key, openedProject: location.state?.openedProject })
  }
  const routeView = useMemo(() => appViewFromPath(location.pathname, visit.key), [location.pathname, visit.key])
  // Acknowledged records are only a seed for this navigation, never a history cache.
  if (!visitChanged) {
    if (loaded && loaded.key !== visit.key) setLoaded(null)
    if (opened?.key && opened.key !== visit.key) setOpened(null)
    else if (opened && !opened.key && opened.token === location.state?.openedProject) setOpened({ ...opened, key: visit.key })
  }
  const view: AppView = useMemo(() => routeView.type === 'project' ? { ...routeView, record:
    loaded?.key === visit.key && loaded.owner === account?.id ? loaded.record :
    (opened?.key === visit.key || opened?.token === location.state?.openedProject) && opened?.owner === account?.id && opened?.record.id === routeView.id ? opened.record : null,
  } : routeView, [routeView, loaded, opened, visit.key, location.state, account?.id])
  const mounted = useRef(false)
  useLayoutEffect(() => { mounted.current = true; return () => { mounted.current = false } }, [])
  const viewRef = useRef(view)
  useLayoutEffect(() => { viewRef.current = view }, [view])
  const [projectLoadAttempt, setProjectLoadAttempt] = useState(0)
  const [error, setError] = useState(''); const [sessionValid, setSessionValid] = useState(true)
  const leaveGuardRef = useRef<(() => Promise<boolean>) | null>(null)
  const knownAccount = useRef<Account | null | undefined>(undefined); const generation = useRef(0)
  const sessionChannel = useRef<BroadcastChannel | null>(null)
  const sessionConfirmed = useRef(true)
  const focusedView = useRef('')
  const markSession = useCallback((confirmed: boolean) => { sessionConfirmed.current = confirmed; setSessionValid(confirmed) }, [])
  const readEntry = () => {
    const params = new URLSearchParams(location.search)
    return { path: location.pathname, key: location.key, consumeQuery: Boolean(location.search), returnTo: communityReturnTo(params.get('returnTo')), token: location.pathname === '/reset-password' ? params.get('token') : null, error: params.get('error'), verified: params.has('verified'), emailLinkReturned: params.get('accountEmail') === 'verified' }
  }
  const [savedEntry, setEntry] = useState(readEntry)
  if (savedEntry.key !== location.key) {
    // Preserve callback data through its own query cleanup exactly once. A later
    // visit to the same path has a fresh sign-in intent and must not reuse it.
    const consumed = savedEntry.consumeQuery && savedEntry.path === location.pathname && !location.search
    setEntry(consumed ? { ...savedEntry, key: location.key, consumeQuery: false } : readEntry())
  }
  const entry = savedEntry.path === location.pathname ? savedEntry : { returnTo: null, token: null, error: null, verified: false, emailLinkReturned: false }
  useEffect(() => {
    if (location.search) void routerNavigate({ pathname: location.pathname, hash: location.hash }, { replace: true })
  }, [location.pathname, location.search, location.hash, routerNavigate])

  // React Router owns history. Only the domain-specific recovery decision lives here.
  const bypassLeave = useRef(false)
  const blocker = useBlocker(({ currentLocation, nextLocation }) => {
    if (bypassLeave.current) { bypassLeave.current = false; return false }
    return !!leaveGuardRef.current && currentLocation.pathname !== nextLocation.pathname
  })
  const latestBlocker = useRef(blocker)
  useLayoutEffect(() => { latestBlocker.current = blocker }, [blocker])
  const navigationBusy = blocker.state === 'blocked'
  useEffect(() => {
    if (blocker.state !== 'blocked') return
    let active = true
    void (async () => {
      let recovered = false
      try { recovered = !leaveGuardRef.current || await leaveGuardRef.current() } catch { /* Keep the current editor on failure. */ }
      if (!active || latestBlocker.current !== blocker) return
      if (recovered) { setError(''); blocker.proceed() }
      else { setError('The latest changes could not be saved to browser recovery. Export JSON, then try navigation again.'); blocker.reset() }
    })()
    return () => { active = false }
  }, [blocker])
  const cancelNavigation = useCallback(() => {
    const pending = latestBlocker.current
    if (pending.state === 'blocked') { latestBlocker.current = { state: 'unblocked', location: undefined, proceed: undefined, reset: undefined }; pending.reset() }
  }, [])
  const refreshAccount = useCallback(async (stillCurrent: () => boolean = () => true) => {
    if (!mounted.current || !stillCurrent()) return
    const ticket = ++generation.current
    try {
      const next = await localApi.me()
      if (ticket !== generation.current || !stillCurrent()) return
      if (knownAccount.current !== undefined && knownAccount.current?.id !== next?.id) clearPlaytestAccess()
      if (next === null) clearPlaytestAccess()
      else retainPlaytestOwner(next.id)
      const identityChanged = knownAccount.current !== undefined && knownAccount.current?.id !== next?.id
      if (identityChanged) {
        markSession(false)
        if (leaveGuardRef.current && !await leaveGuardRef.current()) { setError('The account session changed. Export the open map before leaving; browser recovery could not preserve the latest edits. Database saves are disabled.'); return }
        if (ticket !== generation.current || !stillCurrent()) return
        const current = viewRef.current
        if (current.type === 'project' && current.record) { cancelNavigation(); bypassLeave.current = true; void routerNavigate('/projects', { replace: true }); bypassLeave.current = false }
      }
      knownAccount.current = next; setAccount(next); markSession(true); setError('')
      return next
    } catch (failure) { if (ticket === generation.current && stillCurrent()) { setError(errorMessage(failure)); markSession(false); setAccount(current => current === undefined ? null : current) } }
  }, [markSession, routerNavigate, cancelNavigation])
  useEffect(() => {
    // Session changes are confirmed by the API before private views are refreshed.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void refreshAccount()
    const invalidate = () => { generation.current++ }
    const refresh = () => { void refreshAccount() }
    const channel = typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel('swaybound-session') : null
    sessionChannel.current = channel
    if (channel) channel.onmessage = refresh
    window.addEventListener('focus', refresh)
    const accessChanged = () => { markSession(false); refresh() }
    window.addEventListener(ACCESS_CHANGED_EVENT, accessChanged)
    const interval = setInterval(refresh, 30000)
    return () => { invalidate(); window.removeEventListener('focus', refresh); window.removeEventListener(ACCESS_CHANGED_EVENT, accessChanged); clearInterval(interval); sessionChannel.current = null; channel?.close() }
  }, [markSession, refreshAccount])
  useEffect(() => {
    if (view.type !== 'project' || view.record || !account || !sessionValid) return
    let active = true
    const requested = view
    void localApi.forAccount(account.id).get(view.id).then(record => {
      if (!active || !sessionConfirmed.current || knownAccount.current?.id !== account.id || viewRef.current.key !== requested.key) return
      setError('')
      setLoaded({ key: requested.key, owner: account.id, record })
    }).catch(failure => {
      if (active && viewRef.current.key === requested.key) setError(errorMessage(failure))
    })
    return () => { active = false }
  }, [account, sessionValid, view, projectLoadAttempt])
  useEffect(() => {
    if (account === undefined || account && view.type === 'project' && !view.record) return
    const destination = `${account?.id ?? 'guest'}:${view.type}:${view.key}:${entry.token ? 'reset' : 'ready'}`
    if (focusedView.current === destination) return
    focusedView.current = destination
    const target = view.type === 'project' && account
      ? document.querySelector<HTMLElement>('.document-heading input, [data-page-focus]')
      : document.querySelector<HTMLElement>('[data-page-focus]') ?? document.querySelector<HTMLElement>('main h1')
    if (!target) return
    // Focus changes only when a view opens, never on save or session refresh.
    if (!target.matches('input,button,a,[tabindex]')) target.tabIndex = -1
    target.focus({ preventScroll: true })
  }, [account, view, entry.token])
  // The sender is excluded from delivery. A separate channel would notify this
  // page too and invalidate the session check completing its own sign-in.
  function changed(reason = 'changed') { sessionChannel.current?.postMessage(reason) }
  const open = (record: ServerDraft) => {
    if (!sessionConfirmed.current || !account || account.id !== knownAccount.current?.id || viewRef.current.key !== view.key) return false
    const current = viewRef.current
    const token = crypto.randomUUID()
    setOpened({ token, owner: account.id, record })
    void routerNavigate(appPathForView({ type: 'project', id: record.id, record, key: token }), { replace: current.type === 'project' && current.id === record.id, state: { openedProject: token } })
    return true
  }
  const back = (discardRecovery = false) => {
    if (viewRef.current.key !== view.key) return
    // The explicit discard is one transition only; later leaves still use recovery.
    cancelNavigation()
    bypassLeave.current = discardRecovery
    if (!discardRecovery && (window.history.state?.idx ?? 0) > 0) void routerNavigate(-1)
    else void routerNavigate('/projects')
    bypassLeave.current = false
    setError('')
  }

  const checkConnection = async () => {
    const requested = viewRef.current
    await refreshAccount()
    if (sessionConfirmed.current && requested.type === 'project' && !requested.record && viewRef.current.key === requested.key) setProjectLoadAttempt(value => value + 1)
  }
  async function signOut() { await localApi.auth('sign-out', {}); clearPlaytestAccess(); changed(); await refreshAccount() }
  async function identityChanged(reason?: 'avatar') { changed(reason); await refreshAccount() }
  async function authenticated(confirmed: Account) {
    const requested = view
    const current = () => mounted.current && viewRef.current.key === requested.key
    if (!current()) return
    changed()
    const next = await refreshAccount(current)
    if (current() && next?.id === confirmed.id && sessionConfirmed.current && entry.returnTo) await routerNavigate(entry.returnTo, { replace: true })
  }
  // Consuming a reset token must preserve AuthGate's completion notice.
  // A new router visit still remounts the form through view.key.
  const currentProjectId = view.type === 'project' ? view.id : null
  const availability = view.type === 'project' && view.record ? getWebAvailability(view.record.document) : null
  return <>
    {navigationBusy && <div className="session-error" role="status">Saving browser recovery before navigation…<button onClick={cancelNavigation}>Keep editing</button></div>}
    {error && <div className="session-error" role="alert">{error}<button onClick={() => { void checkConnection() }}>Check connection / session</button></div>}
    {account === undefined ? <main className="opening-workshop" role="status">Opening your workshop…</main>
      : currentProjectId && account && view.type === 'project' && view.record
        ? availability && !availability.available
          ? <WebUnavailableNotice availability={availability} onBack={() => back()} />
          : <ProjectEditor key={view.key} account={account} record={view.record} leaveGuardRef={leaveGuardRef} sessionValid={sessionValid} onOpen={open} onBack={back} />
        : currentProjectId && account && view.type === 'project'
          ? <main className="opening-workshop" role="status">{navigationBusy ? 'Saving browser recovery before navigation…' : error ? <><p>This project link could not be opened in this account.</p><button onClick={() => back()}>My stages</button></> : 'Opening this Working Draft…'}</main>
          : account && !entry.token
            ? <>
                {view.type === 'home'
                  ? <JourneyHome account={account} onSignOut={signOut} accessAvailable={sessionValid} />
                  : view.type === 'account'
                    ? <AccountSettings key={`${account.id}:${view.key}`} account={account} accessAvailable={sessionValid} onChanged={identityChanged} onSignOut={signOut} emailLinkReturned={entry.emailLinkReturned} />
                    : <ProjectLibrary key={`${account.id}-${view.key}`} account={account} accessAvailable={sessionValid} onOpen={open} onSignOut={signOut} />}
                {!sessionValid && <p className="opening-workshop" role="status">Checking account access…</p>}
              </>
            : <>
                {entry.error && <p className="session-error" role="alert">{entry.error}. Request a new verification or recovery link below.</p>}
                {(entry.verified || entry.emailLinkReturned) && !entry.error && <p className="verification-banner" role="status">Verification link returned. Sign in to let the server confirm your email and session.</p>}
                <AuthGate key={view.key} returnTo={entry.returnTo} resetToken={entry.token} onResetComplete={async () => { changed(); await refreshAccount(); setEntry(current => ({ ...current, token: null })) }} onAuthenticated={authenticated} />
              </>}
  </>
}
