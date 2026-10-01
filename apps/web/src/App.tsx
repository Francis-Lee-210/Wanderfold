import './App.css'
import { clearPlaytestAccess, retainPlaytestOwner } from './playtests/access-vault'
import './account/account.css'
import { useCallback, useEffect, useRef, useState } from 'react'
import { AuthGate } from './account/AuthGate'
import { AccountSettings } from './account/AccountSettings'
import { ProjectLibrary } from './projects/ProjectLibrary'
import { ProjectEditor } from './projects/ProjectEditor'
import { ACCESS_CHANGED_EVENT, errorMessage, localApi } from './projects/api'
import type { Account, ServerDraft } from './projects/api'
import { CommunityApp } from './community/CommunityApp'
import { LearnPage } from './learn/LearnPage'
import { appPathForView, appViewFromPath } from './app-navigation'
import type { AppView } from './app-navigation'

function WorkshopApp() {
  const [account, setAccount] = useState<Account | null | undefined>(undefined)
  const [view, setView] = useState<AppView>(() => appViewFromPath(location.pathname))
  const viewRef = useRef(view)
  const historyIndex = useRef(typeof history.state?.swayboundIndex === 'number' ? history.state.swayboundIndex as number : 0)
  const [navigationBusy, setNavigationBusy] = useState(false)
  const [projectLoadAttempt, setProjectLoadAttempt] = useState(0)
  const [error, setError] = useState(''); const [sessionValid, setSessionValid] = useState(true)
  const leaveGuardRef = useRef<(() => Promise<boolean>) | null>(null)
  const knownAccount = useRef<Account | null | undefined>(undefined); const generation = useRef(0)
  const navigationGeneration = useRef(0)
  const sessionConfirmed = useRef(true)
  const markSession = useCallback((confirmed: boolean) => { sessionConfirmed.current = confirmed; setSessionValid(confirmed) }, [])
  const [entry, setEntry] = useState(() => {
    const params = new URLSearchParams(location.search)
    return { token: location.pathname === '/reset-password' ? params.get('token') : null, error: params.get('error'), verified: params.has('verified'), emailLinkReturned: params.get('accountEmail') === 'verified' }
  })
  const showView = useCallback((next: AppView) => { viewRef.current = next; setView(next) }, [])
  const navigate = useCallback((next: AppView, replace = false) => {
    navigationGeneration.current++
    setNavigationBusy(false)
    const currentIndex = typeof history.state?.swayboundIndex === 'number' ? history.state.swayboundIndex as number : historyIndex.current
    const index = replace ? currentIndex : currentIndex + 1
    const state = { ...(history.state && typeof history.state === 'object' ? history.state : {}), swayboundApp: true, swayboundIndex: index }
    history[replace ? 'replaceState' : 'pushState'](state, '', appPathForView(next))
    historyIndex.current = index
    showView(next)
  }, [showView])
  useEffect(() => {
    if (!history.state?.swayboundApp) history.replaceState({ ...(history.state && typeof history.state === 'object' ? history.state : {}), swayboundApp: true, swayboundIndex: historyIndex.current }, '', location.href)
    if (location.search) history.replaceState(history.state, '', location.pathname)
  }, [])
  const refreshAccount = useCallback(async () => {
    const ticket = ++generation.current
    try {
      const next = await localApi.me()
      if (ticket !== generation.current) return
      if (knownAccount.current !== undefined && knownAccount.current?.id !== next?.id) clearPlaytestAccess()
      if (next === null) clearPlaytestAccess()
      else retainPlaytestOwner(next.id)
      const identityChanged = knownAccount.current !== undefined && knownAccount.current?.id !== next?.id
      if (identityChanged) {
        markSession(false)
        if (leaveGuardRef.current && !await leaveGuardRef.current()) { setError('The account session changed. Export the open map before leaving; browser recovery could not preserve the latest edits. Database saves are disabled.'); return }
        if (ticket !== generation.current) return
        const current = viewRef.current
        if (current.type === 'project' && current.record) navigate(appViewFromPath('/', current.key + 1), true)
        else if (current.type !== 'project') showView({ ...current, key: current.key + 1 })
      }
      knownAccount.current = next; setAccount(next); markSession(true); setError('')
    } catch (failure) { if (ticket === generation.current) { setError(errorMessage(failure)); markSession(false); setAccount(current => current === undefined ? null : current) } }
  }, [markSession, navigate, showView])
  useEffect(() => {
    // Session changes are confirmed by the API before private views are refreshed.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void refreshAccount()
    const invalidate = () => { generation.current++ }
    const refresh = () => { void refreshAccount() }
    const channel = typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel('swaybound-session') : null
    if (channel) channel.onmessage = refresh
    window.addEventListener('focus', refresh)
    const accessChanged = () => { markSession(false); refresh() }
    window.addEventListener(ACCESS_CHANGED_EVENT, accessChanged)
    const interval = setInterval(refresh, 30000)
    return () => { invalidate(); window.removeEventListener('focus', refresh); window.removeEventListener(ACCESS_CHANGED_EVENT, accessChanged); clearInterval(interval); channel?.close() }
  }, [markSession, refreshAccount])
  useEffect(() => {
    const invalidate = () => { navigationGeneration.current++ }
    const pop = (event: PopStateEvent) => {
      // Returning to the still-mounted editor also cancels older leave attempts.
      const ticket = ++navigationGeneration.current
      const previous = viewRef.current
      const next = appViewFromPath(location.pathname, previous.key + 1)
      const targetIndex = typeof event.state?.swayboundIndex === 'number' ? event.state.swayboundIndex as number : null
      const same = previous.type === next.type && (previous.type !== 'project' || next.type === 'project' && previous.id === next.id)
      if (same) { historyIndex.current = targetIndex ?? historyIndex.current; setNavigationBusy(false); return }
      setNavigationBusy(true)
      void (async () => {
        let canLeave = false
        try { canLeave = !leaveGuardRef.current || await leaveGuardRef.current() } catch { /* Failed recovery keeps the editor open. */ }
        if (ticket !== navigationGeneration.current) return
        if (!canLeave) {
          setError('The latest changes could not be saved to browser recovery. Export JSON, then try navigation again.')
          // Keep existing Back/Forward entries when this history belongs to the app.
          if (targetIndex !== null && targetIndex !== historyIndex.current) history.go(historyIndex.current - targetIndex)
          else navigate(previous, true)
        } else {
          historyIndex.current = targetIndex ?? historyIndex.current
          showView(next)
          setError('')
        }
        setNavigationBusy(false)
      })()
    }
    window.addEventListener('popstate', pop)
    return () => { invalidate(); window.removeEventListener('popstate', pop) }
  }, [navigate, showView])
  useEffect(() => {
    if (view.type !== 'project' || view.record || !account || !sessionValid) return
    let active = true
    const requested = view
    void localApi.forAccount(account.id).get(view.id).then(record => {
      if (!active || !sessionConfirmed.current || knownAccount.current?.id !== account.id || viewRef.current.key !== requested.key) return
      setError('')
      showView({ ...requested, record })
    }).catch(failure => {
      if (active && viewRef.current.key === requested.key) setError(errorMessage(failure))
    })
    return () => { active = false }
  }, [account, sessionValid, view, projectLoadAttempt, showView])
  function changed() { if (typeof BroadcastChannel !== 'undefined') { const channel = new BroadcastChannel('swaybound-session'); channel.postMessage('changed'); channel.close() } }
  const open = (record: ServerDraft) => {
    if (!sessionConfirmed.current || !account || account.id !== knownAccount.current?.id || viewRef.current.key !== view.key) return false
    const current = viewRef.current
    navigate({ type: 'project', id: record.id, record, key: current.key + 1 }, current.type === 'project' && current.id === record.id)
    return true
  }
  const back = (discardRecovery = false) => {
    if (viewRef.current.key !== view.key) return
    // This explicit choice applies to this transition only; future popstate
    // navigation still runs the editor's recovery guard.
    if (discardRecovery) { navigate({ type: 'library', key: viewRef.current.key + 1 }); setError('') }
    else if (history.state?.swayboundApp && historyIndex.current > 0) history.back()
    else navigate({ type: 'library', key: viewRef.current.key + 1 })
  }
  const checkConnection = async () => {
    const requested = viewRef.current
    await refreshAccount()
    if (sessionConfirmed.current && requested.type === 'project' && !requested.record && viewRef.current.key === requested.key) setProjectLoadAttempt(value => value + 1)
  }
  async function signOut() { await localApi.auth('sign-out', {}); clearPlaytestAccess(); changed(); await refreshAccount() }
  async function identityChanged() { changed(); await refreshAccount() }
  const currentProjectId = view.type === 'project' ? view.id : null
  return <>{view.type === 'library' && <nav className="learn-public-entry" aria-label="Learning navigation"><a href="/learn">Learn · editor, gameplay and mechanisms ↗</a></nav>}{error && <div className="session-error" role="alert">{error}<button onClick={() => { void checkConnection() }}>Check connection / session</button></div>}{account === undefined ? <main className="opening-workshop" role="status">Opening your local workshop…</main> : currentProjectId && account && view.type === 'project' && view.record ? <ProjectEditor key={view.key} account={account} record={view.record} leaveGuardRef={leaveGuardRef} sessionValid={sessionValid} onOpen={open} onBack={back} /> : currentProjectId && account && view.type === 'project' ? <main className="opening-workshop" role="status">{navigationBusy ? 'Saving browser recovery before navigation…' : error ? <><p>This project link could not be opened in this account.</p><button onClick={() => back()}>My stages</button></> : 'Opening this Working Draft…'}</main> : account && !entry.token ? <>{view.type === 'account' ? <AccountSettings key={account.id} account={account} accessAvailable={sessionValid} onChanged={identityChanged} onSignOut={signOut} emailLinkReturned={entry.emailLinkReturned} /> : <ProjectLibrary key={`${account.id}-${view.key}`} account={account} accessAvailable={sessionValid} onOpen={open} onSignOut={signOut} />}{!sessionValid && <p className="opening-workshop" role="status">Checking account access…</p>}</> : <>{entry.error && <p className="session-error" role="alert">{entry.error}. Request a new verification or recovery link below.</p>}{(entry.verified || entry.emailLinkReturned) && !entry.error && <p className="verification-banner" role="status">Verification link returned. Sign in to let the server confirm your email and session.</p>}<AuthGate resetToken={entry.token} onResetComplete={async () => { changed(); await refreshAccount(); setEntry(current => ({ ...current, token: null })) }} onAuthenticated={identityChanged} /></>}</>
}

export default function App() {
  if (location.pathname === '/learn' || location.pathname === '/learn/') return <LearnPage />
  return location.pathname === '/community' || location.pathname.startsWith('/community/') ? <><nav className="learn-public-entry" aria-label="Learning navigation"><a href="/learn">Learn · editor, gameplay and mechanisms ↗</a></nav><CommunityApp /></> : <WorkshopApp />
}
